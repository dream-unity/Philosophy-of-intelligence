import {
  HOLD, initialWorld, cardAt, forecastCards, modifierAt, legalAction,
  stepWorld, applyProgramme, evaluateChoices, chooseGoal, scoreGoal, seedNumber,
} from './engine.mjs?v=live3';

export const SESSION_VERSION = 3;
export const LIVE_PHASE_STARTS = Object.freeze([0, 0.32, 0.64]);
export const LIVE_EXECUTION_TIMES = Object.freeze([0.24, 0.56, 0.88]);
export const DEFAULT_SETTINGS = Object.freeze({
  n: 1, level: 2, horizon: 2, seconds: 9, trials: 35,
  sound: true, volume: 45, motion: true, adaptive: true, practice: true,
});

const sessionCaches = new WeakMap();
const validAction = action => action === HOLD || (Number.isInteger(action) && action >= 0 && action < 4);
const clone = value => JSON.parse(JSON.stringify(value));

function bounded(value, fallback, min, max, step = 1) {
  if (value === null || value === '' || typeof value === 'boolean') return fallback;
  const number = Number(value);
  return Number.isFinite(number) ? Math.min(max, Math.max(min, Math.round(number / step) * step)) : fallback;
}
const boolean = (value, fallback) => typeof value === 'boolean' ? value : fallback;

/** Memory distance, relational level, and forward horizon remain independent. */
export function normalizeSettings(input = {}) {
  const source = input && typeof input === 'object' && !Array.isArray(input) ? input : {};
  return {
    n: bounded(source.n, DEFAULT_SETTINGS.n, 1, 5),
    level: bounded(source.level, DEFAULT_SETTINGS.level, 1, 4),
    horizon: bounded(source.horizon, DEFAULT_SETTINGS.horizon, 2, 4),
    seconds: bounded(source.seconds, DEFAULT_SETTINGS.seconds, 6, 24, 0.5),
    trials: bounded(source.trials, DEFAULT_SETTINGS.trials, 6, 120),
    sound: boolean(source.sound, DEFAULT_SETTINGS.sound),
    volume: bounded(source.volume, DEFAULT_SETTINGS.volume, 0, 100),
    motion: boolean(source.motion, DEFAULT_SETTINGS.motion),
    adaptive: boolean(source.adaptive, DEFAULT_SETTINGS.adaptive),
    practice: boolean(source.practice, DEFAULT_SETTINGS.practice),
  };
}

function cacheFor(session) {
  let cache = sessionCaches.get(session);
  if (!cache) {
    cache = { cards: new Map(), analysisKey: '', analysis: null, forecastKey: '', forecast: [] };
    sessionCaches.set(session, cache);
  }
  return cache;
}

export function relationAt(session, index) {
  if (!session || !Number.isInteger(index) || index < 0 || index >= session.settings.trials + 4) return null;
  const cache = cacheFor(session);
  if (!cache.cards.has(index)) cache.cards.set(index, cardAt(session.seed, index, session.settings.level));
  return cache.cards.get(index);
}

/**
 * One future slot = live evolution, one intervention, then the N-back echo.
 * Unknown programmes share an identity between their first live appearance
 * and later echo, so the planner cannot combine incompatible future orders.
 * The current live programme is fully observed before the current action
 * commits. Earlier stages already applied to the world are not replayed.
 */
export function getForecast(session, length) {
  if (!session || session.phase !== 'running' || session.index < session.settings.n) return [];
  const count = Math.max(1, Math.min(4, length ?? (session.goalEnd - session.index + 1), session.settings.trials - session.index));
  const cache = cacheFor(session);
  const key = `${session.index}:${session.liveExecuted}:${count}`;
  if (cache.forecastKey === key) return cache.forecast;
  const forecast = [];
  for (let offset = 0; offset < count; offset++) {
    const pulseIndex = session.index + offset;
    const sourceIndex = pulseIndex - session.settings.n;
    const known = sourceIndex <= session.index;
    const programme = offset === 0 ? relationAt(session, pulseIndex) : null;
    const remaining = programme ? { ...programme, stages: programme.stages.slice(session.liveExecuted) } : null;
    forecast.push({
      liveCards: offset === 0 ? [remaining] : forecastCards(session.seed, pulseIndex, session.settings.level),
      liveId: pulseIndex, echoId: sourceIndex,
      cards: known ? [relationAt(session, sourceIndex)] : forecastCards(session.seed, sourceIndex, session.settings.level),
      modifier: modifierAt(session.seed, pulseIndex, session.settings.level),
      revealAt: known ? 0 : sourceIndex - session.index,
      sourceIndex, index: pulseIndex, pulse: pulseIndex + 1, known,
      visibility: sourceIndex < session.index ? 'remembered' : sourceIndex === session.index ? 'current' : 'possible',
      liveVisibility: offset === 0 ? 'current' : 'possible',
    });
  }
  cache.forecastKey = key;
  cache.forecast = forecast;
  return forecast;
}

