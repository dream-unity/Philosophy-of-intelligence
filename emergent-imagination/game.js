'use strict';
(() => {
const P=window.ImaginationPrompts, BANK=window.IMAGINATION_AUDIO;
const app=document.querySelector('#app'), toastEl=document.querySelector('#toast');
const MIN=90,MAX=160,ROUND=3,KEY='poi.emergent-imagination.v2';
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const times=[0,...Array.from({length:298},(_,i)=>i+3)];
const prettyTime=s=>s===0?'Untimed':s<60?s+' seconds':Math.floor(s/60)+' min'+(s%60?' '+s%60+' s':'');
const defaultPrefs={level:90,seconds:120,voice:'heart',auto:true,rate:1,gap:-1,hide:false,adaptive:true,saveStory:false};
function blank(){return{version:2,conceptDeck:true,prefs:{...defaultPrefs},decks:{},history:[],lastSession:null}}
function read(){
 try{let d=JSON.parse(localStorage.getItem(KEY));if(d?.version===2&&d.prefs&&d.decks&&Array.isArray(d.history)){
  if(!d.conceptDeck){d.decks={};d.conceptDeck=true;d.prefs.level=90}
  d.prefs={...defaultPrefs,...d.prefs};
  d.prefs.level=P.LEVELS.some(l=>l.level===+d.prefs.level)?+d.prefs.level:90;
  d.prefs.seconds=times.includes(+d.prefs.seconds)?+d.prefs.seconds:120;
  if(!Number.isInteger(d.prefs.gap)||d.prefs.gap< -1||d.prefs.gap>3000)d.prefs.gap=-1;
  d.prefs.rate=clamp(+d.prefs.rate||1,.6,1.8);
  if(!['heart','emma','device','off'].includes(d.prefs.voice))d.prefs.voice='heart';
  return d;
 }}catch(_){}
 return blank()
}
let data=read(),stage='setup',session=null,challenge=null,startedAt=0,thinkingMs=0,remaining=0,clockStart=null,timer=null,paused=false,replaying=false,replays=0,story='',privateStory=false,reviewSource='self',checks=[null,null,null,null],notice='',toastTimer=null,recognition=null,listening=false,dictationPrefix='',dictationCommitted='',showPrompt=false;
function save(){try{localStorage.setItem(KEY,JSON.stringify(data))}catch(e){toast('Progress could not be saved on this device.')}} 
function toast(msg){clearTimeout(toastTimer);toastEl.textContent=msg;toastEl.classList.add('visible');toastTimer=setTimeout(()=>toastEl.classList.remove('visible'),3500)}
const randomSeed=()=> (window.crypto?.getRandomValues?window.crypto.getRandomValues(new Uint32Array(1))[0]:Math.floor(Math.random()*4294967296))>>>0;
function deckFor(level){let d=data.decks[level];if(!d||!Number.isInteger(d.cursor)||d.cursor<0||d.cursor>1000||!Number.isInteger(d.seed))d=data.decks[level]={seed:level===90?Math.floor(randomSeed()/1000)*1000:randomSeed(),cursor:0,cycle:1};return d}
function draw(level){let d=deckFor(level);if(d.cursor===1000){d.seed=randomSeed();d.cursor=0;d.cycle=(d.cycle||1)+1}let p=P.make(level,P.order(d.seed,d.cursor++));save();return p}
function label(n){return 'Level '+(1+(n-MIN)/5)+' · '+n}
function levelName(level){return P.LEVELS.find(l=>l.level===level)?.name||''}
function header(){const position=session.results.length+(['think','listen'].includes(stage)?pending.length:0);return '<div class="meta-row"><span class="level-tag">Level '+(1+(session.level-MIN)/5)+' · '+session.level+' · '+esc(levelName(session.level))+'</span><div class="progress" aria-label="Challenge '+(position+1)+' of '+ROUND+'">'+Array.from({length:ROUND},(_,i)=>'<i class="'+(i<position?'done':i===position?'current':'')+'"></i>').join('')+' <span class="small">'+Math.min(ROUND,position+1)+' / '+ROUND+'</span></div></div>'}
const btn=(action,label,cls='',disabled=false)=>'<button type="button" data-action="'+action+'" class="'+cls+'" '+(disabled?'disabled':'')+'>'+label+'</button>';
const checked=x=>x?' checked':'';
function settingsHTML(){
 let p=data.prefs,L=P.LEVELS.find(l=>l.level===p.level),used=deckFor(p.level).cursor,latest=data.history.slice(-5).reverse();
 return '<section><h1>Imagine the story.<br><em>Make the connections.</em></h1><p class="lead">Invent an original story. Follow each arrow from cause to effect.</p><details class="instructions"><summary>How to play</summary><p><strong>Character → Environment → Purpose</strong></p><p>Imagine a novel character, an environment they inhabit, and a purpose that arises from their relationship with that environment. Show how the character creates or shapes the environment, then how that environment gives them a purpose.</p><p><strong>Environment → Character → Purpose</strong> starts with the surroundings. They shape the character, who then chooses a purpose.</p><p>Read ← from right to left. With ↔, each side changes the other. A + joins two causes or two effects. A repeated word brings you back to the same idea. A line break continues the same story.</p><p>Narration speaks only the concepts in display order. Learn the pattern for your level before playing eyes-free.</p></details><p id="rule" class="small">'+esc(L.pattern+' · '+L.rule)+'</p><div class="panel stack"><div class="grid2"><div class="field"><label for="level">Starting level</label><select id="level">'+P.LEVELS.map(l=>'<option value="'+l.level+'" '+(l.level===p.level?'selected':'')+'>Level '+(1+(l.level-MIN)/5)+' · '+l.level+' — '+esc(l.name)+'</option>').join('')+'</select><span id="deckInfo" class="small">'+used+' / 1,000 prompts explored at '+label(p.level)+'</span></div><div class="field"><label for="seconds">Time between trials</label><select id="seconds">'+times.map(s=>'<option value="'+s+'" '+(s===p.seconds?'selected':'')+'>'+prettyTime(s)+'</option>').join('')+'</select><div class="quick-times" aria-label="Quick intervals">'+[3,10,30,60,120].map(t=>'<button type="button" data-seconds="'+t+'">'+(t<60?t+'s':t/60+'m')+'</button>').join('')+'</div><span class="small">The countdown starts when narration ends.</span></div></div><div class="grid2"><div class="field"><label for="voice">Narration</label><select id="voice"><option value="heart" '+(p.voice==='heart'?'selected':'')+'>Heart · American English</option><option value="emma" '+(p.voice==='emma'?'selected':'')+'>Emma · British English</option><option value="device" '+(p.voice==='device'?'selected':'')+'>Device voice</option><option value="off" '+(p.voice==='off'?'selected':'')+'>Text only</option></select><span class="small">Built-in narration covers all 15,000 prompts.</span></div><div class="field"><label for="rate">Voice speed <span id="rateLabel" class="small">'+p.rate.toFixed(2)+'×</span></label><input id="rate" type="range" min="0.6" max="1.8" step=".05" value="'+p.rate+'"><label for="gap">Time between words</label><select id="gap">'+[-1,0,25,50,75,100,125,150,200,250,300,400,500,750,1000,1500,2000,2500,3000].map(g=>'<option value="'+g+'" '+(g===p.gap?'selected':'')+'>'+(g===-1?'Original spacing':g===0?'No added pause':g/1000+' seconds')+'</option>').join('')+'</select><span class="small">Choose a shorter pause without speeding up the voice.</span>'+btn('test-audio','Preview voice','small-btn')+'</div></div><div class="check-row"><div><label for="auto"><strong>Automatic trials</strong></label><p class="small">Play three prompts in succession, then review each story. Turn off to review after every trial. Untimed trials advance manually.</p></div><input id="auto" type="checkbox"'+checked(p.auto)+'></div><div class="check-row"><div><label for="hide"><strong>Eyes-free imagination</strong></label><p class="small">Conceal the prompt while you think. You can reveal it anytime.</p></div><input id="hide" type="checkbox"'+checked(p.hide)+'></div><div class="check-row"><div><label for="adaptive"><strong>Adaptive progression</strong></label><p class="small">Review three distinct challenges to move through the levels.</p></div><input id="adaptive" type="checkbox"'+checked(p.adaptive)+'></div><div class="check-row"><div><label for="saveStory"><strong>Keep written stories on this device</strong></label><p class="small">Otherwise only prompt and review outcomes are recorded.</p></div><input id="saveStory" type="checkbox"'+checked(p.saveStory)+'></div><div id="setupNotice" '+(notice?'class="notice"':'')+'>'+esc(notice)+'</div>'+btn('start','Begin imagination','primary full')+'<p class="small">Three challenges per session · 1,000 per level · no repeat before a level deck is exhausted.</p></div></section><section class="panel"><h3>How progression works</h3><p class="small" style="margin-top:8px">After each challenge, check whether your story fulfilled every connection in the direction shown. Three complete reviews move you up one level (+5); two keep the same level; zero or one moves you down one level (−5). Skipping makes the session a practice round.</p><p class="privacy">Levels are provisional difficulty labels inspired by IQ, not IQ scores or clinical measurements. The game does not assess your intelligence through vocabulary, story length or speed. Reviews are self-assessed or entered from an independent reviewer.</p><details><summary>Training history ('+data.history.length+' sessions)</summary>'+(latest.length?latest.map(h=>'<div class="history-entry"><strong>'+(h.results[0]?.id?.startsWith('EI3-')?label(h.level):'Previous deck '+h.level)+' · '+h.passed+' / '+h.results.length+' fulfilled</strong><div class="small">'+esc(new Date(h.ended).toLocaleString())+' · '+esc(h.mode)+'</div><details><summary>Challenges</summary>'+h.results.map(r=>'<div class="history-entry"><strong>'+esc(r.id)+'</strong><p class="small">'+esc(r.prompt)+'</p><p class="small">'+(r.pass?'All criteria met':'Needs review')+' · '+esc(r.source)+(r.replays?' · '+r.replays+' replays':'')+'</p>'+(r.story?'<p class="story-text">'+esc(r.story)+'</p>':'')+'</div>').join('')+'</details></div>').join(''):'<p class="small">Your completed sessions appear here.</p>')+'<div class="actions">'+btn('export','Export history','small-btn',!data.history.length)+btn('reset','Reset this game','small-btn danger')+'</div></details></section>'
}
function promptCard(){
 if(data.prefs.hide&&stage==='think'&&!showPrompt)return '<div class="challenge-card hidden-prompt"><strong>Close your eyes.</strong><span>Construct the entire story in your imagination.</span>'+btn('reveal','Reveal prompt','small-btn')+'</div>';
 return '<div class="challenge-card" aria-label="Imagination challenge"><p class="challenge-core">'+esc(challenge.text).replaceAll(' ; ','<br>')+'</p>'+(data.prefs.hide&&stage==='think'?btn('reveal','Conceal prompt','subtle small-btn'):'')+'</div>'
}
function challengeHTML(){
 let title=stage==='listen'?(replaying?'Replay':'Listen to the challenge'):paused?'Paused':'Imagine your story';
 let caption=stage==='listen'?'The timer waits until narration is finished.':paused?'Resume when you are ready.':'Follow the arrows. Invent the story.';
 return '<section>'+header()+'<h2>'+title+'</h2><p class="small" style="margin-top:8px">'+caption+'</p>'+promptCard()+'<details><summary>Level instructions</summary><p>'+esc(challenge.rule)+'</p></details><div class="panel"><div class="timer-line"><div><div class="status">'+(stage==='listen'?'Listening':paused?'Paused':'Thinking')+'</div><div class="small">'+(data.prefs.seconds?'Time remaining':'No time limit')+'</div></div><div id="timer" class="timer" role="timer">'+(data.prefs.seconds?formatTime(remaining):'∞')+'</div></div><div class="timer-track" '+(!data.prefs.seconds?'hidden':'')+'><span id="timerBar"></span></div>'+(notice?'<p class="notice" style="margin-top:13px">'+esc(notice)+'</p>':'')+'<div class="actions">'+(stage==='listen'?btn('manual-think','Begin thinking','primary'):btn('capture',data.prefs.auto?(pending.length===ROUND-1?'Review stories':'Next trial'):'I have imagined it','primary'))+(stage==='listen'&&notice?btn('retry','Retry narration'):btn('repeat','Replay · R','',stage==='listen'))+(stage==='think'?btn('pause',paused?'Resume':'Pause'):'')+btn('skip','Skip challenge','subtle')+'</div></div><div class="actions">'+btn('exit','End session','subtle small-btn')+'<span class="small">Challenge '+esc(challenge.id)+'</span></div></section>'
}
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
function captureHTML(){
 return '<section>'+header()+'<h2>Describe your imagination.</h2><p class="lead">Record the story you created. Focus on the relationships, not literary polish. There is no response-time limit.</p><div class="panel stack"><div class="capture-summary">'+esc(challenge.text).replaceAll(' ; ','<br>')+'</div><label for="story" class="field-label">Your story</label><textarea id="story" placeholder="Describe the characters, events and how their decisions and consequences connect…" spellcheck="true">'+esc(story)+'</textarea><div class="actions" style="margin-top:0">'+btn('mic',listening?'Stop dictation':'Dictate story','',!SR)+btn('replay-capture','Hear challenge','small-btn')+'<span id="micStatus" class="small" role="status">'+(listening?'Listening…':SR?'Microphone optional':'Dictation is unavailable in this browser.')+'</span></div><p class="small">Dictation uses your browser’s speech service and may process audio online. Nothing is sent to an AI reviewer automatically.</p><div class="check-row"><div><label for="privateStory"><strong>I imagined it privately</strong></label><p class="small">Review your mental story without typing or recording it.</p></div><input type="checkbox" id="privateStory"'+checked(privateStory)+'></div>'+btn('review','Review my story','primary full',!story.trim()&&!privateStory)+'</div><div class="actions">'+btn('exit','End session','subtle small-btn')+'</div></section>'
}
const criteria=[
['Concepts','Did every concept play a meaningful part?'],
['Direction','Did you follow every arrow and the level rule?'],
['Causal coherence','Do the events follow intelligibly from the characters’ choices, conditions or previous events?'],
['Integration','Did the connections form one original story?']
];
function reviewHTML(){
 return '<section>'+header()+'<h2>Examine the relationships.</h2><p class="lead">Review what you actually imagined, not what you could add afterwards.</p><div class="panel"><p class="capture-summary">'+esc(challenge.text).replaceAll(' ; ','<br>')+'</p>'+(story.trim()?'<details><summary>Your story</summary><p class="story-text">'+esc(story)+'</p></details>':'<p class="small">Private mental story · no written response.</p>')+criteria.map((c,i)=>'<div class="review-row"><h3>'+esc(c[0])+'</h3><p class="small">'+esc(c[1])+'</p>'+(i===1?'<p class="small">'+esc(challenge.rule)+'</p>':'')+'<div class="review-options" role="group" aria-label="'+esc(c[0])+'"><label><input type="radio" name="check'+i+'" value="yes" '+(checks[i]===true?'checked':'')+'>Yes</label><label><input type="radio" name="check'+i+'" value="no" '+(checks[i]===false?'checked':'')+'>Not yet / unsure</label></div></div>').join('')+'<div class="field"><label for="review-source">Review source</label><select id="review-source"><option value="self" '+(reviewSource==='self'?'selected':'')+'>My self-review</option><option value="external" '+(reviewSource==='external'?'selected':'')+'>Scores from an independent reviewer (entered by me)</option></select></div><div class="actions">'+btn('copy-review','Copy for independent review','',!story.trim())+btn('edit-story','Correct transcription','subtle')+'</div><p class="small" style="margin-top:10px">Independent review: copy your prompt, story and rubric into a conversation with an evaluator, then enter their four findings here. This website does not automatically grade your IQ or submit your story.</p>'+btn('submit-review','Complete challenge','primary full',checks.some(x=>x===null))+'</div></section>'
}
function resultHTML(){
 const s=session,passed=s.results.filter(r=>r.pass).length,next=s.suggested;
 return '<section><div class="meta-row"><span class="level-tag">'+label(s.level)+' · '+esc(levelName(s.level))+'</span><span class="small">Session complete</span></div><h2>Your relational review.</h2><div class="panel" style="margin-top:18px"><div class="result-stat">'+passed+' / '+ROUND+'</div><p class="muted">Challenges fulfilling all four reviewed criteria</p><div class="rule"></div>'+s.results.map((r,i)=>'<div class="list-row"><div><strong>Challenge '+(i+1)+'</strong><p class="small">'+esc(r.id)+' · '+esc(r.source)+'</p></div><strong class="'+(r.pass?'pass':'reviewed')+'">'+(r.pass?'Fulfilled':'Review again')+'</strong></div>').join('')+'<div class="rule"></div><h3>'+(next>s.level?'Next · '+label(next):next<s.level?'Practise at '+label(next):'Continue at '+label(s.level))+'</h3><p class="small" style="margin-top:7px">'+(s.skipped?'You skipped a challenge, so this is a practice session and the level remains unchanged.':!data.prefs.adaptive?'Adaptive progression is disabled.':passed===3?'All three stories met the reviewed requirements. Try a more complex relational structure.':passed===2?'Two challenges met all criteria. Consolidate this level before adding complexity.':'Build confidence with a less complex structure before progressing.')+'</p><div class="actions">'+btn('continue','Continue at '+label(next),'primary')+btn('same','Practise '+label(s.level))+btn('settings','Settings','subtle')+'</div></div><p class="privacy">This is a '+esc(s.results.every(r=>r.source==='external')?'reviewer-entered':'self/participant-reviewed')+' training result, not an IQ measurement or a standardised score.</p></section>'
}
function render(){
 app.setAttribute('aria-busy','false');
 app.innerHTML=stage==='setup'?settingsHTML():stage==='listen'||stage==='think'?challengeHTML():stage==='capture'?captureHTML():stage==='review'?reviewHTML():resultHTML();
 if(stage==='think'||stage==='listen')updateTimer();
}
function formatTime(ms){let n=Math.max(0,Math.ceil(ms/1000));return String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0')}
function readPrefs(){
 if(stage!=='setup')return;
 const $=id=>document.getElementById(id);
 if(!$('level'))return;
 data.prefs={level:+$('level').value,seconds:+$('seconds').value,auto:$('auto').checked,voice:$('voice').value,gap:+$('gap').value,rate:+$('rate').value,hide:$('hide').checked,adaptive:$('adaptive').checked,saveStory:$('saveStory').checked};save()
}
function stopClock(){if(timer){clearInterval(timer);timer=null}if(clockStart!==null){const elapsed=Math.max(0,performance.now()-clockStart);thinkingMs+=elapsed;if(data.prefs.seconds)remaining=Math.max(0,remaining-elapsed);clockStart=null}}
function updateTimer(){let active=clockStart!==null?performance.now()-clockStart:0,ms=Math.max(0,remaining-active);let t=document.querySelector('#timer'),b=document.querySelector('#timerBar');if(t&&data.prefs.seconds)t.textContent=formatTime(ms);if(b&&data.prefs.seconds)b.style.width=(ms/(data.prefs.seconds*1000)*100)+'%';if(stage==='think'&&!paused&&data.prefs.seconds&&clockStart!==null&&ms<=0)capture(true)}
function resumeClock(){stopClock();paused=false;clockStart=performance.now();timer=setInterval(updateTimer,100);updateTimer()}
function cue(){try{let AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;const ac=new AC(),o=ac.createOscillator(),g=ac.createGain();o.frequency.value=510;g.gain.setValueAtTime(.06,ac.currentTime);g.gain.exponentialRampToValueAtTime(.001,ac.currentTime+.15);o.connect(g);g.connect(ac.destination);o.start();o.stop(ac.currentTime+.16);o.onended=()=>ac.close().catch(()=>{});}catch(_){}}
let audio=null,audioToken=0,poll=null;
let gapTimer,clipURL,decoded;
function stopAudio(){audioToken++;clearTimeout(gapTimer);if(clipURL){URL.revokeObjectURL(clipURL);clipURL=null}clearInterval(poll);poll=null;if(audio){audio.pause();audio.onloadedmetadata=null;audio.onended=null;audio.onerror=null;audio.ontimeupdate=null;audio.onseeked=null}try{window.speechSynthesis?.cancel()}catch(_){}}
function narrationFile(){return data.prefs.voice==='emma'?'emma.mp3':'heart.mp3'}
function segments(p){return p.words.map(word=>[narrationFile(),word])}
function playLegacy(pieces,done,fail){
 stopAudio();let token=audioToken,i=0;
 try{if(!audio){audio=new Audio();audio.preload='auto'}}catch(e){fail?.();return}
 function error(){if(token!==audioToken)return;stopAudio();fail?.()}
 function next(){
  if(token!==audioToken)return;
  if(i===pieces.length){clearInterval(poll);poll=null;done?.();return}
  const [file,key]=pieces[i++],seg=BANK?.[file]?.[key];
  if(!seg){error();return}
  const source=new URL('audio/'+file,document.baseURI).href;
  let ended=false,playing=false;
  function finish(){if(ended||token!==audioToken)return;ended=true;audio.pause();audio.onended=null;audio.ontimeupdate=null;audio.onloadedmetadata=null;clearInterval(poll);poll=null;gapTimer=setTimeout(next,Math.max(0,data.prefs.gap))}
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
// Decode one voice at a time. Compose a single track to avoid a seek between words.
async function loadVoice(file){
 const response=await fetch(new URL('audio/'+file,document.baseURI));
 if(!response.ok)throw Error('Missing voice');
 const ctx=new OfflineAudioContext(1,1,24000);
 return (await ctx.decodeAudioData(await response.arrayBuffer())).getChannelData(0);
}
function wordTrack(samples,pieces,rate,gap){
 const hz=24000;
 const clips=pieces.map(([file,key])=>{
  const [a,b]=BANK[file][key];
  let start=Math.round(a*hz),end=Math.round(b*hz);
  if(gap>=0){
   while(start<end&&Math.abs(samples[start])<.0015)start++;
   while(end>start&&Math.abs(samples[end-1])<.0015)end--;
   start-=120;end+=168;
  }
  if(start<0||end>samples.length||start>=end)throw Error('Invalid audio range');
  return samples.subarray(start,end)
 });
 // Compensate for playback rate so the requested silence stays constant.
 const silence=Math.round(Math.max(0,gap)*rate*hz/1000);
 const frames=clips.reduce((n,c)=>n+c.length,0)+silence*(clips.length-1);
 const buffer=new ArrayBuffer(44+frames*2),v=new DataView(buffer);
 const put=(i,x)=>v.setUint32(i,x,true);
 put(0,0x46464952);put(4,36+2*frames);put(8,0x45564157);put(12,0x20746d66);
 put(16,16);put(20,65537);put(24,hz);put(28,hz*2);put(32,1048578);put(36,0x61746164);put(40,frames*2);
 let offset=44;
 for(const clip of clips){
  // Gentle low-mid warmth and treble smoothing. Taper edges to prevent clicks.
  let low=0,soft=0;
  for(let i=0;i<clip.length;i++){
   const x=clip[i];low+=.095*(x-low);soft+=.68*(x-soft);
   const y=(.55*x+.45*soft+.12*low)*Math.min(1,i/96,(clip.length-1-i)/96);
   v.setInt16(offset,Math.round(32767*clamp(y,-1,1)),true);offset+=2;
  }
  offset+=silence*2;
 }
 return new Blob([buffer],{type:'audio/wav'});
}
async function playPieces(pieces,done,fail){
 stopAudio();
 const token=audioToken,file=pieces[0][0],{gap,rate}=data.prefs;
 const fallback=()=>{if(token===audioToken){decoded=null;playLegacy(pieces,done,fail)}};
 try{
  if(!decoded||decoded.file!==file)decoded={file,samples:loadVoice(file)};
  const samples=await decoded.samples;
  if(token!==audioToken)return;
  clipURL=URL.createObjectURL(wordTrack(samples,pieces,rate,gap));
  if(!audio)audio=new Audio();
  audio.src=clipURL;audio.preservesPitch=true;audio.playbackRate=rate;
  audio.onended=()=>{if(token===audioToken){stopAudio();done?.()}};
  audio.onerror=fallback;
  await audio.play();
 }catch(e){fallback()}
}
function speak(text,pieces,done,fail){
 stopAudio();
 const {voice,rate,gap}=data.prefs;
 if(voice==='off'){done?.();return}
 if(voice==='device'&&window.SpeechSynthesisUtterance&&window.speechSynthesis&&speechSynthesis.getVoices().length){
  const token=audioToken,vs=speechSynthesis.getVoices();
  const words=gap<0||pieces.length===1?[text]:pieces.map(p=>p[1]);
  function say(i){
   if(token!==audioToken)return;
   const u=new SpeechSynthesisUtterance(words[i]);u.lang='en-AU';u.rate=rate;
   u.voice=vs.find(v=>/^en[-_](AU|GB)/i.test(v.lang))||vs.find(v=>/^en/i.test(v.lang))||null;
   u.onend=()=>{if(token!==audioToken)return;if(i+1===words.length)done?.();else gapTimer=setTimeout(()=>say(i+1),gap)};
   u.onerror=()=>{if(token===audioToken)playPieces(pieces.slice(i),done,fail)};
   try{speechSynthesis.speak(u)}catch(_){u.onerror()}
  }
  say(0);return;
 }
 playPieces(pieces,done,fail)
}
function testAudio(){readPrefs();notice='';let done=()=>toast('Narration complete.');if(data.prefs.voice==='off'){toast('Narration is disabled.');return}let demo=P.make(90,0);speak(demo.spoken,segments(demo),done,()=>toast('Narration could not play. Try the other voice or text mode.'))}
let pending=[];
function newSession(level){pending=[];stopAudio();stopClock();stopDictation();session={level:+level,started:Date.now(),results:[],skipped:0};notice='';nextChallenge()}
function nextChallenge(){
 stopAudio();stopClock();stopDictation();challenge=draw(session.level);remaining=data.prefs.seconds*1000;thinkingMs=0;clockStart=null;paused=false;replaying=false;replays=0;showPrompt=false;story='';privateStory=false;reviewSource='self';checks=[null,null,null,null];notice='';startedAt=Date.now();
 stage='listen';render();window.scrollTo({top:0,behavior:'instant'});playPrompt()
}
function playPrompt(){stage='listen';notice='';render();speak(challenge.spoken,segments(challenge),()=>beginThinking(),()=>{if(stage==='listen'){notice='Narration could not play. Read the prompt and choose Begin thinking, or try again using text mode in Settings.';render()}})}
function beginThinking(){if(stage!=='listen')return;stopAudio();stage='think';notice='';replaying=false;paused=false;render();cue();resumeClock()}
function repeat(){if(stage!=='think')return;stopClock();replays++;replaying=true;playPrompt()}
function pause(){if(stage!=='think')return;if(paused){paused=false;render();resumeClock()}else{stopClock();paused=true;render()}}
function capture(timed=false){
 if(!['listen','think'].includes(stage))return;
 stopAudio();stopClock();
 if(data.prefs.auto){
  pending.push({challenge,replays,thinkingMs});
  if(pending.length<ROUND){nextChallenge();return}
  openReviewTrial();
 }else showCapture();
 if(timed){cue();speak('Describe the story you imagined, or reflect on it privately.',[[narrationFile(),'capture']],()=>{},()=>{})}
}
function showCapture(){
 stage='capture';notice='';story='';privateStory=false;checks=[null,null,null,null];reviewSource='self';
 render();window.scrollTo({top:0,behavior:'instant'});
}
function openReviewTrial(){
 ({challenge,replays,thinkingMs}=pending.shift());
 showCapture()
}
function replayCapture(){replays++;speak(challenge.spoken,segments(challenge),()=>{},()=>toast('Could not play narration.'))}
function stopDictation(){let r=recognition;recognition=null;listening=false;if(r)try{r.abort()}catch(_){}}
function mic(){
 if(!SR){toast('Speech recognition is unavailable.');return}
 if(listening){try{recognition.stop()}catch(_){};return}
 stopAudio();
 let r=new SR();recognition=r;r.lang='en-AU';r.interimResults=true;r.continuous=true;dictationPrefix=story.trim();dictationCommitted='';
 r.onstart=()=>{if(recognition!==r)return;listening=true;let s=document.querySelector('#micStatus');if(s)s.textContent='Listening…';let b=document.querySelector('[data-action=mic]');if(b)b.textContent='Stop dictation'};
 r.onresult=e=>{if(recognition!==r)return;let finals=[],partial=[];for(let i=0;i<e.results.length;i++){let t=e.results[i][0].transcript.trim();if(e.results[i].isFinal)finals.push(t);else partial.push(t)}dictationCommitted=[dictationPrefix,...finals].filter(Boolean).join(' ');story=[dictationCommitted,...partial].filter(Boolean).join(' ');let el=document.querySelector('#story');if(el)el.value=story;updateCaptureButton()};
 r.onerror=e=>{if(recognition===r&&e.error!=='aborted')toast('Dictation stopped: '+e.error+'. You may type instead.')};
 r.onend=()=>{if(recognition!==r)return;recognition=null;listening=false;if(dictationCommitted){story=dictationCommitted;let el=document.querySelector('#story');if(el)el.value=story}updateCaptureButton();let s=document.querySelector('#micStatus');if(s)s.textContent='Dictation stopped';let b=document.querySelector('[data-action=mic]');if(b)b.textContent='Dictate story'};
 try{r.start()}catch(e){recognition=null;toast('Could not start dictation.')}
}
function updateCaptureButton(){let b=document.querySelector('[data-action=review]');if(b)b.disabled=!story.trim()&&!privateStory}
function updateReviewButton(){let b=document.querySelector('[data-action=submit-review]');if(b)b.disabled=checks.some(x=>x===null)}
function review(){if(!story.trim()&&!privateStory)return;stopAudio();stopDictation();stage='review';render();window.scrollTo({top:0,behavior:'instant'})}
function reviewerPacket(){
 return 'EMERGENT-IMAGINATION — independent relational review\nLevel label: '+challenge.level+' (experimental difficulty, not IQ)\nChallenge ID: '+challenge.id+'\n\nPrompt: '+challenge.text+'\nLevel rule: '+challenge.rule+'\n\nPlayer-created story:\n'+story+'\n\nEvaluate the story as written. Do not complete, improve or supply the story. Give a yes/no/uncertain decision with one short evidence-based explanation for each:\n1. Every concept has a role\n2. All arrows and the level rule followed\n3. Causal coherence (events follow intelligibly)\n4. Integration (all relationships meaningfully interact in the same story).\nDo not grade prose, spelling, length or assign an IQ score. Do not infer missing events; mark uncertain when the written story does not establish the relationship. Return a four-item checklist and a brief reason for any uncertain or unmet criterion.'
}
async function copyReview(){
 if(!story.trim())return;
 const t=reviewerPacket();
 try{await navigator.clipboard.writeText(t);toast('Review packet copied. Paste it into an independent evaluator.')}catch(_){
  let a=document.createElement('textarea');a.value=t;a.style.position='fixed';a.style.top='0';a.style.left='0';a.style.opacity='0';document.body.appendChild(a);a.select();let ok=false;try{ok=document.execCommand('copy')}catch(_){}a.remove();if(ok)toast('Review packet copied.');else{let b=document.createElement('textarea');b.value=t;b.readOnly=true;app.appendChild(b);b.select();toast('Select and copy the review packet.')}
 }
}
function submit(){
 if(checks.some(x=>x===null))return;stopAudio();
 const pass=checks.every(Boolean),record={id:challenge.id,level:challenge.level,prompt:challenge.text,checks:[...checks],pass,source:reviewSource,private:!story.trim(),replays,thinkingSeconds:Math.round(thinkingMs/1000),completed:Date.now()};
 if(data.prefs.saveStory&&story.trim())record.story=story;
 session.results.push(record);
 if(session.results.length===ROUND)finish();else if(pending.length)openReviewTrial();else nextChallenge()
}
function finish(){
 stopClock();stopAudio();stopDictation();let passed=session.results.filter(r=>r.pass).length;
 let next=session.level;
 if(data.prefs.adaptive&&!session.skipped){if(passed===3)next=clamp(next+5,MIN,MAX);if(passed<=1)next=clamp(next-5,MIN,MAX)}
 session.suggested=next;session.ended=Date.now();session.passed=passed;session.mode=session.skipped?'practice / skipped':session.results.every(r=>r.source==='external')?'reviewer-entered':'self / mixed review';
 data.history.push(JSON.parse(JSON.stringify(session)));data.prefs.level=next;data.lastSession=session.ended;save();stage='result';render();window.scrollTo({top:0,behavior:'instant'})
}
function exitSession(){if(!confirm('End this session? Completed checks in this unfinished session will not count toward progression. Drawn prompts stay explored.'))return;toSetup()}
function toSetup(){pending=[];stopAudio();stopClock();stopDictation();stage='setup';notice='';session=null;challenge=null;story='';render();window.scrollTo({top:0,behavior:'instant'})}
function exportHistory(){let blob=new Blob([JSON.stringify({version:2,disclaimer:'Experimental training results, not measured IQ.',history:data.history},null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='emergent-imagination-history.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
app.addEventListener('input',e=>{
 if(stage==='setup'){if(['voice','rate','gap'].includes(e.target.id))stopAudio();readPrefs();const L=P.LEVELS.find(x=>x.level===data.prefs.level);document.querySelector('#rule').textContent=L.pattern+' · '+L.rule;let l=document.querySelector('#rateLabel'),d=document.querySelector('#deckInfo');if(l)l.textContent=data.prefs.rate.toFixed(2)+'×';if(d)d.textContent=deckFor(data.prefs.level).cursor+' / 1,000 prompts explored at '+label(data.prefs.level)}
 if(e.target.id==='story'){story=e.target.value;updateCaptureButton()}
});
app.addEventListener('change',e=>{
 if(stage==='setup'){if(['voice','rate','gap'].includes(e.target.id))stopAudio();readPrefs();const L=P.LEVELS.find(x=>x.level===data.prefs.level);document.querySelector('#rule').textContent=L.pattern+' · '+L.rule;let d=document.querySelector('#deckInfo');if(d)d.textContent=deckFor(data.prefs.level).cursor+' / 1,000 prompts explored at '+label(data.prefs.level)}
 if(e.target.id==='privateStory'){privateStory=e.target.checked;updateCaptureButton()}
 if(e.target.id==='review-source')reviewSource=e.target.value;
 if(/^check[0-3]$/.test(e.target.name||'')){checks[+e.target.name.slice(-1)]=e.target.value==='yes';updateReviewButton()}
});
app.addEventListener('click',e=>{
 const preset=e.target.closest('button[data-seconds]');
 if(preset){document.querySelector('#seconds').value=preset.dataset.seconds;readPrefs();return}
 let b=e.target.closest('button[data-action]');if(!b||b.disabled)return;
 switch(b.dataset.action){
 case 'test-audio':testAudio();break;case 'start':readPrefs();newSession(data.prefs.level);break;
 case 'manual-think':beginThinking();break;case 'retry':playPrompt();break;case 'repeat':repeat();break;case 'pause':pause();break;
 case 'capture':capture();break;case 'reveal':showPrompt=!showPrompt;render();break;
 case 'skip':if(confirm('Skip this prompt? This session will be practice-only.')){session.skipped++;nextChallenge()}break;
 case 'exit':exitSession();break;case 'replay-capture':replayCapture();break;case 'mic':mic();break;
 case 'review':review();break;case 'edit-story':stage='capture';checks=[null,null,null,null];render();break;case 'copy-review':copyReview();break;case 'submit-review':submit();break;
 case 'continue':newSession(session.suggested);break;case 'same':newSession(session.level);break;case 'settings':toSetup();break;
 case 'export':exportHistory();break;case 'reset':if(confirm('Reset only Emergent-Imagination’s new training history and settings on this device?')){data=blank();save();render();toast('Training reset.')}break
 }
});
document.addEventListener('keydown',e=>{
 if(e.repeat||/INPUT|TEXTAREA|SELECT|BUTTON/.test(e.target.tagName))return;
 if(stage==='think'&&e.key.toLowerCase()==='r'){e.preventDefault();repeat()}
 if(stage==='think'&&e.code==='Space'){e.preventDefault();pause()}
 if(stage==='think'&&e.key==='Enter'){e.preventDefault();capture()}
});
window.addEventListener('pagehide',()=>{stopAudio();stopClock();stopDictation()});
render();
})();
