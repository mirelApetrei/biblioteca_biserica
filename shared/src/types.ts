// Domain types shared by the app and the Worker (the "contract" between them).

export const LANGUAGES = ['ro', 'en', 'hu', 'other'] as const;
export type Language = (typeof LANGUAGES)[number];

export const META_SOURCES = ['OpenLibrary', 'GoogleBooks', 'Manual', 'OCR'] as const;
export type MetaSource = (typeof META_SOURCES)[number];

export const MOVEMENT_TYPES = ['Sale', 'Restock', 'Adjustment'] as const;
export type MovementType = (typeof MOVEMENT_TYPES)[number];

export const PAYMENTS = ['Numerar', 'Card', 'Transfer'] as const;
export type Payment = (typeof PAYMENTS)[number];

export type Role = 'admin' | 'staff';
export type StockStatus = 'ok' | 'low' | 'out';

export interface Category {
  id: string;
  name: string;
  color: string;
  sortOrder: number;
}

/** Fields a person can edit on a book. */
export interface BookFields {
  title: string;
  subtitle: string;
  authors: string[];
  isbn: string;
  publisher: string;
  year: number | null;
  language: Language;
  pages: number | null;
  categoryId: string | null;
  description: string;
  price: number;
  lowStockAt: number;
  location: string;
  metaSource: MetaSource;
  coverFrontUrl: string;
  coverBackUrl: string;
}

/** A book as stored in Airtable and in the local catalog. */
export interface Book extends BookFields {
  id: string;
  code: string;
  stock: number;
  active: boolean;
  modifiedAt: string;
}

export interface Movement {
  id: string;
  bookId: string;
  type: MovementType;
  quantity: number;
  unitPrice: number;
  payment: Payment | null;
  occurredAt: string;
  staffName: string;
  clientRequestId: string;
  note: string;
}

/** The cached catalog served by GET /catalog. */
export interface Snapshot {
  version: string;
  generatedAt: string;
  books: Book[];
  categories: Category[];
}

export interface SessionUser {
  name: string;
  role: Role;
}

export interface LoginResponse extends SessionUser {
  token: string;
}

export type MovementStatus = 'applied' | 'duplicate' | 'rejected';

export interface MovementResult {
  clientRequestId: string;
  status: MovementStatus;
  /** New stock after the movement, or null when rejected. */
  stock: number | null;
  reason?: string;
}

export interface CatalogResponse {
  notModified: boolean;
  snapshot?: Snapshot;
}

export interface UsageInfo {
  month: string;
  used: number;
  limit: number;
}

export interface IsbnLookup {
  isbn: string;
  found: boolean;
  source: MetaSource | null;
  data: Partial<BookFields>;
  /** Id of a book in our catalog that already has this ISBN, if any. */
  existingBookId: string | null;
}

export type BookCreateStatus = 'created' | 'duplicate' | 'rejected';

export interface BookCreateResult {
  clientRequestId: string;
  status: BookCreateStatus;
  book: Book | null;
  reason?: string;
}