function analysisFor(session) {
  if (!session.goal || session.index < session.settings.n || session.phase !== 'running') return null;
  const key = `${session.index}:${session.liveExecuted}:${session.goalStart}:${session.world.join(',')}`;
  const cache = cacheFor(session);
  if (cache.analysisKey !== key) {
    cache.analysis = evaluateChoices(session.world, getForecast(session), session.goal);
    cache.analysisKey = key;
  }
  return cache.analysis;
}

function prepareGoal(session) {
  if (session.phase !== 'running' || session.index < session.settings.n || session.index >= session.settings.trials) return;
  const horizon = Math.min(session.settings.horizon, session.settings.trials - session.index);
  session.goalStart = session.index;
  session.goalEnd = session.index + horizon - 1;
  const seed = (session.seed ^ Math.imul(session.index + 1, 0x9e3779b9)) >>> 0;
  const previousGoal = session.goals.at(-1)?.goal || null;
  // The conspicuous new cue is the natural lure; a useful objective should
  // reward remembering the older relation rather than acting on today's cue.
  const counterfactual = relationAt(session, session.index);
  const result = chooseGoal(session.world, getForecast(session, horizon), seed, {
    level: session.settings.level, previousGoal, counterfactualCard: counterfactual,
  });
  session.goal = result.goal;
  session.goalEnd = session.goalStart + result.goal.horizon - 1;
  session.goalMemoryRelevant = result.memoryRelevant;
  session.goalStrictMemoryRelevant = result.strictMemoryRelevant;
  session.goalAudit = result.audit;
  const cache = cacheFor(session);
  cache.analysisKey = `${session.index}:${session.liveExecuted}:${session.goalStart}:${session.world.join(',')}`;
  cache.analysis = result.analysis;
}

export function createSession(settings = {}, seed = Date.now(), options = {}) {
  const session = {
    version: SESSION_VERSION,
    settings: normalizeSettings(settings), seed: seedNumber(seed),
    guided: options.guided === true || settings?.guided === true,
    phase: 'running', paused: false, index: 0,
    world: initialWorld(seedNumber(seed)), selected: null,
    remainingMs: 0, assisted: false,
    history: [], goals: [], goal: null, goalStart: null, goalEnd: null,
    completed: false, lastResult: null, endedRemainingMs: null,
    liveExecuted: 0, livePhase: 0, liveRevision: 0,
    liveStartWorld: [], liveFlows: [], liveEvents: [], lastLiveEvents: [],
  };
  beginLiveTrial(session);
  return session;
}

function beginLiveTrial(session) {
  session.remainingMs = session.settings.seconds * 1000;
  session.liveExecuted = 0;
  session.livePhase = 0;
  session.liveStartWorld = [...session.world];
  session.liveFlows = [];
  session.liveEvents = [];
}

function progressFor(session) {
  return Math.max(0, Math.min(1, 1 - session.remainingMs / (session.settings.seconds * 1000)));
}

