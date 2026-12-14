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
import { LoginGate } from './services/login-gate';
import { sendDueReport } from './services/report';
import { refreshSnapshot } from './services/snapshot';
import { refreshUsers } from './services/users';

export { LoginGate };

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

/** Daily cron: refresh catalog and users, then email the report if a period has ended. */
async function runDaily(env: Env): Promise<void> {
  const deps = { api: createAirtable(env), kv: env.KV };
  const steps = [
    () => refreshSnapshot(deps),
    () => refreshUsers(env.KV, deps.api),
    () => sendDueReport(deps, env),
  ];
  // Sequential (they share the call counter), and one failure must not stop the others.
  for (const step of steps) {
    await step().catch((error: unknown) => console.error('Daily job failed', error));
  }
}

export default {
  fetch: app.fetch,
  scheduled(_event: ScheduledController, env: Env, ctx: ExecutionContext) {
    ctx.waitUntil(runDaily(env));
  },
} satisfies ExportedHandler<Env>;
