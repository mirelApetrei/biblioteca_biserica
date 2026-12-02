// Pulls the catalog snapshot from the Worker into the local database.
import { type MovementInput, stockDelta } from '@librarie/shared';
import { fetchCatalog } from '../api/catalog.api';
import { addStock, replaceCatalog } from '../db/books.repo';
import { getMeta, setMeta } from '../db/meta.repo';
import { pendingItems } from '../db/outbox.repo';

/** Re-applies queued movements on top of fresh server stock so the UI never jumps back. */
async function reapplyPending(): Promise<void> {
  for (const item of await pendingItems()) {
    if (item.kind !== 'movement') continue;
    const m = item.payload as MovementInput;
    await addStock(m.bookId, stockDelta(m.type, m.quantity));
  }
}

/** Downloads the catalog if it changed. Costs zero Airtable calls (served from KV). */
export async function syncCatalog(): Promise<'updated' | 'unchanged'> {
  const response = await fetchCatalog(await getMeta<string>('catalogVersion'));
  await setMeta('lastSyncAt', Date.now());
  if (response.notModified || !response.snapshot) return 'unchanged';
  await replaceCatalog(response.snapshot.books, response.snapshot.categories);
  await reapplyPending();
  await setMeta('catalogVersion', response.snapshot.version);
  return 'updated';
}
