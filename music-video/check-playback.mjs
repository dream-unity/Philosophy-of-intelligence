// Exercise the published HTML, rather than a mock player, with a temporary
// loopback-only server and a fresh Chrome profile. Node 22+, no packages.
import {createServer} from 'node:http';
import {spawn} from 'node:child_process';
import {readFileSync, mkdtempSync} from 'node:fs';
import {rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join, extname} from 'node:path';
import {once} from 'node:events';

async function check() {
  const get = s => document.querySelector(s);
  const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
  async function until(fn, name) {
    for (let i=0; i<180; i++) {
      if (fn()) return;
      await delay(50);
    }
    throw new Error(name);
  }
  if (document.readyState === 'loading')
    await new Promise(resolve => document.addEventListener('DOMContentLoaded', resolve));
  const audio = get('#site-song'), play = get('.tn-start'), picture = get('.tn-print img');
  if (!play || !audio || !picture) throw Error('Controls unavailable');
  await until(() => !play.parentElement.hidden && !play.closest('aside').hidden, 'Controls startup');
  const hold = location.search === '?hold';
  const fullSize = () => picture.complete && picture.naturalWidth === 2904 && picture.naturalHeight === 1080;
  if (hold) {
    await until(fullSize, 'Initial 1080-line image');
    if (!picture.currentSrc.startsWith('data:image/avif;')) throw Error('Opening image missing');
  }
  play.click();
  await until(() => audio.currentTime > .5 && !audio.paused, 'Audio start');
  if (hold) {
    await until(() => audio.currentTime > 5.5 && !audio.paused, 'Audio reserve');
    await fetch('/release');
    await until(() => audio.currentTime > 6.5 && !audio.paused, 'Reserve handoff');
  }
  await until(() => fullSize() && picture.currentSrc.endsWith(picture.dataset.original), 'Original print');
  await until(() => audio.currentTime > 2.4 && !audio.paused, 'Continued original audio');
  const rect = picture.getBoundingClientRect();
  if (rect.left < -1 || rect.right > innerWidth+1 || !rect.width ||
      Math.abs(rect.height - rect.width * 1080 / 2904) > 1) throw Error('Cropped picture');
  if (get('#homepage-feature video, #homepage-feature canvas, #homepage-feature track')) throw Error('Unexpected visual layer');
  play.click();
  await until(() => audio.paused, 'Pause');
  const slider = get('.tn-seek input');
  slider.value = 200;
  for (const name of ['input','change']) slider.dispatchEvent(new Event(name,{bubbles:true}));
  await until(() => !audio.seeking && Math.abs(audio.currentTime-200)<.2,'Seek');
  play.click();
  await until(() => audio.currentTime>200.4, 'Resume');
  play.click();
  for (const link of document.querySelectorAll('a[data-level]')) {
    link.click();
    await until(() => !get('#view-practice').hidden && get('#view-practice [data-pick-shape]'), link.dataset.level);
    location.hash = 'stage-path';
    await until(() => !get('#view-journey').hidden, 'Return');
  }
  if (audio !== get('#site-song') || document.querySelectorAll('audio#site-song').length !== 1)
    throw Error('Audio element was replaced');
  if (performance.getEntriesByType('resource').some(r=>/\.(mp4|avif|vtt|m4s|m3u8)(?:\?|$)/.test(r.name)))
    throw Error('Unexpected media request');
}
const types = {'.html':'text/html', '.css':'text/css','.js':'text/javascript','.svg':'image/svg+xml',
  '.mp3':'audio/mpeg','.webp':'image/webp','.webmanifest':'application/manifest+json','.png':'image/png'};
