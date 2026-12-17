// npm run icons
import fs from 'node:fs';
import sharp from 'sharp';

const portrait = 'tools/meche.png';
const { width } = await sharp(portrait).metadata();
fs.mkdirSync('public/icons', { recursive: true });

async function icon(name, size, { rounded = false, face = false } = {}) {
  const image = sharp(portrait);
  if (face) {
    // Keep the eyes and orange lock readable even at 16 px.
    const side = Math.round(width * 0.66);
    image.extract({ left: Math.round(width * 0.075), top: 0, width: side, height: side });
  }
  image.resize(size, size);
  if (rounded) {
    const mask = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}">
      <rect width="100%" height="100%" rx="${size * 0.22}"/>
    </svg>`);
    image.composite([{ input: mask, blend: 'dest-in' }]);
  }
  await image.png().toFile(`public/icons/${name}.png`);
}

for (const size of [16, 32]) await icon(`favicon-${size}`, size, { rounded: true, face: true });
for (const size of [192, 512]) await icon(`icon-${size}`, size, { rounded: true });
// Launchers apply their own masks to these full-bleed exports.
await icon('maskable-512', 512);
await icon('apple-touch-icon', 180);
