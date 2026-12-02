// End-to-end tests of the HTTP layer through Hono's app.request().
import { describe, expect, it } from 'vitest';
import { app } from '../src';
import type { Env } from '../src/env';
import { hashPin, PBKDF2_ITERATIONS, randomSalt } from '../src/lib/pbkdf2';
import { createFakeKv } from './fake-kv';

const ORIGIN = 'https://user.github.io';

async function makeEnv(): Promise<Env> {
  const salt = randomSalt();
  const staff = [
    {
      name: 'Mirel',
      role: 'admin',
      salt,
      pinHash: await hashPin('123456', salt),
      iterations: PBKDF2_ITERATIONS,
    },
  ];
  return {
    KV: createFakeKv(),
    AIRTABLE_PAT: 'x',
    AIRTABLE_BASE_ID: 'appX',
    JWT_SECRET: 'test-secret-with-enough-length-1234567890',
    STAFF: JSON.stringify(staff),
    ALLOWED_ORIGINS: ORIGIN,
    PUBLIC_BASE_URL: 'https://api.example.com',
    CONTACT_EMAIL: 'a@b.c',
    MONTHLY_CALL_LIMIT: '1000',
    IMAGE_STORE: 'kv',
  };
}

const login = (env: Env, pin: string) =>
  app.request(
    '/auth/login',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: ORIGIN },
      body: JSON.stringify({ name: 'Mirel', pin }),
    },
    env,
  );

describe('worker app', () => {
  it('answers /health with CORS for the allowed origin', async () => {
    const res = await app.request('/health', { headers: { Origin: ORIGIN } }, await makeEnv());
    expect(res.status).toBe(200);
    expect(res.headers.get('Access-Control-Allow-Origin')).toBe(ORIGIN);
  });

  it('rejects unknown origins', async () => {
    const res = await app.request(
      '/health',
      { headers: { Origin: 'https://evil.com' } },
      await makeEnv(),
    );
    expect(res.status).toBe(403);
  });

  it('requires a token for protected routes', async () => {
    const res = await app.request('/catalog', {}, await makeEnv());
    expect(res.status).toBe(401);
  });

  it('logs in with the right PIN and returns a usable token', async () => {
    const env = await makeEnv();
    const res = await login(env, '123456');
    expect(res.status).toBe(200);
    const { token } = (await res.json()) as { token: string };
    const usage = await app.request(
      '/usage',
      { headers: { Authorization: `Bearer ${token}` } },
      env,
    );
    expect(usage.status).toBe(200);
  });

  it('locks the account after 5 wrong PINs', async () => {
    const env = await makeEnv();
    for (let i = 0; i < 5; i++) expect((await login(env, '000000')).status).toBe(401);
    expect((await login(env, '123456')).status).toBe(429);
  });
});
