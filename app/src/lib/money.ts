// Reading prices typed by people. Formatting is in shared/src/money.ts.

/** Parses user input that may use a decimal comma. Returns NaN when invalid. */
export function parseMoney(text: string): number {
  const cleaned = text.trim().replace(',', '.');
  return cleaned === '' ? Number.NaN : Number(cleaned);
}
