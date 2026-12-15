// Pure rules of the sale basket: which books, how many copies, and the totals.
import { type Book, currencyOf, sumMoney } from '@librarie/shared';

export interface CartLine {
  bookId: string;
  quantity: number;
}

/** Adds one copy; the book just added moves to the top so the seller sees it. */
export function addToCart(lines: readonly CartLine[], bookId: string): CartLine[] {
  const quantity = (lines.find((l) => l.bookId === bookId)?.quantity ?? 0) + 1;
  return [{ bookId, quantity }, ...lines.filter((l) => l.bookId !== bookId)];
}

/** True when the book is already in the basket. A camera scan then adds nothing: cameras can
 * read the same barcode twice, so more copies are added only with the + button. */
export function inCart(lines: readonly CartLine[], bookId: string): boolean {
  return lines.some((l) => l.bookId === bookId);
}

/** Basket lines joined with their books. Books that left the catalog are skipped. */
export function cartItems(lines: readonly CartLine[], byId: (id: string) => Book | undefined) {
  return lines.flatMap((line) => {
    const book = byId(line.bookId);
    return book ? [{ book, quantity: line.quantity }] : [];
  });
}

export function cartTotals(items: readonly { book: Book; quantity: number }[]) {
  return {
    copies: items.reduce((sum, i) => sum + i.quantity, 0),
    total: sumMoney(
      items.map((i) => ({ amount: i.quantity * i.book.price, currency: currencyOf(i.book) })),
    ),
  };
}
