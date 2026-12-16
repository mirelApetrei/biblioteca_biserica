// GET /isbn/:code - metadata lookup (cached 30 days) plus duplicate detection.
import { type IsbnLookup, toIsbn13 } from '@librarie/shared';
import { Hono } from 'hono';
import { createAirtable } from '../airtable/client';
import type { AppEnv } from '../env';
import { getCachedLookup, putCachedLookup } from '../isbn/cache';
import { fetchGoogleBooks } from '../isbn/google-books';
import { mergeLookups } from '../isbn/merge';
import { fetchOpenLibrary } from '../isbn/open-library';
import { AppError } from '../lib/errors';
import { requireAdder, requireAuth } from '../middleware/auth';
import { loadSnapshot } from '../services/snapshot';

export const isbnRoutes = new Hono<AppEnv>()
  .use(requireAuth, requireAdder)
  .get('/:code', async (c) => {
    const isbn = toIsbn13(c.req.param('code'));
    if (!isbn) throw new AppError(400, 'invalid_isbn');

    let lookup = await getCachedLookup(c.env.KV, isbn);
    if (!lookup) {
      const ol = await fetchOpenLibrary(isbn, c.env.CONTACT_EMAIL);
      const gb = ol.title ? {} : await fetchGoogleBooks(isbn, c.env.GOOGLE_BOOKS_KEY);
      const { data, source } = mergeLookups(ol, gb);
      lookup = { isbn, found: source !== null, source, data: { ...data, isbn } };
      await putCachedLookup(c.env.KV, lookup);
    }
    const snapshot = await loadSnapshot({ api: createAirtable(c.env), kv: c.env.KV });
    const existing = snapshot.books.find((b) => b.isbn === isbn);
    const body: IsbnLookup = { ...lookup, existingBookId: existing?.id ?? null };
    return c.json(body);
  });
