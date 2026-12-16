// The book list as a real Excel file: numbers stay numbers, Romanian letters are kept.
import { CURRENCIES, CURRENCY_LABELS } from '@librarie/shared';
import { ro } from '../../i18n/ro';
import { zip } from '../../lib/zip';
import type { BookList } from './book-list';

export const XLSX_TYPE = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

const escapeXml = (text: string) =>
  text
    // Characters that are not allowed in XML at all.
    // biome-ignore lint/suspicious/noControlCharactersInRegex: removing them is the point
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

/** Cell styles, in the order of <cellXfs> below. */
const PLAIN = 0;
const BOLD = 1;
const MONEY = 2;
const BOLD_MONEY = 3;

type Cell = { value: string | number; style?: number } | null;

const row = (cells: Cell[], index: number) => {
  const xml = cells.map((cell, i) => {
    if (!cell) return '';
    const at = `r="${String.fromCharCode(65 + i)}${index + 1}" s="${cell.style ?? PLAIN}"`;
    return typeof cell.value === 'number'
      ? `<c ${at}><v>${cell.value}</v></c>`
      : `<c ${at} t="inlineStr"><is><t xml:space="preserve">${escapeXml(cell.value)}</t></is></c>`;
  });
  return `<row r="${index + 1}">${xml.join('')}</row>`;
};

const XML = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const MAIN = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const PACKAGE = 'http://schemas.openxmlformats.org/package/2006';
const PART = 'application/vnd.openxmlformats-officedocument.spreadsheetml';

const STATIC = {
  '[Content_Types].xml': `${XML}<Types xmlns="${PACKAGE}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="${PART}.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="${PART}.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="${PART}.styles+xml"/></Types>`,
  '_rels/.rels': `${XML}<Relationships xmlns="${PACKAGE}/relationships"><Relationship Id="rId1" Type="${REL}/officeDocument" Target="xl/workbook.xml"/></Relationships>`,
  'xl/_rels/workbook.xml.rels': `${XML}<Relationships xmlns="${PACKAGE}/relationships"><Relationship Id="rId1" Type="${REL}/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="${REL}/styles" Target="styles.xml"/></Relationships>`,
  'xl/styles.xml': `${XML}<styleSheet xmlns="${MAIN}"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="4"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/><xf numFmtId="4" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/><xf numFmtId="4" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1" applyNumberFormat="1"/></cellXfs></styleSheet>`,
};

export function bookListXlsx(list: BookList): Uint8Array<ArrayBuffer> {
  const t = ro.export;
  const bold = (value: string | number) => ({ value, style: BOLD });
  const cells: Cell[][] = [
    [t.title, t.author, t.quantity, t.price, t.currency, t.value].map(bold),
    ...list.rows.map((r): Cell[] => [
      { value: r.title },
      { value: r.authors },
      { value: r.stock },
      { value: r.price, style: MONEY },
      { value: CURRENCY_LABELS[r.currency] },
      { value: r.price * Math.max(r.stock, 0), style: MONEY },
    ]),
    [],
    ...CURRENCIES.filter((c) => list.value[c] !== undefined).map((c, i): Cell[] => [
      i === 0 ? bold(t.totals(list.rows.length)) : null,
      null,
      i === 0 ? bold(list.copies) : null,
      null,
      bold(CURRENCY_LABELS[c]),
      { value: list.value[c] ?? 0, style: BOLD_MONEY },
    ]),
  ];
  const widths = [48, 30, 11, 11, 10, 13];
  const cols = widths.map(
    (w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`,
  );
  const last = list.rows.length + 1;
  return zip({
    ...STATIC,
    'xl/workbook.xml': `${XML}<workbook xmlns="${MAIN}" xmlns:r="${REL}"><sheets><sheet name="${escapeXml(t.sheet)}" sheetId="1" r:id="rId1"/></sheets></workbook>`,
    'xl/worksheets/sheet1.xml': `${XML}<worksheet xmlns="${MAIN}"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${cols.join('')}</cols><sheetData>${cells.map(row).join('')}</sheetData><autoFilter ref="A1:F${last}"/></worksheet>`,
  });
}
