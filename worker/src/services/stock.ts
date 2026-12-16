// Applies stock movements: ledger rows first, then one stock update per book.
// 2 Airtable calls per request of up to 10 movements, however many books are involved.
import {
  currencyOf,
  type Movement,
  type MovementInput,
  type MovementResult,
  type SaleStatus,
  type SessionUser,
  stockDelta,
} from '@librarie/shared';
import { movementToAirtable, recordToBook } from '../airtable/mappers';
import { BOOK, TABLES } from '../airtable/tables';
import { getApplied, markApplied } from './idempotency';
import { addPendingSales } from './pending-sales';
import { addRecentMovements, listRecentMovements } from './recent-movements';
import { type Deps, loadSnapshot, upsertBooks } from './snapshot';

/** Two people adding copies of one book this close together may be counting the same pile. */
export const OVERLAP_MS = 30 * 60 * 1000;

/** Applies movements idempotently. Results are aligned with `inputs`.
 * A librarian's sale changes the stock at once but waits for the admin's confirmation. */
export async function applyMovements(
  deps: Deps,
  inputs: MovementInput[],
  staff: Pick<SessionUser, 'name' | 'email' | 'role'>,
): Promise<MovementResult[]> {
  const staffName = staff.name;
  const statusOf = (m: MovementInput): SaleStatus =>
    m.type === 'Sale' && staff.role !== 'admin' ? 'Pending' : 'Confirmed';
  const snapshot = await loadSnapshot(deps);
  const stock = new Map(snapshot.books.map((b) => [b.id, b.stock]));
  // An app that was not updated yet sends no currency: the book's own one applies.
  const bookCurrency = new Map(snapshot.books.map((b) => [b.id, currencyOf(b)]));
  const currencyFor = (m: MovementInput) => m.currency ?? bookCurrency.get(m.bookId) ?? 'RON';
  const results: MovementResult[] = [];
  const todo: { index: number; input: MovementInput }[] = [];
  const seen = new Set<string>();
  const history = inputs.some((m) => m.type === 'Restock')
    ? await listRecentMovements(deps.kv)
    : [];
  const overlap = (m: MovementInput) =>
    m.type === 'Restock' && !m.keepBoth
      ? history.find(
          (h) =>
            h.type === 'Restock' &&
            h.bookId === m.bookId &&
            h.staffName !== staffName &&
            Math.abs(Date.parse(h.occurredAt) - Date.parse(m.occurredAt)) < OVERLAP_MS,
        )
      : undefined;

  for (const [index, input] of inputs.entries()) {
    const id = input.clientRequestId;
    const prior = await getApplied<MovementResult>(deps.kv, id);
    const other = overlap(input);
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
    } else if (other) {
      const { staffName: who, quantity, occurredAt } = other;
      results[index] = {
        clientRequestId: id,
        status: 'rejected',
        stock: stock.get(input.bookId) ?? null,
        reason: 'recent_restock',
        other: { staffName: who, quantity, occurredAt },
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
    todo.map(({ input }) =>
      movementToAirtable(input, currencyFor(input), staffName, statusOf(input)),
    ),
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
      currency: currencyFor(input),
      payment: input.payment ?? null,
      occurredAt: input.occurredAt,
      staffName,
      clientRequestId: input.clientRequestId,
      note: input.note ?? '',
      status: statusOf(input),
      ...(statusOf(input) === 'Pending' ? { staffEmail: staff.email } : {}),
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
  await addPendingSales(
    deps.kv,
    recent.filter((m) => m.status === 'Pending'),
  );
  return results;
}
