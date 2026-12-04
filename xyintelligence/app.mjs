import { NODE_STYLES, LEVELS, tutorialMission, describeRule, simulatePlan } from './engine.mjs';
import {
  DEFAULT_SETTINGS, normalizeSettings, createSession, currentBriefing, currentMission,
  missionAt, advance, tick, queueAction, undo, clearPlan, submitPlan, pauseSession,
  resumeSession, endSession, summarize, serializeSession, restoreSession,
} from './session.mjs';

const $ = id => document.getElementById(id);
const PREFS = 'poi.xytelligence.settings.v1';
const SAVE = 'poi.xytelligence.session.v1';
const STATS = 'poi.xytelligence.results.v1';
const THEME = 'poi.xytelligence.theme.v1';
const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
const read = (key, fallback) => { try { const value = localStorage.getItem(key); return value ? JSON.parse(value) : fallback; } catch { return fallback; } };
let storageWarning = false;
function write(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); }
  catch { storageWarning = true; if ($('storage-note')) { $('storage-note').hidden=false; $('storage-note').textContent = 'Play continues. This browser could not save your progress.'; } }
}
let settings = normalizeSettings(read(PREFS, DEFAULT_SETTINGS));
let saved = null;
try { saved = restoreSession(localStorage.getItem(SAVE)); } catch { /* A blocked store never blocks play. */ }
let session = saved;
let lesson = null;
let results = read(STATS, []);
if (!Array.isArray(results)) results = [];
results = results.filter(x => x && typeof x.seed === 'number' && Number.isFinite(x.accuracy)).slice(-50);
let lastFrame = performance.now();
let lastSaved = lastFrame;
let soundContext = null;
let playback = null;
let activeDialog = null;
let lastFocus = null;
let revealed = false;
let renderedView = '';
const demo = tutorialMission();

const name = id => NODE_STYLES.find(n => n.id === id)?.name || `Node ${id + 1}`;
const nodeStyle = id => NODE_STYLES.find(n => n.id === id) || { color:'#887447', name:name(id), symbol:'◇' };
const levelName = value => LEVELS.find(l => l.id === value)?.name || `Level ${value}`;
const activeSettings = () => session?.settings || settings;
const phase = () => lesson?.phase || session?.phase || 'idle';
const isPaused = () => !!session?.paused && !lesson;
const activeMission = () => lesson ? demo : phase() === 'study' ? currentBriefing(session) : currentMission(session);
const feedbackRecord = () => lesson?.lastResult || session?.lastResult;
const selectedPlan = () => lesson?.plan || session?.plan || [];
const text = (id, value) => { const el = $(id); if (el) el.textContent = value; };
const show = (id, visible) => { const el = $(id); if (el) el.hidden = !visible; };

function persist() {
  if (session) {
    try { localStorage.setItem(SAVE, serializeSession(session)); }
    catch { storageWarning = true; show('storage-note',true); text('storage-note', 'Play continues. This browser could not save your progress.'); }
  }
  write(PREFS, settings);
  lastSaved = performance.now();
}

function announce(message) { text('announcement', message); }

function unlockSound() {
  if (!settings.sound) return;
  try {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return;
    soundContext ||= new Audio();
    if (soundContext.state === 'suspended') soundContext.resume().catch(() => {});
  } catch { /* Sound is optional. */ }
}

function bell(kind = 'next') {
  if (!settings.sound || !soundContext || soundContext.state !== 'running') return;
  const now = soundContext.currentTime;
  const frequency = kind === 'success' ? 660 : kind === 'miss' ? 330 : 523.25;
  try {
    [1, 2.01, 3.98].forEach((partial, i) => {
      const oscillator = soundContext.createOscillator();
      const gain = soundContext.createGain();
      oscillator.type = 'sine';
      oscillator.frequency.value = frequency * partial;
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime((settings.volume / 100) * 0.12 / (i + 1) ** 2, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.72 + i * 0.1);
      oscillator.connect(gain);
      gain.connect(soundContext.destination);
      oscillator.start(now);
      oscillator.stop(now + 1.1);
    });
  } catch { /* A suspended audio device does not stop the session. */ }
}

function recordCompletion() {
  if (!session || session.phase !== 'results') return;
  const summary = summarize(session);
  if (!results.some(r => r.seed === session.seed)) {
    results.push({ seed:session.seed, at:new Date().toISOString(), n:session.settings.n,
      level:session.settings.level, ...summary });
    results = results.slice(-50);
    write(STATS, results);
    if (summary.completed && session.settings.adaptive) {
      settings = normalizeSettings({ ...settings, n:summary.nextN });
      write(PREFS, settings);
    }
  }
}

function afterTransition(oldPhase, oldIndex) {
  if (!session) return;
  if (session.phase !== oldPhase || session.index !== oldIndex) {
    revealed = false;
    playback = null;
    if (session.phase === 'feedback') {
      startPlayback();
      bell(session.lastResult?.success ? 'success' : 'miss');
    } else if (session.phase === 'results') {
      recordCompletion();
      bell('success');
    } else bell('next');
    render();
    persist();
    announce($('phase-description')?.textContent || '');
  }
}

