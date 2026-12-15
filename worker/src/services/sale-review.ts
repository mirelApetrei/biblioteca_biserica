// The admin confirms or cancels librarians' sales. Cancelling puts the books back on the shelf.
import { groupSales, type Movement, type SaleStatus } from '@librarie/shared';
import { recordToBook } from '../airtable/mappers';
import { BOOK, MOVEMENT, TABLES } from '../airtable/tables';
import { addNotice } from './notices';
import { addPendingSales, takePendingSales } from './pending-sales';
import { setRecentStatus } from './recent-movements';
import { type Deps, loadSnapshot, upsertBooks } from './snapshot';

const dayLabel = (day: string) =>
  new Date(`${day}T12:00:00Z`).toLocaleDateString('ro-RO', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

/** Confirms or cancels pending sales. Returns how many sales were changed. */
export async function decideSales(
  deps: Deps,
  ids: readonly string[],
  decision: Exclude<SaleStatus, 'Pending'>,
  adminName: string,
  now = Date.now(),
): Promise<number> {
  const sales = await takePendingSales(deps.kv, ids);
  if (sales.length === 0) return 0;
  const cancel = decision === 'Cancelled';
  await deps.api.reserve(Math.ceil(sales.length / 10) + (cancel ? 1 : 0));
  try {
    await deps.api.update(
      TABLES.movements,
      sales.map((m) => ({
        id: m.id,
        fields: {
          [MOVEMENT.status]: decision,
          [MOVEMENT.confirmedBy]: adminName,
          [MOVEMENT.confirmedAt]: new Date(now).toISOString(),
        },
      })),
    );
    if (cancel) await restoreStock(deps, sales);
  } catch (error) {
    // Nothing was decided: keep them waiting so the admin can try again.
    await addPendingSales(deps.kv, sales);
    throw error;
  }
  await setRecentStatus(
    deps.kv,
    sales.map((m) => m.id),
    decision,
  );
  await notifySellers(deps.kv, sales, cancel);
  return sales.length;
}

/** A cancelled sale gives its copies back to the shelf. */
async function restoreStock(deps: Deps, sales: Movement[]) {
  const snapshot = await loadSnapshot(deps);
  const back = new Map<string, number>();
  for (const m of sales) back.set(m.bookId, (back.get(m.bookId) ?? 0) + m.quantity);
  const updates = [...back].flatMap(([id, quantity]) => {
    const book = snapshot.books.find((b) => b.id === id);
    return book ? [{ id, fields: { [BOOK.stock]: book.stock + quantity } }] : [];
  });
  if (updates.length === 0) return;
  const updated = await deps.api.update(TABLES.books, updates);
  await upsertBooks(deps.kv, snapshot, updated.map(recordToBook));
}

/** One short message per seller and day. */
async function notifySellers(kv: KVNamespace, sales: Movement[], cancelled: boolean) {
  const emails = new Map(sales.map((m) => [m.staffName, m.staffEmail ?? '']));
  for (const group of groupSales(sales, () => '')) {
    const email = emails.get(group.staffName);
    if (!email) continue;
    const day = dayLabel(group.day);
    const copies = group.copies === 1 ? '1 carte' : `${group.copies} cărți`;
    await addNotice(
      kv,
      email,
      cancelled
        ? `Vânzare anulată de administrator (${day}, ${copies}). Cartea a revenit în stoc.`
        : `Vânzări înregistrate: ${day}, ${copies}.`,
    );
  }
}
