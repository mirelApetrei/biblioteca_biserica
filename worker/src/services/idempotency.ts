// Remembers which client request ids were already applied (kept 30 days).

const TTL_SECONDS = 30 * 24 * 3600;
const keyOf = (id: string) => `idem:${id}`;

/** Returns the stored result for a request id, or null if it is new. */
export function getApplied<T>(kv: KVNamespace, requestId: string): Promise<T | null> {
  return kv.get<T>(keyOf(requestId), 'json');
}

/** Marks a request id as applied and stores its result. */
export function markApplied(kv: KVNamespace, requestId: string, result: unknown): Promise<void> {
  return kv.put(keyOf(requestId), JSON.stringify(result), { expirationTtl: TTL_SECONDS });
}
