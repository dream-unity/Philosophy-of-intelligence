'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const checks = import('../scripts/check.mjs');
const root = path.join(__dirname, '..');
const source = () => fs.readFileSync(path.join(root, 'index.html'), 'utf8');

function songPage({ hash, supportsObserver }) {
  const html = source();
  const template = html.match(/<template id="site-song-source">([\s\S]*?)<\/template>/);
  assert.match(template[1], /<audio\b[^>]+data-src="assets\/true-nature\.mp3"/);
  assert.doesNotMatch(html.replace(template[0], ''), /<audio\b[^>]+data-src="assets\/true-nature\.mp3"/);

  assert.doesNotMatch(template[1], /<audio[^>]+\ssrc=/);
  assert.match(template[1], /<button [^>]*aria-label="Play True Nature"/);
  assert.match(template[1], /type="range" aria-label="Seek in True Nature"/);
  const panel = new EventTarget(), page = new EventTarget();
  panel.removeAttribute = () => {};
  panel.querySelector = () => null;
  assert.doesNotMatch(html, /suno\.com|<audio[^>]+autoplay/);
  const content = { querySelector: () => ({}) };
  let mounts = 0, onVisibility;
  const slot = {
    content, isConnected:true, parentElement:panel,
    replaceWith(fragment) { assert.equal(fragment, content); this.isConnected = false; mounts++; }
  };
  class Observer {
    constructor(callback) { onVisibility = callback; }
    observe(target) { assert.equal(target, panel); }
    disconnect() {}
  }
  if (supportsObserver) page.IntersectionObserver = Observer;
  const loader = html.match(/<script id="site-song-loader">([\s\S]*?)<\/script>/)[1];
  require('node:vm').runInNewContext(loader, {
    document:{getElementById:() => slot}, window:page, location:{hash}, IntersectionObserver:page.IntersectionObserver
  });
  return {
    panel, page,
    get mounts() { return mounts; },
    visibility(isIntersecting, bottom) {
      assert.equal(typeof onVisibility, 'function', 'observe visibility before waiting for the page load event');
      onVisibility([{isIntersecting, boundingClientRect:{bottom}}]);
    }
  };
}

test('a shape deep link loads the song on first visibility without a hash change', () => {
  const song = songPage({hash:'#practice/icosahedron/wave', supportsObserver:true});
  song.visibility(false, 1400);
  assert.equal(song.mounts, 0, 'an offscreen player may wait');
  song.visibility(true, 350);
  assert.equal(song.mounts, 1, 'a visible player needs no prior scroll or interaction');
  song.visibility(false, -150);
  song.visibility(true, 350);
  song.page.dispatchEvent(new Event('hashchange'));
  song.panel.dispatchEvent(new Event('focusin'));
  assert.equal(song.mounts, 1, 'the same player survives further viewport and navigation events');
});

test('the song is available on a shape deep link without IntersectionObserver', () => {
  const song = songPage({hash:'#practice/icosahedron/wave', supportsObserver:false});
  assert.equal(song.mounts, 1);
});

