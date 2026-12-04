import { NODE_STYLES, LEVELS, HOLD, cardAt, initialWorld, describeCard, describeModifier, describeGoal, shortCard, actionLabel, legalAction } from './engine.mjs?v=live3';
import { DEFAULT_SETTINGS, LIVE_PHASE_STARTS, normalizeSettings, createSession, currentTrial, chooseAction, clearAction, revealMemory, tick, pauseSession, resumeSession, endSession, summarize, serializeSession, restoreSession } from './session.mjs?v=live3';
import { FlowScene } from './scene.mjs?v=live3';

const $ = id => document.getElementById(id);
const KEYS = { prefs:'poi.xytelligence.settings.v3', save:'poi.xytelligence.session.v3', stats:'poi.xytelligence.results.v3', theme:'poi.xytelligence.theme.v1', context:'poi.xytelligence.context.v3' };
const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const setText = (id,value) => { if($(id))$(id).textContent = value; };
const show = (id,visible) => { if($(id))$(id).hidden = !visible; };
const read = (key,fallback) => {try {const raw=localStorage.getItem(key);return raw ? JSON.parse(raw) : fallback;}catch{return fallback;}};
function save(key,value) {
  try {localStorage.setItem(key,JSON.stringify(value));}
  catch {show('storage-note',true);setText('storage-note','Play continues, but this browser could not save your progress.');}
}
function announce(message){setText('announcement',message);}
const names = NODE_STYLES.map(node=>node.name);
const familyNames = {transfer:'direct flows',relay:'chains',gate:'gated flows',switch:'conditional reversals',feedback:'feedback',split:'competing flows'};
let settings = normalizeSettings(read(KEYS.prefs,DEFAULT_SETTINGS));
let results = read(KEYS.stats,[]);
if(!Array.isArray(results))results=[];
results=results.filter(item=>item&&Number.isInteger(item.seed)&&Number.isFinite(item.accuracy)).slice(-50);
let session = null;
try {session=restoreSession(localStorage.getItem(KEYS.save));}catch{}
let practiceFocus = read(KEYS.context,null);
if(practiceFocus?.seed!==session?.seed)practiceFocus=null;
let returnSession = null;
let activeDialog = null;
let previousFocus = null;
let lastTime = performance.now();
let lastSave = lastTime;
let audioContext = null;
let feedbackUntil = 0;
let sceneSnapshot = null;
const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const scene = new FlowScene($('scene-mount'),action=>selectAction(action));

function persist() {
  if(session&&!session.guided){
    try {localStorage.setItem(KEYS.save,serializeSession(session));}
    catch {show('storage-note',true);setText('storage-note','Play continues, but this browser could not save your progress.');}
  }
  save(KEYS.prefs,settings);
  lastSave=performance.now();
}
function unlockSound(){
  if(!settings.sound)return;
  try {
    const Audio=window.AudioContext||window.webkitAudioContext;
    if(!Audio)return;
    audioContext ||= new Audio();
    if(audioContext.state==='suspended')audioContext.resume().catch(()=>{});
  }catch{}
}
function bell(success=null){
  if(!settings.sound||audioContext?.state!=='running')return;
  const now=audioContext.currentTime;
  const frequency=success===false?392:success===true?659.25:523.25;
  [1,2.01,3.98].forEach((partial,index)=>{
    const oscillator=audioContext.createOscillator(),gain=audioContext.createGain();
    oscillator.type='sine';oscillator.frequency.value=frequency*partial;
    gain.gain.setValueAtTime(0,now);
    gain.gain.linearRampToValueAtTime(settings.volume/100*.09/(index+1)**2,now+.012);
    gain.gain.exponentialRampToValueAtTime(.0001,now+.65+index*.08);
    oscillator.connect(gain);gain.connect(audioContext.destination);
    oscillator.start(now);oscillator.stop(now+1);
  });
}
function randomSeed(){
  const values=new Uint32Array(1);
  if(window.crypto?.getRandomValues)window.crypto.getRandomValues(values);
  else values[0]=(Date.now()^Math.floor(Math.random()*0xffffffff))>>>0;
  return values[0];
}

