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
const pentagon=window.Pentagon, sphere=window.Sphere;
const classicIntro=$('intro').textContent;
const defaults={pentagon:false,pentagonVersion:'sphere',sphereRound:'random',sphereMode:'key',sphereRead:false,palaceNumbers:false,stereo:false,androidMedia:true,gainLeft:100,gainCentre:100,gainRight:100,
  n:2,count:1,directions:4,probability:65,mode:'free',readKey:true,cadence:'after',interval:0,duration:30,loci:1,
  carry:false,voice:'recorded',guide:'heart',rate:1,gap:0,volume:80,hide:false,prefix:false,suffix:false,digits:80};
const trialCount=$('trialsPerRound');
const trialLabel=n=>n===1?'1 trial':n+' trials';
let customTrials=null;
// Retain the user's standard level, match rate and round size while the
// first Pentagon session starts at a balanced 1-back with ten trials.
let otherPattern={n:1,probability:50,customTrials:null};
function switchPattern(){
  const old={n:+$('n').value,probability:$('probability').valueAsNumber,customTrials};
  if(!Number.isFinite(old.probability)||old.probability<0||old.probability>100)
    old.probability=$('pentagon').checked?defaults.probability:50;
  $('n').value=otherPattern.n;
  $('probability').value=otherPattern.probability;
  customTrials=otherPattern.customTrials;
  trialCount.value=customTrials??game.suggestedTrials(otherPattern.n);
  otherPattern=old;
}
let lastVolume=80,log=[],run=null,clock=null,previewing=false,quickFlow=false;
function choose(id,values,label){
  $(id).replaceChildren(...values.map(v=>new Option(label(v),v)));
}
choose('n',range(20),n=>n+'-back');
choose('count',range(3),n=>n+' premise'+(n>1?'s':''));
choose('rate',speech.RATES,n=>n+'×');
const tempos=speech.PREMISE_RATES, tempoPicker=$('premise-rate');
const premiseSpeeds={single:1,trio:.65};
const modeFor=stereo=>stereo?'trio':'single';
choose('premise-rate',tempos,n=>n+'×');
for(const id of gainIds)choose(id,[50,65,80,90,100,110,120,130],n=>n+'%');
choose('gap',[0,.1,.2,.4,.6,.8,1,1.2,1.5,2],n=>n?n+' s':'None');
choose('digits',[0,20,40,60,80,100],n=>n?n+'%':'Muted');
choose('loci',range(30),duration);
choose('duration',[0,...range(360)],duration);
$('presets').innerHTML=[0,10,30,45,60,120].map(n=>'<button type="button" data-seconds="'+n+'">'+(n?n+'s':'Flow')+'</button>').join('');
$('sphere-worlds').innerHTML=[...sphere.alphabet].map(l=>'<label>'+l+'<input id="sw-'+l+'" maxlength="64" autocomplete="off" type="text"></label>').join('');
function sphereKey(){
  return Object.fromEntries([...sphere.alphabet].map(l=>[l,$('sw-'+l).value.trim()||sphere.worlds[l]]));
}
$('key').innerHTML=core.LETTERS.map(l=>'<label>'+l+'<input id="key-'+l+'" maxlength="64" autocomplete="off" type="text"></label>').join('');
// Import the same generator, digit recordings and option lists as the
// standalone game, only on opt-in. Its own session and player stay idle.
const trioDefaults={trios:'1',rule:'any',leftLevel:'100',centreLevel:'100',rightLevel:'100'};
const numberFields=['n','count','response','probability','interference','rate','spacing','volume','seconds',...Object.keys(trioDefaults)];
const numberChecks=['listening','speak','audioOnly','keyboard','haptic','stereo'];
let numberKit=null,kitFrame=null,palacePrefs=null;
function readNumbers(){
  return Object.fromEntries([...numberFields,...numberChecks].map(k=>{
    const el=$('pal-'+k);
    return [k,numberChecks.includes(k)?el.checked:el.value];
  }));
}
function setPalaceReady(ok){
  for(const b of $('options').querySelectorAll?.('button[type="submit"],#start,#quick-flow')||[])b.disabled=!ok;
}
function loadNumbers(){
  if(kitFrame)return;
  const status=$('palace-load'),frame=kitFrame=document.createElement('iframe');
  status.hidden=false;status.textContent='Loading number settings…';
  frame.hidden=true;frame.title='Sentience number library';frame.tabIndex=-1;
  const failed=()=>{
    if(frame!==kitFrame||numberKit)return;
    frame.remove();kitFrame=null;
    status.textContent='Could not load Sentience. Untick to play without numbers, or tick again to retry.';
  };
  const timeout=setTimeout(failed,16000);
  frame.onload=()=>{
    if(frame!==kitFrame||numberKit)return;
    clearTimeout(timeout);
    try{
      const w=frame.contentWindow;
      const kit={game:w.__sentienceRules,audio:w.__numberSpeechAudio,data:w.__numberSpeechData};
      if(!kit.game?.makeTrial||!kit.data?.clips||!kit.audio?.buildSequence)throw Error('Incomplete Sentience data');
      const lookup={listening:'number-listening',seconds:'number-seconds',audioOnly:'audio-only'};
      let standalone={};
      try{standalone=JSON.parse(localStorage.getItem('poi.emergent-imagination.sentience.v1'))||{}}catch{}
      for(const key of [...numberFields,...numberChecks]){
        const id=lookup[key]||key,original=w.document.getElementById(id),el=$('pal-'+key);
        if(numberChecks.includes(key)){
          el.checked=palacePrefs?.[key]??(key==='stereo'?false:key==='listening'&&!(id in standalone)?true:original.checked);
        }else{
          if(original.options)el.replaceChildren(...Array.from(original.options,o=>new Option(o.text,o.value)));
          // Start at full relative level unless the player has already chosen a balance.
          const fallback=key==='volume'&&!(id in standalone)?'1':trioDefaults[key]??original.value;
          el.value=palacePrefs?.[key]??fallback;
          if(!el.value||!el.validity.valid)el.value=fallback;
        }
      }
      numberKit=kit;
      refreshNumbers();
    }catch{failed()}
  };
  frame.onerror=failed;
  const bundled=$('sentience-source');
  if(bundled)frame.srcdoc=JSON.parse(bundled.textContent);
  else frame.src=$('number-room').dataset.page;
  document.body.append(frame);
}
function refreshNumbers(){
  const enabled=$('palaceNumbers').checked,show=enabled&&!!numberKit;
  $('palace-options').hidden=$('palace-options').disabled=!show;
  $('palace-load').hidden=!enabled||show;
  setPalaceReady(!enabled||show);
  if(!show){
    if(enabled)loadNumbers();
    return;
  }
  const listening=$('pal-listening').checked,stereo=$('pal-stereo').checked;
  const audio=numberKit.audio,missing=stereo&&!audio.trioAvailable(numberKit.data);
  $('pal-trio-options').hidden=!stereo;
  $('pal-trio-error').hidden=!missing;
  $('pal-mono-count').hidden=$('pal-count').disabled=stereo;
  $('pal-spacing-label').textContent=stereo?'Time between trios':'Time between numbers';
  $('pal-speak').disabled=listening||stereo;
  if(listening||stereo)$('pal-speak').checked=true;
  const spoken=$('pal-speak').checked;
  if(!run&&$('voice').value==='off')$('master').hidden=!spoken;
  $('pal-pace').hidden=$('pal-seconds').disabled=!listening;
  $('pal-window').hidden=$('pal-response').disabled=listening;
  for(const k of ['keyboard','haptic'])$('pal-'+k).disabled=listening;
  for(const k of ['volume','spacing','rate','audioOnly'])$('pal-'+k).disabled=!spoken;
  for(const k of ['solo0','solo1','solo2','together'])$('pal-'+k).disabled=missing||!stereo;
  $('pal-test').disabled=missing||!spoken;
  setPalaceReady(!missing);
  const s=numberKit.game.normaliseSettings(readNumbers()),minutes=+$('loci').value;
  $('palace-summary').textContent='Each palace lasts '+duration(minutes)+'. A fresh '+s.n+'-back begins after the cue. Number trials never change your Worlds comparisons.';
  $('pal-trio-rule').textContent=stereo?numberKit.game.channelRule(s.rule,listening)+
    (s.n===1&&s.count===1&&s.rule!=='any'?' The match rate is capped at 50% here to prevent a third repetition.':''):'';
  if(missing){$('pal-help').textContent='';return}
  // Every trio waits for its longest digit. Find a lower bound among legal
  // (distinct) triples so the short-palace warning never adds all three times.
  let minClip;
  if(stereo){
    const lengths=[0,1,2].map(lane=>range(9).map(d=>audio.decodeLane(numberKit.data,s.rate,lane,d).length));
    let frames=Infinity;
    for(let i=0;i<9;i++)for(let j=0;j<9;j++)if(i!==j)
      for(let k=0;k<9;k++)if(i!==k&&j!==k)
        frames=Math.min(frames,Math.max(lengths[0][i],lengths[1][j],lengths[2][k]));
    minClip=frames/numberKit.data.sampleRate;
  }else minClip=Math.min(...range(9).map(d=>audio.decodeClip(numberKit.data,s.rate,d).length))/numberKit.data.sampleRate;
  const phrase=s.speak?minClip*s.count+audio.LEAD_SECONDS+audio.TAIL_SECONDS+.08+(s.count-1)*audio.GAPS[s.spacing]/1000:0;
  const pace=s.listening?Math.max(s.seconds,phrase):phrase+s.response+.45;
  const short=pace*s.n+phrase>=minutes*60-.4;
  $('pal-help').classList.toggle('alert',short);
  $('pal-help').textContent=(short?'This pace leaves time for memory fill only. Increase the palace duration or shorten each trial. ':'')+
    (stereo?(s.count===1?'One trio counts as one trial. ':'Treat all '+s.count+' trios as one trial. '):'A match needs at least one digit in the same position as '+trialLabel(s.n)+' ago. ')+
    (listening?'Place each new sequence at the next stop on your route.':
     'Use the buttons after the sequence.'+(s.keyboard?' F or J for Match, D or K for No Match.':'')+
     ' On supported headsets, use Next for Match or Previous for No Match.'+
     (s.rule==='individual'?' Key and headset answers go to the next unanswered channel, left to right.':'')+
     ' Hidden timeouts are unscored.');
}
let previewLane;
async function previewNumbers(solo,single=false){
  const stop=previewing&&$('pal-test').textContent==='Stop test'&&!single&&(solo==null||previewLane===solo);
  silence();
  if(stop||!numberKit||run)return;
  const token=generation,s=numberKit.game.normaliseSettings(readNumbers());
  const status=$('pal-test-status');
  if(!+$('volume').value){status.textContent='Unmute master volume to hear the numbers.';return}
  previewing=true;$('pal-test').textContent='Stop test';
  previewLane=s.solo=solo;
  if(single)s.count=1;
  const digits=numberKit.audio.sampleDigits(s);
  status.textContent=!s.stereo?digits.join(' · '):solo==null?'Left · Centre · Right — '+numberKit.game.trioLabel(digits):
    ['Left','Centre','Right'][solo]+' · '+digits.filter((_,i)=>i%3===solo).join(' · ');
  try{
    if(!await player.prepare())throw Error();
    if(token!==generation)return;
    const buffer=player.prepareNumbers(numberKit.audio.buildSequence(digits,s,numberKit.data),s.volume);
    await player.schedulePrepared(buffer,{when:player.audioTime()+player.startLead()}).finished;
  }catch{if(token===generation)status.textContent='Could not play the example. Check your sound output.'}
  finally{if(token===generation){previewing=false;$('pal-test').textContent='Test number speech'}}
}
$('pal-test').onclick=()=>previewNumbers();
$('pal-together').onclick=()=>previewNumbers(undefined,true);
for(const lane of [0,1,2])$('pal-solo'+lane).onclick=()=>previewNumbers(lane);

