// Applies stock movements: ledger rows first, then one stock update per book.
// 2 Airtable calls per request of up to 10 movements, however many books are involved.
import {
  type Movement,
  type MovementInput,
  type MovementResult,
  stockDelta,
} from '@librarie/shared';
import { movementToAirtable, recordToBook } from '../airtable/mappers';
import { BOOK, TABLES } from '../airtable/tables';
import { getApplied, markApplied } from './idempotency';
import { addRecentMovements } from './recent-movements';
import { type Deps, loadSnapshot, upsertBooks } from './snapshot';

/** Applies movements idempotently. Results are aligned with `inputs`. */
export async function applyMovements(
  deps: Deps,
  inputs: MovementInput[],
  staffName: string,
): Promise<MovementResult[]> {
  const snapshot = await loadSnapshot(deps);
  const stock = new Map(snapshot.books.map((b) => [b.id, b.stock]));
  const results: MovementResult[] = [];
  const todo: { index: number; input: MovementInput }[] = [];
  const seen = new Set<string>();

  for (const [index, input] of inputs.entries()) {
    const id = input.clientRequestId;
    const prior = await getApplied<MovementResult>(deps.kv, id);
    if (prior || seen.has(id)) {
      results[index] = {
        clientRequestId: id,
        status: 'duplicate',
        stock: stock.get(input.bookId) ?? null,
      };
    } else if (!stock.has(input.bookId)) {
      results[index] = {
        clientRequestId: id,
        status: 'rejected',
        stock: null,
        reason: 'unknown_book',
      };
    } else {
      todo.push({ index, input });
    }
    seen.add(id);
  }
  if (todo.length === 0) return results;

  // Both calls are budgeted up front: the ledger row must never exist without its stock update.
  await deps.api.reserve(2);
  // Call 1: ledger rows.
  const created = await deps.api.create(
    TABLES.movements,
    todo.map(({ input }) => movementToAirtable(input, staffName)),
  );

  const running = new Map(stock);
  const recent: Movement[] = [];
  for (const [i, { index, input }] of todo.entries()) {
    const next = (running.get(input.bookId) ?? 0) + stockDelta(input.type, input.quantity);
    running.set(input.bookId, next);
    results[index] = { clientRequestId: input.clientRequestId, status: 'applied', stock: next };
    // Mark right away so a retry after a later failure cannot create a second ledger row.
    await markApplied(deps.kv, input.clientRequestId, results[index]);
    recent.push({
      id: created[i]?.id ?? '',
      bookId: input.bookId,
      type: input.type,
      quantity: input.quantity,
      unitPrice: input.unitPrice,
      payment: input.payment ?? null,
      occurredAt: input.occurredAt,
      staffName,
      clientRequestId: input.clientRequestId,
      note: input.note ?? '',
    });
  }

  // Call 2: new stock value for every touched book.
  const touched = [...new Set(todo.map(({ input }) => input.bookId))];
  const updated = await deps.api.update(
    TABLES.books,
    touched.map((id) => ({ id, fields: { [BOOK.stock]: running.get(id) ?? 0 } })),
  );
  await upsertBooks(deps.kv, snapshot, updated.map(recordToBook));
  await addRecentMovements(deps.kv, recent);
  return results;
}
