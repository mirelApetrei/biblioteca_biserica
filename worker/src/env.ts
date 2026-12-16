// Typed bindings, secrets and variables available to the Worker, plus the Hono app type.
import type { SessionUser } from '@librarie/shared';

export interface Env {
  KV: KVNamespace;
  /** One login gate per email (codes, attempts, resend limits). */
  LOGIN_GATE: DurableObjectNamespace;
  /** The single queue through which all changes pass (services/write-queue.ts). */
  WRITE_QUEUE: DurableObjectNamespace;
  /** R2 bucket for covers; optional when IMAGE_STORE = "kv". */
  IMAGES?: R2Bucket;
  // Secrets (wrangler secret put)
  AIRTABLE_PAT: string;
  AIRTABLE_BASE_ID: string;
  JWT_SECRET: string;
  GOOGLE_BOOKS_KEY?: string;
  /** Always allowed to log in as admin, even if the Users table is empty or broken. */
  ADMIN_EMAIL: string;
  /** Apps Script web app that sends our emails, and the key it expects (see mailer/Code.gs). */
  MAIL_URL: string;
  MAIL_KEY: string;
  // Variables (wrangler.toml [vars])
  ALLOWED_ORIGINS: string;
  PUBLIC_BASE_URL: string;
  CONTACT_EMAIL: string;
  MONTHLY_CALL_LIMIT: string;
  IMAGE_STORE: string;
  /** First day (a Monday, YYYY-MM-DD) of the first two-week report period. */
  REPORT_START: string;
  /** Address of the app, used in emails. */
  APP_URL?: string;
}

export type AppEnv = { Bindings: Env; Variables: { user: SessionUser } };
