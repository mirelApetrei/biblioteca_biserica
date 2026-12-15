// Draws the PhilaBooks icon (an open book) and writes the PNG sizes phones need into public/icons.
// Run from app/: `node scripts/make-icons.mjs` (needs `sharp`, which the build tools already install).
import { mkdirSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';

const BG = '#4338ca';
const book = `
  <path d="M256 168c-34-22-82-30-130-26v214c48-4 96 4 130 26z" fill="#ffffff"/>
  <path d="M256 168c34-22 82-30 130-26v214c-48-4-96 4-130 26z" fill="#c7d2fe"/>`;

/** `radius` rounds the corners; `scale` shrinks the book (maskable icons need a safe margin). */
const svg = (radius, scale = 1) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <title>PhilaBooks</title>
  <rect width="512" height="512" rx="${radius}" fill="${BG}"/>
  <g transform="translate(256 262) scale(${scale}) translate(-256 -262)">${book}</g>
</svg>`;

mkdirSync('public/icons', { recursive: true });
writeFileSync('public/icons/icon.svg', svg(112));
const files = [
  ['icon-192.png', 192, svg(42)],
  ['icon-512.png', 512, svg(112)],
  // Android cuts its own shape out of this one: square corners and a smaller book.
  ['icon-maskable-512.png', 512, svg(0, 0.8)],
  // iOS rounds the corners itself and shows transparency as black: square corners.
  ['apple-touch-icon.png', 180, svg(0)],
];
for (const [name, size, source] of files) {
  const image = sharp(Buffer.from(source)).resize(size, size);
  // Square icons are fully covered: drop the transparency layer, which iOS would show as black.
  if (source.includes('rx="0"')) image.flatten({ background: BG });
  await image.png().toFile(`public/icons/${name}`);
}
console.log(`Wrote ${files.length + 1} icons to public/icons`);