/** Advance causal events within a trial; this never opens another input round. */
function evolveLive(session, progress) {
  const programme = relationAt(session, session.index);
  while (session.liveExecuted < programme.stages.length && progress + 1e-10 >= LIVE_EXECUTION_TIMES[session.liveExecuted]) {
    const stage = session.liveExecuted;
    const card = programme.stages[stage];
    const result = applyProgramme(session.world, card, { type: 'normal' });
    const event = {
      stage, pulse: session.index + 1, card,
      progress: LIVE_EXECUTION_TIMES[stage],
      before: [...session.world], after: [...result.world],
      flows: result.flows.map(flow => ({ ...flow })), events: [...result.events],
    };
    session.world = [...result.world];
    session.liveExecuted += 1;
    session.liveRevision += 1;
    session.liveEvents.push(event);
    session.lastLiveEvents.push(event);
    session.liveFlows.push(...event.flows);
  }
  const phase = progress + 1e-10 >= LIVE_PHASE_STARTS[2] ? 2 : progress + 1e-10 >= LIVE_PHASE_STARTS[1] ? 1 : 0;
  if (phase !== session.livePhase) {
    session.livePhase = phase;
    session.liveRevision += 1;
  }
}

export function currentTrial(session) {
  if (!session || session.phase !== 'running') return null;
  const warmup = session.index < session.settings.n;
  const newCard = relationAt(session, session.index);
  const progress = progressFor(session);
  const phaseEnd = LIVE_PHASE_STARTS[session.livePhase + 1] ?? 1;
  const phaseStart = LIVE_PHASE_STARTS[session.livePhase];
  return {
    index: session.index, pulse: session.index + 1, warmup,
    world: [...session.world], newCard, liveProgramme: newCard,
    liveCard: newCard.stages[session.livePhase], livePhase: session.livePhase,
    livePhaseProgress: Math.max(0, Math.min(1, (progress - phaseStart) / (phaseEnd - phaseStart))),
    liveExecuted: session.liveExecuted, liveObservationComplete: session.liveExecuted === newCard.stages.length,
    progress, liveStartWorld: [...session.liveStartWorld],
    liveBefore: [...(session.liveEvents.find(event => event.stage === session.livePhase)?.before || session.world)],
    activeCard: warmup ? null : relationAt(session, session.index - session.settings.n),
    sourceIndex: warmup ? null : session.index - session.settings.n,
    modifier: modifierAt(session.seed, session.index, session.settings.level),
    goal: session.goal, goalRemaining: warmup ? 0 : session.goalEnd - session.index + 1,
    goalStart: session.goalStart, goalEnd: session.goalEnd,
    forecast: warmup ? [] : getForecast(session),
    analysis: warmup ? null : analysisFor(session),
    selected: session.selected, selectedBlockedNow: session.selected !== null && !legalAction(session.world, session.selected),
    remainingMs: session.remainingMs,
  };
}

export function chooseAction(session, action) {
  if (!session || session.phase !== 'running' || session.paused || !validAction(action)) return false;
  session.selected = action;
  return true;
}
export function clearAction(session) {
  if (!session || session.phase !== 'running' || session.paused || session.selected === null) return false;
  session.selected = null;
  return true;
}
export function revealMemory(session) {
  if (!session || session.phase !== 'running' || session.paused || session.index < session.settings.n) return false;
  session.assisted = true;
  return true;
}

function finish(session, completed) {
  session.endedRemainingMs = completed ? null : session.remainingMs;
  session.phase = 'results';
  session.paused = false;
  session.remainingMs = 0;
  session.selected = null;
  session.completed = completed;
}

/**
 * Finish any remaining live stages, then commit one intervention and the
 * complete remembered programme atomically. Immediately
 * open the next response window. No intermediate feedback/study/plan phase.
 */
