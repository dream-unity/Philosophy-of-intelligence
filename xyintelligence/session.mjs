import { generateMission, simulatePlan } from './engine.mjs';

export const SESSION_VERSION = 1;
export const FEEDBACK_SECONDS = 6;
export const DEFAULT_SETTINGS = Object.freeze({
  n: 1,
  level: 1,
  trials: 12,
  studySeconds: 12,
  planSeconds: 45,
  autoAdvance: true,
  sound: true,
  volume: 45,
  adaptive: true,
});

const ACTIVE_PHASES = new Set(['study', 'plan', 'feedback']);
const PHASES = new Set([...ACTIVE_PHASES, 'results']);
const REASONS = new Set(['submit', 'timeout', 'skip']);
const missions = new WeakMap();

function boundedInteger(value, fallback, min, max) {
  if (value === null || value === '' || typeof value === 'boolean') return fallback;
  const number = Number(value);
  return Number.isFinite(number) ? Math.min(max, Math.max(min, Math.round(number))) : fallback;
}

function booleanSetting(value, fallback) {
  return typeof value === 'boolean' ? value : fallback;
}

export function normalizeSettings(input = {}) {
  const values = input && typeof input === 'object' && !Array.isArray(input) ? input : {};
  return {
    n: boundedInteger(values.n, DEFAULT_SETTINGS.n, 1, 5),
    level: boundedInteger(values.level, DEFAULT_SETTINGS.level, 1, 4),
    trials: boundedInteger(values.trials, DEFAULT_SETTINGS.trials, 6, 60),
    studySeconds: boundedInteger(values.studySeconds, DEFAULT_SETTINGS.studySeconds, 6, 60),
    planSeconds: boundedInteger(values.planSeconds, DEFAULT_SETTINGS.planSeconds, 0, 180),
    autoAdvance: booleanSetting(values.autoAdvance, DEFAULT_SETTINGS.autoAdvance),
    sound: booleanSetting(values.sound, DEFAULT_SETTINGS.sound),
    volume: boundedInteger(values.volume, DEFAULT_SETTINGS.volume, 0, 100),
    adaptive: booleanSetting(values.adaptive, DEFAULT_SETTINGS.adaptive),
  };
}

function seedNumber(seed) {
  if (typeof seed === 'number' && Number.isFinite(seed)) return seed >>> 0;
  const text = String(seed ?? Date.now());
  let hash = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    hash = Math.imul(hash ^ text.charCodeAt(i), 16777619);
  }
  return hash >>> 0;
}

// Each briefing has a stable independent seed. Looking at, reviewing, or
// restoring a mission cannot advance a mutable random-number stream.
function briefingSeed(seed, index) {
  let value = (seed ^ Math.imul(index + 1, 0x9e3779b9)) >>> 0;
  value ^= value >>> 16;
  value = Math.imul(value, 0x85ebca6b);
  value ^= value >>> 13;
  value = Math.imul(value, 0xc2b2ae35);
  value ^= value >>> 16;
  return value >>> 0;
}

export function missionAt(session, briefingIndex) {
  if (!session || !Number.isInteger(briefingIndex) || briefingIndex < 0
    || briefingIndex >= session.settings.n + session.settings.trials) return null;
  let cache = missions.get(session);
  if (!cache) {
    cache = new Map();
    missions.set(session, cache);
  }
  if (!cache.has(briefingIndex)) {
    cache.set(briefingIndex, generateMission(briefingSeed(session.seed, briefingIndex), session.settings.level));
  }
  return cache.get(briefingIndex);
}

export function currentBriefing(session) {
  return missionAt(session, session?.index);
}

export function currentMission(session) {
  if (!session || session.index < session.settings.n) return null;
  return missionAt(session, session.index - session.settings.n);
}

export function phaseDurationMs(session, phase = session.phase) {
  if (phase === 'study') return session.settings.studySeconds * 1000;
  if (phase === 'plan') return session.settings.planSeconds === 0 ? null : session.settings.planSeconds * 1000;
  if (phase === 'feedback') return FEEDBACK_SECONDS * 1000;
  return 0;
}

export function createSession(settings = {}, seed) {
  const session = {
    version: SESSION_VERSION,
    settings: normalizeSettings(settings),
    seed: seedNumber(seed),
    phase: 'study',
    paused: false,
    index: 0,
    plan: [],
    history: [],
    remainingMs: 0,
    assisted: false,
    completed: false,
    lastResult: null,
  };
  session.remainingMs = phaseDurationMs(session);
  return session;
}

function startStudy(session) {
  session.phase = 'study';
  session.plan = [];
  session.assisted = false;
  session.lastResult = null;
  session.remainingMs = phaseDurationMs(session);
}

