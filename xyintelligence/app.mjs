import { NODE_STYLES, LEVELS, HOLD, cardAt, initialWorld, describeCard, describeModifier, describeGoal, shortCard, actionLabel, legalAction } from './engine.mjs?v=flow2';
import { DEFAULT_SETTINGS, normalizeSettings, createSession, currentTrial, chooseAction, clearAction, revealMemory, tick, pauseSession, resumeSession, endSession, summarize, serializeSession, restoreSession } from './session.mjs?v=flow2';
import { FlowScene } from './scene.mjs?v=flow2';

const $ = id => document.getElementById(id);
const KEYS = { prefs:'poi.xytelligence.settings.v2', save:'poi.xytelligence.session.v2', stats:'poi.xytelligence.results.v2', theme:'poi.xytelligence.theme.v1', context:'poi.xytelligence.context.v2' };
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
  const available=settings.level===2?['transfer','relay']:settings.level===3?['transfer','relay','gate','switch']:['relay','gate','switch','feedback','split'];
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
    for(let index=0;index<settings.trials-settings.n;index++)count+=Number(cardAt(seed,index,settings.level).kind===focus);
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
  announce('The continuous stream has started. Remember this link and choose one move.');
}
function startGuide(){
  if(session?.phase==='running'&&!session.guided){
    syncClock();pauseSession(session);persist();returnSession=session;
  }else if(!session?.guided)returnSession=null;
  session=createSession({...DEFAULT_SETTINGS,n:1,level:1,horizon:2,seconds:9,trials:8,adaptive:false,motion:settings.motion},72819,{guided:true});
  lastTime=performance.now();resetFeedback();
  unlockSound();render();bell();
  announce('Guided stream. The same automatic rhythm, with the remembered link and a suggested move visible.');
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
  if(record.warmup)return 'Link stored. The stream continues; warm-up is not scored.';
  const decision=record.omission?'No response. Use Hold when you intend to wait.':record.assisted?'Practice choice recorded.':record.correct?'Strong decision.':'A better continuation was available.';
  const movement=record.flows.length?record.flows.map(flow=>names[flow.from]+' gave '+names[flow.to]+' '+flow.amount).join('; ')+'.':'No charge moved.';
  const goal=record.goalResult?(record.goalResult.met?' Target reached.':' Target missed; the world carries on.'):'';
  return decision+' '+movement+goal;
}
function resetFeedback(){
  feedbackUntil=0;
  $('status-message').dataset.outcome='';
  const trial=currentTrial(session);
  setText('status-message',session?.phase==='results'?'The stream is complete. Review your decisions.':trial?.warmup?'Remember this link while the stream fills.':practiceFocus?.focus?'Practice focus: '+familyNames[practiceFocus.focus]+'. Choose for the future, not only this pulse.':'Choose for the deadline. Your world continues at every pulse.');
  if(session?.guided)renderCoach(trial);
}
function onBoundary(){
  const record=session.lastResult;
  if(session.phase==='results')recordCompletion();
  render();
  if(record)scene.settle({before:record.before,after:record.after,afterIntervention:record.afterIntervention,transfers:record.flows});
  setText('status-message',transitionFeedback(record));
  $('status-message').dataset.outcome=record?.warmup?'warmup':record?.independent?'success':record?.assisted?'assisted':'miss';
  feedbackUntil=performance.now()+Math.min(2300,session.settings.seconds*550);
  bell(record?.warmup?null:record?.correct);
  persist();
}
function syncClock(now=performance.now()){
  const elapsed=Math.max(0,now-lastTime);lastTime=now;
  if(!session||activeDialog||session.paused||session.phase!=='running')return false;
  if(tick(session,elapsed)){onBoundary();return true;}
  return false;
}
function selectAction(action){
  if(syncClock()||activeDialog||!session||session.paused||session.phase!=='running')return;
  if(!chooseAction(session,action)){
    announce('That reservoir is empty or its clockwise neighbor is full. Choose another move or Hold.');return;
  }
  unlockSound();renderSelection();renderScene();persist();
  announce(actionLabel(action)+' selected. It happens at the next pulse.');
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
  if(!trial||trial.warmup){
    setText('forecast-note',session?.guided?'Watch one continuous stream. Suggested moves appear when scoring begins.':'The first '+(session?.settings.n||settings.n)+' trials fill the memory stream.');
    return;
  }
  for(const [offset,slot] of trial.forecast.entries()){
    if(offset===0)continue;
    const row=document.createElement('div');row.className='forecast-item';
    const hidden=slot.visibility==='remembered'&&!session.guided;
    const label=hidden?'Recall pulse '+(slot.sourceIndex+1):slot.cards.length===2?shortCard(slot.cards[0])+' or '+shortCard(slot.cards[1]):shortCard(slot.cards[0]);
    const detail=hidden?'Keep its link in memory':miniCard(slot.cards[0]);
    const modifier=slot.modifier.type==='reverse'?'Reverse':slot.modifier.type==='double'?'Double':'As shown';
    row.innerHTML='<span class="forecast-when">+'+offset+'</span><span class="forecast-description"><strong>'+esc(label)+'</strong><small>'+esc(detail)+' · '+modifier+'</small></span>';
    row.setAttribute('aria-label','In '+offset+' pulse'+(offset===1?'':'s')+': '+label+'. '+detail+'. '+modifier+'.');
    host.append(row);
  }
  setText('forecast-note',trial.forecast.length===1?'Deadline this pulse. Your move runs before the remembered flow.':trial.forecast.some(slot=>slot.cards.length>1)?'Prepare for either shown possibility. Its actual direction is announced before it acts.':'Reach the target at the deadline. Keep the balance close along the way.');
}
function renderScene(){
  const trial=currentTrial(session);
  const idle=!session||session.phase==='results';
  const reveal=!!session?.guided||!!session?.assisted;
  const relation=trial?.activeCard||(!session?{from:0,to:1,amount:1,kind:'transfer'}:null);
  scene.setWorld({
    state:session?.world||initialWorld(72819),
    relation,modifier:trial?.modifier||{type:'normal'},
    selected:session?.selected??null,goal:trial?.goal,
    goalNodes:trial?.goal?.conditions.map(condition=>condition.node)||[],
    active:!idle&&!session.paused&&!activeDialog,
    showRelation:!session||reveal,
    motion:settings.motion&&!reducedMotion,
    paused:!!session?.paused||!!activeDialog,
    progress:trial?1-session.remainingMs/(session.settings.seconds*1000):0
  });
}
function renderSelection(){
  const active=!!session&&session.phase==='running'&&!session.paused&&!activeDialog;
  for(let action=0;action<4;action++){
    const button=$('action-'+action);
    button.disabled=!active||!legalAction(session.world,action);
    button.setAttribute('aria-pressed',String(session?.selected===action));
    button.setAttribute('aria-label',actionLabel(action)+', key '+['A','F','J','L'][action]);
    button.title=actionLabel(action);
  }
  $('hold-btn').disabled=!active;
  $('hold-btn').setAttribute('aria-pressed',String(session?.selected===HOLD));
  $('primary-btn').disabled=!!activeDialog;
  setText('primary-btn',!session?'Play':session.phase==='results'?(session.guided&&returnSession?'Return':'Again'):session.paused?'Resume':'Pause');
  setText('selection-text',!session?'Choose a reservoir to send 1 unit clockwise.':session.phase==='results'?'The stream is complete. Review your decisions.':session.paused?'Your choice and remaining time are kept.':session.selected===null?'Choose one move before the pulse; Space means Hold.':'Selected: '+actionLabel(session.selected)+'. Happens at the pulse.');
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
    setText('status-message','Remember: '+describeCard(trial.newCard)+' Try a send now; the first pulse is practice.');
  }else{
    const move=trial.analysis.bestActions[0];
    setText('status-message','Try '+actionLabel(move)+'. First your move, then '+describeCard(trial.activeCard)+' '+describeModifier(trial.modifier)+'.');
  }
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
    setText('cue-title','Remember pulse '+trial.pulse);
    setText('cue-link',describeCard(trial.newCard));
    setText('cue-detail','Acts at pulse '+(trial.pulse+chosen.n));
    setText('memory-label',trial.warmup?'Warm-up '+trial.pulse+' / '+chosen.n:'Use '+chosen.n+'-back · pulse '+(trial.sourceIndex+1));
    setText('modifier-text',trial.warmup?'Build the memory stream':describeModifier(trial.modifier));
    setText('modifier-detail',trial.warmup?'You may send now. Scoring begins at pulse '+(chosen.n+1)+'.':session.guided||session.assisted?describeCard(trial.activeCard):'Your send happens first. Recall the earlier link.');
    setText('goal-text',trial.goal?describeGoal(trial.goal):'Keep this link for later.');
    setText('goal-deadline',trial.goal?'After pulse '+(trial.goalEnd+1)+' · '+trial.goalRemaining+' left':'Warm-up · not scored');
    $('goal-progress').innerHTML=trial.goal?trial.goal.conditions.map(condition=>'<span class="goal-condition"><strong>'+esc(names[condition.node])+'</strong> '+session.world[condition.node]+' / '+esc(condition.op==='min'?'≥ '+condition.value:condition.op==='max'?'≤ '+condition.value:condition.value)+'</span>').join(''):'';
    setText('world-caption','Six units · one continuous world · send clockwise');
    show('reveal-btn',!trial.warmup&&!session.assisted&&!session.guided);
    renderForecast(trial);
    renderCoach(trial);
  }else{
    show('reveal-btn',false);
    setText('cue-title','Remember now');
    setText('cue-link','One relationship enters the stream each trial.');
    setText('cue-detail','Past and present together');
    setText('memory-label','Act on the remembered relationship');
    setText('modifier-text','Send one unit. Anticipate the flow.');
    setText('modifier-detail','The next trial starts from the world you create.');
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
    $('result-details').innerHTML='<p>You practised '+session.history.length+' consecutive pulses. Each choice changed the next starting state.</p><p>The guide showed the remembered links and suggested moves. It does not affect your records or N level.</p>';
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
    const label=record.omission?'No response':record.assisted?'Assisted':record.correct?'Strong choice':'Better continuation available';
    return '<details><summary>Pulse '+record.pulse+' · '+label+'</summary><p><strong>Remembered:</strong> '+esc(describeCard(record.card))+' '+esc(describeModifier(record.modifier))+'.</p><p><strong>Target:</strong> '+esc(describeGoal(record.goal))+' after pulse '+(record.goalEnd+1)+'.</p><p><strong>Your choice:</strong> '+esc(chosen)+'. <strong>Best continuations:</strong> '+esc(alternatives)+'.</p><p>'+record.before.map((value,index)=>names[index]+' '+value).join(' · ')+'<br>'+record.after.map((value,index)=>names[index]+' '+value).join(' · ')+'</p><ul>'+record.events.map(event=>'<li>'+esc(event)+'</li>').join('')+'</ul>'+(record.reachableBefore===false?'<p>The previous choices had made this target unreachable. This pulse was graded on the best repair still possible.</p>':'')+'</details>';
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
  $('help-content').innerHTML='<p class="help-intro"><strong>One pulse is one trial.</strong> Remember the new link while choosing a move for the link from N trials ago. There is no separate study, answer, or review round.</p>'+
    '<h3>Your move, then the system’s move</h3><p>There are six units shared by four reservoirs. Tap Sun, Moon, Leaf, or Wave to send one unit clockwise: Sun to Moon, Moon to Leaf, Leaf to Wave, Wave to Sun. A source must contain a unit and the next reservoir must have room. Each holds at most four.</p>'+
    '<p>At the pulse, your selected send happens first. Then the remembered link runs, with the current change: use its direction, reverse it, or double its transfer. <strong>Hold</strong> deliberately makes no send of your own; the remembered flow still runs. An unanswered pulse counts as a missed response.</p>'+
    '<h3>Memory is part of the same trial</h3><p>At 1-back, the link you saw on pulse 1 acts during pulse 2. While responding on pulse 2, you see and remember the link for pulse 3. At 2-back, the link from pulse 1 acts on pulse 3. The first N pulses are unscored warm-up, and the rhythm never stops between them.</p>'+
    '<h3>A concrete example</h3><p>Suppose Sun has 2 and Moon has 1. The remembered link says Sun gives Moon 1, but this pulse says reverse it. Select Sun: your send changes Sun to 1 and Moon to 2; the reversed link then sends 1 back, leaving Sun at 2 and Moon at 1. Select a different reservoir and the same remembered relationship can leave a different future.</p>'+
    '<h3>Plan across pulses</h3><p>The target stays in place until its deadline. Your state carries into the next trial, including mistakes. Look ahead at which remembered links and changes will act next. When a future link has not been announced, its two possible directions are shown: prepare for either. The actual direction is announced before it acts, so you can adapt your later moves.</p>'+
    '<p>The goal is to reach the requested balance at the deadline and keep it close on the way. Final reachability takes priority. The planner accepts every equally good action; it never grades your current move using a future branch that has not been announced. If an earlier choice makes a target impossible, the best remaining repair still counts as a strong decision.</p>'+
    '<h3>More complex relationships</h3><ul><li><strong>Chains:</strong> one transfer followed by another, in the stated order.</li><li><strong>Gates:</strong> a third reservoir must have enough charge for the flow to run.</li><li><strong>Conditional reversal:</strong> a third reservoir changes the direction of another relationship.</li><li><strong>Feedback:</strong> the destination returns charge if the first transfer raises it to the stated level.</li><li><strong>Competing flows:</strong> a source supplies two destinations in order, so the first may leave less for the second.</li></ul>'+
    '<p>Amounts are limited by the source and available space. Charge is never created or discarded. Gates are checked after your move, so your intervention can open, close, or reverse the remembered relationship.</p>'+
    '<h3>Controls and timing</h3><p><strong>A, F, J, L</strong> or <strong>1–4</strong> select a reservoir. <strong>Space</strong> selects Hold. <strong>Backspace</strong> clears a choice. <strong>P</strong> pauses. You can change your choice until the pulse. Settings and help pause the clock; returning to a hidden browser tab also resumes paused.</p>'+
    '<p>Memory distance, relationship difficulty, planning horizon, and pulse speed are separate settings. A normal session has 35 consecutive trials. After a completed session, at least 75% strong independent decisions raises N; below 35% lowers it. Revealing a remembered link makes that pulse assisted.</p>'+
    '<button id="help-guide-btn" class="secondary-button" type="button">Try the guided stream</button>';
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
  if(revealMemory(session)){render();persist();announce('Remembered link revealed. This pulse is assisted.');}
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
  syncClock(now);renderTimer();scene.frame(now);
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
