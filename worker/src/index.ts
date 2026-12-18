// Worker entry point: builds the Hono app, mounts the routes, the write queue and the cron jobs.
import { Hono } from 'hono';
import { createAirtable } from './airtable/client';
import type { AppEnv, Env } from './env';
import { corsHeaders, rejectUnknownOrigin } from './middleware/cors';
import { handleError } from './middleware/errors';
import { adderRoutes } from './routes/adders';
import { adminRoutes } from './routes/admin';
import { authRoutes } from './routes/auth';
import { bookRoutes } from './routes/books';
import { catalogRoutes } from './routes/catalog';
import { healthRoutes } from './routes/health';
import { imageServeRoutes, imageUploadRoutes } from './routes/images';
import { isbnRoutes } from './routes/isbn';
import { movementRoutes } from './routes/movements';
import { publicRoutes } from './routes/public';
import { saleRoutes } from './routes/sales';
import { usageRoutes } from './routes/usage';
import { LoginGate } from './services/login-gate';
import { sendDueReport } from './services/report';
import { sendSaleDigest } from './services/sale-digest';
import { refreshSnapshot } from './services/snapshot';
import { refreshUsers } from './services/users';
import { makeWriteQueue, runJob, sendToQueue, skipsQueue } from './services/write-queue';

export { LoginGate };

/** The HTTP app (exported separately so tests can call `app.request`). */
export const app = new Hono<AppEnv>()
  .onError(handleError)
  .use('*', rejectUnknownOrigin, corsHeaders)
  .route('/health', healthRoutes)
  .route('/auth', authRoutes)
  .route('/catalog', catalogRoutes)
  .route('/public', publicRoutes)
  .route('/books', bookRoutes)
  .route('/movements', movementRoutes)
  .route('/sales', saleRoutes)
  .route('/images', imageUploadRoutes)
  .route('/img', imageServeRoutes)
  .route('/isbn', isbnRoutes)
  .route('/usage', usageRoutes)
  .route('/admin', adminRoutes)
  .route('/adders', adderRoutes);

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

/** Morning cron (06:00 and 07:00 UTC): the email about sales waiting for confirmation. */
async function runMorning(env: Env): Promise<void> {
  const deps = { api: createAirtable(env), kv: env.KV };
  await sendSaleDigest(deps, env).catch((error: unknown) => console.error('Digest failed', error));
}

export const DAILY_CRON = '0 3 * * *';

export const WriteQueue = makeWriteQueue({
  fetch: app.fetch,
  jobs: { daily: runDaily, morning: runMorning },
});

export default {
  fetch(request: Request, env: Env, ctx: ExecutionContext) {
    if (skipsQueue(request)) return app.fetch(request, env, ctx);
    const response = sendToQueue(env, request);
    ctx.waitUntil(response.catch(() => {}));
    return response;
  },
  scheduled(event: ScheduledController, env: Env, ctx: ExecutionContext) {
    ctx.waitUntil(runJob(env, event.cron === DAILY_CRON ? 'daily' : 'morning'));
  },
} satisfies ExportedHandler<Env>;
