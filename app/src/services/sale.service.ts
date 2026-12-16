// Sales, restocks and corrections: update stock locally at once, queue the change for the server.
import {
  type Book,
  currencyOf,
  type MovementInput,
  type MovementType,
  type Payment,
  stockDelta,
} from '@librarie/shared';
import { UNDO_WINDOW_MS } from '../config';
import { addStock } from '../db/books.repo';
import { db } from '../db/db';
import { enqueue } from '../db/outbox.repo';
import { newId } from '../lib/uuid';

export interface MovementDraft {
  type: MovementType;
  quantity: number;
  payment?: Payment;
  note?: string;
  /** Restock: somebody else has just added copies too, and both must be kept. */
  keepBoth?: boolean;
}

/**
 * Records a movement: stock changes immediately and the movement is queued.
 * Sales are held for the undo window before they may be sent. Returns the request id.
 */
export async function recordMovement(book: Book, draft: MovementDraft, now = Date.now()) {
  const id = newId();
  const payload: MovementInput = {
    clientRequestId: id,
    bookId: book.id,
    type: draft.type,
    quantity: draft.quantity,
    unitPrice: book.price,
    currency: currencyOf(book),
    payment: draft.type === 'Sale' ? draft.payment : undefined,
    occurredAt: new Date(now).toISOString(),
    note: draft.note ?? '',
    ...(draft.keepBoth ? { keepBoth: true } : {}),
  };
  const hold = draft.type === 'Sale' ? UNDO_WINDOW_MS : 0;
  await db.transaction('rw', db.books, db.outbox, async () => {
    await enqueue({
      id,
      kind: 'movement',
      payload,
      createdAt: now,
      releaseAt: now + hold,
      attempts: 0,
      status: 'pending',
    });
    await addStock(book.id, stockDelta(draft.type, draft.quantity));
  });
  return id;
}

export interface SaleLine {
  book: Book;
  quantity: number;
}

/** Sells several books together: either all of them are recorded or none. Returns their ids. */
export function recordSale(
  lines: SaleLine[],
  payment: Payment,
  now = Date.now(),
): Promise<string[]> {
  return db.transaction('rw', db.books, db.outbox, async () => {
    const ids: string[] = [];
    for (const { book, quantity } of lines) {
      ids.push(await recordMovement(book, { type: 'Sale', quantity, payment }, now));
    }
    return ids;
  });
}

/** Cancels a whole sale. False if it was already released to the server. */
export function undoSale(ids: string[], now = Date.now()): Promise<boolean> {
  return db.transaction('rw', db.books, db.outbox, async () => {
    let undone = true;
    for (const id of ids) undone = (await undoMovement(id, now)) && undone;
    return undone;
  });
}

/** Cancels a movement that has not been released to the server yet. */
export async function undoMovement(id: string, now = Date.now()): Promise<boolean> {
  return db.transaction('rw', db.books, db.outbox, async () => {
    const item = await db.outbox.get(id);
    if (item?.status !== 'pending' || item.releaseAt <= now) return false;
    const m = item.payload as MovementInput;
    await db.outbox.delete(id);
    await addStock(m.bookId, -stockDelta(m.type, m.quantity));
    return true;
  });
}
