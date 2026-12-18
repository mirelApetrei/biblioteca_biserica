// Draws the QR code for church members (public/qr/catalog.svg) and the page of the poster.
// Run from app/: `node scripts/make-qr.mjs <poster.html>`, open that file in a browser and print it
// to PDF (A4, no margins) as public/qr/afis.pdf. Posters already printed keep the old address.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { prepareZXingModule, writeBarcode } from 'zxing-wasm/writer';

const LINK = 'https://mirelapetrei.github.io/biblioteca_biserica/#/carti';

const wasm = createRequire(import.meta.url).resolve('zxing-wasm/writer/zxing_writer.wasm');
prepareZXingModule({ overrides: { wasmBinary: new Uint8Array(readFileSync(wasm)).buffer } });
// Level Q: still readable when a quarter of the code is dirty or scratched.
const { svg: drawn, error } = await writeBarcode(LINK, {
  format: 'QRCode',
  options: 'ecLevel=Q',
  scale: 10,
});
if (error) throw new Error(error);
// Without a viewBox the drawing is cut off instead of scaled. The declarations do not belong in HTML.
const svg = drawn
  .slice(drawn.indexOf('<svg'))
  .replace(/<desc>.*<\/desc>/, '<title>Cod QR: cărțile PhilaBooks</title>')
  .replace(/width="(\d+)" height="(\d+)"/, '$& viewBox="0 0 $1 $2"');
mkdirSync('public/qr', { recursive: true });
writeFileSync('public/qr/catalog.svg', svg);

const icon = readFileSync('public/icons/icon.svg', 'utf8');
const poster = `<!doctype html><html lang="ro"><meta charset="utf-8"><title>PhilaBooks</title>
<style>
  @page { size: A4; margin: 0 }
  body { margin: 0; width: 595px; height: 842px; box-sizing: border-box; padding: 52px 56px;
    display: flex; flex-direction: column; align-items: center; text-align: center;
    background: #fff; color: #2d1f1a; font-family: Charter, Georgia, serif }
  .brand { display: flex; align-items: center; gap: 12px; font-size: 24px; font-weight: 700; color: #7f2a3c }
  .brand svg { width: 44px; height: 44px }
  h1 { margin: 34px 0 10px; font-size: 44px; line-height: 1.1 }
  p { margin: 0; font-size: 19px; line-height: 1.45; color: #5c463c }
  .qr { margin: 32px 0 28px; padding: 18px; border: 3px solid #7f2a3c; border-radius: 24px }
  .qr svg { display: block; width: 290px; height: 290px }
  b { color: #7f2a3c }
</style>
<body>
  <div class="brand">${icon}PhilaBooks</div>
  <h1>Vezi cărțile noastre<br>pe telefonul tău</h1>
  <p>Titluri, prețuri și câte exemplare mai sunt.</p>
  <div class="qr">${svg}</div>
  <p><b>1.</b> Deschide camera telefonului.<br><b>2.</b> Îndreapt-o spre cod.<br>
  <b>3.</b> Apasă pe linkul care apare.</p>
</body></html>`;
writeFileSync(process.argv[2] ?? 'poster.html', poster);
