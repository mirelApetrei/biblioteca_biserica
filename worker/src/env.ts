// Typed bindings, secrets and variables available to the Worker, plus the Hono app type.
import type { SessionUser } from '@librarie/shared';

export interface Env {
  KV: KVNamespace;
  /** R2 bucket for covers; optional when IMAGE_STORE = "kv". */
  IMAGES?: R2Bucket;
  // Secrets (wrangler secret put)
  AIRTABLE_PAT: string;
  AIRTABLE_BASE_ID: string;
  JWT_SECRET: string;
  GOOGLE_BOOKS_KEY?: string;
  /** JSON array of { name, role, salt, pinHash, iterations? }. */
  STAFF: string;
  // Variables (wrangler.toml [vars])
  ALLOWED_ORIGINS: string;
  PUBLIC_BASE_URL: string;
  CONTACT_EMAIL: string;
  MONTHLY_CALL_LIMIT: string;
  IMAGE_STORE: string;
}

export type AppEnv = { Bindings: Env; Variables: { user: SessionUser } };
