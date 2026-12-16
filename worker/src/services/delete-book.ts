// Deletes a book for good (admin). Its past sales stay in the Movements table, with the title kept.

import { MOVEMENT, TABLES } from '../airtable/tables';
import { AppError } from '../lib/errors';
import type { ImageStore } from './image-store';
import { listPendingSales } from './pending-sales';
import { keepDeletedTitle } from './recent-movements';
import { type Deps, loadSnapshot, removeBook } from './snapshot';

const photoKeys = (url: string) => {
  const hash = /\/img\/([a-f0-9]{64})\.jpg$/.exec(url)?.[1];
  return hash ? [`${hash}.jpg`, `${hash}-320.jpg`] : [];
};

export async function deleteBook(deps: Deps, images: ImageStore, id: string): Promise<void> {
  const snapshot = await loadSnapshot(deps);
  const book = snapshot.books.find((b) => b.id === id);
  if (!book) throw new AppError(404, 'book_not_found');
  // Cancelling such a sale would have to put the copy back on a book that no longer exists.
  if ((await listPendingSales(deps.kv)).some((m) => m.bookId === id)) {
    throw new AppError(409, 'pending_sales');
  }

  const rows = await deps.api.list(TABLES.books, `RECORD_ID()='${id}'`);
  const row = rows.find((r) => r.id === id);
  if (row) {
    const movements = (row.fields[TABLES.movements] as string[] | undefined) ?? [];
    await deps.api.reserve(Math.ceil(movements.length / 10) + 1);
    if (movements.length > 0) {
      await deps.api.update(
        TABLES.movements,
        movements.map((m) => ({ id: m, fields: { [MOVEMENT.deletedTitle]: book.title } })),
      );
    }
    await deps.api.remove(TABLES.books, [id]);
  }
  await removeBook(deps.kv, snapshot, id);
  await keepDeletedTitle(deps.kv, id, book.title);

  // Photos that another book does not use as well.
  const urls = (b: typeof book) => [b.coverFrontUrl, b.coverBackUrl, b.inside1Url, b.inside2Url];
  const used = new Set(snapshot.books.filter((b) => b.id !== id).flatMap(urls));
  for (const url of urls(book)) {
    if (!url || used.has(url)) continue;
    for (const key of photoKeys(url)) {
      await images.remove(key).catch((e: unknown) => console.error('Photo not deleted', e));
    }
  }
}
