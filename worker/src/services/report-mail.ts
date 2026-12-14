// Turns a report into the email the admin receives (plain text and simple HTML).
import type { SalesReport } from '@librarie/shared';

const ESCAPES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' };
const escapeHtml = (s: string) => s.replace(/[&<>"]/g, (c) => ESCAPES[c] as string);

const day = (ms: number) =>
  new Date(ms).toLocaleDateString('ro-RO', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Europe/Bucharest',
  });
const lei = (n: number) => `${n.toFixed(2).replace('.', ',')} lei`;

/** "14 decembrie 2026 – 27 decembrie 2026" (periods end early the next morning, hence the 6 hours). */
const range = (r: SalesReport) =>
  `${day(Date.parse(r.from))} – ${day(Date.parse(r.to) - 6 * 60 * 60 * 1000)}`;

export const reportSubject = (r: SalesReport) => `Raport Librăria: ${range(r)}`;

/** The three sections, shared by both formats. */
function sections(r: SalesReport): { title: string; empty: string; rows: [string, string][] }[] {
  return [
    {
      title: `S-au vândut: ${r.soldCopies} exemplare, ${lei(r.revenue)}`,
      empty: 'Nicio vânzare în această perioadă.',
      rows: r.sold.map((l) => [l.title, `${l.quantity} buc. · ${lei(l.revenue)}`]),
    },
    {
      title: `Nu mai sunt pe stoc: ${r.outOfStock.length} titluri`,
      empty: 'Toate cărțile sunt pe stoc.',
      rows: r.outOfStock.map((b) => [b.title, b.stock < 0 ? `${b.stock}, de verificat` : '0 buc.']),
    },
    {
      title: `Mai sunt pe stoc: ${r.inStock.length} titluri, ${r.inStockCopies} exemplare`,
      empty: 'Nicio carte pe stoc.',
      rows: r.inStock.map((b) => [b.title, `${b.stock} buc.`]),
    },
  ];
}

export function reportText(r: SalesReport): string {
  const parts = sections(r).map(({ title, empty, rows }) => {
    const lines = rows.map(([name, value]) => `- ${name}: ${value}`);
    return [title.toUpperCase(), ...(lines.length > 0 ? lines : [empty])].join('\n');
  });
  return [`Raport Librăria, ${range(r)}`, ...parts].join('\n\n');
}

export function reportHtml(r: SalesReport): string {
  const cell = 'padding:6px 8px;border-bottom:1px solid #ddd';
  const parts = sections(r).map(({ title, empty, rows }) => {
    const body = rows
      .map(
        ([name, value]) =>
          `<tr><td style="${cell}">${escapeHtml(name)}</td><td style="${cell};text-align:right;white-space:nowrap">${escapeHtml(value)}</td></tr>`,
      )
      .join('');
    const table = `<table style="width:100%;border-collapse:collapse">${body}</table>`;
    return `<h3 style="margin:24px 0 8px">${escapeHtml(title)}</h3>${rows.length > 0 ? table : `<p>${empty}</p>`}`;
  });
  return `<div style="font-family:sans-serif;max-width:600px"><h2>Raport Librăria</h2><p>${range(r)}</p>${parts.join('')}</div>`;
}
