// Converts between Airtable records (field names) and our domain types.
import {
  type Book,
  type BookFields,
  type Category,
  CURRENCIES,
  type Currency,
  LANGUAGES,
  META_SOURCES,
  type MovementInput,
  type SaleStatus,
} from '@librarie/shared';
import type { AirtableRecord } from './client';
import { BOOK, CATEGORY, MOVEMENT } from './tables';

type Fields = Record<string, unknown>;
const str = (v: unknown) => (typeof v === 'string' ? v : '');
const num = (v: unknown) => (typeof v === 'number' ? v : 0);
const numOrNull = (v: unknown) => (typeof v === 'number' ? v : null);
const pick = <T extends string>(v: unknown, allowed: readonly T[], fallback: T): T =>
  allowed.includes(v as T) ? (v as T) : fallback;

/** Airtable record -> Book. Missing/empty fields get safe defaults. */
export function recordToBook(r: AirtableRecord): Book {
  const f = r.fields;
  const category = f[BOOK.category];
  return {
    id: r.id,
    title: str(f[BOOK.title]),
    subtitle: str(f[BOOK.subtitle]),
    authors: str(f[BOOK.authors])
      .split(';')
      .map((a) => a.trim())
      .filter(Boolean),
    isbn: str(f[BOOK.isbn]),
    code: str(f[BOOK.code]),
    publisher: str(f[BOOK.publisher]),
    year: numOrNull(f[BOOK.year]),
    language: pick(f[BOOK.language], LANGUAGES, 'ro'),
    pages: numOrNull(f[BOOK.pages]),
    categoryId: Array.isArray(category) ? (category[0] ?? null) : null,
    description: str(f[BOOK.description]),
    price: num(f[BOOK.price]),
    currency: pick(f[BOOK.currency], CURRENCIES, 'RON'),
    stock: num(f[BOOK.stock]),
    lowStockAt: typeof f[BOOK.lowStockAt] === 'number' ? (f[BOOK.lowStockAt] as number) : 1,
    location: str(f[BOOK.location]),
    metaSource: pick(f[BOOK.metaSource], META_SOURCES, 'Manual'),
    coverFrontUrl: str(f[BOOK.coverFrontUrl]),
    coverBackUrl: str(f[BOOK.coverBackUrl]),
    inside1Url: str(f[BOOK.inside1Url]),
    inside2Url: str(f[BOOK.inside2Url]),
    active: f[BOOK.active] === true,
    modifiedAt: str(f[BOOK.modifiedAt]) || r.createdTime,
    addedBy: str(f[BOOK.addedBy]),
  };
}

/** Editable book fields -> Airtable fields. Only keys present in `input` are emitted. */
export function bookFieldsToAirtable(input: Partial<BookFields>): Fields {
  const out: Fields = {};
  const set = (key: string, value: unknown) => {
    out[key] = value;
  };
  if (input.title !== undefined) set(BOOK.title, input.title);
  if (input.subtitle !== undefined) set(BOOK.subtitle, input.subtitle);
  if (input.authors !== undefined) set(BOOK.authors, input.authors.join('; '));
  if (input.isbn !== undefined) set(BOOK.isbn, input.isbn);
  if (input.publisher !== undefined) set(BOOK.publisher, input.publisher);
  if (input.year !== undefined) set(BOOK.year, input.year);
  if (input.language !== undefined) set(BOOK.language, input.language);
  if (input.pages !== undefined) set(BOOK.pages, input.pages);
  if (input.categoryId !== undefined)
    set(BOOK.category, input.categoryId ? [input.categoryId] : []);
  if (input.description !== undefined) set(BOOK.description, input.description);
  if (input.price !== undefined) set(BOOK.price, input.price);
  if (input.currency !== undefined) set(BOOK.currency, input.currency);
  if (input.lowStockAt !== undefined) set(BOOK.lowStockAt, input.lowStockAt);
  if (input.location !== undefined) set(BOOK.location, input.location);
  if (input.metaSource !== undefined) set(BOOK.metaSource, input.metaSource);
  addCover(out, BOOK.coverFrontUrl, BOOK.coverFront, input.coverFrontUrl);
  addCover(out, BOOK.coverBackUrl, BOOK.coverBack, input.coverBackUrl);
  addCover(out, BOOK.inside1Url, BOOK.inside1, input.inside1Url);
  addCover(out, BOOK.inside2Url, BOOK.inside2, input.inside2Url);
  return out;
}

/** The URL field is what the app uses; the attachment copy is only for the Airtable UI. */
function addCover(out: Fields, urlKey: string, attachKey: string, url: string | undefined) {
  if (url === undefined) return;
  out[urlKey] = url || null;
  if (url) out[attachKey] = [{ url }];
}

/** Airtable record -> Category. */
export function recordToCategory(r: AirtableRecord): Category {
  return {
    id: r.id,
    name: str(r.fields[CATEGORY.name]),
    color: str(r.fields[CATEGORY.color]) || '#7c5cff',
    sortOrder: num(r.fields[CATEGORY.sortOrder]),
  };
}

/** A validated movement -> Airtable fields for the Movements table. */
export function movementToAirtable(
  m: MovementInput,
  currency: Currency,
  staffName: string,
  status: SaleStatus = 'Confirmed',
): Fields {
  return {
    [MOVEMENT.book]: [m.bookId],
    [MOVEMENT.type]: m.type,
    [MOVEMENT.quantity]: m.quantity,
    [MOVEMENT.unitPrice]: m.unitPrice,
    [MOVEMENT.currency]: currency,
    [MOVEMENT.status]: status,
    [MOVEMENT.payment]: m.payment,
    [MOVEMENT.occurredAt]: m.occurredAt,
    [MOVEMENT.staffName]: staffName,
    [MOVEMENT.clientRequestId]: m.clientRequestId,
    [MOVEMENT.note]: m.note ?? '',
  };
}
