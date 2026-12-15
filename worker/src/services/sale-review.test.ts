// Tests for librarians' sales: waiting, confirmed, cancelled (stock comes back), messages, morning email.
import type { MovementInput } from '@librarie/shared';
import { describe, expect, it } from 'vitest';
import { bookRecord, createFakeAirtable } from '../../test/fake-airtable';
import { createFakeKv } from '../../test/fake-kv';
import type { Env } from '../env';
import { takeNotices } from './notices';
import { listPendingSales } from './pending-sales';
import { listRecentMovements } from './recent-movements';
import { sendSaleDigest } from './sale-digest';
import { decideSales } from './sale-review';
import { loadSnapshot } from './snapshot';
import { applyMovements } from './stock';

const A = 'recAAAAAAAAAAAAAA';
const ANA = { name: 'Ana', email: 'ana@example.com', role: 'staff' } as const;
const ADMIN = { name: 'Mirel', email: 'admin@example.com', role: 'admin' } as const;
const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const sale = (n: number, quantity = 1): MovementInput => ({
  clientRequestId: uuid(n),
  bookId: A,
  type: 'Sale',
  quantity,
  unitPrice: 20,
  currency: 'EUR',
  payment: 'Numerar',
  occurredAt: '2026-12-13T11:00:00.000Z',
  note: '',
});

function setup() {
  const api = createFakeAirtable({ Books: [bookRecord(A, 5)], Categories: [], Movements: [] });
  return { api, kv: createFakeKv() };
}

describe('sale review', () => {
  it("keeps a librarian's sale waiting, but not the admin's", async () => {
    const deps = setup();
    await applyMovements(deps, [sale(1, 2)], ANA);
    await applyMovements(deps, [sale(2)], ADMIN);
    const rows = await deps.api.list('Movements');
    expect(rows.map((r) => r.fields.Status)).toEqual(['Pending', 'Confirmed']);
    const pending = await listPendingSales(deps.kv);
    expect(pending).toHaveLength(1);
    expect(pending[0]).toMatchObject({ staffEmail: 'ana@example.com', quantity: 2 });
    expect((await loadSnapshot(deps)).books[0]?.stock).toBe(2);
  });

  it('confirms: the sale stops waiting and the librarian gets a message', async () => {
    const deps = setup();
    await applyMovements(deps, [sale(1)], ANA);
    const [waiting] = await listPendingSales(deps.kv);
    expect(await decideSales(deps, [waiting?.id ?? ''], 'Confirmed', 'Mirel')).toBe(1);
    expect(await listPendingSales(deps.kv)).toEqual([]);
    const [row] = await deps.api.list('Movements');
    expect(row?.fields).toMatchObject({ Status: 'Confirmed', ConfirmedBy: 'Mirel' });
    expect((await listRecentMovements(deps.kv))[0]?.status).toBe('Confirmed');
    const notices = await takeNotices(deps.kv, 'ana@example.com');
    expect(notices[0]?.text).toContain('Vânzări înregistrate');
    expect(await takeNotices(deps.kv, 'ana@example.com')).toEqual([]);
    expect(await decideSales(deps, [waiting?.id ?? ''], 'Confirmed', 'Mirel')).toBe(0);
  });

  it('cancels: the copies go back on the shelf', async () => {
    const deps = setup();
    await applyMovements(deps, [sale(1, 3)], ANA);
    const [waiting] = await listPendingSales(deps.kv);
    await decideSales(deps, [waiting?.id ?? ''], 'Cancelled', 'Mirel');
    expect((await loadSnapshot(deps)).books[0]?.stock).toBe(5);
    expect((await deps.api.list('Movements'))[0]?.fields.Status).toBe('Cancelled');
  });

  it('emails the admin at 08:00 German time, once, about earlier days only', async () => {
    const deps = setup();
    await applyMovements(deps, [sale(1, 2)], ANA);
    const mails: string[] = [];
    const env = {
      ADMIN_EMAIL: 'admin@example.com',
      MAIL_URL: 'https://mail.example.com',
      MAIL_KEY: 'k',
      APP_URL: 'https://app.example.com/',
    } as Env;
    const realFetch = globalThis.fetch;
    globalThis.fetch = (async (_url: string, init: RequestInit) => {
      mails.push(String(init.body));
      return new Response(JSON.stringify({ ok: true }));
    }) as typeof fetch;
    try {
      const at = (iso: string) => sendSaleDigest(deps, env, Date.parse(iso));
      expect(await at('2026-12-14T06:00:00.000Z')).toBe(false); // 07:00 in Germany
      expect(await at('2026-12-14T07:00:00.000Z')).toBe(true); // 08:00
      expect(await at('2026-12-14T07:00:00.000Z')).toBe(false); // already sent today
    } finally {
      globalThis.fetch = realFetch;
    }
    expect(mails).toHaveLength(1);
    expect(mails[0]).toContain('Ana a vândut 2 cărți');
    expect(mails[0]).toContain('#/confirm');
  });
});
