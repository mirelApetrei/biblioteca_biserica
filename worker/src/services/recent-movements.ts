// Keeps the last 300 movements in KV so history screens cost zero Airtable calls.
import type { Movement } from '@librarie/shared';
import { putWithRetry } from '../lib/kv-put';

const KEY = 'movements:recent';
const MAX = 300;

/** Newest first. */
export async function listRecentMovements(kv: KVNamespace): Promise<Movement[]> {
  return (await kv.get<Movement[]>(KEY, 'json')) ?? [];
}

/** Prepends movements and trims the list to MAX entries. */
export async function addRecentMovements(kv: KVNamespace, added: Movement[]): Promise<void> {
  const current = await listRecentMovements(kv);
  const next = [...added.slice().reverse(), ...current].slice(0, MAX);
  await putWithRetry(kv, KEY, JSON.stringify(next));
}
