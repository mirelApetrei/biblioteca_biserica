// Tests for turning the text form into a validated request body.
import { describe, expect, it } from 'vitest';
import { emptyForm } from './book-form';
import { validateEdit, validateNew } from './book-validate';

const ID = '3f2b8c1e-5a4d-4e6f-8a9b-0c1d2e3f4a5b';

describe('book form', () => {
  it('builds a valid body, accepting a decimal comma and an ISBN-10', () => {
    const form = {
      ...emptyForm(),
      title: ' Calea spre Hristos ',
      price: '35,5',
      currency: 'RON' as const,
      isbn: '0-306-40615-2',
      authors: 'A; B ;',
    };
    const { value } = validateNew(form, ID);
    expect(value).toMatchObject({
      title: 'Calea spre Hristos',
      price: 35.5,
      currency: 'RON',
      isbn: '9780306406157',
      authors: ['A', 'B'],
    });
  });

  it('reports which fields are wrong', () => {
    const form = { ...emptyForm(), title: '', price: 'abc', isbn: '123' };
    const { errors } = validateNew(form, ID);
    expect(Object.keys(errors ?? {}).sort()).toEqual(['isbn', 'price', 'title']);
  });

  it('allows a book without a barcode', () => {
    const { value } = validateNew({ ...emptyForm(), title: 'Fără cod', price: '10' }, ID);
    expect(value?.isbn).toBe('');
  });

  it('never sends stock when editing', () => {
    const { value } = validateEdit(
      { ...emptyForm(), title: 'X', price: '5', stock: '99' },
      '2026-11-01T00:00:00.000Z',
    );
    expect(value && 'stock' in value).toBe(false);
  });
});
