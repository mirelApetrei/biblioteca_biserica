// End-to-end tests of the HTTP layer through Hono's app.request().
import type { Adder, SessionUser } from '@librarie/shared';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { app } from '../src';
import type { Env } from '../src/env';
import { refreshUsers } from '../src/services/users';
import { createFakeAirtable } from './fake-airtable';
import { createFakeKv } from './fake-kv';
import { createFakeLoginGate } from './fake-login-gate';

const ORIGIN = 'https://user.github.io';
const ADMIN = 'admin@example.com';
const STAFF = 'ana@example.com';
const VIEWER = 'pastor@example.com';

const userRow = (Name: string, Email: string, Role: string, Active = true) => ({
  id: `rec${Name}`,
  createdTime: '2026-12-01T00:00:00.000Z',
  fields: { Name, Email, Role, Active },
});

async function makeEnv(): Promise<Env> {
  const env: Env = {
    KV: createFakeKv(),
    LOGIN_GATE: createFakeLoginGate(),
    WRITE_QUEUE: {} as DurableObjectNamespace,
    AIRTABLE_PAT: 'x',
    AIRTABLE_BASE_ID: 'appX',
    JWT_SECRET: 'test-secret-with-enough-length-1234567890',
    ADMIN_EMAIL: 'Admin@Example.com',
    MAIL_URL: 'https://mail.example.com',
    MAIL_KEY: 'mail-key',
    ALLOWED_ORIGINS: ORIGIN,
    PUBLIC_BASE_URL: 'https://api.example.com',
    CONTACT_EMAIL: 'a@b.c',
    MONTHLY_CALL_LIMIT: '1000',
    IMAGE_STORE: 'kv',
    REPORT_START: '2026-12-14',
  };
  const Users = [
    userRow('Ana', ' Ana@Example.com ', 'Bibliotecar'),
    userRow('Pastor', VIEWER, 'Doar citire'),
    userRow('Fost', 'fost@example.com', 'Admin', false),
    userRow('Gresit', 'gresit@example.com', 'Altceva'),
  ];
  await refreshUsers(env.KV, createFakeAirtable({ Users }));
  return env;
}

let mails: { to: string; text: string; key: string }[] = [];
let mailWorks = true;
beforeEach(() => {
  mails = [];
  mailWorks = true;
  vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
    if (url !== 'https://mail.example.com') throw new Error(`unexpected fetch: ${url}`);
    if (mailWorks) mails.push(JSON.parse(String(init.body)));
    return Response.json({ ok: mailWorks });
  });
});
afterEach(() => vi.unstubAllGlobals());

