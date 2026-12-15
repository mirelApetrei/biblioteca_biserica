// Tests for applying movements: idempotency, batching and the Airtable call budget.
import type { MovementInput } from '@librarie/shared';
import { describe, expect, it } from 'vitest';
import { bookRecord, createFakeAirtable } from '../../test/fake-airtable';
import { createFakeKv } from '../../test/fake-kv';
import { applyMovements } from './stock';

const A = 'recAAAAAAAAAAAAAA';
const ANA = { name: 'Ana', email: 'ana@example.com', role: 'staff' } as const;
const MIREL = { name: 'Mirel', email: 'admin@example.com', role: 'admin' } as const;
const B = 'recBBBBBBBBBBBBBB';
const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;

const sale = (n: number, bookId = A, quantity = 1): MovementInput => ({
  clientRequestId: uuid(n),
  bookId,
  type: 'Sale',
  quantity,
  unitPrice: 35,
  payment: 'Numerar',
  occurredAt: '2026-11-16T12:00:00.000Z',
  note: '',
});

function setup() {
  const api = createFakeAirtable({
    Books: [bookRecord(A, 5), bookRecord(B, 2)],
    Categories: [],
  });
  return { api, kv: createFakeKv() };
}

describe('applyMovements', () => {
  it('applies a batch with exactly 2 Airtable write calls', async () => {
    const deps = setup();
    deps.api.calls.length = 0;
    const results = await applyMovements(deps, [sale(1), sale(2), sale(3, B)], ANA);
    expect(results.map((r) => r.stock)).toEqual([4, 3, 1]);
    const writes = deps.api.calls.filter((c) => !c.startsWith('list'));
    expect(writes).toEqual(['create:Movements', 'update:Books']);
  });

  it('records the currency: the one sent, or else the one of the book', async () => {
    const api = createFakeAirtable({
      Books: [bookRecord(A, 5), bookRecord(B, 2, { Currency: 'EUR' })],
      Categories: [],
      Movements: [],
    });
    const deps = { api, kv: createFakeKv() };
    await applyMovements(deps, [{ ...sale(1), currency: 'EUR' }, sale(2), sale(3, B)], ANA);
    const rows = await api.list('Movements');
    expect(rows.map((r) => r.fields.Currency)).toEqual(['EUR', 'RON', 'EUR']);
  });

  it('ignores a request id that was already applied (idempotent retry)', async () => {
    const deps = setup();
    await applyMovements(deps, [sale(1)], ANA);
    const again = await applyMovements(deps, [sale(1)], ANA);
    expect(again[0]?.status).toBe('duplicate');
    expect(again[0]?.stock).toBe(4);
  });

  it('accepts sales that push stock below zero', async () => {
    const deps = setup();
    const [result] = await applyMovements(deps, [sale(1, B, 3)], ANA);
    expect(result).toMatchObject({ status: 'applied', stock: -1 });
  });

  it('rejects unknown books without calling Airtable writes', async () => {
    const deps = setup();
    const [result] = await applyMovements(deps, [sale(1, 'recZZZZZZZZZZZZZZ')], ANA);
    expect(result?.status).toBe('rejected');
    expect(deps.api.calls.some((c) => c.startsWith('create'))).toBe(false);
  });

  it('restocks and adjusts', async () => {
    const deps = setup();
    const restock = { ...sale(1), type: 'Restock', quantity: 10 } as MovementInput;
    const adjust = { ...sale(2), type: 'Adjustment', quantity: -3 } as MovementInput;
    const results = await applyMovements(deps, [restock, adjust], MIREL);
    expect(results.map((r) => r.stock)).toEqual([15, 12]);
  });
});
