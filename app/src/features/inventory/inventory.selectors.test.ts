// Tests for the inventory dashboard calculations.
import { describe, expect, it } from 'vitest';
import { makeBook } from '../../services/fixtures';
import { inventoryTotals, lowStockBooks, salesToday } from './inventory.selectors';

const books = [
  makeBook({ id: 'a', stock: 4, price: 10 }),
  makeBook({ id: 'b', stock: 1, price: 20, currency: 'EUR', lowStockAt: 1 }),
  makeBook({ id: 'c', stock: -2, price: 5 }),
  makeBook({ id: 'd', stock: 9, price: 5, active: false }),
];

describe('inventory selectors', () => {
  it('totals ignore hidden books and negative stock', () => {
    expect(inventoryTotals(books)).toEqual({ titles: 3, copies: 5, value: { RON: 40, EUR: 20 } });
  });

  it('lists low and negative stock, emptiest first', () => {
    expect(lowStockBooks(books).map((b) => b.id)).toEqual(['c', 'b']);
  });

  it('sums only sales from the same day', () => {
    const now = new Date('2026-11-16T15:00:00');
    const sale = (iso: string, quantity: number) => ({
      type: 'Sale' as const,
      quantity,
      unitPrice: 35,
      currency: 'EUR' as const,
      occurredAt: iso,
    });
    const result = salesToday(
      [
        sale('2026-11-16T09:00:00', 2),
        sale('2026-11-15T23:00:00', 5),
        { ...sale('2026-11-16T10:00:00', 1), type: 'Restock' },
      ],
      now,
    );
    expect(result).toEqual({ copies: 2, revenue: { EUR: 70 } });
  });
});
