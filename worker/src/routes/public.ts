// GET /public/catalog: read only, no login. Opened by church members with the QR code.
import { Hono } from 'hono';
import type { AppEnv } from '../env';
import { AppError } from '../lib/errors';
import { toPublicCatalog } from '../services/public-catalog';
import { readSnapshot } from '../services/snapshot';

export const publicRoutes = new Hono<AppEnv>().get('/catalog', async (c) => {
  // Only the stored copy: a visitor must never be able to cause Airtable calls.
  const snapshot = await readSnapshot(c.env.KV);
  if (!snapshot) throw new AppError(503, 'not_ready');
  c.header('Cache-Control', 'public, max-age=30');
  return c.json(toPublicCatalog(snapshot));
});