export function settleTrial(session, { reason = 'advance', preserveLiveEvents = false } = {}) {
  if (!session || session.phase !== 'running' || session.paused) return false;
  if (!preserveLiveEvents) session.lastLiveEvents = [];
  session.remainingMs = 0;
  evolveLive(session, 1);
  const trial = currentTrial(session);
  const action = session.selected;
  const omission = action === null;
  const appliedAction = omission ? HOLD : action;
  const result = stepWorld(session.world, appliedAction, trial.activeCard, trial.modifier);
  const analysis = trial.analysis;
  const chosen = analysis?.choices.find(choice => choice.action === appliedAction);
  const correct = !trial.warmup && !omission && result.valid && analysis.bestActions.includes(action);
  const assisted = session.assisted || session.guided;
  const record = {
    index: session.index, pulse: session.index + 1, sourceIndex: trial.sourceIndex,
    warmup: trial.warmup, action, appliedAction, omission, assisted,
    correct, independent: correct && !assisted, reason,
    before: result.before, after: [...result.world], afterIntervention: result.afterIntervention,
    card: trial.activeCard, newCard: trial.newCard, modifier: trial.modifier,
    flows: result.flows, events: result.events, valid: result.valid,
    blocked: !omission && !result.valid,
    liveBefore: [...session.liveStartWorld], liveAfter: [...result.before],
    liveFlows: session.liveFlows.map(flow => ({ ...flow })), liveEvents: clone(session.liveEvents),
    bestActions: analysis ? [...analysis.bestActions] : [],
    bestCost: analysis?.bestCost ?? null, chosenCost: chosen?.cost ?? null,
    terminalCost: chosen?.terminalCost ?? null, runningCost: chosen?.runningCost ?? null,
    reachableBefore: analysis?.reachable ?? null,
    goal: session.goal, goalStart: session.goalStart, goalEnd: session.goalEnd,
    goalResult: null,
  };
  session.world = [...result.world];
  session.history.push(record);
  if (!trial.warmup && session.index === session.goalEnd) {
    const score = scoreGoal(session.world, session.goal);
    const goalRecords = session.history.slice(session.goalStart, session.goalEnd + 1);
    const goalResult = {
      goal: session.goal, start: session.goalStart, end: session.goalEnd,
      world: [...session.world], met: score.met, cost: score.cost,
      independent: score.met && goalRecords.every(r => !r.assisted),
      memoryRelevant: session.goalMemoryRelevant,
      strictMemoryRelevant: session.goalStrictMemoryRelevant,
    };
    record.goalResult = goalResult;
    session.goals.push(goalResult);
  }
  session.lastResult = record;
  session.index += 1;
  session.selected = null;
  session.assisted = false;
  if (session.index >= session.settings.trials) {
    finish(session, true);
  } else {
    beginLiveTrial(session);
    session.liveRevision += 1;
    if (session.index >= session.settings.n && (!session.goal || session.index > session.goalEnd)) prepareGoal(session);
  }
  return true;
}
export const advance = settleTrial;

/** Discard excess elapsed time after one beat; hidden tabs cannot create a run of phantom misses. */
export function tick(session, deltaMs) {
  if (!session || session.phase !== 'running' || session.paused || !Number.isFinite(deltaMs) || deltaMs <= 0) return false;
  session.lastLiveEvents = [];
  session.remainingMs = Math.max(0, session.remainingMs - deltaMs);
  evolveLive(session, progressFor(session));
  return session.remainingMs <= 0 ? settleTrial(session, { reason: 'timer', preserveLiveEvents: true }) : false;
}
export function pauseSession(session) {
  if (!session || session.phase !== 'running' || session.paused) return false;
  session.paused = true;
  return true;
}
export function resumeSession(session) {
  if (!session || session.phase !== 'running' || !session.paused) return false;
  session.paused = false;
  return true;
}
export function endSession(session) {
  if (!session || session.phase !== 'running') return false;
  finish(session, false);
  return true;
}

export function summarize(session) {
  const records = session?.history?.filter(record => !record.warmup) || [];
  const total = records.length;
  const hits = records.filter(record => record.independent).length;
  const correct = records.filter(record => record.correct).length;
  const assisted = records.filter(record => record.assisted).length;
  const omissions = records.filter(record => record.omission).length;
  const accuracy = total ? Math.floor(hits / total * 1000) / 10 : 0;
  const completed = session?.completed === true;
  const n = session?.settings?.n || 1;
  let nextN = n;
  if (completed && !session.guided && session.settings.adaptive && total) {
    if (hits / total >= 0.75) nextN = Math.min(5, n + 1);
    else if (hits / total < 0.35) nextN = Math.max(1, n - 1);
  }
  const families = {};
  for (const record of records) {
    const kinds = [...new Set(record.card?.stages?.map(stage => stage.kind) || [record.card?.kind || 'transfer'])];
    for (const kind of kinds) {
      families[kind] ||= { total: 0, correct: 0, assisted: 0, omissions: 0, attempted: 0, attemptedCorrect: 0 };
      families[kind].total += 1;
      families[kind].correct += Number(record.independent);
      families[kind].assisted += Number(record.assisted);
      families[kind].omissions += Number(record.omission);
      if (!record.assisted && !record.omission) {
        families[kind].attempted += 1;
        families[kind].attemptedCorrect += Number(record.correct);
      }
    }
  }
  return {
    total, scored: total, hits, correct, assisted, omissions, accuracy,
    pulses: session?.history?.length || 0, goals: session?.goals?.length || 0,
    goalsMet: session?.goals?.filter(goal => goal.met).length || 0,
    goalsIndependent: session?.goals?.filter(goal => goal.independent).length || 0,
    nextN, adjustment: nextN - n, completed, guided: session?.guided === true, families,
  };
}

