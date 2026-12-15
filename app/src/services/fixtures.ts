// Test helper: builds a complete Book with sensible defaults.
import type { Book } from '@librarie/shared';

/** Creates a Book for tests; override any field. */
export function makeBook(overrides: Partial<Book> = {}): Book {
  return {
    id: 'recAAAAAAAAAAAAAA',
    title: 'Puterea rugăciunii',
    subtitle: '',
    authors: ['Ellen G. White'],
    isbn: '9780306406157',
    code: '9780306406157',
    publisher: '',
    year: 2015,
    language: 'ro',
    pages: 240,
    categoryId: null,
    description: '',
    price: 35,
    currency: 'RON',
    stock: 5,
    lowStockAt: 1,
    location: '',
    metaSource: 'Manual',
    coverFrontUrl: '',
    coverBackUrl: '',
    inside1Url: '',
    inside2Url: '',
    active: true,
    modifiedAt: '2026-11-01T10:00:00.000Z',
    ...overrides,
  };
}
