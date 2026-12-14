// Tests for the repeat filter used while scanning several books in a row.
import { describe, expect, it } from 'vitest';
import { createRepeatGuard } from './detect-loop';

describe('createRepeatGuard', () => {
  it('counts a book once while it stays in view, and again after it was taken away', () => {
    const isNew = createRepeatGuard(1500);
    expect(isNew('A', 0)).toBe(true);
    for (let t = 250; t <= 5000; t += 250) expect(isNew('A', t)).toBe(false);
    expect(isNew('A', 5000 + 1501)).toBe(true);
  });

  it('accepts a different book immediately', () => {
    const isNew = createRepeatGuard(1500);
    expect(isNew('A', 0)).toBe(true);
    expect(isNew('B', 250)).toBe(true);
  });
});