async function run(width, route) {
  const profile = mkdtempSync(join(tmpdir(),'still-check-'));
  let chrome, timer, done, fail;
  let printRequests = 0;
  let firstRanges = 0;
  const lateScript = route.includes('?late-script');
  const result = new Promise((resolve, reject) => {done=resolve; fail=reject;});
  let unblock;
  const held = new Promise(resolve => { unblock = resolve; });
  if (!route.includes('?hold') && !lateScript) unblock();
  const server = createServer(async (req,res) => {
    const url = new URL(req.url,'http://localhost');
    if (url.pathname === '/release') {
      unblock();
      return res.end('OK');
    }
    if (url.pathname==='/result') {
      res.end('OK');
      if (url.searchParams.has('error')) fail(Error(url.searchParams.get('error')));
      else done();
      return;
    }
    const name = url.pathname.slice(1) + (url.pathname.endsWith('/')?'index.html':'');
    if (name.endsWith('/coast-2904.webp')) printRequests++;
    // Simulate a late media server. The first whole image and the opening
    // of the recording must work before either server response arrives.
    if (name.endsWith('.mp3') && req.headers.range === 'bytes=131155-262143') {
      firstRanges++;
      if (lateScript) unblock();
    }
    // Withhold the controls until the page has requested the continuation.
    // The player must adopt that request, even if it has already completed.
    if (lateScript && name.endsWith('/player.js')) await held;
    if (!lateScript && (name.endsWith('.mp3') || name.endsWith('.webp'))) await held;
    if (!/^(?:index\.html|icon\.svg|manifest\.webmanifest|styles\.css|(?:src|music-video|assets)\/[a-z0-9.\/-]+)$/i.test(name)
        || name.includes('..') || !types[extname(name)]) return res.writeHead(404).end();
    let bytes;
    try { bytes = readFileSync(new URL('../'+name, import.meta.url)); }
    catch { return res.writeHead(404).end(); }
    if (name.endsWith('index.html')) {
      bytes=Buffer.from(bytes.toString().replace('</body>',()=>`<script>
        (${check.toString()})().then(()=>fetch('/result'),e=>fetch('/result?error='+encodeURIComponent(e.message)));
      </script></body>`));
    }
    res.setHeader('Content-Type',types[extname(name)]);
    res.setHeader('Accept-Ranges','bytes');
    const range = req.headers.range?.match(/^bytes=(\d+)-(\d*)$/);
    if (range) {
      const from=Number(range[1]), to=range[2]?Math.min(+range[2],bytes.length-1):bytes.length-1;
      if(from>to) return res.writeHead(416).end();
      res.setHeader('Content-Range', 'bytes '+from+'-'+to+'/'+bytes.length);
      res.statusCode=206;
      bytes=bytes.subarray(from,to+1);
    }
    res.setHeader('Content-Length',bytes.length);
    res.end(bytes);
  });
  try {
    server.listen(0,'127.0.0.1');
    await once(server,'listening');
    chrome=spawn(process.env.CHROME_BIN || 'google-chrome',['--headless','--no-sandbox','--disable-dev-shm-usage',
      '--autoplay-policy=no-user-gesture-required','--no-first-run','--user-data-dir='+profile,
      '--window-size='+width+',800','http://127.0.0.1:'+server.address().port+route],{stdio:'ignore'});
    chrome.on('error',fail);
    chrome.on('exit',code=>fail(Error('Unexpected Chrome exit '+code)));
    timer=setTimeout(()=>fail(Error('Playback timed out')),45000);
    await result;
    if (printRequests !== 1) throw Error('Expected one print request, got ' + printRequests);
    if (lateScript && firstRanges !== 1) throw Error('Expected one continuation, got ' + firstRanges);
    console.log('Passed playback at',width,route);
  } finally {
    unblock();
    clearTimeout(timer);
    server.close();server.closeAllConnections();
    if (chrome?.pid && chrome.exitCode===null) { const exit=once(chrome,'exit'); chrome.kill(); await exit; }
    await rm(profile,{recursive:true,force:true,maxRetries:6,retryDelay:200});
  }
}
await run(390,'/?hold');
await run(1024,'/?late-script');
await run(1440,'/');
await run(1280,'/music-video/');
