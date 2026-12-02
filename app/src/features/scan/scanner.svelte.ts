// Whether the scanner overlay is open, and what to do with a scanned ISBN.
import { navigate } from '../../app/router.svelte';
import { findByIsbn } from '../../db/books.repo';

export const scanner = $state({ open: false });

/** Known ISBN -> open the book (to sell it). Unknown -> start the "add book" form. */
export async function handleIsbn(isbn: string): Promise<void> {
  scanner.open = false;
  const book = await findByIsbn(isbn);
  navigate(book ? `/book/${book.id}` : `/add?isbn=${isbn}`);
}
