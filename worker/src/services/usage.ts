// Counts Airtable API calls per month in KV so we never exceed the limit of the Airtable plan.
import type { UsageInfo } from '@librarie/shared';
import type { Env } from '../env';
import { AppError } from '../lib/errors';
import { putWithRetry } from '../lib/kv-put';

const monthOf = (d: Date) => d.toISOString().slice(0, 7);

/** Current month's usage versus the configured limit. */
export async function getUsage(env: Pick<Env, 'KV' | 'MONTHLY_CALL_LIMIT'>, now = new Date()) {
  const month = monthOf(now);
  const used = Number(await env.KV.get(`usage:${month}`)) || 0;
  const limit = Number(env.MONTHLY_CALL_LIMIT) || 1000;
  const info: UsageInfo = { month, used, limit };
  return info;
}

/**
 * Records `calls` more calls in one KV write, or throws 429 if they would not all fit
 * in the budget (so a multi-call operation never stops half-way because of the budget).
 */
export async function countCall(
  env: Pick<Env, 'KV' | 'MONTHLY_CALL_LIMIT'>,
  calls = 1,
  now = new Date(),
) {
  const usage = await getUsage(env, now);
  if (usage.used + calls > usage.limit) throw new AppError(429, 'airtable_budget_exhausted');
  await putWithRetry(env.KV, `usage:${usage.month}`, String(usage.used + calls), {
    expirationTtl: 60 * 24 * 3600,
  });
}