function syncClock(now = performance.now()) {
  const delta = Math.max(0, now - lastFrame);
  lastFrame = now;
  if (!session || lesson || session.paused || session.phase === 'results') return false;
  const oldPhase = session.phase;
  const oldIndex = session.index;
  const changed = tick(session, delta);
  if (changed) afterTransition(oldPhase, oldIndex);
  return changed;
}

function startSession() {
  unlockSound();
  lesson = null;
  playback = null;
  revealed = false;
  const seedBuffer = new Uint32Array(1);
  if (globalThis.crypto?.getRandomValues) crypto.getRandomValues(seedBuffer);
  else seedBuffer[0] = Date.now() ^ Math.floor(Math.random() * 0xffffffff);
  session = createSession(settings, seedBuffer[0]);
  lastFrame = performance.now();
  render();
  persist();
  bell();
  announce('Session started. Study these relationships.');
}

function startLesson() {
  if (session && session.phase !== 'results') pauseSession(session);
  lesson = { phase:'study', plan:[], lastResult:null, returnToSession:!!session&&session.phase!=='results' };
  playback = null;
  revealed = false;
  unlockSound();
  render();
  announce('Guided example. Read the four rules, then continue.');
}

function leaveLesson(startAfter = false) {
  const returnToSession=lesson?.returnToSession;
  lesson=null;playback=null;revealed=false;
  if(startAfter&&!returnToSession){startSession();return;}
  render();persist();
}

function runPrimary() {
  if (activeDialog) return;
  if (syncClock()) return;
  unlockSound();
  if (lesson) {
    if (lesson.phase === 'study') { lesson.phase = 'plan'; lesson.plan = []; }
    else if (lesson.phase === 'plan') {
      if (!lesson.plan.length) { announce('Choose your first action by selecting a node.'); return; }
      const result = simulatePlan(demo, lesson.plan);
      lesson.lastResult = { plan:[...lesson.plan], result, success:result.success, optimal:result.optimal, assisted:true };
      lesson.phase = 'feedback';
      startPlayback();
      bell(result.success ? 'success' : 'miss');
    } else if (lesson.lastResult?.success) { leaveLesson(true); return; }
    else { lesson.phase = 'plan'; lesson.plan = []; playback = null; }
    render();
    return;
  }
  if (!session || session.phase === 'results') { startSession(); return; }
  if (session.paused) { resumeSession(session); lastFrame = performance.now(); render(); persist(); return; }
  const previous = session.phase;
  const index = session.index;
  if (session.phase === 'plan') {
    if (!session.plan.length) { announce('Choose your first action by selecting a node.'); return; }
    submitPlan(session);
  } else advance(session);
  afterTransition(previous, index);
}

function selectNode(id) {
  if (syncClock() || activeDialog || isPaused() || phase() !== 'plan') return;
  const mission = activeMission();
  if (!mission?.nodes.includes(id)) return;
  if (lesson) {
    if (lesson.plan.length >= demo.budget) { announce('Your plan is full. Undo an action to revise it.'); return; }
    lesson.plan.push(id);
  } else if (!queueAction(session, id)) { announce('Your plan is full. Undo an action to revise it.'); return; }
  renderBoard();
  renderPlan();
  updatePrimary();
  persist();
  announce(`${name(id)} added as action ${selectedPlan().length}.`);
}

function undoAction() {
  if (syncClock() || activeDialog || isPaused() || phase() !== 'plan') return;
  if (lesson) lesson.plan.pop(); else undo(session);
  renderBoard(); renderPlan(); updatePrimary(); persist();
}

function clearActions() {
  if (syncClock() || activeDialog || isPaused() || phase() !== 'plan') return;
  if (lesson) lesson.plan = []; else clearPlan(session);
  renderBoard(); renderPlan(); updatePrimary(); persist();
}

function togglePause() {
  if (lesson || !session || session.phase === 'results' || activeDialog) return;
  syncClock();
  if (session.paused) resumeSession(session); else pauseSession(session);
  lastFrame = performance.now();
  render(); persist();
}

function positions(mission) {
  const layouts = {
    4:[[190,120],[570,120],[190,355],[570,355]],
    5:[[380,75],[650,215],[550,405],[210,405],[110,215]],
    6:[[220,80],[540,80],[650,245],[540,405],[220,405],[110,245]],
    7:[[380,65],[625,130],[680,310],[505,415],[255,415],[80,310],[135,130]],
  };
  const list = layouts[mission.nodes.length] || layouts[4];
  return new Map(mission.nodes.map((id, i) => [id, list[i]]));
}

