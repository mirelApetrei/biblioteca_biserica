// Creating (queued, works offline), editing and deleting (online) books.
import type { Book, CreateBookInput, UpdateBookInput } from '@librarie/shared';
import { deleteBook, updateBook } from '../api/books.api';
import { putBook } from '../db/books.repo';
import { db, TEMP_PREFIX } from '../db/db';
import { enqueue } from '../db/outbox.repo';

/** Shows a book in the local catalog until the server returns the real one. */
export async function putTempBook(input: CreateBookInput, now: number): Promise<void> {
  const { stock, clientRequestId, allowSameIsbn: _sameIsbn, ...fields } = input;
  await putBook({
    ...fields,
    id: `${TEMP_PREFIX}${clientRequestId}`,
    code: 'nou',
    stock,
    active: true,
    modifiedAt: new Date(now).toISOString(),
  });
}

/** Shows the book in the catalog right away and queues it for the server. */
export async function queueNewBook(input: CreateBookInput, now = Date.now()): Promise<void> {
  await db.transaction('rw', db.books, db.outbox, async () => {
    await putTempBook(input, now);
    await enqueue({
      id: input.clientRequestId,
      kind: 'book',
      payload: input,
      createdAt: now,
      releaseAt: now,
      attempts: 0,
      status: 'pending',
    });
  });
}

/** Saves edits on the server, then updates the local copy. Needs internet. */
export async function editBook(id: string, patch: UpdateBookInput): Promise<Book> {
  const book = await updateBook(id, patch);
  await putBook(book);
  return book;
}

/** Deletes a book for good, on the server and then here. Needs internet. */
export async function removeBook(id: string): Promise<void> {
  await deleteBook(id);
  await db.books.delete(id);
}
