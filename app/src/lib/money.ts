// Money formatting in Romanian lei.
const formatter = new Intl.NumberFormat('ro-RO', { style: 'currency', currency: 'RON' });

/** Formats a number as lei, e.g. 35 -> "35,00 RON". */
export function formatMoney(amount: number): string {
  return formatter.format(amount);
}

/** Parses user input that may use a decimal comma. Returns NaN when invalid. */
export function parseMoney(text: string): number {
  const cleaned = text.trim().replace(',', '.');
  return cleaned === '' ? Number.NaN : Number(cleaned);
}
