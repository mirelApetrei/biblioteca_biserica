// ISBN lookups (hits and misses) are cached in KV for 30 days.
import type { IsbnLookup } from '@librarie/shared';

const TTL_SECONDS = 30 * 24 * 3600;
type Cached = Omit<IsbnLookup, 'existingBookId'>;

/** Reads a cached lookup for an ISBN-13. */
export function getCachedLookup(kv: KVNamespace, isbn13: string): Promise<Cached | null> {
  return kv.get<Cached>(`isbn:${isbn13}`, 'json');
}

/** Stores a lookup result. */
export function putCachedLookup(kv: KVNamespace, value: Cached): Promise<void> {
  return kv.put(`isbn:${value.isbn}`, JSON.stringify(value), { expirationTtl: TTL_SECONDS });
}
