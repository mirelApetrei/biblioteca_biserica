// Tests for the sale basket.
import { describe, expect, it } from 'vitest';
import { makeBook } from '../../services/fixtures';
import { addToCart, cartItems, cartTotals, inCart } from './cart';

const a = makeBook({ id: 'recAAAAAAAAAAAAAA', price: 10 });
const b = makeBook({ id: 'recBBBBBBBBBBBBBB', price: 25, currency: 'EUR' });
const byId = (id: string) => [a, b].find((x) => x.id === id);

describe('cart', () => {
  it('counts repeated scans and puts the latest book first', () => {
    let lines = addToCart([], a.id);
    lines = addToCart(lines, b.id);
    lines = addToCart(lines, a.id);
    expect(lines).toEqual([
      { bookId: a.id, quantity: 2 },
      { bookId: b.id, quantity: 1 },
    ]);
    expect(cartTotals(cartItems(lines, byId))).toEqual({ copies: 3, total: { RON: 20, EUR: 25 } });
  });

  it('knows which books are already in the basket', () => {
    const lines = addToCart([], a.id);
    expect(inCart(lines, a.id)).toBe(true);
    expect(inCart(lines, b.id)).toBe(false);
  });

  it('skips books that are no longer in the catalog', () => {
    expect(cartItems(addToCart([], 'recGONE'), byId)).toEqual([]);
  });
});
