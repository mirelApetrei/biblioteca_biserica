// Two phones add the same book or copies: the question waits, and each answer does what it says.
import type { CreateBookInput } from '@librarie/shared';
import { beforeEach, describe, expect, it } from 'vitest';
import { db } from '../db/db';
import { queueNewBook } from './book.service';
import { listConflicts, resolveConflict } from './conflict.service';
import { makeBook } from './fixtures';
import { type FlushDeps, flushOutbox } from './outbox.service';
import { recordMovement } from './sale.service';

const existing = makeBook({ id: 'recEXISTING000000', stock: 3, addedBy: 'Ricardo' });
const ID = '00000000-0000-4000-8000-000000000001';
const { id: _id, code: _code, active: _a, modifiedAt: _m, addedBy: _b, ...fields } = existing;
const input: CreateBookInput = { ...fields, stock: 2, clientRequestId: ID };

const refusing: FlushDeps = {
  now: () => Date.now() + 60_000,
  sendBooks: async (list) =>
    list.map((b) => ({
      clientRequestId: b.clientRequestId,
      status: 'rejected',
      book: null,
      reason: 'duplicate',
      existing,
    })),
  sendMovements: async (list) =>
    list.map((m) => ({
      clientRequestId: m.clientRequestId,
      status: 'rejected',
      stock: 3,
      reason: 'recent_restock',
      other: { staffName: 'Ricardo', quantity: 3, occurredAt: m.occurredAt },
    })),
};

beforeEach(async () => {
  await db.delete();
  await db.open();
});

describe('a book somebody else added first', () => {
  beforeEach(async () => {
    await queueNewBook(input);
    await flushOutbox(refusing);
    expect((await listConflicts())[0]?.conflict?.existing?.addedBy).toBe('Ricardo');
    expect((await db.books.toArray()).map((b) => b.id)).toEqual([existing.id]);
  });

  it('overlap: drops ours', async () => {
    await resolveConflict(ID, 'overlap');
    expect(await db.outbox.count()).toBe(0);
    expect((await db.books.get(existing.id))?.stock).toBe(3);
  });

  it('merge: adds our copies to the existing book', async () => {
    await resolveConflict(ID, 'merge');
    const [item] = await db.outbox.toArray();
    expect(item?.payload).toMatchObject({ type: 'Restock', quantity: 2, keepBoth: true });
    expect((await db.books.get(existing.id))?.stock).toBe(5);
  });

  it('separate: sends ours again as a different book', async () => {
    await resolveConflict(ID, 'separate');
    const [item] = await db.outbox.toArray();
    expect(item).toMatchObject({ status: 'pending', payload: { allowSameIsbn: true } });
    expect(await db.books.count()).toBe(2);
  });
});

it('copies added at the same time are counted only after the answer', async () => {
  await db.books.put(existing);
  const id = await recordMovement(existing, { type: 'Restock', quantity: 3 });
  expect((await db.books.get(existing.id))?.stock).toBe(6);
  await flushOutbox(refusing);
  expect((await db.books.get(existing.id))?.stock).toBe(3);
  await resolveConflict(id, 'merge');
  expect((await db.books.get(existing.id))?.stock).toBe(6);
  expect((await db.outbox.get(id))?.status).toBe('pending');
});