function finish(session) {
  session.phase = 'results';
  session.paused = false;
  session.remainingMs = 0;
  session.completed = session.history.length === session.settings.trials;
  session.lastResult = session.history.at(-1) || null;
}

/** Advance a briefing or feedback page. A planning phase requires submission. */
export function advance(session) {
  if (!session || session.paused) return false;
  if (session.phase === 'study') {
    if (session.index < session.settings.n) {
      session.index += 1;
      startStudy(session);
    } else {
      session.phase = 'plan';
      session.plan = [];
      session.assisted = false;
      session.remainingMs = phaseDurationMs(session);
    }
    return true;
  }
  if (session.phase === 'feedback') {
    if (session.history.length >= session.settings.trials) finish(session);
    else {
      session.index += 1;
      startStudy(session);
    }
    return true;
  }
  return false;
}

export function queueAction(session, node) {
  if (!session || session.phase !== 'plan' || session.paused || !Number.isInteger(node)) return false;
  const mission = currentMission(session);
  if (!mission || !mission.nodes.includes(node) || session.plan.length >= mission.budget) return false;
  // Do not evaluate an action here: the player commits a complete mental plan
  // before the game reveals whether its prerequisites were satisfied.
  session.plan.push(node);
  return true;
}

export function undo(session) {
  if (!session || session.phase !== 'plan' || session.paused || session.plan.length === 0) return false;
  session.plan.pop();
  return true;
}

export function clearPlan(session) {
  if (!session || session.phase !== 'plan' || session.paused || session.plan.length === 0) return false;
  session.plan = [];
  return true;
}

function gradeRecord(session, data) {
  const targetIndex = data.index - session.settings.n;
  const mission = missionAt(session, targetIndex);
  const plan = [...data.plan];
  const result = simulatePlan(mission, plan);
  const success = result.success === true;
  const optimal = success && (typeof result.optimal === 'boolean'
    ? result.optimal : plan.length === mission.solution.length);
  return {
    trial: targetIndex + 1,
    index: data.index,
    briefingIndex: targetIndex,
    targetIndex,
    plan,
    assisted: data.assisted === true,
    reason: REASONS.has(data.reason) ? data.reason : 'submit',
    result,
    success,
    optimal,
  };
}

export function submitPlan(session, { reason = 'submit' } = {}) {
  if (!session || session.phase !== 'plan' || session.paused) return false;
  const record = gradeRecord(session, {
    index: session.index,
    plan: session.plan,
    assisted: session.assisted,
    reason,
  });
  session.history.push(record);
  session.lastResult = record;
  session.phase = 'feedback';
  session.remainingMs = phaseDurationMs(session);
  return true;
}

/**
 * Elapse the active phase's clock. Return true only on a phase/index change.
 * One call advances at most one phase; hidden tabs are paused by the UI.
 */
export function tick(session, deltaMs) {
  if (!session || session.paused || !session.settings.autoAdvance || !ACTIVE_PHASES.has(session.phase)
    || session.remainingMs === null || !Number.isFinite(deltaMs) || deltaMs < 0) return false;
  session.remainingMs = Math.max(0, session.remainingMs - deltaMs);
  if (session.remainingMs > 0) return false;
  return session.phase === 'plan' ? submitPlan(session, { reason: 'timeout' }) : advance(session);
}

export function pauseSession(session) {
  if (!session || !ACTIVE_PHASES.has(session.phase) || session.paused) return false;
  session.paused = true;
  return true;
}

export function resumeSession(session) {
  if (!session || !ACTIVE_PHASES.has(session.phase) || !session.paused) return false;
  session.paused = false;
  return true;
}

/** End without grading an unfinished mission. Completed responses are retained. */
export function endSession(session) {
  if (!session || session.phase === 'results') return false;
  finish(session);
  return true;
}

export function summarize(session) {
  const history = session?.history || [];
  const settings = session?.settings || DEFAULT_SETTINGS;
  const total = history.length;
  const valid = history.filter(record => record.success).length;
  const hits = history.filter(record => record.success && !record.assisted).length;
  const assisted = history.filter(record => record.assisted).length;
  const optimal = history.filter(record => record.optimal && !record.assisted).length;
  const accuracy = total ? Math.round(100 * hits / total) : 0;
  const completed = Boolean(session?.completed && total === settings.trials);
  let nextN = settings.n;
  let adjustment = !completed ? 'incomplete' : !settings.adaptive ? 'off' : 'same';
  if (completed && settings.adaptive) {
    if (accuracy >= 75) nextN = Math.min(5, settings.n + 1);
    else if (accuracy < 35) nextN = Math.max(1, settings.n - 1);
    if (nextN > settings.n) adjustment = 'up';
    if (nextN < settings.n) adjustment = 'down';
  }
  return {
    total,
    expected: settings.trials,
    hits,
    valid,
    assisted,
    assistedSuccess: history.filter(record => record.assisted && record.success).length,
    optimal,
    misses: total - hits,
    timeouts: history.filter(record => record.reason === 'timeout').length,
    accuracy,
    validRate: total ? Math.round(100 * valid / total) : 0,
    completed,
    n: settings.n,
    nextN,
    adjustment,
  };
}

