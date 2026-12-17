// A KV namespace look-alike for the write queue. The data that changes often lives in the Durable
// Object's own storage: always up to date (KV may lag up to a minute) and no daily write limit.
// Everything else (photos, users, ISBN lookups) still goes to the real KV.

type Storage = Pick<DurableObjectStorage, 'get' | 'put' | 'delete' | 'list'>;

const OWNED = [
  'snapshot:',
  'movements:',
  'sales:',
  'notices:',
  'idem:',
  'usage:',
  'report:',
  'adders:',
];
/** Storage accepts at most 2 MB per entry; a big catalog is split well below that. */
const PART = 400_000;

interface Entry {
  /** The text itself, null when deleted, or the number of parts it was split into. */
  v: string | null | number;
  /** Expiry time in ms, if any. */
  exp?: number;
}

export function strongKv(storage: Storage, kv: KVNamespace): KVNamespace {
  const owned = (key: string) => OWNED.some((prefix) => key.startsWith(prefix));

  async function read(key: string): Promise<string | null> {
    const entry = await storage.get<Entry>(key);
    // Not here yet: saved in KV before the queue existed.
    if (!entry) return kv.get(key);
    if (entry.v === null || (entry.exp && entry.exp <= Date.now())) return null;
    if (typeof entry.v === 'string') return entry.v;
    const parts = await Promise.all(
      Array.from({ length: entry.v }, (_, i) => storage.get<string>(`part:${key}:${i}`)),
    );
    return parts.join('');
  }

  const api = {
    async get(key: string, type?: 'json' | 'text' | 'arrayBuffer') {
      if (!owned(key)) return kv.get(key, type as 'text');
      const text = await read(key);
      return type === 'json' && text !== null ? JSON.parse(text) : text;
    },
    async put(key: string, value: string, options?: KVNamespacePutOptions) {
      if (!owned(key)) return kv.put(key, value, options);
      const exp = options?.expirationTtl ? Date.now() + options.expirationTtl * 1000 : undefined;
      if (value.length <= PART) return storage.put<Entry>(key, { v: value, exp });
      const count = Math.ceil(value.length / PART);
      const entries: Record<string, unknown> = { [key]: { v: count, exp } satisfies Entry };
      for (let i = 0; i < count; i++) {
        entries[`part:${key}:${i}`] = value.slice(i * PART, (i + 1) * PART);
      }
      await storage.put(entries); // one call: all parts or none
    },
    async delete(key: string) {
      if (!owned(key)) return kv.delete(key);
      await storage.put<Entry>(key, { v: null });
    },
  };
  return api as unknown as KVNamespace;
}

/** Forgets request ids that expired (called by the daily job). */
export async function purgeExpired(storage: Storage, now = Date.now()): Promise<void> {
  const entries = await storage.list<Entry>({ prefix: 'idem:' });
  for (const [key, entry] of entries) if (entry.exp && entry.exp <= now) await storage.delete(key);
}
