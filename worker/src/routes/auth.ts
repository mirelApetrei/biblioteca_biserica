// POST /auth/login (name + PIN -> token) and GET /auth/staff (names for the login picker).
import { type LoginResponse, LoginSchema } from '@librarie/shared';
import { Hono } from 'hono';
import type { AppEnv } from '../env';
import { AppError } from '../lib/errors';
import { signSession } from '../lib/session';
import { parseOrThrow } from '../lib/validate';
import { jsonLimit } from '../middleware/body-limit';
import { assertNotLocked, clearFailures, recordFailure } from '../services/login-throttle';
import { authenticate, parseStaff } from '../services/staff';

export const authRoutes = new Hono<AppEnv>()
  .get('/staff', (c) => c.json({ names: parseStaff(c.env.STAFF).map((s) => s.name) }))
  .post('/login', jsonLimit, async (c) => {
    const body = parseOrThrow(LoginSchema, await c.req.json().catch(() => null));
    const ip = c.req.header('CF-Connecting-IP') ?? 'unknown';
    const id = `${body.name.toLowerCase()}|${ip}`;
    await assertNotLocked(c.env.KV, id);
    const staff = await authenticate(c.env.STAFF, body.name, body.pin);
    if (!staff) {
      await recordFailure(c.env.KV, id);
      throw new AppError(401, 'bad_credentials');
    }
    await clearFailures(c.env.KV, id);
    const user = { name: staff.name, role: staff.role };
    const response: LoginResponse = { ...user, token: await signSession(user, c.env.JWT_SECRET) };
    return c.json(response);
  });
