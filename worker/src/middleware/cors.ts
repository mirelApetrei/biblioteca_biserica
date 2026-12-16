// CORS allow-list: only origins listed in ALLOWED_ORIGINS may call the API.
import { cors } from 'hono/cors';
import { createMiddleware } from 'hono/factory';
import type { AppEnv } from '../env';

function allowedOrigins(raw: string): string[] {
  return raw
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);
}

/** Rejects browser requests from unknown origins with 403. */
export const rejectUnknownOrigin = createMiddleware<AppEnv>(async (c, next) => {
  const origin = c.req.header('Origin');
  if (origin && !allowedOrigins(c.env.ALLOWED_ORIGINS).includes(origin)) {
    return c.json({ error: 'origin_not_allowed' }, 403);
  }
  await next();
});

/** Adds the CORS response headers for allowed origins. */
export const corsHeaders = createMiddleware<AppEnv>((c, next) =>
  cors({
    origin: (origin) => (allowedOrigins(c.env.ALLOWED_ORIGINS).includes(origin) ? origin : null),
    allowHeaders: ['Authorization', 'Content-Type'],
    allowMethods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    maxAge: 86400,
  })(c, next),
);
