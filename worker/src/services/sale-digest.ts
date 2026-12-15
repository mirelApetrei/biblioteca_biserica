// Morning email to the admin: yesterday's (and older) librarians' sales that still wait for confirmation.
import {
  formatMoney,
  formatTotal,
  groupSales,
  type SaleGroup,
  shopDay,
  shopHour,
} from '@librarie/shared';
import type { Env } from '../env';
import { sendMail } from './mailer';
import { listPendingSales } from './pending-sales';
import { type Deps, loadSnapshot } from './snapshot';

/** Local hour at which the email leaves (the cron runs at 06:00 and 07:00 UTC, one of them is 08:00). */
export const DIGEST_HOUR = 8;

const ESCAPES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
const escapeHtml = (s: string) => s.replace(/[&<>"]/g, (c) => ESCAPES[c] as string);

const dayLabel = (day: string) =>
  new Date(`${day}T12:00:00Z`).toLocaleDateString('ro-RO', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });
const copies = (n: number) => (n === 1 ? '1 carte' : `${n} cărți`);

/** "Ana a vândut 3 cărți duminică, 14 decembrie: 45,00 €" */
export const groupHeading = (g: SaleGroup) =>
  `${g.staffName} a vândut ${copies(g.copies)} ${dayLabel(g.day)}: ${formatTotal(g.total)}`;

export function digestText(groups: SaleGroup[], appUrl: string): string {
  const parts = groups.map((g) =>
    [
      groupHeading(g),
      ...g.lines.map((l) => `  - ${l.title} × ${l.quantity}: ${formatMoney(l.amount, l.currency)}`),
    ].join('\n'),
  );
  return [
    'Vânzări care așteaptă confirmarea ta:',
    ...parts,
    `Confirmă în aplicație: ${appUrl}#/confirm`,
  ].join('\n\n');
}

export function digestHtml(groups: SaleGroup[], appUrl: string): string {
  const parts = groups.map((g) => {
    const rows = g.lines
      .map(
        (l) =>
          `<tr><td>${escapeHtml(l.title)}</td><td align="right">× ${l.quantity}</td><td align="right">${formatMoney(l.amount, l.currency)}</td></tr>`,
      )
      .join('');
    return `<h3>${escapeHtml(groupHeading(g))}</h3><table cellpadding="4" style="border-collapse:collapse">${rows}</table>`;
  });
  return `<div style="font-family:sans-serif;max-width:600px"><h2>Vânzări de confirmat</h2>${parts.join('')}<p><a href="${escapeHtml(appUrl)}#/confirm">Deschide PhilaBooks și confirmă</a></p></div>`;
}

/** Sends the email once a day at 08:00 shop time, only if something from earlier days waits. */
export async function sendSaleDigest(deps: Deps, env: Env, now = Date.now()): Promise<boolean> {
  if (shopHour(now) !== DIGEST_HOUR) return false;
  const today = shopDay(now);
  const sentKey = `sales:digest:${today}`;
  if (await deps.kv.get(sentKey)) return false;
  const waiting = (await listPendingSales(deps.kv)).filter((m) => shopDay(m.occurredAt) < today);
  if (waiting.length === 0) return false;
  const snapshot = await loadSnapshot(deps);
  const titles = new Map(snapshot.books.map((b) => [b.id, b.title]));
  const groups = groupSales(waiting, (id) => titles.get(id) ?? 'Carte ștearsă');
  const appUrl = env.APP_URL ?? '';
  const total = waiting.reduce((sum, m) => sum + m.quantity, 0);
  await sendMail(env, {
    to: env.ADMIN_EMAIL,
    subject: `PhilaBooks: ${copies(total)} vândute așteaptă confirmarea`,
    text: digestText(groups, appUrl),
    html: digestHtml(groups, appUrl),
  });
  await deps.kv.put(sentKey, '1', { expirationTtl: 3 * 24 * 60 * 60 });
  return true;
}
