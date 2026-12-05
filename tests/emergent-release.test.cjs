'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { basename, extname, resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const vm = require('node:vm');

const root = resolve(__dirname, '..');
const page = resolve(root, 'emergent-mathematics');
const sources = ['game.css', 'content-kit.js', 'content.js', 'content-pure.js', 'content-applied.js', 'content-further.js', 'curriculum.js', 'engine.js', 'scenes.js', 'game.js'];
const markerPattern = /<!-- emergent-mathematics:assets:start -->[\s\S]*?<!-- emergent-mathematics:assets:end -->/g;
const readHtml = () => readFileSync(resolve(page, 'index.html'), 'utf8');

function expectedReference(source, bytes) {
  const extension = extname(source);
  const hash = createHash('sha256').update(bytes).digest('hex').slice(0, 12);
  return `assets/${basename(source, extension)}.${hash}${extension}`;
}

test('published CSS and ordered scripts use current content hashes and exact source bytes', () => {
  const html = readHtml();
  const blocks = [...html.matchAll(markerPattern)];
  assert.equal(blocks.length, 1, 'The page must have one bounded release asset block.');
  const refs = [...blocks[0][0].matchAll(/\b(?:href|src)="([^"]+)"/g)].map(match => match[1]);
  assert.equal(refs.length, sources.length);
  for (let index = 0; index < sources.length; index += 1) {
    const source = sources[index];
    const original = readFileSync(resolve(page, source));
    const expected = expectedReference(source, original);
    assert.equal(refs[index], expected, `Run node scripts/build-emergent-mathematics.mjs after changing ${source}.`);
    assert.deepEqual(readFileSync(resolve(page, expected)), original, `Published ${source} differs from its maintained source.`);
  }
  const scriptTags = [...html.matchAll(/<script\b[^>]*\bsrc="([^"]+)"[^>]*>/g)];
  assert.deepEqual(scriptTags.map(match => match[1]), refs.slice(1), 'Dependencies must run before the controller.');
  for (const match of scriptTags) assert.match(match[0], /\bdefer(?:\s|>)/, 'Classic scripts must retain deferred, ordered execution.');
  assert.doesNotMatch(blocks[0][0], /\?v=/, 'Cache invalidation must change the pathname, not only the query.');
});

test('every declared local page asset resolves inside the repository', () => {
  const html = readHtml();
  const base = new URL('https://release.example/emergent-mathematics/');
  let checked = 0;
  for (const match of html.matchAll(/<(?:script|link|img|source|audio|video)\b[^>]*>/gi)) {
    for (const attribute of match[0].matchAll(/\b(?:src|href|poster)="([^"]+)"/g)) {
      const reference = attribute[1];
      if (/^(?:data:|https?:|\/\/|#)/i.test(reference)) continue;
      const url = new URL(reference, base);
      assert.equal(url.origin, base.origin);
      const local = resolve(root, '.' + decodeURIComponent(url.pathname));
      assert.ok(local.startsWith(root + '/'), `Asset escapes repository: ${reference}`);
      assert.ok(existsSync(local), `Missing page asset: ${reference}`);
      checked += 1;
    }
  }
  assert.ok(checked >= 6, 'Expect the icon, stylesheet and four application scripts.');
});

test('the new route remains unlisted on the main interface and games page', () => {
  for (const filename of ['index.html', 'games/index.html']) {
    const html = readFileSync(resolve(root, filename), 'utf8');
    assert.doesNotMatch(html, /emergent-mathematics(?:[\/\s?#"']|$)/i, `${filename} must not advertise the unlisted game.`);
  }
  assert.match(readHtml(), /<meta\b[^>]*name="robots"[^>]*content="noindex, nofollow"/i);
});

test('the parent service worker leaves this route and its assets to the network', () => {
  const source = readFileSync(resolve(root, 'sw.js'), 'utf8');
  const context = vm.createContext({ self: { addEventListener() {} } });
  vm.runInContext(source, context);
  for (const pathname of ['/emergent-mathematics', '/emergent-mathematics/', '/emergent-mathematics/assets/game.0123456789ab.js']) {
    context.pathname = pathname;
    assert.equal(vm.runInContext('isExcludedPath(pathname)', context), true, pathname);
  }
  assert.equal(vm.runInContext('isExcludedPath("/index.html")', context), false, 'The route exclusion must remain specific.');
});

test('the release builder is idempotent and cleans up only its own superseded files', async () => {
  const { buildEmergentMathematics } = await import(pathToFileURL(resolve(root, 'scripts/build-emergent-mathematics.mjs')).href);
  const fixture = mkdtempSync(resolve(tmpdir(), 'emergent-release-'));
  try {
    const fixtureHtml = '<!doctype html>\n<title>Preserve this</title>\n<!-- emergent-mathematics:assets:start -->\nold assets\n<!-- emergent-mathematics:assets:end -->\n<main>Preserve this too.</main>\n';
    writeFileSync(resolve(fixture, 'index.html'), fixtureHtml);
    for (const source of sources) writeFileSync(resolve(fixture, source), source.endsWith('.js') ? `'use strict';\n/* ${source} */\n` : 'body { color: #fff; }\n');
    const assets = resolve(fixture, 'assets');
    mkdirSync(assets);
    const stale = ['game.aaaaaaaaaaaa.js', 'game.bbbbbbbbbbbb.css', 'content.cccccccccccc.js'];
    const unrelated = ['notes.dddddddddddd.js', 'game.aaaaaaaaaaaa.js.bak', 'content.eeeeeeeeeeee.css', 'image.svg'];
    for (const name of [...stale, ...unrelated]) writeFileSync(resolve(assets, name), 'sentinel');
    mkdirSync(resolve(assets, 'game.ffffffffffff.js'));

    const first = buildEmergentMathematics(fixture);
    assert.deepEqual(first.removed.slice().sort(), stale.slice().sort());
    for (const name of unrelated) assert.equal(readFileSync(resolve(assets, name), 'utf8'), 'sentinel');
    assert.ok(existsSync(resolve(assets, 'game.ffffffffffff.js')), 'A matching directory is never removed.');
    const after = readFileSync(resolve(fixture, 'index.html'), 'utf8');
    assert.equal(after.replace(markerPattern, 'ASSET BLOCK'), fixtureHtml.replace(markerPattern, 'ASSET BLOCK'));
    for (const reference of first.assets) assert.ok(existsSync(resolve(fixture, reference)));
    const filenames = readdirSync(assets).sort();
    const second = buildEmergentMathematics(fixture);
    assert.deepEqual(second.assets, first.assets);
    assert.deepEqual(second.removed, []);
    assert.equal(readFileSync(resolve(fixture, 'index.html'), 'utf8'), after);
    assert.deepEqual(readdirSync(assets).sort(), filenames);
  } finally { rmSync(fixture, { recursive: true, force: true }); }
});
