// Tests for the offline sale queue: idempotency, undo, and exactly-once delivery.
import type { MovementInput, MovementResult } from '@librarie/shared';
import { beforeEach, describe, expect, it } from 'vitest';
import { NetworkError } from '../api/http';
import { db } from '../db/db';
import { enqueue } from '../db/outbox.repo';
import { makeBook } from './fixtures';
import { type FlushDeps, flushOutbox } from './outbox.service';
import { recordMovement, recordSale, undoMovement, undoSale } from './sale.service';

const T0 = 1_800_000_000_000;
const book = makeBook({ stock: 10 });

/** A fake server that applies each request id once, like the real Worker. */
function fakeServer() {
  const applied = new Set<string>();
  const server = {
    applied,
    failNextResponse: false,
    deps(now: number): FlushDeps {
      return {
        now: () => now,
        sendBooks: async () => [],
        sendMovements: async (list: MovementInput[]) => {
          const results: MovementResult[] = list.map((m) => {
            const duplicate = applied.has(m.clientRequestId);
            applied.add(m.clientRequestId);
            return {
              clientRequestId: m.clientRequestId,
              status: duplicate ? 'duplicate' : 'applied',
              stock: 0,
            };
          });
          if (server.failNextResponse) {
            server.failNextResponse = false;
            throw new NetworkError('response lost');
          }
          return results;
        },
      };
    },
  };
  return server;
}

beforeEach(async () => {
  await db.delete();
  await db.open();
  await db.books.put(book);
});

describe('outbox', () => {
  it('updates stock immediately and holds sales during the undo window', async () => {
    await recordMovement(book, { type: 'Sale', quantity: 2, payment: 'Numerar' }, T0);
    expect((await db.books.get(book.id))?.stock).toBe(8);
    const server = fakeServer();
    const early = await flushOutbox(server.deps(T0 + 1000));
    expect(early.sent).toBe(0);
    expect(server.applied.size).toBe(0);
  });

  it('undo restores stock only inside the window', async () => {
    const id = await recordMovement(book, { type: 'Sale', quantity: 1, payment: 'Card' }, T0);
    expect(await undoMovement(id, T0 + 6000)).toBe(false);
    expect(await undoMovement(id, T0 + 1000)).toBe(true);
    expect((await db.books.get(book.id))?.stock).toBe(10);
    expect(await db.outbox.count()).toBe(0);
  });

  it('records and undoes a sale of several books as one', async () => {
    const other = makeBook({ id: 'recBBBBBBBBBBBBBB', stock: 4 });
    await db.books.put(other);
    const lines = [
      { book, quantity: 2 },
      { book: other, quantity: 1 },
    ];
    const ids = await recordSale(lines, 'Numerar', T0);
    expect((await db.books.get(book.id))?.stock).toBe(8);
    expect((await db.books.get(other.id))?.stock).toBe(3);
    expect(await undoSale(ids, T0 + 1000)).toBe(true);
    expect((await db.books.get(book.id))?.stock).toBe(10);
    expect((await db.books.get(other.id))?.stock).toBe(4);
    expect(await db.outbox.count()).toBe(0);
  });

  it('ignores a second enqueue with the same request id', async () => {
    const id = await recordMovement(book, { type: 'Sale', quantity: 1, payment: 'Numerar' }, T0);
    const item = await db.outbox.get(id);
    expect(item && (await enqueue(item))).toBe(false);
    expect(await db.outbox.count()).toBe(1);
  });

  it('5 offline sales reach the server exactly once, even if a response is lost', async () => {
    for (let i = 0; i < 5; i++)
      await recordMovement(book, { type: 'Sale', quantity: 1, payment: 'Numerar' }, T0 + i);
    const server = fakeServer();
    const later = T0 + 10_000;

    server.failNextResponse = true; // server applied them, but the phone never heard back
    const first = await flushOutbox(server.deps(later));
    expect(first.stopped).toBe(true);
    expect(await db.outbox.count()).toBe(5);

    const second = await flushOutbox(server.deps(later));
    expect(second.sent).toBe(5);
    expect(await db.outbox.count()).toBe(0);
    expect(server.applied.size).toBe(5);
  });
});
