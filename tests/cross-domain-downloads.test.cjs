'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const page=fs.readFileSync(path.join(__dirname,'../emergent-imagination/cross-domain.html'),'utf8');
const script=page.split('<script id="download-actions">')[1].split('</script>')[0];
function menu(fetch){
  const label={},status={},blobs=[],revoked=[],downloads=[];
  const events={addEventListener(name,fn){this[name]=fn}};
  const html={...events,href:'Cross-domain-Worlds.html',querySelector:()=>label,
    setAttribute(){},removeAttribute(){},click(){
      let prevented=false;
      const done=this.listener({preventDefault(){prevented=true}});
      if(!prevented)downloads.push(this.href);
      return done;
    },addEventListener(name,fn){this.listener=fn}};
  const elements={'game-html':html,'download-status':status,'game-zip':{href:'Cross-domain-Worlds.zip'}};
  const env={...events,navigator:{},fetch,AbortController,Blob,setTimeout:()=>1,clearTimeout(){},
    URL:{createObjectURL(file){blobs.push(file);return 'blob:ready'},revokeObjectURL(s){revoked.push(s)}},
    document:{...events,getElementById:id=>elements[id]||{},querySelector:()=>({querySelector:()=>({...events})})}};
  env.window=env;
  vm.runInNewContext(script,env);
  return {html,label,status,downloads,blobs,revoked,env};
}
const fixture='<title>Cross-domain Worlds · Offline</title>\n<body>Game</body>\n</html>\n';
const response=body=>new Response(body,{headers:{'Content-Type':'text/html; charset=utf-8'}});
test('HTML is fetched only on demand and a second Save tap reuses the complete file',async()=>{
  let calls=0;
  const m=menu(async(path,options)=>{
    calls++;assert.equal(path,'Cross-domain-Worlds.html');assert.equal(options.mode,'same-origin');
    return response(fixture);
  });
  assert.equal(calls,0);
  await Promise.all([m.html.click(),m.html.click()]);
  assert.equal(m.label.textContent,'Save HTML');
  assert.equal(await m.blobs[0].text(),fixture);
  assert.deepEqual(m.downloads,['blob:ready']);
  await m.html.click();
  assert.equal(calls,1);assert.equal(m.downloads.length,2);
  m.env.pagehide();
  assert.deepEqual(m.revoked,['blob:ready']);assert.equal(m.html.href,'Cross-domain-Worlds.html');
});
test('Failed and incomplete HTML transfers stay retryable with a ZIP fallback',async()=>{
  const replies=[new Response('',{status:503}),response('<html>Wrong page</html>'),response(fixture.slice(0,-10)),response(fixture)];
  const m=menu(async()=>replies.shift());
  for(let i=0;i<3;i++){
    await m.html.click();
    assert.equal(m.downloads.length,0);assert.match(m.status.textContent,/ZIP/);
    assert.equal(m.label.textContent,'Retry HTML');
  }
  await m.html.click();assert.equal(m.downloads.length,1);
});
test('Navigation cancels a pending HTML transfer and cannot trigger a stale download',async()=>{
  let signal;
  const m=menu(async(_,options)=>{signal=options.signal;return response(fixture)});
  const pending=m.html.click();
  m.env.pagehide();await pending;
  assert.ok(signal.aborted);assert.equal(m.downloads.length,0);assert.equal(m.blobs.length,0);
});

test('Android offers the app first and retains both offline browser options',async()=>{
  const group={querySelector:s=>s==='details'?{addEventListener(){}}:primary};
  const primary={setAttribute(){}},copy=[],label={};
  const ids={'download-url':{setAttribute(){}},'download-status':{},'copy-game':{},
    'download-label':label,'game-apk':{href:'Cross-domain-Worlds.apk?v=pentagon14',download:'Cross-domain-Worlds.apk'},
    'game-html':{querySelector:()=>({})}};
  const env={navigator:{userAgent:'Android 15',clipboard:{writeText:s=>copy.push(s)}},
    document:{querySelector:()=>group,getElementById:id=>ids[id]||{},addEventListener(){}}};
  env.window=env;
  vm.runInNewContext(script,env);
  assert.equal(label.textContent,'Android APK');
  assert.equal(primary.download,'Cross-domain-Worlds.apk');
  assert.ok(page.includes('href="'+primary.href+'"'));
  await ids['copy-game'].onclick();
  assert.deepEqual(copy,[primary.href]);
  for(const ext of ['apk','html','zip'])assert.ok(page.includes('download="Cross-domain-Worlds.'+ext+'"'));
});