/** Only canonical inputs are saved: worlds, generated goals, and scores are replayed. */
export function serializeSession(session) {
  if (!session || session.version !== SESSION_VERSION) return null;
  return JSON.stringify({
    version: SESSION_VERSION, seed: session.seed, settings: session.settings,
    guided: session.guided, phase: session.phase, index: session.index,
    remainingMs: session.remainingMs, selected: session.selected, assisted: session.assisted,
    endedEarly: session.phase === 'results' && !session.completed,
    endedRemainingMs: session.endedRemainingMs,
    history: session.history.map(record => ({ action: record.action, assisted: record.assisted, reason: record.reason })),
  });
}

export function restoreSession(serialized) {
  try {
    const saved = typeof serialized === 'string' ? JSON.parse(serialized) : serialized;
    if (!saved || saved.version !== SESSION_VERSION || !Number.isInteger(saved.seed) || saved.seed < 0 || saved.seed > 0xffffffff) return null;
    if (!saved.settings || typeof saved.settings !== 'object' || Array.isArray(saved.settings)) return null;
    const normalized = normalizeSettings(saved.settings);
    if (Object.keys(DEFAULT_SETTINGS).some(key => normalized[key] !== saved.settings[key])) return null;
    if (!Array.isArray(saved.history) || saved.history.length > normalized.trials || saved.index !== saved.history.length) return null;
    if (!['running', 'results'].includes(saved.phase) || typeof saved.guided !== 'boolean' || typeof saved.endedEarly !== 'boolean') return null;
    if (saved.selected !== null && !validAction(saved.selected)) return null;
    if (typeof saved.assisted !== 'boolean' || !Number.isFinite(saved.remainingMs)) return null;
    if (saved.phase === 'running' && (saved.index >= normalized.trials || saved.remainingMs <= 0 || saved.remainingMs > normalized.seconds * 1000 || saved.endedEarly)) return null;
    if (saved.phase === 'results' && (saved.remainingMs !== 0 || saved.selected !== null || (!saved.endedEarly && saved.index !== normalized.trials))) return null;
    if (saved.endedEarly && (!Number.isFinite(saved.endedRemainingMs) || saved.endedRemainingMs <= 0 || saved.endedRemainingMs > normalized.seconds * 1000 || saved.index >= normalized.trials)) return null;
    if (!saved.endedEarly && saved.endedRemainingMs !== null) return null;
    const session = createSession(normalized, saved.seed, { guided: saved.guided });
    for (const record of saved.history) {
      if (!record || typeof record.assisted !== 'boolean' || (record.action !== null && !validAction(record.action))) return null;
      if (record.action !== null && !chooseAction(session, record.action)) return null;
      session.assisted = record.assisted;
      if (!settleTrial(session, { reason: record.reason === 'timer' ? 'timer' : 'advance' })) return null;
    }
    if (saved.endedEarly) {
      tick(session, normalized.seconds * 1000 - saved.endedRemainingMs);
      session.assisted = saved.assisted;
      endSession(session);
    }
    if (session.phase !== saved.phase) return null;
    if (saved.phase === 'running') {
      tick(session, normalized.seconds * 1000 - saved.remainingMs);
      if (saved.selected !== null && !chooseAction(session, saved.selected)) return null;
      session.assisted = saved.assisted;
      session.remainingMs = saved.remainingMs;
      session.paused = true;
    }
    session.lastLiveEvents = [];
    return session;
  } catch {
    return null;
  }
}