function restore(){
  let stored={};
  try{stored=JSON.parse(localStorage.getItem(storeKey))||{}}catch{}
  const p=stored.settings||{};
  const alternate=p.otherPattern;
  if(alternate&&Number.isInteger(alternate.n)&&alternate.n>=1&&alternate.n<=20&&
     Number.isFinite(alternate.probability)&&alternate.probability>=0&&alternate.probability<=100){
    otherPattern={n:alternate.n,probability:alternate.probability,
      customTrials:Number.isSafeInteger(alternate.customTrials)&&alternate.customTrials>0?alternate.customTrials:null};
  }
  // The old checkbox defaulted to off even if nobody had touched it.
  // Migrate once and retain an explicit switch back to direct output.
  if(!p.mediaRouteVersion)p.androidMedia=true;
  palacePrefs=p.numbers||null;
  log=Array.isArray(stored.log)?stored.log:[];
  for(const [id,fallback] of Object.entries(defaults)){
    const el=$(id),value=p[id]??fallback;
    if(typeof fallback==='boolean')el.checked=value===true;
    else {
      el.value=value;
      if(el.value===''||!el.validity.valid)el.value=fallback;
    }
  }
  // Older builds had one narration speed. Retain custom values for both
  // modes while giving unconfigured three-way sessions more listening time.
  const old=Number(p.rate);
  for(const mode of ['single','trio']){
    const saved=Number(p.premiseSpeeds?.[mode]);
    if(tempos.includes(saved))premiseSpeeds[mode]=saved;
    else if(tempos.includes(old)&&old!==1)premiseSpeeds[mode]=old;
  }
  if(Number.isSafeInteger(p.trialsPerRound)&&p.trialsPerRound>0)customTrials=p.trialsPerRound;
  trialCount.value=customTrials??game.suggestedTrials(+$('n').value);
  for(const l of core.LETTERS)$('key-'+l).value=p.key?.[l]||game.letterKey[l];
  for(const l of sphere.alphabet)$('sw-'+l).value=p.sphereKey?.[l]||sphere.worlds[l];
  lastVolume=+p.volume||+stored.lastVolume||80;
}
function settings(){
  const s={};
  for(const [id,fallback] of Object.entries(defaults)){
    const el=$(id);
    s[id]=typeof fallback==='boolean'?el.checked:typeof fallback==='number'?
      (el.value!==''&&el.validity.valid?+el.value:fallback):el.value;
  }
  if(s.pentagon)Object.assign(s,{count:1,directions:16,stereo:false});
  s.premiseRate=premiseSpeeds[modeFor(s.stereo)];
  if(s.stereo)s.voice='recorded';
  if(s.palaceNumbers&&numberKit)s.numbers=numberKit.game.normaliseSettings(readNumbers());
  s.trialsPerRound=customTrials??game.suggestedTrials(s.n);
  s.key=Object.fromEntries(core.LETTERS.map(l=>[l,$('key-'+l).value.trim()||game.letterKey[l]]));
  s.sphere=s.pentagon&&s.pentagonVersion==='sphere';
  if(s.sphere)Object.assign(s,{n:1,trialsPerRound:10,carry:false,directions:114,
    probability:null,key:sphereKey(),mode:s.sphereMode,readKey:s.sphereRead});
  return s;
}
let warm=null,warmTimer,saveTimer;
function planKey(s){
  return JSON.stringify([s.pentagon,s.sphere,s.sphereRound,s.stereo,s.n,s.trialsPerRound,s.carry,s.count,s.directions,s.probability,s.prefix,s.suffix,s.mode,s.key]);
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
    if(warm?.key===key&&warm.rate===s.rate&&warm.premiseRate===s.premiseRate)return;
    const plan=game.planRound(s);
    warm={key,plan,rate:s.rate,premiseRate:s.premiseRate};
    speech.preload(plan.ensure(0).trial,s);
  },220);
}
function saveSoon(){
  clearTimeout(saveTimer);saveTimer=setTimeout(save,220);
}
function save(){clearTimeout(saveTimer);
  // An omitted count follows N. An explicit count stays fixed across level changes.
  const prefs=settings();
  Object.assign(prefs,{otherPattern,count:+$('count').value,directions:+$('directions').value,stereo:$('stereo').checked});
  prefs.sphereKey=sphereKey();
  if(prefs.sphere)Object.assign(prefs,{n:+$('n').value,trialsPerRound:customTrials,carry:$('carry').checked,
    probability:+$('probability').value,mode:$('mode').value,readKey:$('readKey').checked,
    key:Object.fromEntries(core.LETTERS.map(l=>[l,$('key-'+l).value.trim()||game.letterKey[l]]))});
  prefs.premiseSpeeds={...premiseSpeeds};
  prefs.mediaRouteVersion=2;
  if(customTrials===null)delete prefs.trialsPerRound;
  prefs.voice=$('voice').value;
  if(numberKit)palacePrefs=readNumbers();
  if(palacePrefs)prefs.numbers=palacePrefs;
  try{localStorage.setItem(storeKey,JSON.stringify({settings:prefs,log,lastVolume}))}
  catch{$('toast').textContent='This browser could not save your settings or history.';$('toast').classList.add('visible')}
}
function showTempo(s){
  const value=s.premiseRate, unavailable=s.voice==='off'||run?.phase==='guide'||run?.phase==='loci';
  $('premise-tempo').hidden=unavailable;
  tempoPicker.disabled=unavailable;
  if(+tempoPicker.value!==value)tempoPicker.value=String(value);
  $('premise-slower').disabled=unavailable||value===tempos[0];
  $('premise-faster').disabled=unavailable||value===tempos[tempos.length-1];
  for(const b of document.querySelectorAll('[data-tempo]'))b.setAttribute('aria-pressed',String(+b.dataset.tempo===value));
  $('tempo-help').textContent=run?
    run.paused?'Your session stays paused.':run.phase==='think'?'Applies to the next spoken premise.':
    'Changing speed replays the current trial.':
    s.stereo?'All three voices start together. Try 0.5× for twice as much listening time.':
    'Adjust how fast each statement is spoken. Single and three-way speeds are saved separately.';
}
function changeTempo(value){
  const session=run;
  session?.live?.sync();
  if(run!==session)return;
  const s=session?.config||settings();
  if(!tempos.includes(value)||s.voice==='off'||run?.phase==='guide'||run?.phase==='loci'){
    showTempo(s);return;
  }
  if(value===s.premiseRate)return;
  premiseSpeeds[modeFor(s.stereo)]=value;
  if(!session){
    silence();
    refresh('premise-rate');
  }else{
    s.premiseRate=value;
    session.audio.clear();
    showTempo(s);
    // Rebuild buffered speech from the last heard trial. A thinking interval
    // keeps its original deadline, and changing speed never unpauses play.
    if(!session.paused){
      if(session.live)session.controls.rejoin();
      else if(['loading','listen'].includes(session.phase)){restartAudio();present()}
    }
  }
  save();
}
function stepTempo(step){
  changeTempo(tempos[tempos.indexOf(+tempoPicker.value)+step]);
}
$('premise-slower').onclick=()=>stepTempo(-1);
$('premise-faster').onclick=()=>stepTempo(1);
tempoPicker.addEventListener('change',()=>changeTempo(+tempoPicker.value));
function volume(){
  const v=+$('volume').value;
  if(v)lastVolume=v;
  $('percent').textContent=v?v+'%':'Muted';
  $('volume').setAttribute('aria-valuetext',$('percent').textContent);
  $('mute').textContent=v?'Mute':'Unmute';
  player.setPremiseVolume(v/100);
  if(run){
    run.config.volume=v;
    // The APK mixes at playback time, even for numbers queued many rounds ahead.
    // Encoded browser audio can only be attenuated until the next re-encode.
    const output=run.live?.output;
    if(output?.setMaster)output.setMaster(v/100);
    else if(output)output.setLevel(v/Math.max(1,run.live.level));
  }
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
  if(!s.volume){$('sound-note').textContent='Raise the master volume to hear the example.';return}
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
  $('standard-how').hidden=s.pentagon;
  $('pentagon-how').hidden=!s.pentagon||s.sphere;
  $('sphere-how').hidden=!s.sphere;
  if(s.sphere){
    $('example-count').textContent='Sphere · Logic 1-back';
    const a=sphere.example(0), b=sphere.example(1);
    $('sphere-examples').innerHTML=[a,b].map((t,i)=>
      '<section><strong>'+(i?'Current':'Earlier')+'</strong><p>'+escape(sphere.render(t))+'</p>'+
      '<p class="small">'+t.letters.map(l=>l+' — '+sphere.worlds[l]).join(' · ')+'</p>'+
      '<button type="button" class="small-btn" data-example="'+i+'">Hear this loop</button></section>').join('')+
      '<details><summary>Why does the diagonal follow?</summary>'+pentagonReview(sphere.evaluate(a,b))+
      '<p>Resilience follows W &gt; A &gt; Y &gt; Z &gt; U. The resilience gap from W to U exceeds the gap from W to A. U therefore gains more over W on both axes than W loses to A. A reaches further than X. Pace runs A &gt; I &gt; F &gt; G &gt; X.</p></details>';
    return;
  }
  if(s.pentagon){
    $('example-count').textContent='Pentagon Advanced';
    $('pentagon-examples').innerHTML=['Earlier trial','Version A','Version B'].map((label,i)=>{
      const t=pentagon.example(i);
      return '<section><strong>'+label+'</strong><p>'+escape(pentagon.render(t))+'</p>'+
        '<button type="button" class="small-btn" data-example="'+i+'">Hear '+label.toLowerCase()+'</button>'+
        (i?'<details><summary>Check your answer</summary>'+pentagonReview(pentagon.evaluate(pentagon.example(0),t))+'</details>':'')+'</section>';
    }).join('');
    return;
  }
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
  refreshNumbers();
  warmFirst();
  const s=settings(),silent=s.voice==='off',manual=s.cadence==='manual';
  const pace=manual||silent&&!s.interval?'Manual':s.interval?s.interval+' s '+(s.cadence==='after'?'to think':'per trial'):'Continuous speech';
  $('pentagon-settings').hidden=!s.pentagon;
  $('sphere-choice').hidden=$('sphere-info').hidden=!s.sphere;
  $('pattern-options').hidden=s.sphere;
  for(const el of [$('probability'),$('mode'),$('carry'),trialCount,$('n')]){
    el.disabled=s.sphere;
    if(el.id!=='n')el.parentElement.hidden=s.sphere;
  }
  $('sphere-mode').hidden=!s.sphere;
  $('sphere-key').hidden=!s.sphere||s.mode==='free';
  $('sphereRead').disabled=silent;
  const valid=s.sphere||trialCount.validity.valid, size=s.trialsPerRound;
  const noComparison=size<=s.n&&!s.carry;
  const interval=size===1?'each trial':'every '+trialLabel(size);
  $('short').textContent=pace+' · '+duration(s.duration)+' · '+(valid?duration(s.loci)+' of Imagi Loci '+interval:'Check trial count');
  $('autoTrials').hidden=s.sphere||customTrials===null&&valid;
  $('autoTrials').textContent='Use 10 × N ('+trialLabel(game.suggestedTrials(s.n))+')';
  $('round-help').textContent=s.sphere?'Imagi Loci follows trial 10. The next round starts with a fresh seed.':!valid?'Enter a whole number of trials, starting at 1.':
    noComparison?'A fresh '+s.n+'-back round needs at least '+trialLabel(s.n+1)+' for one comparison. Increase the count or carry N-back across rounds.':
    customTrials===null?'The trial count follows 10 × N. Enter your own count to keep it across levels.':
    'Your count stays the same when you change N-back levels.';
  $('round-help').classList.toggle('alert',!valid||noComparison);
  showTempo(s);
  $('intro').textContent=s.pentagon?'Imagine a world for each letter. Follow five links back to the start. Can you work out how the first worlds of two trials compare?':classicIntro;
  for(const id of ['stereo','count','directions','gap']){
    $(id+'-option').hidden=s.pentagon;
    $(id).disabled=s.pentagon;
  }
  $('pentagon-format').hidden=!s.pentagon;
  $('headphone-box').hidden=s.pentagon&&silent;
  $('mode').querySelector('[value="shuffle"]').textContent=s.pentagon?'Shuffle worlds per round · keep across carried rounds':'Shuffle my worlds each trial';
  $('mode').querySelector('[value="free"]').textContent=s.pentagon?'Invent my own worlds':'Invent my own each trial';
  $('headphone-test').hidden=!s.stereo;
  const android=navigator.userAgentData?.platform==='Android'||/Android/i.test(navigator.userAgent||'');
  const native=!!window.WorldsLive?.native;
  $('android-output').hidden=native||(!android&&!window.WorldsLive?.supported());
  $('media-name').textContent=android?'Use Android’s media player':'Use the browser’s media player';
  const changes=[];
  if(!native&&s.stereo&&!s.androidMedia&&window.WorldsLive?.supported())changes.push('enable the media player');
  if(s.voice!=='recorded')changes.push('use the built-in premise voice');
  if(readWorlds(s))changes.push('show your letter key without device speech');
  if(s.guide==='device')changes.push('use the built-in Heart palace cue');
  if(manual)changes.push('advance automatically');
  if(s.numbers&&!s.numbers.speak)changes.push('speak palace numbers');
  $('lock-adapt').hidden=!changes.length;
  $('lock-help').textContent=changes.length?
    'For locked play, '+changes.join(', ').replace(/, ([^,]+)$/,' and $1')+'.':
    native?'Start normally. Once you hear the first prompt, lock your phone. Pause and resume from the lock screen or your headset.':
    window.WorldsLive?.supported()&&(!s.stereo||s.androidMedia)?
    'Start normally. Before locking, let the background player buffer several minutes or the rest of your session.':
    'Standard audio can pause when locked. For background playback, use a full browser with the media player enabled.';
  $('voice').disabled=s.stereo;
  $('voice').hidden=s.stereo;
  $('recorded-label').hidden=!s.stereo;
  if(!previewing)resetDemo();
  $('sound-count').textContent=s.count===1?'1 premise · 3 simultaneous statements · 1 trial':
    s.count+' premises · '+s.count+' groups of three in sequence · 1 trial';
  $('quick-flow').hidden=silent||(!manual&&!s.interval);
  $('key-panel').hidden=s.sphere||s.mode==='free';
  $('digits-panel').hidden=!(s.prefix||s.suffix);
  $('interval-field').hidden=manual;
  $('interval').disabled=manual;
  $('hide').disabled=silent;
  $('guide').disabled=silent&&!s.palaceNumbers;
  $('readKey').disabled=silent;
  $('preview').disabled=silent;
  $('master').hidden=silent&&!s.numbers?.speak;
  $('gap').disabled=silent||s.pentagon;
  $('rate').disabled=$('digits').disabled=silent;
  $('rule').textContent=(noComparison?'This round contains only warm-up trials. ':'Trial '+(s.n+1)+' is your first comparison. Compare it with trial 1. ')+
    (s.sphere?'Keep each world fixed. A diagonal must follow from all ten links. Elevation can decide either axis.':
     s.pentagon?'Use the shared letter. Both axes must be certain for a match.'+
      (pentagon.restart(s.n,size,5)?' At trial 6 of each round, start fresh. '+(silent?'':s.voice==='recorded'?'Listen for two short tones. ':'Listen for “New block”. '):' ')+
      (s.probability===50?'At 50%, the directions alone give no advantage.':'Your chosen match rate changes the odds of guessing correctly.'):
      s.stereo?'All '+3*s.count+' links must match in their original headphone positions. '+
      (s.count>1?'Reorder whole trios only. ':'')+'The match percentage applies once per trial.':s.count===1?'A single link tests the compass axis.':'Use the same letter mapping for all '+s.count+' links. A near miss changes one link.');
  $('timing').textContent=manual?'Choose Next trial when you are ready.':s.interval===0?
    (silent?'Text with zero seconds waits for you to advance.':'Flow plays trials continuously with no thinking pause.') :
    (s.cadence==='starts'?'Timing starts with each prompt. Speech always finishes before the next trial.':'The countdown begins after the last word.')+' Choose Flow for continuous speech.';
  const short=s.duration&&!manual&&valid&&s.duration*60<=s.interval*size;
  $('session-help').textContent=short?'This session may end before Imagi Loci. Allow time for '+trialLabel(size)+' and your palace.':
    'Session time includes speech, thinking and Imagi Loci. A spoken trial finishes before time is called.';
  $('session-help').classList.toggle('alert',!!short);
  $('volume-help').textContent=s.voice==='device'?'Device speech changes on the next phrase, up to 100%. Imagi Loci numbers also use the boost above 100%.':
    'Controls the premises, digits, cue and Imagi Loci numbers. Above 100% boosts recorded speech.';
  if(!changed||['count','directions','stereo','pentagon','pentagonVersion'].includes(changed))showExamples(s);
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
  if(previewing){$('pal-test').textContent='Test number speech';$('pal-test-status').textContent='';resetDemo();previewing=false;$('preview').textContent='Test audio';$('feedback').textContent=''}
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
const parts=s=>({rate:s.rate,premiseRate:s.premiseRate,gap:s.gap,premiseVolume:s.volume/100,volume:s.digits/100,listeningOnly:true,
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
  if(t.pentagon){
    if(t.reseed)await speak('New block.',s.rate,s.volume,token);
    if(token!==generation)return;
    if(t.numberPrefixes)await speak(String(t.numberPrefixes[0]),s.rate,s.digits*s.volume/100,token);
    if(token===generation)await speak((t.sphere?sphere:pentagon).render(t),s.premiseRate,s.volume,token);
    if(t.numberSuffixes&&token===generation)await speak(String(t.numberSuffixes[0]),s.rate,s.digits*s.volume/100,token);
    return;
  }
  for(let i=0;i<t.premises.length&&token===generation;i++){
    if(t.numberPrefixes)await speak(String(t.numberPrefixes[i]),s.rate,s.digits*s.volume/100,token);
    await speak(core.renderStatement(t.premises[i]),s.premiseRate,s.volume,token);
    if(t.numberSuffixes)await speak(String(t.numberSuffixes[i]),s.rate,s.digits*s.volume/100,token);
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
    if(!s.volume){
      $('feedback').textContent='Audio is muted. Raise the master volume to hear the recording.';return;
    }
    const entry=index==null?game.audioSample(s):s.pentagon?{trial:(s.sphere?sphere:pentagon).example(index),worlds:{}}:game.example(index,s.count,s.directions,s.stereo);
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
function ringCard(t){
  const words=t.premises.map((p,i)=>'<span><b>'+escape(p.subject)+'</b> '+(t.sphere?sphere.name(p.cue):pentagon.name(p.relation))+(i===4?'.':'')+'</span>');
  if(t.numberPrefixes)words.unshift('<span>'+escape(t.numberPrefixes[0])+' ·</span>');
  if(t.numberSuffixes)words.push('<span>· '+escape(t.numberSuffixes[0])+'</span>');
  return '<div class="challenge-core ring-words'+(t.sphere?' spherical':'')+'">'+words.join(' ')+'</div>';
}
function pentagonReview(r){
  if(r.sphere){
    const known=d=>d?pentagon.name(d)+(d.length===1?' only':''):'both axes open';
    const lines=r.resolved.map((edge,i)=>'<div class="ring-proof">'+escape(edge)+
      (r.match?'<b>'+escape(known(r.deletions[i]))+'</b>':'')+'</div>');
    const outcome=r.match?'<p>Removing any one link breaks the diagonal. Keeping only elevation signs leaves '+escape(known(r.withoutGrade))+'.</p>':
      '<p>'+('NS'.includes(r.direction)?'Reach':'Pace')+' remains open.</p>';
    return '<p><strong>'+(r.match?'Match':'No match')+'</strong> · '+escape(r.from)+' is '+escape(known(r.direction))+
      ' relative to '+escape(r.to)+'.</p><p>Shared worlds · '+escape(r.shared.join(' · '))+'</p>'+outcome+
      '<details><summary>Resolved links'+(r.match?' and removal tests':'')+'</summary>'+
      '<p class="small">+ rises and − falls. 1 is slight. 2 is plain. 3 is steep. 0 is level.'+
      (r.match?' The right side shows what survives without that link.':'')+'</p>'+
      '<div class="ring-reason">Earlier'+lines.slice(0,5).join('')+'</div><div class="ring-reason">Current'+lines.slice(5).join('')+'</div></details>'+
      '<p class="small">Invent a sixth world that could replace '+escape(r.shared[0])+'. If its busiest relay failed which link would change?</p>';
  }
  const describe=(a,b,d)=>escape(a)+' is '+escape(pentagon.name(d))+(d.length===1?' only':'')+' relative to '+escape(b);
  // Old saved reviews used independent rankings. Keep their original paths.
  if(!r.deductions){
    return '<p><strong>'+(r.match?'Match':'No match')+'</strong> · '+describe(r.from,r.to,r.direction)+'.</p>'+
      '<p>Shared letter '+escape(r.bridge)+'</p>'+
      [r.vertical,r.horizontal].map((p,i)=>'<p class="small">'+(i?'East–west':'North–south')+' · '+
         (p.length?escape(p.join(' → ')):'unresolved')+'</p>').join('');
  }
  const bounds=['N > 0','N > −E','E > 0','E > N','N < 0','N < −E','E < 0','N > E'];
  const detail=r.deductions.map(({paths,conclusion},i)=>{
    const lines=paths.map(p=>{
      const rules=bounds.filter((_,j)=>p.bits&(1<<j));
      return '<div class="ring-proof">'+escape(p.letters.join(' → '))+'<b>'+
        escape(rules.join(' · ')||'No fixed order')+'</b></div>';
    }).join('');
    return '<div class="ring-reason"><b>'+describe(i?r.to:r.from,r.bridge,conclusion)+'</b>'+lines+'</div>';
  }).join('');
  const answer=describe(r.from,r.to,r.direction);
  const refinement=r.precise!==r.direction?' More precisely, '+escape(pentagon.name(r.precise))+'.':'';
  const unresolved=r.match?'':(' '+('NS'.includes(r.direction)?'East–west':'North–south')+' remains open.');
  return '<p><strong>'+(r.match?'Match':'No match')+'</strong> · '+answer+'.'+refinement+unresolved+'</p>'+
    '<p>Shared letter <strong>'+escape(r.bridge)+'</strong>. N and E show signed changes along each route.</p>'+detail;
}
function logicReview(r){
  if(r.pentagon)return pentagonReview(r);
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
  const alternatives=r.possibleDifferences?'<p class="small">Equally close mappings place the difference in trio '+
    r.possibleDifferences.map(i=>i+1).join(' or ')+'. The table shows one valid mapping.</p>':'';
  return '<p>'+verdict+' · '+r.matchedLinks+' of '+total+' links match</p>'+grid+detail+alternatives+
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
    ['Before','After'].map(l=>r[l]?'<p>'+l+' · '+escape(r[l])+'</p>':'').join('')+'</details>':'<p class="small">'+(r.reseed?'New block · Warm-up':'Warm-up')+'</p>')+'</div>').join('');
}
function mappingForm(entry){
  const fields=entry.trial.letters.map(l=>'<label><span>World '+l+'</span><input data-world="'+l+'" maxlength="64" value="'+escape(entry.worlds[l])+'" placeholder="Imagine a setting"></label>');
  entry.trial.premises.forEach((p,i)=>{
    const key=p.subject+' '+p.relation+' '+p.object;
    const label=entry.trial.tracks?'Trio '+(1+Math.floor(i/3))+' · '+game.positions[i%3]+' · ':'';
    fields.push('<label><span>'+label+key+'</span><input data-link="'+i+'" aria-label="'+label+(entry.trial.sphere?key:core.renderStatement(p))+'" maxlength="120" value="'+escape(entry.notes[key])+'" placeholder="What does this link mean?"></label>');
  });
  return '<details><summary>My world map · optional</summary><p class="small">'+(entry.trial.sphere?'Describe how each world affects the next. Repeated letters keep your edits throughout this round.':'Use the same meaning for repeated directions.')+' These notes appear in your palace review. The timer keeps running.</p><div class="note">'+fields.join('')+'</div></details>';
}
// Both games use a single audio context. The palace holds only its own
// sequences. A Worlds plan never receives a number or a response as a trial.
function newPalace(at,end){
  return {at,end,history:[],rows:[],heard:0,score:numberKit.game.emptyScore(),skipped:0};
}
function addDigitHistory(history,trial,n){
  history.push(trial);
  if(history.length>Math.max(8,n))history.shift();
}
function numberResult(score){
  const d=numberKit?numberKit.game.dPrime(score):null;
  const lanes=score.lanes&&numberKit?numberKit.game.laneSummary(score):'';
  return score.scored?score.correct+' / '+score.scored+' correct · '+Math.round(100*score.correct/score.scored)+'%'+
    (d===null?'':' · d′ '+d.toFixed(2))+(lanes?'<br>'+escape(lanes):''):'No scored answers yet';
}
function numberSummary(stats){
  if(!stats?.heard)return '';
  return '<p class="small">Sentience · '+stats.heard+' number '+(stats.heard===1?'trial':'trials')+
    (stats.listening?' · Listening mode':' · '+numberResult(stats.score)+(stats.skipped?' · '+stats.skipped+' skipped':''))+'</p>';
}
function resolveNumber(p,row,answer){
  row.resolved=true;
  const rules=numberKit.game,trial=row.trial,individual=trial.rule==='individual';
  const skip=answer===null&&(row.hidden||row.deadline>p.end);
  const responses=individual?trial.answers:answer;
  if(skip){
    const missing=individual?3-(responses?.filter(v=>typeof v==='boolean').length||0):1;
    p.skipped+=missing;run.numbers.skipped+=missing;
    if(!individual||missing===3){row.feedback='No response · unscored';return}
  }
  const correct=rules.spatialScore(p.score,trial,responses,skip);
  rules.spatialScore(run.numbers.score,trial,responses,skip);
  row.feedback=(skip?'Partial response':answer===null?'Time up':correct?'Correct':'Incorrect')+' · '+
    (trial.laneMatches?rules.trioFeedback(trial):trial.match?'Match at '+trial.positions.map(k=>k+1).join(', '):'No match');
  if(run.config.numbers.haptic&&answer!==null){
    try{navigator.vibrate?.(correct?45:[70,40,70])}catch{}
  }
}
function paintNumbers(){
  const box=$('palace-board'),p=run.palace,s=run.config.numbers;
  if(!box||!p||run.paused)return;
  const row=p.rows[0],active=row?.started,awaiting=active&&row.finished&&row.trial.scored&&!row.resolved&&!s.listening;
  const individual=s.stereo&&s.rule==='individual',rules=numberKit.game;
  const status=!active?(p.heard?'Finish placing the last scene.':'Follow your familiar route.'):
    row.feedback||(!row.trial.scored?'Memory fill '+row.index+' / '+s.n:
      !row.finished?'Listen to the sequence':s.listening?'Compare with number trial '+(row.index-s.n):
      individual?'Answer each channel · '+(row.trial.answers?.filter(v=>v!==null).length||0)+' / 3':
      s.stereo&&s.rule==='all'?'Do all three channels have a match?':'Does a digit match in the same position?');
  box.innerHTML='<p class="palace-caption">Sentience · '+s.n+'-back · '+(s.listening?'Listening':'Scored')+'</p>'+
    (active&&(!s.speak||!s.audioOnly)?s.stereo?rules.trioDisplay(row.trial.values):'<p class="palace-numbers">'+row.trial.values.join('  ·  ')+'</p>':'')+
    '<p class="palace-feedback" role="status">'+status+'</p>'+
    (awaiting?'<progress aria-label="Time to answer" id="pal-response-time" max="'+s.response+'" value="'+
      Math.max(0,(Math.min(p.end,row.deadline)-elapsed())/1000)+'"></progress>':'')+
    (s.listening?'':individual?'<div class="lane-answers">'+rules.laneControls(row?.trial,awaiting)+'</div>':'<div class="palace-buttons">'+['Match','No Match'].map((label,i)=>
      '<button type="button" data-do="'+(i?'pal-no':'pal-yes')+'"'+(awaiting?'':' disabled')+'>'+label+'</button>').join('')+'</div>')+
    '<p class="small">'+trialLabel(p.heard)+' complete'+(s.listening?' · Pair the digits with a place and a connection.':
      ' · '+numberResult(p.score)+(p.skipped?' · '+p.skipped+' skipped':''))+'</p>';
}
function syncNumbers(t){
  const p=run.palace,s=run.config.numbers;
  if(!p||!s||run.phase!=='loci')return;
  let changed=false;
  while(p.rows.length){
    const row=p.rows[0];
    if(t<row.at)break;
    if(!row.started){row.started=true;row.index=p.heard+1;changed=true}
    if(t<row.end)break;
    if(!row.finished){
      row.finished=true;changed=true;
      p.heard++;run.numbers.heard++;
      if(!s.listening){p.score.shown++;run.numbers.score.shown++}
      addDigitHistory(p.history,row.trial,s.n);
    }
    if(!s.listening&&row.trial.scored&&!row.resolved){
      if(run.wasHidden||document.hidden)row.hidden=true;
      if(t>=Math.min(row.deadline,p.end)){resolveNumber(p,row,null);changed=true}
    }
    if(t<row.until)break;
    p.rows.shift();changed=true;
  }
  if(changed)paintNumbers();
}
function respondNumber(answer,lane){
  if(!run||run.paused)return;
  run.live?.sync();
  const p=run?.palace,row=p?.rows[0];
  if(!p||run.phase!=='loci'||run.config.numbers.listening||!row?.finished||
     !row.trial.scored||row.resolved||elapsed()>=Math.min(p.end,row.deadline))return;
  if(!numberKit.game.addAnswer(row.trial,answer,lane)){paintNumbers();return}
  resolveNumber(p,row,answer);
  // The normal Sentience feedback period follows an early answer. Reschedule
  // only future audio. The palace end remains fixed to its original deadline.
  row.until=Math.min(p.end,elapsed()+450);
  run.lastAnswer=now();
  restartAudio();
  paintNumbers();startQueue();
}

function render(){
  const {phase,paused,config:s,rounds,i,error}=run;
  showTempo(s);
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
    if(s.numbers){
      caption='Pair each sequence with a scene on your route. Keep its compass connections in mind.';
      if(run.cueMissed)caption+=' The voice cue was unavailable.';
      if(phase==='loci')body='<div id="palace-board"></div>';
    }
    actions=(phase==='guide'?button('beginLoci','Start timer now','primary'):'')+button('pause','Pause');
    after='<details class="review"><summary>Revisit '+trialLabel(size)+'</summary>'+review(run.results.slice(-size))+'</details>';
  }else{
    const hidden=s.hide&&s.voice!=='off'&&!run.revealed;
    title=s.sphere?'Pentagon Advanced — Sphere':s.pentagon?'Pentagon Advanced':thinking?'Build your world':'Listen to the premises';
    caption=entry.target?'Compare with trial '+(position()-s.n)+'. '+(s.pentagon?
      'Where is the earlier first letter relative to this one?':s.stereo?
      (s.count===1?'Compare all three positions.':'Keep each trio together and use one letter mapping.'):'Keep one letter mapping for the whole pattern.'):
      !s.carry&&size<=s.n?'Warm-up · This round ends before the first comparison.':
      entry.trial.reseed?'New block · Hold trial '+position()+'. Compare the next trial with this one.':
      'Warm-up · Hold this pattern. Your first comparison is trial '+((s.carry?0:rounds*size)+s.n+1)+'.';
    const key=Object.entries(entry.worlds).filter(([,w])=>w).map(([l,w])=>l+' — '+escape(w)).join(' · ');
    body='<div class="challenge-card">'+(hidden?'<p class="challenge-core">Imagine the connections.</p>':
      (s.pentagon?ringCard(entry.trial):entry.trial.tracks?stereoCard(entry.trial):'<p class="challenge-core">'+game.lines(entry.trial).map(line=>'<span>'+escape(line)+'</span>').join('')+'</p>')+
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
  if(phase==='loci'&&s.numbers)paintNumbers();
  updateTime();
}
function updateTime(){
  const status=$('lock-progress');
  const automatic=run.live?.output?.native||
    canQueue(run.config)&&run.config.guide!=='device'&&(!run.config.numbers||run.config.numbers.speak);
  const reserve=run.live?.protectedUntil?.()||0;
  const ready=reserve>0&&((run.limit&&reserve>=run.limit-1)||reserve-elapsed()>=600000);
  const lead=Math.max(0,reserve-elapsed()),output=run.live?.output;
  const audioLabel=output?.native?'Android audio':'Background audio';
  const message=run.paused||!automatic?'':output?
    !output.running?'Starting background audio…':
    run.limit&&reserve>=run.limit-1?audioLabel+' · Rest of session buffered':
    audioLabel+' · '+time(Math.floor(lead/1000)*1000)+' buffered ahead':
    run.controls?.streaming?'Starting background audio…':
    run.controls?.fallback?'Standard audio · Background player unavailable':
    ready?'Standard audio · Prompts scheduled':'Preparing standard audio…';
  if(status.textContent!==message)status.textContent=message;
  status.hidden=!message;
  const ms=Math.max(0,(run.phase==='loci'&&run.palace?run.palace.end:run.until)-elapsed());
  const row=run.palace?.rows[0],responseBar=$('pal-response-time');
  if(row&&responseBar)responseBar.value=Math.max(0,(Math.min(row.deadline,run.palace.end)-elapsed())/1000);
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
  if(run.live){
    run.live.sync();
    if(run?.live&&!run.paused&&run.live.ready()&&!run.live.output)player.checkProducer?.();
    if(run&&!run.paused)updateTime();
    return;
  }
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
  const summary={date,n:s.n,sphere:s.sphere,pentagon:s.pentagon,stereo:s.stereo,trialsPerRound:s.trialsPerRound,count:s.count,directions:s.directions,rounds,total:results.length,
    seconds:Math.floor(elapsed()/1000),recent:results.slice(-10)};
  if(run.numbers)summary.numbers=run.numbers;
  log=[summary,...log.filter(l=>l.date!==date)].slice(0,20);
  save();
}
function historyView(){
  $('history').querySelector('summary').textContent='Training history ('+log.length+')';
  if(!$('history').open){$('recents').replaceChildren();return}
  $('recents').innerHTML=log.length?log.map(l=>'<details><summary>'+escape(new Date(l.date).toLocaleString())+' · '+l.total+' trials</summary>'+
    '<p>'+l.n+'-back · '+(l.sphere?'Pentagon Advanced — Sphere · ':l.pentagon?'Pentagon Advanced · ':(l.stereo?'Headphones · ':'')+l.count+' premise'+(l.count===1?'':'s')+' · '+l.directions+' directions · ')+l.rounds+' Imagi Loci</p>'+
    (l.numbers?numberSummary(l.numbers):'')+review(l.recent)+'</details>').join('')+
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
// Spread speculative preparation over real browser turns. Unblock promptly
// when a lock hides the document, as timers can be throttled in that state.
function paceRefill(milliseconds){
  if(!milliseconds||document.visibilityState!=='visible')return yieldForPlayback();
  return new Promise(done=>{
    function finish(){
      clearTimeout(id);
      document.removeEventListener('visibilitychange',finish);
      done();
    }
    const id=setTimeout(finish,milliseconds);
    document.addEventListener('visibilitychange',finish);
  });
}
function startQueue(){
  const owner=run,s=owner.config,token=generation;
  const events=[];
  const onlyPalace=!!s.numbers&&!canQueue(s);
  const visualPalace=onlyPalace&&!s.numbers.speak;
  let prefetched=null,sampler=null,armed=false,lastYield=now();
  let cachedCue=null,output=null;
  const sampleAhead=()=>armed&&(output||sampler.started||when-elapsed()>=8000);
  async function openSampler(){
    if(!player.openSampler||visualPalace||!valid())return;
    sampler=player.openSampler(s.stereo,parts(s),()=>sync(),()=>{
      if(!valid())return;
      // Should the audio processor itself fail, abandon that generation,
      // replay its unfinished prompt and use device-scheduled sources.
      owner.nativeOnly=true;
      owner.controls.rejoin();
    },owner.nativeOnly);
    if(sampler){
      await sampler.ready;
      armed=valid();
    }
  }
  let plan=owner.plan,i=owner.i,round=owner.rounds,when=elapsed();
  let pending=0,busy=false,closed=false,retryAfter=0,retryWall=0,primed=false;
  const queue=owner.live={sync,time:null,completed:false,
    protectedUntil:()=>Math.min(output?offset+output.buffered()*1000:when,owner.limit||Infinity),
    level:s.volume,ready:()=>armed};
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
  // The ordinary queue is short because each source holds a full mix.
  // A sampler keeps a small reusable vocabulary and just the future word
  // positions. Bound both the time horizon and outstanding game objects.
  function needsAudio(){
    if(armed){
      if(output&&when>=limit)return true;
      const native=sampler.native,ahead=when-elapsed();
      if(native&&sampler.active>12500)return false;
      // A response can change the remaining palace schedule. Don't keep
      // building an hour of speculative trials on each rapid key press.
      const interactive=s.numbers&&!s.numbers.listening&&owner.palace&&
        !document.hidden&&owner.lastAnswer!=null&&now()-owner.lastAnswer<3500;
      // The APK releases single-use speech after playback. The web
      // encoder releases it earlier, as soon as each sentence is encoded.
      if(output?.backpressured)return false;
      if(output&&!output.native&&!s.stereo&&when-offset-output.buffered()*1000>100000)return false;
      const minutes=interactive?(output?0.3:1):output?40:native?12:s.stereo?90:18;
      const needNext=digits?digits.p.rows.length<2:pending<2;
      return (ahead<minutes*60000||needNext)&&pending<6500&&(!digits||digits.p.rows.length<1900);
    }
    if(digits)return digits.p.rows.length<125&&when-elapsed()<125000;
    const background=mobile||document.hidden;
    return pending<3||(pending<(background?112:12)&&when-elapsed()<(background?75000:12000));
  }
  let offset,tail=0;
  function startClock(){
    offset=elapsed()-player.audioTime()*1000;
    queue.time=()=>offset+player.audioTime()*1000;
  }
  function commit(until=when,final=false){
    if(output&&offset!==undefined)output.commit(Math.max(0,(until-offset)/1000),final);
  }
  function finishAtLimit(){
    closed=true;
    const drain=Math.max(100,player.outputDrainMs?.()||0);
    const end=Math.max(limit,tail+drain);
    commit(end,true);
    add(end,'end');
  }

  function nextRound(){
    plan=game.planRound(s,plan.history());
    i=0;round++;
  }
  // One rolling timeline covers the cue, every digit and the first prompt
  // of the next round, even if the phone defers the page's timer callbacks.
  let digits=null;
  function planDigits(p,resume=false){
    let repeat=null;
    when=p.at+400;
    if(resume){
      const row=p.rows[0];
      p.rows.length=0;
      if(row?.finished){
        p.rows.push(row);
        when=row.until;
      }else{
        repeat=row?.trial;
        when=Math.max(row?.at??when,elapsed()+player.startLead()*1000);
      }
    }
    digits={p,history:p.history.slice(),repeat};
  }
  function planOneNumber(){
    const {p,history}=digits,c=s.numbers;
    const trial=digits.repeat||numberKit.game.makeTrial(history,c);
    digits.repeat=null;
    const sequence=c.speak?(sampleAhead()?sampler.numbers(trial.values,c,numberKit):
      numberKit.audio.buildSequence(trial.values,c,numberKit.data)):null;
    const spoken=sequence?1000*(sequence.live?sequence.duration:sequence.samples.length/sequence.sampleRate)+(player.outputDrainMs?.()||80):0;
    let at=Math.max(when,elapsed()+(sequence?(primed?25:player.startLead()*1000):0));
    // Allow memory fill even when one response interval exceeds the
    // palace. A final shortened response may be answered, never timed out.
    const required=spoken+(!c.listening&&trial.scored?1000:0);
    if(at+required+5>p.end){
      when=p.end;digits=null;
      commit(Math.min(when,limit));
      if(when<limit){
        if(onlyPalace){add(when,'return');closed=true}
        else nextRound();
      }
      return;
    }
    if(sequence){
      const buffer=sequence.live?sequence:player.prepareNumbers(sequence,c.volume);
      when=at;
      at=schedule(buffer);
    }
    const end=at+spoken,deadline=end+(c.listening?0:c.response*1000);
    const until=Math.min(p.end,c.listening?Math.max(at+c.seconds*1000,end):deadline+450);
    p.rows.push({trial,at,end,deadline,until});
    addDigitHistory(history,trial,c.n);
    when=until;
    commit();
  }

  // Resume a user-paused countdown without repeating its previous speech.
  if(owner.phase==='think'){
    when=Math.max(when,owner.until);
    add(Math.min(when,limit),'complete');
    i++;
  }else if(owner.phase==='loci'){
    if(s.numbers)planDigits(owner.palace,true);
    else{when=Math.max(when,owner.until);nextRound()}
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
      if(owner.palace)syncNumbers(e.at);
      if(e.kind==='return'){
        owner.palace=null;owner.rounds++;
        checkpoint();restartAudio();
        if(owner.controls.palaceOnly)nativePalace(owner,false);
        if(left())newRound();else end();
        return;
      }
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
        pending--;owner.palace=null;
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
        if(e.kind==='loci')owner.palace=e.palace||null;
      }else if(e.kind==='complete'){
        queue.completed=true;
        record();continue;
      }
      stage(e.kind,e.span||0);
      owner.until=e.at+(e.span||0);
      changed=true;
    }
    if(owner.palace)syncNumbers(time);
    if(changed){
      render();
      if(window.scrollY>0)window.scrollTo(0,0);
    }
    if(!busy&&!closed&&time>=retryAfter&&now()>=retryWall&&needsAudio())fill();
  }

  function schedule(buffer){
    const lead=primed ? .025 : player.startLead();
    const at=Math.max(player.audioTime()+lead,(when-offset)/1000);
    const ticket=buffer.live?sampler.schedule(buffer,at):player.schedulePrepared(buffer,{when:at});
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
    ticket.finished?.then(ok=>{if(ok)sync();else interrupted()},interrupted);
    return start;
  }
  async function palace(){
    if(s.guide==='device'){
      add(when,'device');closed=true;return;
    }
    let missed=false;
    if(s.guide!=='off'){
      let cue;
      try{
        cue=cachedCue||await (output?sampler.guide(s.guide,s.rate):player.prepareGuide(s.guide,s.rate));
        if(armed&&cue)cachedCue=cue;
      }catch{}
      if(!valid())return;
      if(cue&&elapsed()<limit){
        when=schedule(cue);
        add(when,'guide');
        when+=cue.duration*1000;
      }else missed=true;
    }
    const span=s.loci*60000;
    const block=s.numbers?newPalace(when,Math.min(limit,when+span)):null;
    add(when,'loci',{span,missed,palace:block});
    if(block)planDigits(block);
    else{when+=span;if(when<limit)nextRound()}
    commit(Math.min(when,limit));
  }

  async function fill(){
    busy=true;
    try{
      if(visualPalace)offset=0;
      if(offset===undefined&&owner.controls?.streaming){
        const recover=()=>{
          if(!valid())return;
          // Retry the independent player after a mid-session route loss.
          // A failure before playback or two close together use Web Audio.
          if(output?.time()>1&&now()-(owner.lastRebuild??-Infinity)>60000)owner.lastRebuild=now();
          else{
            owner.controls.streaming=false;owner.controls.fallback=true;
            if(owner.controls.phone)bindPlayback(owner);
          }
          // Fix the game position to the last actually played frame before
          // cancelling. Do not count any unplayed part of a buffered round.
          owner.controls.rejoin();
        };
        const opened=player.openMedia({...parts(s),stereo:s.stereo},()=>sync(),recover);
        if(opened){
          sampler=opened.sampler;
          queue.output=output=opened.output;
          armed=true;startClock();
          commit(Math.min(when,limit));
        }else{
          owner.controls.fallback=true;player.legacyPlayback();
          if(owner.controls.phone)bindPlayback(owner);
        }
      }
      if(offset===undefined){
        const ready=await player.prepare();
        if(!valid())return;
        if(!ready)throw Error('Audio unavailable');
        if(!coldStart)startClock();
        // Start at once on ordinary native audio. The sampler takes over at
        // a whole-trial boundary once its rendering thread is ready.
        openSampler().catch(()=>{armed=false});
      }
      // Limit work and memory independently of N, round length and session
      // length. Enqueue real speech on both sides of long silent intervals.
      while(valid()&&!closed&&needsAudio()){
        if(sampleAhead()&&now()-lastYield>6){
          // A short turn for controls, drawing and any cancellation. No
          // per-voice timers, especially when a page turns invisible.
          await paceRefill(when-elapsed()>900000?32:0);
          if(!valid())return;
          lastYield=now();
        }
        if(digits){
          if(when>=limit||elapsed()>=limit){finishAtLimit();break}
          // Stereo rows carry up to 18 full words. Yield more often while
          // preparing them so the current spoken trial has room to render.
          const batch=s.numbers.stereo?Math.max(1,Math.floor(6/s.numbers.count)):8;
          if(!sampleAhead()&&digits.p.rows.length&&digits.p.rows.length%batch===0){
            await paceRefill(when-elapsed()>10000?40:0);
            if(!valid())return;
          }
          planOneNumber();continue;
        }
        if(primed&&s.stereo&&!sampleAhead()){
          const ahead=when-elapsed();
          await paceRefill(ahead>12000?160:ahead>4500?85:0);
          if(!valid())return;
        }
        if(when>=limit||elapsed()>=limit){
          finishAtLimit();break;
        }
        if(i===plan.size){
          await palace();continue;
        }
        const entry=plan.ensure(i);
        // The online single-voice library is split into small packs.
        // Overlap a bounded number of requests instead of a sequential
        // round trip per sentence. No device voices are involved.
        if(output&&!s.pentagon&&!s.stereo&&!$('sentience-source')){
          const windowSize=Math.max(2,Math.floor(8/s.count));
          for(let k=i+1;k<Math.min(i+windowSize,plan.size);k++)speech.preload(plan.ensure(k).trial);
        }
        const buffer=await (prefetched||(sampleAhead()?sampler.trial(entry.trial):player.prepareTrial(entry.trial,parts(s))));
        prefetched=null;
        if(!valid())return;
        if(!buffer)throw Error('Unable to prepare the next prompt');
        // Give the renderer one trial of headroom before the first sample.
        // A slow or failed speculative render must never block current speech.
        if(!primed&&!buffer.live&&buffer.stereo&&i+1<plan.size){
          const next=plan.ensure(i+1);
          prefetched=player.prepareTrial(next.trial,parts(s)).catch(()=>null);
          let wait;
          await Promise.race([prefetched,new Promise(done=>{wait=setTimeout(done,280)})]);
          clearTimeout(wait);
        }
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
        commit();
        i++;
        if(i===plan.size)speech.preloadGuide(s.guide);
        else if(!output&&!s.stereo&&i+1<plan.size)speech.preload(plan.ensure(i+1).trial);
      }
    }catch(error){
      if(!valid())return;
      // A slow fetch for a future prompt must not interrupt the current one.
      if(when>elapsed()&&(!output||output.buffered()>output.time()+.08)){
        // Media time stops at the last playable sample, so retry network
        // work on a wall-clock deadline rather than an unreachable cue.
        retryAfter=output?0:Math.min(when,elapsed()+1000);
        if(output)retryWall=now()+1000;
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
  if(run.i+1===run.plan.size){
    checkpoint();
    if(run.controls?.streaming){stage('guide');render();startQueue()}
    else guide();
    return;
  }
  run.audio.delete(run.i);run.i++;
  run.plan.ensure(run.i);
  if(window.scrollY>0)window.scrollTo(0,0);
  present();
}
async function guide(){
  const token=generation,s=run.config;
  run.cueMissed=false;stage('guide');render();window.scrollTo(0,0);
  try{
    if((s.voice!=='off'||s.numbers)&&s.guide!=='off'){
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
// A manual or text-only Worlds round can still have a long spoken number
// palace. Hand the clock to Android for that interval, then restore the
// original controls as soon as the player returns to the manual round.
function nativePalace(session,active){
  player.release();
  session.controls.palaceOnly=session.controls.streaming=active;
  player.beginPlayback(session.controls);
  bindPlayback(session);
}
function beginLoci(){
  restartAudio();
  if(run.config.numbers?.speak&&!canQueue(run.config)&&!run.controls.fallback&&
     window.WorldsLive?.native&&player.openMedia)nativePalace(run,true);
  const span=run.config.loci*60000;
  stage('loci',span);
  if(run.config.numbers)run.palace=newPalace(run.until-span,Math.min(run.until,run.limit||Infinity));
  render();
  if(canQueue(run.config)||run.palace)startQueue();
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
    if(run.palace||canQueue(run.config)&&['think','loci','guide'].includes(run.phase)){render();startQueue();return}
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
  if(!run?.controls||run.controls.phone)return;
  try{navigator.mediaSession.playbackState=state}catch{}
}
function startPlayback(){
  const session=run;
  const androidMedia=!!window.WorldsLive?.native||session.config.androidMedia;
  const controls=session.controls={
    stereo:session.config.stereo,
    requiresStereo:session.config.stereo||!!session.config.numbers?.stereo,
    androidMedia,
    streaming:!!(player.openMedia&&canQueue(session.config)&&session.config.guide!=='device'&&
      (!session.config.stereo||androidMedia)&&window.WorldsLive?.supported()),
    rejoin:(replaceDevice=false)=>{
      if(run!==session||session.paused)return;
      // Keep the original trial, including any partially answered trio.
      // A fresh schedule cannot overlap the generation it replaces.
      pause();
      if(run===session&&session.paused&&!session.error){
        if(replaceDevice){player.release();player.beginPlayback(controls)}
        pause();
      }
    },
    paused:()=>run!==session||session.paused,
    pause:()=>{if(run===session&&!run.paused)pause()},
    resume:()=>{if(run===session&&run.paused)pause()}
  };
  player.beginPlayback(controls);
  bindPlayback(session);
}
function bindPlayback(session){
  session.detach?.();session.detach=null;
  const controls=session.controls;
  controls.mediaPause=controls.mediaPlay=false;
  controls.phone=!!(controls.streaming&&window.WorldsPhone);
  const actions={play:controls.resume,pause:controls.pause,
    stop:()=>{if(run===session)end()},
    nexttrack:()=>{if(run===session){if(run.palace)respondNumber(true);else advance()}},
    previoustrack:()=>{if(run===session&&run.palace){respondNumber(false);return}if(run===session&&!run.paused&&['think','listen'].includes(run.phase)){restartAudio();present()}}
  };
  const dispatch=handler=>()=>{
    if(run!==session)return;
    // Hardware controls can arrive before timers resume after screen lock.
    run.live?.sync();
    if(run===session)handler();
  };
  if(controls.phone){
    const handlers=Object.fromEntries(Object.entries(actions).map(([name,fn])=>[name,dispatch(fn)]));
    session.detach=window.WorldsPhone.bind(handlers);
    controls.mediaPause=controls.mediaPlay=true;
    return;
  }
  const media=navigator.mediaSession;
  if(!media)return;
  try{
    media.metadata=new MediaMetadata({title:'Cross-domain Worlds',artist:session.config.n+'-back · Emergent Imagination'});
  }catch{}
  // MediaSource is seekable, but jumping past an unheard stimulus would
  // silently corrupt comparisons. The headset track buttons retain their
  // existing game actions.
  if(controls.streaming)actions.seekto=actions.seekforward=actions.seekbackward=()=>{};
  for(const [action,handler] of Object.entries(actions)){
    try{
      media.setActionHandler(action,dispatch(handler));
      if(action==='pause')controls.mediaPause=true;
      if(action==='play')controls.mediaPlay=true;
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
  if(s.palaceNumbers&&(!s.numbers||s.numbers.stereo&&!numberKit.audio.trioAvailable(numberKit.data))){refreshNumbers();return}
  if(flowOnly){s.interval=0;s.cadence='starts'}
  // A local file viewer may refuse History API writes. In-game navigation still works.
  try{if(!history.state?.crossPlaying)history.pushState({crossPlaying:true},'')}catch{}
  run={config:s,limit:s.duration*60000,elapsed:0,since:now(),paused:false,date:Date.now(),
    i:0,rounds:0,results:[],audio:new Map(),error:''};
  run.wasHidden=!!document.hidden;
  if(s.numbers)run.numbers={listening:s.numbers.listening,score:numberKit.game.emptyScore(),heard:0,skipped:0};
  if(s.voice!=='off'||s.numbers){
    startPlayback();
    if(!run.controls.streaming&&(s.numbers?.speak||s.voice==='recorded'||['heart','emma'].includes(s.guide)))player.prepare();
  }
  $('live-tempo').append($('premise-tempo'));
  $('live').append($('master'));
  $('master').hidden=s.voice==='off'&&!s.numbers?.speak;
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
  $('tempo-home').before($('premise-tempo'));
  $('master-home').before($('master'));
  const {rounds,results,numbers}=run;
  run=null;
  $('trial').replaceChildren();
  if(!back){
    $('done').hidden=false;
    $('done').innerHTML='<nav class="session-nav">'+button('back','‹ Back to settings','small-btn')+
      '<a class="back-link" href="./">All worlds</a></nav><h2>Session complete</h2><p class="lead">'+results.length+
      (results.length===1?' trial':' trials')+' · '+rounds+' Imagi Loci</p>'+numberSummary(numbers)+'<div class="actions">'+button('again','Start another session','primary')+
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
  if(id==='premise-rate'){changeTempo(+tempoPicker.value);return}
  if(id==='pentagon')switchPattern();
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
function commitVolume(){
  if(run?.live?.output&&!run.live.output.setMaster&&run.config.volume!==run.live.level)run.controls.rejoin();
}
$('volume').addEventListener('change',commitVolume);
$('mute').onclick=()=>{$('volume').value=+$('volume').value?0:lastVolume;volume();commitVolume();save()};
$('preview').onclick=()=>preview();
$('lock-adapt').onclick=()=>{
  silence();
  $('voice').value='recorded';
  if($('stereo').checked&&window.WorldsLive?.supported())$('androidMedia').checked=true;
  if(settings().sphere)$('sphereRead').checked=false;
  else if($('mode').value!=='free')$('readKey').checked=false;
  if($('guide').value==='device')$('guide').value='heart';
  if($('cadence').value==='manual')$('cadence').value='after';
  if($('palaceNumbers').checked&&numberKit)$('pal-speak').checked=true;
  refresh('voice');save();
};
$('quick-flow').onclick=()=>{if($('options').reportValidity()){save();start(true)}};
$('autoTrials').onclick=()=>{
  customTrials=null;
  trialCount.value=game.suggestedTrials(+$('n').value);
  refresh('trialsPerRound');save();
};
$('sphere-reset').onclick=()=>{
  for(const l of sphere.alphabet)$('sw-'+l).value=sphere.worlds[l];
  silence();save();
};
$('restore').onclick=()=>{
  for(const l of core.LETTERS)$('key-'+l).value=game.letterKey[l];
  silence();save();
};
$('options').onsubmit=e=>{e.preventDefault();save();start()};
$('app').addEventListener('click',e=>{
  const b=e.target.closest('button');
  if(!b||b.disabled)return;
  if(b.dataset.tempo!==undefined){changeTempo(+b.dataset.tempo);return}
  if(b.dataset.seconds!==undefined){$('interval').value=b.dataset.seconds;change({target:$('interval')});return}
  if(b.dataset.example!==undefined){preview(+b.dataset.example);return}
  if(b.dataset.answer!==undefined){respondNumber(b.dataset.choice==='0',+b.dataset.answer);return}
  // Touch controls may arrive before the first timer after a screen lock.
  if(run?.live && ['advance','replay','end','back','beginLoci','reveal','pal-yes','pal-no'].includes(b.dataset.do)){
    run.live.sync();
    if(!run)return;
  }
  switch(b.dataset.do){
    case 'back':setup();if(history.state?.crossPlaying)history.back();break;
    case 'again':start(quickFlow);break;
    case 'pal-yes':case 'pal-no':respondNumber(b.dataset.do==='pal-yes');break;
    case 'advance':advance();break;
    case 'replay':if(!run.paused&&['think','listen','loading'].includes(run.phase)){restartAudio();present()}break;
    case 'pause':case 'retry':pause();break;
    case 'text':
      run.config.voice='off';$('master').hidden=true;
      if(run.config.numbers){run.config.numbers.speak=false;run.config.numbers.audioOnly=false}
      pause();break;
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
  if(run?.config.numbers?.keyboard&&!run.paused&&!e.repeat&&!e.ctrlKey&&!e.altKey&&!e.metaKey&&
      !/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)&&['f','j','d','k'].includes(e.key.toLowerCase())){
    run.live?.sync();
    if(run?.palace){e.preventDefault();respondNumber(['f','j'].includes(e.key.toLowerCase()));return}
  }
  if(!run||e.repeat||e.target.closest?.('.downloads')||/INPUT|TEXTAREA|SELECT|BUTTON|SUMMARY|A/.test(e.target.tagName))return;
  if(e.code==='Space'){e.preventDefault();pause()}
  if(!run||run.paused||run.phase!=='think')return;
  run.live?.sync();
  if(!run||run.paused||run.phase!=='think')return;
  if(e.key==='Enter'){e.preventDefault();advance()}
  if(e.key.toLowerCase()==='r'&&run.config.voice!=='off'){restartAudio();present()}
});
// Enter the background with the real device clock reconciled. Never
// turn a user pause into a resume when the page becomes visible again.
document.addEventListener('freeze',()=>{
  if(!run||run.paused)return;
  run.wasHidden=true;
  run.live?.sync();
});
function resumeView(){
  if(!run||run.paused||document.hidden)return;
  player.resumePlayback();
  tick();
}
document.addEventListener('visibilitychange',()=>{
  if(document.hidden)run?.live?.sync();
  else resumeView();
  if(run)run.wasHidden=!!document.hidden;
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
