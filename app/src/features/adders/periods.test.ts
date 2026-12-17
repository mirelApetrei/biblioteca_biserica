// Tests for the permission periods.
import { describe, expect, it } from 'vitest';
import { formatUntil, isUnlimited, periodEnd } from './periods';

const now = new Date(2026, 11, 28, 10, 0);

describe('permission periods', () => {
  it('ends at the end of the chosen day', () => {
    expect(new Date(periodEnd('today', now))).toEqual(new Date(2026, 11, 28, 23, 59, 59));
    expect(new Date(periodEnd('week', now))).toEqual(new Date(2027, 0, 4, 23, 59, 59));
    expect(isUnlimited(periodEnd('always', now))).toBe(true);
    expect(isUnlimited(periodEnd('week', now))).toBe(false);
  });

  it('says "azi" when it ends today', () => {
    expect(formatUntil(periodEnd('today', now), now)).toBe('azi, ora 23:59');
    expect(formatUntil(periodEnd('week', now), now)).toContain('ianuarie');
  });
});
