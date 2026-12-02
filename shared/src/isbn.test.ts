// Tests for ISBN normalization, validation and conversion.
import { describe, expect, it } from 'vitest';
import {
  isbn10To13,
  isbn13To10,
  isValidIsbn10,
  isValidIsbn13,
  normalizeIsbn,
  toIsbn13,
} from './isbn';

describe('isbn', () => {
  it('normalizes hyphens, spaces and lower-case x', () => {
    expect(normalizeIsbn(' 978-0-306-40615-7 ')).toBe('9780306406157');
    expect(normalizeIsbn('0-8044-2957-x')).toBe('080442957X');
  });

  it('validates ISBN-13 check digits', () => {
    expect(isValidIsbn13('9780306406157')).toBe(true);
    expect(isValidIsbn13('9780306406158')).toBe(false);
    expect(isValidIsbn13('2000000000008')).toBe(false); // not 978/979
  });

  it('validates ISBN-10 including the X check digit', () => {
    expect(isValidIsbn10('0306406152')).toBe(true);
    expect(isValidIsbn10('080442957X')).toBe(true);
    expect(isValidIsbn10('0306406153')).toBe(false);
  });

  it('converts between ISBN-10 and ISBN-13', () => {
    expect(isbn10To13('0306406152')).toBe('9780306406157');
    expect(isbn13To10('9780306406157')).toBe('0306406152');
    expect(isbn10To13('0306406153')).toBeNull();
  });

  it('toIsbn13 accepts both forms and rejects garbage', () => {
    expect(toIsbn13('0-306-40615-2')).toBe('9780306406157');
    expect(toIsbn13('978 0 306 40615 7')).toBe('9780306406157');
    expect(toIsbn13('hello')).toBeNull();
  });
});
