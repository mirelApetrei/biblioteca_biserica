// Draws the book list on A4 pages, ready to print.
import { formatMoney, formatTotal } from '@librarie/shared';
import { ro } from '../../i18n/ro';
import type { BookList, BookListRow } from './book-list';
import { A4, type PagePicture, picturesToPdf } from './pdf';

/** Picture pixels per PDF point (about 200 dots per inch: sharp on paper, still a small file). */
const SCALE = 2.8;
const MARGIN = 40;
const RIGHT = A4.width - MARGIN;
const LINE = 13;
const FIRST_ROW = 112;
const LAST_ROW = A4.height - 50;
const FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif';
/** Left edge of the text columns, right edge of the number columns. */
const COL = { nr: MARGIN + 20, title: MARGIN + 30, author: 318, stock: 468, price: RIGHT };
const WIDTH = { title: COL.author - COL.title - 10, author: COL.stock - COL.author - 48 };

type Ctx = CanvasRenderingContext2D;

const font = (ctx: Ctx, size: number, bold = false) => {
  ctx.font = `${bold ? '700 ' : ''}${size}px ${FONT}`;
};

function text(ctx: Ctx, value: string, x: number, y: number, align: CanvasTextAlign = 'left') {
  ctx.textAlign = align;
  ctx.fillText(value, x, y);
}

/** Breaks text into lines of at most `width`; a word that is too long is cut. */
export function wrap(measure: (s: string) => number, value: string, width: number): string[] {
  const lines: string[] = [];
  let line = '';
  for (let word of value.split(/\s+/).filter(Boolean)) {
    const longer = line ? `${line} ${word}` : word;
    if (measure(longer) <= width) {
      line = longer;
      continue;
    }
    if (line) lines.push(line);
    while (measure(word) > width && word.length > 1) {
      let end = word.length - 1;
      while (end > 1 && measure(word.slice(0, end)) > width) end--;
      lines.push(word.slice(0, end));
      word = word.slice(end);
    }
    line = word;
  }
  return line || lines.length === 0 ? [...lines, line] : lines;
}

function newPage(list: BookList, date: string): { canvas: HTMLCanvasElement; ctx: Ctx } {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(A4.width * SCALE);
  canvas.height = Math.round(A4.height * SCALE);
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('No canvas');
  ctx.scale(SCALE, SCALE);
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, A4.width, A4.height);
  ctx.fillStyle = '#1b1d2a';
  font(ctx, 18, true);
  text(ctx, `${ro.appName} – ${ro.export.heading}`, MARGIN, 52);
  font(ctx, 10);
  text(
    ctx,
    `${date} · ${ro.export.totals(list.rows.length)} · ${ro.report.copies(list.copies)}`,
    MARGIN,
    70,
  );
  font(ctx, 10, true);
  text(ctx, ro.export.nr, COL.nr, 94, 'right');
  text(ctx, ro.export.title, COL.title, 94);
  text(ctx, ro.export.author, COL.author, 94);
  text(ctx, ro.export.quantity, COL.stock, 94, 'right');
  text(ctx, ro.export.price, COL.price, 94, 'right');
  ctx.fillRect(MARGIN, 99, RIGHT - MARGIN, 1);
  return { canvas, ctx };
}

function drawRow(
  ctx: Ctx,
  row: BookListRow,
  nr: number,
  y: number,
  title: string[],
  author: string[],
) {
  font(ctx, 10);
  ctx.fillStyle = '#1b1d2a';
  text(ctx, String(nr), COL.nr, y, 'right');
  for (const [i, line] of title.entries()) text(ctx, line, COL.title, y + i * LINE);
  for (const [i, line] of author.entries()) text(ctx, line, COL.author, y + i * LINE);
  text(ctx, String(row.stock), COL.stock, y, 'right');
  text(ctx, formatMoney(row.price, row.currency), COL.price, y, 'right');
}

/** Canvas -> JPEG without waiting, so the share menu may still open after the tap. */
function picture(canvas: HTMLCanvasElement): PagePicture {
  const base64 = canvas.toDataURL('image/jpeg', 0.85).split(',')[1] ?? '';
  const jpeg = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
  const size = { width: canvas.width, height: canvas.height };
  canvas.width = 0; // gives the memory back at once (iPhones have little of it)
  return { jpeg, ...size };
}

export function bookListPdf(list: BookList, now = new Date()): Uint8Array<ArrayBuffer> {
  const date = now.toLocaleDateString('ro-RO', { day: 'numeric', month: 'long', year: 'numeric' });

  // First decide what goes on which page, so every page can say "1 / 12".
  const ruler = document.createElement('canvas').getContext('2d');
  if (!ruler) throw new Error('No canvas');
  font(ruler, 10);
  const measure = (s: string) => ruler.measureText(s).width;
  type Placed = { row: BookListRow; nr: number; y: number; title: string[]; author: string[] };
  const pages: Placed[][] = [[]];
  let y = FIRST_ROW;
  for (const [i, row] of list.rows.entries()) {
    const title = wrap(measure, row.title, WIDTH.title);
    const author = wrap(measure, row.authors, WIDTH.author);
    const height = Math.max(title.length, author.length) * LINE + 6;
    if (y + height > LAST_ROW) {
      pages.push([]);
      y = FIRST_ROW;
    }
    pages.at(-1)?.push({ row, nr: i + 1, y, title, author });
    y += height;
  }
  if (y + 24 > LAST_ROW) {
    pages.push([]);
    y = FIRST_ROW;
  }
  const totalY = y + 12;

  const pictures = pages.map((rows, i) => {
    const { canvas, ctx } = newPage(list, date);
    for (const { row, nr, y: top, title, author } of rows) {
      drawRow(ctx, row, nr, top, title, author);
      const bottom = top + (Math.max(title.length, author.length) - 1) * LINE + 5;
      ctx.fillStyle = '#dcdfeb';
      ctx.fillRect(MARGIN, bottom, RIGHT - MARGIN, 0.5);
    }
    ctx.fillStyle = '#1b1d2a';
    if (i === pages.length - 1) {
      font(ctx, 11, true);
      text(ctx, `${ro.export.stockValue}: ${formatTotal(list.value)}`, RIGHT, totalY, 'right');
    }
    font(ctx, 9);
    text(ctx, `${i + 1} / ${pages.length}`, A4.width / 2, A4.height - 24, 'center');
    return picture(canvas);
  });
  return picturesToPdf(pictures);
}
