// Pure catalog filtering/sorting: search ignores diacritics, filters by category and stock.
import { type Book, type StockStatus, stockStatus } from '@librarie/shared';
import { normalizeText } from '../lib/text-normalize';

export interface CatalogFilter {
  query: string;
  categoryId: string | null;
  status: StockStatus | 'all';
  sort: 'title' | 'recent';
}

const haystack = (b: Book) =>
  normalizeText([b.title, b.subtitle, b.authors.join(' '), b.isbn, b.code].join(' '));

/** Returns the visible books matching `filter`, sorted. Hidden books are excluded. */
export function filterBooks(books: readonly Book[], filter: CatalogFilter): Book[] {
  const words = normalizeText(filter.query).split(/\s+/).filter(Boolean);
  const result = books.filter((b) => {
    if (!b.active) return false;
    if (filter.categoryId && b.categoryId !== filter.categoryId) return false;
    if (filter.status !== 'all' && stockStatus(b.stock, b.lowStockAt) !== filter.status)
      return false;
    const text = haystack(b);
    return words.every((w) => text.includes(w));
  });
  return result.sort(
    filter.sort === 'recent'
      ? (a, b) => b.modifiedAt.localeCompare(a.modifiedAt)
      : (a, b) => a.title.localeCompare(b.title, 'ro'),
  );
}