// Practice uses observed explicit decisions, not a diagnosis of why an error
// happened. Only the next session's stream is selected; no announced cue or
// declared future possibility is ever changed to fit an answer.
function selectPracticeSeed(baseSeed){
  if(!settings.practice||settings.level===1)return {seed:baseSeed,focus:null};
  // Every generated sequence already includes a direct transfer. Focus only
  // on families whose exposure can actually vary between candidate streams.
  const available=settings.level===2?['relay']:settings.level===3?['relay','gate','switch','feedback']:['relay','gate','switch','feedback','split'];
  const evidence={};
  for(const result of results.slice(-20)){
    if(!result.completed||result.guided)continue;
    for(const [family,record] of Object.entries(result.families||{})){
      evidence[family] ||= {attempted:0,correct:0};
      evidence[family].attempted+=record.attempted||0;
      evidence[family].correct+=record.attemptedCorrect||0;
    }
  }
  const candidates=available.filter(family=>evidence[family]?.attempted>=6&&evidence[family].correct/evidence[family].attempted<.8);
  if(!candidates.length)return {seed:baseSeed,focus:null};
  candidates.sort((a,b)=>evidence[a].correct/evidence[a].attempted-evidence[b].correct/evidence[b].attempted);
  const focus=candidates[0];
  let bestSeed=baseSeed,bestCount=-1;
  for(let variant=0;variant<16;variant++){
    const seed=(baseSeed+Math.imul(variant,0x9e3779b9))>>>0;
    let count=0;
    for(let index=0;index<settings.trials-settings.n;index++)count+=Number(cardAt(seed,index,settings.level).stages.some(stage=>stage.kind===focus));
    if(count>bestCount){bestCount=count;bestSeed=seed;}
  }
  return {seed:bestSeed,focus,evidence:evidence[focus]};
}
function startSession(){
  unlockSound();
  const choice=selectPracticeSeed(randomSeed());
  session=createSession(settings,choice.seed);
  returnSession=null;
  practiceFocus={...choice};
  save(KEYS.context,practiceFocus);
  lastTime=performance.now();resetFeedback();
  render();persist();bell();
  show('forecast-panel',false);
  $('forecast-toggle')?.setAttribute('aria-expanded','false');
  announce('Watch the connections change. Remember their order and choose one move before the echo.');
}
function startGuide(){
  if(session?.phase==='running'&&!session.guided){
    syncClock();pauseSession(session);persist();returnSession=session;
  }else if(!session?.guided)returnSession=null;
  session=createSession({...DEFAULT_SETTINGS,n:1,level:1,horizon:2,seconds:12,trials:8,adaptive:false,motion:settings.motion},72819,{guided:true});
  lastTime=performance.now();resetFeedback();
  unlockSound();render();bell();
  announce('Guided stream. Watch three live changes. The sequence returns one trial later.');
}
function playAgain(){
  if(session?.guided&&returnSession){
    session=returnSession;returnSession=null;
    lastTime=performance.now();resetFeedback();render();persist();return;
  }
  startSession();
}
function recordCompletion(){
  if(!session||session.phase!=='results'||session.guided)return;
  if(results.some(item=>item.seed===session.seed))return;
  const summary=summarize(session);
  results.push({seed:session.seed,at:new Date().toISOString(),n:session.settings.n,level:session.settings.level,horizon:session.settings.horizon,seconds:session.settings.seconds,focus:practiceFocus?.focus||null,...summary});
  results=results.slice(-50);save(KEYS.stats,results);
  if(summary.completed&&session.settings.adaptive){
    settings=normalizeSettings({...settings,n:summary.nextN});save(KEYS.prefs,settings);
  }
}
function transitionFeedback(record){
  if(!record)return '';
  if(record.warmup)return 'Sequence stored. Keep watching the next transformation.';
  const decision=record.omission?'No response. Choose Hold to wait deliberately.':record.blocked?'Your selected send was blocked at the pulse.':record.assisted?'Assisted choice recorded.':record.correct?'Strong decision.':'A better continuation was available.';
  const goal=record.goalResult?(record.goalResult.met?' Target reached.':' Target missed; the world carries on.'):'';
  return decision+goal;
}
function resetFeedback(){
  feedbackUntil=0;
  $('status-message').dataset.outcome='';
  const trial=currentTrial(session);
  setText('status-message',session?.phase==='results'?'The stream is complete. Review your decisions.':trial?.warmup?'Watch the changes. Remember their order.':practiceFocus?.focus?'Practice focus: '+familyNames[practiceFocus.focus]+'.':'Watch the whole transformation. Plan for its return.');
  if(session?.guided)renderCoach(trial);
}
function onBoundary(){
  const record=session.lastResult;
  if(session.phase==='results')recordCompletion();
  render();
  for(const event of session.lastLiveEvents||[])scene.settle({before:event.before,after:event.after,transfers:event.flows,channel:'live'});
  if(record)scene.settle({before:record.before,after:record.after,afterIntervention:record.afterIntervention,transfers:record.flows,channel:'echo'});
  setText('status-message',transitionFeedback(record));
  $('status-message').dataset.outcome=record?.warmup?'warmup':record?.independent?'success':record?.assisted?'assisted':'miss';
  feedbackUntil=performance.now()+1500;
  bell(record?.warmup?null:record?.correct);
  persist();
}
function syncClock(now=performance.now()){
  const elapsed=Math.max(0,now-lastTime);lastTime=now;
  if(!session||activeDialog||session.paused||session.phase!=='running')return false;
  const revision=session.liveRevision;
  if(tick(session,elapsed)){onBoundary();return true;}
  if(session.liveRevision!==revision){
    render();
    for(const event of session.lastLiveEvents||[])scene.settle({before:event.before,after:event.after,transfers:event.flows,channel:'live'});
  }
  return false;
}
function selectAction(action){
  if(syncClock()||activeDialog||!session||session.paused||session.phase!=='running')return;
  if(!chooseAction(session,action)){
    announce('Choose a reservoir or Hold while the stream is running.');return;
  }
  unlockSound();renderSelection();renderScene();persist();
  announce(actionLabel(action)+' selected for the pulse. You can change it while the system evolves.');
}
function togglePause(){
  if(activeDialog)return;
  if(!session){startSession();return;}
  if(session.phase==='results'){playAgain();return;}
  syncClock();
  if(session.phase!=='running')return;
  if(session.paused)resumeSession(session);else pauseSession(session);
  lastTime=performance.now();render();persist();
}
function endCurrent(){
  if(!session)return;
  endSession(session);recordCompletion();render();persist();
}
function miniCard(card){
  const amount=card.kind==='split'?'1 to each':card.amount+' unit'+(card.amount===1?'':'s');
  const condition=card.kind==='gate'?' · only if '+names[card.gate.node]+' ≥ '+card.gate.threshold:
    card.kind==='switch'?' · '+names[card.gate.node]+' ≥ '+card.gate.threshold+' reverses it':
    card.kind==='feedback'?' · destination ≥ 3 sends 1 back':
    card.kind==='relay'?' · in that order':'';
  return amount+condition;
}
function renderForecast(trial){
  const host=$('forecast-list');
  host.replaceChildren();
  const assisted=!!trial&&!trial.warmup&&(session.guided||session.assisted);
  show('echo-assist',assisted);
  setText('echo-assist',assisted?'Remembered sequence: '+describeCard(trial.activeCard)+' '+describeModifier(trial.modifier)+'.':'');
  if(!trial||trial.warmup){
    setText('forecast-note','The first '+(session?.settings.n||settings.n)+' trials build the memory stream. Each live sequence returns N trials later.');
    return;
  }
  for(const [offset,slot] of trial.forecast.entries()){
    if(offset===0)continue;
    const row=document.createElement('div');row.className='forecast-item';
    const modifier=slot.modifier.type==='reverse'?'reverse order and direction':slot.modifier.type==='double'?'double transfers':'original order';
    const label='Trial '+(slot.index+1)+' · echo trial '+(slot.sourceIndex+1);
    const programme=slot.liveCards?.[0];
    const stages=programme?.stages||[];
    const firstPair=stages.slice(0,2).map(describeCard).sort();
    const possible=firstPair.length===2?'<span class="future-order"><b>First two, either order:</b><br>'+firstPair.map(esc).join('<br>')+'</span><span><b>Then:</b> '+esc(describeCard(stages[2]))+'</span>':'';
    row.innerHTML='<span class="forecast-when">+'+offset+'</span><span class="forecast-description"><strong>'+esc(label)+'</strong><small>Echo: '+esc(modifier)+'. Recall its sequence.</small>'+possible+'</span>';
    host.append(row);
  }
  setText('forecast-note',trial.forecast.length===1?'Deadline this pulse: finish the live changes, then your move, then the remembered echo.':'Future live changes have two possible orders. Watch each trial unfold to learn which one occurs. Your choice is judged fairly across those possibilities.');
}
function renderScene(){
  const trial=currentTrial(session);
  const idle=!session||session.phase==='results';
  const reveal=!!session?.guided||!!session?.assisted;
  const idleProgramme=cardAt(72819,0,2);
  sceneSnapshot={
    state:session?.world||initialWorld(72819),
    live:trial?{
      card:trial.liveCard,before:trial.liveBefore,step:trial.livePhase,steps:3,
      phaseProgress:trial.livePhaseProgress,progress:trial.progress,
      executed:trial.liveExecuted>trial.livePhase,
    }:{card:idleProgramme.stages[0],before:initialWorld(72819),step:0,steps:3,phaseProgress:0,progress:0,executed:false},
    modifier:trial?.modifier||{type:'normal'},
    selected:session?.selected??null,goal:trial?.goal,
    goalNodes:trial?.goal?.conditions.map(condition=>condition.node)||[],
    active:!idle&&!session.paused&&!activeDialog,
    showEcho:reveal,echo:trial?.activeCard||null,
    motion:settings.motion&&!reducedMotion,
    paused:!!session?.paused||!!activeDialog,
    progress:trial?1-session.remainingMs/(session.settings.seconds*1000):0
  };
  scene.setWorld(sceneSnapshot);
}
function renderSelection(){
  const active=!!session&&session.phase==='running'&&!session.paused&&!activeDialog;
  for(let action=0;action<4;action++){
    const button=$('action-'+action);
    button.disabled=!active;
    button.classList.toggle('is-blocked-now',active&&!legalAction(session.world,action));
    button.setAttribute('aria-pressed',String(session?.selected===action));
    button.setAttribute('aria-label',actionLabel(action)+', key '+['A','F','J','L'][action]+(active&&!legalAction(session.world,action)?'. Blocked now; later live changes may make it possible.':''));
    button.title=actionLabel(action);
  }
  $('hold-btn').disabled=!active;
  $('hold-btn').setAttribute('aria-pressed',String(session?.selected===HOLD));
  $('primary-btn').disabled=!!activeDialog;
  setText('primary-btn',!session?'Play':session.phase==='results'?(session.guided&&returnSession?'Return':'Again'):session.paused?'Resume':'Pause');
  const blocked=active&&session.selected!==null&&!legalAction(session.world,session.selected);
  setText('selection-text',!session?'Watch the connections. Choose one move.':session.phase==='results'?'The stream is complete.':session.paused?'Your world and remaining time are kept.':session.selected===null?'Choose before the echo · Space to hold':actionLabel(session.selected)+(blocked?' · blocked now; still selected':' · selected for the pulse'));
}
function renderTimer(){
  const active=!!session&&session.phase==='running';
  setText('timer-text',!session?'Ready':session.phase==='results'?'Complete':session.paused?'Paused':(session.remainingMs/1000).toFixed(1)+'s');
  const progress=$('timer-progress');
  progress.max=1;progress.value=active?Math.max(0,session.remainingMs/(session.settings.seconds*1000)):1;
}
function renderCoach(trial){
  if(!session?.guided||!trial)return;
  if(trial.warmup){
    setText('status-message','Watch change '+(trial.livePhase+1)+' of 3. The moving links transfer real charge. Remember their order.');
  }else if(trial.livePhase===2){
    const move=trial.analysis.bestActions[0];
    setText('status-message','Try '+actionLabel(move)+'. Then the sequence from trial '+(trial.sourceIndex+1)+' returns.');
  }else setText('status-message','Watch how this change affects the whole system. Your selected move happens after all three live changes.');
}
function render(){
  const p=!session?'idle':session.phase==='results'?'results':session.paused?'paused':'running';
  document.body.dataset.phase=p;
  document.body.classList.toggle('is-guided',!!session?.guided);
  show('welcome-overlay',!session);
  show('pause-overlay',p==='paused');
  show('result-overlay',p==='results');
  const chosen=session?.settings||settings;
  setText('header-n','N = '+chosen.n);
  setText('header-level',(session?.guided?'Guided · ':'')+(LEVELS.find(level=>level.id===chosen.level)?.name||'Flow')+' · '+chosen.horizon+'-pulse horizon');
  setText('trial-count',(!session?0:session.phase==='results'?session.history.length:session.index+1)+' / '+chosen.trials);
  const summary=session?summarize(session):null;
  setText('score-text',summary?.total?(session.guided?summary.correct+' / '+summary.total+' guided choices':summary.accuracy+'% strong choices'):'—');
  const trial=currentTrial(session);
  if(trial){
    setText('cue-title','Trial '+trial.pulse+' · change '+(trial.livePhase+1)+'/3');
    setText('cue-link',describeCard(trial.liveCard));
    setText('cue-detail','Returns at trial '+(trial.pulse+chosen.n));
    setText('memory-label',trial.warmup?'Warm-up '+trial.pulse+' / '+chosen.n:'Echo '+chosen.n+'-back · trial '+(trial.sourceIndex+1));
    setText('modifier-text',trial.warmup?'Watch the order':trial.modifier.type==='reverse'?'Reverse order & direction':trial.modifier.type==='double'?'Double the echo':'Original order');
    setText('modifier-detail',trial.warmup?'Your move follows the live sequence. Scoring starts at trial '+(chosen.n+1)+'.':'Your move follows the live sequence, then the remembered sequence returns.');
    setText('goal-text',trial.goal?describeGoal(trial.goal):'Remember how it changes.');
    setText('goal-deadline',trial.goal?'After trial '+(trial.goalEnd+1)+' · '+trial.goalRemaining+' left':'Warm-up · not scored');
    $('goal-progress').innerHTML=trial.goal?trial.goal.conditions.map(condition=>'<span class="goal-condition"><strong>'+esc(names[condition.node])+'</strong> '+session.world[condition.node]+' / '+esc(condition.op==='min'?'≥ '+condition.value:condition.op==='max'?'≤ '+condition.value:condition.value)+'</span>').join(''):'';
    setText('world-caption','Connections act while you watch');
    show('reveal-btn',!trial.warmup&&!session.assisted&&!session.guided);
    renderForecast(trial);
    renderCoach(trial);
  }else{
    show('reveal-btn',false);
    setText('cue-title','Observe a living network');
    setText('cue-link','Watch three changes in each trial. Remember their order.');
    setText('cue-detail','The whole sequence returns N trials later');
    setText('memory-label','Past · present · future');
    setText('modifier-text','One move before the echo');
    setText('modifier-detail','The world changes within each trial and continues into the next.');
    setText('goal-text','Shape what happens next.');
    setText('goal-deadline','Plan '+chosen.horizon+' pulses ahead');
    $('goal-progress').replaceChildren();
    renderForecast(null);
  }
  if(!session){
    $('quick-n').value=String(settings.n);$('quick-level').value=String(settings.level);$('quick-horizon').value=String(settings.horizon);
  }
  renderScene();renderSelection();renderTimer();
  if(session?.phase==='results')renderResults();
}
function renderResults(){
  const summary=summarize(session);
  setText('result-score',summary.accuracy+'%');
  if(session.guided){
    setText('result-score',summary.correct+' / '+summary.total);
    document.querySelector('.score-caption').textContent='guided decisions';
    setText('result-title','The stream keeps moving.');
    $('result-details').innerHTML='<p>You watched '+session.history.length+' live sequences. Their connections changed within every response window.</p><p>The guide suggested a move once all three live connections had appeared. It does not affect your records or N level.</p>';
    setText('again-btn',returnSession?'Return to your session':'Start a regular session');
  }else{
    document.querySelector('.score-caption').textContent='strong independent decisions';
    setText('result-title','The choices that changed things.');
    const progression=summary.completed&&session.settings.adaptive?'Next session: '+summary.nextN+'-back.':summary.completed?'Automatic N adjustment is off.':'Ended early. Your N level is unchanged.';
    $('result-details').innerHTML='<p><strong>'+summary.hits+' / '+summary.total+'</strong> strong independent decisions · <strong>'+summary.goalsMet+' / '+summary.goals+'</strong> targets reached.</p><p>'+summary.assisted+' assisted choices · '+summary.omissions+' unanswered pulses.</p><p>'+progression+'</p><p class="result-note">A strong choice preserves the best achievable final balance, then the closest balance along the way. All equally good choices count.</p>';
    setText('again-btn','Play again · '+settings.n+'-back');
  }
  const reviewed=session.history.filter(record=>!record.warmup);
  $('result-review').innerHTML='<h3>Review after the stream</h3>'+reviewed.map(record=>{
    const chosen=record.action===null?'No response':actionLabel(record.action);
    const alternatives=record.bestActions.map(actionLabel).join(' or ');
    const label=record.omission?'No response':record.blocked?'Send blocked at the pulse':record.assisted?'Assisted':record.correct?'Strong choice':'Better continuation available';
    const worldLine=world=>world.map((value,index)=>names[index]+' '+value).join(' · ');
    return '<details><summary>Trial '+record.pulse+' · '+label+'</summary><p><strong>Live sequence:</strong> '+esc(describeCard(record.newCard))+'</p><p><strong>Remembered echo:</strong> '+esc(describeCard(record.card))+' '+esc(describeModifier(record.modifier))+'.</p><p><strong>Target:</strong> '+esc(describeGoal(record.goal))+' after trial '+(record.goalEnd+1)+'.</p><p><strong>Your choice:</strong> '+esc(chosen)+'. <strong>Best continuations:</strong> '+esc(alternatives)+'.</p><p><strong>Trial began:</strong> '+worldLine(record.liveBefore)+'<br><strong>After live changes:</strong> '+worldLine(record.liveAfter)+'<br><strong>After your move and echo:</strong> '+worldLine(record.after)+'</p><ul>'+record.events.map(event=>'<li>'+esc(event)+'</li>').join('')+'</ul>'+(record.reachableBefore===false?'<p>The previous choices had made this target unreachable. This pulse was graded on the best repair still possible.</p>':'')+'</details>';
  }).join('');
}
function renderStats(){
  const recent=[...results].reverse().slice(0,20);
  $('stats-content').innerHTML=recent.length?recent.map(result=>'<article class="history-row"><span>'+esc(new Date(result.at).toLocaleDateString(undefined,{month:'short',day:'numeric'}))+' · '+result.n+'-back · '+result.horizon+'-pulse horizon<small>'+result.goalsMet+'/'+result.goals+' targets · '+result.omissions+' unanswered'+(result.focus?' · more '+esc(familyNames[result.focus]):'')+'</small></span><strong>'+result.accuracy+'%</strong></article>').join(''):'<p>Your completed sessions will appear here.</p>';
  $('stats-content').insertAdjacentHTML('beforeend','<p>Practice focus uses explicit unassisted choices, with at least six observations in a relationship family. It changes the next session’s mix; it does not diagnose the cause of an error. Records remain in this browser.</p>');
}
function settingsToForm(value=settings){
  for(const key of ['n','level','horizon','seconds','trials','volume'])$('set-'+key).value=String(value[key]);
  for(const key of ['sound','motion','adaptive','practice'])$('set-'+key).checked=value[key];
  setText('set-volume-value',value.volume+'%');
}
function openDialog(id){
  syncClock();
  if(session?.phase==='running')pauseSession(session);
  persist();previousFocus=document.activeElement;activeDialog=id;
  if(id==='settings-dialog')settingsToForm();
  if(id==='stats-dialog')renderStats();
  render();$(id).showModal();
}
function closeDialog(id){
  if($(id).open)$(id).close();
  activeDialog=null;lastTime=performance.now();render();
  if(previousFocus?.isConnected)previousFocus.focus({preventScroll:true});
}
function buildHelp(){
  $('help-content').innerHTML=`
    <p class="help-intro"><strong>Watch it act now. Remember how it changed. It returns N trials later.</strong> One response window stays open throughout each trial.</p>
    <h3>The object is the information</h3>
    <p>The four reservoirs share six units. During a trial, the network changes three times. Its arrows reconnect, gates open or close, and charge really moves. Watch the direction, amount, condition, and order of those changes.</p>
    <p>Only the current change remains on the object. A still image of the last change does not show what happened earlier. The clock's three sections show how far the sequence has unfolded.</p>
    <h3>One move before the return</h3>
    <p>Tap a reservoir to select a send of one unit clockwise: <strong>Sun to Moon, Moon to Leaf, Leaf to Wave, Wave to Sun.</strong> Your selected send happens at the pulse, after the three live changes. Then the complete sequence from N trials ago returns as an <strong>echo</strong>. The resulting world continues straight into the next trial.</p>
    <p>You can select or revise your move while the object changes. An empty reservoir may fill before your move happens, so you may select it in advance. If it is still empty at the pulse, or its destination is full, the send is blocked and cannot score. <strong>Hold</strong> deliberately skips your send. The remembered echo still happens.</p>
    <h3>Why the order matters</h3>
    <div class="worked-plan"><p>Start with Sun 2, Moon 1, Leaf 1, Wave 2. Watch this sequence:</p><ol><li>Sun gives Moon 1.</li><li>Moon gives Leaf 2.</li><li>Leaf gives Wave 1.</li></ol><p>You finish with Sun 1, Moon 0, Leaf 2, Wave 3. Swap the first two changes and you finish with Sun 1, Moon 1, Leaf 1, Wave 3: Moon initially had only one unit to give. The last visible connection is identical, but the sequence has a different effect.</p></div>
    <h3>Keeping the past in use</h3>
    <p>At 1-back, trial 1's entire sequence returns at the end of trial 2. While preparing for that return, you observe trial 2's new sequence. At 2-back, trial 1's sequence returns at the end of trial 3. The first N trials are unscored warm-up with the same moving object and the same response window.</p>
    <p><strong>Original order</strong> replays the sequence as observed. <strong>Reverse order &amp; direction</strong> runs its last change first and reverses its arrows. <strong>Double the echo</strong> doubles its requested transfers. The visible modifier changes only the returning echo; the current live object shows what it is doing directly.</p>
    <h3>Read the connections</h3>
    <ul><li><strong>Arrows and travelling charge:</strong> show source, destination, and amount.</li><li><strong>Linked arrows:</strong> a chain operates in its numbered order.</li><li><strong>A gate tied to another reservoir:</strong> that reservoir's amount controls the connection. A closed gate prevents the flow.</li><li><strong>A reversal control:</strong> its condition changes an arrow's direction.</li><li><strong>A return path:</strong> feedback sends charge back after the destination reaches its threshold.</li><li><strong>Two outgoing paths:</strong> competing transfers share the same source, in the displayed order.</li></ul>
    <p>Each reservoir holds at most four. Transfers use only available charge and space. Charge is conserved. A structurally open path may carry nothing if its source is empty or its destination is full. Arrows show the direction that currently applies. A reversal labelled “reversed now” has already been reflected in that arrow; remember both its underlying direction and the condition that flipped it.</p>
    <h3>Plan for a future balance</h3>
    <p>The goal remains until the displayed deadline, across two to four ordinary trials. Choose only the next move; reconsider the remaining plan as live changes and remembered echoes alter the world. Mistakes carry forward.</p>
    <p><strong>Look ahead</strong> opens the forecast without stopping the clock. It identifies which past sequence will return. For a future live sequence it lists the first two changes without specifying their order, followed by its closing change. These are the two possible orders the planner considers. You discover the order by watching that trial unfold.</p>
    <p>A strong choice gives the best achievable final balance across the disclosed possibilities; tied final outcomes favour staying closer along the way. Every equally good choice counts. If a previous mistake has made the target unreachable, the best remaining repair still counts.</p>
    <h3>Controls and settings</h3>
    <p><strong>A, F, J, L</strong> or <strong>1–4</strong>: select a reservoir. <strong>Space</strong>: Hold. <strong>Backspace</strong>: clear a choice. <strong>P</strong>: pause. Help and settings pause the clock, and returning after a hidden tab opens paused.</p>
    <p>Memory distance, relationship difficulty, planning horizon, and trial duration are separate settings. The default is nine seconds per trial. Motion settings reduce decorative travel and easing while preserving every meaningful change and its timing.</p>
    <p>After a completed session, at least 75% strong independent decisions raises N; below 35% lowers it. Revealing an echo marks that trial assisted. Guided play does not affect records or progression. Practice focus uses observed decisions, not a diagnosis of memory or reasoning ability.</p>
    <button id="help-guide-btn" class="secondary-button" type="button">Try the guided stream</button>`;
  $('help-guide-btn').addEventListener('click',()=>{closeDialog('help-dialog');startGuide();});
}

