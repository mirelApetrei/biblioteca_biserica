// Tests for the stock calculation rules.
import { describe, expect, it } from 'vitest';
import { needsReview, stockDelta, stockStatus, sumDeltasByBook } from './stock';

describe('stock', () => {
  it('sales subtract, restocks add, adjustments keep their sign', () => {
    expect(stockDelta('Sale', 2)).toBe(-2);
    expect(stockDelta('Restock', 5)).toBe(5);
    expect(stockDelta('Adjustment', -3)).toBe(-3);
  });

  it('sums deltas per book', () => {
    const totals = sumDeltasByBook([
      { bookId: 'a', type: 'Restock', quantity: 10 },
      { bookId: 'a', type: 'Sale', quantity: 3 },
      { bookId: 'b', type: 'Sale', quantity: 1 },
    ]);
    expect(totals.get('a')).toBe(7);
    expect(totals.get('b')).toBe(-1);
  });

  it('classifies stock levels', () => {
    expect(stockStatus(0, 1)).toBe('out');
    expect(stockStatus(1, 1)).toBe('low');
    expect(stockStatus(2, 1)).toBe('ok');
  });

  it('flags negative stock for review', () => {
    expect(needsReview(-1)).toBe(true);
    expect(needsReview(0)).toBe(false);
  });
});
