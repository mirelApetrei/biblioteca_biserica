// The admin's list of librarians who may add books: GET /adders, POST /adders.
import { SetAddersSchema } from '@librarie/shared';
import { Hono } from 'hono';
import type { AppEnv } from '../env';
import { parseOrThrow } from '../lib/validate';
import { requireAdmin, requireAuth } from '../middleware/auth';
import { jsonLimit } from '../middleware/body-limit';
import { listAdders, setAdders } from '../services/adders';

export const adderRoutes = new Hono<AppEnv>()
  .use(requireAuth, requireAdmin)
  .get('/', async (c) => c.json({ adders: await listAdders(c.env.KV) }))
  .post('/', jsonLimit, async (c) => {
    const { emails, until } = parseOrThrow(SetAddersSchema, await c.req.json().catch(() => null));
    return c.json({ adders: await setAdders(c.env.KV, emails, until) });
  });
