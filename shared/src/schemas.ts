// Valibot schemas for everything that crosses the network. The Worker validates
// with them; the app uses them to check forms before sending.
import * as v from 'valibot';
import { isValidIsbn13, toIsbn13 } from './isbn';
import {
  CURRENCIES,
  LANGUAGES,
  META_SOURCES,
  MOVEMENT_TYPES,
  PAYMENTS,
  REPORT_PERIODS,
} from './types';

const text = (max: number) => v.pipe(v.string(), v.trim(), v.maxLength(max));
const int = (min: number, max: number) =>
  v.pipe(v.number(), v.integer(), v.minValue(min), v.maxValue(max));

/** Airtable record ids look like "rec" + 14 letters/digits. */
export const RecordIdSchema = v.pipe(v.string(), v.regex(/^rec[A-Za-z0-9]{14}$/));

/** Empty string (no barcode) or any valid ISBN, normalized to ISBN-13. */
export const IsbnSchema = v.pipe(
  v.string(),
  v.trim(),
  v.transform((raw) => (raw === '' ? '' : (toIsbn13(raw) ?? raw))),
  v.check((value) => value === '' || isValidIsbn13(value), 'Invalid ISBN'),
);

const bookEntries = {
  title: v.pipe(text(200), v.minLength(1)),
  subtitle: text(200),
  authors: v.pipe(v.array(text(120)), v.maxLength(10)),
  isbn: IsbnSchema,
  publisher: text(120),
  year: v.nullable(int(1000, 2100)),
  language: v.picklist(LANGUAGES),
  pages: v.nullable(int(1, 5000)),
  categoryId: v.nullable(RecordIdSchema),
  description: text(4000),
  price: v.pipe(v.number(), v.minValue(0), v.maxValue(100000)),
  currency: v.picklist(CURRENCIES),
  lowStockAt: int(0, 1000),
  location: text(60),
  metaSource: v.picklist(META_SOURCES),
  coverFrontUrl: text(300),
  coverBackUrl: text(300),
  inside1Url: text(300),
  inside2Url: text(300),
};

/** Body of one new book. `stock` is the initial quantity. */
export const CreateBookSchema = v.object({
  ...bookEntries,
  // Books queued by an older version of the app have no currency: they are in lei.
  currency: v.optional(v.picklist(CURRENCIES), 'RON'),
  inside1Url: v.optional(text(300), ''),
  inside2Url: v.optional(text(300), ''),
  /** The person confirmed it is a different book with the same ISBN or title (e.g. another cover). */
  allowSameIsbn: v.optional(v.boolean()),
  stock: int(0, 9999),
  clientRequestId: v.pipe(v.string(), v.uuid()),
});

/** POST /books: up to 10 books per request (one Airtable call). */
export const CreateBooksBodySchema = v.object({
  books: v.pipe(v.array(CreateBookSchema), v.minLength(1), v.maxLength(10)),
});

/** PATCH /books/:id. Stock is deliberately absent: only movements change it. */
export const UpdateBookSchema = v.object({
  ...v.partial(v.object(bookEntries)).entries,
  active: v.optional(v.boolean()),
  baseModifiedAt: v.optional(v.string()),
});

/** One stock movement. Sale/Restock need a positive quantity; Adjustment is signed. */
export const MovementInputSchema = v.pipe(
  v.object({
    clientRequestId: v.pipe(v.string(), v.uuid()),
    bookId: RecordIdSchema,
    type: v.picklist(MOVEMENT_TYPES),
    quantity: v.pipe(int(-9999, 9999), v.notValue(0)),
    unitPrice: v.pipe(v.number(), v.minValue(0), v.maxValue(100000)),
    currency: v.optional(v.picklist(CURRENCIES)),
    payment: v.optional(v.picklist(PAYMENTS)),
    occurredAt: v.pipe(v.string(), v.isoTimestamp()),
    note: v.optional(text(500), ''),
    /** Restock: keep it even if somebody else has just added copies of this book. */
    keepBoth: v.optional(v.boolean()),
  }),
  v.check((m) => m.type === 'Adjustment' || m.quantity > 0, 'Quantity must be positive'),
);

/** POST /sales/confirm and /sales/cancel: the sales the admin decided on. */
export const SaleDecisionSchema = v.object({
  ids: v.pipe(v.array(RecordIdSchema), v.minLength(1), v.maxLength(100)),
});

/** POST /movements: up to 10 movements per request. */
export const MovementsBodySchema = v.object({
  movements: v.pipe(v.array(MovementInputSchema), v.minLength(1), v.maxLength(10)),
});

const EmailSchema = v.pipe(text(200), v.toLowerCase(), v.email());

/** POST /adders: let these librarians add books until a moment, or (null) no longer. */
export const SetAddersSchema = v.object({
  emails: v.pipe(v.array(EmailSchema), v.minLength(1), v.maxLength(100)),
  until: v.nullable(v.pipe(v.string(), v.isoTimestamp())),
});

/** POST /auth/request-code */
export const RequestCodeSchema = v.object({ email: EmailSchema });

/** POST /auth/verify-code */
export const VerifyCodeSchema = v.object({
  email: EmailSchema,
  code: v.pipe(v.string(), v.trim(), v.regex(/^\d{6}$/)),
});

export const ReportPeriodSchema = v.object({ period: v.picklist(REPORT_PERIODS) });

export type CreateBookInput = v.InferOutput<typeof CreateBookSchema>;
export type UpdateBookInput = v.InferOutput<typeof UpdateBookSchema>;
export type MovementInput = v.InferOutput<typeof MovementInputSchema>;