// Native links let the visitor choose a level before the app finishes loading.
test('homepage offers only three level choices and no task or shape shortcuts', async () => {
  const { attributes } = await checks;
  const html = source();
  const home = html.slice(html.indexOf('<section id="view-journey"'), html.indexOf('<section id="view-practice"'));
  const chooser = home.match(/(<section\b[^>]*\bid="stage-path"[^>]*>)([\s\S]*?)<\/section\s*>/i);
  assert.ok(chooser);
  assert.doesNotMatch(home, /data-stage=|data-exercise=|\bstage-tile\b|\bform-shape\b|Psiduction/i);
  assert.doesNotMatch(chooser[2], /<button\b|\bon(?:click|keydown)\s*=/i);
  const links = [...chooser[2].matchAll(/(<a\b[^>]*>)([\s\S]*?)<\/a\s*>/gi)];
  assert.equal(links.length, 3);
  for (const [index, level] of ['Beginner', 'Intermediate', 'Advanced'].entries()) {
    const attrs = attributes(links[index][1]);
    assert.equal(attrs['data-level'], level.toLowerCase());
    assert.equal(attrs.href, '#practice/' + level.toLowerCase());
    assert.equal(attrs['aria-label'], level);
    assert.equal(Object.hasOwn(attrs, 'tabindex'), false);
    assert.ok(links[index][2].includes(level));
    assert.ok(links[index][2].includes('id="' + attrs['aria-describedby'] + '"'));
  }
  assert.equal([...html.matchAll(/<a\b[^>]*href="#practice\//gi)].length, 3);
});

test('the introductory symbol retains its original noninteractive artwork', async () => {
  const { attributes } = await checks;
  const home = [...source().matchAll(/(<section\b[^>]*>)([\s\S]*?)<\/section\s*>/gi)]
    .find(match => attributes(match[1]).id === 'view-journey');
  assert.ok(home, 'the homepage section is present');
  assert.doesNotMatch(home[2].split('<section id="stage-path"')[0].replace(/<template id="site-song-source">[\s\S]*?<\/template>/, ''), /<(?:a|button)\b|\brole\s*=\s*["'](?:button|link)["']/i);
  assert.doesNotMatch(home[2], /\bonclick\s*=/i);
});

test('practice stays hidden below the unlabelled eye and level choices', async () => {
  const { attributes } = await checks;
  const html = source();
  const home = html.split('<section id="view-practice"')[0];
  assert.doesNotMatch(home, /class="(?:creation-intro|portal-title|universe-tattoo)"|Surrender|Ascend|Awake|DNA of the Universe/i);
  assert.match(home, /class="coast-print"/);
  const levels = html.indexOf('id="stage-path"');
  const practice = [...html.matchAll(/<section\b[^>]*>/gi)].find(match => attributes(match[0]).id === 'view-practice');
  assert.ok(levels > 0 && practice && practice.index > levels);
  assert.ok(Object.hasOwn(attributes(practice[0]), 'hidden'), 'the metronome stays hidden even before app startup');
  for (const id of ['archive-panel','philosophy-panel']) {
    const panel = [...html.matchAll(/<details\b[^>]*>/gi)].find(match => attributes(match[0]).id === id);
    assert.ok(panel && panel.index > practice.index, id + ' remains accessible as inline details below the practice');
    assert.equal(Object.hasOwn(attributes(panel[0]), 'open'), false, id + ' starts collapsed');
  }
});

// A fresh HTML response must request fresh assets after a release; otherwise
// old app.js can still look up controls that the new HTML has removed.
test('every linked script and stylesheet uses the hash of its current file', async () => {
  const { attributes, localAsset } = await checks;
  const resources = [];
  for (const match of source().matchAll(/<(?:link|script)\b[^>]*>/gi)) {
    const attrs = attributes(match[0]);
    if (/^<script\b/i.test(match[0]) && attrs.src) resources.push({ kind: 'script', url: attrs.src });
    if (/^<link\b/i.test(match[0]) && (attrs.rel || '').split(/\s+/).includes('stylesheet')) {
      resources.push({ kind: 'stylesheet', url: attrs.href });
    }
  }
  assert.ok(resources.some(resource => resource.kind === 'script'));
  assert.ok(resources.some(resource => resource.kind === 'stylesheet'));
  for (const resource of resources) {
    const url = new URL(resource.url, 'https://homepage.invalid/');
    const versions = url.searchParams.getAll('v');
    assert.equal(versions.length, 1, resource.url + ' has one cache version');
    assert.match(versions[0], /^[a-f0-9]{12}$/, resource.url + ' uses a content hash');
    const expected = createHash('sha256').update(fs.readFileSync(localAsset(resource.url, root, root))).digest('hex').slice(0, 12);
    assert.equal(versions[0], expected, resource.url + ' must be refreshed after its asset changes');
  }
});

test('startup keeps the practice engine and worked-model atlas off the homepage request path', () => {
  const html = source();
  const outsideTemplates = html.replace(/<template\b[^>]*>[\s\S]*?<\/template>/gi, '');
  assert.doesNotMatch(outsideTemplates, /<script\b[^>]*\bsrc=/i);
  const group = id => html.match(new RegExp('<template id="' + id + '"[^>]*>([\\s\\S]*?)</template>'))[1];
  assert.match(group('practice-scripts'), /src\/training\.js/);
  assert.doesNotMatch(group('practice-scripts'), /relational-models|model-view/);
  assert.match(group('reference-scripts'), /relational-models[\s\S]*model-view/);
  const preload = group('hero-preload').match(/href="([^"]+)"/)[1];
  assert.ok(html.includes('src="' + preload + '"'), 'the preloaded engraving matches the version displayed');
});

test('the homepage mounts the player before any tap or visibility event', () => {
  const song = songPage({hash:'', supportsObserver:true});
  assert.equal(song.mounts, 1);
  const html = source();
  assert.match(html, /data-stream="assets\/true-nature-stream\.mp3" preload="metadata"/);
  assert.ok(fs.statSync(path.join(root, 'assets/true-nature-stream.mp3')).size <
            fs.statSync(path.join(root, 'assets/true-nature.mp3')).size);
});

test('first paint has inline styles, a preview, and matching compact and large image hints', () => {
  const html = source();
  const initial = html.replace(/<template\b[^>]*>[\s\S]*?<\/template>/gi, '');
  assert.doesNotMatch(initial, /<link rel="stylesheet"/);
  assert.match(initial, /\.coast-print\s*\{[^}]+data:image\/webp;base64/);
  for (const [width, limit] of [[858, 65000], [1819, 300000]]) {
    const asset = 'assets/coast-' + width + '.webp';
    const data = fs.readFileSync(path.join(root, asset));
    const url = asset + '?v=' + createHash('sha256').update(data).digest('hex').slice(0, 12);
    assert.ok(data.length < limit);
    assert.ok(html.includes('href="' + url + '"'));
    assert.ok(html.includes('src="' + url + '"'));
  }
});
