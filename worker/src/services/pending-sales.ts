// Librarians' sales waiting for the admin, kept in KV so listing them costs no Airtable call.
import type { Movement } from '@librarie/shared';
import { putWithRetry } from '../lib/kv-put';

const KEY = 'sales:pending';

/** Oldest first. */
export async function listPendingSales(kv: KVNamespace): Promise<Movement[]> {
  return (await kv.get<Movement[]>(KEY, 'json')) ?? [];
}

export async function addPendingSales(kv: KVNamespace, added: Movement[]): Promise<void> {
  if (added.length === 0) return;
  await putWithRetry(kv, KEY, JSON.stringify([...(await listPendingSales(kv)), ...added]));
}

/** Removes the given sales and returns them (unknown ids are ignored). */
export async function takePendingSales(
  kv: KVNamespace,
  ids: readonly string[],
): Promise<Movement[]> {
  const all = await listPendingSales(kv);
  const wanted = new Set(ids);
  const taken = all.filter((m) => wanted.has(m.id));
  if (taken.length > 0) {
    await putWithRetry(kv, KEY, JSON.stringify(all.filter((m) => !wanted.has(m.id))));
  }
  return taken;
}
