// Creating and editing books. Creation is idempotent and batched (10 per Airtable call).
import {
  type Book,
  type BookCreateResult,
  type CreateBookInput,
  findDuplicates,
  type UpdateBookInput,
} from '@librarie/shared';
import { bookFieldsToAirtable, recordToBook } from '../airtable/mappers';
import { BOOK, TABLES } from '../airtable/tables';
import { AppError } from '../lib/errors';
import { getApplied, markApplied } from './idempotency';
import { type Deps, loadSnapshot, upsertBooks } from './snapshot';

/** Creates books; skips repeats (same request id). A book whose ISBN or title is already in the
 * catalog is refused, with the existing one, so the app can ask what to do; unless the person
 * already said it is a different book. */
export async function createBooks(
  deps: Deps,
  inputs: CreateBookInput[],
  staffName: string,
): Promise<BookCreateResult[]> {
  const snapshot = await loadSnapshot(deps);
  const results: BookCreateResult[] = [];
  const todo: { index: number; input: CreateBookInput }[] = [];
  /** Repeats inside this request: [index, the earlier input they repeat]. */
  const repeats: [number, CreateBookInput][] = [];

  for (const [index, input] of inputs.entries()) {
    const id = input.clientRequestId;
    const prior = await getApplied<{ bookId: string }>(deps.kv, id);
    const same = input.allowSameIsbn ? undefined : findDuplicates(snapshot.books, input)[0];
    const earlier = todo.map((t) => t.input);
    const repeat = input.allowSameIsbn ? undefined : findDuplicates(earlier, input)[0];
    if (prior) {
      // No book: it was created and deleted since. It must not come back.
      const book = snapshot.books.find((b) => b.id === prior.bookId) ?? null;
      results[index] = { clientRequestId: id, status: 'duplicate', book };
    } else if (same) {
      results[index] = refusal(id, same);
    } else if (repeat) {
      repeats.push([index, repeat]);
    } else {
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
  for (const [i, { index, input }] of todo.entries()) {
    const book = books[i] ?? null;
    results[index] = { clientRequestId: input.clientRequestId, status: 'created', book };
    if (book) await markApplied(deps.kv, input.clientRequestId, { bookId: book.id });
  }
  await upsertBooks(deps.kv, snapshot, books);
  for (const [index, earlier] of repeats) {
    const existing = books[todo.findIndex((t) => t.input === earlier)];
    results[index] = refusal(inputs[index]?.clientRequestId ?? '', existing);
  }
  return results;
}

const refusal = (clientRequestId: string, existing: Book | undefined): BookCreateResult => ({
  clientRequestId,
  status: 'rejected',
  book: null,
  reason: 'duplicate',
  existing,
});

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
