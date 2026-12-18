// Lets the visitors' page reuse the catalog tiles and search, which expect a full book.
import type { Book, PublicBook } from '@librarie/shared';

/** Private fields stay empty. `lowStockAt: 0` means: either in stock or sold out. */
export const fromPublic = (book: PublicBook): Book => ({
  ...book,
  code: '',
  active: true,
  lowStockAt: 0,
  location: '',
  metaSource: 'Manual',
  modifiedAt: '',
});
