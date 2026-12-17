// Which librarians may add books right now. The admin opens it per person, until a given moment.
import type { Adder } from '@librarie/shared';
import { putWithRetry } from '../lib/kv-put';
import { addNotice } from './notices';
import { listUsers } from './users';

const KEY = 'adders:v1';

/** Email -> until when (ISO time). Nobody is on the list by default. */
type Grants = Record<string, string>;

const load = async (kv: KVNamespace) => (await kv.get<Grants>(KEY, 'json')) ?? {};

export async function addUntilOf(kv: KVNamespace, email: string): Promise<string | null> {
  return (await load(kv))[email] ?? null;
}

/** All librarians, with their permission. */
export async function listAdders(kv: KVNamespace): Promise<Adder[]> {
  const grants = await load(kv);
  return (await listUsers(kv))
    .filter((u) => u.role === 'staff')
    .map(({ email, name }) => ({ email, name, addUntil: grants[email] ?? null }));
}

/** Opens (until a moment) or closes (null) adding books for these librarians. */
export async function setAdders(
  kv: KVNamespace,
  emails: string[],
  until: string | null,
  now = Date.now(),
): Promise<Adder[]> {
  const grants = await load(kv);
  const isOpen = (email: string) => Date.parse(grants[email] ?? '') > now;
  const staff = new Set((await listAdders(kv)).map((a) => a.email));
  const chosen = emails.filter((email) => staff.has(email));
  const informed = until ? chosen.filter((email) => !isOpen(email)) : [];
  for (const email of chosen) {
    if (until) grants[email] = until;
    else delete grants[email];
  }
  const current = Object.fromEntries(Object.entries(grants).filter(([email]) => isOpen(email)));
  await putWithRetry(kv, KEY, JSON.stringify(current));
  for (const email of informed) {
    await addNotice(kv, email, 'Ai primit voie să adaugi cărți în bibliotecă.', now);
  }
  return listAdders(kv);
}
