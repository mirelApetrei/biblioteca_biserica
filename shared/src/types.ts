// Domain types shared by the app and the Worker (the "contract" between them).

export const LANGUAGES = ['ro', 'en', 'hu', 'other'] as const;
export type Language = (typeof LANGUAGES)[number];

export const META_SOURCES = ['OpenLibrary', 'GoogleBooks', 'Manual', 'OCR'] as const;
export type MetaSource = (typeof META_SOURCES)[number];

export const MOVEMENT_TYPES = ['Sale', 'Restock', 'Adjustment'] as const;
export type MovementType = (typeof MOVEMENT_TYPES)[number];

export const PAYMENTS = ['Numerar', 'Card', 'Transfer'] as const;
export type Payment = (typeof PAYMENTS)[number];

/** Prices are in lei or euro; there is no conversion between them. */
export const CURRENCIES = ['RON', 'EUR'] as const;
export type Currency = (typeof CURRENCIES)[number];
/** A librarian's sale waits for the admin (Pending) until confirmed or cancelled. */
export const SALE_STATUSES = ['Pending', 'Confirmed', 'Cancelled'] as const;
export type SaleStatus = (typeof SALE_STATUSES)[number];

/** A short message for one user, shown the next time they open the app. */
export interface Notice {
  id: string;
  text: string;
  at: string;
}

/** A total per currency. */
export type Money = Partial<Record<Currency, number>>;

/** admin = full access, staff = librarian (read, sell; add books when allowed), viewer = read only. */
export const ROLES = ['admin', 'staff', 'viewer'] as const;
export type Role = (typeof ROLES)[number];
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
  currency: Currency;
  lowStockAt: number;
  location: string;
  metaSource: MetaSource;
  coverFrontUrl: string;
  coverBackUrl: string;
  /** Two optional photos of the pages inside. */
  inside1Url: string;
  inside2Url: string;
}

/** A book as stored in Airtable and in the local catalog. */
export interface Book extends BookFields {
  id: string;
  code: string;
  stock: number;
  active: boolean;
  modifiedAt: string;
  /** Who added it (missing on books cached before this existed). */
  addedBy?: string;
}

export interface Movement {
  id: string;
  bookId: string;
  type: MovementType;
  quantity: number;
  unitPrice: number;
  currency: Currency;
  payment: Payment | null;
  occurredAt: string;
  staffName: string;
  clientRequestId: string;
  note: string;
  /** Missing on older movements: they count as confirmed. */
  status?: SaleStatus;
  /** Who sold it, for the "confirmed" message (pending sales only). */
  staffEmail?: string;
  /** Title of a book that was deleted since. */
  bookTitle?: string;
}

/** The cached catalog served by GET /catalog. */
export interface Snapshot {
  version: string;
  generatedAt: string;
  books: Book[];
  categories: Category[];
}

export interface SessionUser {
  email: string;
  name: string;
  role: Role;
  /** Librarians: may add books until this moment (ISO time). Missing or past = may not. */
  addUntil?: string | null;
}

/** A librarian and their permission to add books, as the admin sees it. */
export interface Adder {
  email: string;
  name: string;
  addUntil: string | null;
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
  /** With reason 'recent_restock': the copies somebody else has just added. */
  other?: RecentRestock;
}

export interface RecentRestock {
  staffName: string;
  quantity: number;
  occurredAt: string;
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
  /** With reason 'duplicate': the book that is already in the catalog. */
  existing?: Book;
}

export interface ReportSoldLine {
  bookId: string;
  title: string;
  quantity: number;
  revenue: Money;
}

export interface ReportStockLine {
  bookId: string;
  title: string;
  code: string;
  stock: number;
}

/** What was sold between `from` and `to`, plus the stock at the moment of the report. */
export interface SalesReport {
  from: string;
  to: string;
  sold: ReportSoldLine[];
  soldCopies: number;
  revenue: Money;
  outOfStock: ReportStockLine[];
  inStock: ReportStockLine[];
  inStockCopies: number;
}

export const REPORT_PERIODS = ['current', 'previous'] as const;
export type ReportPeriod = (typeof REPORT_PERIODS)[number];

/** What anyone with the QR code may see of a book. Nothing about staff, codes or shelves. */
export type PublicBook = Pick<
  Book,
  | 'id'
  | 'title'
  | 'subtitle'
  | 'authors'
  | 'isbn'
  | 'publisher'
  | 'year'
  | 'language'
  | 'pages'
  | 'categoryId'
  | 'description'
  | 'price'
  | 'currency'
  | 'stock'
  | 'coverFrontUrl'
  | 'coverBackUrl'
  | 'inside1Url'
  | 'inside2Url'
>;

/** Served by GET /public/catalog, without login. */
export interface PublicCatalog {
  books: PublicBook[];
  categories: Category[];
}
