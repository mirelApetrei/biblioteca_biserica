// Tests for the Airtable call budget and the KV write retry.
import { describe, expect, it } from 'vitest';
import { createFakeKv } from '../../test/fake-kv';
import { putWithRetry } from '../lib/kv-put';
import { countCall, getUsage } from './usage';

const now = new Date('2026-11-16T10:00:00Z');

describe('call budget', () => {
  it('reserves several calls in one write and refuses a reservation that does not fit', async () => {
    const env = { KV: createFakeKv(), MONTHLY_CALL_LIMIT: '1000' };
    await env.KV.put('usage:2026-11', '998');
    await countCall(env, 2, now);
    expect((await getUsage(env, now)).used).toBe(1000);
    await expect(countCall(env, 1, now)).rejects.toMatchObject({ status: 429 });
  });

  it('retries a KV write once after a 429-style failure', async () => {
    const kv = createFakeKv();
    let failures = 1;
    const flaky = {
      put: async (k: string, v: string) => {
        if (failures-- > 0) throw new Error('KV PUT failed: 429');
        await kv.put(k, v);
      },
    } as unknown as KVNamespace;
    await putWithRetry(flaky, 'k', 'v', undefined, async () => {});
    expect(await kv.get('k')).toBe('v');
  });
});
