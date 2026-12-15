// Tests for the network schemas: movements, books and login.
import * as v from 'valibot';
import { describe, expect, it } from 'vitest';
import { coverThumbUrl } from './cover';
import {
  CreateBookSchema,
  MovementInputSchema,
  UpdateBookSchema,
  VerifyCodeSchema,
} from './schemas';

const sale = {
  clientRequestId: '3f2b8c1e-5a4d-4e6f-8a9b-0c1d2e3f4a5b',
  bookId: 'recABCDEFGHIJKLMN',
  type: 'Sale',
  quantity: 1,
  unitPrice: 35,
  occurredAt: '2026-11-16T12:05:00.000Z',
};

describe('schemas', () => {
  it('accepts a valid sale and rejects zero or negative sale quantity', () => {
    expect(v.safeParse(MovementInputSchema, sale).success).toBe(true);
    expect(v.safeParse(MovementInputSchema, { ...sale, quantity: -1 }).success).toBe(false);
    expect(v.safeParse(MovementInputSchema, { ...sale, quantity: 0 }).success).toBe(false);
  });

  it('allows a negative quantity only for adjustments', () => {
    const adj = { ...sale, type: 'Adjustment', quantity: -2 };
    expect(v.safeParse(MovementInputSchema, adj).success).toBe(true);
  });

  it('normalizes an ISBN-10 on a new book to ISBN-13', () => {
    const book = {
      title: 'Test',
      subtitle: '',
      authors: [],
      isbn: '0-306-40615-2',
      publisher: '',
      year: null,
      language: 'ro',
      pages: null,
      categoryId: null,
      description: '',
      price: 10,
      lowStockAt: 1,
      location: '',
      metaSource: 'Manual',
      coverFrontUrl: '',
      coverBackUrl: '',
      stock: 2,
      clientRequestId: sale.clientRequestId,
    };
    const parsed = v.safeParse(CreateBookSchema, book);
    expect(parsed.success && parsed.output.isbn).toBe('9780306406157');
    expect(v.safeParse(CreateBookSchema, { ...book, isbn: '123' }).success).toBe(false);
    expect(parsed.success && parsed.output.currency).toBe('RON');
    expect(parsed.success && parsed.output.inside1Url).toBe('');
    expect(v.safeParse(CreateBookSchema, { ...book, currency: 'USD' }).success).toBe(false);
  });

  it('leaves the currency alone when an edit does not mention it', () => {
    const parsed = v.safeParse(UpdateBookSchema, { active: false });
    expect(parsed.success && parsed.output).toEqual({ active: false });
  });

  it('normalizes the email and requires a 6-digit code', () => {
    const ok = v.safeParse(VerifyCodeSchema, { email: ' Ana@Example.com ', code: '012345' });
    expect(ok.success && ok.output.email).toBe('ana@example.com');
    const valid = (email: string, code: string) =>
      v.safeParse(VerifyCodeSchema, { email, code }).success;
    expect(valid('ana@example.com', '1234')).toBe(false);
    expect(valid('ana', '123456')).toBe(false);
  });

  it('derives thumbnail URLs', () => {
    expect(coverThumbUrl('https://x/img/ab.jpg')).toBe('https://x/img/ab-320.jpg');
    expect(coverThumbUrl('')).toBe('');
  });
});
