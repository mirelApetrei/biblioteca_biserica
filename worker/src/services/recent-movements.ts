// Keeps the last 300 movements in KV so history screens cost zero Airtable calls.
import type { Movement, SaleStatus } from '@librarie/shared';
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

/** Updates the status of sales the admin confirmed or cancelled. */
export async function setRecentStatus(
  kv: KVNamespace,
  ids: readonly string[],
  status: SaleStatus,
): Promise<void> {
  const wanted = new Set(ids);
  const current = await listRecentMovements(kv);
  if (!current.some((m) => wanted.has(m.id))) return;
  const next = current.map((m) => (wanted.has(m.id) ? { ...m, status } : m));
  await putWithRetry(kv, KEY, JSON.stringify(next));
}

/** The book is gone: its recent movements remember the title. */
export async function keepDeletedTitle(
  kv: KVNamespace,
  bookId: string,
  bookTitle: string,
): Promise<void> {
  const current = await listRecentMovements(kv);
  if (!current.some((m) => m.bookId === bookId)) return;
  const next = current.map((m) => (m.bookId === bookId ? { ...m, bookTitle } : m));
  await putWithRetry(kv, KEY, JSON.stringify(next));
}
