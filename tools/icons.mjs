// Generates the app icons (PWA and Android) from the built-in hero sprite.
//   npm run icons
import { build } from 'esbuild';
import fs from 'node:fs';
import sharp from 'sharp';

const res = await build({ entryPoints: ['src/art/svg.ts'], bundle: true, format: 'esm', write: false, logLevel: 'warning' });
const { SPRITES } = await import('data:text/javascript;base64,' + Buffer.from(res.outputFiles[0].text).toString('base64'));

// Use a ChatGPT hero if one was imported, otherwise the vector placeholder.
const heroPng = 'public/assets/sprites/hero.png';
const hero = fs.existsSync(heroPng) ? fs.readFileSync(heroPng) : Buffer.from(SPRITES.hero.svg);

fs.mkdirSync('public/icons', { recursive: true });

async function icon(size, file, { padding, round }) {
  const bg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}">
    <defs><radialGradient id="g" cx="62%" cy="48%" r="60%">
      <stop offset="0" stop-color="#7A4A22"/><stop offset=".45" stop-color="#3A2440"/><stop offset="1" stop-color="#120C15"/>
    </radialGradient></defs>
    <rect width="${size}" height="${size}" rx="${round ? size * 0.22 : 0}" fill="url(#g)"/>
  </svg>`;
  const inner = Math.round(size * (1 - padding * 2));
  const sprite = await sharp(hero, { density: 72 * (inner / 96) }).resize(inner, inner, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
  await sharp(Buffer.from(bg))
    .composite([{ input: sprite, left: Math.round((size - inner) / 2), top: Math.round((size - inner) / 2 + size * 0.02) }])
    .png()
    .toFile(file);
  console.log('→', file);
}

await icon(192, 'public/icons/icon-192.png', { padding: 0.08, round: true });
await icon(512, 'public/icons/icon-512.png', { padding: 0.08, round: true });
// Maskable: the launcher crops to a circle or squircle, keep the hero in the safe zone.
await icon(512, 'public/icons/maskable-512.png', { padding: 0.2, round: false });
await icon(180, 'public/icons/apple-touch-icon.png', { padding: 0.1, round: false });
