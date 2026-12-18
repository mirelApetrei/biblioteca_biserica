// Tests for the hash route matcher.
import { describe, expect, it } from 'vitest';
import { matchRoute } from './routes';

describe('matchRoute', () => {
  it('defaults to the catalog', () => {
    expect(matchRoute('').name).toBe('catalog');
  });

  it('extracts ids and query parameters', () => {
    expect(matchRoute('#/book/recABC')).toMatchObject({ name: 'book', params: { id: 'recABC' } });
    expect(matchRoute('#/book/recABC/edit').name).toBe('bookEdit');
    expect(matchRoute('#/add?isbn=9780306406157')).toMatchObject({
      name: 'bookNew',
      query: { isbn: '9780306406157' },
    });
  });

  it('keeps the address printed in the QR code', () => {
    expect(matchRoute('#/carti').name).toBe('guest');
    expect(matchRoute('#/carti/recABC')).toMatchObject({
      name: 'guestBook',
      params: { id: 'recABC' },
    });
  });

  it('reports unknown paths', () => {
    expect(matchRoute('#/nope').name).toBe('notFound');
  });
});
