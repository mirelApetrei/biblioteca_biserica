// GET /usage - Airtable calls used this month (shown as a gauge in Settings).
import { Hono } from 'hono';
import type { AppEnv } from '../env';
import { requireAuth } from '../middleware/auth';
import { getUsage } from '../services/usage';

export const usageRoutes = new Hono<AppEnv>()
  .use(requireAuth)
  .get('/', async (c) => c.json(await getUsage(c.env)));
