// Authentication guards: valid Bearer token required; admin role for some routes.
import { createMiddleware } from 'hono/factory';
import type { AppEnv } from '../env';
import { AppError } from '../lib/errors';
import { verifySession } from '../lib/session';

/** Requires a valid session token and stores the user on the context. */
export const requireAuth = createMiddleware<AppEnv>(async (c, next) => {
  const header = c.req.header('Authorization') ?? '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  const user = token ? await verifySession(token, c.env.JWT_SECRET) : null;
  if (!user) throw new AppError(401, 'unauthorized');
  c.set('user', user);
  await next();
});

/** Requires the admin role (use after requireAuth). */
export const requireAdmin = createMiddleware<AppEnv>(async (c, next) => {
  if (c.get('user').role !== 'admin') throw new AppError(403, 'admin_only');
  await next();
});