function ruleLines(rules, points, changed = false) {
  const edges = [];
  for (const rule of rules) {
    for (const source of rule.requires || []) edges.push({source,target:rule.node,type:'requires'});
    for (const source of rule.any || []) edges.push({source,target:rule.node,type:'any'});
    for (const source of rule.blockedBy || []) edges.push({source,target:rule.node,type:'block'});
    for (const target of rule.switchesOff || []) edges.push({source:rule.node,target,type:'consumes'});
  }
  return edges.map((edge, i) => {
    const a = points.get(edge.source), b = points.get(edge.target);
    if (!a || !b) return '';
    const dx=b[0]-a[0], dy=b[1]-a[1], distance=Math.hypot(dx,dy)||1;
    const sx=a[0]+dx/distance*54, sy=a[1]+dy/distance*54;
    const ex=b[0]-dx/distance*60, ey=b[1]-dy/distance*60;
    const curve = edge.type === 'consumes' ? 32 : edge.type === 'block' ? -28 : (i%2 ? 5 : -5);
    const cx=(sx+ex)/2-dy/distance*curve, cy=(sy+ey)/2+dx/distance*curve;
    const marker = edge.type === 'block' ? 'xy-block' : edge.type === 'consumes' ? 'xy-off' : changed ? 'xy-change' : 'xy-arrow';
    return `<path class="edge edge-${edge.type}${changed?' edge-change':''}" d="M ${sx} ${sy} Q ${cx} ${cy} ${ex} ${ey}" marker-end="url(#${marker})"><title>${escape(name(edge.source))} ${edge.type==='block'?'must be off for':edge.type==='consumes'?'switches off':edge.type==='any'?'is one alternative for':'is needed by'} ${escape(name(edge.target))}</title></path>`;
  }).join('');
}

function renderBoard() {
  const p = phase();
  const mission = p === 'idle' || p === 'results' ? demo : activeMission();
  if (!mission) return;
  const points = positions(mission);
  const revealAll = p === 'idle' || p === 'study' || p === 'feedback' || revealed || (lesson && p === 'plan');
  const rules = p === 'study' || p === 'idle' ? mission.rules : mission.changedRules;
  const displayedRules = revealAll ? rules : [mission.change.after];
  let lit = mission.initial;
  if (p === 'feedback') lit = playback?.mask ?? feedbackRecord()?.result?.final ?? mission.initial;
  const plan = p === 'feedback' ? feedbackRecord()?.plan || [] : selectedPlan();
  $('board-svg').innerHTML = `<title>Relational system</title><desc>${revealAll?'Relationships are shown on the board and explained in the rules panel.':'Only the changed relationship is shown. Remember the other rules from the earlier briefing.'}</desc>
    <defs>
      <marker id="xy-arrow" viewBox="0 0 12 12" refX="10" refY="6" markerWidth="7" markerHeight="7" orient="auto"><path d="M 2 2 L 10 6 L 2 10" fill="none" stroke="#668474" stroke-width="1.5"/></marker>
      <marker id="xy-change" viewBox="0 0 12 12" refX="10" refY="6" markerWidth="7" markerHeight="7" orient="auto"><path d="M 2 2 L 10 6 L 2 10" fill="none" stroke="#9b753e" stroke-width="1.8"/></marker>
      <marker id="xy-off" viewBox="0 0 12 12" refX="8" refY="6" markerWidth="7" markerHeight="7" orient="auto"><path d="M 3 2 L 9 10 M 9 2 L 3 10" stroke="#b48558" stroke-width="1.5"/></marker>
      <marker id="xy-block" viewBox="0 0 12 12" refX="8" refY="6" markerWidth="7" markerHeight="7" orient="auto"><path d="M 7 1 L 7 11" stroke="#a86b70" stroke-width="2"/></marker>
      <radialGradient id="xy-glow"><stop stop-color="#c9b98d" stop-opacity=".11"/><stop offset="1" stop-color="#c9b98d" stop-opacity="0"/></radialGradient>
    </defs>
    <ellipse class="board-aura" cx="380" cy="240" rx="315" ry="210" fill="url(#xy-glow)"/>
    <ellipse class="orbit orbit-outer" cx="380" cy="240" rx="329" ry="214" fill="none"/>
    <ellipse class="orbit orbit-inner" cx="380" cy="240" rx="242" ry="157" fill="none"/>
    <path class="orbit orbit-axis" d="M 380 8 V 35 M 380 445 V 472 M 28 240 H 57 M 703 240 H 732"/>
    ${ruleLines(displayedRules, points, !revealAll)}
    <g class="board-center-mark" transform="translate(380,240)" aria-hidden="true"><path d="M -15 -15 L 15 15 M 15 -15 L -15 15"/><circle r="25"/></g>`;
  $('board-nodes').replaceChildren(...mission.nodes.map((id, index) => {
    const style = nodeStyle(id), xy = points.get(id);
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'node-button';
    button.dataset.node = String(id);
    button.style.left = `${xy[0]/760*100}%`;
    button.style.top = `${xy[1]/480*100}%`;
    button.style.setProperty('--node-color', style.color);
    const orders = plan.flatMap((n,i) => n===id ? [i+1] : []);
    button.classList.toggle('is-lit', !!(lit & (1 << id)));
    button.classList.toggle('is-target', mission.goal.on.includes(id));
    button.classList.toggle('is-queued', p==='plan' && orders.length>0);
    button.classList.toggle('is-changed', p!=='study' && p!=='idle' && mission.change.node===id);
    button.classList.toggle('is-current', p==='feedback' && playback?.node===id);
    const labels = [style.name, mission.goal.on.includes(id)?'goal':'', lit & (1<<id)?'lit':'unlit'];
    if (p === 'plan') labels.push(`add to plan, keyboard ${index+1}`);
    button.setAttribute('aria-label', labels.filter(Boolean).join(', '));
    button.disabled = p !== 'plan' || isPaused() || !!activeDialog;
    button.innerHTML = `<span class="node-icon" aria-hidden="true">${escape(style.symbol || '◇')}</span><span class="node-name">${escape(style.name)}</span><span class="node-key" aria-hidden="true">${index+1}</span>${orders.length?`<span class="node-order" aria-hidden="true">${orders.join(' · ')}</span>`:''}`;
    return button;
  }));
  $('board-area').dataset.count = String(mission.nodes.length);
  $('board-area').dataset.revealed = String(revealAll);
}

