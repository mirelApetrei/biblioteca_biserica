// Who may log in: the Users table in Airtable, cached in KV, plus the ADMIN_EMAIL secret.
import type { Role, SessionUser } from '@librarie/shared';
import { type AirtableApi, type AirtableRecord, createAirtable } from '../airtable/client';
import { TABLES, USER } from '../airtable/tables';
import type { Env } from '../env';
import { putWithRetry } from '../lib/kv-put';

const KEY = 'users:v1';

/** Role names as they appear in Airtable. Anything else gives no access. */
const ROLE_BY_LABEL: Record<string, Role> = {
  Admin: 'admin',
  Bibliotecar: 'staff',
  'Doar citire': 'viewer',
};

const text = (v: unknown) => (typeof v === 'string' ? v.trim() : '');

/** Airtable record -> user, or null when it is inactive or incomplete. */
export function recordToUser(record: AirtableRecord): SessionUser | null {
  const email = text(record.fields[USER.email]).toLowerCase();
  const role = ROLE_BY_LABEL[text(record.fields[USER.role])];
  if (!email || !role || record.fields[USER.active] !== true) return null;
  return { email, role, name: text(record.fields[USER.name]) || email };
}

/** Re-reads the Users table (1 Airtable call). Keeps the old list if Airtable fails. */
export async function refreshUsers(kv: KVNamespace, api: AirtableApi): Promise<SessionUser[]> {
  const users = (await api.list(TABLES.users)).map(recordToUser).filter((u) => u !== null);
  await putWithRetry(kv, KEY, JSON.stringify(users));
  return users;
}

/** First use: on failure pause 5 minutes, so login attempts cannot burn the Airtable budget. */
async function firstLoad(kv: KVNamespace, api: AirtableApi): Promise<SessionUser[]> {
  try {
    return await refreshUsers(kv, api);
  } catch (error) {
    await putWithRetry(kv, KEY, '[]', { expirationTtl: 300 });
    throw error;
  }
}

/** Everyone on the list (as last read from Airtable). */
export const listUsers = async (kv: KVNamespace): Promise<SessionUser[]> =>
  (await kv.get<SessionUser[]>(KEY, 'json')) ?? [];

/** Finds an allowed user. ADMIN_EMAIL always works, so a bad table cannot lock the admin out. */
export async function findUser(
  env: Env,
  email: string,
  api: () => AirtableApi = () => createAirtable(env),
): Promise<SessionUser | null> {
  const cached = await env.KV.get<SessionUser[]>(KEY, 'json');
  const isOwner = email === env.ADMIN_EMAIL?.trim().toLowerCase();
  if (isOwner) {
    const name = cached?.find((u) => u.email === email)?.name ?? 'Administrator';
    return { email, name, role: 'admin' };
  }
  const users = cached ?? (await firstLoad(env.KV, api()));
  return users.find((u) => u.email === email) ?? null;
}
