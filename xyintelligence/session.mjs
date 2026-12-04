import {
  HOLD, STABILIZE, initialWorld, cardAt, forecastCards, modifierAt, legalAction,
  stepWorld, applyProgramme, advanceField, sampleField, FIELD_STEPS,
  evaluateChoices, chooseGoal, scoreGoal, scoreConstraint, seedNumber, diagnoseDecision,
} from './engine.mjs?v=field5';

export const SESSION_VERSION = 4;
export { FIELD_STEPS };
export const DEFAULT_SETTINGS = Object.freeze({
  n: 1, level: 3, horizon: 2, seconds: 12, trials: 35,
  sound: true, volume: 45, motion: true, adaptive: true, practice: true,
});

export const DIMENSION_LABELS = Object.freeze({
  temporalMemory: 'Temporal memory',
  relationalBreadth: 'Relational breadth',
  relationalDepth: 'Relational depth',
  planningHorizon: 'Planning horizon',
  strategicFlexibility: 'Strategic flexibility',
  uncertaintyManagement: 'Uncertainty management',
});

export const DIAGNOSTIC_KEYS = Object.freeze([
  'myopic', 'memoryLure', 'orderConfusion', 'endpointShortcut',
  'strategyPersistence', 'higherOrderMiss', 'competingGoals', 'blocked', 'omission',
]);

const sessionCaches = new WeakMap();
const validAction = (action, allowStabilize = false) =>
  action === HOLD
  || (Number.isInteger(action) && action >= 0 && action < 4)
  || (allowStabilize && action === STABILIZE);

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

/** Six independently adjustable difficulty dimensions, derived cleanly from settings when omitted. */
export function normalizeDimensions(input = null, settings = DEFAULT_SETTINGS) {
  const base = normalizeSettings(settings);
  const src = input && typeof input === 'object' && !Array.isArray(input) ? input : {};
  return {
    temporalMemory: bounded(src.temporalMemory ?? base.n, base.n, 1, 5),
    relationalBreadth: bounded(src.relationalBreadth, base.level, 1, 4),
    relationalDepth: bounded(src.relationalDepth, base.level, 1, 4),
    planningHorizon: bounded(src.planningHorizon ?? base.horizon, base.horizon, 2, 4),
    strategicFlexibility: bounded(src.strategicFlexibility, base.level >= 3 ? 2 : 1, 1, 3),
    uncertaintyManagement: bounded(src.uncertaintyManagement, 2, 1, 3),
  };
}

