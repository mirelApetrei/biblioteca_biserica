// The catalog snapshot in KV: served to the app with zero Airtable calls.
import type { Book, Snapshot } from '@librarie/shared';
import type { AirtableApi } from '../airtable/client';
import { recordToBook, recordToCategory } from '../airtable/mappers';
import { TABLES } from '../airtable/tables';
import { putWithRetry } from '../lib/kv-put';

const KEY = 'snapshot:v1';

/** Minimal dependencies shared by the services. */
export interface Deps {
  api: AirtableApi;
  kv: KVNamespace;
}

const newVersion = () => `${Date.now().toString(36)}-${crypto.randomUUID().slice(0, 4)}`;

/** Reads the snapshot from KV, or null if none was stored yet. */
export function readSnapshot(kv: KVNamespace): Promise<Snapshot | null> {
  return kv.get<Snapshot>(KEY, 'json');
}

/** Stores a snapshot (no expiry; the daily cron refreshes it). */
export async function writeSnapshot(kv: KVNamespace, snapshot: Snapshot): Promise<void> {
  await putWithRetry(kv, KEY, JSON.stringify(snapshot));
}

/** Re-reads Books and Categories from Airtable (about 5 calls for 400 books). */
export async function refreshSnapshot({ api, kv }: Deps): Promise<Snapshot> {
  // Sequential on purpose: parallel calls would race on the KV call counter.
  const books = await api.list(TABLES.books);
  const categories = await api.list(TABLES.categories);
  const snapshot: Snapshot = {
    version: newVersion(),
    generatedAt: new Date().toISOString(),
    books: books.map(recordToBook),
    categories: categories.map(recordToCategory).sort((a, b) => a.sortOrder - b.sortOrder),
  };
  await writeSnapshot(kv, snapshot);
  return snapshot;
}

/** Returns the stored snapshot, building it from Airtable on first use. */
export async function loadSnapshot(deps: Deps): Promise<Snapshot> {
  return (await readSnapshot(deps.kv)) ?? refreshSnapshot(deps);
}

/** Write-through: inserts or replaces books in the snapshot and bumps its version. */
export async function upsertBooks(kv: KVNamespace, snapshot: Snapshot, books: Book[]) {
  const byId = new Map(snapshot.books.map((b) => [b.id, b]));
  for (const book of books) byId.set(book.id, book);
  const next: Snapshot = { ...snapshot, version: newVersion(), books: [...byId.values()] };
  await writeSnapshot(kv, next);
  return next;
}

/** Takes a deleted book out of the snapshot. */
export async function removeBook(kv: KVNamespace, snapshot: Snapshot, id: string): Promise<void> {
  const books = snapshot.books.filter((b) => b.id !== id);
  await writeSnapshot(kv, { ...snapshot, version: newVersion(), books });
}