const call = (env: Env, method: string, path: string, body?: unknown, token?: string) =>
  app.request(
    path,
    {
      method,
      headers: {
        'Content-Type': 'application/json',
        Origin: ORIGIN,
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    },
    env,
  );

const requestCode = (env: Env, email: string) => call(env, 'POST', '/auth/request-code', { email });
const verifyCode = (env: Env, email: string, code: string) =>
  call(env, 'POST', '/auth/verify-code', { email, code });
const lastCode = () => /\d{6}/.exec(mails.at(-1)?.text ?? '')?.[0] ?? '';

async function login(env: Env, email: string) {
  await requestCode(env, email);
  const res = await verifyCode(env, email, lastCode());
  expect(res.status).toBe(200);
  return (await res.json()) as SessionUser & { token: string };
}

describe('worker app', () => {
  it('answers /health with CORS for the allowed origin', async () => {
    const res = await call(await makeEnv(), 'GET', '/health');
    expect(res.status).toBe(200);
    expect(res.headers.get('Access-Control-Allow-Origin')).toBe(ORIGIN);
  });

  it('rejects unknown origins', async () => {
    const init = { headers: { Origin: 'https://evil.com' } };
    expect((await app.request('/health', init, await makeEnv())).status).toBe(403);
  });

  it('requires a token for protected routes', async () => {
    expect((await call(await makeEnv(), 'GET', '/catalog')).status).toBe(401);
  });

  it('shows visitors the visible books without any private field', async () => {
    const env = await makeEnv();
    expect((await call(env, 'GET', '/public/catalog')).status).toBe(503);
    const book = { title: 'Pace', authors: ['A'], price: 5, currency: 'EUR', categoryId: 'c1' };
    const secret = {
      addedBy: 'Ana',
      location: 'R1',
      code: 'INT-1',
      lowStockAt: 1,
      modifiedAt: 'x',
    };
    const snapshot = {
      version: 'v',
      generatedAt: 'x',
      books: [
        { ...book, ...secret, id: 'rec1', stock: -2, active: true },
        { ...book, ...secret, id: 'rec2', stock: 3, active: false },
      ],
      categories: [
        { id: 'c1', name: 'Biblii', color: '', sortOrder: 1 },
        { id: 'c2', name: 'Goală', color: '', sortOrder: 2 },
      ],
    };
    await env.KV.put('snapshot:v1', JSON.stringify(snapshot));
    const res = await call(env, 'GET', '/public/catalog');
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({
      books: [{ ...book, id: 'rec1', stock: 0 }],
      categories: [snapshot.categories[0]],
    });
    expect((await call(env, 'POST', '/public/catalog', {})).status).toBe(404);
  });
});

describe('login by email', () => {
  it('gives each person the role from the Users table', async () => {
    const env = await makeEnv();
    expect(await login(env, ADMIN)).toMatchObject({ email: ADMIN, role: 'admin' });
    expect(await login(env, 'ANA@example.com')).toMatchObject({ name: 'Ana', role: 'staff' });
    expect(await login(env, VIEWER)).toMatchObject({ name: 'Pastor', role: 'viewer' });
    expect(mails[0]).toMatchObject({ to: ADMIN, key: 'mail-key' });
  });

  it('answers the same for unknown, inactive or wrongly configured people, without email', async () => {
    const env = await makeEnv();
    for (const email of ['x@example.com', 'fost@example.com', 'gresit@example.com']) {
      expect((await requestCode(env, email)).status).toBe(200);
      expect((await verifyCode(env, email, '123456')).status).toBe(401);
    }
    expect(mails).toHaveLength(0);
  });

  it('refuses a code that belongs to someone else', async () => {
    const env = await makeEnv();
    await requestCode(env, STAFF);
    expect((await verifyCode(env, ADMIN, lastCode())).status).toBe(401);
  });

  it('reports a failed email and lets the person retry at once', async () => {
    const env = await makeEnv();
    mailWorks = false;
    expect((await requestCode(env, STAFF)).status).toBe(502);
    mailWorks = true;
    expect((await requestCode(env, STAFF)).status).toBe(200);
    expect(mails).toHaveLength(1);
  });

  it('cuts access as soon as someone is removed from the table', async () => {
    const env = await makeEnv();
    const { token } = await login(env, STAFF);
    expect((await call(env, 'GET', '/auth/me', undefined, token)).status).toBe(200);
    await refreshUsers(env.KV, createFakeAirtable({ Users: [] }));
    expect((await call(env, 'GET', '/auth/me', undefined, token)).status).toBe(401);
  });
});

/** The admin lets Ana add books until a moment (null = no longer). */
async function allowStaff(env: Env, adminToken: string, until: string | null) {
  const res = await call(env, 'POST', '/adders', { emails: [STAFF], until }, adminToken);
  expect(res.status).toBe(200);
  return (await res.json()) as { adders: Adder[] };
}
const inOneHour = () => new Date(Date.now() + 3.6e6).toISOString();

describe('permissions', () => {
  const movement = (type: string) => ({
    movements: [
      {
        clientRequestId: crypto.randomUUID(),
        bookId: 'recAAAAAAAAAAAAAA',
        type,
        quantity: 1,
        unitPrice: 10,
        occurredAt: new Date().toISOString(),
      },
    ],
  });

  it('lets the viewer read but never write', async () => {
    const env = await makeEnv();
    await env.KV.put(
      'snapshot:v1',
      JSON.stringify({ version: 'v', generatedAt: '', books: [], categories: [] }),
    );
    const { token } = await login(env, VIEWER);
    expect((await call(env, 'GET', '/catalog', undefined, token)).status).toBe(200);
    expect((await call(env, 'GET', '/movements', undefined, token)).status).toBe(200);
    expect((await call(env, 'POST', '/movements', movement('Sale'), token)).status).toBe(403);
  });

  it('lets librarians sell, but not correct; copies only when allowed', async () => {
    const env = await makeEnv();
    await env.KV.put(
      'snapshot:v1',
      JSON.stringify({ version: 'v', generatedAt: '', books: [], categories: [] }),
    );
    const { token } = await login(env, STAFF);
    expect((await call(env, 'POST', '/movements', movement('Sale'), token)).status).toBe(200);
    const both = {
      movements: [...movement('Restock').movements, ...movement('Sale').movements],
    };
    const reasons = async () => {
      const res = await call(env, 'POST', '/movements', both, token);
      const { results } = (await res.json()) as { results: { reason?: string }[] };
      return results.map((r) => r.reason);
    };
    expect(await reasons()).toEqual(['add_closed', 'unknown_book']);
    await allowStaff(env, (await login(env, ADMIN)).token, inOneHour());
    expect(await reasons()).toEqual(['unknown_book', 'unknown_book']);
    expect((await call(env, 'POST', '/movements', movement('Adjustment'), token)).status).toBe(403);
  });

  it('keeps editing, deleting, reports and refresh for the admin', async () => {
    const env = await makeEnv();
    for (const email of [STAFF, VIEWER]) {
      const { token } = await login(env, email);
      const routes: [string, string][] = [
        ['PATCH', '/books/recAAAAAAAAAAAAAA'],
        ['DELETE', '/books/recAAAAAAAAAAAAAA'],
        ['GET', '/usage'],
        ['POST', '/admin/refresh'],
        ['GET', '/admin/report?period=current'],
        ['POST', '/admin/report/send'],
      ];
      for (const [method, path] of routes) {
        const body = method === 'GET' ? undefined : {};
        expect((await call(env, method, path, body, token)).status, `${method} ${path}`).toBe(403);
      }
    }
    const { token } = await login(env, ADMIN);
    expect((await call(env, 'GET', '/usage', undefined, token)).status).toBe(200);
  });

  it('lets librarians add books only while the admin allows it, the viewer never', async () => {
    const env = await makeEnv();
    const routes: [string, string][] = [
      ['POST', '/books'],
      ['GET', '/isbn/not-a-code'],
    ];
    const viewer = await login(env, VIEWER);
    const staff = await login(env, STAFF);
    const admin = await login(env, ADMIN);
    const statuses = (token: string) =>
      Promise.all(
        routes.map(async ([method, path]) => {
          const body = method === 'GET' ? undefined : {};
          return (await call(env, method, path, body, token)).status;
        }),
      );
    expect(await statuses(staff.token)).toEqual([403, 403]);
    expect((await allowStaff(env, admin.token, inOneHour())).adders).toMatchObject([
      { name: 'Ana', email: STAFF },
    ]);
    expect(await statuses(staff.token)).toEqual([400, 400]); // allowed in, but the data is wrong
    expect(await statuses(viewer.token)).toEqual([403, 403]);

    const me = await call(env, 'GET', '/auth/me', undefined, staff.token);
    expect(Date.parse(((await me.json()) as SessionUser).addUntil ?? '')).toBeGreaterThan(
      Date.now(),
    );
    const notices = await call(env, 'POST', '/sales/notices', undefined, staff.token);
    expect(((await notices.json()) as { notices: unknown[] }).notices).toHaveLength(1);

    await allowStaff(env, admin.token, null);
    expect(await statuses(staff.token)).toEqual([403, 403]);
    await allowStaff(env, admin.token, new Date(Date.now() - 1000).toISOString()); // already over
    expect(await statuses(staff.token)).toEqual([403, 403]);
  });

  it('lets nobody but the admin give permission, and only to librarians', async () => {
    const env = await makeEnv();
    const until = inOneHour();
    let viewerToken = '';
    for (const email of [STAFF, VIEWER]) {
      const { token } = await login(env, email);
      if (email === VIEWER) viewerToken = token;
      const body = { emails: [email], until };
      expect((await call(env, 'POST', '/adders', body, token)).status).toBe(403);
      expect((await call(env, 'GET', '/adders', undefined, token)).status).toBe(403);
    }
    const { token } = await login(env, ADMIN);
    await call(env, 'POST', '/adders', { emails: [VIEWER], until }, token);
    expect((await call(env, 'POST', '/books', {}, viewerToken)).status).toBe(403);
  });

  it('lets only the admin confirm sales, and each librarian see only their own', async () => {
    const env = await makeEnv();
    const staff = await login(env, STAFF);
    const viewer = await login(env, VIEWER);
    const admin = await login(env, ADMIN);
    const ids = { ids: ['recAAAAAAAAAAAAAA'] };
    expect((await call(env, 'GET', '/sales/pending', undefined, viewer.token)).status).toBe(403);
    expect((await call(env, 'POST', '/sales/confirm', ids, staff.token)).status).toBe(403);
    expect((await call(env, 'POST', '/sales/cancel', ids, staff.token)).status).toBe(403);
    await env.KV.put(
      'sales:pending',
      JSON.stringify([
        { id: 'recS1', staffEmail: 'ana@example.com' },
        { id: 'recS2', staffEmail: 'dan@example.com' },
      ]),
    );
    const own = await call(env, 'GET', '/sales/pending', undefined, staff.token);
    expect(((await own.json()) as { sales: { id: string }[] }).sales.map((m) => m.id)).toEqual([
      'recS1',
    ]);
    const all = await call(env, 'GET', '/sales/pending', undefined, admin.token);
    expect(((await all.json()) as { sales: unknown[] }).sales).toHaveLength(2);
    expect((await call(env, 'POST', '/sales/notices', undefined, viewer.token)).status).toBe(200);
  });
});
