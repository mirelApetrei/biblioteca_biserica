// Combines two lookup results: Open Library first, Google Books fills the gaps.
import type { BookFields, MetaSource } from '@librarie/shared';

type Partial_ = Partial<BookFields>;

const isEmpty = (value: unknown) =>
  value === undefined || value === '' || (Array.isArray(value) && value.length === 0);

/** Merges field by field; `source` is whoever supplied the title (null if nobody did). */
export function mergeLookups(
  openLibrary: Partial_,
  googleBooks: Partial_,
): { data: Partial_; source: MetaSource | null } {
  const data: Record<string, unknown> = { ...googleBooks };
  for (const [key, value] of Object.entries(openLibrary)) {
    if (!isEmpty(value)) data[key] = value;
  }
  const source: MetaSource | null = !isEmpty(openLibrary.title)
    ? 'OpenLibrary'
    : !isEmpty(googleBooks.title)
      ? 'GoogleBooks'
      : null;
  return { data: data as Partial_, source };
}
