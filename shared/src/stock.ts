// Pure stock rules: movement deltas, per-book totals and stock status badges.
import type { MovementType, StockStatus } from './types';

/** Stock change caused by a movement. Adjustment quantities are already signed. */
export function stockDelta(type: MovementType, quantity: number): number {
  return type === 'Sale' ? -quantity : quantity;
}

/** Sums stock deltas per book id for a list of movements. */
export function sumDeltasByBook(
  movements: ReadonlyArray<{ bookId: string; type: MovementType; quantity: number }>,
): Map<string, number> {
  const totals = new Map<string, number>();
  for (const m of movements) {
    totals.set(m.bookId, (totals.get(m.bookId) ?? 0) + stockDelta(m.type, m.quantity));
  }
  return totals;
}

/** Badge status: out (<= 0), low (<= threshold) or ok. */
export function stockStatus(stock: number, lowStockAt: number): StockStatus {
  if (stock <= 0) return 'out';
  return stock <= lowStockAt ? 'low' : 'ok';
}

/** A negative stock means a sale was accepted that the shelf could not cover. */
export function needsReview(stock: number): boolean {
  return stock < 0;
}
