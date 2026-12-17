// POST /movements (sales, restocks, adjustments) and GET /movements (recent history).
import { canAdd, canManage, type MovementResult, MovementsBodySchema } from '@librarie/shared';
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
    // Corrections are for the admin.
    if (!canManage(user.role) && body.movements.some((m) => m.type === 'Adjustment')) {
      throw new AppError(403, 'admin_only');
    }
    const deps = { api: createAirtable(c.env), kv: c.env.KV };
    // Copies need permission too. Refused one by one, so the sales next to them still count.
    const isClosed = (type: string) => type === 'Restock' && !canAdd(user);
    const allowed = body.movements.filter((m) => !isClosed(m.type));
    const applied = allowed.length > 0 ? await applyMovements(deps, allowed, user) : [];
    const results = body.movements.map(
      (m): MovementResult =>
        isClosed(m.type)
          ? {
              clientRequestId: m.clientRequestId,
              status: 'rejected',
              stock: null,
              reason: 'add_closed',
            }
          : (applied[allowed.indexOf(m)] as MovementResult),
    );
    return c.json({ results });
  })
  .get('/', async (c) => {
    const bookId = c.req.query('bookId');
    const all = await listRecentMovements(c.env.KV);
    return c.json({ movements: bookId ? all.filter((m) => m.bookId === bookId) : all });
  });