function goalDescription(mission) {
  const light = mission.goal.on.map(name).join(' and ');
  const off = mission.goal.off?.length ? ` Keep ${mission.goal.off.map(name).join(' and ')} off at the end.` : '';
  return `Light ${light}.${off}${phase()==='plan'||phase()==='feedback'?` Use at most ${mission.budget} actions.`:''}`;
}

function renderRules() {
  const p=phase(), mission=p==='idle'||p==='results'?demo:activeMission();
  if (!mission) return;
  const all=p==='study'||p==='idle'||p==='feedback'||revealed||!!lesson;
  const rules = p==='study'||p==='idle'?mission.rules:mission.changedRules;
  text('rules-title', p==='study'?'Remember how these connect':p==='feedback'?'The full system, revealed':all?'Rules for this system':'Retrieve the earlier rules');
  $('rules-list').replaceChildren();
  if (all) {
    for (const rule of rules) {
      const li=document.createElement('li');
      li.className='rule-item';
      li.classList.toggle('rule-changed', p!=='study' && p!=='idle' && rule.node===mission.change.node);
      li.textContent=describeRule(rule);
      $('rules-list').append(li);
    }
  } else {
    const li=document.createElement('li');
    li.className='memory-reminder';
    li.textContent=`Use the relationships from ${session.settings.n} ${session.settings.n===1?'briefing':'briefings'} ago. Only the rule above has changed. All nodes start off unless shown lit.`;
    $('rules-list').append(li);
  }
  show('reveal-btn', p==='plan'&&!all&&!lesson);
  text('reveal-btn','Show earlier rules · assisted');
  text('goal-text', goalDescription(mission));
  show('change-card', ['plan','feedback'].includes(p));
  text('change-text', mission.change.text);
  if ($('change-card')) $('change-card').dataset.assisted=String(revealed);
}

function renderPlan() {
  const p=phase();
  const mission=p==='idle'||p==='results'?demo:activeMission();
  const plan=p==='feedback'?feedbackRecord()?.plan||[]:selectedPlan();
  $('plan-list').replaceChildren();
  if (!plan.length) {
    const li=document.createElement('li');
    li.className='empty-plan';
    li.textContent=p==='study'?'First remember the relationships.':p==='idle'?'Your next move begins with a better plan.':'Tap the nodes in the order you want to activate them.';
    $('plan-list').append(li);
  } else plan.forEach((id,index) => {
    const li=document.createElement('li');
    li.className='plan-step';
    const step=p==='feedback'?feedbackRecord()?.result?.steps?.[index]:null;
    if (step) li.dataset.outcome=step.ok?'ok':'error';
    li.innerHTML=`<span class="step-number">${index+1}</span><span>${escape(name(id))}</span>`;
    $('plan-list').append(li);
  });
  text('plan-budget', p==='study'?'Remember the whole system':mission?`${plan.length} / ${mission.budget} actions`:'');
  text('plan-hint', p==='plan'?'Plan all your actions, then run them. Order matters; there is no preview before you commit.':p==='feedback'?'Each action is checked in order. An unlit requirement or an unwanted side effect can break a plan.':p==='study'?'A node can turn on only when its requirements are already met. Effects happen immediately.':'Remember. Reconstruct. Plan.');
  $('undo-btn').disabled=p!=='plan'||isPaused()||!plan.length;
  $('clear-btn').disabled=p!=='plan'||isPaused()||!plan.length;
}

function startPlayback() {
  const record=feedbackRecord();
  const mission=activeMission();
  if (!record||!mission) return;
  playback={started:performance.now(),step:-1,mask:mission.initial,node:null,steps:record.result?.steps||[]};
}

