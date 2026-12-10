import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  isStandaloneDisplay,
  detectPlatform,
  getInstallInstructions,
  validateHearingManifest
} from './pwa.js';
import { parseHeaderObject } from './vault.js';

const here = dirname(fileURLToPath(import.meta.url));

test('hearing manifest is valid and strictly scoped to /hearing/', () => {
  const manifest = JSON.parse(readFileSync(resolve(here, 'manifest.webmanifest'), 'utf8'));
  const result = validateHearingManifest(manifest);
  assert.deepEqual(result, { valid: true, errors: [] });
  for (const icon of manifest.icons) {
    assert.ok(existsSync(resolve(here, icon.src)), `Missing manifest icon file: ${icon.src}`);
  }
  assert.ok(existsSync(resolve(here, 'icons/apple-touch-icon.png')), 'Missing apple-touch-icon.png');
});

test('hearing index.html has Download app button and zero password/access-code inputs', () => {
  const html = readFileSync(resolve(here, 'index.html'), 'utf8');
  assert.ok(html.includes('id="entry-open"'), 'Missing Open workspace button');
  assert.ok(html.includes('id="entry-install"'), 'Missing Download app button');
  assert.ok(!/type="password"/i.test(html), 'index.html must not contain a password input');
  assert.ok(!/access code/i.test(html), 'index.html must not ask for an access code');
});

test('hearing service worker precaches manifest, pwa helper, and all icon files', () => {
  const sw = readFileSync(resolve(here, 'sw.js'), 'utf8');
  const match = sw.match(/const FILES = (\[[\s\S]*?\]);/);
  assert.ok(match, 'FILES list missing in hearing/sw.js');
  const files = JSON.parse(match[1]);
  for (const required of [
    'index.html',
    'entry.js',
    'pwa.js',
    'vault.js',
    'manifest.webmanifest',
    'icons/icon-192.png',
    'icons/icon-512.png',
    'icons/icon-maskable-512.png',
    'icons/apple-touch-icon.png'
  ]) {
    assert.ok(files.includes(required), `Missing ${required} in hearing/sw.js FILES`);
    assert.ok(existsSync(resolve(here, required)), `Precached file does not exist: ${required}`);
  }
});

test('platform detection and install guidance cover iOS, Android, desktop, and standalone', () => {
  assert.equal(
    isStandaloneDisplay({ matchMedia: (q) => ({ matches: q === '(display-mode: standalone)' }) }),
    true
  );
  assert.equal(
    isStandaloneDisplay({ matchMedia: () => ({ matches: false }), navigator: { standalone: true } }),
    true
  );
  assert.equal(
    isStandaloneDisplay({ matchMedia: () => ({ matches: false }), navigator: { standalone: false } }),
    false
  );

  assert.equal(detectPlatform({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)' }), 'ios');
  assert.equal(detectPlatform({ userAgent: 'Mozilla/5.0 (Linux; Android 14)' }), 'android');
  assert.equal(detectPlatform({ userAgent: 'Mozilla/5.0 (X11; Linux x86_64)' }), 'desktop');
  assert.equal(detectPlatform({ userAgent: 'Mozilla/5.0 (iPhone)', isStandalone: true }), 'standalone');

  for (const platform of ['ios', 'android', 'desktop']) {
    const info = getInstallInstructions(platform);
    assert.ok(info.heading.length > 0);
    assert.ok(info.lead.length > 0);
    assert.ok(Array.isArray(info.steps) && info.steps.length >= 3);
  }
});

test('hearing data archive is permanently decrypted and all packs exist on disk', () => {
  const header = parseHeaderObject(
    JSON.parse(readFileSync(resolve(here, 'data/header.json'), 'utf8'))
  );
  assert.equal(header.open, true);
  assert.equal(header.encryption, 'none');
  const indexPath = resolve(here, 'data', header.index.file);
  assert.ok(existsSync(indexPath), 'Decrypted index file missing');
  const index = JSON.parse(readFileSync(indexPath, 'utf8'));
  assert.equal(index.manifest.docs.length, 579);
  assert.equal(index.packs.length, 133);
  for (const pack of index.packs) {
    assert.ok(existsSync(resolve(here, 'data', pack.file)), `Missing pack ${pack.file}`);
  }
});
