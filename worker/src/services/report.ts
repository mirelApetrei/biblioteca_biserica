// The two-week report: what was sold, what ran out and what is still on the shelf.
import { type Currency, type ReportPeriod, type SalesReport, sumMoney } from '@librarie/shared';
import { MOVEMENT, TABLES } from '../airtable/tables';
import type { Env } from '../env';
import { putWithRetry } from '../lib/kv-put';
import { sendMail } from './mailer';
import { reportHtml, reportSubject, reportText } from './report-mail';
import { type Deps, loadSnapshot } from './snapshot';

const DAY_MS = 24 * 60 * 60 * 1000;
export const PERIOD_MS = 14 * DAY_MS;
const SENT_KEY = 'report:sent-until';

/** Start of the first period: 02:00 UTC, just before the daily cron. */
const startOf = (env: Pick<Env, 'REPORT_START'>) => Date.parse(`${env.REPORT_START}T02:00:00Z`);

/** The most recent period boundary at or before `now`. */
export function lastBoundary(env: Pick<Env, 'REPORT_START'>, now: number): number {
  const start = startOf(env);
  return start + Math.floor((now - start) / PERIOD_MS) * PERIOD_MS;
}

/** Sales are assigned by the time they reached the server, so late offline sales are not lost. */
export async function buildReport(deps: Deps, from: number, to: number): Promise<SalesReport> {
  const since = new Date(from - 1000).toISOString();
  const rows = await deps.api.list(
    TABLES.movements,
    `AND({${MOVEMENT.type}}='Sale',IS_AFTER(CREATED_TIME(),DATETIME_PARSE('${since}')))`,
  );
  const snapshot = await loadSnapshot(deps);
  const books = new Map(snapshot.books.map((b) => [b.id, b]));

  const amounts = new Map<string, { amount: number; currency: Currency }[]>();
  const sold = new Map<string, SalesReport['sold'][number]>();
  for (const { createdTime, fields } of rows) {
    const at = Date.parse(createdTime);
    if (fields[MOVEMENT.type] !== 'Sale' || at < from || at >= to) continue;
    // A cancelled sale never happened; pending ones are real sales still to be checked.
    if (fields[MOVEMENT.status] === 'Cancelled') continue;
    const deletedTitle = fields[MOVEMENT.deletedTitle] as string | undefined;
    const linked = (fields[MOVEMENT.book] as string[] | undefined)?.[0];
    const bookId = linked ?? `deleted:${deletedTitle ?? ''}`;
    const quantity = Number(fields[MOVEMENT.quantity]) || 0;
    const title = books.get(bookId)?.title ?? (deletedTitle || 'Carte ștearsă');
    const line = sold.get(bookId) ?? { bookId, title, quantity: 0, revenue: {} };
    line.quantity += quantity;
    const amount = quantity * (Number(fields[MOVEMENT.unitPrice]) || 0);
    const currency: Currency = fields[MOVEMENT.currency] === 'EUR' ? 'EUR' : 'RON';
    const list = [...(amounts.get(bookId) ?? []), { amount, currency }];
    amounts.set(bookId, list);
    line.revenue = sumMoney(list);
    sold.set(bookId, line);
  }

  const lines = [...sold.values()].sort((a, b) => b.quantity - a.quantity);
  const shelf = snapshot.books
    .filter((b) => b.active)
    .sort((a, b) => a.title.localeCompare(b.title, 'ro'))
    .map((b) => ({ bookId: b.id, title: b.title, code: b.code, stock: b.stock }));
  const inStock = shelf.filter((b) => b.stock > 0);
  return {
    from: new Date(from).toISOString(),
    to: new Date(to).toISOString(),
    sold: lines,
    soldCopies: lines.reduce((sum, l) => sum + l.quantity, 0),
    revenue: sumMoney([...amounts.values()].flat()),
    outOfStock: shelf.filter((b) => b.stock <= 0),
    inStock,
    inStockCopies: inStock.reduce((sum, b) => sum + b.stock, 0),
  };
}

/** Report for the running period (so far) or for the last complete one. */
export function reportFor(deps: Deps, env: Env, period: ReportPeriod, now = Date.now()) {
  const boundary = lastBoundary(env, now);
  return period === 'current'
    ? buildReport(deps, boundary, now)
    : buildReport(deps, boundary - PERIOD_MS, boundary);
}

export async function mailReport(env: Env, report: SalesReport): Promise<void> {
  await sendMail(env, {
    to: env.ADMIN_EMAIL,
    subject: reportSubject(report),
    text: reportText(report),
    html: reportHtml(report),
  });
}

/**
 * Called daily by the cron: emails the report once a period has ended. If sending failed,
 * the next day tries again; if whole periods were missed, the report covers them too.
 */
export async function sendDueReport(deps: Deps, env: Env, now = Date.now()): Promise<boolean> {
  const boundary = lastBoundary(env, now);
  if (!(boundary > startOf(env))) return false;
  const sentUntil = Number(await deps.kv.get(SENT_KEY)) || 0;
  if (sentUntil >= boundary) return false;
  const report = await buildReport(deps, sentUntil || boundary - PERIOD_MS, boundary);
  await mailReport(env, report);
  await putWithRetry(deps.kv, SENT_KEY, String(boundary));
  return true;
}
