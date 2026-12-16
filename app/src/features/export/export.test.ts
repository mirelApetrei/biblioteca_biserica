// Tests for the downloadable list: which rows, the Excel file and the PDF structure.
import { describe, expect, it } from 'vitest';
import { crc32 } from '../../lib/zip';
import { makeBook } from '../../services/fixtures';
import { bookList } from './book-list';
import { wrap } from './book-list-pdf';
import { bookListXlsx } from './book-list-xlsx';
import { picturesToPdf } from './pdf';

const books = [
  makeBook({
    id: '1',
    title: 'Șoapte',
    authors: ['A & B', 'C'],
    price: 12.5,
    currency: 'EUR',
    stock: 2,
  }),
  makeBook({ id: '2', title: 'Biblia', subtitle: 'piele', price: 30, currency: 'RON', stock: 3 }),
  makeBook({ id: '3', title: 'Ascunsă', active: false }),
];

describe('book list', () => {
  it('lists visible books by title, with totals per currency', () => {
    const list = bookList(books);
    expect(list.rows.map((r) => r.title)).toEqual(['Biblia – piele', 'Șoapte']);
    expect(list).toMatchObject({ copies: 5, value: { RON: 90, EUR: 25 } });
  });

  it('writes an Excel file with numbers and Romanian letters', () => {
    const bytes = bookListXlsx(bookList(books));
    const text = new TextDecoder().decode(bytes);
    expect(text.startsWith('PK')).toBe(true);
    expect(text).toContain('Șoapte');
    expect(text).toContain('A &amp; B, C');
    expect(text).toContain('<v>12.5</v>');
    expect(crc32(new TextEncoder().encode('123456789'))).toBe(0xcbf43926);
  });

  it('writes a PDF whose index points at the right places', () => {
    const picture = { jpeg: new Uint8Array([255, 216, 255, 217]), width: 1, height: 1 };
    const text = new TextDecoder('latin1').decode(picturesToPdf([picture, picture]));
    expect(text).toContain('/Count 2');
    const start = Number(/startxref\n(\d+)/.exec(text)?.[1]);
    expect(text.slice(start, start + 4)).toBe('xref');
    const offsets = [...text.matchAll(/(\d{10}) 00000 n/g)].map((m) => Number(m[1]));
    for (const [i, at] of offsets.entries())
      expect(text.slice(at)).toMatch(new RegExp(`^${i + 1} 0 obj`));
  });

  it('wraps long titles and cuts very long words', () => {
    const measure = (s: string) => s.length;
    expect(wrap(measure, 'unu doi trei', 7)).toEqual(['unu doi', 'trei']);
    expect(wrap(measure, 'abcdefghij x', 4)).toEqual(['abcd', 'efgh', 'ij x']);
    expect(wrap(measure, '', 4)).toEqual(['']);
  });
});
