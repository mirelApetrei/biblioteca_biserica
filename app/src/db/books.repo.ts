// Reads and writes of the local catalog copy.
import type { Book, Category } from '@librarie/shared';
import { db, isTempId } from './db';

/** All catalog books with this ISBN (different editions or covers may share one). */
export function findAllByIsbn(isbn: string): Promise<Book[]> {
  return db.books.where('isbn').equals(isbn).toArray();
}

/** Finds a catalog book by normalized ISBN-13. */
export function findByIsbn(isbn: string): Promise<Book | undefined> {
  return db.books.where('isbn').equals(isbn).first();
}

/** All categories in display order (sorted here because `sortOrder` has no database index). */
export function listCategories(): Promise<Category[]> {
  return db.categories.toCollection().sortBy('sortOrder');
}

/** Replaces all server books (temporary offline books are kept). */
export async function replaceCatalog(books: Book[], categories: Category[]): Promise<void> {
  await db.transaction('rw', db.books, db.categories, async () => {
    await db.books.filter((b) => !isTempId(b.id)).delete();
    await db.books.bulkPut(books);
    await db.categories.clear();
    await db.categories.bulkPut(categories);
  });
}

/** Inserts or replaces one book. */
export async function putBook(book: Book): Promise<void> {
  await db.books.put(book);
}

/** Changes the local stock of a book by `delta` (optimistic update). */
export async function addStock(bookId: string, delta: number): Promise<void> {
  await db.books
    .where('id')
    .equals(bookId)
    .modify((b) => {
      b.stock += delta;
    });
}