$('start-btn').addEventListener('click',startSession);
$('tutorial-btn').addEventListener('click',startGuide);
$('again-btn').addEventListener('click',playAgain);
$('primary-btn').addEventListener('click',togglePause);
$('resume-btn').addEventListener('click',togglePause);
$('end-btn').addEventListener('click',endCurrent);
$('hold-btn').addEventListener('click',()=>selectAction(HOLD));
for(let action=0;action<4;action++)$('action-'+action).addEventListener('click',()=>selectAction(action));
$('reveal-btn').addEventListener('click',()=>{
  if(syncClock()||activeDialog)return;
  if(revealMemory(session)){
    render();persist();show('forecast-panel',true);
    $('forecast-toggle')?.setAttribute('aria-expanded','true');
    announce('Remembered sequence revealed. This trial is assisted.');
  }
});
$('forecast-toggle')?.addEventListener('click',()=>{
  const open=$('forecast-panel').hidden;
  show('forecast-panel',open);
  $('forecast-toggle').setAttribute('aria-expanded',String(open));
});
for(const [button,id] of [['settings-btn','settings-dialog'],['result-settings-btn','settings-dialog'],['help-btn','help-dialog'],['stats-btn','stats-dialog']])$(button).addEventListener('click',()=>openDialog(id));
for(const [button,id] of [['settings-cancel','settings-dialog'],['help-close','help-dialog'],['stats-close','stats-dialog']])$(button).addEventListener('click',()=>closeDialog(id));
for(const id of ['settings-dialog','help-dialog','stats-dialog'])$(id).addEventListener('cancel',event=>{event.preventDefault();closeDialog(id);});
$('settings-default').addEventListener('click',()=>settingsToForm(DEFAULT_SETTINGS));
$('set-volume').addEventListener('input',()=>setText('set-volume-value',$('set-volume').value+'%'));
$('settings-save').addEventListener('click',()=>{
  const next={};
  for(const key of ['n','level','horizon','seconds','trials','volume'])next[key]=Number($('set-'+key).value);
  for(const key of ['sound','motion','adaptive','practice'])next[key]=$('set-'+key).checked;
  settings=normalizeSettings(next);closeDialog('settings-dialog');startSession();
});
for(const key of ['n','level','horizon'])$('quick-'+key).addEventListener('change',()=>{
  settings=normalizeSettings({...settings,[key]:Number($('quick-'+key).value)});persist();render();
});
$('theme-btn').addEventListener('click',()=>{
  const theme=document.documentElement.dataset.theme==='dark'?'light':'dark';
  document.documentElement.dataset.theme=theme;save(KEYS.theme,theme);
  $('theme-btn').setAttribute('aria-label',theme==='dark'?'Use light theme':'Use dark theme');
});
document.addEventListener('keydown',event=>{
  if(event.ctrlKey||event.metaKey||event.altKey||event.repeat||activeDialog||event.target.closest('input,select,textarea,[contenteditable="true"]'))return;
  const key=event.key.toLowerCase();
  if(key==='escape'&&$('forecast-panel')&&!$('forecast-panel').hidden){
    event.preventDefault();show('forecast-panel',false);$('forecast-toggle').setAttribute('aria-expanded','false');return;
  }
  if(key==='enter'&&event.target.closest('button,a,summary'))return;
  const keyMap={a:0,f:1,j:2,l:3,'1':0,'2':1,'3':2,'4':3};
  if(Object.hasOwn(keyMap,key)){event.preventDefault();selectAction(keyMap[key]);}
  else if(key===' '&&session?.phase==='running'&&!session.paused){event.preventDefault();selectAction(HOLD);}
  else if(key==='p'||key==='escape'){event.preventDefault();togglePause();}
  else if(key==='enter'){event.preventDefault();togglePause();}
  else if(key==='backspace'){event.preventDefault();if(!syncClock()&&clearAction(session)){renderSelection();renderScene();persist();}}
});
document.addEventListener('visibilitychange',()=>{
  if(document.hidden&&session?.phase==='running'){syncClock();pauseSession(session);render();persist();}
  lastTime=performance.now();
});
window.addEventListener('pagehide',()=>{
  if(session?.phase==='running')pauseSession(session);
  persist();
});
function frame(now){
  syncClock(now);renderTimer();
  if(sceneSnapshot?.live&&session?.phase==='running'&&!session.paused&&!activeDialog){
    const progress=1-session.remainingMs/(session.settings.seconds*1000);
    const phase=session.livePhase;
    const begin=LIVE_PHASE_STARTS[phase],end=LIVE_PHASE_STARTS[phase+1]??1;
    sceneSnapshot.progress=progress;
    sceneSnapshot.live.progress=progress;
    sceneSnapshot.live.phaseProgress=Math.max(0,Math.min(1,(progress-begin)/(end-begin)));
  }
  scene.frame(now);
  if(feedbackUntil&&now>feedbackUntil){
    resetFeedback();
  }
  if(session?.phase==='running'&&!session.paused&&!session.guided&&now-lastSave>1500)persist();
  requestAnimationFrame(frame);
}
document.documentElement.dataset.theme=read(KEYS.theme,'light')==='dark'?'dark':'light';
$('theme-btn').setAttribute('aria-label',document.documentElement.dataset.theme==='dark'?'Use light theme':'Use dark theme');
buildHelp();
if(session?.phase==='results')recordCompletion();
render();
requestAnimationFrame(frame);
