// Brute-force protection: 5 wrong PINs lock a name+IP pair for 15 minutes.
import { AppError } from '../lib/errors';
import { putWithRetry } from '../lib/kv-put';

export const MAX_FAILURES = 5;
export const LOCK_SECONDS = 15 * 60;

interface State {
  count: number;
  lockedUntil: number;
}

const keyOf = (id: string) => `throttle:${id}`;

/** Throws 429 while the identity is locked. */
export async function assertNotLocked(kv: KVNamespace, id: string, now = Date.now()) {
  const state = await kv.get<State>(keyOf(id), 'json');
  if (state && state.lockedUntil > now) throw new AppError(429, 'too_many_attempts');
}

/** Counts a failed attempt and locks the identity once the limit is reached. */
export async function recordFailure(kv: KVNamespace, id: string, now = Date.now()) {
  const state = (await kv.get<State>(keyOf(id), 'json')) ?? { count: 0, lockedUntil: 0 };
  const count = state.count + 1;
  const lockedUntil = count >= MAX_FAILURES ? now + LOCK_SECONDS * 1000 : 0;
  const value = JSON.stringify({ count, lockedUntil });
  await putWithRetry(kv, keyOf(id), value, { expirationTtl: LOCK_SECONDS });
}

/** Forgets earlier failures after a successful login. */
export function clearFailures(kv: KVNamespace, id: string): Promise<void> {
  return kv.delete(keyOf(id));
}
