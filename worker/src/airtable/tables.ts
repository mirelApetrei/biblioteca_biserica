// Airtable table and field names in one place (they must match the base exactly).

export const TABLES = {
  books: 'Books',
  categories: 'Categories',
  movements: 'Movements',
  users: 'Users',
} as const;

export const BOOK = {
  title: 'Title',
  subtitle: 'Subtitle',
  authors: 'Authors',
  isbn: 'ISBN',
  code: 'Code',
  publisher: 'Publisher',
  year: 'Year',
  language: 'Language',
  pages: 'Pages',
  category: 'Category',
  description: 'Description',
  price: 'Price',
  currency: 'Currency',
  stock: 'Stock',
  lowStockAt: 'LowStockAt',
  location: 'Location',
  metaSource: 'MetaSource',
  coverFrontUrl: 'CoverFrontUrl',
  coverBackUrl: 'CoverBackUrl',
  coverFront: 'CoverFront',
  coverBack: 'CoverBack',
  inside1Url: 'Inside1Url',
  inside2Url: 'Inside2Url',
  inside1: 'Inside1',
  inside2: 'Inside2',
  active: 'Active',
  addedBy: 'AddedBy',
  modifiedAt: 'ModifiedAt',
} as const;

export const CATEGORY = { name: 'Name', color: 'Color', sortOrder: 'SortOrder' } as const;

export const MOVEMENT = {
  book: 'Book',
  type: 'Type',
  quantity: 'Quantity',
  unitPrice: 'UnitPrice',
  currency: 'Currency',
  status: 'Status',
  confirmedBy: 'ConfirmedBy',
  confirmedAt: 'ConfirmedAt',
  payment: 'Payment',
  occurredAt: 'OccurredAt',
  staffName: 'StaffName',
  clientRequestId: 'ClientRequestId',
  note: 'Note',
  deletedTitle: 'DeletedTitle',
} as const;

export const USER = { name: 'Name', email: 'Email', role: 'Role', active: 'Active' } as const;
