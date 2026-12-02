// Writes simple placeholder PNG icons into public/icons (no dependencies).
// Replace the files with your real logo later; keep the same names and sizes.
import { mkdirSync, writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const BG = [79, 70, 229]; // indigo
const FG = [255, 255, 255];

function crc32(buf) {
  let c;
  let crc = 0xffffffff;
  for (const byte of buf) {
    c = (crc ^ byte) & 0xff;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    crc = (crc >>> 8) ^ c;
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

/** A solid background with a white "open book" block in the middle. */
function makePng(size, inset) {
  const rows = [];
  for (let y = 0; y < size; y++) {
    const row = Buffer.alloc(1 + size * 3);
    for (let x = 0; x < size; x++) {
      const inBook =
        x > size * inset &&
        x < size * (1 - inset) &&
        y > size * (inset + 0.08) &&
        y < size * (1 - inset - 0.08);
      const gutter = Math.abs(x - size / 2) < size * 0.008;
      const [r, g, b] = inBook && !gutter ? FG : BG;
      row.set([r, g, b], 1 + x * 3);
    }
    rows.push(row);
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header.set([8, 2, 0, 0, 0], 8);
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(Buffer.concat(rows))),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

mkdirSync('public/icons', { recursive: true });
const files = [
  ['icon-192.png', 192, 0.2],
  ['icon-512.png', 512, 0.2],
  ['icon-maskable-512.png', 512, 0.32], // extra padding: the "safe zone" for maskable icons
  ['apple-touch-icon.png', 180, 0.2],
];
for (const [name, size, inset] of files)
  writeFileSync(`public/icons/${name}`, makePng(size, inset));
console.log(`Wrote ${files.length} placeholder icons to public/icons`);
