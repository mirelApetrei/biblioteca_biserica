// The admin's "add a book" scanner: is it open, and what to do with a scanned ISBN.
import { navigate } from '../../app/router.svelte';

export const scanner = $state({ open: false });

/** Opens the "add book" form; it asks first if a book with this ISBN is already in the catalog. */
export function handleIsbn(isbn: string): void {
  scanner.open = false;
  navigate(`/add?isbn=${isbn}`);
}
