import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Script } from 'node:vm';

// A filename change, rather than a query string, also invalidates the site's
// existing service-worker cache (whose matches deliberately ignore search).
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const page = resolve(root, 'self-of-loci');
const assets = resolve(page, 'assets');
const scripts = [
  'src/geometry.js',
  'src/exercises.js',
  'self-of-loci/content.js',
  'self-of-loci/core.js',
  'self-of-loci/learning.js',
  'self-of-loci/curriculum.js',
  'self-of-loci/voice.js',
  'self-of-loci/crypto.js',
  'self-of-loci/sequence.js',
  'self-of-loci/self-of-loci.js'
];
const styles = ['self-of-loci/self-of-loci.css', 'self-of-loci/metronome.css', 'self-of-loci/upgrades.css'];
const read = file => readFileSync(resolve(root, file), 'utf8');
const js = scripts.map(file => {
  const source = read(file);
  new Script(source, { filename: file });
  return `/* Source: ${file} */\n${source.trimEnd()}\n;`;
}).join('\n\n') + '\n';
const css = styles.map(file => `/* Source: ${file} */\n${read(file).trimEnd()}`).join('\n\n') + '\n';
new Script(js, { filename: 'self-of-loci bundle' });
const filename = (source, extension) => `practice.${createHash('sha256').update(source).digest('hex').slice(0, 12)}.${extension}`;
const jsName = filename(js, 'js');
const cssName = filename(css, 'css');
const indexPath = resolve(page, 'index.html');
const html = readFileSync(indexPath, 'utf8');
const markers = /<!-- self-of-loci:assets:start -->[\s\S]*?<!-- self-of-loci:assets:end -->/g;
if ([...html.matchAll(markers)].length !== 1) throw new Error('Expected one Self of Loci asset block.');
const updated = html.replace(markers, `<!-- self-of-loci:assets:start -->\n  <link rel="stylesheet" href="assets/${cssName}">\n  <script src="assets/${jsName}" defer></script>\n  <!-- self-of-loci:assets:end -->`);
mkdirSync(assets, { recursive: true });
writeFileSync(resolve(assets, jsName), js);
writeFileSync(resolve(assets, cssName), css);
writeFileSync(indexPath, updated);
// Remove only this builder's own superseded files. No unrelated asset is touched.
for (const name of readdirSync(assets)) {
  if (/^practice\.[a-f0-9]{12}\.(js|css)$/.test(name) && name !== jsName && name !== cssName) rmSync(resolve(assets, name));
}
console.log(`Self of Loci: ${jsName}, ${cssName}`);
