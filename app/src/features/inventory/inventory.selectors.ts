// Pure calculations for the inventory dashboard.
import { type Book, type MovementType, stockStatus } from '@librarie/shared';

export interface InventoryTotals {
  titles: number;
  copies: number;
  value: number;
}

/** Counts titles, copies on the shelf and stock value for visible (active) books. */
export function inventoryTotals(books: readonly Book[]): InventoryTotals {
  const active = books.filter((b) => b.active);
  const positive = active.filter((b) => b.stock > 0);
  return {
    titles: active.length,
    copies: positive.reduce((sum, b) => sum + b.stock, 0),
    value: positive.reduce((sum, b) => sum + b.stock * b.price, 0),
  };
}

/** Books that are low, out of stock or negative, emptiest first. */
export function lowStockBooks(books: readonly Book[]): Book[] {
  return books
    .filter((b) => b.active && stockStatus(b.stock, b.lowStockAt) !== 'ok')
    .sort((a, b) => a.stock - b.stock);
}

export interface SaleLike {
  type: MovementType;
  quantity: number;
  unitPrice: number;
  occurredAt: string;
}

/** Copies sold and revenue for the calendar day of `now` (local time). */
export function salesToday(movements: readonly SaleLike[], now: Date) {
  const day = now.toDateString();
  const today = movements.filter(
    (m) => m.type === 'Sale' && new Date(m.occurredAt).toDateString() === day,
  );
  return {
    copies: today.reduce((sum, m) => sum + m.quantity, 0),
    revenue: today.reduce((sum, m) => sum + m.quantity * m.unitPrice, 0),
  };
}
