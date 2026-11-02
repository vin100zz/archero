// Renders the built-in sprites into one PNG contact sheet, to review them at a glance.
//   npm run sheet                     -> sheet.png with every sprite
//   npm run sheet -- "^(hero|goutte)"  -> only keys matching the pattern
import { build } from 'esbuild';
import sharp from 'sharp';

const [filter = '', out = 'sheet.png'] = process.argv.slice(2);
const res = await build({ entryPoints: ['src/art/svg.ts'], bundle: true, format: 'esm', write: false, logLevel: 'warning' });
const { SPRITES } = await import('data:text/javascript;base64,' + Buffer.from(res.outputFiles[0].text).toString('base64'));

const re = new RegExp(filter);
const keys = Object.keys(SPRITES).filter((k) => re.test(k));
const cell = 230;
const cols = Math.min(6, keys.length);
const rows = Math.ceil(keys.length / cols);
const layers = [];
for (let i = 0; i < keys.length; i++) {
  const d = SPRITES[keys[i]];
  const k = Math.min((cell - 40) / d.w, (cell - 40) / d.h, 2);
  const w = Math.round(d.w * k);
  const h = Math.round(d.h * k);
  const x = (i % cols) * cell;
  const y = Math.floor(i / cols) * cell;
  const img = await sharp(Buffer.from(d.svg), { density: 72 * k }).resize(w, h).png().toBuffer();
  layers.push({ input: img, left: x + Math.round((cell - w) / 2), top: y + Math.round((cell - 24 - h) / 2) });
  const label = `<svg xmlns="http://www.w3.org/2000/svg" width="${cell}" height="22"><text x="${cell / 2}" y="16" font-family="sans-serif" font-size="14" fill="#DCCFDB" text-anchor="middle">${keys[i]}</text></svg>`;
  layers.push({ input: Buffer.from(label), left: x, top: y + cell - 24 });
}
await sharp({ create: { width: cols * cell, height: rows * cell, channels: 4, background: '#3A2F40' } })
  .composite(layers)
  .png()
  .toFile(out);
console.log(`${keys.length} sprites -> ${out}`);
