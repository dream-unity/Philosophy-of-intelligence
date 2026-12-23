'use strict';
(() => {
const P=window.ImaginationPrompts, BANK=window.IMAGINATION_AUDIO;
const app=document.querySelector('#app'), toastEl=document.querySelector('#toast');
const MIN=90,MAX=160,KEY='poi.emergent-imagination.v2';
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const times=[0,...Array.from({length:298},(_,i)=>i+3)];
const prettyTime=s=>s===0?'Untimed':s<60?s+' seconds':Math.floor(s/60)+' min'+(s%60?' '+s%60+' s':'');
const defaultPrefs={level:90,sessionMinutes:30,trialsPerRound:10,minutes:1,seconds:120,voice:'heart',rate:1,gap:-1,hide:false};
function blank(){return{version:2,conceptDeck:true,prefs:{...defaultPrefs},decks:{},history:[],lastSession:null}}
function read(){
 try{let d=JSON.parse(localStorage.getItem(KEY));if(d?.version===2&&d.prefs&&d.decks&&Array.isArray(d.history)){
  if(!d.conceptDeck){d.decks={};d.conceptDeck=true;d.prefs.level=90}
  d.prefs={...defaultPrefs,...d.prefs};
  d.prefs.level=P.LEVELS.some(l=>l.level===+d.prefs.level)?+d.prefs.level:90;
  if(!Number.isSafeInteger(d.prefs.trialsPerRound)||d.prefs.trialsPerRound<1)d.prefs.trialsPerRound=defaultPrefs.trialsPerRound;
  if(!Number.isInteger(d.prefs.minutes)||d.prefs.minutes<1||d.prefs.minutes>30)d.prefs.minutes=1;
  if(!Number.isInteger(d.prefs.sessionMinutes)||d.prefs.sessionMinutes<0||d.prefs.sessionMinutes>240)d.prefs.sessionMinutes=30;
  d.prefs.seconds=times.includes(+d.prefs.seconds)?+d.prefs.seconds:120;
  if(!Number.isInteger(d.prefs.gap)||d.prefs.gap< -1||d.prefs.gap>3000)d.prefs.gap=-1;
  d.prefs.rate=clamp(+d.prefs.rate||1,.6,1.8);
  if(!['heart','emma','device','off'].includes(d.prefs.voice))d.prefs.voice='heart';
  return d;
 }}catch(_){}
 return blank()
}
let data=read(),stage='setup',session=null,challenge=null,startedAt=0,thinkingMs=0,remaining=0,clockStart=null,timer=null,paused=false,replaying=false,replays=0,notice='',toastTimer=null,showPrompt=false;
let settingsTimer;
function save(){clearTimeout(settingsTimer);try{localStorage.setItem(KEY,JSON.stringify(data))}catch(e){toast('Progress could not be saved on this device.')}} 
function toast(msg){clearTimeout(toastTimer);toastEl.textContent=msg;toastEl.classList.add('visible');toastTimer=setTimeout(()=>toastEl.classList.remove('visible'),3500)}
const randomSeed=()=> (window.crypto?.getRandomValues?window.crypto.getRandomValues(new Uint32Array(1))[0]:Math.floor(Math.random()*4294967296))>>>0;
function deckFor(level){let d=data.decks[level];if(!d||!Number.isInteger(d.cursor)||d.cursor<0||d.cursor>1000||!Number.isInteger(d.seed))d=data.decks[level]={seed:level===90?Math.floor(randomSeed()/1000)*1000:randomSeed(),cursor:0,cycle:1};return d}
function draw(level){let d=deckFor(level);if(d.cursor===1000){d.seed=randomSeed();d.cursor=0;d.cycle=(d.cycle||1)+1}let p=P.make(level,P.order(d.seed,d.cursor++));save();return p}
function label(n){return 'Level '+(1+(n-MIN)/5)+' · '+n}
function levelName(level){return P.LEVELS.find(l=>l.level===level)?.name||''}
function header(){
 const position=session.results.length+1,total=data.prefs.trialsPerRound;
 return '<div class="meta-row"><span class="level-tag">'+label(session.level)+' · '+esc(levelName(session.level))+'</span>'+
  '<div class="progress"><progress aria-label="Trial in round" value="'+position+'" max="'+total+'"></progress>'+
  '<span class="small">'+position+' / '+total+'</span></div></div>'
}
const btn=(action,label,cls='',disabled=false)=>'<button type="button" data-action="'+action+'" class="'+cls+'" '+(disabled?'disabled':'')+'>'+label+'</button>';
const checked=x=>x?' checked':'';
function examplesHTML(level){
 const stories=window.ImaginationExamples?.[level.level];
 if(!stories)return '<p>Examples could not load. Reload the page to try again.</p>';
 const hint=level.pattern.includes(' ')?'Listen for the pauses between groups of words. Imagine how the groups fit together.':'Imagine the words in the order you hear them.';
 const rows=stories.map((story,i)=>{
  const prompt=P.make(level.level,i);
  return '<details class="example"'+(i===0?' open':'')+'><summary><span>'+String(i+1).padStart(2,'0')+'</span> '+esc(prompt.text)+'</summary><p>'+esc(story)+'</p><button class="small-btn" type="button" data-action="hear-example" data-index="'+i+'" '+(data.prefs.voice==='off'?'disabled':'')+'>Hear prompt</button></details>'
 }).join('');
 return '<h3>'+esc(level.name)+'</h3><p>'+esc(level.rule)+'</p><p class="small">'+hint+' Each example shows one possible story. You invent your own.</p>'+btn('show-examples','Expand all','small-btn')+rows
}
function durationLabel(p){
 const interval=p.trialsPerRound===1?'each trial':'every '+p.trialsPerRound+' trials';
 return (p.sessionMinutes?duration(p.sessionMinutes):'Until I stop')+' · '+duration(p.minutes)+' of Imagi Loci '+interval
}
function timingFields(p){
 return '<div class="round-settings">'+
  '<div class="field"><label for="sessionMinutes">Session duration</label><select id="sessionMinutes">'+
  Array.from({length:241},(_,i)=>'<option value="'+i+'" '+(p.sessionMinutes===i?'selected':'')+'>'+(i?duration(i):'Until I stop')+'</option>').join('')+'</select></div>'+
  '<div class="field"><label for="trialsPerRound">Imagi Loci after set trials</label>'+
  '<input type="number" id="trialsPerRound" inputmode="numeric" min="1" step="1" max="9007199254740991" required value="'+p.trialsPerRound+'" aria-describedby="session-help"></div>'+
  '<div class="field"><label for="minutes">Imagi Loci duration</label><select id="minutes">'+
  Array.from({length:30},(_,i)=>'<option value="'+(i+1)+'" '+(p.minutes===i+1?'selected':'')+'>'+duration(i+1)+'</option>').join('')+'</select></div></div>'+
  '<p id="session-help" class="small" aria-live="polite">'+sessionHelp(p)+'</p>'
}
function sessionHelp(p){
 return p.sessionMinutes&&p.sessionMinutes*60<=p.seconds*p.trialsPerRound?
  'The session may end before Imagi Loci. Allow time for all the trials and your recall exercise.':
  'Session time includes narration, thinking and Imagi Loci. The session ends when time runs out, even mid-round.'
}
function settingsHTML(){
 let p=data.prefs,L=P.LEVELS.find(l=>l.level===p.level),used=deckFor(p.level).cursor,latest=data.history.slice(-5).reverse();
 return '<section><h1>Narrative <em>Worlds</em></h1><p class="lead">Weave the words into one unfolding story. After each round, place the lessons along a familiar route.</p><div class="panel stack"><div class="quick-start"><span class="small" id="narrativeSummary">'+durationLabel(p)+'</span>'+btn('quick-start','Start session','primary')+'</div><div class="grid2"><div class="field"><label for="level">Starting level</label><select id="level">'+P.LEVELS.map(l=>'<option value="'+l.level+'" '+(l.level===p.level?'selected':'')+'>Level '+(1+(l.level-MIN)/5)+' · '+l.level+' — '+esc(l.name)+'</option>').join('')+'</select><span id="deckInfo" class="small">'+used+' / 1,000 prompts explored at '+label(p.level)+'</span></div><div class="field"><label for="seconds">Time between trials</label><select id="seconds">'+times.map(s=>'<option value="'+s+'" '+(s===p.seconds?'selected':'')+'>'+prettyTime(s)+'</option>').join('')+'</select><div class="quick-times" aria-label="Quick intervals">'+[3,10,30,60,120].map(t=>'<button type="button" data-seconds="'+t+'">'+(t<60?t+'s':t/60+'m')+'</button>').join('')+'</div><span class="small">The countdown starts when narration ends.</span></div></div><div class="rule-panel"><p id="rule" class="small">'+esc(L.rule)+'</p>'+btn('hear-rule','Hear level rule','small-btn',p.voice==='off')+'</div><details class="instructions"><summary>How to play <span id="example-count">10 examples · '+label(p.level)+'</span></summary><div id="examples">'+examplesHTML(L)+'</div><p class="small">You’ll hear the rule the first time you play each level from 100 onwards. Each trial timer starts after the last word. The session clock starts with the first prompt. Pause stops both clocks. Back ends play and saves completed trials.</p></details><div class="grid2"><div class="field"><label for="voice">Narration</label><select id="voice"><option value="heart" '+(p.voice==='heart'?'selected':'')+'>Heart · American English</option><option value="emma" '+(p.voice==='emma'?'selected':'')+'>Emma · British English</option><option value="device" '+(p.voice==='device'?'selected':'')+'>Device voice</option><option value="off" '+(p.voice==='off'?'selected':'')+'>Text only</option></select><span class="small">Built-in narration covers all 15,000 prompts.</span></div><div class="field"><label for="rate">Voice speed <span id="rateLabel" class="small">'+p.rate.toFixed(2)+'×</span></label><input id="rate" type="range" min="0.6" max="1.8" step=".05" value="'+p.rate+'"><label for="gap">Time between words</label><select id="gap">'+[-1,0,25,50,75,100,125,150,200,250,300,400,500,750,1000,1500,2000,2500,3000].map(g=>'<option value="'+g+'" '+(g===p.gap?'selected':'')+'>'+(g===-1?'Original spacing':g===0?'No added pause':g/1000+' seconds')+'</option>').join('')+'</select><span class="small">Choose a shorter pause without speeding up the voice.</span>'+btn('test-audio','Preview level','small-btn')+'</div></div>'+
  timingFields(p)+
  '<div class="check-row"><div><label for="hide"><strong>Eyes-free imagination</strong></label><p class="small">Conceal the prompt while you think. You can reveal it anytime.</p></div><input id="hide" type="checkbox"'+checked(p.hide)+'></div><div id="setupNotice" '+(notice?'class="notice"':'')+'>'+esc(notice)+'</div>'+btn('start','Begin imagination','primary full')+'<p class="small">Each round ends with Imagi Loci. Rounds repeat at the same level.</p></div></section><section class="panel"><h3>Imagi Loci</h3><p class="small">Recall the lessons in your stories and place each one along a familiar route. The countdown starts after the spoken prompt. The next round starts automatically. With untimed trials, tap Next trial when you are ready.</p><p class="privacy">Difficulty labels are inspired by IQ. No score is assigned.</p><details><summary>Training history ('+data.history.length+' sessions)</summary>'+(latest.length?latest.map(h=>'<div class="history-entry"><strong>'+(h.results[0]?.id?.startsWith('EI3-')?label(h.level):'Previous deck '+h.level)+' · '+(h.mode==='Imagi Loci'?h.results.length+' trials · '+(h.rounds??1)+' Imagi Loci':h.passed+' / '+h.results.length+' fulfilled')+'</strong><div class="small">'+esc(new Date(h.ended).toLocaleString())+' · '+esc(h.mode)+'</div><details><summary>Challenges</summary>'+h.results.map(r=>'<div class="history-entry"><strong>'+esc(r.id)+'</strong><p class="small">'+esc(r.prompt)+'</p><p class="small">'+(h.mode==='Imagi Loci'?'Practice':(r.pass?'All criteria met':'Needs review')+' · '+esc(r.source))+(r.replays?' · '+r.replays+' replays':'')+'</p>'+(r.story?'<p class="story-text">'+esc(r.story)+'</p>':'')+'</div>').join('')+'</details></div>').join(''):'<p class="small">Your completed sessions appear here.</p>')+'<div class="actions">'+btn('export','Export history','small-btn',!data.history.length)+btn('reset','Reset Narrative Worlds','small-btn danger')+'</div></details></section>'
}
function promptCard(){
 if(data.prefs.hide&&stage==='think'&&!showPrompt)return '<div class="challenge-card hidden-prompt"><strong>Close your eyes.</strong><span>Construct the entire story in your imagination.</span>'+btn('reveal','Reveal prompt','small-btn')+'</div>';
 return '<div class="challenge-card" aria-label="Imagination challenge"><p class="challenge-core">'+challenge.lines.map(line=>'<span>'+esc(line)+'</span>').join(' ')+'</p>'+(data.prefs.hide&&stage==='think'?btn('reveal','Conceal prompt','subtle small-btn'):'')+'</div>'
}
function challengeHTML(){
 let title=stage==='listen'?(replaying?'Replay':'Listen to the challenge'):paused?'Paused':'Imagine your story';
 let caption=stage==='listen'?'The timer waits until narration is finished.':paused?'Resume when you are ready.':'Let the story unfold.';
 return '<section>'+header()+'<h2>'+title+'</h2><p class="small" style="margin-top:8px">'+caption+'</p>'+promptCard()+'<details><summary>Level instructions</summary><p>'+esc(challenge.rule)+'</p></details><div class="panel"><div class="timer-line"><div><div class="status">'+(stage==='listen'?'Listening':paused?'Paused':'Thinking')+'</div><div class="small">'+(data.prefs.seconds?'Time remaining':'No time limit')+'</div></div><div id="timer" class="timer" role="timer">'+(data.prefs.seconds?formatTime(remaining):'∞')+'</div></div><div class="timer-track" '+(!data.prefs.seconds?'hidden':'')+'><span id="timerBar"></span></div>'+(notice?'<p class="notice" style="margin-top:13px">'+esc(notice)+'</p>':'')+'<div class="actions">'+(stage==='listen'?btn('manual-think','Begin thinking','primary'):btn('capture',session.results.length+1===data.prefs.trialsPerRound?'Begin Imagi Loci':'Next trial','primary'))+btn('sound',data.prefs.voice==='off'?'Turn on voice':stage==='listen'?'Restart voice':'Replay · R')+(stage==='think'?btn('pause',paused?'Resume':'Pause'):'')+btn('skip','Skip challenge','subtle')+'</div></div><div class="actions">'+btn('exit','End session','subtle small-btn')+'<span class="small">Challenge '+esc(challenge.id)+'</span></div></section>'
}
function render(){
 app.setAttribute('aria-busy','false');
 const back=stage==='setup'?'<a class="back-link" href="./">‹ Back to worlds</a>':btn('back','‹ Back to settings','small-btn');
 const status=active()?'<span class="small">Round '+(run.rounds+1)+' · <span id="sessionTime">'+sessionLabel()+'</span></span>':'';
 app.innerHTML='<nav class="session-nav">'+back+status+'</nav>'+(stage==='done'?summaryHTML():stage==='setup'?settingsHTML():stage==='intro'?introHTML():stage==='listen'||stage==='think'?challengeHTML():lociHTML());
}
function formatTime(ms){let n=Math.max(0,Math.ceil(ms/1000));return String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0')}
function readPrefs(){
 if(stage!=='setup')return;
 const $=id=>document.getElementById(id);
 if(!$('level'))return;
 const count=$('trialsPerRound'),valid=count.validity.valid;
 const trialsPerRound=valid?count.valueAsNumber:data.prefs.trialsPerRound;
 data.prefs={trialsPerRound,level:+$('level').value,sessionMinutes:+$('sessionMinutes').value,minutes:+$('minutes').value,seconds:+$('seconds').value,voice:$('voice').value,gap:+$('gap').value,rate:+$('rate').value,hide:$('hide').checked,};
 $('narrativeSummary').textContent=valid?durationLabel(data.prefs):'Check trial count';
 $('session-help').textContent=valid?sessionHelp(data.prefs):'Enter a whole number of trials, starting at 1.';
 $('session-help').classList.toggle('alert',!valid);
 clearTimeout(settingsTimer);settingsTimer=setTimeout(save,180)
}
function stopClock(){if(timer){clearInterval(timer);timer=null}if(clockStart!==null){const elapsed=Math.max(0,performance.now()-clockStart);thinkingMs+=elapsed;if(data.prefs.seconds||stage==='loci')remaining=Math.max(0,remaining-elapsed);clockStart=null}}
function updateTimer(){
 if(checkSession())return;
 const limit=stage==='loci'?(data.prefs.minutes*60000):data.prefs.seconds*1000;
 if(!limit)return;
 const ms=Math.max(0,remaining-(clockStart===null?0:performance.now()-clockStart));
 const counter=document.querySelector('#timer'),formatted=formatTime(ms);
 if(counter.textContent!==formatted)counter.textContent=formatted;
 document.querySelector('#timerBar').style.transform='scaleX('+Math.min(1,ms/limit)+')';
 if(!paused&&clockStart!==null&&ms===0){if(stage==='loci')finishMinute();else if(stage==='think')capture()}
}
function resumeClock(){stopClock();paused=false;clockStart=performance.now();timer=setInterval(updateTimer,100);updateTimer()}
function cue(){
 try{
  if(output?.state!=='running')return;
  const ac=output,o=ac.createOscillator(),g=ac.createGain();
  o.frequency.value=510;g.gain.setValueAtTime(.06,ac.currentTime);g.gain.exponentialRampToValueAtTime(.001,ac.currentTime+.15);
  o.connect(g);g.connect(ac.destination);o.start();o.stop(ac.currentTime+.16);
  o.onended=()=>{o.disconnect();g.disconnect()}
 }catch{}
}
let audio=null,audioToken=0,poll=null;
let gapTimer,clipURL,watchdog,output,sourceNode;
const buffers=new Map();
function enableSound(){
 try{
  const AC=window.AudioContext||window.webkitAudioContext;
  if(!output||output.state==='closed')output=new AC();
  if(output.state!=='running')output.resume().catch(()=>{});
  if(!audio){
   audio=new Audio();
   // Initialise the media element synchronously during the player's tap.
   audio.src='data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQIAAACAgg==';
   audio.play().catch(()=>{});
  }
 }catch(_){}
}
function arm(timeout,fn){
 clearTimeout(watchdog);const id=audioToken;
 watchdog=setTimeout(()=>{if(id===audioToken)fn()},timeout);
}

function stopAudio(){audioToken++;clearTimeout(gapTimer);clearTimeout(watchdog);
 if(sourceNode){sourceNode.onended=null;try{sourceNode.stop()}catch(_){} sourceNode=null}
 if(clipURL){URL.revokeObjectURL(clipURL);clipURL=null}clearInterval(poll);poll=null;if(audio){audio.pause();audio.onloadedmetadata=null;audio.onended=null;audio.onerror=null;audio.ontimeupdate=null;audio.onseeked=null}try{window.speechSynthesis?.cancel()}catch(_){}}
function narrationFile(){return data.prefs.voice==='emma'?'emma.mp3':'heart.mp3'}
// A segment carries its recording, the word to hear and whether it opens a new path.
function segments(p){
 const file=narrationFile();
 return p.paths.flatMap((path,n)=>path.map((word,i)=>[
  file,word,n>0&&i===0
 ]));
}
function pauseBefore(piece,gap){
 return Math.max(0,gap)+(piece?.[2]?360:0);
}
function playLegacy(pieces,done,fail){
 stopAudio();let token=audioToken,i=0;
 try{if(!audio){audio=new Audio();audio.preload='auto'}}catch(e){fail?.();return}
 function error(){if(token!==audioToken)return;stopAudio();fail?.()}
 function next(){
  if(token!==audioToken)return;
  if(i===pieces.length){clearTimeout(watchdog);clearInterval(poll);poll=null;done?.();return}
  const [file,key]=pieces[i++],seg=BANK?.[file]?.[key];
  if(!seg){error();return}
  arm(30000,error);const source=new URL('audio/'+file,document.baseURI).href;
  let ended=false,playing=false;
  function finish(){if(ended||token!==audioToken)return;ended=true;audio.pause();audio.onended=null;audio.ontimeupdate=null;audio.onloadedmetadata=null;clearInterval(poll);poll=null;gapTimer=setTimeout(next,i===pieces.length?0:pauseBefore(pieces[i],data.prefs.gap))}
  function check(){if(playing&&audio.currentTime>=seg[1]-(data.prefs.gap<0?.015:.13))finish()}
  function begin(){
   if(token!==audioToken||ended||playing)return;
   playing=true;try{audio.currentTime=seg[0]+(data.prefs.gap<0?0:.06);audio.preservesPitch=true;audio.playbackRate=data.prefs.rate;audio.ontimeupdate=check;audio.onended=finish;clearInterval(poll);poll=setInterval(check,35);audio.play().catch(error)}catch(e){error()}
  }
  audio.onerror=error;
  if(audio.src!==source){audio.onloadedmetadata=()=>{audio.onloadedmetadata=null;begin()};audio.src=source;try{audio.currentTime=seg[0]+(data.prefs.gap<0?0:.06);audio.preservesPitch=true;audio.playbackRate=data.prefs.rate;audio.play().catch(()=>{})}catch(_){};if(audio.readyState>=1){audio.onloadedmetadata=null;begin()}}
  else if(audio.readyState>=1)begin();
  else audio.onloadedmetadata=()=>{audio.onloadedmetadata=null;begin()};
 }
 next()
}
// Separate words avoid loading and decoding a 5-minute narration for a
// three-word trial. Each clip retains its original timing window.
let decoder,warmTimer;
const paths=new Map();
for(const [file,values] of Object.entries(BANK)){
 Object.keys(values).forEach((word,i)=>paths.set(file+'/'+word,file.startsWith('palace-')?'audio/'+file:
   'audio/clips/'+file.slice(0,-4)+'-'+Math.floor(i/48)+'/'+word+'.bin'));
}
function wordClip([file,key],priority='high'){
 const id=file+'/'+key;
 if(buffers.has(id)){
  const pending=buffers.get(id);buffers.delete(id);buffers.set(id,pending);return pending;
 }
 const request=(async()=>{
  const path=paths.get(id);
  if(!path)throw Error('Missing clip');
  const res=await fetch(path,{priority,cache:'force-cache',signal:globalThis.AbortSignal?.timeout?.(5000)});
  if(!res.ok)throw Error('Voice unavailable');
  const raw=path.endsWith('.bin');
  let bytes;
  if(raw){
    const data=atob(await res.text()),array=new Uint8Array(data.length);
    for(let i=0;i<data.length;i++)array[i]=data.charCodeAt(i);
    bytes=array.buffer;
  }else bytes=await res.arrayBuffer();
  if(!decoder)decoder=new OfflineAudioContext(1,1,24000);
  const decoded=await decoder.decodeAudioData(bytes);
  const samples=decoded.getChannelData(0),[a,b]=BANK[file][key];
  // The short constant-rate MP3s have no Xing header. Discard the encoder
  // delay, retaining the same window as the long source recording.
  const start=raw?1105:0;
  if(samples.length<=start)throw Error('Empty recording');
  return samples.slice(start,start+Math.round((b-a)*24000));
 })();
 buffers.set(id,request);
 if(buffers.size>64)buffers.delete(buffers.keys().next().value);
 request.catch(()=>{if(buffers.get(id)===request)buffers.delete(id)});
 return request;
}
function warmNext(){
 clearTimeout(warmTimer);
 warmTimer=setTimeout(()=>{
  if(!['heart','emma'].includes(data.prefs.voice)||stage==='done')return;
  const level=data.prefs.level,d=deckFor(level);
  const pieces=d.cursor<1000?segments(P.make(level,P.order(d.seed,d.cursor))):[];
  if(stage==='setup'&&level>=100&&!data.heardRules?.[level])pieces.unshift(['scenes-'+narrationFile(),String(level)]);
  if(session&&session.results.length+1===data.prefs.trialsPerRound)pieces.unshift(['palace-'+narrationFile(),'cue']);
  for(const piece of pieces)wordClip(piece,'low').catch(()=>{});
 },stage==='setup'?220:90);
}
function wordTrack(banks,pieces,rate,gap){
 const hz=24000;
 const clips=pieces.map((piece,i)=>{
  const samples=banks[i];
  let start=0,end=samples.length;
  if(gap>=0){
   while(start<end&&Math.abs(samples[start])<.0015)start++;
   while(end>start&&Math.abs(samples[end-1])<.0015)end--;
   start=Math.max(0,start-120);end=Math.min(samples.length,end+168);
  }
  if(start<0||end>samples.length||start>=end)throw Error('Invalid audio range');
  return samples.subarray(start,end)
 });
 // Compensate for playback rate so the requested silence stays constant.
 const rests=pieces.map((piece,i)=>i===0?0:Math.round(pauseBefore(piece,gap)*rate*hz/1000));
 const frames=clips.reduce((n,c,i)=>n+c.length+rests[i],0);
 if(rate===1&&output?.state==='running'){
  const buffer=output.createBuffer(1,frames,hz),out=buffer.getChannelData(0);
  let offset=0;
  clips.forEach((clip,i)=>{
   offset+=rests[i];
   out.set(clip,offset);
   for(let k=0;k<Math.min(96,clip.length/2);k++){
    out[offset+k]*=k/96;out[offset+clip.length-1-k]*=k/96;
   }
   offset+=clip.length;
  });
  return buffer;
 }
 const buffer=new ArrayBuffer(44+frames*2),v=new DataView(buffer);
 const put=(i,x)=>v.setUint32(i,x,true);
 put(0,0x46464952);put(4,36+2*frames);put(8,0x45564157);put(12,0x20746d66);
 put(16,16);put(20,65537);put(24,hz);put(28,hz*2);put(32,1048578);put(36,0x61746164);put(40,frames*2);
 let offset=44;
 for(const [index,clip] of clips.entries()){
  offset+=rests[index]*2;
  // Gentle low-mid warmth and treble smoothing. Taper edges to prevent clicks.
  let low=0,soft=0;
  for(let i=0;i<clip.length;i++){
   const x=clip[i];low+=.095*(x-low);soft+=.68*(x-soft);
   const y=(.55*x+.45*soft+.12*low)*Math.min(1,i/96,(clip.length-1-i)/96);
   v.setInt16(offset,Math.round(32767*clamp(y,-1,1)),true);offset+=2;
  }

 }
 return new Blob([buffer],{type:'audio/wav'});
}
async function playPieces(pieces,done,fail){
 stopAudio();
 const token=audioToken,{gap,rate}=data.prefs;

 const isGuide=stage==='guide';
 let backup=false,track;
 const end=()=>{if(token===audioToken){stopAudio();done?.()}};
 function legacy(){
  if(token!==audioToken)return;

  playLegacy(pieces,done,fail)
 }
 async function fallback(){
  if(token!==audioToken||backup)return;
  backup=true;clearTimeout(watchdog);
  if(audio){audio.onerror=null;audio.onended=null;audio.pause()}
  if(!track||track.getChannelData||output?.state!=='running')return legacy();
  try{
   arm(4000,legacy);
   const buffer=await output.decodeAudioData(await track.arrayBuffer());
   if(token!==audioToken)return;
   sourceNode=output.createBufferSource();
   sourceNode.buffer=buffer;sourceNode.playbackRate.value=rate;
   sourceNode.connect(output.destination);sourceNode.onended=end;
   arm(buffer.duration/rate*1000+3000,legacy);sourceNode.start()
  }catch(_){legacy()}
 }
 try{
  arm(6500,legacy);
  const banks=await Promise.all(pieces.map(piece=>wordClip(piece)));
  if(token!==audioToken)return;
  track=wordTrack(banks,pieces,rate,isGuide?250:gap);
  if(track.getChannelData){
   sourceNode=output.createBufferSource();sourceNode.buffer=track;
   sourceNode.connect(output.destination);sourceNode.onended=end;
   arm(track.duration*1000+2500,legacy);sourceNode.start(output.currentTime+.02);
   return;
  }
  clipURL=URL.createObjectURL(track);
  if(!audio)audio=new Audio();
  audio.src=clipURL;audio.preservesPitch=true;audio.playbackRate=rate;
  audio.onended=end;audio.onerror=fallback;
  arm(3500,fallback);
  await audio.play();
  if(token===audioToken&&!backup)arm(track.size/48/rate+3500,fallback);
 }catch(e){fallback()}
}
function speak(text,pieces,done,fail){
 stopAudio();
 const {voice,rate,gap}=data.prefs;
 if(voice==='off'){done?.();return}
 if(voice==='device'&&window.SpeechSynthesisUtterance&&window.speechSynthesis&&speechSynthesis.getVoices().length){
  const token=audioToken,vs=speechSynthesis.getVoices();
  // With default spacing, speak whole paths. Custom gaps use individual words.
  const groups=[];
  pieces.forEach((piece,i)=>{
   if(!i||piece[2]||gap>=0)groups.push({start:i,tokens:[]});
   groups[groups.length-1].tokens.push(piece[1]);
  });
  function say(i){
   if(token!==audioToken)return;
   const {start,tokens}=groups[i];
   const line=groups.length===1?text:tokens.join(', ');
   const recover=()=>{if(token===audioToken)playPieces(pieces.slice(start),done,fail)};
   arm(24000,recover);
   const u=new SpeechSynthesisUtterance(line);u.lang='en-AU';u.rate=rate;
   u.voice=vs.find(v=>/^en[-_](AU|GB)/i.test(v.lang))||vs.find(v=>/^en/i.test(v.lang))||null;
   u.onend=()=>{
    if(token!==audioToken)return;
    clearTimeout(watchdog);
    if(i+1===groups.length)done?.();
    else gapTimer=setTimeout(()=>say(i+1),pauseBefore(pieces[groups[i+1].start],gap));
   };
   u.onerror=recover;
   try{speechSynthesis.speak(u)}catch(_){recover()}
  }
  say(0);return;
 }
 playPieces(pieces,done,fail)
}
function testAudio(){readPrefs();notice='';let done=()=>toast('Narration complete.');if(data.prefs.voice==='off'){toast('Narration is disabled.');return}let demo=P.make(data.prefs.level,data.prefs.level===105?581:0);speak(demo.spoken,segments(demo),done,()=>toast('Narration could not play. Try the other voice or text mode.'))}
function introHTML(){
 return '<section><span class="level-tag">'+label(session.level)+'</span><h2>'+esc(levelName(session.level))+'</h2><p class="lead">'+esc(sessionRule().rule)+'</p><div class="actions">'+btn('skip-rule','Start trials','primary')+'</div></section>'
}
function sessionRule(){return P.LEVELS.find(l=>l.level===session.level)}
function markHeard(level){
 data.heardRules={...data.heardRules,[level]:true};save()
}
function hearRule(level,done,fail){
 const rule=P.LEVELS.find(l=>l.level===level).rule;
 speak(rule,[['scenes-'+narrationFile(),String(level)]],()=>{markHeard(level);done()},fail)
}
function introduce(){
 stage='intro';render();window.scrollTo(0,0);
 hearRule(session.level,()=>{gapTimer=setTimeout(nextChallenge,560)},nextChallenge)
}
let run=null,sessionTimer=null;
function active(){return run&&run.since!==undefined&&stage!=='done'&&stage!=='setup'}
function elapsed(){return run.elapsed+(run.since==null?0:performance.now()-run.since)}
function freezeSession(){run.elapsed=elapsed();run.since=null}
function sessionLabel(){return run.limit?formatTime(Math.max(0,run.limit-elapsed()))+' left':formatTime(Math.floor(elapsed()/1000)*1000)+' elapsed'}
function checkSession(){
 if(!active())return false;
 if(run.limit&&elapsed()>=run.limit){endRun();return true}
 const clock=document.getElementById('sessionTime');
 if(clock&&clock.textContent!==sessionLabel())clock.textContent=sessionLabel();
 return false
}
function checkpoint(){
 if(!run.results.length)return;
 const entry={level:session.level,started:run.started,ended:Date.now(),mode:'Imagi Loci',
  results:run.results.slice(),trialsPerRound:data.prefs.trialsPerRound,rounds:run.rounds,skipped:session.skipped,
  consolidationSeconds:run.rounds*data.prefs.minutes*60,sessionSeconds:Math.round(elapsed()/1000)};
 if(run.index===undefined)run.index=data.history.length;
 data.history[run.index]=entry;data.lastSession=entry.ended;save()
}
function endRun(back=false){
 clearInterval(sessionTimer);stopClock();stopAudio();freezeSession();checkpoint();
 if(back)return toSetup();
 stage='done';render();window.scrollTo(0,0);cue()
}
function summaryHTML(){
 return '<section><span class="level-tag">'+label(session.level)+'</span><h2>Session complete</h2><p class="lead">Trials completed · '+run.results.length+'<br>Imagi Loci exercises completed · '+run.rounds+'</p><div class="actions">'+btn('same','Start another session','primary')+btn('settings','Choose level')+'</div></section>'
}
function newSession(level){
 clearInterval(sessionTimer);
 run={limit:data.prefs.sessionMinutes*60000,elapsed:0,rounds:0,results:[],started:Date.now()};
 if(!history.state?.imagination)history.pushState({imagination:true},'');
 stopAudio();stopClock();session={level:+level,started:Date.now(),results:[],skipped:0};notice='';
 if(level>=100&&data.prefs.voice!=='off'&&!data.heardRules?.[level])introduce();
 else nextChallenge()
}
function nextChallenge(){
 if(run.since===undefined){
  run.since=performance.now();sessionTimer=setInterval(checkSession,150)
 }
 if(checkSession())return;
 stopAudio();stopClock();challenge=draw(session.level);remaining=data.prefs.seconds*1000;thinkingMs=0;clockStart=null;paused=false;replaying=false;replays=0;showPrompt=false;notice='';startedAt=Date.now();
 stage='listen';render();window.scrollTo({top:0,behavior:'instant'});playPrompt()
}
function playPrompt(){stage='listen';notice='';render();speak(challenge.spoken,segments(challenge),()=>beginThinking(),()=>{if(stage==='listen'){notice='Narration could not play. Read the prompt and choose Begin thinking, or try again using text mode in Settings.';render()}})}
function beginThinking(){if(stage!=='listen')return;stopAudio();warmNext();stage='think';notice='';replaying=false;paused=false;render();cue();resumeClock()}
function repeat(){if(stage!=='think')return;stopClock();replays++;replaying=true;playPrompt()}
function pause(){if(stage!=='think'&&stage!=='loci')return;if(paused){paused=false;run.since=performance.now();render();resumeClock()}else{stopClock();freezeSession();paused=true;render()}}
const duration=n=>n+(n===1?' minute':' minutes');
const instruction=()=> 'Now build your learning palace.';
function capture(){
 if(stage!=='think')return;
 stopClock();stopAudio();
 session.results.push({id:challenge.id,prompt:challenge.text,replays,thinkingSeconds:Math.round(thinkingMs/1000)});
 run.results.push(session.results[session.results.length-1]);
 if(session.results.length<data.prefs.trialsPerRound)return nextChallenge();
 stage='guide';remaining=(data.prefs.minutes*60000);paused=false;notice='';render();window.scrollTo(0,0);
 playGuide()
}
function playGuide(){
 const file='palace-'+narrationFile();
 speak(instruction(),[[file,'cue']],startMinute,()=>{notice='Voice unavailable. Tap Restart voice or start the timer.';render()})
}
function startMinute(){
 if(stage!=='guide')return;
 stopAudio();stage='loci';render();resumeClock()
}
function lociHTML(){

 const count=session.results.length;
 return '<section><div class="meta-row"><span class="level-tag">'+label(session.level)+' · '+count+' / '+data.prefs.trialsPerRound+'</span></div><h2>'+'Imagi Loci'+'</h2>'+
 (
 (notice?'<p class="notice">'+esc(notice)+'</p>':'')+'<p class="lead">'+instruction()+'</p><div class="panel"><div class="timer-line"><span class="status">'+(stage==='guide'?'Listening':paused?'Paused':'Consolidation')+'</span><div class="timer" id="timer" role="timer">'+formatTime(remaining)+'</div></div><div class="timer-track"><span id="timerBar"></span></div><div class="actions">'+(stage==='guide'?btn('minute','Start timer now')+btn('sound','Restart voice'):btn('pause',paused?'Resume':'Pause'))+btn('exit','End session','subtle')+'</div></div>')+
 '<details><summary>Revisit '+count+(count===1?' prompt':' prompts')+'</summary><ol>'+session.results.map(r=>'<li>'+esc(r.prompt)+'</li>').join('')+'</ol></details></section>'
}
function finishMinute(){
 stopClock();run.rounds++;checkpoint();session.results=[];nextChallenge()
}
function exitSession(){endRun()}
function toSetup(){
 clearInterval(sessionTimer);stopAudio();stopClock();stage='setup';notice='';session=null;run=null;challenge=null;render();window.scrollTo(0,0)
}
function backToSettings(){
 if(stage==='done')toSetup();else endRun(true)
}
window.addEventListener('popstate',()=>{if(stage!=='setup')backToSettings()});
function exportHistory(){let blob=new Blob([JSON.stringify({version:2,disclaimer:'Experimental training results, not measured IQ.',history:data.history},null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='emergent-imagination-history.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
function refreshPrefs(e){
 if(stage!=='setup')return;
 if(['voice','rate','gap','level'].includes(e.target.id))stopAudio();
 readPrefs();
 const level=data.prefs.level;
 const selected=P.LEVELS.find(l=>l.level===level);
 document.querySelector('#rule').textContent=selected.rule;
 if(['voice','level'].includes(e.target.id))warmNext();
 if(e.target.id==='level'){
  document.querySelector('#example-count').textContent='10 examples · '+label(level);
  document.querySelector('#examples').innerHTML=examplesHTML(selected);
 }
 document.querySelectorAll('[data-action=hear-example]').forEach(b=>b.disabled=data.prefs.voice==='off');
 document.querySelector('[data-action="hear-rule"]').disabled=data.prefs.voice==='off';
 document.querySelector('#rateLabel').textContent=data.prefs.rate.toFixed(2)+'×';
 document.querySelector('#deckInfo').textContent=deckFor(level).cursor+' / 1,000 prompts explored at '+label(level)
}
app.addEventListener('toggle',e=>{
 if(stage!=='setup'||!e.target.matches('.example'))return;
 document.querySelector('[data-action=show-examples]').textContent=document.querySelector('.example:not([open])')?'Expand all':'Collapse all'
},true);
app.addEventListener('input',refreshPrefs);
app.addEventListener('change',save);
app.addEventListener('click',e=>{
 const preset=e.target.closest('button[data-seconds]');
 if(preset){document.querySelector('#seconds').value=preset.dataset.seconds;readPrefs();return}
 let b=e.target.closest('button[data-action]');if(!b||b.disabled)return;
 if(['start','quick-start'].includes(b.dataset.action)&&!document.getElementById('trialsPerRound').reportValidity())return;
 if(['start','quick-start','hear-example','hear-rule','test-audio','repeat','retry','same','sound'].includes(b.dataset.action))enableSound();
 switch(b.dataset.action){
 case 'sound':if(data.prefs.voice==='off'){data.prefs.voice='heart';save()}if(stage==='guide')playGuide();else if(stage==='listen')playPrompt();else repeat();break;
 case 'show-examples':{
  const rows=[...document.querySelectorAll('.example')],open=rows.some(row=>!row.open);
  rows.forEach(row=>row.open=open);
  break
 }
 case 'hear-example':{
  const demo=P.make(data.prefs.level,Number(b.dataset.index));
  speak(demo.spoken,segments(demo),()=>{},()=>toast('Could not play the example.'));
  break
 }
 case 'hear-rule':readPrefs();hearRule(data.prefs.level,()=>{},()=>toast('Could not play the level rule.'));break;
 case 'skip-rule':markHeard(session.level);nextChallenge();break;
 case 'test-audio':testAudio();break;case 'quick-start':case 'start':readPrefs();newSession(data.prefs.level);break;
 case 'manual-think':beginThinking();break;case 'retry':playPrompt();break;case 'repeat':repeat();break;case 'pause':pause();break;
 case 'capture':capture();break;case 'reveal':showPrompt=!showPrompt;render();break;
 case 'skip':session.skipped++;nextChallenge();break;
 case 'exit':exitSession();break;case 'minute':startMinute();break;
 case 'same':newSession(session.level);break;case 'back':case 'settings':
  backToSettings();if(history.state?.imagination)history.back();break;
 case 'export':exportHistory();break;case 'reset':if(confirm('Reset only Narrative Worlds history and settings on this device?')){data=blank();save();render();toast('Training reset.')}break
 }
});
document.addEventListener('keydown',e=>{
 if(e.repeat||/INPUT|TEXTAREA|SELECT|BUTTON/.test(e.target.tagName))return;
 if(stage==='think'&&e.key.toLowerCase()==='r'){e.preventDefault();repeat()}
 if((stage==='think'||stage==='loci')&&e.code==='Space'){e.preventDefault();pause()}
 if(stage==='think'&&e.key==='Enter'){e.preventDefault();capture()}
});
window.addEventListener('pagehide',()=>{clearTimeout(warmTimer);stopAudio();stopClock();save()});
window.addEventListener('pageshow',e=>{
 if(!e.persisted)return;
 if(checkSession())return;
 if(stage==='intro')introduce();
 else if(stage==='listen')playPrompt();
 else if(stage==='guide')playGuide();
 else if((stage==='think'||stage==='loci')&&!paused)resumeClock();
});
render();warmNext();
})();
