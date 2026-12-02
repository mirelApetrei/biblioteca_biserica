// GET /catalog?v=<version>: the cached snapshot, or notModified when the app is current.
import type { CatalogResponse } from '@librarie/shared';
import { Hono } from 'hono';
import { createAirtable } from '../airtable/client';
import type { AppEnv } from '../env';
import { requireAuth } from '../middleware/auth';
import { loadSnapshot } from '../services/snapshot';

export const catalogRoutes = new Hono<AppEnv>().use(requireAuth).get('/', async (c) => {
  const snapshot = await loadSnapshot({ api: createAirtable(c.env), kv: c.env.KV });
  const body: CatalogResponse =
    c.req.query('v') === snapshot.version
      ? { notModified: true }
      : { notModified: false, snapshot };
  return c.json(body);
});
