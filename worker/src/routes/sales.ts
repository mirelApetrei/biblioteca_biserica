// Librarians' sales waiting for the admin, the admin's decision, and per-user notices.
import { canManage, SaleDecisionSchema } from '@librarie/shared';
import { Hono } from 'hono';
import { createAirtable } from '../airtable/client';
import type { AppEnv } from '../env';
import { parseOrThrow } from '../lib/validate';
import { requireAdmin, requireAuth, requireSeller } from '../middleware/auth';
import { jsonLimit } from '../middleware/body-limit';
import { takeNotices } from '../services/notices';
import { listPendingSales } from '../services/pending-sales';
import { decideSales } from '../services/sale-review';

export const saleRoutes = new Hono<AppEnv>()
  .use(requireAuth)
  /** The admin sees everyone's waiting sales; a librarian only their own. */
  .get('/pending', requireSeller, async (c) => {
    const user = c.get('user');
    const all = await listPendingSales(c.env.KV);
    const sales = canManage(user.role) ? all : all.filter((m) => m.staffEmail === user.email);
    return c.json({ sales });
  })
  .post('/confirm', requireAdmin, jsonLimit, async (c) => {
    const { ids } = parseOrThrow(SaleDecisionSchema, await c.req.json().catch(() => null));
    const deps = { api: createAirtable(c.env), kv: c.env.KV };
    return c.json({ changed: await decideSales(deps, ids, 'Confirmed', c.get('user').name) });
  })
  .post('/cancel', requireAdmin, jsonLimit, async (c) => {
    const { ids } = parseOrThrow(SaleDecisionSchema, await c.req.json().catch(() => null));
    const deps = { api: createAirtable(c.env), kv: c.env.KV };
    return c.json({ changed: await decideSales(deps, ids, 'Cancelled', c.get('user').name) });
  })
  /** Messages for the signed-in user; they are shown once. */
  .post('/notices', async (c) =>
    c.json({ notices: await takeNotices(c.env.KV, c.get('user').email) }),
  );
