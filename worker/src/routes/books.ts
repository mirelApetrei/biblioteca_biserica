// POST /books (batch create) and PATCH /books/:id (edit, hide/unhide).
import { CreateBooksBodySchema, RecordIdSchema, UpdateBookSchema } from '@librarie/shared';
import { Hono } from 'hono';
import { createAirtable } from '../airtable/client';
import type { AppEnv } from '../env';
import { parseOrThrow } from '../lib/validate';
import { requireAdmin, requireAuth } from '../middleware/auth';
import { jsonLimit } from '../middleware/body-limit';
import { createBooks, updateBook } from '../services/books';

export const bookRoutes = new Hono<AppEnv>()
  .use(requireAuth, requireAdmin)
  .post('/', jsonLimit, async (c) => {
    const body = parseOrThrow(CreateBooksBodySchema, await c.req.json().catch(() => null));
    const deps = { api: createAirtable(c.env), kv: c.env.KV };
    return c.json({ results: await createBooks(deps, body.books, c.get('user').name) });
  })
  .patch('/:id', jsonLimit, async (c) => {
    const id = parseOrThrow(RecordIdSchema, c.req.param('id'));
    const input = parseOrThrow(UpdateBookSchema, await c.req.json().catch(() => null));
    const deps = { api: createAirtable(c.env), kv: c.env.KV };
    return c.json({ book: await updateBook(deps, id, input) });
  });
