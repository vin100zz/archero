// Imports sprites generated with ChatGPT (or any tool) into the game.
//
//   1. Put PNG files in raw/ named after a sprite key: raw/hero.png, raw/goutte.png, raw/it-luciole.png…
//      (the list of keys: npm run sheet, or src/art/svg.ts)
//   2. npm run sprites
//
// Each image is trimmed, its plain background removed if it has no transparency,
// resized to twice its in-game size and written to public/assets/sprites/<key>.png.
// public/assets/sprites/manifest.json lists the keys the game should load instead
// of the vector placeholders. Delete a PNG (and run again) to go back to the placeholder.
import { build } from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const RAW = 'raw';
const OUT = 'public/assets/sprites';
const args = process.argv.slice(2);
const tolerance = Number(args.find((a) => a.startsWith('--tolerance='))?.split('=')[1] ?? 40);

const res = await build({ entryPoints: ['src/art/svg.ts'], bundle: true, format: 'esm', write: false, logLevel: 'warning' });
const { SPRITES } = await import('data:text/javascript;base64,' + Buffer.from(res.outputFiles[0].text).toString('base64'));

fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(RAW, { recursive: true });

/** Makes pixels close to the corner color transparent (for images without alpha). */
async function removeBackground(input) {
  const { data, info } = await sharp(input).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = info;
  const at = (x, y) => (y * w + x) * 4;
  const corners = [at(0, 0), at(w - 1, 0), at(0, h - 1), at(w - 1, h - 1)];
  if (corners.some((i) => data[i + 3] < 250)) return input; // already transparent
  const [r0, g0, b0] = [0, 1, 2].map((c) => Math.round(corners.reduce((a, i) => a + data[i + c], 0) / 4));
  const close = (i) => Math.abs(data[i] - r0) + Math.abs(data[i + 1] - g0) + Math.abs(data[i + 2] - b0) < tolerance * 3;
  // flood fill from the borders so inner pixels of the same color are kept
  const seen = new Uint8Array(w * h);
  const stack = [];
  for (let x = 0; x < w; x++) stack.push([x, 0], [x, h - 1]);
  for (let y = 0; y < h; y++) stack.push([0, y], [w - 1, y]);
  while (stack.length) {
    const [x, y] = stack.pop();
    if (x < 0 || y < 0 || x >= w || y >= h) continue;
    const k = y * w + x;
    if (seen[k]) continue;
    seen[k] = 1;
    const i = k * 4;
    if (!close(i)) continue;
    data[i + 3] = 0;
    stack.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
  }
  return sharp(data, { raw: { width: w, height: h, channels: 4 } }).png().toBuffer();
}

const files = fs.readdirSync(RAW).filter((f) => /\.(png|webp|jpe?g)$/i.test(f));
const done = [];
for (const f of files) {
  const key = path.basename(f, path.extname(f));
  const def = SPRITES[key];
  if (!def) {
    console.warn(`? ${f}: no sprite named "${key}" (ignored)`);
    continue;
  }
  let img = await removeBackground(fs.readFileSync(path.join(RAW, f)));
  img = await sharp(img).trim({ threshold: 10 }).toBuffer();
  // Sprites shown large in menus (hero-big…) reuse this PNG: export at that size.
  const big = SPRITES[key + '-big'];
  await sharp(img)
    .resize(big ? big.w : def.w * 2, big ? big.h : def.h * 2, { fit: 'contain', position: 'south', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png({ compressionLevel: 9 })
    .toFile(path.join(OUT, key + '.png'));
  done.push(key);
  console.log(`✓ ${key} (${def.w}×${def.h})`);
}

// The manifest lists every PNG present in the output folder, not only this batch.
const all = fs
  .readdirSync(OUT)
  .filter((f) => f.endsWith('.png'))
  .map((f) => path.basename(f, '.png'))
  .filter((k) => SPRITES[k])
  .sort();
fs.writeFileSync(path.join(OUT, 'manifest.json'), JSON.stringify({ sprites: all }, null, 2) + '\n');
console.log(`${done.length} imported, ${all.length} override(s) active → ${OUT}/manifest.json`);
if (!files.length) console.log(`Put PNG files in ${RAW}/ named after sprite keys (e.g. ${RAW}/hero.png).`);
