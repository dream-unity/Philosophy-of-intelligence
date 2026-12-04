import { NODE_STYLES, LEVELS, HOLD, cardAt, initialWorld, sampleField, describeCard, describeModifier, describeGoal, describeForecast, describeForecastDetails, describeFieldSample, actionLabel, legalAction } from './engine.mjs?v=field4';
import { DEFAULT_SETTINGS, normalizeSettings, createSession, currentTrial, chooseAction, clearAction, revealMemory, tick, pauseSession, resumeSession, endSession, summarize, serializeSession, restoreSession } from './session.mjs?v=field4';
import { FlowScene } from './scene.mjs?v=field4';

const $ = id => document.getElementById(id);
const KEYS = { prefs:'poi.xytelligence.settings.v4', save:'poi.xytelligence.session.v4', stats:'poi.xytelligence.results.v4', theme:'poi.xytelligence.theme.v1', context:'poi.xytelligence.context.v4' };
const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const setText = (id,value) => { const element=$(id); if(element&&element.textContent!==String(value))element.textContent = value; };
const quantity = value => Number(value).toFixed(1);
const show = (id,visible) => { if($(id))$(id).hidden = !visible; };
const read = (key,fallback) => {try {const raw=localStorage.getItem(key);return raw ? JSON.parse(raw) : fallback;}catch{return fallback;}};
function save(key,value) {
  try {localStorage.setItem(key,JSON.stringify(value));}
  catch {show('storage-note',true);setText('storage-note','Play continues, but this browser could not save your progress.');}
}
function announce(message){setText('announcement',message);}
const names = NODE_STYLES.map(node=>node.name);
const familyNames = {flow:'simultaneous flows',reversal:'flow reversals',gate:'gated flows',switch:'conditional reversals',feedback:'feedback'};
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
let lastLiveHud = 0;
let guideHintTrial = -1;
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
  if(!settings.practice||settings.level<3)return {seed:baseSeed,focus:null};
  // All fields carry simultaneous flow. Practice can vary their control rules.
  const available=settings.level===3?['gate','switch']:['gate','switch','feedback'];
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
    for(let index=0;index<settings.trials-settings.n;index++)count+=cardAt(seed,index,settings.level).channels.filter(channel=>channel.kind===focus).length;
    if(count>bestCount){bestCount=count;bestSeed=seed;}
  }
  return {seed:bestSeed,focus,evidence:evidence[focus]};
}
function startSession(){
  unlockSound();
  guideHintTrial=-1;
  const choice=selectPracticeSeed(randomSeed());
  session=createSession(settings,choice.seed);
  returnSession=null;
  practiceFocus={...choice};
  save(KEYS.context,practiceFocus);
  lastTime=performance.now();resetFeedback();
  render();persist();bell();
  show('forecast-panel',false);
  $('forecast-toggle')?.setAttribute('aria-expanded','false');
  announce('Watch the connections continuously change strength and direction. Choose one move before the remembered pattern returns.');
}
function startGuide(){
  guideHintTrial=-1;
  if(session?.phase==='running'&&!session.guided){
    syncClock();pauseSession(session);persist();returnSession=session;
  }else if(!session?.guided)returnSession=null;
  session=createSession({...DEFAULT_SETTINGS,n:1,level:1,horizon:2,seconds:12,trials:8,adaptive:false,motion:settings.motion},72819,{guided:true});
  lastTime=performance.now();resetFeedback();
  unlockSound();render();bell();
  announce('Guided stream. Follow the changing flow through the whole object. Its pattern returns one trial later.');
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
  if(record)scene.settle({before:record.before,after:record.after,afterIntervention:record.afterIntervention,transfers:record.flows,channel:'echo'});
  setText('status-message',transitionFeedback(record));
  $('status-message').dataset.outcome=record?.warmup?'warmup':record?.independent?'success':record?.assisted?'assisted':'miss';
  feedbackUntil=performance.now()+1500;
  bell(record?.warmup?null:record?.correct);
  persist();
  // Preparing the next objective must never consume its observation window.
  lastTime=performance.now();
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
function fieldDetails(cards,ordered=false){
  const rows=describeForecastDetails(cards,{ordered});
  return '<details class="field-rules"><summary>All connections and rules</summary><dl>'+rows.map(row=>'<dt>'+esc(row.label.replace('Interior','Pattern'))+'</dt><dd>'+esc(row.text)+'</dd>').join('')+'</dl></details>';
}
function renderForecast(trial){
  const host=$('forecast-list');
  host.replaceChildren();
  const assisted=!!trial&&!trial.warmup&&(session.guided||session.assisted);
  show('echo-assist',assisted);
  $('echo-assist').innerHTML=assisted?'<p><strong>Remembered motion:</strong> '+esc(describeCard(trial.activeCard))+' '+esc(describeModifier(trial.modifier))+'.</p>'+fieldDetails(trial.activeCard,true):'';
  if(!trial||trial.warmup){
    setText('forecast-note','The first '+(session?.settings.n||settings.n)+' trials build the memory stream. Each evolving pattern returns N trials later.');
    return;
  }
  for(const [offset,slot] of trial.forecast.entries()){
    if(offset===0)continue;
    const row=document.createElement('div');row.className='forecast-item';
    const label='Trial '+(slot.index+1)+' · returns from trial '+(slot.sourceIndex+1);
    row.innerHTML='<span class="forecast-when">+'+offset+'</span><div class="forecast-description"><strong>'+esc(label)+'</strong><small>'+esc(describeModifier(slot.modifier))+'.</small><span class="future-order">'+esc(describeForecast(slot.liveCards))+'</span>'+fieldDetails(slot.liveCards)+'</div>';
    host.append(row);
  }
  setText('forecast-note',trial.forecast.length===1?'Target due this trial: the live flow continues, then your move and the remembered pattern act.':'Future patterns have two disclosed possible evolutions. Their actual motion becomes observable during that trial. Planning considers both possibilities.');
}
function renderScene(){
  const trial=currentTrial(session,{forecast:false});
  const idle=!session||session.phase==='results';
  const state=session?.world||initialWorld(72819);
  const field=trial?.field||sampleField(state,cardAt(72819,0,settings.level),0);
  sceneSnapshot={
    state,field,
    modifier:trial?.modifier||{type:'normal'},
    selected:session?.selected??null,goal:trial?.goal,
    goalNodes:trial?.goal?.conditions.map(condition=>condition.node)||[],
    active:!idle&&!session.paused&&!activeDialog,
    motion:settings.motion&&!reducedMotion,
    paused:!!session?.paused||!!activeDialog,
    progress:trial?.progress||0,
    trial:trial?.pulse||0
  };
  scene.setWorld(sceneSnapshot);
}
function goalConditionLabel(condition){
  if(condition.op==='band')return quantity(condition.low)+'–'+quantity(condition.high);
  return (condition.op==='min'?'≥ ':condition.op==='max'?'≤ ':'')+quantity(condition.value);
}
function renderGoalProgress(){
  const conditions=session?.goal?.conditions||[];
  const host=$('goal-progress');
  if(!conditions.length){if(host.childElementCount)host.replaceChildren();return;}
  if(host.children.length!==conditions.length){
    host.innerHTML=conditions.map(condition=>'<span class="goal-condition"><strong>'+esc(names[condition.node])+'</strong> <span class="goal-current"></span><small> / '+esc(goalConditionLabel(condition))+'</small></span>').join('');
  }
  conditions.forEach((condition,index)=>{
    const value=quantity(session.world[condition.node]);
    const target=host.children[index].querySelector('.goal-current');
    if(target.textContent!==value)target.textContent=value;
  });
}
function updateLiveView(now){
  if(!session||session.phase!=='running'||session.paused||activeDialog)return;
  const progress=1-session.remainingMs/(session.settings.seconds*1000);
  const field=sampleField(session.world,session.liveProgramme,progress);
  scene.updateFrame({state:session.world,field,progress});
  if(now-lastLiveHud>160){
    lastLiveHud=now;
    renderGoalProgress();renderSelection();
    setText('cue-link',describeFieldSample(field));
    if(session.guided&&!feedbackUntil){
      const trial=currentTrial(session,{forecast:false,analysis:progress>=.9});
      renderCoach(trial);
    }
  }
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
    setText('status-message',trial.progress<.45?'Follow several flows at once. Wider ribbons have more influence.':'Notice which routes strengthen, weaken, and reverse. Remember how the whole pattern changes.');
  }else if(trial.liveObservationComplete&&trial.analysis){
    const move=trial.analysis.bestActions[0];
    setText('status-message','Try '+actionLabel(move)+'. The changing pattern from trial '+(trial.sourceIndex+1)+' returns after your move.');
    guideHintTrial=trial.index;
  }else if(guideHintTrial!==trial.index){
    setText('status-message','Watch the changing balance. Your move happens at the bell, just before the remembered pattern returns.');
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
  setText('header-level',(session?.guided?'Guided · ':'')+(LEVELS.find(level=>level.id===chosen.level)?.name||'Flow')+' · plan '+chosen.horizon+' ahead');
  setText('trial-count',(!session?0:session.phase==='results'?session.history.length:session.index+1)+' / '+chosen.trials);
  const summary=session?summarize(session):null;
  setText('score-text',summary?.total?(session.guided?summary.correct+' / '+summary.total+' guided choices':summary.accuracy+'% strong choices'):'—');
  const trial=currentTrial(session);
  if(trial){
    setText('cue-title','Trial '+trial.pulse+' · continuous flow');
    setText('cue-link',describeFieldSample(trial.field));
    setText('cue-detail','Returns at trial '+(trial.pulse+chosen.n));
    setText('memory-label',trial.warmup?'Warm-up '+trial.pulse+' / '+chosen.n:'Echo '+chosen.n+'-back · trial '+(trial.sourceIndex+1));
    setText('modifier-text',trial.warmup?'Remember the motion':trial.modifier.type==='reverse'?'Reverse time & direction':trial.modifier.type==='double'?'Stronger echo':'Original motion');
    setText('modifier-detail',trial.warmup?'Your move follows the live sequence. Scoring starts at trial '+(chosen.n+1)+'.':'Your move follows the live sequence, then the remembered sequence returns.');
    setText('goal-text',trial.goal?describeGoal(trial.goal):'Remember how it changes.');
    setText('goal-deadline',trial.goal?'After trial '+(trial.goalEnd+1)+' · '+trial.goalRemaining+' left':'Warm-up · not scored');
    $('goal-progress').replaceChildren();renderGoalProgress();
    setText('world-caption','Connections act while you watch');
    show('reveal-btn',!trial.warmup&&!session.assisted&&!session.guided);
    renderForecast(trial);
    renderCoach(trial);
  }else{
    show('reveal-btn',false);
    setText('cue-title','Observe a living network');
    setText('cue-link','Watch the relationships continuously strengthen, weaken, and reverse. Remember their evolving pattern.');
    setText('cue-detail','The whole sequence returns N trials later');
    setText('memory-label','Past · present · future');
    setText('modifier-text','One move before the echo');
    setText('modifier-detail','The world changes within each trial and continues into the next.');
    setText('goal-text','Shape what happens next.');
    setText('goal-deadline','Plan '+chosen.horizon+' trials ahead');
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
    $('result-details').innerHTML='<p>You watched '+session.history.length+' live sequences. Their connections changed within every response window.</p><p>The guide suggested a move near the end of each observation window. It does not affect your records or N level.</p>';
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
    const worldLine=world=>world.map((value,index)=>names[index]+' '+quantity(value)).join(' · ');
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
    <p class="help-intro"><strong>Study the moving relationships. Remember their pattern. Choose how to change what comes next.</strong> Every trial is one continuous response window.</p>
    <h3>A system that keeps changing</h3>
    <p>The four reservoirs share six units of charge. Six connections form one living network. Several carry charge at the same time. Their influence gradually increases, decreases, or crosses through zero and reverses. The amounts in the reservoirs change as these flows act. A nearly empty source supplies less; a nearly full destination accepts less. Outgoing routes compete for the same available charge.</p>
    <p><strong>Follow the whole movement.</strong> A route that strengthens early can fill a reservoir before another route opens. The same routes strengthening in a different order can leave a different balance. The opening and closing appearance alone do not identify a pattern.</p>
    <h3>Read the moving object</h3>
    <ul><li><strong>Ribbon width:</strong> the current strength of a relationship. A broad route has more influence than a narrow one.</li><li><strong>Moving arrows:</strong> the direction of actual flow. They slow when little charge can pass. A narrowing route can stop and reverse.</li><li><strong>Reservoir fill:</strong> the current amount, from zero to four. The label shows one decimal place.</li><li><strong>A tether to a control point:</strong> another reservoir changes this relationship. At higher levels it can gradually open a gate or reverse a flow.</li><li><strong>The highlighted band on a reservoir:</strong> the balance you are trying to reach at the deadline.</li><li><strong>A gold selected path:</strong> your planned intervention. It has not happened yet.</li></ul>
    <h3>Your intervention</h3>
    <p>Tap a reservoir or its matching control to select a send of up to one unit clockwise: <strong>Sun to Moon, Moon to Leaf, Leaf to Wave, Wave to Sun.</strong> At the bell, that send happens once. Then the changing pattern from N trials ago acts again as an <strong>echo</strong>. The resulting world continues into the next trial.</p>
    <p>You may change your selection until the bell. A reservoir can fill while you watch, so a currently blocked send can become possible. <strong>Hold</strong> deliberately makes no send. An unanswered trial does not count as a correct Hold.</p>
    <h3>Use the past to plan</h3>
    <p>At 1-back, trial 1's whole pattern returns at the end of trial 2. At 2-back, it returns at the end of trial 3. You observe a new pattern while preparing for the earlier one. The first N trials fill that memory stream and are unscored.</p>
    <p><strong>Original motion</strong> replays the remembered evolution. <strong>Reverse time &amp; direction</strong> runs the remembered motion backwards and reverses its flow directions. <strong>Stronger echo</strong> increases its influence. The modifier applies to the returning pattern; the current object always shows its own live behaviour.</p>
    <div class="worked-plan"><p><strong>Example:</strong> you saw Sun feeding Moon strongly early in a trial, followed by Moon feeding Leaf more strongly later. When that pattern returns, sending charge into Moon before its later outgoing flow can help fill Leaf. If Moon's outgoing flow happened early instead, the same intervention can have a different effect. Gates and competing routes can change that conclusion again.</p></div>
    <h3>Targets that allow planning</h3>
    <p>Reach the displayed band at its deadline, usually two to four trials ahead. The target persists while you make one decision on each ordinary trial. Keep track of how today's move changes the options you will have next. Mistakes remain part of the world.</p>
    <p><strong>Look ahead</strong> shows the disclosed possibilities for future patterns without stopping the clock. Their exact temporal evolution becomes known by observing that future trial. Your choice is graded against those public possibilities, using the same dynamics as the visible object.</p>
    <p>A strong choice preserves the best attainable final balance, then favours staying closer to the target along the way. Equivalent choices count. Targets include a small numerical tolerance. If an earlier mistake has made a target unreachable, the best remaining repair still counts.</p>
    <h3>Learn at your own pace</h3>
    <p>Use <strong>Try a guided stream</strong> for simple continuous flows and late-trial suggestions. <strong>Memory help</strong> reveals the returning pattern and marks that trial assisted. Guided and assisted decisions do not raise your independent score.</p>
    <p>The normal starting level includes conditional relationships. Flow uses simple simultaneous routes; Chains adds stronger competition and circulation; Conditions lets one reservoir control another connection; Feedback combines several interacting controls. Memory distance, reasoning level, planning horizon, and trial duration can be adjusted separately.</p>
    <h3>Controls</h3>
    <p><strong>A, F, J, L</strong> or <strong>1–4</strong>: select Sun, Moon, Leaf, or Wave. <strong>Space</strong>: Hold. <strong>Backspace</strong>: clear a choice. <strong>P</strong>: pause. Help and settings pause the stream. Returning after switching tabs restores it paused.</p>
    <p>Motion settings reduce optional movement while retaining the changing relationships and their real effects. After a completed session, at least 75% strong independent choices raises N by one; below 35% lowers it. Practice focus can favour relationship families that were harder in your recent sessions.</p>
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
  updateLiveView(now);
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
