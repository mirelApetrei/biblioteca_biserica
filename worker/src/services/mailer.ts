// Sends email through the Apps Script web app in mailer/Code.gs (free, no domain needed).
import type { Env } from '../env';
import { AppError } from '../lib/errors';

export interface Mail {
  to: string;
  subject: string;
  text: string;
  html?: string;
}

/** Sends one email or throws AppError(502, "email_failed"). */
export async function sendMail(
  env: Pick<Env, 'MAIL_URL' | 'MAIL_KEY'>,
  mail: Mail,
  fetchImpl: typeof fetch = fetch,
): Promise<void> {
  if (!env.MAIL_URL || !env.MAIL_KEY) throw new AppError(502, 'email_failed', 'not_configured');
  // Apps Script always answers 200; the JSON body says whether the email really left.
  const reply = await fetchImpl(env.MAIL_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ key: env.MAIL_KEY, ...mail }),
  })
    .then((res) => res.json() as Promise<{ ok?: boolean; error?: string }>)
    .catch(() => ({ ok: false, error: 'unreachable' }));
  if (reply.ok !== true) {
    console.error('Email failed', reply.error);
    throw new AppError(502, 'email_failed');
  }
}
