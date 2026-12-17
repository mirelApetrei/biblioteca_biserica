// Operations on the offline outbox.
import { db, type OutboxItem } from './db';

/** Adds an item. Adding the same id twice is a no-op (idempotent). */
export async function enqueue(item: OutboxItem): Promise<boolean> {
  if (await db.outbox.get(item.id)) return false;
  await db.outbox.add(item);
  return true;
}

/** Pending items whose hold time has passed, oldest first. */
export async function dueItems(now: number): Promise<OutboxItem[]> {
  const pending = await db.outbox.where('status').equals('pending').sortBy('createdAt');
  return pending.filter((i) => i.releaseAt <= now);
}

/** All pending (not failed) items. */
export function pendingItems(): Promise<OutboxItem[]> {
  return db.outbox.where('status').equals('pending').toArray();
}

/** Removes items after the server accepted them. */
export async function removeItems(ids: string[]): Promise<void> {
  await db.outbox.bulkDelete(ids);
}

/** Counts a failed attempt but keeps the items pending (for retry later). */
export async function bumpAttempts(ids: string[]): Promise<void> {
  await db.outbox
    .where('id')
    .anyOf(ids)
    .modify((i) => {
      i.attempts += 1;
    });
}

/** Parks items that the server refused, so the user can see and discard them. */
export async function markFailed(ids: string[], error: string): Promise<void> {
  await db.outbox
    .where('id')
    .anyOf(ids)
    .modify((i) => {
      i.status = 'failed';
      i.error = error;
    });
}

/** Moves items between "to be sent" and "kept until adding is allowed". */
export async function setStatus(ids: string[], status: 'pending' | 'closed'): Promise<void> {
  await db.outbox.where('id').anyOf(ids).modify({ status });
}

/** Points queued movements at the real book id once a temporary book is created. */
export async function remapBookId(tempId: string, realId: string): Promise<void> {
  await db.outbox
    .where('kind')
    .equals('movement')
    .modify((i) => {
      const payload = i.payload as { bookId: string };
      if (payload.bookId === tempId) payload.bookId = realId;
    });
}

/** Parks an item until the person says whether it repeats somebody else's. */
export async function markConflict(id: string, conflict: OutboxItem['conflict']): Promise<void> {
  await db.outbox.update(id, { status: 'conflict', conflict });
}
