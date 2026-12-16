// The rows and totals of the downloadable book list (same books as the Inventory screen).
import { type Book, type Currency, currencyOf, type Money } from '@librarie/shared';
import { inventoryTotals } from '../inventory/inventory.selectors';

export interface BookListRow {
  title: string;
  authors: string;
  stock: number;
  price: number;
  currency: Currency;
}

export interface BookList {
  rows: BookListRow[];
  copies: number;
  /** Price × stock, per currency. */
  value: Money;
}

export function bookList(books: readonly Book[]): BookList {
  const rows = books
    .filter((b) => b.active)
    .map((b) => ({
      title: b.subtitle ? `${b.title} – ${b.subtitle}` : b.title,
      authors: b.authors.join(', '),
      stock: b.stock,
      price: b.price,
      currency: currencyOf(b),
    }))
    .sort((a, b) => a.title.localeCompare(b.title, 'ro'));
  const { copies, value } = inventoryTotals(books);
  return { rows, copies, value };
}
