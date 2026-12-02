// ISBN metadata lookup.
import type { IsbnLookup } from '@librarie/shared';
import { request } from './http';

/** Asks the Worker for book data (and whether we already have the book). */
export function lookupIsbn(isbn13: string): Promise<IsbnLookup> {
  return request<IsbnLookup>('GET', `/isbn/${isbn13}`, undefined, { timeoutMs: 20000 });
}
