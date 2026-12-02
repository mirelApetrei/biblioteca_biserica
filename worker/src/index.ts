// Worker entry point: builds the Hono app, mounts the routes and the daily cron.
import { Hono } from 'hono';
import { createAirtable } from './airtable/client';
import type { AppEnv, Env } from './env';
import { corsHeaders, rejectUnknownOrigin } from './middleware/cors';
import { handleError } from './middleware/errors';
import { adminRoutes } from './routes/admin';
import { authRoutes } from './routes/auth';
import { bookRoutes } from './routes/books';
import { catalogRoutes } from './routes/catalog';
import { healthRoutes } from './routes/health';
import { imageServeRoutes, imageUploadRoutes } from './routes/images';
import { isbnRoutes } from './routes/isbn';
import { movementRoutes } from './routes/movements';
import { usageRoutes } from './routes/usage';
import { refreshSnapshot } from './services/snapshot';

/** The HTTP app (exported separately so tests can call `app.request`). */
export const app = new Hono<AppEnv>()
  .onError(handleError)
  .use('*', rejectUnknownOrigin, corsHeaders)
  .route('/health', healthRoutes)
  .route('/auth', authRoutes)
  .route('/catalog', catalogRoutes)
  .route('/books', bookRoutes)
  .route('/movements', movementRoutes)
  .route('/images', imageUploadRoutes)
  .route('/img', imageServeRoutes)
  .route('/isbn', isbnRoutes)
  .route('/usage', usageRoutes)
  .route('/admin', adminRoutes);

export default {
  fetch: app.fetch,
  /** Daily cron: refresh the snapshot from Airtable. */
  scheduled(_event: ScheduledController, env: Env, ctx: ExecutionContext) {
    ctx.waitUntil(refreshSnapshot({ api: createAirtable(env), kv: env.KV }));
  },
} satisfies ExportedHandler<Env>;