export function serializeSession(session) {
  return JSON.stringify({
    version: SESSION_VERSION,
    settings: { ...session.settings },
    seed: session.seed,
    phase: session.phase,
    index: session.index,
    paused: session.paused,
    remainingMs: session.remainingMs,
    assisted: session.assisted,
    plan: [...session.plan],
    history: session.history.map(({ index, plan, assisted, reason }) => ({
      index, plan: [...plan], assisted, reason,
    })),
  });
}

function validPlan(plan, mission) {
  return Boolean(mission && Array.isArray(plan) && plan.length <= mission.budget
    && plan.every(node => Number.isInteger(node) && mission.nodes.includes(node)));
}

function samePlan(a, b) {
  return a.length === b.length && a.every((node, index) => node === b[index]);
}

/** Restore canonical seed/inputs, recompute outcomes, and pause active play. */
export function restoreSession(raw) {
  try {
    if (typeof raw === 'string' && raw.length > 100000) return null;
    const saved = typeof raw === 'string' ? JSON.parse(raw) : raw;
    if (!saved || typeof saved !== 'object' || Array.isArray(saved) || saved.version !== SESSION_VERSION
      || !PHASES.has(saved.phase) || !saved.settings || typeof saved.settings !== 'object'
      || !Number.isInteger(saved.seed) || saved.seed < 0 || saved.seed > 0xffffffff
      || typeof saved.assisted !== 'boolean' || typeof saved.paused !== 'boolean'
      || !Array.isArray(saved.history) || !Array.isArray(saved.plan)) return null;

    const settings = normalizeSettings(saved.settings);
    // A changed or malformed lag must never silently select another memory.
    if (Object.keys(DEFAULT_SETTINGS).some(key => saved.settings[key] !== settings[key])) return null;
    if (!Number.isInteger(saved.index) || saved.index < 0 || saved.index >= settings.n + settings.trials
      || saved.history.length > settings.trials) return null;

    const expectedPast = Math.max(0, saved.index - settings.n);
    if (saved.phase === 'study' && saved.history.length !== expectedPast) return null;
    if (saved.phase === 'plan' && (saved.index < settings.n || saved.history.length !== expectedPast)) return null;
    if (saved.phase === 'feedback' && (saved.index < settings.n || saved.history.length !== expectedPast + 1)) return null;
    if (saved.phase === 'results' && ![expectedPast, ...(saved.index >= settings.n ? [expectedPast + 1] : [])].includes(saved.history.length)) return null;
    if (['study', 'plan'].includes(saved.phase) && saved.history.length === settings.trials) return null;

    const session = createSession(settings, saved.seed);
    session.index = saved.index;
    session.phase = saved.phase;
    session.assisted = saved.assisted;
    const duration = phaseDurationMs(session);
    if (duration === null ? saved.remainingMs !== null
      : !Number.isFinite(saved.remainingMs) || saved.remainingMs < 0 || saved.remainingMs > duration) return null;
    session.remainingMs = saved.remainingMs;

    for (let i = 0; i < saved.history.length; i += 1) {
      const record = saved.history[i];
      if (!record || record.index !== i + settings.n || typeof record.assisted !== 'boolean'
        || !REASONS.has(record.reason) || !validPlan(record.plan, missionAt(session, i))) return null;
      session.history.push(gradeRecord(session, record));
    }

    if (session.phase === 'study') {
      if (saved.plan.length || saved.assisted) return null;
    } else if (session.index < settings.n) {
      if (saved.plan.length || saved.assisted) return null;
    } else if (!validPlan(saved.plan, currentMission(session))) return null;

    session.plan = [...saved.plan];
    if (session.phase === 'feedback') {
      const previous = session.history.at(-1);
      if (!previous || !samePlan(previous.plan, session.plan) || previous.assisted !== session.assisted) return null;
    }
    session.lastResult = ['feedback', 'results'].includes(session.phase) ? session.history.at(-1) || null : null;
    session.completed = session.phase === 'results' && session.history.length === settings.trials;
    session.paused = session.phase !== 'results';
    return session;
  } catch {
    return null;
  }
}
