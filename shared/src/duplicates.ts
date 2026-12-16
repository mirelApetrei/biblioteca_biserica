// Spotting a book that may already be in the catalog (used by the app's form and by the Worker).
import type { Book } from './types';

/** "Biblia – Cornilescu" and "biblia cornilescu" compare equal: no case, accents or punctuation. */
export function normalizeTitle(title: string): string {
  return title
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/** Books with the same ISBN or the same title. */
export function findDuplicates<T extends Pick<Book, 'isbn' | 'title'>>(
  books: readonly T[],
  book: { isbn: string; title: string },
): T[] {
  const title = normalizeTitle(book.title);
  return books.filter(
    (b) =>
      (book.isbn !== '' && b.isbn === book.isbn) ||
      (title !== '' && normalizeTitle(b.title) === title),
  );
}
