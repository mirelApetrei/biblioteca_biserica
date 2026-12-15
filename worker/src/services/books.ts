// Creating and editing books. Creation is idempotent and batched (10 per Airtable call).
import type { Book, BookCreateResult, CreateBookInput, UpdateBookInput } from '@librarie/shared';
import { bookFieldsToAirtable, recordToBook } from '../airtable/mappers';
import { BOOK, TABLES } from '../airtable/tables';
import { AppError } from '../lib/errors';
import { getApplied, markApplied } from './idempotency';
import { type Deps, loadSnapshot, upsertBooks } from './snapshot';

/** Creates books; skips repeats (same request id) and ISBNs already in the catalog,
 * unless the admin confirmed it is a different book with the same ISBN. */
export async function createBooks(
  deps: Deps,
  inputs: CreateBookInput[],
  staffName: string,
): Promise<BookCreateResult[]> {
  const snapshot = await loadSnapshot(deps);
  const knownIsbns = new Set(snapshot.books.filter((b) => b.isbn).map((b) => b.isbn));
  const results: BookCreateResult[] = [];
  const todo: { index: number; input: CreateBookInput }[] = [];

  for (const [index, input] of inputs.entries()) {
    const id = input.clientRequestId;
    const prior = await getApplied<{ bookId: string }>(deps.kv, id);
    const existing = prior && snapshot.books.find((b) => b.id === prior.bookId);
    if (existing) {
      results[index] = { clientRequestId: id, status: 'duplicate', book: existing };
    } else if (input.isbn && knownIsbns.has(input.isbn) && !input.allowSameIsbn) {
      results[index] = {
        clientRequestId: id,
        status: 'rejected',
        book: null,
        reason: 'duplicate_isbn',
      };
    } else {
      if (input.isbn) knownIsbns.add(input.isbn);
      todo.push({ index, input });
    }
  }
  if (todo.length === 0) return results;

  await deps.api.reserve(Math.ceil(todo.length / 10));
  const created = await deps.api.create(
    TABLES.books,
    todo.map(({ input }) => ({
      ...bookFieldsToAirtable(input),
      [BOOK.stock]: input.stock,
      [BOOK.active]: true,
      [BOOK.addedBy]: staffName,
    })),
  );
  const books = created.map(recordToBook);
  await upsertBooks(deps.kv, snapshot, books);
  for (const [i, { index, input }] of todo.entries()) {
    const book = books[i] ?? null;
    results[index] = { clientRequestId: input.clientRequestId, status: 'created', book };
    if (book) await markApplied(deps.kv, input.clientRequestId, { bookId: book.id });
  }
  return results;
}

/** Edits a book. Returns 409 with the current version if Airtable is newer than the client's copy. */
export async function updateBook(deps: Deps, id: string, input: UpdateBookInput): Promise<Book> {
  const snapshot = await loadSnapshot(deps);
  const current = snapshot.books.find((b) => b.id === id);
  if (!current) throw new AppError(404, 'book_not_found');
  const { active, baseModifiedAt, ...fields } = input;
  if (baseModifiedAt && current.modifiedAt > baseModifiedAt) {
    throw new AppError(409, 'conflict', { current });
  }
  const airtableFields = bookFieldsToAirtable(fields);
  if (active !== undefined) airtableFields[BOOK.active] = active;
  const [record] = await deps.api.update(TABLES.books, [{ id, fields: airtableFields }]);
  if (!record) throw new AppError(502, 'airtable_error');
  const book = recordToBook(record);
  await upsertBooks(deps.kv, snapshot, [book]);
  return book;
}