function genOptionsFor(session) {
  const dims = session?.dimensions;
  if (!dims) return null;
  const lvl = session.settings.level;
  const isDefault = dims.relationalBreadth === lvl
    && dims.relationalDepth === lvl
    && dims.strategicFlexibility === (lvl >= 3 ? 2 : 1)
    && dims.uncertaintyManagement === 2;
  if (isDefault) return null;
  return {
    breadth: dims.relationalBreadth,
    depth: dims.relationalDepth,
    flexibility: dims.strategicFlexibility,
    uncertainty: dims.uncertaintyManagement,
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
  if (!cache.cards.has(index)) cache.cards.set(index, cardAt(session.seed, index, session.settings.level, genOptionsFor(session)));
  return cache.cards.get(index);
}

function buildForecastWindow(session, startIndex, count, startLiveStep = 0) {
  const genOpts = genOptionsFor(session);
  const lowUncertainty = (session.dimensions?.uncertaintyManagement ?? 2) === 1;
  const forecast = [];
  for (let offset = 0; offset < count; offset++) {
    const pulseIndex = startIndex + offset;
    const sourceIndex = pulseIndex - session.settings.n;
    const known = sourceIndex <= startIndex || (lowUncertainty && sourceIndex === startIndex + 1);
    const liveKnown = offset === 0 || (lowUncertainty && offset === 1);
    const programme = offset === 0 ? relationAt(session, pulseIndex) : null;
    const remaining = programme ? { ...programme, startStep: startLiveStep } : null;
    forecast.push({
      liveCards: offset === 0 ? [remaining] : liveKnown ? [relationAt(session, pulseIndex)] : forecastCards(session.seed, pulseIndex, session.settings.level, genOpts),
      liveId: pulseIndex, echoId: sourceIndex,
      cards: known ? [relationAt(session, sourceIndex)] : forecastCards(session.seed, sourceIndex, session.settings.level, genOpts),
      modifier: modifierAt(session.seed, pulseIndex, session.settings.level, genOpts),
      revealAt: known ? 0 : sourceIndex - startIndex,
      sourceIndex, index: pulseIndex, pulse: pulseIndex + 1, known,
      visibility: sourceIndex < startIndex ? 'remembered' : sourceIndex === startIndex ? 'current' : known ? 'disclosed' : 'possible',
      liveVisibility: offset === 0 ? 'current' : liveKnown ? 'disclosed' : 'possible',
    });
  }
  return forecast;
}

/**
 * One future slot = live evolution, one intervention, then the N-back echo.
 * Unknown programmes share an identity between their first live appearance
 * and later echo, so the planner cannot combine incompatible future orders.
 * The current live field is fully observed before the current action commits.
 * Already integrated time is excluded from its remaining simulation.
 */
export function getForecast(session, length) {
  if (!session || session.phase !== 'running' || session.index < session.settings.n) return [];
  const count = Math.max(1, Math.min(4, length ?? (session.goalEnd - session.index + 1), session.settings.trials - session.index));
  const cache = cacheFor(session);
  const key = `${session.index}:${session.liveStep}:${count}`;
  if (cache.forecastKey === key) return cache.forecast;
  const forecast = buildForecastWindow(session, session.index, count, session.liveStep);
  cache.forecastKey = key;
  cache.forecast = forecast;
  return forecast;
}

function evalOptionsFor(session) {
  if (!session.allowStabilize && !session.strictObjective && !session.nextGoal) return undefined;
  return {
    allowStabilize: session.allowStabilize,
    stabilizeReady: session.stabilizeReady,
    strictObjective: session.strictObjective,
    nextCommitment: session.nextGoal || null,
  };
}

function analysisFor(session) {
  if (!session.goal || session.index < session.settings.n || session.phase !== 'running') return null;
  const key = `${session.index}:${session.goalStart}:${session.stabilizeReady ? 1 : 0}:${session.nextGoal ? session.nextGoalStart : 0}`;
  const cache = cacheFor(session);
  if (cache.analysisKey !== key) {
    cache.analysis = evaluateChoices(session.world, getForecast(session), session.goal, evalOptionsFor(session));
    cache.analysisKey = key;
  }
  return cache.analysis;
}

function prepareNextGoal(session) {
  if (!session.overlapping || !session.goal || session.nextGoal) return;
  const nextStart = session.goalEnd + 1;
  if (nextStart >= session.settings.trials) return;
  const nextHorizon = Math.min(session.settings.horizon, session.settings.trials - nextStart);
  if (nextHorizon < 1) return;

  // Project one deterministic step ahead using the current best continuation so the
  // approaching commitment is genuinely reachable from strong play, then lock it in!
  const currentAnalysis = analysisFor(session);
  const liveFinish = advanceField(session.world, relationAt(session, session.index), session.liveStep, FIELD_STEPS, { type: 'normal' }).world;
  const bestAct = currentAnalysis?.bestActions?.[0] ?? HOLD;
  const activeEcho = relationAt(session, session.index - session.settings.n);
  const mod = modifierAt(session.seed, session.index, session.settings.level, genOptionsFor(session));
  const projected = stepWorld(liveFinish, bestAct, activeEcho, mod, { canStabilize: session.allowStabilize && session.stabilizeReady });

  const nextForecast = buildForecastWindow(session, nextStart, nextHorizon, 0);
  const nextSeed = (session.seed ^ Math.imul(nextStart + 1, 0x9e3779b9)) >>> 0;
  const result = chooseGoal(projected.world, nextForecast, nextSeed, {
    level: session.dimensions?.relationalDepth ?? session.settings.level,
    previousGoal: session.goal,
    counterfactualCard: relationAt(session, nextStart),
    previousAction: bestAct,
    includeConstraint: session.constraints,
    allowStabilize: session.allowStabilize,
    stabilizeReady: session.allowStabilize ? bestAct !== STABILIZE : true,
  });

  session.nextGoal = result.goal;
  session.nextGoalStart = nextStart;
  session.nextGoalEnd = nextStart + result.goal.horizon - 1;
  session.nextGoalMeta = {
    memoryRelevant: result.memoryRelevant,
    strictMemoryRelevant: result.strictMemoryRelevant,
    orderRelevant: result.orderRelevant ?? false,
    planningRelevant: result.planningRelevant ?? false,
    audit: result.audit,
  };
  // Invalidate analysis cache so the current pulse can immediately factor nextCommitment!
  cacheFor(session).analysisKey = '';
}

function prepareGoal(session) {
  if (session.phase !== 'running' || session.index < session.settings.n || session.index >= session.settings.trials) return;

  // Binding promotion: if an approaching commitment was already disclosed, promote it
  // unchanged without regenerating around poor prior play!
  if (session.overlapping && session.nextGoal && session.nextGoalStart === session.index) {
    session.goal = session.nextGoal;
    session.goalStart = session.nextGoalStart;
    session.goalEnd = session.nextGoalEnd;
    session.goalMemoryRelevant = session.nextGoalMeta?.memoryRelevant ?? false;
    session.goalStrictMemoryRelevant = session.nextGoalMeta?.strictMemoryRelevant ?? false;
    session.goalOrderRelevant = session.nextGoalMeta?.orderRelevant ?? false;
    session.goalPlanningRelevant = session.nextGoalMeta?.planningRelevant ?? false;
    session.goalAudit = session.nextGoalMeta?.audit ?? null;
    session.nextGoal = null;
    session.nextGoalStart = null;
    session.nextGoalEnd = null;
    session.nextGoalMeta = null;
    const cache = cacheFor(session);
    cache.analysisKey = '';
    cache.forecastKey = '';
    if (session.index === session.goalEnd) prepareNextGoal(session);
    return;
  }

  const horizon = Math.min(session.settings.horizon, session.settings.trials - session.index);
  session.goalStart = session.index;
  session.goalEnd = session.index + horizon - 1;
  const seed = (session.seed ^ Math.imul(session.index + 1, 0x9e3779b9)) >>> 0;
  const previousGoal = session.goals.at(-1)?.goal || null;
  const previousAction = session.history.at(-1)?.action ?? null;
  const counterfactual = relationAt(session, session.index);
  const result = chooseGoal(session.world, getForecast(session, horizon), seed, {
    level: session.dimensions?.relationalDepth ?? session.settings.level,
    previousGoal,
    counterfactualCard: counterfactual,
    previousAction,
    includeConstraint: session.constraints,
    allowStabilize: session.allowStabilize,
    stabilizeReady: session.stabilizeReady,
  });
  session.goal = result.goal;
  session.goalEnd = session.goalStart + result.goal.horizon - 1;
  session.goalMemoryRelevant = result.memoryRelevant;
  session.goalStrictMemoryRelevant = result.strictMemoryRelevant;
  session.goalOrderRelevant = result.orderRelevant ?? false;
  session.goalPlanningRelevant = result.planningRelevant ?? false;
  session.goalAudit = result.audit;
  const cache = cacheFor(session);
  if (!session.strictObjective) {
    cache.analysisKey = `${session.index}:${session.goalStart}:${session.stabilizeReady ? 1 : 0}:0`;
    cache.analysis = result.analysis;
  } else {
    cache.analysisKey = '';
  }
  if (session.overlapping && session.index === session.goalEnd) prepareNextGoal(session);
}

export function createSession(settings = {}, seed = Date.now(), options = {}) {
  const normalized = normalizeSettings(settings);
  const dimensions = normalizeDimensions(options.dimensions || null, normalized);
  const session = {
    version: SESSION_VERSION,
    settings: normalized,
    dimensions,
    seed: seedNumber(seed),
    guided: options.guided === true || settings?.guided === true,
    allowStabilize: options.allowStabilize === true,
    overlapping: options.overlapping === true,
    constraints: options.constraints === true,
    strictObjective: options.strictObjective === true,
    stabilizeReady: true,
    phase: 'running', paused: false, index: 0,
    world: initialWorld(seedNumber(seed)), selected: null,
    remainingMs: 0, assisted: false,
    history: [], goals: [], goal: null, goalStart: null, goalEnd: null,
    nextGoal: null, nextGoalStart: null, nextGoalEnd: null, nextGoalMeta: null,
    completed: false, lastResult: null, endedRemainingMs: null,
    liveStep: 0, liveRevision: 0,
    liveStartWorld: [], liveFlows: [], liveEvents: [], lastLiveEvents: [],
  };
  beginLiveTrial(session);
  return session;
}

function beginLiveTrial(session) {
  session.remainingMs = session.settings.seconds * 1000;
  session.liveStep = 0;
  session.liveStartWorld = [...session.world];
  session.liveProgramme = relationAt(session, session.index);
  session.liveFlows = [];
  session.liveEvents = [];
}

function progressFor(session) {
  return Math.max(0, Math.min(1, 1 - session.remainingMs / (session.settings.seconds * 1000)));
}

/** Integrate the changing field on one canonical clock, independent of frames. */
function evolveLive(session, progress) {
  const programme = relationAt(session, session.index);
  const target = Math.min(FIELD_STEPS, Math.floor(progress * FIELD_STEPS + 1e-8));
  if (target <= session.liveStep) return;
  const result = advanceField(session.world, programme, session.liveStep, target, { type: 'normal' });
  session.world = [...result.world];
  session.liveRevision += target - session.liveStep;
  session.liveStep = target;
}

/** A cheap rendering snapshot; exact decision analysis is an explicit request. */
export function currentTrial(session, { analysis = false, forecast = true } = {}) {
  if (!session || session.phase !== 'running') return null;
  const warmup = session.index < session.settings.n;
  const newCard = relationAt(session, session.index);
  const progress = progressFor(session);
  const canStabilize = session.allowStabilize && session.stabilizeReady;
  return {
    index: session.index, pulse: session.index + 1, warmup,
    world: [...session.world], newCard, liveProgramme: newCard,
    liveCard: newCard, liveStep: session.liveStep,
    field: sampleField(session.world, newCard, progress, { type: 'normal' }),
    liveProgress: progress, liveObservationComplete: progress >= 0.9,
    progress, liveStartWorld: [...session.liveStartWorld],
    liveBefore: [...session.world],
    activeCard: warmup ? null : relationAt(session, session.index - session.settings.n),
    sourceIndex: warmup ? null : session.index - session.settings.n,
    modifier: modifierAt(session.seed, session.index, session.settings.level, genOptionsFor(session)),
    goal: session.goal, goalRemaining: warmup ? 0 : session.goalEnd - session.index + 1,
    goalStart: session.goalStart, goalEnd: session.goalEnd,
    nextGoal: warmup ? null : session.nextGoal,
    nextGoalStart: warmup ? null : session.nextGoalStart,
    nextGoalEnd: warmup ? null : session.nextGoalEnd,
    constraintMet: session.goal ? scoreConstraint(session.world, session.goal).met : true,
    allowStabilize: session.allowStabilize,
    stabilizeReady: canStabilize,
    windingDown: !warmup && (session.settings.trials - session.index < session.settings.horizon),
    forecast: warmup || !forecast ? [] : getForecast(session),
    analysis: warmup || !analysis ? null : analysisFor(session),
    selected: session.selected,
    selectedBlockedNow: session.selected !== null && !legalAction(session.world, session.selected, { canStabilize }),
    remainingMs: session.remainingMs,
  };
}

export function chooseAction(session, action) {
  if (!session || session.phase !== 'running' || session.paused || !validAction(action, session.allowStabilize)) return false;
  if (action === STABILIZE && !session.stabilizeReady) return false;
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
 * Finish the remaining integration, then commit one intervention and the
 * complete remembered field atomically. Immediately
 * open the next response window. No intermediate feedback/study/plan phase.
 */
export function settleTrial(session, { reason = 'advance', preserveLiveEvents = false } = {}) {
  if (!session || session.phase !== 'running' || session.paused) return false;
  if (!preserveLiveEvents) session.lastLiveEvents = [];
  session.remainingMs = 0;
  evolveLive(session, 1);
  const trial = currentTrial(session, { analysis: true });
  const live = applyProgramme(session.liveStartWorld, trial.newCard, { type: 'normal' });
  session.liveFlows = live.flows.map(flow => ({ ...flow }));
  session.liveEvents = [...live.events];
  const action = session.selected;
  const omission = action === null;
  const appliedAction = omission ? HOLD : action;
  const canStabilize = session.allowStabilize && session.stabilizeReady;
  const result = stepWorld(session.world, appliedAction, trial.activeCard, trial.modifier, { canStabilize });
  const analysis = trial.analysis;
  const chosen = analysis?.choices.find(choice => choice.action === appliedAction);
  const acceptedActions = session.strictObjective
    ? (analysis?.objectiveActions?.length ? analysis.objectiveActions : analysis?.bestActions || [])
    : (analysis?.bestActions || []);
  const correct = !trial.warmup && !omission && result.valid && acceptedActions.includes(action);
  const assisted = session.assisted || session.guided;
  const previousAction = session.history.at(-1)?.action ?? null;
  const diagnosis = trial.warmup ? null : diagnoseDecision(session.world, trial.forecast, session.goal, appliedAction, {
    activeCard: trial.activeCard,
    newCard: trial.newCard,
    previousAction,
    analysis,
    blocked: !omission && !result.valid,
    omission,
    assisted,
    allowStabilize: session.allowStabilize,
    stabilizeReady: session.stabilizeReady,
  });
  const constraintCheck = session.goal ? scoreConstraint(result.world, session.goal) : { met: true, cost: 0 };
  const record = {
    index: session.index, pulse: session.index + 1, sourceIndex: trial.sourceIndex,
    warmup: trial.warmup, action, appliedAction, omission, assisted,
    correct, independent: correct && !assisted, reason,
    goodDecision: correct,
    bestRecovery: !trial.warmup && analysis?.reachable === false && correct,
    commitmentMet: null,
    constraintMet: constraintCheck.met,
    stabilized: result.stabilized,
    effectiveModifier: result.effectiveModifier,
    before: result.before, after: [...result.world], afterIntervention: result.afterIntervention,
    card: trial.activeCard, newCard: trial.newCard, modifier: trial.modifier,
    flows: result.flows, events: result.events, valid: result.valid,
    blocked: !omission && !result.valid,
    liveBefore: [...session.liveStartWorld], liveAfter: [...result.before],
    liveFlows: session.liveFlows.map(flow => ({ ...flow })), liveEvents: [...session.liveEvents],
    bestActions: analysis ? [...analysis.bestActions] : [],
    objectiveActions: analysis ? [...(analysis.objectiveActions || analysis.bestActions)] : [],
    bestCost: analysis?.bestCost ?? null, chosenCost: chosen?.cost ?? null,
    terminalCost: chosen?.terminalCost ?? null, runningCost: chosen?.runningCost ?? null,
    reachableBefore: analysis?.reachable ?? null,
    goal: session.goal, goalStart: session.goalStart, goalEnd: session.goalEnd,
    nextGoal: session.nextGoal,
    goalResult: null,
    diagnosis,
  };
  session.world = [...result.world];
  session.history.push(record);
  if (!trial.warmup && session.index === session.goalEnd) {
    const score = scoreGoal(session.world, session.goal);
    const goalRecords = session.history.slice(session.goalStart, session.goalEnd + 1);
    const allConstraintsMet = !session.goal?.constraint || goalRecords.every(r => r.constraintMet !== false);
    const goalResult = {
      goal: session.goal, start: session.goalStart, end: session.goalEnd,
      world: [...session.world], met: score.met && allConstraintsMet, targetMet: score.met,
      constraintMet: allConstraintsMet, cost: score.cost,
      independent: score.met && allConstraintsMet && goalRecords.every(r => !r.assisted),
      memoryRelevant: session.goalMemoryRelevant,
      strictMemoryRelevant: session.goalStrictMemoryRelevant,
    };
    record.goalResult = goalResult;
    record.commitmentMet = goalResult.met;
    session.goals.push(goalResult);
  }
  session.lastResult = record;
  session.stabilizeReady = session.allowStabilize ? (appliedAction !== STABILIZE) : true;
  session.index += 1;
  session.selected = null;
  session.assisted = false;
  if (session.index >= session.settings.trials) {
    finish(session, true);
  } else {
    beginLiveTrial(session);
    session.liveRevision += 1;
    if (session.index >= session.settings.n) {
      if (!session.goal || session.index > session.goalEnd) prepareGoal(session);
      else if (session.overlapping && !session.nextGoal && session.index === session.goalEnd) prepareNextGoal(session);
    }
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
  const recoveries = records.filter(record => record.bestRecovery && !record.assisted).length;
  const stabilizesUsed = records.filter(record => record.stabilized).length;
  const constraintRecords = records.filter(record => record.goal?.constraint);
  const constraintsMet = constraintRecords.filter(record => record.constraintMet).length;
  const accuracy = total ? Math.floor(hits / total * 1000) / 10 : 0;
  const completed = session?.completed === true;
  const n = session?.settings?.n || 1;
  let nextN = n;
  if (completed && !session.guided && session.settings.adaptive && total) {
    if (hits / total >= 0.75) nextN = Math.min(5, n + 1);
    else if (hits / total < 0.35) nextN = Math.max(1, n - 1);
  }
  const families = {};
  const diagnostics = Object.fromEntries(DIAGNOSTIC_KEYS.map(key => [key, 0]));
  for (const record of records) {
    const kinds = [...new Set(record.card?.families || record.card?.channels?.map(channel => channel.kind) || [record.card?.kind || 'transfer'])];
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
    if (!record.assisted && record.diagnosis?.tags?.length) {
      for (const tag of record.diagnosis.tags) {
        if (Object.hasOwn(diagnostics, tag)) diagnostics[tag] += 1;
      }
    }
  }
  return {
    total, scored: total, hits, correct, assisted, omissions, accuracy,
    recoveries, stabilizesUsed,
    constraintsTotal: constraintRecords.length, constraintsMet,
    pulses: session?.history?.length || 0, goals: session?.goals?.length || 0,
    goalsMet: session?.goals?.filter(goal => goal.met).length || 0,
    goalsIndependent: session?.goals?.filter(goal => goal.independent).length || 0,
    nextN, adjustment: nextN - n, completed, guided: session?.guided === true, families,
    diagnostics,
    dimensions: session?.dimensions ? { ...session.dimensions } : normalizeDimensions(null, session?.settings || DEFAULT_SETTINGS),
  };
}

/** Evidence-based multidimensional practice recommender across unassisted completed sessions. */
export function recommendPractice(historyResults = [], currentSettings = DEFAULT_SETTINGS, currentDimensions = null) {
  const settings = normalizeSettings(currentSettings);
  const dims = normalizeDimensions(currentDimensions, settings);
  const valid = (Array.isArray(historyResults) ? historyResults : []).filter(r => r && r.completed && !r.guided).slice(-20);
  const familyEvidence = {};
  const diagEvidence = Object.fromEntries(DIAGNOSTIC_KEYS.map(k => [k, 0]));
  let totalScored = 0, totalHits = 0;

  for (const item of valid) {
    totalScored += item.total || 0;
    totalHits += item.hits || 0;
    for (const [family, rec] of Object.entries(item.families || {})) {
      familyEvidence[family] ||= { attempted: 0, correct: 0 };
      familyEvidence[family].attempted += rec.attempted || 0;
      familyEvidence[family].correct += rec.attemptedCorrect || 0;
    }
    for (const key of DIAGNOSTIC_KEYS) {
      diagEvidence[key] += item.diagnostics?.[key] || 0;
    }
  }

  const depth = dims.relationalDepth;
  const availableFamilies = depth >= 4
    ? ['gate', 'inhibitor', 'switch', 'feedback', 'hierarchy', 'migration', 'morph']
    : depth === 3
      ? ['gate', 'inhibitor', 'switch', 'migration', 'morph']
      : depth === 2
        ? ['reversal']
        : [];
  const weakFamilies = availableFamilies
    .filter(f => familyEvidence[f]?.attempted >= 6 && familyEvidence[f].correct / familyEvidence[f].attempted < 0.8)
    .sort((a, b) => (familyEvidence[a].correct / familyEvidence[a].attempted) - (familyEvidence[b].correct / familyEvidence[b].attempted));
  const focusFamily = weakFamilies[0] || null;

  const patternRank = [
    { key: 'omission', label: 'Time pressure / missed responses', dimension: 'pace', advice: 'Try adding 2–3 seconds per trial so observation is not rushed.' },
    { key: 'blocked', label: 'Boundary availability misreads', dimension: 'relationalBreadth', advice: 'Watch live reservoir trends before selecting a send that may empty or fill.' },
    { key: 'memoryLure', label: 'Current-cue interference (memory lure)', dimension: 'temporalMemory', advice: 'Keep N steady while separating the live morph from the returning N-back echo.' },
    { key: 'orderConfusion', label: 'Early vs. late temporal order confusion', dimension: 'relationalBreadth', advice: 'Track which channel peaks early (26%) versus late (74%) rather than only the ending.' },
    { key: 'endpointShortcut', label: 'Late-frame / snapshot reading', dimension: 'relationalBreadth', advice: 'Mid-trial flow order changes the balance even when opening and closing look similar.' },
    { key: 'myopic', label: 'Short-horizon (greedy) choices', dimension: 'planningHorizon', advice: 'Practice comparing intermediate states across 2–3 pulses before committing.' },
    { key: 'higherOrderMiss', label: 'Missed gates, inhibitors, feedback, or meta-rules', dimension: 'relationalDepth', advice: 'Focus practice on conditional and higher-order controller interactions.' },
    { key: 'strategyPersistence', label: 'Persisting with a prior move after rules shifted', dimension: 'strategicFlexibility', advice: 'Re-evaluate freshly after each reversal or echo modifier rather than repeating.' },
    { key: 'competingGoals', label: 'Competing dual-target or reserve trade-offs', dimension: 'uncertaintyManagement', advice: 'Balance conserved charge across target reservoirs and ongoing reserves together.' },
  ]
    .map(item => ({ ...item, count: diagEvidence[item.key] }))
    .filter(item => item.count >= 2)
    .sort((a, b) => b.count - a.count);

  const primaryPattern = patternRank[0] || null;
  const recentAcc = totalScored >= 10 ? totalHits / totalScored : null;

  const suggestedDimensions = { ...dims };
  if (recentAcc !== null && recentAcc >= 0.8 && !primaryPattern) {
    if (dims.relationalDepth < 4) suggestedDimensions.relationalDepth = dims.relationalDepth + 1;
    else if (dims.planningHorizon < 4) suggestedDimensions.planningHorizon = dims.planningHorizon + 1;
    else if (dims.strategicFlexibility < 3) suggestedDimensions.strategicFlexibility = dims.strategicFlexibility + 1;
    else if (dims.uncertaintyManagement < 3) suggestedDimensions.uncertaintyManagement = dims.uncertaintyManagement + 1;
  }

  return {
    sessionsAnalyzed: valid.length,
    totalScored,
    recentAccuracy: recentAcc === null ? null : Math.round(recentAcc * 1000) / 10,
    focusFamily,
    focusEvidence: focusFamily ? familyEvidence[focusFamily] : null,
    primaryPattern,
    patterns: patternRank.slice(0, 4),
    familyEvidence,
    currentDimensions: dims,
    suggestedDimensions,
  };
}

/** Only canonical inputs are saved: worlds, generated goals, and scores are replayed. */
export function serializeSession(session) {
  if (!session || session.version !== SESSION_VERSION) return null;
  const payload = {
    version: SESSION_VERSION, seed: session.seed, settings: session.settings,
    guided: session.guided, phase: session.phase, index: session.index,
    remainingMs: session.remainingMs, selected: session.selected, assisted: session.assisted,
    endedEarly: session.phase === 'results' && !session.completed,
    endedRemainingMs: session.endedRemainingMs,
    history: session.history.map(record => ({ action: record.action, assisted: record.assisted, reason: record.reason })),
  };
  if (session.dimensions) {
    const defaults = normalizeDimensions(null, session.settings);
    const hasCustom = Object.keys(defaults).some(k => session.dimensions[k] !== defaults[k]);
    if (hasCustom) payload.dimensions = { ...session.dimensions };
  }
  if (session.allowStabilize || session.overlapping || session.constraints || session.strictObjective) {
    payload.modes = {
      allowStabilize: session.allowStabilize,
      overlapping: session.overlapping,
      constraints: session.constraints,
      strictObjective: session.strictObjective,
    };
  }
  return JSON.stringify(payload);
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
    const modes = saved.modes && typeof saved.modes === 'object' ? {
      allowStabilize: saved.modes.allowStabilize === true,
      overlapping: saved.modes.overlapping === true,
      constraints: saved.modes.constraints === true,
      strictObjective: saved.modes.strictObjective === true,
    } : {};
    if (saved.selected !== null && !validAction(saved.selected, Boolean(modes.allowStabilize))) return null;
    if (typeof saved.assisted !== 'boolean' || !Number.isFinite(saved.remainingMs)) return null;
    if (saved.phase === 'running' && (saved.index >= normalized.trials || saved.remainingMs <= 0 || saved.remainingMs > normalized.seconds * 1000 || saved.endedEarly)) return null;
    if (saved.phase === 'results' && (saved.remainingMs !== 0 || saved.selected !== null || (!saved.endedEarly && saved.index !== normalized.trials))) return null;
    if (saved.endedEarly && (!Number.isFinite(saved.endedRemainingMs) || saved.endedRemainingMs <= 0 || saved.endedRemainingMs > normalized.seconds * 1000 || saved.index >= normalized.trials)) return null;
    if (!saved.endedEarly && saved.endedRemainingMs !== null) return null;
    const dims = saved.dimensions ? normalizeDimensions(saved.dimensions, normalized) : null;
    const session = createSession(normalized, saved.seed, { guided: saved.guided, dimensions: dims, ...modes });
    for (const record of saved.history) {
      if (!record || typeof record.assisted !== 'boolean' || (record.action !== null && !validAction(record.action, Boolean(modes.allowStabilize)))) return null;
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

export { explainContrast } from './engine.mjs?v=field5';
