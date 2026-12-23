'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const checks = import('../scripts/check.mjs');
const root = path.join(__dirname, '..');
const source = () => fs.readFileSync(path.join(root, 'index.html'), 'utf8');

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
  assert.doesNotMatch(home[2].split('<div class="tn-print">')[1].split('</div>')[0], /<(?:a|button)\b|\brole\s*=\s*["'](?:button|link)["']/i);
  assert.doesNotMatch(home[2], /\bonclick\s*=/i);
});

test('practice stays hidden below the open horizon and level choices', async () => {
  const { attributes } = await checks;
  const html = source();
  const home = html.split('<section id="view-practice"')[0];
  assert.doesNotMatch(home, /class="(?:creation-intro|portal-title|universe-tattoo)"|Surrender|Ascend|Awake|DNA of the Universe/i);
  assert.match(home, /<div id="homepage-feature">\s*<aside class="tn-native"[^>]*>[\s\S]*?<\/aside>\s*<div class="tn-print">\s*<img /);
  const levels = html.indexOf('id="stage-path"');
  const practice = [...html.matchAll(/<section\b[^>]*>/gi)].find(match => attributes(match[0]).id === 'view-practice');
  assert.ok(levels > 0 && practice && practice.index > levels);
  assert.ok(Object.hasOwn(attributes(practice[0]), 'hidden'), 'the metronome stays hidden even before app startup');
  assert.doesNotMatch(html, /(?:id="(?:practice-resources|archive-panel|philosophy-panel)"|href="#(?:palace|philosophy)(?:\/|")|src="src\/progress\.js)/);
  const warning = html.match(/<[a-z][^>]*\bid="module-warning"[^>]*>/i);
  assert.ok(warning && Object.hasOwn(attributes(warning[0]), 'hidden'), 'module warning starts hidden');
});

// A fresh HTML response must request fresh assets after a release; otherwise
// old app.js can still look up controls that the new HTML has removed.
test('the installed homepage is versioned with the complete HTML including the linked feature version', () => {
  const release = createHash('sha256').update(source()).digest('hex').slice(0,12);
  const worker = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  assert.equal(worker.match(/const CACHE_NAME = 'poi-app-v\d+-([a-f0-9]{12})';/)?.[1], release,
    'Run preparePracticeHome() in scripts/prepare-homepage.mjs when editing the homepage');
});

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
  const linked = [...outsideTemplates.matchAll(/<script\b[^>]*\bsrc="([^"]+)"[^>]*>/gi)];
  assert.equal(linked.length, 1);
  // Start fetching in the head, but only run once the picture and player
  // are parsed. A deferred script would wait for the whole audio reserve.
  assert.ok(html.indexOf('as="script" href="' + linked[0][1] + '"') > 0);
  assert.ok(html.indexOf('as="script" href="' + linked[0][1] + '"') < html.indexOf('</head>'));
  assert.ok(linked[0].index > outsideTemplates.indexOf('class="tn-message"'));
  assert.ok(linked[0].index < outsideTemplates.indexOf('id="tn-reserve"'));
  assert.match(linked[0][1], /^music-video\/player\.js\?v=[a-f0-9]{12}$/);
  const group = id => html.match(new RegExp('<template id="' + id + '"[^>]*>([\\s\\S]*?)</template>'))[1];
  assert.match(group('practice-scripts'), /src\/training\.js/);
  assert.doesNotMatch(group('practice-scripts'), /relational-models|model-view/);
  assert.match(group('reference-scripts'), /relational-models[\s\S]*model-view/);
  const feature = fs.readFileSync(path.join(root,'music-video/player.js'),'utf8');
  assert.doesNotMatch(feature, /requestAnimationFrame|createElement\(['"](?:video|canvas|audio)/);
});

test('homepage and direct player show the approved coastal print with the low salt-covered rail and one native recording', () => {
  const home = source();
  const direct = fs.readFileSync(path.join(root,'music-video/index.html'),'utf8');
  const folder = path.join(root, 'music-video/assets');
  assert.deepEqual(fs.readdirSync(folder).filter(name=>name!=='.git').sort(), ['coast-2904.webp','true-nature.mp3']);
  const hash = name => createHash('sha256').update(fs.readFileSync(path.join(folder,name))).digest('hex');
  const print = hash('coast-2904.webp');
  assert.equal(print,'abde4aaa4921be052a27645964b44c10f2118d431fb6d0cd1562d6e547964cc1');
  assert.equal(hash('true-nature.mp3'),'dcdc5b483214fed0af8f20035f6f27a4be03a20fed2b9b2dac60b950721bf840');
  for (const html of [home, direct]) {
    const fragment = html.split('<div id="homepage-feature">')[1].split('</aside>').slice(0,2).join('');
    assert.equal((fragment.match(/<audio\b/g)||[]).length, 1);
    assert.equal((fragment.match(/<img\b/g)||[]).length, 1);
    assert.match(fragment, /<audio controls [^>]*src="music-video\/assets\/true-nature\.mp3"/);
    assert.ok(fragment.includes('data-original="music-video/assets/coast-2904.webp?v='+print.slice(0,12)+'"'));
    assert.doesNotMatch(fragment, /<video|<canvas|<track|\.avif|\.m4a|\.m3u8|\.mp4|autoplay/);
    assert.match(fragment, /alt="[^"]*Sea salt rests on a low wooden rail/);
    assert.match(fragment, /aria-label="Play True Nature"/);
    assert.match(fragment, /aria-label="Seek in True Nature"/);
  }
  assert.equal(home.match(/music-video\/player\.js\?v=\w+/)[0], direct.match(/music-video\/player\.js\?v=\w+/)[0]);
});

test('both pages contain the whole 1080-line opening image and a frame-aligned start of the original MP3', () => {
  const mp3 = fs.readFileSync(path.join(root,'music-video/assets/true-nature.mp3'));
  const direct = fs.readFileSync(path.join(root,'music-video/index.html'),'utf8');
  for (const html of [source(), direct]) {
    assert.doesNotMatch(html, /data:image\/webp|tn-defer|coast-preview/);
    const image = html.match(/<img width="2904" height="1080" decoding="sync" src="data:image\/avif;base64,([^"]+)"/);
    const avif = Buffer.from(image[1], 'base64');
    assert.equal(createHash('sha256').update(avif).digest('hex'),
      'efa1ef766e2cbce06ad2cb89bedb2dfb98056ecddf3e29387a75180377ac7467');
    const size = avif.indexOf('ispe');
    assert.ok(size > 0);
    assert.equal(avif.readUInt32BE(size+8),2904);
    assert.equal(avif.readUInt32BE(size+12),1080);
    const clip = html.match(/data-size="(\d+)" data-opening="([^"]+)"/);
    assert.ok(html.indexOf('id="site-song"') < image.index && image.index < clip.index);
    assert.equal(Number(clip[1]), mp3.length);
    const first = Buffer.from(clip[2],'base64');
    assert.equal(first.length,43987);
    assert.deepEqual(first,mp3.subarray(0,first.length));
    assert.equal(mp3.readUInt16BE(first.length) & 0xffe0, 0xffe0);
    assert.ok(avif.length + first.length < 125000);
    const groups = [...html.matchAll(/<span id="tn-part-(\d+)" data-frames="([^"]+)"/g)];
    assert.equal(groups.length, 8);
    assert.ok(groups[0].index > html.indexOf('<script data-online-only src="music-video/player.js'));
    let offset = first.length;
    for (const match of groups) {
      const bytes = Buffer.from(match[2], 'base64');
      assert.equal(Number(match[1]), offset);
      assert.deepEqual(bytes, mp3.subarray(offset, offset + bytes.length));
      offset += bytes.length;
      assert.equal(mp3.readUInt16BE(offset) & 0xffe0, 0xffe0);
    }
    assert.equal(offset, Number(html.match(/data-resume="(\d+)"/)[1]));
    assert.equal(offset, 131155);
  }
});

