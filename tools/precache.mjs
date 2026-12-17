import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, sep } from 'node:path';

// Include Vite chunks and public files, including optional sprite overrides.
const files = readdirSync('dist', { recursive: true })
  .filter(file => file !== 'sw.js' && statSync(join('dist', file)).isFile())
  .map(file => file.split(sep).join('/'))
  .sort();

const worker = readFileSync('tools/sw.js', 'utf8');
const hash = createHash('sha256').update(worker).update(JSON.stringify(files));
for (const file of files) hash.update(readFileSync(join('dist', file)));
const urls = files.map(file => file.split('/').map(encodeURIComponent).join('/'));
const version = hash.digest('hex').slice(0, 16);
writeFileSync('dist/sw.js', `const VERSION = '${version}';\nconst FILES = ${JSON.stringify(urls, null, 2)};\n${worker}`);
