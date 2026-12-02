// Tests for PIN hashing.
import { describe, expect, it } from 'vitest';
import { hashPin, randomSalt, safeEqual, verifyPin } from './pbkdf2';

describe('pbkdf2', () => {
  it('verifies the right PIN and rejects the wrong one', async () => {
    const salt = randomSalt();
    const hash = await hashPin('123456', salt);
    expect(await verifyPin('123456', salt, hash)).toBe(true);
    expect(await verifyPin('654321', salt, hash)).toBe(false);
  });

  it('uses the salt: same PIN, different salt, different hash', async () => {
    expect(await hashPin('123456', randomSalt())).not.toBe(await hashPin('123456', randomSalt()));
  });

  it('safeEqual compares strings', () => {
    expect(safeEqual('abc', 'abc')).toBe(true);
    expect(safeEqual('abc', 'abd')).toBe(false);
    expect(safeEqual('abc', 'ab')).toBe(false);
  });
});
