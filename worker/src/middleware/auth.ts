// Authentication guards: valid Bearer token required, then role checks for some routes.
import { canAdd, canManage, canSell } from '@librarie/shared';
import { createMiddleware } from 'hono/factory';
import type { AppEnv } from '../env';
import { AppError } from '../lib/errors';
import { verifySession } from '../lib/session';
import { addUntilOf } from '../services/adders';
import { findUser } from '../services/users';

/** Requires a valid token of someone who is still on the list; stores the user on the context. */
export const requireAuth = createMiddleware<AppEnv>(async (c, next) => {
  const header = c.req.header('Authorization') ?? '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  const email = token ? await verifySession(token, c.env.JWT_SECRET) : null;
  const user = email ? await findUser(c.env, email) : null;
  if (!user) throw new AppError(401, 'unauthorized');
  const addUntil = user.role === 'staff' ? await addUntilOf(c.env.KV, user.email) : null;
  c.set('user', { ...user, addUntil });
  await next();
});

/** Requires the admin role (use after requireAuth). */
export const requireAdmin = createMiddleware<AppEnv>(async (c, next) => {
  if (!canManage(c.get('user').role)) throw new AppError(403, 'admin_only');
  await next();
});

/** Requires a role that may record sales (use after requireAuth). */
export const requireSeller = createMiddleware<AppEnv>(async (c, next) => {
  if (!canSell(c.get('user').role)) throw new AppError(403, 'read_only');
  await next();
});

/** Requires permission to add books and copies at this moment (use after requireAuth). */
export const requireAdder = createMiddleware<AppEnv>(async (c, next) => {
  if (!canAdd(c.get('user'))) throw new AppError(403, 'add_closed');
  await next();
});
