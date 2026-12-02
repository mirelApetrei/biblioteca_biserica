// Tests for the 5-failures / 15-minutes lockout.
import { describe, expect, it } from 'vitest';
import { createFakeKv } from '../../test/fake-kv';
import { assertNotLocked, clearFailures, LOCK_SECONDS, recordFailure } from './login-throttle';

describe('login throttle', () => {
  it('locks after 5 failures and unlocks after 15 minutes', async () => {
    const kv = createFakeKv();
    const t0 = 1_000_000;
    for (let i = 0; i < 4; i++) await recordFailure(kv, 'ana|1.1.1.1', t0);
    await expect(assertNotLocked(kv, 'ana|1.1.1.1', t0)).resolves.toBeUndefined();
    await recordFailure(kv, 'ana|1.1.1.1', t0);
    await expect(assertNotLocked(kv, 'ana|1.1.1.1', t0 + 1000)).rejects.toThrow(
      'too_many_attempts',
    );
    const later = t0 + LOCK_SECONDS * 1000 + 1;
    await expect(assertNotLocked(kv, 'ana|1.1.1.1', later)).resolves.toBeUndefined();
  });

  it('clears the counter after a good login', async () => {
    const kv = createFakeKv();
    await recordFailure(kv, 'x', 1);
    await clearFailures(kv, 'x');
    expect(await kv.get('throttle:x')).toBeNull();
  });
});
