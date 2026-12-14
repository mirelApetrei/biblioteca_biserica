// Tests for the two-week report: period maths, contents and the once-per-period email.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { bookRecord, createFakeAirtable } from '../../test/fake-airtable';
import { createFakeKv } from '../../test/fake-kv';
import type { Env } from '../env';
import { buildReport, lastBoundary, PERIOD_MS, sendDueReport } from './report';
import { reportHtml, reportText } from './report-mail';

const START = Date.parse('2026-12-14T02:00:00Z');
const env = {
  REPORT_START: '2026-12-14',
  ADMIN_EMAIL: 'admin@example.com',
  MAIL_URL: 'https://mail.example.com',
  MAIL_KEY: 'k',
} as Env;

const A = 'recAAAAAAAAAAAAAA';
const B = 'recBBBBBBBBBBBBBB';
const sale = (book: string, createdTime: string, quantity: number, type = 'Sale', more = {}) => ({
  id: `rec${createdTime}`,
  createdTime,
  fields: { Type: type, Book: [book], Quantity: quantity, UnitPrice: 20, ...more },
});

const makeDeps = () => ({
  kv: createFakeKv(),
  api: createFakeAirtable({
    Books: [bookRecord(A, 3, { Title: 'Ana & <Ion>' }), bookRecord(B, 0, { Title: 'Biblia' })],
    Categories: [],
    Movements: [
      sale(A, '2026-12-13T10:00:00.000Z', 9), // before the period
      sale(A, '2026-12-15T10:00:00.000Z', 2),
      sale(A, '2026-12-20T10:00:00.000Z', 1),
      sale(B, '2026-12-27T20:00:00.000Z', 1, 'Sale', { Currency: 'EUR' }),
      sale(B, '2026-12-16T10:00:00.000Z', 50, 'Restock'),
      sale(A, '2026-12-28T10:00:00.000Z', 7), // after the period
    ],
  }),
});

describe('report', () => {
  it('finds two-week boundaries', () => {
    expect(lastBoundary(env, START + 5)).toBe(START);
    expect(lastBoundary(env, START + PERIOD_MS - 1)).toBe(START);
    expect(lastBoundary(env, START + PERIOD_MS)).toBe(START + PERIOD_MS);
  });

  it('adds up sales in the period and splits the shelf into sold out and available', async () => {
    const report = await buildReport(makeDeps(), START, START + PERIOD_MS);
    expect(report.sold.map((l) => [l.title, l.quantity, l.revenue])).toEqual([
      ['Ana & <Ion>', 3, { RON: 60 }],
      ['Biblia', 1, { EUR: 20 }],
    ]);
    expect([report.soldCopies, report.revenue]).toEqual([4, { RON: 60, EUR: 20 }]);
    expect(report.outOfStock.map((b) => b.title)).toEqual(['Biblia']);
    expect(report.inStock.map((b) => b.stock)).toEqual([3]);
  });

  it('writes a readable email and escapes titles', async () => {
    const report = await buildReport(makeDeps(), START, START + PERIOD_MS);
    expect(reportText(report)).toContain('14 decembrie 2026 – 27 decembrie 2026');
    expect(reportText(report)).toContain('- Ana & <Ion>: 3 buc. · 60,00 lei');
    expect(reportHtml(report)).toContain('4 exemplare, 60,00 lei + 20,00 €');
    expect(reportHtml(report)).toContain('Ana &amp; &lt;Ion&gt;');
    expect(reportHtml(report)).not.toContain('<Ion>');
  });
});

describe('sendDueReport', () => {
  const sent: { subject: string }[] = [];
  let works = true;
  beforeEach(() => {
    sent.length = 0;
    works = true;
    vi.stubGlobal('fetch', async (_url: string, init: RequestInit) => {
      if (works) sent.push(JSON.parse(String(init.body)));
      return Response.json({ ok: works });
    });
  });
  afterEach(() => vi.unstubAllGlobals());

  it('sends nothing before the first period ends', async () => {
    expect(await sendDueReport(makeDeps(), env, START - 1)).toBe(false);
    expect(await sendDueReport(makeDeps(), env, START + PERIOD_MS - 1)).toBe(false);
    expect(sent).toHaveLength(0);
  });

  it('sends once per period', async () => {
    const deps = makeDeps();
    expect(await sendDueReport(deps, env, START + PERIOD_MS + 1)).toBe(true);
    expect(await sendDueReport(deps, env, START + PERIOD_MS + 86_400_000)).toBe(false);
    expect(await sendDueReport(deps, env, START + 2 * PERIOD_MS)).toBe(true);
    expect(sent).toHaveLength(2);
  });

  it('tries again the next day when the email fails', async () => {
    const deps = makeDeps();
    works = false;
    await expect(sendDueReport(deps, env, START + PERIOD_MS)).rejects.toThrow('email_failed');
    works = true;
    expect(await sendDueReport(deps, env, START + PERIOD_MS + 86_400_000)).toBe(true);
  });
});
