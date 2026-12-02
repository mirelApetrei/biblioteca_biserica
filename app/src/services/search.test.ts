// Tests for catalog search and filtering.
import { describe, expect, it } from 'vitest';
import { makeBook } from './fixtures';
import { type CatalogFilter, filterBooks } from './search';

const all: CatalogFilter = { query: '', categoryId: null, status: 'all', sort: 'title' };
const books = [
  makeBook({ id: 'a', title: 'Puterea rugăciunii', stock: 5 }),
  makeBook({
    id: 'b',
    title: 'Calea spre Hristos',
    authors: ['E. White'],
    isbn: '9789731234567',
    stock: 0,
  }),
  makeBook({ id: 'c', title: 'Ascunsă', active: false }),
];

describe('filterBooks', () => {
  it('finds books ignoring diacritics and hides inactive ones', () => {
    expect(filterBooks(books, { ...all, query: 'rugaciunii' }).map((b) => b.id)).toEqual(['a']);
    expect(filterBooks(books, all).map((b) => b.id)).toEqual(['b', 'a']);
  });

  it('matches by author, ISBN fragment and multiple words', () => {
    expect(filterBooks(books, { ...all, query: 'white hristos' }).map((b) => b.id)).toEqual(['b']);
    expect(filterBooks(books, { ...all, query: '97312345' }).map((b) => b.id)).toEqual(['b']);
  });

  it('filters by stock status', () => {
    expect(filterBooks(books, { ...all, status: 'out' }).map((b) => b.id)).toEqual(['b']);
  });
});
