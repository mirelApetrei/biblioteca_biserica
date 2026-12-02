// Google Books lookup (fallback source). Needs GOOGLE_BOOKS_KEY for reliable quotas.
import { type BookFields, LANGUAGES, type Language } from '@librarie/shared';
import { parseYear } from './open-library';

type Partial_ = Partial<BookFields>;

/** Converts a Google Books volumes response into our fields (empty object if not found). */
export function parseGoogleBooks(json: unknown): Partial_ {
  const item = (json as { items?: { volumeInfo?: Record<string, unknown> }[] })?.items?.[0];
  const info = item?.volumeInfo;
  if (!info || typeof info.title !== 'string') return {};
  const out: Partial_ = {
    title: info.title,
    authors: Array.isArray(info.authors) ? info.authors.map(String) : [],
  };
  if (typeof info.subtitle === 'string') out.subtitle = info.subtitle;
  if (typeof info.publisher === 'string') out.publisher = info.publisher;
  const year = parseYear(info.publishedDate);
  if (year) out.year = year;
  if (typeof info.pageCount === 'number' && info.pageCount > 0) out.pages = info.pageCount;
  if (typeof info.description === 'string') out.description = info.description.slice(0, 4000);
  const lang = String(info.language ?? '');
  out.language = (LANGUAGES as readonly string[]).includes(lang) ? (lang as Language) : 'other';
  return out;
}

/** Fetches metadata for an ISBN-13. Returns {} on any failure. */
export async function fetchGoogleBooks(
  isbn13: string,
  apiKey: string | undefined,
  fetchImpl: typeof fetch = fetch,
): Promise<Partial_> {
  const key = apiKey ? `&key=${encodeURIComponent(apiKey)}` : '';
  try {
    const res = await fetchImpl(
      `https://www.googleapis.com/books/v1/volumes?q=isbn:${isbn13}${key}`,
    );
    return res.ok ? parseGoogleBooks(await res.json()) : {};
  } catch {
    return {};
  }
}
