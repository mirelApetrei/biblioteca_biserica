// KV allows about one write per second to the same key; faster writes fail with 429.
// This helper waits a moment and retries once, so back-to-back requests do not crash.

type Put = KVNamespace['put'];

/** `kv.put` with one retry after 1.1 s. `sleep` is injectable for tests. */
export async function putWithRetry(
  kv: KVNamespace,
  key: string,
  value: Parameters<Put>[1],
  options?: Parameters<Put>[2],
  sleep: (ms: number) => Promise<void> = (ms) => new Promise((r) => setTimeout(r, ms)),
): Promise<void> {
  try {
    await kv.put(key, value, options);
  } catch {
    await sleep(1100);
    await kv.put(key, value, options);
  }
}
