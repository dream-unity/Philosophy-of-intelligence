'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { dirname, join, resolve } = require('node:path');
const { pathToFileURL } = require('node:url');
const vm = require('node:vm');

const root = resolve(__dirname, '..');
const modulePromise = import(pathToFileURL(join(root, 'scripts/sync-emergent-mathematics.mjs')).href);
const revision = 'a'.repeat(40);
const write = (path, text) => { mkdirSync(dirname(path), { recursive: true }); writeFileSync(path, text); };

function fixture(t) {
  const directory = mkdtempSync(join(tmpdir(), 'emergent-site-'));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const source = join(directory, 'source');
  const site = join(directory, 'site');
  mkdirSync(site);
  write(join(source, 'index.html'), '<!doctype html><meta name="robots" content="noindex, nofollow"><link rel="icon" href="icon.svg"><script defer src="assets/game.0123456789ab.js"></script>');
  write(join(source, 'icon.svg'), '<svg xmlns="http://www.w3.org/2000/svg"/>');
  write(join(source, 'assets/game.0123456789ab.js'), 'window.gameReady = true;\n');
  return { source, site };
}

test('first import works without any existing route or manifest and preserves other site files', async t => {
  const { syncRelease, needsImport, MANIFEST } = await modulePromise;
  const { source, site } = fixture(t);
  const preserved = ['index.html', 'games/index.html', 'CNAME', 'emergent-mathematics/index.html'];
  for (const path of preserved) write(join(site, path), `preserve ${path}`);
  assert.equal(existsSync(join(site, 'emergentmathematics')), false);
  assert.equal(existsSync(join(site, MANIFEST)), false);
  assert.equal(needsImport(site, revision), true);
  const manifest = syncRelease(source, revision, site);
  assert.equal(manifest.commit, revision);
  assert.equal(manifest.repository, 'dream-unity/Emergent-mathematics');
  assert.equal(manifest.destinationDirectory, 'emergentmathematics');
  for (const path of preserved) assert.equal(readFileSync(join(site, path), 'utf8'), `preserve ${path}`);
  for (const [path, digest] of Object.entries(manifest.files)) {
    const bytes = readFileSync(join(site, 'emergentmathematics', path));
    assert.deepEqual(bytes, readFileSync(join(source, path)));
    assert.equal(createHash('sha256').update(bytes).digest('hex'), digest);
  }
  assert.deepEqual(JSON.parse(readFileSync(join(site, MANIFEST))), manifest);
  assert.equal(needsImport(site, revision), false);
  assert.equal(needsImport(site, 'b'.repeat(40)), true);
});

test('unchanged upstream still repairs changed or missing output and removes only stale managed files', async t => {
  const { syncRelease, needsImport } = await modulePromise;
  const { source, site } = fixture(t);
  syncRelease(source, revision, site);
  write(join(site, 'emergentmathematics/obsolete.js'), 'stale output');
  write(join(site, 'emergentmathematics/icon.svg'), 'unexpected local edit');
  write(join(site, 'unrelated.txt'), 'preserve');
  assert.equal(needsImport(site, revision), true);
  syncRelease(source, revision, site);
  assert.equal(existsSync(join(site, 'emergentmathematics/obsolete.js')), false);
  assert.equal(readFileSync(join(site, 'unrelated.txt'), 'utf8'), 'preserve');
  assert.equal(needsImport(site, revision), false);
  rmSync(join(site, 'emergentmathematics'), { recursive: true });
  assert.equal(needsImport(site, revision), true);
});

test('invalid imported paths, symlinks and missing assets fail before changing the existing route', async t => {
  const { syncRelease } = await modulePromise;
  for (const malicious of ['symlink', 'CNAME', '.github', 'missing-asset', 'asset-escape']) {
    const { source, site } = fixture(t);
    write(join(site, 'emergentmathematics/index.html'), 'existing release');
    if (malicious === 'symlink') symlinkSync(join(site, 'emergentmathematics/index.html'), join(source, 'linked.js'));
    if (malicious === 'CNAME') write(join(source, 'CNAME'), 'another.example');
    if (malicious === '.github') write(join(source, '.github/workflows/evil.yml'), 'invalid');
    if (malicious === 'missing-asset') rmSync(join(source, 'assets/game.0123456789ab.js'));
    if (malicious === 'asset-escape') write(join(source, 'index.html'), '<meta name="robots" content="noindex, nofollow"><script src="../sw.js"></script>');
    assert.throws(() => syncRelease(source, revision, site), undefined, malicious);
    assert.equal(readFileSync(join(site, 'emergentmathematics/index.html'), 'utf8'), 'existing release');
  }
  const { source, site } = fixture(t);
  assert.throws(() => syncRelease(source, 'main', site), /exact 40-character/);
  assert.throws(() => syncRelease(source, '../main', site), /exact 40-character/);
});

test('Pages retries failed/missing builds and queues the current revision behind an older active build', async () => {
  const { shouldRequestPagesBuild, ensurePagesBuild } = await modulePromise;
  for (const status of ['built', 'queued', 'building']) {
    assert.equal(shouldRequestPagesBuild({ status, commit: revision }, revision), false);
    assert.equal(shouldRequestPagesBuild({ status, commit: 'b'.repeat(40) }, revision), true);
  }
  assert.equal(shouldRequestPagesBuild({ status: 'errored', commit: revision }, revision), true);
  assert.equal(shouldRequestPagesBuild(null, revision), true);
  const calls = [];
  const fetcher = async (url, options) => {
    calls.push({ url, method: options.method || 'GET' });
    if (url.endsWith('/latest')) return { ok: true, json: async () => ({ status: 'errored', commit: revision }) };
    return { ok: true, json: async () => ({ status: 'queued' }) };
  };
  assert.equal((await ensurePagesBuild(revision, 'test-token', fetcher)).requested, true);
  assert.deepEqual(calls.map(call => call.method), ['GET', 'POST']);
  assert.equal(calls[1].url, 'https://api.github.com/repos/dream-unity/Philosophy-of-intelligence/pages/builds');
  await assert.rejects(ensurePagesBuild(revision, 'test-token', async url => url.endsWith('/latest')
    ? { ok: false, status: 404 }
    : { ok: false, status: 403 }), /next sync run will retry/);
  await assert.rejects(ensurePagesBuild(revision, 'test-token', async () => ({ ok: false, status: 403 })), /Cannot inspect Pages/);
});

test('both game routes bypass the parent service worker without excluding unrelated routes', () => {
  const context = vm.createContext({ self: { addEventListener() {} } });
  vm.runInContext(readFileSync(join(root, 'sw.js'), 'utf8'), context);
  for (const path of ['/emergentmathematics', '/emergentmathematics/', '/emergentmathematics/assets/game.js', '/emergent-mathematics', '/Emergent-Mathematics/assets/game.js']) {
    context.path = path;
    assert.equal(vm.runInContext('isExcludedPath(path)', context), true, path);
  }
  for (const path of ['/index.html', '/emergentmathematical', '/emergentmathematics-other']) {
    context.path = path;
    assert.equal(vm.runInContext('isExcludedPath(path)', context), false, path);
  }
});
