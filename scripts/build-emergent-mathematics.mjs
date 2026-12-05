import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, readdirSync, unlinkSync, writeFileSync } from 'node:fs';
import { basename, dirname, extname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Script } from 'node:vm';

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const defaultDirectory = resolve(projectRoot, 'emergent-mathematics');
const sources = ['game.css', 'content-kit.js', 'content.js', 'content-pure.js', 'content-applied.js', 'content-further.js', 'curriculum.js', 'engine.js', 'scenes.js', 'game.js'];
const markerPattern = /<!-- emergent-mathematics:assets:start -->[\s\S]*?<!-- emergent-mathematics:assets:end -->/g;
const generatedName = /^(?:game\.[a-f0-9]{12}\.css|(?:content(?:-(?:kit|pure|applied|further))?|curriculum|engine|scenes|game)\.[a-f0-9]{12}\.js)$/;

// A content hash in the pathname survives caches that ignore query strings.
// Source files stay in place for editing, mathematical tests, and review.
// The directory parameter lets release tests exercise cleanup in an isolated
// fixture; the command-line invocation always targets this game's directory.
export function buildEmergentMathematics(directory = defaultDirectory) {
  const page = resolve(directory);
  const assets = resolve(page, 'assets');
  const indexPath = resolve(page, 'index.html');
  const original = readFileSync(indexPath, 'utf8');
  if ([...original.matchAll(markerPattern)].length !== 1) {
    throw new Error('Expected exactly one Emergent Mathematics asset block.');
  }
  const outputs = sources.map(source => {
    const bytes = readFileSync(resolve(page, source));
    const extension = extname(source);
    if (extension === '.js') new Script(bytes.toString('utf8'), { filename: source });
    const hash = createHash('sha256').update(bytes).digest('hex').slice(0, 12);
    return { source, bytes, filename: `${basename(source, extension)}.${hash}${extension}` };
  });
  const links = outputs.map(output => output.source.endsWith('.css')
    ? `  <link rel="stylesheet" href="assets/${output.filename}">`
    : `  <script defer src="assets/${output.filename}"></script>`);
  const block = '<!-- emergent-mathematics:assets:start -->\n' + links.join('\n') + '\n  <!-- emergent-mathematics:assets:end -->';
  const updated = original.replace(markerPattern, block);

  // Validate all sources and the bounded replacement before any write. Write
  // new assets before switching the page, then remove only owned stale files.
  mkdirSync(assets, { recursive: true });
  for (const output of outputs) writeFileSync(resolve(assets, output.filename), output.bytes);
  writeFileSync(indexPath, updated);
  const current = new Set(outputs.map(output => output.filename));
  const removed = [];
  for (const entry of readdirSync(assets, { withFileTypes: true })) {
    if (entry.isFile() && generatedName.test(entry.name) && !current.has(entry.name)) {
      unlinkSync(resolve(assets, entry.name));
      removed.push(entry.name);
    }
  }
  return { assets: outputs.map(output => `assets/${output.filename}`), removed };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const result = buildEmergentMathematics();
    console.log(`Emergent Mathematics release: ${result.assets.join(', ')}`);
    if (result.removed.length) console.log(`Removed ${result.removed.length} superseded generated asset(s).`);
  } catch (error) {
    console.error(`Emergent Mathematics release failed: ${error.message}`);
    process.exitCode = 1;
  }
}
