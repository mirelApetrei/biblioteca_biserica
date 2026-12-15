// Form model: everything is text while the user types. See book-validate.ts for validation.
import {
  type Book,
  type BookFields,
  type Currency,
  currencyOf,
  type Language,
  type MetaSource,
} from '@librarie/shared';

export interface BookFormState {
  title: string;
  subtitle: string;
  authors: string;
  isbn: string;
  publisher: string;
  year: string;
  language: Language;
  pages: string;
  categoryId: string;
  description: string;
  price: string;
  currency: Currency;
  stock: string;
  lowStockAt: string;
  location: string;
  metaSource: MetaSource;
  coverFrontUrl: string;
  coverBackUrl: string;
  inside1Url: string;
  inside2Url: string;
}

export type FormErrors = Partial<Record<keyof BookFormState, string>>;

/** A blank form for a new book. */
export function emptyForm(currency: Currency = 'EUR'): BookFormState {
  return {
    title: '',
    subtitle: '',
    authors: '',
    isbn: '',
    publisher: '',
    year: '',
    language: 'ro',
    pages: '',
    categoryId: '',
    description: '',
    price: '',
    currency,
    stock: '1',
    lowStockAt: '1',
    location: '',
    metaSource: 'Manual',
    coverFrontUrl: '',
    coverBackUrl: '',
    inside1Url: '',
    inside2Url: '',
  };
}

/** Fills a form from an existing book (for editing). */
export function formFromBook(b: Book): BookFormState {
  return {
    title: b.title,
    subtitle: b.subtitle,
    authors: b.authors.join('; '),
    isbn: b.isbn,
    publisher: b.publisher,
    year: b.year?.toString() ?? '',
    language: b.language,
    pages: b.pages?.toString() ?? '',
    categoryId: b.categoryId ?? '',
    description: b.description,
    price: String(b.price),
    currency: currencyOf(b),
    stock: String(b.stock),
    lowStockAt: String(b.lowStockAt),
    location: b.location,
    metaSource: b.metaSource,
    coverFrontUrl: b.coverFrontUrl,
    coverBackUrl: b.coverBackUrl,
    // Books saved before inside photos existed have none.
    inside1Url: b.inside1Url ?? '',
    inside2Url: b.inside2Url ?? '',
  };
}

/** A new book that starts as a copy of a similar one: same details, its own photos and count. */
export function formLikeBook(b: Book): BookFormState {
  return {
    ...formFromBook(b),
    stock: '1',
    coverFrontUrl: '',
    coverBackUrl: '',
    inside1Url: '',
    inside2Url: '',
  };
}

/** Copies looked-up metadata into the form, only into fields that are still empty. */
export function applyLookup(
  form: BookFormState,
  data: Partial<BookFields>,
  source: MetaSource | null,
) {
  const next = { ...form };
  if (!next.title && data.title) next.title = data.title;
  if (!next.subtitle && data.subtitle) next.subtitle = data.subtitle;
  if (!next.authors && data.authors?.length) next.authors = data.authors.join('; ');
  if (!next.publisher && data.publisher) next.publisher = data.publisher;
  if (!next.year && data.year) next.year = String(data.year);
  if (!next.pages && data.pages) next.pages = String(data.pages);
  if (!next.description && data.description) next.description = data.description;
  if (data.language) next.language = data.language;
  if (source) next.metaSource = source;
  return next;
}
