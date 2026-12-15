// Short messages for one user ("your sales were confirmed"), shown the next time they open the app.
import type { Notice } from '@librarie/shared';
import { putWithRetry } from '../lib/kv-put';

const key = (email: string) => `notices:${email.toLowerCase()}`;
const MAX = 50;

export async function addNotice(kv: KVNamespace, email: string, text: string, now = Date.now()) {
  const list = (await kv.get<Notice[]>(key(email), 'json')) ?? [];
  const notice: Notice = { id: crypto.randomUUID(), text, at: new Date(now).toISOString() };
  await putWithRetry(kv, key(email), JSON.stringify([...list, notice].slice(-MAX)));
}

/** Returns the user's notices and clears them. */
export async function takeNotices(kv: KVNamespace, email: string): Promise<Notice[]> {
  const list = (await kv.get<Notice[]>(key(email), 'json')) ?? [];
  if (list.length > 0) await kv.delete(key(email));
  return list;
}
