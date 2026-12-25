'use strict';
(() => {
const $=id=>document.getElementById(id), game=window.DaVinci, core=window.__relationalPremiseCore;
const speech=window.__relationalSpeech, player=speech.createPlayer(window);
const escape=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const button=(action,label,style='')=>'<button type="button" class="'+style+'" data-do="'+action+'">'+label+'</button>';
const range=n=>Array.from({length:n},(_,i)=>i+1);
const duration=n=>n===0?'Until I stop':n+' minute'+(n>1?'s':'');
const time=ms=>{const s=Math.ceil(Math.max(ms,0)/1000);return [Math.floor(s/60),s%60].map(n=>String(n).padStart(2,'0')).join(':')};
const now=()=>performance.now();
const storeKey='poi.emergent-imagination.cross.v1';
const voiceNames=['Warm alto','Low baritone','Bright soprano'];
const gainIds=['gainLeft','gainCentre','gainRight'];
const defaults={stereo:false,androidMedia:false,gainLeft:100,gainCentre:100,gainRight:100,
  n:2,count:1,directions:4,probability:65,mode:'free',readKey:true,cadence:'after',interval:0,duration:30,loci:1,
  carry:false,voice:'recorded',guide:'heart',rate:1,gap:0,volume:80,hide:false,prefix:false,suffix:false,digits:80};
const trialCount=$('trialsPerRound');
const trialLabel=n=>n===1?'1 trial':n+' trials';
let customTrials=null;
let lastVolume=80,log=[],run=null,clock=null,previewing=false,quickFlow=false;
function choose(id,values,label){
  $(id).replaceChildren(...values.map(v=>new Option(label(v),v)));
}
choose('n',range(20),n=>n+'-back');
choose('count',range(3),n=>n+' premise'+(n>1?'s':''));
choose('rate',speech.RATES,n=>n+'×');
for(const id of gainIds)choose(id,[50,65,80,90,100,110,120,130],n=>n+'%');
choose('gap',[0,.1,.2,.4,.6,.8,1,1.2,1.5,2],n=>n?n+' s':'None');
choose('digits',[0,20,40,60,80,100],n=>n?n+'%':'Muted');
choose('loci',range(30),duration);
choose('duration',[0,...range(360)],duration);
$('presets').innerHTML=[0,10,30,45,60,120].map(n=>'<button type="button" data-seconds="'+n+'">'+(n?n+'s':'Flow')+'</button>').join('');
$('key').innerHTML=core.LETTERS.map(l=>'<label>'+l+'<input id="key-'+l+'" maxlength="64" autocomplete="off" type="text"></label>').join('');
function restore(){
  let stored={};
  try{stored=JSON.parse(localStorage.getItem(storeKey))||{}}catch{}
  const p=stored.settings||{};
  log=Array.isArray(stored.log)?stored.log:[];
  for(const [id,fallback] of Object.entries(defaults)){
    const el=$(id),value=p[id]??fallback;
    if(typeof fallback==='boolean')el.checked=value===true;
    else {
      el.value=value;
      if(el.value===''||!el.validity.valid)el.value=fallback;
    }
  }
  if(Number.isSafeInteger(p.trialsPerRound)&&p.trialsPerRound>0)customTrials=p.trialsPerRound;
  trialCount.value=customTrials??game.suggestedTrials(+$('n').value);
  for(const l of core.LETTERS)$('key-'+l).value=p.key?.[l]||game.letterKey[l];
  lastVolume=+p.volume||+stored.lastVolume||80;
}
function settings(){
  const s={};
  for(const [id,fallback] of Object.entries(defaults)){
    const el=$(id);
    s[id]=typeof fallback==='boolean'?el.checked:typeof fallback==='number'?
      (el.value!==''&&el.validity.valid?+el.value:fallback):el.value;
  }
  if(s.stereo)s.voice='recorded';
  s.trialsPerRound=customTrials??game.suggestedTrials(s.n);
  s.key=Object.fromEntries(core.LETTERS.map(l=>[l,$('key-'+l).value.trim()||game.letterKey[l]]));
  return s;
}
let warm=null,warmTimer,saveTimer;
function planKey(s){
  return JSON.stringify([s.stereo,s.n,s.trialsPerRound,s.carry,s.count,s.directions,s.probability,s.prefix,s.suffix,s.mode,s.key]);
}
// Fetch only the first playable prompt once settings have settled. Speech
// playback and context unlock still happen inside the user's tap.
function warmFirst(){
  clearTimeout(warmTimer);
  warmTimer=setTimeout(()=>{
    if(run||previewing)return;
    const s=settings();
    if(s.voice!=='recorded')return;
    const key=planKey(s);
    if(warm?.key===key)return;
    const plan=game.planRound(s);
    warm={key,plan};
    speech.preload(plan.ensure(0).trial);
  },220);
}
function saveSoon(){
  clearTimeout(saveTimer);saveTimer=setTimeout(save,220);
}
function save(){clearTimeout(saveTimer);
  // An omitted count follows N. An explicit count stays fixed across level changes.
  const prefs=settings();
  if(customTrials===null)delete prefs.trialsPerRound;
  prefs.voice=$('voice').value;
  try{localStorage.setItem(storeKey,JSON.stringify({settings:prefs,log,lastVolume}))}
  catch{$('toast').textContent='This browser could not save your settings or history.';$('toast').classList.add('visible')}
}
function volume(){
  const v=+$('volume').value;
  if(v)lastVolume=v;
  $('percent').textContent=v?v+'%':'Muted';
  $('volume').setAttribute('aria-valuetext',$('percent').textContent);
  $('mute').textContent=v?'Mute':'Unmute';
  player.setPremiseVolume(v/100);
  if(run)run.config.volume=v;
}
const demoLines=game.stereoRows(game.headphoneDemo().trial)[0];
$('sound-solos').innerHTML=demoLines.map((text,i)=>
  '<button type="button" data-lane="'+i+'" aria-label="Hear '+game.positions[i].toLowerCase()+' only. '+escape(voiceNames[i])+'. '+escape(text)+'"><span>'+
  '<svg width="11" height="12" viewBox="0 0 11 12" aria-hidden="true"><path d="M1 1L10 6L1 11Z" fill="currentColor"/></svg>'+
  game.positions[i]+'</span><small>'+escape(voiceNames[i])+'</small><b>'+escape(text)+'</b></button>').join('');
function resetDemo(){
  $('sound-note').textContent='Tap a voice to hear it alone. If either side plays in both ears, turn off mono audio on your device.';
  for(const b of document.querySelectorAll('[data-lane]'))b.classList.remove('playing');
}
async function demo(lane){
  silence();
  const token=generation,s=settings();
  if(!s.volume){$('sound-note').textContent='Raise the premise volume to hear the example.';return}
  previewing=true;
  $('sound-note').textContent=lane==null?'All three positions · One premise':game.positions[lane]+' only';
  for(const b of document.querySelectorAll('[data-lane]'))b.classList.toggle('playing',lane==null||+b.dataset.lane===lane);
  try{
    const entry=game.headphoneDemo(lane);
    const ready=player.prepareTrial(entry.trial,parts(s));
    await narrate(entry,{...s,readKey:false},token,ready);
    if(token===generation)resetDemo();
  }catch{
    if(token===generation){resetDemo();$('sound-note').textContent='Audio is unavailable. Open the file in a full browser and try again.'}
  }finally{
    if(token===generation)previewing=false;
  }
}
$('stereo-demo').onclick=()=>demo();
$('sound-solos').onclick=e=>{
  const b=e.target.closest('button[data-lane]');
  if(b)demo(+b.dataset.lane);
};
function stereoCard(trial){
  return game.stereoRows(trial).map((row,i)=>{
    const digits=[trial.numberPrefixes?.[i]?'Before '+trial.numberPrefixes[i]:'',
      trial.numberSuffixes?.[i]?'After '+trial.numberSuffixes[i]:''].filter(Boolean);
    return '<div class="sound-group"><p>'+['Premise '+(i+1),...digits].join(' · ')+'</p>'+
      '<div class="sound-channels">'+row.map((text,j)=>'<div><small>'+game.positions[j]+'</small>'+escape(text)+'</div>').join('')+
      '</div></div>';
  }).join('');
}

const normalRule=$('compare-rule').innerHTML;
function showExamples(s) {
  $('example-count').textContent='10 examples · '+s.count+' premise'+(s.count>1?'s':'')+' · '+s.directions+' directions';
  const [first,match,different]=game.comparison(s.count,s.directions);
  $('comparison').innerHTML='<p><strong>Earlier</strong> · '+first+'</p><p><strong>Match</strong> · '+match+
    ' B becomes R, C becomes T'+(s.count>1?' and J becomes V':'')+'. Each link reads in reverse with the opposite direction.</p>'+
    '<p><strong>Different</strong> · '+different+' No single letter mapping keeps every link.</p>'+
    (s.count===1?'<p class="small">With just one premise, you can swap the two roles. North and south share one axis, east and west another. Choose two or three premises to compare how the links join up.</p>':'');
  $('compare-rule').innerHTML=s.stereo?
    '<strong>Keep the three voices together.</strong> Compare left with left, centre with centre and right with right. '+
    'Use one consistent renaming of the letters throughout the trial. Swapping both endpoints and reversing the direction preserves a link. '+
    (s.count>1?'You can reorder whole trios. The same order must work for all three positions. ':'With one trio each position tests a compass axis. North and south share an axis, as do east and west. ')+
    'A match requires every link. Compare optional digits separately in the order heard.':normalRule;
  if(s.stereo){
    const {before,same,different}=game.headphoneComparison(s.count,s.directions);
    const centre=t=>core.renderStatement(t.tracks[1].premises[0]);
    $('comparison').innerHTML='<div class="compare-trios"><strong>Earlier trial</strong>'+stereoCard(before)+
      '<strong>Match</strong>'+stereoCard(same)+'</div>'+
      '<p>The letters have changed. '+(s.count>1?'The trios have moved together in reverse order. ':'')+
      'Each statement has its endpoints and direction reversed, so all '+3*s.count+' links still match.</p>'+
      '<p><strong>Different</strong> · In the first trio, change only the centre from “'+escape(centre(same))+'” to “'+escape(centre(different))+
      '”. Now '+(3*s.count-1)+' of '+(3*s.count)+' links match. The trial is different.</p>';
  }
  $('examples').innerHTML=range(10).map(n=>{
    const {trial,worlds,links}=game.example(n-1,s.count,s.directions,s.stereo);
    const text=Object.entries(worlds).map(([l,w])=>l+' — '+w).join(' · ');
    return '<details class="example" '+(n===1?'open':'')+'><summary><span>'+String(n).padStart(2,'0')+'</span>'+
      game.lines(trial).join('. ')+'.</summary><p class="outline">'+escape(text)+'</p>'+
      links.map(l=>'<p>'+escape(l)+'</p>').join('')+'<button type="button" class="small-btn" data-example="'+(n-1)+'">Hear premises</button></details>';
  }).join('');
}
function refresh(changed){
  warmFirst();
  const s=settings(),silent=s.voice==='off',manual=s.cadence==='manual';
  const pace=manual||silent&&!s.interval?'Manual':s.interval?s.interval+' s '+(s.cadence==='after'?'to think':'per trial'):'Continuous speech';
  const valid=trialCount.validity.valid, size=s.trialsPerRound;
  const noComparison=size<=s.n&&!s.carry;
  const interval=size===1?'each trial':'every '+trialLabel(size);
  $('short').textContent=pace+' · '+duration(s.duration)+' · '+(valid?duration(s.loci)+' of Imagi Loci '+interval:'Check trial count');
  $('autoTrials').hidden=customTrials===null&&valid;
  $('autoTrials').textContent='Use 10 × N ('+trialLabel(game.suggestedTrials(s.n))+')';
  $('round-help').textContent=!valid?'Enter a whole number of trials, starting at 1.':
    noComparison?'A fresh '+s.n+'-back round needs at least '+trialLabel(s.n+1)+' for one comparison. Increase the count or carry N-back across rounds.':
    customTrials===null?'The trial count follows 10 × N. Enter your own count to keep it across levels.':
    'Your count stays the same when you change N-back levels.';
  $('round-help').classList.toggle('alert',!valid||noComparison);
  $('headphone-test').hidden=!s.stereo;
  $('android-output').hidden=!(navigator.userAgentData?.platform==='Android'||/Android/i.test(navigator.userAgent||''));
  $('voice').disabled=s.stereo;
  $('voice').hidden=s.stereo;
  $('recorded-label').hidden=!s.stereo;
  if(!previewing)resetDemo();
  $('sound-count').textContent=s.count===1?'1 premise · 3 simultaneous statements · 1 trial':
    s.count+' premises · '+s.count+' groups of three in sequence · 1 trial';
  $('quick-flow').hidden=silent||(!manual&&!s.interval);
  $('key-panel').hidden=s.mode==='free';
  $('digits-panel').hidden=!(s.prefix||s.suffix);
  $('interval-field').hidden=manual;
  $('interval').disabled=manual;
  $('hide').disabled=silent;
  $('guide').disabled=silent;
  $('readKey').disabled=silent;
  $('preview').disabled=silent;
  $('master').hidden=silent;
  $('rate').disabled=$('gap').disabled=$('digits').disabled=silent;
  $('rule').textContent=(noComparison?'This round contains only warm-up trials. ':'Trial '+(s.n+1)+' is your first comparison. Compare it with trial 1. ')+
    (s.stereo?'All '+3*s.count+' links must match in their original headphone positions. '+
      (s.count>1?'Reorder whole trios only. ':'')+'The match percentage applies once per trial.':s.count===1?'A single link tests the compass axis.':'Use the same letter mapping for all '+s.count+' links. A near miss changes one link.');
  $('timing').textContent=manual?'Choose Next trial when you are ready.':s.interval===0?
    (silent?'Text with zero seconds waits for you to advance.':'Flow plays trials continuously with no thinking pause.') :
    (s.cadence==='starts'?'Timing starts with each prompt. Speech always finishes before the next trial.':'The countdown begins after the last word.')+' Choose Flow for continuous speech.';
  const short=s.duration&&!manual&&valid&&s.duration*60<=s.interval*size;
  $('session-help').textContent=short?'This session may end before Imagi Loci. Allow time for '+trialLabel(size)+' and your palace.':
    'Session time includes speech, thinking and Imagi Loci. A spoken trial finishes before time is called.';
  $('session-help').classList.toggle('alert',!!short);
  $('volume-help').textContent=s.voice==='device'?'Device speech uses up to 100% volume. Changes apply to the next phrase.':
    'Above 100% boosts recorded speech. You can adjust this during play.';
  if(!changed||['count','directions','stereo'].includes(changed))showExamples(s);
  for(const b of document.querySelectorAll('[data-example]'))b.disabled=silent;
  volume();
}
// A single cancellation generation covers recorded prompts, device speech,
// the optional spoken key, the palace cue and any pre-scheduled Flow trials.
let generation=0,abortUtterance=null;
function silence(){
  if(run?.live){
    run.elapsed=elapsed();
    run.since=run.since===null?null:now();
    run.live=null;
  }
  generation++;player.cancel();
  abortUtterance?.();
  if(previewing){resetDemo();previewing=false;$('preview').textContent='Test audio';$('feedback').textContent=''}
}
function speak(text,rate,level,token){
  if(token!==generation||level<=0)return Promise.resolve();
  return new Promise((resolve,reject)=>{
    if(!window.speechSynthesis||!window.SpeechSynthesisUtterance){reject(Error('Device voice unavailable'));return}
    const utterance=new SpeechSynthesisUtterance(text);
    utterance.lang='en-US';utterance.rate=rate;utterance.volume=Math.min(1,level/100);
    const finish=err=>{
      clearTimeout(watch);utterance.onend=utterance.onerror=null;abortUtterance=null;
      err?reject(err):resolve();
    };
    const watch=setTimeout(()=>{finish(Error('Device voice timed out'));speechSynthesis.cancel()},Math.min(30000,5000+text.length*120/rate));
    abortUtterance=()=>{finish();speechSynthesis.cancel()};
    utterance.onend=()=>finish();
    utterance.onerror=()=>finish(Error('Device voice unavailable'));
    speechSynthesis.speak(utterance);
  });
}
const parts=s=>({rate:s.rate,gap:s.gap,premiseVolume:s.volume/100,volume:s.digits/100,listeningOnly:true,
  ...(s.stereo?{laneGains:gainIds.map(id=>s[id]/100)}:{})});
const readWorlds=s=>s.mode!=='free'&&s.readKey;
async function narrate(entry,s,token,ready,playing=()=>{}){
  let keyUnavailable=false;
  if(readWorlds(s)){
    const text=Object.entries(entry.worlds).map(([l,w])=>'Letter '+l+'. '+w+'.').join(' ');
    try{
      if(s.voice==='recorded'&&!window.speechSynthesis?.getVoices().length)throw Error('No cue voice');
      playing();
      await speak(text,s.rate,s.volume,token);
    }catch(e){
      if(s.voice!=='recorded')throw e;
      keyUnavailable=true;
      if(run&&token===generation){
        run.config.readKey=false;
        const caption=$('trial').querySelector('h2 + p');
        if(caption)caption.textContent='World cues are shown on screen. Recorded premises will continue.';
      }
    }
  }
  if(token!==generation)return;
  if(s.voice==='recorded'){
    const prepared=await ready;
    if(token!==generation)return;
    if(!prepared)throw Error('Voice file unavailable');
    const ok=await player.schedulePrepared(prepared,{when:player.audioTime()+player.startLead(),onStart:playing}).finished;
    if(token===generation&&(!ok||!await player.drainOutput()))throw Error('Audio interrupted');
    return keyUnavailable;
  }
  playing();
  const t=entry.trial;
  for(let i=0;i<t.premises.length&&token===generation;i++){
    if(t.numberPrefixes)await speak(String(t.numberPrefixes[i]),s.rate,s.digits,token);
    await speak(core.renderStatement(t.premises[i]),s.rate,s.volume,token);
    if(t.numberSuffixes)await speak(String(t.numberSuffixes[i]),s.rate,s.digits,token);
    if(i<t.premises.length-1&&s.gap)await new Promise(resolve=>setTimeout(resolve,s.gap*1000));
  }
}
async function preview(index){
  const stop=previewing&&index==null;
  silence();
  if(stop)return;
  const s=settings(), token=generation;
  if(s.voice==='off')return;
  previewing=true;$('preview').textContent='Cancel test';$('feedback').textContent='Preparing audio…';
  try{
    if(!s.volume&&(!(s.prefix||s.suffix)||!s.digits||index!=null)){
      $('feedback').textContent='Audio is muted. Raise the premise volume to hear the recording.';return;
    }
    const entry=index==null?game.audioSample(s):game.example(index,s.count,s.directions,s.stereo);
    if(index!=null)s.readKey=false;
    const ready=s.voice==='recorded'?player.prepareTrial(entry.trial,parts(s)).catch(()=>null):null;
    const keyUnavailable=await narrate(entry,s,token,ready,()=>{
      if(token!==generation)return;
      $('preview').textContent='Stop audio';
      $('feedback').textContent=game.lines(entry.trial).join('. ');
    });
    if(token===generation)$('feedback').textContent=keyUnavailable?'Audio test complete. Device voice unavailable for world cues.':'Audio test complete.';
  }catch{
    if(token===generation)$('feedback').textContent=s.voice==='device'?'Device voice unavailable. Choose Piper to use the built-in recordings.':'Audio unavailable. Check the connection or choose a different voice.';
  }finally{
    if(token===generation){previewing=false;$('preview').textContent='Test audio'}
  }
}
function elapsed(){return run.live?.time?run.live.time():run.elapsed+(run.since===null?0:now()-run.since)}
function freeze(){run.elapsed=elapsed();run.since=null}
function left(){return run.limit?Math.max(0,run.limit-elapsed()):Infinity}
function current(){return run.round[run.i]}
function stage(phase,length=0){
  clearTimeout(run.loadingMessage);
  run.phase=phase;run.span=length;run.until=elapsed()+length;
}
function position(){return run.rounds*run.plan.size+run.i+1}
function progress(){
  const current=run.i+1, total=run.plan.size;
  return '<div class="meta-row"><span class="level-tag">Round '+(run.rounds+1)+' · '+run.config.n+'-back</span>'+
    '<div class="progress"><progress aria-label="Trial in round" value="'+current+'" max="'+total+'"></progress>'+
    '<span class="small">'+current+' / '+total+'</span></div></div>';
}
function logicReview(r){
  const verdict='<strong>'+(r.match?'Match':'Different')+'</strong>';
  if(!r.laneMatches)return '<p>'+verdict+' · '+escape(r.renaming)+'. '+
    (r.match?'Every link is preserved.':'Even the closest mapping leaves premise '+(r.changed+1)+(r.channel?' on the '+escape(r.channel.toLowerCase()):'')+' unmatched.')+'</p>';
  const total=3*r.laneMatches.length;
  const grid='<table class="logic-grid"><thead><tr><th scope="col">Now / earlier</th>'+
    game.positions.map(label=>'<th scope="col">'+label+'</th>').join('')+'</tr></thead><tbody>'+
    r.laneMatches.map((row,i)=>'<tr><th scope="row">'+(i+1)+' / '+(r.groupOrder[i]+1)+'</th>'+
      row.map(ok=>ok?'<td>Match</td>':'<td class="miss">Differs</td>').join('')+'</tr>').join('')+'</tbody></table>';
  const detail=r.difference?'<p>In trio '+(r.changed+1)+', the '+escape(r.channel.toLowerCase())+' voice said “'+
    escape(r.difference.spoken)+'”. Under this mapping the earlier link reads “'+escape(r.difference.expected)+'”.</p>':'';
  return '<p>'+verdict+' · '+r.matchedLinks+' of '+total+' links match</p>'+grid+detail+
    '<p class="small">'+(r.match?'Matching':'Closest')+' letter mapping · '+escape(r.renaming)+'</p>';
}
function reviewLines(rows,grouped){
  return rows.map((line,i)=>(grouped&&rows.length>1?'Trio '+(i+1)+' · ':'')+escape(line)).join(grouped?'<br>':'. ');
}
function review(results){
  return results.map(r=>'<div class="review-row"><strong>Trial '+r.position+' · '+reviewLines(r.lines,r.stereo)+'</strong>'+
    (r.mapping?'<p>'+escape(r.mapping)+'</p>':'')+(r.notes?'<p>'+escape(r.notes)+'</p>':'')+
    (r.against?'<details><summary>Compare with trial '+r.against+'</summary><p>'+reviewLines(r.earlier,r.stereo)+'</p>'+
    logicReview(r)+
    ['Before','After'].map(l=>r[l]?'<p>'+l+' · '+escape(r[l])+'</p>':'').join('')+'</details>':'<p class="small">Warm-up</p>')+'</div>').join('');
}
function mappingForm(entry){
  const fields=entry.trial.letters.map(l=>'<label><span>World '+l+'</span><input data-world="'+l+'" maxlength="64" value="'+escape(entry.worlds[l])+'" placeholder="Imagine a setting"></label>');
  entry.trial.premises.forEach((p,i)=>{
    const key=p.subject+' '+p.relation+' '+p.object;
    const label=entry.trial.tracks?'Trio '+(1+Math.floor(i/3))+' · '+game.positions[i%3]+' · ':'';
    fields.push('<label><span>'+label+key+'</span><input data-link="'+i+'" aria-label="'+label+core.renderStatement(p)+'" maxlength="120" value="'+escape(entry.notes[key])+'" placeholder="What does this link mean?"></label>');
  });
  return '<details><summary>My world map · optional</summary><p class="small">Use the same meaning for repeated directions. These notes appear in your palace review. The timer keeps running.</p><div class="note">'+fields.join('')+'</div></details>';
}
function render(){
  const {phase,paused,config:s,rounds,i,error}=run;
  const size=run.plan.size;
  const entry=current(),palace=phase==='guide'||phase==='loci',thinking=phase==='think';
  let body='',actions='',after='',title='',caption='';
  if(error){
    title='Audio paused';
    caption=error;
    actions=button('retry','Retry','primary')+button('text','Continue with text')+
      (readWorlds(s)?button('noKey','Skip spoken key'):'');
  }else if(paused){
    title='Paused';caption='Both timers are paused.';
    actions=button('pause','Resume','primary');
  }else if(palace){
    title='Imagi Loci';caption='Now build your learning palace.'+(run.cueMissed?' The voice cue was unavailable.':'');
    body='<div class="challenge-card"><p class="challenge-core">Walk your familiar route.</p><p class="challenge-extra">At each stop, recall one world. Bring its connections to life, then remember the compass pattern.</p></div>';
    actions=(phase==='guide'?button('beginLoci','Start timer now','primary'):'')+button('pause','Pause');
    after='<details class="review"><summary>Revisit '+trialLabel(size)+'</summary>'+review(run.results.slice(-size))+'</details>';
  }else{
    const hidden=s.hide&&s.voice!=='off'&&!run.revealed;
    title=thinking?'Build your world':'Listen to the premises';
    caption=entry.target?'Compare with trial '+(position()-s.n)+'. '+(s.stereo?
      (s.count===1?'Compare all three positions.':'Keep each trio together and use one letter mapping.'):'Keep one letter mapping for the whole pattern.'):
      !s.carry&&size<=s.n?'Warm-up · This round ends before the first comparison.':
      'Warm-up · Hold this pattern. Your first comparison is trial '+((s.carry?0:rounds*size)+s.n+1)+'.';
    const key=Object.entries(entry.worlds).filter(([,w])=>w).map(([l,w])=>l+' — '+escape(w)).join(' · ');
    body='<div class="challenge-card">'+(hidden?'<p class="challenge-core">Imagine the connections.</p>':
      (entry.trial.tracks?stereoCard(entry.trial):'<p class="challenge-core">'+game.lines(entry.trial).map(line=>'<span>'+escape(line)+'</span>').join('')+'</p>')+
      (key?'<p class="challenge-extra" id="legend">'+key+'</p>':'<p class="small" id="legend">Give each letter a world from a different field.</p>'))+
      (s.hide&&s.voice!=='off'?button('reveal',hidden?'Reveal prompt':'Conceal prompt','small-btn'):'')+'</div>';
    if(thinking||phase==='listen'||phase==='loading'){
      actions=(phase==='loading'?'':button('advance',i+1===size?'Begin Imagi Loci':'Next trial','primary'))+button('pause','Pause')+
        (s.voice!=='off'&&phase!=='loading'?button('replay','Replay'):'');
    }
    if(thinking&&!hidden)after=mappingForm(entry);
  }
  const timed=run.span>0;
  $('trial').innerHTML=progress()+'<h2>'+title+'</h2><p class="small" style="margin-top:8px">'+caption+'</p>'+body+
    '<div class="panel"><div class="timer-line"><div class="status">'+(error?'Narration unavailable':paused?'Paused':phase==='guide'?'Listening':palace?'Consolidation':thinking?'Thinking':'Trial '+position())+'</div>'+
    '<div id="timer" class="timer" role="timer">'+(timed?'':thinking?'∞':'')+'</div></div>'+
    (timed?'<div class="timer-track"><span id="timerBar"></span></div>':'')+'<div class="actions">'+actions+button('end','End session','subtle')+'</div>'+after+'</div>';
  updateTime();
}
function updateTime(){
  const ms=Math.max(0,run.until-elapsed());
  const label=run.limit?time(left())+' left':time(elapsed())+' elapsed';
  if($('sessionTime').textContent!==label)$('sessionTime').textContent=label;
  if($('timerBar')){
    const value=time(ms);
    if($('timer').textContent!==value)$('timer').textContent=value;
    $('timerBar').style.transform='scaleX('+Math.min(1,ms/run.span)+')';
  }
}
function tick(){
  if(!run||run.paused)return;
  if(run.live){run.live.sync();if(run&&!run.paused)updateTime();return}
  updateTime();
  if(!left()&&run.phase!=='listen'){end();return}
  if(run.span&&elapsed()>=run.until){
    if(run.phase==='think')advance();
    else if(run.phase==='loci'){
      run.rounds++;checkpoint();
      if(left())newRound();else end();
    }
  }
}
function record(){
  const index=position();
  if(run.results.length>=index)return;
  run.results.push(game.summary(current(),index,run.config.n));
}
function checkpoint(){
  if(!run.results.length)return;
  const {date,config:s,rounds,results}=run;
  const summary={date,n:s.n,stereo:s.stereo,trialsPerRound:s.trialsPerRound,count:s.count,directions:s.directions,rounds,total:results.length,
    seconds:Math.floor(elapsed()/1000),recent:results.slice(-10)};
  log=[summary,...log.filter(l=>l.date!==date)].slice(0,20);
  save();
}
function historyView(){
  $('history').querySelector('summary').textContent='Training history ('+log.length+')';
  if(!$('history').open){$('recents').replaceChildren();return}
  $('recents').innerHTML=log.length?log.map(l=>'<details><summary>'+escape(new Date(l.date).toLocaleString())+' · '+l.total+' trials</summary>'+
    '<p>'+l.n+'-back · '+(l.stereo?'Headphones · ':'')+l.count+' premise'+(l.count===1?'':'s')+' · '+l.directions+' directions · '+l.rounds+' Imagi Loci</p>'+
    review(l.recent)+'</details>').join('')+
    '<p class="small">The latest ten trials from each of your last twenty sessions are saved here.</p><div class="actions">'+
    button('export','Export history','small-btn')+button('clear','Clear history','small-btn danger')+'</div>':
    '<p>Complete a trial to start your history.</p>';
}
function audioError(token){
  if(!run||generation!==token)return;
  // A missing device voice must not leave an eyes-free session stuck.
  if(run.config.voice==='device'&&!run.fallback){
    run.fallback=true;run.config.voice='recorded';run.config.readKey=false;
    restartAudio();present();return;
  }
  silence();run.audio.clear();freeze();run.paused=true;player.pausePlayback();mediaState('paused');
  run.error='Check your audio connection and try again. Spoken world cues need a device voice. You can also continue reading the prompts.';
  render();
}
function ready(i){
  if(i>=run.plan.size||run.config.voice!=='recorded')return null;
  if(!run.audio.has(i)){
    const trial=run.plan.ensure(i).trial;
    const r=run;
    const pending=player.prepareTrial(trial,parts(run.config)).catch(()=>{
      if(r.audio.get(i)===pending)r.audio.delete(i);
      return null;
    });
    run.audio.set(i,pending);
  }
  return run.audio.get(i);
}
function ahead(i,token){
  // Budget generation and decoding across tasks. Never start it ahead of
  // scheduling the current audio, even at the fastest playback rate.
  const batch=run.plan;
  setTimeout(()=>{
    if(generation!==token||!run||run.plan!==batch)return;
    if(i+2>=batch.size)speech.preloadGuide(run.config.guide);
    if(i+1<batch.size)ready(i+1);
    if(i+2<batch.size)speech.preload(batch.ensure(i+2).trial);
  },45);
}
// The game still generates each trial as it goes. Keep a small, cancellable
// window of real prompts on the audio clock. JS timers paint the UI only:
// the next trial is already scheduled before a thinking or palace interval.
function canQueue(s){
  return s.voice==='recorded'&&!readWorlds(s)&&s.cadence!=='manual';
}
// An async function resolving from cached PCM only yields a microtask. Give
// the browser a real turn between trials so play, pause and paint can run
// during a long mobile refill. This also works when page timers are throttled.
const yieldForPlayback=(()=>{
  if(typeof MessageChannel==='undefined')return ()=>Promise.resolve();
  const tasks=[],channel=new MessageChannel();
  channel.port1.onmessage=()=>tasks.shift()?.();
  return ()=>new Promise(resolve=>{tasks.push(resolve);channel.port2.postMessage(0)});
})();
function startQueue(){
  const owner=run,s=owner.config,token=generation;
  const events=[];
  let plan=owner.plan,i=owner.i,round=owner.rounds,when=elapsed();
  let pending=0,busy=false,closed=false,retryAfter=0,primed=false;
  const queue=owner.live={sync,time:null,completed:false};
  // Downloading or decoding the first voices is not training time. Start
  // the session clock once that complete prompt can actually be scheduled.
  const coldStart=!owner.startedAudio&&!owner.results.length&&owner.phase==='loading';
  if(coldStart){when=0;queue.time=()=>0}
  const valid=()=>owner===run&&owner.live===queue&&token===generation&&!owner.paused;
  const add=(at,kind,extra)=>events.push({at,kind,...extra});
  const limit=owner.limit||Infinity;
  // A phone can defer page timers for a minute. Cover that interval while
  // retaining a hard cap on live sources, including in Until I stop sessions.
  const mobile=navigator.userAgentData?.mobile||/Android|iPhone|iPad|iPod/i.test(navigator.userAgent||'')||
    (navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  function needsAudio(){
    const background=mobile||document.hidden;
    return pending<3||(pending<(background?112:12)&&when-elapsed()<(background?75000:12000));
  }
  let offset,tail=0;
  function startClock(){
    offset=elapsed()-player.audioTime()*1000;
    queue.time=()=>offset+player.audioTime()*1000;
  }
  function finishAtLimit(){
    closed=true;
    const drain=Math.max(100,player.outputDrainMs?.()||0);
    add(Math.max(limit,tail+drain),'end');
  }

  function nextRound(){
    plan=game.planRound(s,plan.history());
    i=0;round++;
  }
  // Resume a user-paused countdown without repeating its previous speech.
  if(owner.phase==='think'){
    when=Math.max(when,owner.until);
    add(Math.min(when,limit),'complete');
    i++;
  }else if(owner.phase==='loci'){
    when=Math.max(when,owner.until);
    nextRound();
  }else if(owner.phase==='guide'){
    i=plan.size;
  }

  function sync(through=Infinity){
    if(!valid())return;
    const time=Math.min(elapsed(),through);
    let changed=false;
    // Consume transitions in time order, even if one callback spans a whole
    // round. A trial is added to history only after it actually plays.
    while(events.length&&events[0].at<=time+.1){
      const e=events.shift();
      if(e.kind==='end'){
        // A background callback may wake much later than the final sound.
        if(owner.phase==='loci'&&owner.until<=e.at+.1)owner.rounds++;
        queue.time=()=>e.at;
        owner.since=null;
        end();return;
      }
      if(e.kind==='device'){
        restartAudio();guide();return;
      }
      if(e.kind==='listen'){
        pending--;
        queue.completed=false;
        if(e.round!==owner.rounds){
          owner.rounds=e.round;
          checkpoint();
          owner.plan=e.plan;owner.round=e.plan.entries;
        }
        owner.i=e.i;owner.revealed=false;
      }else if(e.kind==='guide'||e.kind==='loci'){
        if(owner.phase!=='guide')checkpoint();
        owner.cueMissed=!!e.missed;
      }else if(e.kind==='complete'){
        queue.completed=true;
        record();continue;
      }
      stage(e.kind,e.span||0);
      owner.until=e.at+(e.span||0);
      changed=true;
    }
    if(changed){
      render();
      if(window.scrollY>0)window.scrollTo(0,0);
    }
    if(!busy&&!closed&&time>=retryAfter&&needsAudio())fill();
  }

  function schedule(buffer){
    const lead=primed ? .025 : player.startLead();
    const ticket=player.schedulePrepared(buffer,{when:Math.max(player.audioTime()+lead,(when-offset)/1000)});
    primed=true;
    const start=offset+ticket.startTime*1000;
    tail=start+buffer.duration*1000;
    owner.startedAudio=true;
    function interrupted(){
      if(!valid())return; // A deliberate cancellation invalidates the queue first.
      // A delayed timer may still be showing an earlier prompt. Commit only
      // the completed predecessors and retry the interrupted prompt intact.
      closed=true;
      sync(start);
      if(valid())audioError(token);
    }
    ticket.finished.then(ok=>{if(ok)sync();else interrupted()},interrupted);
    return start;
  }
  async function palace(){
    if(s.guide==='device'){
      add(when,'device');closed=true;return;
    }
    let missed=false;
    if(s.guide!=='off'){
      let cue;
      try{cue=await player.prepareGuide(s.guide,s.rate)}catch{}
      if(!valid())return;
      if(cue&&elapsed()<limit){
        when=schedule(cue);
        add(when,'guide');
        when+=cue.duration*1000;
      }else missed=true;
    }
    const span=s.loci*60000;
    add(when,'loci',{span,missed});
    when+=span;
    if(when<limit)nextRound();
  }

  async function fill(){
    busy=true;
    try{
      if(offset===undefined){
        const ready=await player.prepare();
        if(!valid())return;
        if(!ready)throw Error('Audio unavailable');
        if(!coldStart)startClock();
      }
      // Limit work and memory independently of N, round length and session
      // length. Enqueue real speech on both sides of long silent intervals.
      while(valid()&&!closed&&needsAudio()){
        if(primed&&s.stereo){
          await yieldForPlayback();
          if(!valid())return;
        }
        if(when>=limit||elapsed()>=limit){
          finishAtLimit();break;
        }
        if(i===plan.size){
          await palace();continue;
        }
        const entry=plan.ensure(i);
        const buffer=await player.prepareTrial(entry.trial,parts(s));
        if(!valid())return;
        if(offset===undefined)startClock();
        if(elapsed()+(primed?25:player.startLead()*1000)>=limit){finishAtLimit();break}
        const start=schedule(buffer),finish=start+buffer.duration*1000;
        add(start,'listen',{round,plan,i});pending++;
        const gap=s.interval*1000;
        when=s.cadence==='starts'?Math.max(start+gap,finish):finish+gap;
        if(when>finish)add(finish,'think',{span:when-finish});
        add(Math.max(finish,Math.min(when,limit)),'complete');
        if(when>=limit){
          // Let the last spoken phrase reach the device before releasing it.
          finishAtLimit();break;
        }
        i++;
        if(i===plan.size)speech.preloadGuide(s.guide);
        else if(!s.stereo&&i+1<plan.size)speech.preload(plan.ensure(i+1).trial);
      }
    }catch(error){
      if(!valid())return;
      // A slow fetch for a future prompt must not interrupt the current one.
      if(when>elapsed()){
        retryAfter=Math.min(when,elapsed()+1000);
      }else{
        sync();
        if(!valid())return;
        if(i<plan.size){
          owner.plan=plan;owner.round=plan.entries;owner.rounds=round;owner.i=i;
          stage('loading');
        }
        audioError(token);
      }
    }finally{busy=false}
  }
  fill();
}
async function present(){
  const token=generation,s=run.config;
  run.revealed=false;
  const started=elapsed();
  try{
    if(s.voice!=='off'){
      stage('loading');render();
      run.loadingMessage=setTimeout(()=>{
        if(token===generation&&run?.phase==='loading')$('trial').querySelector('h2').textContent='Preparing audio…';
      },300);
      if(canQueue(s)){startQueue();return}
      const audio=ready(run.i);
      if(audio&&!await audio)throw Error('Voice file unavailable');
      if(token!==generation)return;
      stage('listen');render();
      run.startedSpeech=elapsed();
      if(s.voice==='recorded')ahead(run.i,token);
      await narrate(current(),s,token,audio);
      if(token!==generation)return;
    }else run.startedSpeech=started;
    if(!left()){record();end();return}
    const manual=s.cadence==='manual'||(s.voice==='off'&&s.interval===0);
    const delay=s.interval*1000-(s.cadence==='starts'?elapsed()-run.startedSpeech:0);
    if(!manual&&delay<=0){advance();return}
    stage('think',manual?0:delay);render();
  }catch{audioError(token)}
}
function restartAudio(){
  silence();run.audio.clear();
}
function advance(){
  if(!run||run.paused||['loading','guide','loci'].includes(run.phase))return;
  if(run.live||run.phase!=='think')restartAudio();
  record();
  if(!left()){end();return}
  if(run.i+1===run.plan.size){checkpoint();guide();return}
  run.audio.delete(run.i);run.i++;
  run.plan.ensure(run.i);
  if(window.scrollY>0)window.scrollTo(0,0);
  present();
}
async function guide(){
  const token=generation,s=run.config;
  run.cueMissed=false;stage('guide');render();window.scrollTo(0,0);
  try{
    if(s.voice!=='off'&&s.guide!=='off'){
      if(s.guide==='device')await speak('Now build your learning palace.',s.rate,s.volume,token);
      else if(!await player.playGuide(s.guide,s.rate))throw Error('Cue unavailable');
    }
    if(token===generation)beginLoci();
  }catch{
    if(token!==generation)return;
    run.cueMissed=true;
    player.chime();beginLoci();
  }
}
function beginLoci(){
  restartAudio();
  stage('loci',run.config.loci*60000);render();
  if(canQueue(run.config))startQueue();
}
function newRound(){
  const prev=run.plan?.history();
  run.i=0;run.audio.clear();
  run.plan=run.rounds===0&&warm?.key===planKey(run.config)?warm.plan:game.planRound(run.config,prev);
  warm=null;run.round=run.plan.entries;
  run.plan.ensure(0);
  window.scrollTo(0,0);present();
}
function pause(){
  if(!run)return;
  if(!run.paused){
    run.live?.sync();
    if(!run||run.paused)return;
  }
  if(run.paused){
    run.paused=false;run.since=now();run.error='';
    player.resumePlayback();mediaState('playing');
    if(canQueue(run.config)&&['think','loci'].includes(run.phase)){render();startQueue();return}
    if(run.phase==='guide')guide();
    else if(['loading','listen'].includes(run.phase))present();
    else render();
  }else{
    // In Flow, a delayed next prompt or palace cue can leave the previous
    // trial on screen after its final sample. Resume at the next boundary.
    if(run.live?.completed&&run.phase==='listen')stage('think');
    restartAudio();freeze();run.paused=true;player.pausePlayback();mediaState('paused');render();
  }
}
function mediaState(state){
  if(!run?.controls)return;
  try{navigator.mediaSession.playbackState=state}catch{}
}
function startPlayback(){
  const session=run;
  const controls=session.controls={
    stereo:session.config.stereo,
    androidMedia:session.config.androidMedia,
    paused:()=>run!==session||session.paused,
    pause:()=>{if(run===session&&!run.paused)pause()},
    resume:()=>{if(run===session&&run.paused)pause()}
  };
  player.beginPlayback(controls);
  const media=navigator.mediaSession;
  if(!media)return;
  try{
    media.metadata=new MediaMetadata({title:'Cross-domain Worlds',artist:session.config.n+'-back · Emergent Imagination'});
  }catch{}
  const actions={play:controls.resume,pause:controls.pause,
    stop:()=>{if(run===session)end()},
    nexttrack:()=>{if(run===session)advance()},
    previoustrack:()=>{if(run===session&&!run.paused&&['think','listen'].includes(run.phase)){restartAudio();present()}}
  };
  for(const [action,handler] of Object.entries(actions)){
    try{
      media.setActionHandler(action,()=>{
        if(run!==session)return;
        // Hardware controls can arrive before timers resume after screen lock.
        run.live?.sync();
        if(run===session)handler();
      });
    }catch{}
  }
  mediaState('playing');
  session.detach=()=>{
    for(const name of Object.keys(actions)){try{media.setActionHandler(name,null)}catch{}}
    mediaState('none');
    try{media.metadata=null}catch{}
  };
}
function start(flowOnly=false){
  silence();
  quickFlow=flowOnly;
  const s=settings();
  if(flowOnly){s.interval=0;s.cadence='starts'}
  // A local file viewer may refuse History API writes. In-game navigation still works.
  try{if(!history.state?.crossPlaying)history.pushState({crossPlaying:true},'')}catch{}
  run={config:s,limit:s.duration*60000,elapsed:0,since:now(),paused:false,date:Date.now(),
    i:0,rounds:0,results:[],audio:new Map(),error:''};
  if(s.voice!=='off'){
    startPlayback();
    if(s.voice==='recorded'||['heart','emma'].includes(s.guide))player.prepare();
  }
  $('live').append($('master'));
  $('master').hidden=s.voice==='off';
  $('setup').hidden=$('done').hidden=true;$('playing').hidden=false;
  clock=setInterval(tick,100);
  newRound();
}
function end(back=false){
  run?.detach?.();silence();clearInterval(clock);player.release();
  if(!run)return;
  if(run.phase==='think')record();
  freeze();checkpoint();
  $('playing').hidden=true;
  $('master-home').before($('master'));
  const {rounds,results}=run;
  run=null;
  $('trial').replaceChildren();
  if(!back){
    $('done').hidden=false;
    $('done').innerHTML='<nav class="session-nav">'+button('back','‹ Back to settings','small-btn')+
      '<a class="back-link" href="./">All worlds</a></nav><h2>Session complete</h2><p class="lead">'+results.length+
      ' trials · '+rounds+' Imagi Loci</p><div class="actions">'+button('again','Start another session','primary')+
      button('back','Change settings')+'</div>'+(results.length?'<details class="review"><summary>Review this session</summary>'+review(results)+'</details>':'');
    window.scrollTo(0,0);
  }
}
function setup(){
  run?.live?.sync();
  if(run)end(true);
  $('done').hidden=$('playing').hidden=true;
  $('setup').hidden=false;$('done').replaceChildren();
  $('feedback').textContent='';historyView();refresh();window.scrollTo(0,0);
}
function change(e){
  const id=e.target.id;
  if(id==='n'&&customTrials===null)trialCount.value=game.suggestedTrials(+$('n').value);
  if(e.target===trialCount&&trialCount.validity.valid)customTrials=trialCount.valueAsNumber;
  if(id==='volume'){volume();saveSoon();return}
  if(run||!id)return;
  silence();$('feedback').textContent='';
  refresh(id);saveSoon();
}
$('app').addEventListener('input',e=>{
  const input=e.target;
  if(!run||input.id){change(e);return}
  const entry=current();
  if(input.dataset.world){
    entry.worlds[input.dataset.world]=input.value;
    $('legend').textContent=Object.entries(entry.worlds).filter(([,v])=>v.trim()).map(([l,w])=>l+' — '+w).join(' · ')||'Give each letter a world from a different field.';
  }else if(input.dataset.link!==undefined){
    const p=entry.trial.premises[+input.dataset.link];
    entry.notes[p.subject+' '+p.relation+' '+p.object]=input.value;
  }
});
$('options').addEventListener('change',save);
$('mute').onclick=()=>{$('volume').value=+$('volume').value?0:lastVolume;volume();save()};
$('preview').onclick=()=>preview();
$('quick-flow').onclick=()=>{if($('options').reportValidity()){save();start(true)}};
$('autoTrials').onclick=()=>{
  customTrials=null;
  trialCount.value=game.suggestedTrials(+$('n').value);
  refresh('trialsPerRound');save();
};
$('restore').onclick=()=>{
  for(const l of core.LETTERS)$('key-'+l).value=game.letterKey[l];
  silence();save();
};
$('options').onsubmit=e=>{e.preventDefault();save();start()};
$('app').addEventListener('click',e=>{
  const b=e.target.closest('button');
  if(!b||b.disabled)return;
  if(b.dataset.seconds!==undefined){$('interval').value=b.dataset.seconds;change({target:$('interval')});return}
  if(b.dataset.example!==undefined){preview(+b.dataset.example);return}
  // Touch controls may arrive before the first timer after a screen lock.
  if(run?.live && ['advance','replay','end','back','beginLoci','reveal'].includes(b.dataset.do)){
    run.live.sync();
    if(!run)return;
  }
  switch(b.dataset.do){
    case 'back':setup();if(history.state?.crossPlaying)history.back();break;
    case 'again':start(quickFlow);break;
    case 'advance':advance();break;
    case 'replay':if(!run.paused&&['think','listen','loading'].includes(run.phase)){restartAudio();present()}break;
    case 'pause':case 'retry':pause();break;
    case 'text':run.config.voice='off';$('master').hidden=true;pause();break;
    case 'noKey':run.config.readKey=false;pause();break;
    case 'end':end();break;
    case 'beginLoci':if(run.phase==='guide')beginLoci();break;
    case 'reveal':run.revealed=!run.revealed;render();break;
    case 'clear':if(confirm('Clear only Cross-domain Worlds history on this device?')){log=[];save();historyView()}break;
    case 'export':{
      const a=document.createElement('a');
      a.href=URL.createObjectURL(new Blob([JSON.stringify(log,null,2)],{type:'application/json'}));
      a.download='cross-domain-worlds.json';a.click();
      setTimeout(()=>URL.revokeObjectURL(a.href),5000);break;
    }
  }
});
document.addEventListener('keydown',e=>{
  if(!run||e.repeat||e.target.closest?.('.downloads')||/INPUT|TEXTAREA|SELECT|BUTTON|SUMMARY|A/.test(e.target.tagName))return;
  if(e.code==='Space'){e.preventDefault();pause()}
  if(!run||run.paused||run.phase!=='think')return;
  run.live?.sync();
  if(!run||run.paused||run.phase!=='think')return;
  if(e.key==='Enter'){e.preventDefault();advance()}
  if(e.key.toLowerCase()==='r'&&run.config.voice!=='off'){restartAudio();present()}
});
function resumeView(){
  if(!run||run.paused||document.hidden)return;
  player.resumePlayback();
  tick();
}
document.addEventListener('visibilitychange',()=>{
  if(document.hidden)run?.live?.sync();
  else resumeView();
});
document.addEventListener('resume',resumeView);
window.addEventListener('pageshow',resumeView);
window.addEventListener('popstate',()=>{if(run||!$('done').hidden)setup()});
window.addEventListener('pagehide',()=>{if(run)setup();else silence();clearTimeout(warmTimer);save()});
$('history').addEventListener('toggle',historyView);
restore();setup();

// Sentience owns a separate document, audio player, keyboard handlers and
// score. Create it only on entry and tear it down on every route out.
function connectNumberGame(){
  const room=$('number-room'),open=$('open-training'),back=$('number-return');
  const title=document.title,notice=$('number-status');
  let frame,timeout;
  function route(){
    const show=location.hash==='#sentience';
    if(show===!!frame)return;
    clearTimeout(timeout);
    document.body.classList.toggle('in-sentience',show);
    room.hidden=!show;
    document.title=show?'Sentience n-back · Number memory':title;
    if(!show){
      try{frame.contentWindow.__numberTrainer?.stop()}catch{}
      frame.remove();frame=null;
      open.focus({preventScroll:true});
      warmFirst();
      return;
    }
    if(run||!$('done').hidden)setup();
    clearTimeout(warmTimer);
    silence();player.release();save();
    back.hidden=notice.hidden=false;
    notice.textContent='Opening Sentience n-back…';
    frame=document.createElement('iframe');
    frame.id='sentience-frame';
    frame.allow='autoplay';
    frame.title='Sentience n-back number training';
    frame.hidden=true;
    const bundled=$('sentience-source');
    if(bundled)frame.srcdoc=JSON.parse(bundled.textContent);
    else frame.src=room.dataset.page;
    room.append(frame);
    timeout=setTimeout(()=>{
      notice.textContent='Sentience is taking longer to load. You can go back and try again.';
    },12000);
  }
  function exit(){
    if(history.state?.fromWorlds){history.back();return}
    // The page can also be opened directly with #sentience.
    try{history.replaceState(null,'',location.href.split('#')[0]);route()}
    catch{location.replace('#')}
  }
  open.addEventListener('click',event=>{
    if(event.button||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;
    try{history.pushState({fromWorlds:true},'','#sentience')}catch{return}
    event.preventDefault();route();
  });
  back.addEventListener('click',event=>{event.preventDefault();exit()});
  window.addEventListener('message',event=>{
    if(!frame||event.source!==frame.contentWindow)return;
    if(event.data==='sentience:back')exit();
    if(event.data==='sentience:ready'){
      clearTimeout(timeout);
      notice.hidden=back.hidden=true;
      frame.hidden=false;
      frame.focus({preventScroll:true});
    }
  });
  window.addEventListener('popstate',route);
  window.addEventListener('hashchange',route);
  route();
}
if(window.location&&$('number-room'))connectNumberGame();
})();
