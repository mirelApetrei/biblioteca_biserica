// Reactive view of the local catalog (Dexie liveQuery) plus the current filters.
import type { Book, Category, StockStatus } from '@librarie/shared';
import { liveQuery } from 'dexie';
import { listCategories } from '../../db/books.repo';
import { db } from '../../db/db';
import { type CatalogFilter, filterBooks } from '../../services/search';

class CatalogStore {
  books = $state<Book[]>([]);
  categories = $state<Category[]>([]);
  loaded = $state(false);
  query = $state('');
  categoryId = $state<string | null>(null);
  status = $state<StockStatus | 'all'>('all');
  sort = $state<CatalogFilter['sort']>('title');

  visible = $derived(
    filterBooks(this.books, {
      query: this.query,
      categoryId: this.categoryId,
      status: this.status,
      sort: this.sort,
    }),
  );

  /** Subscribes to the local database. Call once. */
  start(): void {
    liveQuery(() => db.books.toArray()).subscribe((rows) => {
      this.books = rows;
      this.loaded = true;
    });
    liveQuery(listCategories).subscribe((rows) => (this.categories = rows));
  }

  /** Finds a book by id in the local copy. */
  byId(id: string): Book | undefined {
    return this.books.find((b) => b.id === id);
  }
}

export const catalog = new CatalogStore();
