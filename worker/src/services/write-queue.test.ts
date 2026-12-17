// Several phones saving at once: nothing is lost, repeats are noticed. Plus deleting a book.

import { describe, expect, it } from 'vitest';
import { bookRecord, createFakeAirtable } from '../../test/fake-airtable';
import { createFakeKv } from '../../test/fake-kv';
import type { Env } from '../env';
import { deleteBook } from './delete-book';
import { createImageStore } from './image-store';
import { listRecentMovements } from './recent-movements';
import { loadSnapshot } from './snapshot';
import { applyMovements } from './stock';
import { purgeExpired, strongKv } from './strong-kv';
import { makeWriteQueue, skipsQueue } from './write-queue';

const A = 'recAAAAAAAAAAAAAA';
const ANA = { name: 'Ana', email: 'ana@example.com', role: 'staff' } as const;
const ADMIN = { name: 'Mirel', email: 'admin@example.com', role: 'admin' } as const;
const move = (type: 'Sale' | 'Restock', quantity = 1, extra = {}) => ({
  clientRequestId: crypto.randomUUID(),
  bookId: A,
  type,
  quantity,
  unitPrice: 10,
  currency: 'EUR' as const,
  occurredAt: '2026-12-16T10:00:00.000Z',
  note: '',
  ...extra,
});

/** Durable Object storage on a Map; every call waits a little, like the real one. */
function fakeStorage() {
  const data = new Map<string, unknown>();
  const storage = {
    get: async (key: string) => structuredClone(data.get(key)),
    put: async (key: string | Record<string, unknown>, value?: unknown) => {
      const entries = typeof key === 'string' ? { [key]: value } : key;
      for (const [k, v] of Object.entries(entries)) data.set(k, structuredClone(v));
    },
    delete: async (key: string) => data.delete(key),
    list: async ({ prefix }: { prefix: string }) =>
      new Map([...data].filter(([k]) => k.startsWith(prefix))),
  };
  return { data, storage: storage as unknown as DurableObjectStorage };
}

const setup = () => ({
  api: createFakeAirtable({ Books: [bookRecord(A, 10)], Categories: [], Movements: [] }),
  kv: createFakeKv(),
});

describe('write queue', () => {
  it('runs simultaneous changes one by one, even after one fails', async () => {
    const { api } = setup();
    let running = 0;
    const Queue = makeWriteQueue({
      jobs: { daily: async () => {}, morning: async () => {} },
      async fetch(request, env) {
        expect(++running).toBe(1);
        try {
          await new Promise((r) => setTimeout(r, 2));
          if (request.url.endsWith('/boom')) throw new Error('boom');
          return Response.json(await applyMovements({ api, kv: env.KV }, [move('Sale')], ANA));
        } finally {
          running--;
        }
      },
    });
    const queue = new Queue({ storage: fakeStorage().storage, waitUntil() {} }, {
      KV: createFakeKv(),
    } as Env);
    const post = (path: string) => queue.fetch(new Request(`https://x${path}`, { method: 'POST' }));
    const all = [post('/a'), post('/boom'), ...Array.from({ length: 6 }, () => post('/a'))];
    const done = await Promise.allSettled(all);
    expect(done.filter((r) => r.status === 'rejected')).toHaveLength(1);
    expect((await api.list('Books'))[0]?.fields.Stock).toBe(3);
  });

  it('only lets logins and photos around the queue', () => {
    const to = (path: string, method = 'GET') => new Request(`https://x${path}`, { method });
    expect(skipsQueue(to('/auth/verify-code', 'POST'))).toBe(true);
    expect(skipsQueue(to('/auth/me'))).toBe(false);
    expect(skipsQueue(to('/img/a.jpg'))).toBe(true);
    expect(skipsQueue(to('/books', 'POST'))).toBe(false);
    expect(skipsQueue(to('/imgs'))).toBe(false);
  });

  it('keeps shop data in its own storage, starting from what KV had', async () => {
    const real = createFakeKv();
    await real.put('snapshot:v1', '{"old":1}');
    const { storage, data } = fakeStorage();
    const kv = strongKv(storage, real);
    expect(await kv.get('snapshot:v1', 'json')).toEqual({ old: 1 });
    const big = JSON.stringify({ text: 'ă'.repeat(900_000) });
    await kv.put('snapshot:v1', big);
    expect(await kv.get('snapshot:v1')).toBe(big);
    expect(await real.get('snapshot:v1')).toBe('{"old":1}');
    await kv.delete('snapshot:v1');
    expect(await kv.get('snapshot:v1')).toBeNull();
    await kv.put('img:x', 'photo');
    expect(await real.get('img:x')).toBe('photo');
    await kv.put('idem:1', '1', { expirationTtl: 60 });
    await purgeExpired(storage, Date.now() + 61_000);
    expect(data.has('idem:1')).toBe(false);
  });
});

describe('overlapping restocks', () => {
  it('asks when somebody else has just added copies, unless both are wanted', async () => {
    const deps = setup();
    await applyMovements(deps, [move('Restock', 3)], ADMIN);
    const [asked] = await applyMovements(deps, [move('Restock', 3)], ANA);
    expect(asked).toMatchObject({
      reason: 'recent_restock',
      other: { staffName: 'Mirel', quantity: 3 },
    });
    const [kept] = await applyMovements(deps, [move('Restock', 3, { keepBoth: true })], ANA);
    expect(kept).toMatchObject({ status: 'applied', stock: 16 });
    const [later] = await applyMovements(
      deps,
      [move('Restock', 1, { occurredAt: '2026-12-16T12:00:00.000Z' })],
      ANA,
    );
    expect(later?.status).toBe('applied');
  });
});

describe('deleteBook', () => {
  const images = (kv: KVNamespace) => createImageStore({ IMAGE_STORE: 'kv', KV: kv } as Env);

  it('removes the book and its photos but keeps the sales with the title', async () => {
    const hash = 'a'.repeat(64);
    const photo = `https://api.example.com/img/${hash}.jpg`;
    const api = createFakeAirtable({
      Books: [bookRecord(A, 2, { CoverFrontUrl: photo })],
      Categories: [],
      Movements: [],
    });
    const deps = { api, kv: createFakeKv() };
    await deps.kv.put(`img:${hash}.jpg`, 'x');
    await applyMovements(deps, [move('Sale')], ADMIN);
    const [sale] = await api.list('Movements');
    const [row] = await api.list('Books');
    if (row) row.fields.Movements = [sale?.id];
    await deleteBook(deps, images(deps.kv), A);
    expect(await api.list('Books')).toEqual([]);
    expect((await loadSnapshot(deps)).books).toEqual([]);
    expect((await api.list('Movements'))[0]?.fields.DeletedTitle).toBe(`Carte ${A}`);
    expect((await listRecentMovements(deps.kv))[0]?.bookTitle).toBe(`Carte ${A}`);
    expect(await deps.kv.get(`img:${hash}.jpg`)).toBeNull();
  });

  it('waits until its sales are confirmed or cancelled', async () => {
    const deps = setup();
    await applyMovements(deps, [move('Sale')], ANA);
    await expect(deleteBook(deps, images(deps.kv), A)).rejects.toMatchObject({
      code: 'pending_sales',
    });
    expect((await loadSnapshot(deps)).books).toHaveLength(1);
  });
});
