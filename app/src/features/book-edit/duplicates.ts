// Turning a +/- count into a stock movement (finding duplicates lives in the shared package).
import type { MovementType } from '@librarie/shared';

/** +3 adds stock (Restock), -2 removes it (Adjustment), 0 changes nothing. */
export function stockChange(delta: number): { type: MovementType; quantity: number } | null {
  if (delta === 0) return null;
  return delta > 0 ? { type: 'Restock', quantity: delta } : { type: 'Adjustment', quantity: delta };
}
