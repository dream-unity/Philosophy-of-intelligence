// Smoke-test real MP3 and H.264 decoding in Chrome without installing packages.
// Serve the homepage on loopback only. Nothing is added to the deployed page.
import {createServer} from 'node:http';
import {spawn} from 'node:child_process';
import {readFileSync,mkdtempSync} from 'node:fs';
import {rm} from 'node:fs/promises';
import {setTimeout as delay} from 'node:timers/promises';
import {tmpdir} from 'node:os';
import {join,extname} from 'node:path';
import {once} from 'node:events';

async function exercise() {
  const el=s=>document.querySelector(s);
  const audio=el('#site-song'), play=el('.nature-play'), slider=el('.nature-track input');
  const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
  const until=async (fn,label)=>{
    for(let i=0;i<220;i++){ if(fn())return; await wait(50); }
    const v=el('video');
    throw Error([label,audio?.currentTime,audio?.readyState,v?.currentTime,v?.readyState,
      v?.error?.message,el('.nature-error')?.textContent].join(' '));
  };
  const click=()=>{
    const r=play.getBoundingClientRect();
    const hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);
    if (!hit || !play.contains(hit)) throw Error('Playback target covered');
    hit.dispatchEvent(new MouseEvent('click',{bubbles:true}));
  };
  play.scrollIntoView({block:'center'});
  const start=performance.now();
  click();
  await until(()=>audio.currentTime>0,'Start audio');
  const firstAudio=Math.round(performance.now()-start);
  const sync=()=>v.readyState>=2&&!v.seeking&&Math.abs(v.currentTime-audio.currentTime)<.5;
  await until(()=>el('video')?.currentTime>0,'First moving frame');
  const v=el('video'),firstMotion=Math.round(performance.now()-start);
  await until(()=>audio.currentTime>3&&sync()&&!v.paused,'First boundary');
  const jump=t=>{
    slider.value=t;
    slider.dispatchEvent(new Event('input',{bubbles:true}));
    slider.dispatchEvent(new Event('change',{bubbles:true}));
  };
  jump(22.8);
  await until(()=>audio.currentTime>24.5&&sync()&&!v.paused,'Old handoff point');
  click();
  await until(()=>audio.paused&&v.paused,'Pause');
  jump(114);
  await until(()=>Math.abs(audio.currentTime-114)<.1&&sync(),'Paused seek');
  click();
  await until(()=>audio.currentTime>114.6&&sync()&&!v.paused,'Resume');
  jump(26);
  await wait(30);
  jump(269);
  await until(()=>audio.currentTime>269.6&&sync()&&!v.paused,'Scrub through film');
  if(el('video')!==v||document.querySelectorAll('video').length!==1)throw Error('Decoder replaced');
  const quality=v.getVideoPlaybackQuality();
  click();
  await until(()=>audio.paused&&v.paused,'Second pause');
  for (const link of document.querySelectorAll('a[data-level]')) {
    link.click();
    await until(()=>!el('#view-practice').hidden&&el('#view-practice [data-pick-shape]'),'Open '+link.dataset.level);
    location.hash='stage-path';
    await until(()=>!el('#view-journey').hidden,'Return to levels');
  }
  return {width:innerWidth,firstAudio,firstMotion,frames:quality.totalVideoFrames,dropped:quality.droppedVideoFrames};
}

const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp',
  '.svg':'image/svg+xml','.mp3':'audio/mpeg','.m4s':'video/mp4','.mp4':'video/mp4','.webmanifest':'application/manifest+json'};
async function check(width){
  const profile=mkdtempSync(join(tmpdir(),'poi-chrome-'));
  let finish,fail,timer,chrome;
  const result=new Promise((resolve,reject)=>{finish=resolve;fail=reject});
  const server=createServer((req,res)=>{
    const path=new URL(req.url,'http://localhost').pathname;
    if(path==='/report'){
      const data=new URL(req.url,'http://localhost').searchParams;
      res.end('OK');
      if(data.has('error')) fail(Error(data.get('error')));
      else finish(data.get('result'));
      return;
    }
    const file=path==='/'?'index.html':path.slice(1);
    if(!/^(?:assets\/|src\/|index\.html$|styles\.css$|icon\.svg$|manifest\.webmanifest$)/.test(file) ||
       !/^[a-z0-9._/-]+$/i.test(file)||file.includes('..'))return res.writeHead(404).end();
    let bytes;
    try{bytes=readFileSync(new URL('../'+file,import.meta.url))}catch{return res.writeHead(404).end()}
    if(file==='index.html') bytes=Buffer.from(bytes.toString().replace('</body>',()=>`<script>
      (${exercise.toString()})().then(
        result=>fetch('/report?result='+encodeURIComponent(JSON.stringify(result))),
        error=>fetch('/report?error='+encodeURIComponent(error.message+' '+error.stack))
      );</script></body>`));
    res.setHeader('Content-Type',mime[extname(file)]||'application/octet-stream');
    const range=req.headers.range?.match(/^bytes=(\d+)-(\d*)$/);
    if(range){
      const a=+range[1],b=Math.min(bytes.length-1,+range[2]||bytes.length-1);
      res.statusCode=206;
      res.setHeader('Content-Range','bytes '+a+'-'+b+'/'+bytes.length);
      bytes=bytes.subarray(a,b+1);
    }
    res.setHeader('Accept-Ranges','bytes');
    res.setHeader('Content-Length',bytes.length);
    res.end(bytes);
  });
  try {
    server.listen(0,'127.0.0.1');
    await once(server,'listening');
    const url='http://127.0.0.1:'+server.address().port+'/';
    chrome=spawn(process.env.CHROME_BIN||'google-chrome',['--headless','--no-sandbox','--disable-dev-shm-usage',
      '--user-data-dir='+profile,'--no-first-run','--autoplay-policy=no-user-gesture-required',
      '--window-size='+width+',900',url],{stdio:'ignore'});
    chrome.on('error',fail);
    chrome.on('exit',code=>fail(Error('Chrome exited '+code)));
    timer=setTimeout(()=>fail(Error('Playback timed out')),60000);
    console.log('Chrome playback',await result);
  } finally {
    clearTimeout(timer);
    server.close();server.closeAllConnections();
    if(chrome?.pid && chrome.exitCode===null){const done=once(chrome,'exit');chrome.kill();await done}
    // Chrome helpers may finish writing the profile after the parent exits.
    // Re-list it on each attempt so newly written files are also removed.
    for (let attempt=1; ; attempt++) {
      await delay(attempt * 200);
      try { await rm(profile,{recursive:true,force:true});break; }
      catch (e) {
        if (!['ENOTEMPTY','EBUSY','EPERM'].includes(e.code) || attempt===8) throw e;
      }
    }
  }
}
for(const width of [390,1280])await check(width);
