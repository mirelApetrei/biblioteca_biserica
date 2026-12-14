// POST /movements (sales, restocks, adjustments) and GET /movements (recent history).
import { canManage, MovementsBodySchema } from '@librarie/shared';
import { Hono } from 'hono';
import { createAirtable } from '../airtable/client';
import type { AppEnv } from '../env';
import { AppError } from '../lib/errors';
import { parseOrThrow } from '../lib/validate';
import { requireAuth, requireSeller } from '../middleware/auth';
import { jsonLimit } from '../middleware/body-limit';
import { listRecentMovements } from '../services/recent-movements';
import { applyMovements } from '../services/stock';

export const movementRoutes = new Hono<AppEnv>()
  .use(requireAuth)
  .post('/', requireSeller, jsonLimit, async (c) => {
    const body = parseOrThrow(MovementsBodySchema, await c.req.json().catch(() => null));
    const user = c.get('user');
    // Librarians may only sell; restocks and corrections are for the admin.
    if (!canManage(user.role) && body.movements.some((m) => m.type !== 'Sale')) {
      throw new AppError(403, 'admin_only');
    }
    const deps = { api: createAirtable(c.env), kv: c.env.KV };
    return c.json({ results: await applyMovements(deps, body.movements, user.name) });
  })
  .get('/', async (c) => {
    const bookId = c.req.query('bookId');
    const all = await listRecentMovements(c.env.KV);
    return c.json({ movements: bookId ? all.filter((m) => m.bookId === bookId) : all });
  });
