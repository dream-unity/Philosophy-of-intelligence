(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SelfLociLearning = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const STORAGE_KEY = 'self-of-loci-learning-v1';
  const PRESENTATIONS = Object.freeze(['studio', 'focused', 'minimal']);
  const FOCUS_MODES = Object.freeze(['paired', 'cycle', 'manual']);
  const CUE_PACES = Object.freeze([1, 2, 3]);
  const VOICE_MODES = Object.freeze(['off', 'stages', 'all']);
  const VOICE_NAMES = Object.freeze(['Kore', 'Zephyr', 'Charon', 'Puck']);
  const ENTRY_KINDS = Object.freeze(['event', 'procedure', 'rehearsal']);
  const CERTAINTIES = Object.freeze(['', 'clear', 'partial', 'uncertain']);
  const ACTION_STATUSES = Object.freeze(['planned', 'helped', 'adjusted', 'skipped']);
  const REVIEW_OUTCOMES = Object.freeze(['', 'recalled', 'partial', 'revealed']);

  // Gentle spacing schedule in days. Framed as a starting structure for
  // autobiographical recall rather than a rigid clinical prescription.
  const INTERVAL_STEPS = Object.freeze([1, 3, 7, 14, 30, 60]);
  const MS_PER_DAY = 86400000;

  const MASTERY_STAGES = Object.freeze(['A', 'B', 'C', 'D', 'E']);
  const IDENTITY_AREAS = Object.freeze(['', 'agency', 'connection', 'self-respect', 'repair', 'curiosity', 'enjoyment', 'cbt', 'drill']);
  const STAGE_TAGS = Object.freeze(['', 'A', 'B', 'C', 'D', 'E', 'cbt']);

  const LIMITS = Object.freeze({
    purpose: 240,
    doorSymbol: 40,
    dateLabel: 80,
    feelingThen: 400,
    uncertainty: 600,
    history: 40,
    actionLog: 40,
    outcomeNote: 1000,
    storedCharacters: 4000000
  });

  const DEFAULT_PREFERENCES = Object.freeze({
    presentation: 'studio',
    focusMode: 'paired',
    masteryStage: 'A',
    cuePace: 1,
    ambientVolume: 0.75,
    stageChime: true,
    voice: 'off',
    voiceRate: 0.9,
    voiceName: 'Kore'
  });

  // Authored correspondence between each course stage and the Signal quality
  // (0..13) that best supports its mental task. Each entry lists an ordered
  // preference chain so simpler shapes (e.g. Circle or Square) gracefully
  // receive the closest available cumulative dimension.
  const STAGE_FOCUS_MAP = Object.freeze({
    // Build and encode: arrive, place, route, moment, encode, recall, carry
    arrive: Object.freeze({
      targets: Object.freeze([0]),
      note: 'Paired with Awareness: orient to the present before imagining a place.'
    }),
    place: Object.freeze({
      targets: Object.freeze([1, 0]),
      note: 'Paired with Attention: settle on one clear entrance and recognisable feature.'
    }),
    route: Object.freeze({
      targets: Object.freeze([2, 1, 0]),
      note: 'Paired with Location and boundary: give each stop a distinct place in order.'
    }),
    moment: Object.freeze({
      targets: Object.freeze([8, 4, 3, 0]),
      note: 'Paired with Felt tone / Quality: allow whatever feeling accompanies the event.'
    }),
    encode: Object.freeze({
      targets: Object.freeze([11, 10, 3, 2, 0]),
      note: 'Paired with Meaning / Quality: connect the symbol, event and present meaning.'
    }),
    recall: Object.freeze({
      targets: Object.freeze([12, 1, 0]),
      note: 'Paired with Confidence and uncertainty: test what returns before checking notes.'
    }),
    carry: Object.freeze({
      targets: Object.freeze([13, 9, 7, 3, 0]),
      note: 'Paired with Responsiveness: choose one realistic step to try outside this session.'
    }),

    // Recall and use: arrive, tour, context, use
    tour: Object.freeze({
      targets: Object.freeze([2, 1, 0]),
      note: 'Paired with Location and boundary: walk each stop in order before revealing notes.'
    }),
    context: Object.freeze({
      targets: Object.freeze([11, 12, 3, 0]),
      note: 'Paired with Meaning: notice how the memory fits alongside what is happening now.'
    }),
    use: Object.freeze({
      targets: Object.freeze([13, 9, 3, 0]),
      note: 'Paired with Responsiveness: select a practical next response and observe its result.'
    }),

    // Observe and allow: arrive, notice, allow, respond
    notice: Object.freeze({
      targets: Object.freeze([4, 3, 1, 0]),
      note: 'Paired with Intensity / Quality: notice sensations and feelings directly as they are.'
    }),
    allow: Object.freeze({
      targets: Object.freeze([6, 5, 3, 0]),
      note: 'Paired with Movement / Time: watch experience shift without forcing or clinging.'
    }),
    respond: Object.freeze({
      targets: Object.freeze([13, 9, 7, 0]),
      note: 'Paired with Responsiveness: choose a measured response without self-criticism.'
    }),

    // Examine a thought: situation, feelings, thought, support, limits, balanced, action
    situation: Object.freeze({
      targets: Object.freeze([2, 1, 0]),
      note: 'Paired with Location and boundary: separate observable facts from interpretation.'
    }),
    feelings: Object.freeze({
      targets: Object.freeze([8, 4, 3, 0]),
      note: 'Paired with Felt tone: name the emotion and where it appears in the body.'
    }),
    thought: Object.freeze({
      targets: Object.freeze([11, 3, 1, 0]),
      note: 'Paired with Meaning: state the conclusion your mind drew in plain words.'
    }),
    support: Object.freeze({
      targets: Object.freeze([12, 10, 1, 0]),
      note: 'Paired with Confidence and uncertainty: examine what evidence supports the thought.'
    }),
    limits: Object.freeze({
      targets: Object.freeze([12, 7, 1, 0]),
      note: 'Paired with Confidence and uncertainty: check what contradicts it or remains unknown.'
    }),
    balanced: Object.freeze({
      targets: Object.freeze([10, 11, 3, 0]),
      note: 'Paired with Coherence: form a proportionate interpretation that fits the evidence.'
    }),
    action: Object.freeze({
      targets: Object.freeze([13, 9, 7, 0]),
      note: 'Paired with Responsiveness: decide on one small test or realistic step forward.'
    })
  });

  function isRecord(value) {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
  }

  function own(value, key) {
    if (!isRecord(value)) return undefined;
    const descriptor = Object.getOwnPropertyDescriptor(value, key);
    return descriptor && Object.prototype.hasOwnProperty.call(descriptor, 'value') ? descriptor.value : undefined;
  }

  function cleanText(value, limit) {
    if (typeof value !== 'string') return '';
    return value.slice(0, limit).replace(/\r\n?/g, '\n').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '');
  }

  function validIso(value) {
    if (typeof value !== 'string' || value.length > 64) return null;
    const parsed = Date.parse(value);
    return Number.isFinite(parsed) ? new Date(parsed).toISOString() : null;
  }

  function boundedNumber(value, fallback, min, max, integer) {
    const candidate = typeof value === 'number' ? value :
      typeof value === 'string' && value.trim() ? Number(value) : NaN;
    if (!Number.isFinite(candidate)) return fallback;
    const clamped = Math.min(max, Math.max(min, candidate));
    return integer ? Math.floor(clamped) : clamped;
  }

  function choice(value, list, fallback) {
    return list.includes(value) ? value : fallback;
  }

  function createStopMeta() {
    return {
      kind: 'event',
      identityArea: '',
      feelingThen: '',
      eventDate: '',
      certainty: '',
      uncertaintyNote: '',
      meaningHistory: [],
      actionLog: [],
      review: {
        attempts: 0,
        recalled: 0,
        partial: 0,
        revealed: 0,
        streak: 0,
        intervalDays: 0,
        lastOutcome: '',
        lastReviewedAt: null,
        nextDueAt: null
      }
    };
  }

  function createPalaceMeta() {
    return {
      purpose: '',
      doorSymbol: '',
      stageTag: '',
      routeChecks: 0,
      lastRouteCheckAt: null
    };
  }

  function normalizeReview(input) {
    if (!isRecord(input)) return createStopMeta().review;
    return {
      attempts: boundedNumber(own(input, 'attempts'), 0, 0, 100000, true),
      recalled: boundedNumber(own(input, 'recalled'), 0, 0, 100000, true),
      partial: boundedNumber(own(input, 'partial'), 0, 0, 100000, true),
      revealed: boundedNumber(own(input, 'revealed'), 0, 0, 100000, true),
      streak: boundedNumber(own(input, 'streak'), 0, 0, 1000, true),
      intervalDays: boundedNumber(own(input, 'intervalDays'), 0, 0, 365, true),
      lastOutcome: choice(own(input, 'lastOutcome'), REVIEW_OUTCOMES, ''),
      lastReviewedAt: validIso(own(input, 'lastReviewedAt')),
      nextDueAt: validIso(own(input, 'nextDueAt'))
    };
  }

  function normalizeMeaningHistory(input) {
    if (!Array.isArray(input)) return [];
    const list = [];
    for (const item of input) {
      if (list.length >= LIMITS.history) break;
      if (!isRecord(item)) continue;
      const text = cleanText(own(item, 'text'), 4000).trim();
      if (!text) continue;
      list.push({
        text,
        recordedAt: validIso(own(item, 'recordedAt')) || new Date(0).toISOString()
      });
    }
    return list;
  }

  function normalizeActionLog(input) {
    if (!Array.isArray(input)) return [];
    const list = [];
    for (const item of input) {
      if (list.length >= LIMITS.actionLog) break;
      if (!isRecord(item)) continue;
      const action = cleanText(own(item, 'action'), 4000).trim();
      const outcome = cleanText(own(item, 'outcome'), LIMITS.outcomeNote).trim();
      if (!action && !outcome) continue;
      list.push({
        action,
        outcome,
        status: choice(own(item, 'status'), ACTION_STATUSES, 'planned'),
        triedAt: validIso(own(item, 'triedAt')) || new Date(0).toISOString()
      });
    }
    return list;
  }

  function normalizeStopMeta(input) {
    if (!isRecord(input)) return createStopMeta();
    return {
      kind: choice(own(input, 'kind'), ENTRY_KINDS, 'event'),
      identityArea: choice(own(input, 'identityArea'), IDENTITY_AREAS, ''),
      feelingThen: cleanText(own(input, 'feelingThen'), LIMITS.feelingThen).trim(),
      eventDate: cleanText(own(input, 'eventDate'), LIMITS.dateLabel).trim(),
      certainty: choice(own(input, 'certainty'), CERTAINTIES, ''),
      uncertaintyNote: cleanText(own(input, 'uncertaintyNote'), LIMITS.uncertainty).trim(),
      meaningHistory: normalizeMeaningHistory(own(input, 'meaningHistory')),
      actionLog: normalizeActionLog(own(input, 'actionLog')),
      review: normalizeReview(own(input, 'review'))
    };
  }

  function normalizePalaceMeta(input) {
    if (!isRecord(input)) return createPalaceMeta();
    return {
      purpose: cleanText(own(input, 'purpose'), LIMITS.purpose).trim(),
      doorSymbol: cleanText(own(input, 'doorSymbol'), LIMITS.doorSymbol).trim(),
      stageTag: choice(own(input, 'stageTag'), STAGE_TAGS, ''),
      routeChecks: boundedNumber(own(input, 'routeChecks'), 0, 0, 10000, true),
      lastRouteCheckAt: validIso(own(input, 'lastRouteCheckAt'))
    };
  }

  function normalizePreferences(input) {
    const raw = isRecord(input) ? input : {};
    const voiceVal = own(raw, 'voice');
    const paceVal = boundedNumber(own(raw, 'cuePace'), DEFAULT_PREFERENCES.cuePace, 1, 3, true);
    return {
      presentation: choice(own(raw, 'presentation'), PRESENTATIONS, DEFAULT_PREFERENCES.presentation),
      focusMode: choice(own(raw, 'focusMode'), FOCUS_MODES, DEFAULT_PREFERENCES.focusMode),
      masteryStage: choice(own(raw, 'masteryStage'), MASTERY_STAGES, DEFAULT_PREFERENCES.masteryStage),
      cuePace: choice(paceVal, CUE_PACES, DEFAULT_PREFERENCES.cuePace),
      ambientVolume: boundedNumber(own(raw, 'ambientVolume'), DEFAULT_PREFERENCES.ambientVolume, 0, 1.5, false),
      stageChime: typeof own(raw, 'stageChime') === 'boolean' ? own(raw, 'stageChime') : DEFAULT_PREFERENCES.stageChime,
      voice: choice(voiceVal, VOICE_MODES, DEFAULT_PREFERENCES.voice),
      voiceRate: boundedNumber(own(raw, 'voiceRate'), DEFAULT_PREFERENCES.voiceRate, 0.75, 1.15, false),
      voiceName: choice(own(raw, 'voiceName'), VOICE_NAMES, DEFAULT_PREFERENCES.voiceName)
    };
  }

  function createPracticeState() {
    return {
      version: 1,
      preferences: { ...DEFAULT_PREFERENCES },
      palaces: {},
      stops: {}
    };
  }

  function normalizePracticeState(input, coreState) {
    const base = createPracticeState();
    if (!isRecord(input)) return base;
    base.preferences = normalizePreferences(own(input, 'preferences'));
    const validPalaceIds = coreState && Array.isArray(coreState.palaces)
      ? new Set(coreState.palaces.map(p => p && p.id).filter(Boolean))
      : null;
    const validStopIds = coreState && Array.isArray(coreState.palaces)
      ? new Set(coreState.palaces.flatMap(p => (p && Array.isArray(p.stops) ? p.stops.map(s => s && s.id) : [])).filter(Boolean))
      : null;

    const rawPalaces = own(input, 'palaces');
    if (isRecord(rawPalaces)) {
      for (const key of Object.keys(rawPalaces)) {
        if (validPalaceIds && !validPalaceIds.has(key)) continue;
        if (!/^[A-Za-z0-9_-]{1,80}$/.test(key)) continue;
        base.palaces[key] = normalizePalaceMeta(own(rawPalaces, key));
      }
    }
    const rawStops = own(input, 'stops');
    if (isRecord(rawStops)) {
      for (const key of Object.keys(rawStops)) {
        if (validStopIds && !validStopIds.has(key)) continue;
        if (!/^[A-Za-z0-9_-]{1,80}$/.test(key)) continue;
        base.stops[key] = normalizeStopMeta(own(rawStops, key));
      }
    }
    return base;
  }

  function readPractice(storage, coreState) {
    try {
      if (!storage || typeof storage.getItem !== 'function') return createPracticeState();
      const raw = storage.getItem(STORAGE_KEY);
      if (typeof raw !== 'string' || !raw || raw.length > LIMITS.storedCharacters) return createPracticeState();
      const parsed = JSON.parse(raw);
      return normalizePracticeState(parsed, coreState);
    } catch (_) {
      return createPracticeState();
    }
  }

  function writePractice(storage, practice, coreState) {
    try {
      if (!storage || typeof storage.setItem !== 'function') return { ok: false };
      const normalized = normalizePracticeState(practice, coreState);
      const serialized = JSON.stringify(normalized);
      if (serialized.length > LIMITS.storedCharacters) return { ok: false };
      storage.setItem(STORAGE_KEY, serialized);
      return { ok: true };
    } catch (_) {
      return { ok: false };
    }
  }

  function ensureStopMeta(practice, stopId) {
    if (!practice.stops[stopId]) practice.stops[stopId] = createStopMeta();
    return practice.stops[stopId];
  }

  function ensurePalaceMeta(practice, palaceId) {
    if (!practice.palaces[palaceId]) practice.palaces[palaceId] = createPalaceMeta();
    return practice.palaces[palaceId];
  }

  function hasStopContent(stop) {
    if (!stop) return false;
    return ['cue', 'event', 'meaning', 'action'].some(k => typeof stop[k] === 'string' && stop[k].trim().length > 0);
  }

  // Record a delayed-recall self-assessment and compute the next gentle spacing interval.
  function recordRecallOutcome(meta, outcome, nowInput) {
    const validOutcome = choice(outcome, ['recalled', 'partial', 'revealed'], 'revealed');
    const nowMs = nowInput ? Date.parse(nowInput) : Date.now();
    const safeNow = Number.isFinite(nowMs) ? nowMs : Date.now();
    const nowIso = new Date(safeNow).toISOString();
    const current = normalizeReview(meta && meta.review);

    const next = {
      ...current,
      attempts: current.attempts + 1,
      lastOutcome: validOutcome,
      lastReviewedAt: nowIso
    };

    if (validOutcome === 'recalled') {
      next.recalled += 1;
      next.streak += 1;
      const stepIndex = Math.min(INTERVAL_STEPS.length - 1, Math.max(0, next.streak - 1));
      next.intervalDays = INTERVAL_STEPS[stepIndex];
    } else if (validOutcome === 'partial') {
      next.partial += 1;
      next.streak = Math.max(0, next.streak - 1);
      next.intervalDays = current.intervalDays >= 3 ? 2 : 1;
    } else {
      next.revealed += 1;
      next.streak = 0;
      next.intervalDays = 1;
    }

    next.nextDueAt = new Date(safeNow + next.intervalDays * MS_PER_DAY).toISOString();
    return {
      ...normalizeStopMeta(meta),
      review: next
    };
  }

  function describeDueState(review, nowInput) {
    const r = normalizeReview(review);
    const nowMs = nowInput ? Date.parse(nowInput) : Date.now();
    const safeNow = Number.isFinite(nowMs) ? nowMs : Date.now();

    if (!r.attempts || !r.nextDueAt) {
      return { isDue: true, daysDelta: 0, label: 'Ready for first recall', urgency: 1 };
    }
    const dueMs = Date.parse(r.nextDueAt);
    const diffDays = Math.floor((dueMs - safeNow) / MS_PER_DAY);
    if (dueMs <= safeNow) {
      const overdue = Math.max(0, Math.floor((safeNow - dueMs) / MS_PER_DAY));
      return {
        isDue: true,
        daysDelta: -overdue,
        label: overdue === 0 ? 'Due today' : 'Due (' + overdue + (overdue === 1 ? ' day' : ' days') + ' ago)',
        urgency: 2 + overdue
      };
    }
    const daysUntil = Math.max(1, Math.ceil((dueMs - safeNow) / MS_PER_DAY));
    return {
      isDue: false,
      daysDelta: daysUntil,
      label: 'Next recall in ' + daysUntil + (daysUntil === 1 ? ' day' : ' days'),
      urgency: -daysUntil
    };
  }

  function getDueStops(palaces, practice, nowInput) {
    if (!Array.isArray(palaces)) return [];
    const stopsMap = (practice && practice.stops) || {};
    const items = [];
    palaces.forEach((palace, palaceIndex) => {
      if (!palace || !Array.isArray(palace.stops)) return;
      palace.stops.forEach((stop, stopIndex) => {
        if (!hasStopContent(stop)) return;
        const meta = normalizeStopMeta(stopsMap[stop.id]);
        const due = describeDueState(meta.review, nowInput);
        if (due.isDue) {
          items.push({
            palaceId: palace.id,
            palaceName: palace.name,
            palaceIndex,
            stopId: stop.id,
            stopName: stop.name,
            stopIndex,
            due,
            review: meta.review
          });
        }
      });
    });
    return items.sort((a, b) => b.due.urgency - a.due.urgency || a.palaceIndex - b.palaceIndex || a.stopIndex - b.stopIndex);
  }

  function getPalaceStats(palace, practice, nowInput) {
    const stops = (palace && Array.isArray(palace.stops)) ? palace.stops : [];
    const stopsMap = (practice && practice.stops) || {};
    const pMeta = normalizePalaceMeta(practice && practice.palaces && palace ? practice.palaces[palace.id] : null);
    let encoded = 0;
    let dueCount = 0;
    let recalledCount = 0;
    let actionCount = 0;
    let outcomesLogged = 0;
    for (const stop of stops) {
      if (!hasStopContent(stop)) continue;
      encoded += 1;
      const meta = normalizeStopMeta(stopsMap[stop.id]);
      if (describeDueState(meta.review, nowInput).isDue) dueCount += 1;
      if (meta.review.recalled > 0) recalledCount += 1;
      if (typeof stop.action === 'string' && stop.action.trim()) actionCount += 1;
      outcomesLogged += meta.actionLog.length;
    }
    return {
      totalStops: stops.length,
      encoded,
      dueCount,
      recalledCount,
      actionCount,
      outcomesLogged,
      routeChecks: pMeta.routeChecks,
      purpose: pMeta.purpose,
      readyToExtend: pMeta.routeChecks >= 1 && encoded >= 1
    };
  }

  // Append a dated meaning revision without overwriting or erasing the event.
  function addMeaningRevision(meta, text, nowInput) {
    const cleaned = cleanText(text, 4000).trim();
    const base = normalizeStopMeta(meta);
    if (!cleaned) return base;
    if (base.meaningHistory.length && base.meaningHistory[0].text === cleaned) return base;
    const nowIso = validIso(nowInput) || new Date().toISOString();
    return {
      ...base,
      meaningHistory: [{ text: cleaned, recordedAt: nowIso }, ...base.meaningHistory].slice(0, LIMITS.history)
    };
  }

  // Record what happened when the user tried (or adjusted) their planned action.
  function addActionOutcome(meta, entry, nowInput) {
    const base = normalizeStopMeta(meta);
    if (!isRecord(entry)) return base;
    const action = cleanText(own(entry, 'action'), 4000).trim();
    const outcome = cleanText(own(entry, 'outcome'), LIMITS.outcomeNote).trim();
    const status = choice(own(entry, 'status'), ACTION_STATUSES, 'helped');
    if (!action && !outcome) return base;
    const triedAt = validIso(nowInput) || new Date().toISOString();
    return {
      ...base,
      actionLog: [{ action, outcome, status, triedAt }, ...base.actionLog].slice(0, LIMITS.actionLog)
    };
  }

  // Resolve the semantically paired quality index for a stage within the
  // cumulative dimensions (0..shapeIndex) of the selected shape.
  function resolvePairedFocus(stepId, shapeIndex) {
    const maxIndex = boundedNumber(shapeIndex, 0, 0, 13, true);
    const entry = STAGE_FOCUS_MAP[stepId];
    if (!entry) return { index: 0, note: '' };
    const matched = entry.targets.find(idx => idx <= maxIndex);
    return {
      index: matched !== undefined ? matched : 0,
      note: entry.note
    };
  }

  // Convert raw breath cycle index into effective guide cycle index according
  // to prompt pacing (1, 2, or 3 breaths per prompt).
  function pacedCycleIndex(breathCycleIndex, cuePace) {
    const cycle = boundedNumber(breathCycleIndex, 0, 0, Number.MAX_SAFE_INTEGER, true);
    const pace = choice(boundedNumber(cuePace, 1, 1, 3, true), CUE_PACES, 1);
    return Math.floor(cycle / pace);
  }

  // Pure unaided route check helper: tracks concealed landmark verification in order.
  function createRouteCheck(stops) {
    const items = Array.isArray(stops) ? stops : [];
    return {
      total: items.length,
      revealed: items.map(() => false),
      checked: items.map(() => null), // null | 'recalled' | 'peeked'
      completed: false
    };
  }

  function revealRouteStop(check, index) {
    if (!check || !Array.isArray(check.revealed) || index < 0 || index >= check.total) return check;
    const revealed = check.revealed.slice();
    revealed[index] = true;
    return { ...check, revealed };
  }

  function markRouteStop(check, index, result) {
    if (!check || !Array.isArray(check.checked) || index < 0 || index >= check.total) return check;
    const revealed = check.revealed.slice();
    const checked = check.checked.slice();
    revealed[index] = true;
    checked[index] = result === 'recalled' ? 'recalled' : 'peeked';
    const allChecked = checked.length > 0 && checked.every(v => v !== null);
    return { ...check, revealed, checked, completed: allChecked };
  }

  function routeCheckPassed(check) {
    return Boolean(check && check.completed && check.checked.length > 0 && check.checked.every(v => v === 'recalled'));
  }

  // Extract practice data from an imported backup JSON string (if present).
  function parsePracticeBackup(source, coreState) {
    try {
      const parsed = typeof source === 'string' ? JSON.parse(source) : source;
      if (!isRecord(parsed)) return createPracticeState();
      const section = own(parsed, 'practice');
      return section ? normalizePracticeState(section, coreState) : createPracticeState();
    } catch (_) {
      return createPracticeState();
    }
  }

  return Object.freeze({
    STORAGE_KEY, PRESENTATIONS, FOCUS_MODES, MASTERY_STAGES, IDENTITY_AREAS, STAGE_TAGS,
    CUE_PACES, VOICE_MODES, ENTRY_KINDS, CERTAINTIES, ACTION_STATUSES, REVIEW_OUTCOMES,
    INTERVAL_STEPS, LIMITS, DEFAULT_PREFERENCES, STAGE_FOCUS_MAP,
    createStopMeta, createPalaceMeta, createPracticeState,
    normalizeStopMeta, normalizePalaceMeta, normalizePreferences, normalizePracticeState,
    readPractice, writePractice, ensureStopMeta, ensurePalaceMeta,
    hasStopContent, recordRecallOutcome, describeDueState, getDueStops, getPalaceStats,
    addMeaningRevision, addActionOutcome, resolvePairedFocus, pacedCycleIndex,
    createRouteCheck, revealRouteStop, markRouteStop, routeCheckPassed,
    parsePracticeBackup
  });
});