test('updating an existing release retains the active homepage even when the tab URL lags', async () => {
  const html = source();
  const vm = require('node:vm');
  const sw = fs.readFileSync(path.join(__dirname,'..','sw.js'),'utf8');
  const origin = 'https://www.philosophyofintelligence.life';
  const search = '?refresh=' + require('node:crypto').createHash('sha256').update(html).digest('hex').slice(0,12);
  const handlers = {}, serviceWorker = new EventTarget();
  const boot = html.match(/<script data-online-only>([\s\S]*?poi:refresh-check[\s\S]*?)<\/script>/)[1];
  vm.runInNewContext(boot, {
    location:{search,hash:''}, window:{innerWidth:390,navigator:{}}, navigator:{serviceWorker},
    document:{head:{append(){}}, getElementById:()=>({content:{children:[{},{}]}})}
  });
  let navigations=0, messages=0;
  const tab = {
    url:origin+'/'+search, frameType:'top-level',
    async navigate(){ navigations++; },
    postMessage(data,ports){
      messages++;
      serviceWorker.dispatchEvent(Object.assign(new Event('message'),{data,ports}));
    }
  };
  const self = {
    location:{origin},addEventListener:(type,handler)=>{handlers[type]=handler;},
    clients:{claim:async()=>{},matchAll:async()=>[tab]}
  };
  vm.runInNewContext(sw,{
    self,URL,MessageChannel,setTimeout,clearTimeout,
    caches:{keys:async()=>['poi-app-older'], delete:async()=>true}
  });
  let pending;
  handlers.activate({waitUntil(result){pending=result;}});
  await pending;
  assert.equal(messages,1);
  assert.equal(navigations,0);
});

test('the early picker matches the controller at every task and shape', async () => {
  const {practiceNavigation} = await import('../scripts/prepare-homepage.mjs');
  const html = source();
  const menu = html.match(/<template id="practice-navigation" data-online-only>([\s\S]*?)<\/template>/)[1];
  assert.equal(menu, '<div data-practice-surface>'+practiceNavigation()+'</div>');
  assert.equal(menu.match(/data-pick-shape=/g).length,14);
  assert.equal(menu.match(/data-exercise=/g).length,5);
  assert.doesNotMatch(menu, /id="form-geometry-/, 'the exercise can reuse the SVG numbering');
  assert.doesNotMatch(menu, /<img|<script|<link/, 'no additional request before the first choice');
});

test('online practice bundles stay in sync with the individual offline sources', async () => {
  const { practiceBundles } = await import('../scripts/prepare-homepage.mjs');
  const bundles = practiceBundles(source());
  assert.deepEqual([...bundles.keys()], ['src/entry-base.css', 'src/entry-practice.css', 'src/entry-core.js']);
  const packed = source().match(/<template id="packed-practice"[^>]*>([\s\S]*?)<\/template>/)[1];
  for (const [name, bytes] of bundles) {
    assert.equal(fs.readFileSync(path.join(root, name), 'utf8') === bytes, true, name);
    const hash = createHash('sha256').update(bytes).digest('hex').slice(0, 12);
    assert.ok(packed.includes(name + '?v=' + hash), name);
  }
});
