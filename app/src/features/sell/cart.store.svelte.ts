// The current sale basket. Kept outside the page so switching tabs does not lose it.
import { addToCart, type CartLine } from './cart';

class CartStore {
  lines = $state<CartLine[]>([]);

  add(bookId: string): void {
    this.lines = addToCart(this.lines, bookId);
  }

  remove(bookId: string): void {
    this.lines = this.lines.filter((l) => l.bookId !== bookId);
  }

  setQuantity(bookId: string, quantity: number): void {
    this.lines = this.lines.map((l) => (l.bookId === bookId ? { ...l, quantity } : l));
  }

  clear(): void {
    this.lines = [];
  }
}

export const cart = new CartStore();
