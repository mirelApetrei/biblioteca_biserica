// Finding a book that may already be in the catalog, and turning a +/- count into a stock movement.
import type { Book, MovementType } from '@librarie/shared';

/** "Biblia – Cornilescu" and "biblia cornilescu" compare equal: no case, accents or punctuation. */
export function normalizeTitle(title: string): string {
  return title
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

/** Books with the same ISBN, or (for books without one) the same title. */
export function findDuplicates(
  books: readonly Book[],
  book: { isbn: string; title: string },
): Book[] {
  const title = normalizeTitle(book.title);
  return books.filter(
    (b) =>
      (book.isbn !== '' && b.isbn === book.isbn) ||
      (title !== '' && normalizeTitle(b.title) === title),
  );
}

/** +3 adds stock (Restock), -2 removes it (Adjustment), 0 changes nothing. */
export function stockChange(delta: number): { type: MovementType; quantity: number } | null {
  if (delta === 0) return null;
  return delta > 0 ? { type: 'Restock', quantity: delta } : { type: 'Adjustment', quantity: delta };
}
