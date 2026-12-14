// Admin-only actions: re-read Airtable (about 5 calls), view the sales report, email it.
import { ReportPeriodSchema } from '@librarie/shared';
import { Hono } from 'hono';
import { createAirtable } from '../airtable/client';
import type { AppEnv } from '../env';
import { parseOrThrow } from '../lib/validate';
import { requireAdmin, requireAuth } from '../middleware/auth';
import { jsonLimit } from '../middleware/body-limit';
import { mailReport, reportFor } from '../services/report';
import { refreshSnapshot } from '../services/snapshot';
import { refreshUsers } from '../services/users';

export const adminRoutes = new Hono<AppEnv>()
  .use(requireAuth, requireAdmin)
  .post('/refresh', async (c) => {
    const api = createAirtable(c.env);
    const snapshot = await refreshSnapshot({ api, kv: c.env.KV });
    const users = await refreshUsers(c.env.KV, api);
    return c.json({
      version: snapshot.version,
      books: snapshot.books.length,
      users: users.length,
    });
  })
  .get('/report', async (c) => {
    const { period } = parseOrThrow(ReportPeriodSchema, { period: c.req.query('period') });
    return c.json(await reportFor({ api: createAirtable(c.env), kv: c.env.KV }, c.env, period));
  })
  .post('/report/send', jsonLimit, async (c) => {
    const { period } = parseOrThrow(ReportPeriodSchema, await c.req.json().catch(() => null));
    const deps = { api: createAirtable(c.env), kv: c.env.KV };
    await mailReport(c.env, await reportFor(deps, c.env, period));
    return c.json({ ok: true });
  });
