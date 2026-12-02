// ISBN helpers shared by the app and the Worker: normalize, validate, convert.

/** Removes spaces and hyphens and upper-cases a trailing "x". */
export function normalizeIsbn(raw: string): string {
  return raw.replace(/[\s-]/g, '').toUpperCase();
}

/** True when `value` (already normalized) is a valid ISBN-10. */
export function isValidIsbn10(value: string): boolean {
  if (!/^\d{9}[\dX]$/.test(value)) return false;
  let sum = 0;
  for (let i = 0; i < 10; i++) {
    const ch = value.charAt(i);
    sum += (ch === 'X' ? 10 : Number(ch)) * (10 - i);
  }
  return sum % 11 === 0;
}

/** Check digit (0-9) for the first 12 digits of an EAN/ISBN-13. */
export function isbn13CheckDigit(first12: string): number {
  let sum = 0;
  for (let i = 0; i < 12; i++) sum += Number(first12.charAt(i)) * (i % 2 === 0 ? 1 : 3);
  return (10 - (sum % 10)) % 10;
}

/** True when `value` (already normalized) is a valid ISBN-13 (978/979 prefix). */
export function isValidIsbn13(value: string): boolean {
  if (!/^97[89]\d{10}$/.test(value)) return false;
  return isbn13CheckDigit(value.slice(0, 12)) === Number(value.charAt(12));
}

/** Converts a valid ISBN-10 to ISBN-13 (prefix 978). Returns null when invalid. */
export function isbn10To13(isbn10: string): string | null {
  if (!isValidIsbn10(isbn10)) return null;
  const core = `978${isbn10.slice(0, 9)}`;
  return `${core}${isbn13CheckDigit(core)}`;
}

/** Converts a 978-prefixed ISBN-13 to ISBN-10. Returns null when not convertible. */
export function isbn13To10(isbn13: string): string | null {
  if (!isValidIsbn13(isbn13) || !isbn13.startsWith('978')) return null;
  const core = isbn13.slice(3, 12);
  let sum = 0;
  for (let i = 0; i < 9; i++) sum += Number(core.charAt(i)) * (10 - i);
  const check = (11 - (sum % 11)) % 11;
  return `${core}${check === 10 ? 'X' : check}`;
}

/** Accepts ISBN-10 or ISBN-13 in any common notation; returns ISBN-13 or null. */
export function toIsbn13(raw: string): string | null {
  const value = normalizeIsbn(raw);
  if (isValidIsbn13(value)) return value;
  return isbn10To13(value);
}