function renderFeedback() {
  const visible=phase()==='feedback';
  show('feedback-panel',visible);
  if (!visible) return;
  const record=feedbackRecord(), mission=activeMission();
  if (!record||!mission) return;
  const success=record.result?.success;
  text('feedback-title',success?(record.assisted&&!lesson?'Solved with a reminder':record.optimal?'A precise plan.':'Mission accomplished.'):'Revise the plan.');
  if ($('feedback-panel')) $('feedback-panel').dataset.outcome=success?'success':'miss';
  const error=record.result?.error;
  text('feedback-text',lesson&&success?'Wave switches Leaf off. Lighting Wave before Leaf keeps both ready for Star.':success?`Your plan reached the goal in ${record.plan.length} actions. ${record.assisted&&!lesson?'This assisted trial is recorded separately from independent successes.':'The changed relationship is accounted for.'}`:error||'The target was not lit at the end of your plan.');
  $('feedback-steps').replaceChildren(...(record.result?.steps||[]).map((step,i)=>{
    const li=document.createElement('li');
    li.className='feedback-step';
    li.dataset.outcome=step.ok?'ok':'error';
    li.textContent=`${i+1}. ${name(step.node)} — ${step.message || (step.ok?'activated':'could not activate')}`;
    return li;
  }));
  if (!success || !record.optimal) {
    const li=document.createElement('li');
    li.className='solution-step';
    li.textContent=`One shortest plan: ${mission.solution.map(name).join(' → ')}.`;
    $('feedback-steps').append(li);
  }
}

function renderMemory() {
  const box=$('memory-strip');
  box.replaceChildren();
  if (lesson) { box.textContent='GUIDED EXAMPLE · NO TIMER · NO SCORE'; return; }
  if (!session) { box.textContent=`${settings.n}-BACK MEMORY · CHANGING RELATIONSHIPS`; return; }
  const p=phase();
  const label=document.createElement('span');
  label.className='memory-caption';
  label.textContent=p==='study'?`Remember briefing ${session.index+1}`:`Recall briefing ${session.index-session.settings.n+1}`;
  box.append(label);
  for(let offset=session.settings.n;offset>=0;offset--){
    const index=session.index-offset;
    if(index<0)continue;
    const marker=document.createElement('span');
    marker.className='memory-dot';
    marker.classList.toggle('is-memory-target',offset===session.settings.n&&session.index>=session.settings.n);
    marker.classList.toggle('is-current',offset===0);
    marker.textContent=String(index+1);
    marker.title=offset===0?'Current briefing':`${offset} briefings ago`;
    box.append(marker);
  }
}

function updatePrimary() {
  const p=phase();
  let label='Play';
  if(lesson) label=p==='study'?'Continue':p==='plan'?'Run plan':lesson.lastResult?.success?(lesson.returnToSession?'Return to session':'Start session'):'Try again';
  else if(isPaused()) label='Resume';
  else if(p==='study') label=session.index<session.settings.n?'Remembered':'Ready to plan';
  else if(p==='plan') label='Run plan';
  else if(p==='feedback') label=session.history.length>=session.settings.trials?'See results':'Next briefing';
  else if(p==='results')label='Play again';
  text('primary-btn',label);
  $('primary-btn').disabled=!!activeDialog || p==='plan'&&!selectedPlan().length&&!isPaused();
  const pauseWord=$('pause-btn').querySelector('span');
  if(pauseWord)pauseWord.textContent=isPaused()?'Resume':'Pause';
  $('pause-btn').disabled=!session||session.phase==='results'||!!lesson;
  $('sound-btn').setAttribute('aria-pressed',String(settings.sound));
  $('sound-btn').setAttribute('aria-label',settings.sound?'Mute transition bells':'Enable transition bells');
  $('sound-btn').classList.toggle('is-muted',!settings.sound);
  const soundWord=$('sound-btn').querySelector('span');
  if(soundWord)soundWord.textContent=settings.sound?'Sound on':'Sound off';
}

function renderTimer() {
  const p=phase();
  let seconds=0,duration=1;
  if(session&&!lesson){
    seconds=Math.max(0,session.remainingMs||0)/1000;
    duration=p==='study'?session.settings.studySeconds:p==='plan'?session.settings.planSeconds:6;
  }
  const timed=!!session&&!lesson&&session.settings.autoAdvance&&duration>0&&!['idle','results'].includes(p);
  text('timer-text',isPaused()?'Paused':timed?`${Math.ceil(seconds)}s`:p==='idle'?'Your pace':p==='results'?'Complete':'No timer');
  const progress=$('timer-progress');
  if(progress){
    if(progress.tagName==='PROGRESS'){progress.max=1;progress.value=timed?Math.max(0,Math.min(1,seconds/duration)):1;}
    else progress.style.setProperty('--progress',timed?Math.max(0,Math.min(1,seconds/duration)):1);
  }
}

