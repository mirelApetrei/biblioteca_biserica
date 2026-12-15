// Creating (queued, works offline) and editing (online) books.
import type { Book, CreateBookInput, UpdateBookInput } from '@librarie/shared';
import { updateBook } from '../api/books.api';
import { putBook } from '../db/books.repo';
import { db, TEMP_PREFIX } from '../db/db';
import { enqueue } from '../db/outbox.repo';

/** Shows the book in the catalog right away and queues it for the server. */
export async function queueNewBook(input: CreateBookInput, now = Date.now()): Promise<void> {
  const { stock, clientRequestId, allowSameIsbn: _sameIsbn, ...fields } = input;
  const temp: Book = {
    ...fields,
    id: `${TEMP_PREFIX}${clientRequestId}`,
    code: 'nou',
    stock,
    active: true,
    modifiedAt: new Date(now).toISOString(),
  };
  await db.transaction('rw', db.books, db.outbox, async () => {
    await putBook(temp);
    await enqueue({
      id: clientRequestId,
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
