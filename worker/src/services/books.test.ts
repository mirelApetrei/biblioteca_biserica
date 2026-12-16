// Tests for creating books: duplicate ISBNs and the inside photos.
import type { CreateBookInput } from '@librarie/shared';
import { describe, expect, it } from 'vitest';
import { bookRecord, createFakeAirtable } from '../../test/fake-airtable';
import { createFakeKv } from '../../test/fake-kv';
import { createBooks } from './books';

const ISBN = '9780306406157';
const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;

const newBook = (n: number, extra: Partial<CreateBookInput> = {}): CreateBookInput => ({
  title: 'Biblia',
  subtitle: '',
  authors: [],
  isbn: ISBN,
  publisher: '',
  year: null,
  language: 'ro',
  pages: null,
  categoryId: null,
  description: '',
  price: 30,
  currency: 'EUR',
  lowStockAt: 1,
  location: '',
  metaSource: 'Manual',
  coverFrontUrl: '',
  coverBackUrl: '',
  inside1Url: '',
  inside2Url: '',
  stock: 2,
  clientRequestId: uuid(n),
  ...extra,
});

function setup() {
  const api = createFakeAirtable({
    Books: [bookRecord('recAAAAAAAAAAAAAA', 1, { ISBN })],
    Categories: [],
  });
  return { api, kv: createFakeKv() };
}

describe('createBooks', () => {
  it('refuses a second book with the same ISBN unless the admin confirmed it', async () => {
    const deps = setup();
    const [refused] = await createBooks(deps, [newBook(1)], 'Admin');
    expect(refused).toMatchObject({ status: 'rejected', reason: 'duplicate' });
    expect(refused?.existing?.id).toBe('recAAAAAAAAAAAAAA');
    const [created] = await createBooks(deps, [newBook(2, { allowSameIsbn: true })], 'Admin');
    expect(created?.status).toBe('created');
    expect(created?.book?.isbn).toBe(ISBN);
  });

  it('saves the inside photos and shows them in Airtable too', async () => {
    const deps = setup();
    const url = 'https://example.com/img/a.jpg';
    const [result] = await createBooks(deps, [newBook(3, { isbn: '', inside1Url: url })], 'Admin');
    expect(result?.book?.inside1Url).toBe(url);
    const rows = await deps.api.list('Books');
    expect(rows.at(-1)?.fields.Inside1).toEqual([{ url }]);
  });
});

describe('two people adding the same book', () => {
  it('returns the existing book, also by title and inside one request', async () => {
    const deps = setup();
    const first = newBook(10, { title: 'Calea Creștinului', isbn: '' });
    const again = newBook(11, { title: 'calea crestinului', isbn: '' });
    const [a, b] = await createBooks(deps, [first, again], 'Ana');
    expect(a?.status).toBe('created');
    expect(b).toMatchObject({ reason: 'duplicate', existing: { id: a?.book?.id, addedBy: 'Ana' } });
    const [c] = await createBooks(
      deps,
      [newBook(12, { title: 'Calea creștinului', isbn: '' })],
      'Dan',
    );
    expect(c?.existing?.id).toBe(a?.book?.id);
  });
});