function render() {
  const p=phase();
  document.body.dataset.phase=isPaused()?'paused':p;
  document.body.classList.toggle('is-lesson',!!lesson);
  document.body.classList.toggle('review-paused',isPaused()&&p==='feedback');
  if(playback){
    if(isPaused()||activeDialog){playback.frozenAt??=performance.now();}
    else if(playback.frozenAt!==undefined){playback.started+=performance.now()-playback.frozenAt;delete playback.frozenAt;}
  }
  show('welcome-overlay',p==='idle');
  show('pause-overlay',isPaused()&&p!=='results');
  show('result-overlay',p==='results');
  show('exit-example-btn',!!lesson);
  show('storage-note',storageWarning);
  const current=activeSettings();
  text('header-n',`N = ${current.n}`);
  text('header-level',`Level ${current.level} · ${levelName(current.level)}`);
  const titles={idle:['A NEW KIND OF N-BACK','Xytelligence','Remember a system. Adapt its relationships. Plan what happens next.'],
    study:['REMEMBER',lesson?'Learn these four rules':session?.index<current.n?'Build your memory':'Study the next system',lesson?'Nothing has run yet. Notice that Wave switches Leaf off.':`These rules will be needed ${current.n} ${current.n===1?'trial':'trials'} later. Remember the dependencies and side effects.`],
    plan:['REPLAN',lesson?'One relationship has changed':'Reconstruct. Then act.',lesson?'Star now needs both Leaf and Wave. Which order keeps both lit?':`Use the rules from exactly ${current.n} ${current.n===1?'briefing':'briefings'} ago, with the change shown below.`],
    feedback:['REVIEW','See what your plan did','Follow the consequences. The original hidden rules are now revealed.'],
    results:['SESSION COMPLETE','A clearer view of your thinking','Review the plans and the relationships that made the difference.']};
  const copy=titles[p]||titles.idle;
  text('phase-label',copy[0]);text('phase-title',copy[1]);text('phase-description',copy[2]);
  const total=session?session.settings.trials:settings.trials;
  const count=session?.history.length||0;
  text('trial-count',`${count} / ${total}`);
  text('score-text',count?`${summarize(session).accuracy}%`:'—');
  text('dock-hint',lesson?'Guided example · take your time':isPaused()?'Your place and remaining time are saved.':p==='study'?(session.index<current.n?`Warm-up ${session.index+1} of ${current.n} · nothing to answer yet`:'Learn these new rules before returning to the earlier system.'):p==='plan'?'Choose nodes with a tap or keys 1–7. Enter runs your plan.':p==='feedback'?'Read the outcome, then continue. Pause keeps your place.':'Memory, planning & relational reasoning');
  if(p==='idle'){
    $('quick-n').value=String(settings.n);$('quick-level').value=String(settings.level);$('quick-trials').value=String(settings.trials);
  }
  renderBoard();renderRules();renderPlan();renderFeedback();renderMemory();renderTimer();updatePrimary();
  if(p==='results')renderResults();
  const viewKey = lesson ? `example:${p}` : `${session?.seed ?? 'idle'}:${session?.index ?? 0}:${p}`;
  if (viewKey !== renderedView) {
    document.querySelector('.workspace').scrollTop = 0;
    $('mission-panel').scrollTop = 0;
    renderedView = viewKey;
  }
  if(storageWarning)text('storage-note','Play continues. This browser could not save your progress.');
}

function reviewMarkup(record, mission, index) {
  const result=record.result || simulatePlan(mission,record.plan);
  const plan=record.plan?.map(name).join(' → ')||'No actions';
  return `<details class="review-trial"><summary>Trial ${index+1} · ${result.success?(record.assisted?'Assisted':'Solved'):'Revise'}</summary><p><strong>Change:</strong> ${escape(mission.change.text)}</p><p><strong>Your plan:</strong> ${escape(plan)}</p>${result.error?`<p class="review-error">${escape(result.error)}</p>`:''}<p><strong>One shortest plan:</strong> ${escape(mission.solution.map(name).join(' → '))}</p><ul>${mission.changedRules.map(rule=>`<li>${escape(describeRule(rule))}</li>`).join('')}</ul></details>`;
}

function renderResults() {
  if(!session)return;
  const summary=summarize(session);
  text('result-score',`${summary.accuracy}%`);
  const adjustment=summary.completed&&session.settings.adaptive?(summary.nextN>session.settings.n?`Next session: ${summary.nextN}-back. Your score reached 75%.`:summary.nextN<session.settings.n?`Next session: ${summary.nextN}-back. Your score was below 35%.`:`Next session stays at ${summary.nextN}-back.`):summary.completed?'Automatic memory progression is off.':'Session ended early. Your memory level is unchanged.';
  $('result-details').innerHTML=`<p class="result-lead">${summary.hits} of ${summary.total} missions solved independently.</p><div class="result-metrics"><span><strong>${summary.valid}</strong> goals reached</span><span><strong>${summary.optimal}</strong> shortest plans</span><span><strong>${summary.assisted}</strong> assisted trials</span></div><p>${escape(adjustment)}</p><p class="result-note">Memory distance and reasoning difficulty are separate. This score describes this session; it is not an IQ score.</p>`;
  $('result-review').innerHTML=`<h3>Review your decisions</h3>${session.history.map((record,i)=>reviewMarkup(record,missionAt(session,record.targetIndex),i)).join('')||'<p>No missions were scored.</p>'}`;
  text('again-btn',`Play again · ${settings.n}-back`);
}

function settingsToForm() {
  const map={n:'set-n',level:'set-level',trials:'set-trials',studySeconds:'set-study',planSeconds:'set-plan',volume:'set-volume'};
  for(const [key,id]of Object.entries(map))$(id).value=String(settings[key]);
  $('set-auto').checked=settings.autoAdvance;$('set-sound').checked=settings.sound;$('set-adaptive').checked=settings.adaptive;
  updateFormLabels();
}

