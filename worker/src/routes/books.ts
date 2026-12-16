// POST /books (batch create), PATCH /books/:id (edit, hide/unhide) and DELETE /books/:id.
import { CreateBooksBodySchema, RecordIdSchema, UpdateBookSchema } from '@librarie/shared';
import { Hono } from 'hono';
import { createAirtable } from '../airtable/client';
import type { AppEnv } from '../env';
import { parseOrThrow } from '../lib/validate';
import { requireAdder, requireAdmin, requireAuth } from '../middleware/auth';
import { jsonLimit } from '../middleware/body-limit';
import { createBooks, updateBook } from '../services/books';
import { deleteBook } from '../services/delete-book';
import { createImageStore } from '../services/image-store';

export const bookRoutes = new Hono<AppEnv>()
  .use(requireAuth)
  .post('/', requireAdder, jsonLimit, async (c) => {
    const body = parseOrThrow(CreateBooksBodySchema, await c.req.json().catch(() => null));
    const deps = { api: createAirtable(c.env), kv: c.env.KV };
    return c.json({ results: await createBooks(deps, body.books, c.get('user').name) });
  })
  .patch('/:id', requireAdmin, jsonLimit, async (c) => {
    const id = parseOrThrow(RecordIdSchema, c.req.param('id'));
    const input = parseOrThrow(UpdateBookSchema, await c.req.json().catch(() => null));
    const deps = { api: createAirtable(c.env), kv: c.env.KV };
    return c.json({ book: await updateBook(deps, id, input) });
  })
  .delete('/:id', requireAdmin, async (c) => {
    const id = parseOrThrow(RecordIdSchema, c.req.param('id'));
    const deps = { api: createAirtable(c.env), kv: c.env.KV };
    await deleteBook(deps, createImageStore(c.env), id);
    return c.json({ ok: true });
  });
