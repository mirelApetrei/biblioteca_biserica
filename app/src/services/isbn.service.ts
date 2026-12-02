// Resolves a scanned/typed ISBN: already in our catalog? otherwise ask the Worker for metadata.
import { type Book, type IsbnLookup, toIsbn13 } from '@librarie/shared';
import { lookupIsbn } from '../api/isbn.api';
import { findByIsbn } from '../db/books.repo';

export interface IsbnResolution {
  isbn: string;
  existing: Book | null;
  remote: IsbnLookup | null;
}

/** Returns null for an invalid ISBN. `remote` is null when offline or when the book is known. */
export async function resolveIsbn(raw: string): Promise<IsbnResolution | null> {
  const isbn = toIsbn13(raw);
  if (!isbn) return null;
  const existing = (await findByIsbn(isbn)) ?? null;
  if (existing) return { isbn, existing, remote: null };
  try {
    return { isbn, existing: null, remote: await lookupIsbn(isbn) };
  } catch {
    return { isbn, existing: null, remote: null };
  }
}
