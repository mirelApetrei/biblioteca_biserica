// Minimal Airtable REST client. Every HTTP call is counted against the monthly budget.
import type { Env } from '../env';
import { AppError } from '../lib/errors';
import { countCall } from '../services/usage';
import { chunk } from './batch';

export interface AirtableRecord {
  id: string;
  createdTime: string;
  fields: Record<string, unknown>;
}

/** The operations the rest of the Worker needs (easy to fake in tests). */
export interface AirtableApi {
  /** Pre-pays `calls` calls in one budget check, so a multi-call write cannot stop half-way. */
  reserve(calls: number): Promise<void>;
  /** All records, or only those matching an Airtable formula. */
  list(table: string, formula?: string): Promise<AirtableRecord[]>;
  create(table: string, records: Record<string, unknown>[]): Promise<AirtableRecord[]>;
  update(
    table: string,
    records: { id: string; fields: Record<string, unknown> }[],
  ): Promise<AirtableRecord[]>;
  remove(table: string, ids: string[]): Promise<void>;
}

type Sleep = (ms: number) => Promise<void>;
const defaultSleep: Sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Creates the client. `fetchImpl` and `sleep` are injectable for tests. */
export function createAirtable(
  env: Env,
  fetchImpl: typeof fetch = fetch,
  sleep: Sleep = defaultSleep,
): AirtableApi {
  const root = `https://api.airtable.com/v0/${env.AIRTABLE_BASE_ID}`;
  let reserved = 0;

  async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
    for (let attempt = 0; attempt < 2; attempt++) {
      if (reserved > 0) reserved--;
      else await countCall(env);
      const res = await fetchImpl(`${root}/${path}`, {
        method,
        headers: {
          Authorization: `Bearer ${env.AIRTABLE_PAT}`,
          'Content-Type': 'application/json',
        },
        body: body === undefined ? undefined : JSON.stringify(body),
      });
      if (res.status === 429 && attempt === 0) {
        await sleep(30_000); // Airtable asks for a 30 second back-off
        continue;
      }
      if (!res.ok) throw new AppError(502, 'airtable_error', { status: res.status });
      return (await res.json()) as T;
    }
    throw new AppError(502, 'airtable_rate_limited');
  }

  return {
    async reserve(calls) {
      await countCall(env, calls);
      reserved += calls;
    },
    async list(table, formula) {
      const all: AirtableRecord[] = [];
      let offset = '';
      do {
        const query = new URLSearchParams({ pageSize: '100' });
        if (formula) query.set('filterByFormula', formula);
        if (offset) query.set('offset', offset);
        const page = await call<{ records: AirtableRecord[]; offset?: string }>(
          'GET',
          `${encodeURIComponent(table)}?${query}`,
        );
        all.push(...page.records);
        offset = page.offset ?? '';
      } while (offset);
      return all;
    },
    async create(table, records) {
      const out: AirtableRecord[] = [];
      for (const part of chunk(records, 10)) {
        const res = await call<{ records: AirtableRecord[] }>('POST', encodeURIComponent(table), {
          typecast: true,
          records: part.map((fields) => ({ fields })),
        });
        out.push(...res.records);
      }
      return out;
    },
    async update(table, records) {
      const out: AirtableRecord[] = [];
      for (const part of chunk(records, 10)) {
        const res = await call<{ records: AirtableRecord[] }>('PATCH', encodeURIComponent(table), {
          typecast: true,
          records: part,
        });
        out.push(...res.records);
      }
      return out;
    },
    async remove(table, ids) {
      for (const part of chunk(ids, 10)) {
        const query = new URLSearchParams(part.map((id) => ['records[]', id]));
        await call('DELETE', `${encodeURIComponent(table)}?${query}`);
      }
    },
  };
}
