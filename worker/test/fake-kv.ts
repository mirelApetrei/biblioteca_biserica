// In-memory stand-in for a Workers KV namespace (just the methods we use).

/** Creates a fake KV namespace backed by a Map. */
export function createFakeKv(): KVNamespace {
  const store = new Map<string, string | ArrayBuffer>();
  const fake = {
    async get(key: string, type?: string) {
      const value = store.get(key);
      if (value === undefined) return null;
      if (type === 'json' && typeof value === 'string') return JSON.parse(value);
      return value;
    },
    async put(key: string, value: string | ArrayBuffer) {
      store.set(key, value);
    },
    async delete(key: string) {
      store.delete(key);
    },
  };
  return fake as unknown as KVNamespace;
}