function updateFormLabels(){
  for(const id of ['set-n','set-volume']){
    const output=document.querySelector(`output[for="${id}"]`);
    if(output)output.textContent=id==='set-n'?`${$(id).value}-back`:`${$(id).value}%`;
  }
}

function openDialog(id) {
  syncClock();
  if(session&&session.phase!=='results')pauseSession(session);
  persist();
  lastFocus=document.activeElement;
  activeDialog=id;
  if(id==='settings-dialog')settingsToForm();
  if(id==='stats-dialog')renderStats();
  render();
  $(id).showModal();
}

function closeDialog(id) {
  if($(id).open)$(id).close();
  activeDialog=null;
  lastFrame=performance.now();
  render();
  lastFocus?.focus?.({preventScroll:true});
}

function renderStats() {
  const completed=results.filter(r=>r.completed);
  const recent=[...results].reverse().slice(0,12);
  $('stats-content').innerHTML=`<p>${completed.length?`${completed.length} completed ${completed.length===1?'session':'sessions'} saved on this device.`:'Your completed sessions will appear here.'}</p>${recent.length?`<div class="history-list">${recent.map(r=>`<div class="history-row"><span>${escape(new Date(r.at).toLocaleDateString(undefined,{month:'short',day:'numeric'}))}<small>${r.n}-back · Level ${r.level}${r.completed?'':' · ended early'}</small></span><strong>${r.accuracy}%</strong></div>`).join('')}</div>`:''}<p class="dialog-note">Results stay in this browser. Independent success requires reaching the goal without revealing the earlier rules. Assisted trials remain visible in your results.</p>`;
}

function buildHelp() {
  $('help-content').innerHTML=`<p class="help-intro">Remember how the system works. When a relationship changes, build a new plan that still reaches the goal.</p>
  <ol class="help-sequence"><li><strong>Study.</strong> Learn which nodes need other nodes, which require something to stay off, and which switch another node off.</li><li><strong>Remember the correct earlier system.</strong> At 1-back, use the previous briefing. At 2-back, use the one two briefings ago. The first N briefings are warm-up.</li><li><strong>Apply the change.</strong> One rule is replaced. Every other relationship from the earlier briefing still applies.</li><li><strong>Plan, then run.</strong> Tap nodes in the order you want to activate them. You may undo or clear before committing. The whole plan is then checked.</li></ol>
  <h3>What the rules mean</h3><ul class="help-rules"><li><strong>Needs Sun:</strong> Sun must already be lit when this action happens.</li><li><strong>Needs Sun and Leaf:</strong> both must already be lit.</li><li><strong>Needs either Sun or Leaf:</strong> at least one must be lit.</li><li><strong>Moon must be off:</strong> the action fails while Moon is lit.</li><li><strong>Switches Leaf off:</strong> Leaf goes dark immediately after this action.</li></ul>
  <p>Activating a node that is already lit is not a useful action and fails the plan. A node switched off can be activated again if its requirements are met. No outside knowledge is needed.</p>
  <h3>A worked example</h3><p>Sun can light freely. Leaf needs Sun. Wave also needs Sun, but switches Leaf off. Star originally needs Leaf. The new rule says Star needs <strong>both Leaf and Wave</strong>.</p>
  <div class="worked-plan"><strong>Works:</strong> Sun → Wave → Leaf → Star.</div><div class="worked-plan wrong"><strong>Fails:</strong> Sun → Leaf → Wave → Star. Wave switches Leaf off, so Star is missing a requirement.</div>
  <p>Choosing the right actions is only half the decision. Their order determines what remains possible.</p>
  <button type="button" class="secondary-button" id="help-try-example">Try this example</button>
  <h3>Controls and pacing</h3><p>Tap nodes or use <strong>1–7</strong>. <strong>Enter</strong> runs the plan or continues. <strong>Backspace</strong> undoes. <strong>P</strong> pauses. Settings and help pause the clock. Switching browser tabs also pauses.</p>
  <p>Turn off <strong>Advance automatically</strong> for completely self-paced play. With automatic play enabled, briefings and reviews advance by themselves; an expired planning timer submits the actions you have entered. Choose <strong>Untimed</strong> to keep planning untimed.</p>
  <h3>Progression</h3><p>After a completed session, 75% or more independent success raises N by one; below 35% lowers it. N stays between 1 and 5. Reasoning level is chosen separately. Ending early does not change N.</p>`;
  $('help-try-example').addEventListener('click',()=>{closeDialog('help-dialog');startLesson();});
}

