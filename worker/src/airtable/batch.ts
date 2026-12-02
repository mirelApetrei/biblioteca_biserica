// Airtable accepts at most 10 records per write call.

/** Splits a list into chunks of `size` (default 10). */
export function chunk<T>(items: readonly T[], size = 10): T[][] {
  const parts: T[][] = [];
  for (let i = 0; i < items.length; i += size) parts.push(items.slice(i, i + size));
  return parts;
}
