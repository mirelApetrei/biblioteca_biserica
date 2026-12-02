// Tests for the external metadata parsers and the merge rule.
import { describe, expect, it } from 'vitest';
import { parseGoogleBooks } from './google-books';
import { mergeLookups } from './merge';
import { parseOpenLibrary, parseYear } from './open-library';

describe('isbn lookups', () => {
  it('parses Open Library data', () => {
    const json = {
      'ISBN:9780306406157': {
        title: 'Puterea rugăciunii',
        authors: [{ name: 'Ellen G. White' }],
        publishers: [{ name: 'Viață și Sănătate' }],
        publish_date: 'March 2015',
        number_of_pages: 240,
      },
    };
    expect(parseOpenLibrary(json)).toMatchObject({
      title: 'Puterea rugăciunii',
      authors: ['Ellen G. White'],
      publisher: 'Viață și Sănătate',
      year: 2015,
      pages: 240,
    });
    expect(parseOpenLibrary({})).toEqual({});
  });

  it('parses Google Books data and maps unknown languages to "other"', () => {
    const json = { items: [{ volumeInfo: { title: 'X', authors: ['A'], language: 'fr' } }] };
    expect(parseGoogleBooks(json)).toMatchObject({ title: 'X', language: 'other' });
    expect(parseGoogleBooks({ items: [] })).toEqual({});
  });

  it('merges field by field, preferring Open Library', () => {
    const ol = { title: 'Titlu OL', authors: [] };
    const gb = { title: 'Titlu GB', authors: ['Autor'], pages: 100 };
    const merged = mergeLookups(ol, gb);
    expect(merged.data).toMatchObject({ title: 'Titlu OL', authors: ['Autor'], pages: 100 });
    expect(merged.source).toBe('OpenLibrary');
    expect(mergeLookups({}, {}).source).toBeNull();
  });

  it('extracts a year from free text', () => {
    expect(parseYear('5 March 2015')).toBe(2015);
    expect(parseYear('n.d.')).toBeNull();
  });
});
