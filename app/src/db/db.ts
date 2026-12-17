// The local IndexedDB (via Dexie): catalog copy, offline outbox and small key/value meta.
import type {
  Book,
  Category,
  CreateBookInput,
  MovementInput,
  RecentRestock,
} from '@librarie/shared';
import Dexie, { type Table } from 'dexie';

/** A change made on this phone that still has to reach the Worker. */
export interface OutboxItem {
  /** The client request id, which is also the idempotency key. */
  id: string;
  kind: 'movement' | 'book';
  payload: MovementInput | CreateBookInput;
  createdAt: number;
  /** Not sent before this time (gives the undo window). */
  releaseAt: number;
  attempts: number;
  /** conflict = somebody else added the same thing first; the person must choose.
   * closed = the admin stopped adding books; sent once it is allowed again. */
  status: 'pending' | 'failed' | 'conflict' | 'closed';
  error?: string;
  conflict?: { existing?: Book; other?: RecentRestock };
}

export interface MetaRow {
  key: string;
  value: unknown;
}

class LibrarieDb extends Dexie {
  books!: Table<Book, string>;
  categories!: Table<Category, string>;
  outbox!: Table<OutboxItem, string>;
  meta!: Table<MetaRow, string>;

  constructor() {
    super('librarie');
    this.version(1).stores({
      books: 'id, isbn, code, categoryId',
      categories: 'id',
      outbox: 'id, kind, status, createdAt',
      meta: 'key',
    });
  }
}

export const db = new LibrarieDb();

/** Books created offline get a temporary id until the Worker returns the real one. */
export const TEMP_PREFIX = 'tmp-';
export const isTempId = (id: string) => id.startsWith(TEMP_PREFIX);
