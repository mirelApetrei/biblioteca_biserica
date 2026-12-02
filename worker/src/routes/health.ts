// Public health check used by the app (M0) and uptime monitors.
import { Hono } from 'hono';
import type { AppEnv } from '../env';

export const healthRoutes = new Hono<AppEnv>().get('/', (c) =>
  c.json({ ok: true, time: new Date().toISOString() }),
);
