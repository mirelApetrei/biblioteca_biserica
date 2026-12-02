// Admin-only actions. POST /admin/refresh re-reads Airtable into the snapshot (about 5 calls).
import { Hono } from 'hono';
import { createAirtable } from '../airtable/client';
import type { AppEnv } from '../env';
import { requireAdmin, requireAuth } from '../middleware/auth';
import { refreshSnapshot } from '../services/snapshot';

export const adminRoutes = new Hono<AppEnv>()
  .use(requireAuth, requireAdmin)
  .post('/refresh', async (c) => {
    const snapshot = await refreshSnapshot({ api: createAirtable(c.env), kv: c.env.KV });
    return c.json({ version: snapshot.version, books: snapshot.books.length });
  });
