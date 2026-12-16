// Somebody else added the same book (or copies of it) first: what to do with ours.
import type { Book, CreateBookInput, MovementInput } from '@librarie/shared';
import { stockDelta } from '@librarie/shared';
import { addStock } from '../db/books.repo';
import { db, type OutboxItem, TEMP_PREFIX } from '../db/db';
import { remapBookId } from '../db/outbox.repo';
import { putTempBook } from './book.service';
import { recordMovement } from './sale.service';

/** overlap = the same copies were scanned twice, merge = add my copies, separate = another book. */
export type ConflictChoice = 'overlap' | 'merge' | 'separate';

export const isBookConflict = (item: OutboxItem) => item.kind === 'book';

/** Waiting questions, oldest first. */
export function listConflicts(): Promise<OutboxItem[]> {
  return db.outbox.where('status').equals('conflict').sortBy('createdAt');
}

async function resolveBook(item: OutboxItem, existing: Book, choice: ConflictChoice) {
  const input = item.payload as CreateBookInput;
  if (choice === 'separate') {
    await putTempBook(input, item.createdAt);
    await requeue(item, { ...input, allowSameIsbn: true });
    return;
  }
  // Anything already recorded for our copy (a sale, for example) belongs to the existing book.
  await remapBookId(`${TEMP_PREFIX}${item.id}`, existing.id);
  await db.outbox.delete(item.id);
  if (choice === 'merge' && input.stock > 0) {
    await recordMovement(existing, { type: 'Restock', quantity: input.stock, keepBoth: true });
  }
}

async function resolveRestock(item: OutboxItem, choice: ConflictChoice) {
  if (choice === 'overlap') return void (await db.outbox.delete(item.id));
  const input = item.payload as MovementInput;
  await addStock(input.bookId, stockDelta(input.type, input.quantity));
  await requeue(item, { ...input, keepBoth: true });
}

const requeue = (item: OutboxItem, payload: OutboxItem['payload']) =>
  db.outbox.put({ ...item, payload, status: 'pending', conflict: undefined });

/** Applies the person's answer. Works offline: the result is sent with the next sync. */
export async function resolveConflict(id: string, choice: ConflictChoice): Promise<void> {
  await db.transaction('rw', db.books, db.outbox, async () => {
    const item = await db.outbox.get(id);
    if (item?.status !== 'conflict') return;
    const existing = item.conflict?.existing;
    if (item.kind === 'movement') await resolveRestock(item, choice);
    else if (existing) await resolveBook(item, existing, choice);
  });
}
