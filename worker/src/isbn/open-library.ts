// Open Library lookup (free, no key). Asks for ISBN-13 and ISBN-10 in one request.
import { type BookFields, isbn13To10 } from '@librarie/shared';

type Partial_ = Partial<BookFields>;

/** Pulls the first 4-digit year out of strings like "March 5, 2015". */
export function parseYear(text: unknown): number | null {
  const match = typeof text === 'string' ? text.match(/\b(1[0-9]{3}|20[0-9]{2})\b/) : null;
  return match ? Number(match[1]) : null;
}

/** Converts an Open Library "data" response into our fields (empty object if not found). */
export function parseOpenLibrary(json: unknown): Partial_ {
  const entry = Object.values((json ?? {}) as Record<string, Record<string, unknown>>)[0];
  if (!entry || typeof entry.title !== 'string') return {};
  const names = (list: unknown) =>
    Array.isArray(list)
      ? list.map((x) => String((x as { name?: string }).name ?? '')).filter(Boolean)
      : [];
  const out: Partial_ = { title: entry.title, authors: names(entry.authors) };
  if (typeof entry.subtitle === 'string') out.subtitle = entry.subtitle;
  const publisher = names(entry.publishers)[0];
  if (publisher) out.publisher = publisher;
  const year = parseYear(entry.publish_date);
  if (year) out.year = year;
  if (typeof entry.number_of_pages === 'number') out.pages = entry.number_of_pages;
  return out;
}

/** Fetches metadata for an ISBN-13. Returns {} on any failure. */
export async function fetchOpenLibrary(
  isbn13: string,
  contactEmail: string,
  fetchImpl: typeof fetch = fetch,
): Promise<Partial_> {
  const keys = [isbn13, isbn13To10(isbn13)].filter(Boolean).map((i) => `ISBN:${i}`);
  const url = `https://openlibrary.org/api/books?bibkeys=${keys.join(',')}&format=json&jscmd=data`;
  try {
    const res = await fetchImpl(url, {
      headers: { 'User-Agent': `Librarie/1.0 (${contactEmail})` },
    });
    return res.ok ? parseOpenLibrary(await res.json()) : {};
  } catch {
    return {};
  }
}