$('primary-btn').addEventListener('click',runPrimary);
$('start-btn').addEventListener('click',startSession);
$('tutorial-btn').addEventListener('click',startLesson);
$('exit-example-btn')?.addEventListener('click',()=>leaveLesson(false));
$('again-btn').addEventListener('click',startSession);
$('undo-btn').addEventListener('click',undoAction);
$('clear-btn').addEventListener('click',clearActions);
$('pause-btn').addEventListener('click',togglePause);
$('resume-btn').addEventListener('click',togglePause);
$('board-nodes').addEventListener('click',event=>{const button=event.target.closest('[data-node]');if(button)selectNode(Number(button.dataset.node));});
$('end-session-btn')?.addEventListener('click',()=>{if(!session)return;endSession(session);recordCompletion();playback=null;render();persist();});
$('settings-btn').addEventListener('click',()=>openDialog('settings-dialog'));
$('result-settings-btn').addEventListener('click',()=>openDialog('settings-dialog'));
$('help-btn').addEventListener('click',()=>openDialog('help-dialog'));
$('stats-btn').addEventListener('click',()=>openDialog('stats-dialog'));
$('help-close').addEventListener('click',()=>closeDialog('help-dialog'));
$('stats-close').addEventListener('click',()=>closeDialog('stats-dialog'));
$('settings-cancel').addEventListener('click',()=>closeDialog('settings-dialog'));
$('settings-default').addEventListener('click',()=>{
  const previous=settings;settings={...DEFAULT_SETTINGS};settingsToForm();settings=previous;
});
$('set-n').addEventListener('input',updateFormLabels);
$('set-volume').addEventListener('input',updateFormLabels);
$('settings-save').addEventListener('click',()=>{
  settings=normalizeSettings({n:Number($('set-n').value),level:Number($('set-level').value),trials:Number($('set-trials').value),studySeconds:Number($('set-study').value),planSeconds:Number($('set-plan').value),autoAdvance:$('set-auto').checked,sound:$('set-sound').checked,volume:Number($('set-volume').value),adaptive:$('set-adaptive').checked});
  write(PREFS,settings);closeDialog('settings-dialog');startSession();
});
for(const id of ['settings-dialog','help-dialog','stats-dialog']){
  $(id).addEventListener('cancel',event=>{event.preventDefault();closeDialog(id);});
}
for(const [id,key] of [['quick-n','n'],['quick-level','level'],['quick-trials','trials']]){
  $(id).addEventListener('change',()=>{settings=normalizeSettings({...settings,[key]:Number($(id).value)});write(PREFS,settings);render();});
}
$('reveal-btn')?.addEventListener('click',()=>{
  if(syncClock()||phase()!=='plan'||isPaused()||lesson)return;
  revealed=true;session.assisted=true;renderRules();renderBoard();persist();
  announce('Earlier rules revealed. This trial is now assisted.');
});
$('sound-btn').addEventListener('click',()=>{
  settings={...settings,sound:!settings.sound};
  if(session)session.settings.sound=settings.sound;
  if(settings.sound){unlockSound();bell();}
  write(PREFS,settings);updatePrimary();
});
$('theme-btn').addEventListener('click',()=>{
  const theme=document.documentElement.dataset.theme==='dark'?'light':'dark';
  document.documentElement.dataset.theme=theme;write(THEME,theme);
  $('theme-btn').setAttribute('aria-label',theme==='dark'?'Use light theme':'Use dark theme');
});

document.addEventListener('keydown',event=>{
  if(event.ctrlKey||event.metaKey||event.altKey||activeDialog||event.repeat||event.target.closest('input,select,textarea,[contenteditable="true"]'))return;
  const key=event.key.toLowerCase();
  if(event.target.closest('button,a,summary')&&(key==='enter'||key===' '))return;
  if(/^[1-7]$/.test(key)){
    const id=activeMission()?.nodes[Number(key)-1];
    if(id!==undefined){event.preventDefault();selectNode(id);}
  }else if(key==='enter'||key===' '){event.preventDefault();runPrimary();}
  else if(key==='backspace'){event.preventDefault();undoAction();}
  else if(key==='delete'){event.preventDefault();clearActions();}
  else if(key==='p'||key==='escape'){event.preventDefault();togglePause();}
});

document.addEventListener('visibilitychange',()=>{
  if(document.hidden&&session&&!lesson&&session.phase!=='results'){
    syncClock();pauseSession(session);render();persist();
  }
  lastFrame=performance.now();
});
window.addEventListener('pagehide',()=>{if(session&&session.phase!=='results')pauseSession(session);persist();});

function frame(now){
  syncClock(now);
  renderTimer();
  if(playback&&phase()==='feedback'&&!isPaused()&&!activeDialog){
    const next=Math.min(playback.steps.length-1,Math.floor((now-playback.started)/650));
    if(next!==playback.step&&next>=0){
      playback.step=next;playback.mask=playback.steps[next].after;playback.node=playback.steps[next].node;
      renderBoard();
    }
  }
  if(session&&!session.paused&&now-lastSaved>1200)persist();
  requestAnimationFrame(frame);
}

const storedTheme=read(THEME,'light');
document.documentElement.dataset.theme=storedTheme==='dark'?'dark':'light';
$('theme-btn').setAttribute('aria-label',storedTheme==='dark'?'Use light theme':'Use dark theme');
buildHelp();
if(session?.phase==='results')recordCompletion();
render();
requestAnimationFrame(frame);
