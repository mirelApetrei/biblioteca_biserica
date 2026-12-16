// Wraps page pictures (JPEG) into a PDF. Pictures keep ă, ș, ț right without embedding a font.
import { joinBytes, utf8 } from '../../lib/bytes';

export const PDF_TYPE = 'application/pdf';
/** A4 in PDF points. */
export const A4 = { width: 595, height: 842 };

export interface PagePicture {
  jpeg: Uint8Array;
  width: number;
  height: number;
}

export function picturesToPdf(pages: readonly PagePicture[]): Uint8Array<ArrayBuffer> {
  const parts: Uint8Array[] = [utf8('%PDF-1.4\n')];
  const offsets: number[] = [];
  let size = parts[0]?.length ?? 0;
  const push = (bytes: Uint8Array) => {
    parts.push(bytes);
    size += bytes.length;
  };
  const object = (head: string, stream?: Uint8Array) => {
    offsets.push(size);
    push(utf8(`${offsets.length} 0 obj\n${head}\n`));
    if (stream) {
      push(utf8('stream\n'));
      push(stream);
      push(utf8('\nendstream\n'));
    }
    push(utf8('endobj\n'));
  };

  // Objects: 1 catalog, 2 page list, then page + content + picture for every page.
  const pageId = (i: number) => 3 + i * 3;
  object('<< /Type /Catalog /Pages 2 0 R >>');
  const kids = pages.map((_, i) => `${pageId(i)} 0 R`).join(' ');
  object(`<< /Type /Pages /Count ${pages.length} /Kids [${kids}] >>`);
  for (const [i, page] of pages.entries()) {
    const id = pageId(i);
    object(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${A4.width} ${A4.height}] /Contents ${id + 1} 0 R /Resources << /XObject << /P ${id + 2} 0 R >> >> >>`,
    );
    const content = utf8(`q ${A4.width} 0 0 ${A4.height} 0 0 cm /P Do Q`);
    object(`<< /Length ${content.length} >>`, content);
    object(
      `<< /Type /XObject /Subtype /Image /Width ${page.width} /Height ${page.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${page.jpeg.length} >>`,
      page.jpeg,
    );
  }

  const start = size;
  const lines = offsets.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('');
  push(utf8(`xref\n0 ${offsets.length + 1}\n0000000000 65535 f \n${lines}`));
  push(
    utf8(`trailer\n<< /Size ${offsets.length + 1} /Root 1 0 R >>\nstartxref\n${start}\n%%EOF\n`),
  );
  return joinBytes(parts);
}
