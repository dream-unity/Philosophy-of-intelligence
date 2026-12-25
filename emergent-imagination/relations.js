/* Sentience Mode 1: premise-only relational N-back.
 * All 1–3 statements have equal status. Compare their stated relations under
 * one global letter bijection, allowing any statement order and equivalent
 * endpoint/direction inversion. No spatial composition is performed.
 */
(function exposeRelationalPremiseCore(root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.__relationalPremiseCore = api;
})(typeof window !== 'undefined' ? window : globalThis, () => {
  'use strict';
  const LETTERS = Object.freeze('ABCDEFGHJKLMNPQRSTUVWXYZ'.split(''));
  const codes = ['N','NNE','NE','ENE','E','ESE','SE','SSE','S','SSW','SW','WSW','W','WNW','NW','NNW'];
  const names = ['north','north-northeast','northeast','east-northeast','east','east-southeast','southeast','south-southeast','south','south-southwest','southwest','west-southwest','west','west-northwest','northwest','north-northwest'];
  const DIRECTIONS = Object.freeze(codes.map((code, index) => Object.freeze({ code, name: names[index], index })));
  const BY_CODE = new Map(DIRECTIONS.map(item => [item.code, item]));
  const random = rng => rng?.next ? rng.next() : Math.random();
  function pick(rng, values) {
    if (!values.length) throw new Error('Cannot select from an empty collection.');
    return values[Math.floor(random(rng) * values.length)];
  }
  function shuffle(rng, values) {
    const result = [...values];
    for (let index = result.length - 1; index > 0; index--) {
      const other = Math.floor(random(rng) * (index + 1));
      [result[index], result[other]] = [result[other], result[index]];
    }
    return result;
  }
  function normalisePremiseCount(value, fallback = 3) {
    const count = Number(value == null ? fallback : value);
    if (![1, 2, 3].includes(count)) throw new Error('Choose one, two or three premises.');
    return count;
  }
  function normaliseResolution(value, fallback = 16) {
    const selected = Number(value == null ? fallback : value);
    if ([4, 8, 16].includes(selected)) return selected;
    if (fallback === null) return null;
    throw new Error('Choose 4, 8 or 16 directions.');
  }
  function direction(code) {
    const item = BY_CODE.get(code);
    if (!item) throw new Error('Unknown compass direction: ' + code);
    return item;
  }
  function allowedCodes(value) {
    const resolution = normaliseResolution(value, null);
    if (!resolution) throw new Error('Choose 4, 8 or 16 directions.');
    return codes.filter((_, index) => index % (16 / resolution) === 0);
  }
  const opposite = code => codes[(direction(code).index + 8) % 16];
  function invert(statement) {
    return { subject: statement.object, relation: opposite(statement.relation), object: statement.subject };
  }
  function validStatement(statement) {
    if (!statement || !LETTERS.includes(statement.subject) || !LETTERS.includes(statement.object) || statement.subject === statement.object) throw new Error('Each premise needs two different supported letters.');
    direction(statement.relation);
    return statement;
  }
  function statements(trial) {
    if (!trial || !Array.isArray(trial.premises)) throw new Error('A trial needs an array of premises.');
    const count = normalisePremiseCount(trial.premises.length);
    if (trial.premiseCount != null && normalisePremiseCount(trial.premiseCount) !== count) throw new Error('Premise count disagrees with the number of statements.');
    return trial.premises.map(validStatement);
  }
  function trialLetters(trial) {
    return [...new Set(statements(trial).flatMap(statement => [statement.subject, statement.object]))];
  }
  function validateTrial(trial) {
    const items = statements(trial), count = items.length;
    // Reject older task shapes rather than silently treating a hidden extra
    // statement as if it did not exist.
    if (Object.keys(trial).some(key => /conclusion|candidate|entailment|entailed|expectedRelation|assertedRelation|geometryModel/i.test(key))) throw new Error('This mode accepts equal-status premises only.');
    const directionResolution = normaliseResolution(trial.directionResolution);
    const pool = allowedCodes(directionResolution);
    if (items.some(statement => !pool.includes(statement.relation))) throw new Error('A premise escaped the selected direction pool.');
    const letters = trialLetters(trial), requiredLetters = count === 1 ? 2 : 3;
    if (letters.length !== requiredLetters) throw new Error('One premise uses two letters; two or three premises use three letters.');
    const pairs = new Set(), adjacency = new Map(letters.map(letter => [letter, new Set()]));
    for (const statement of items) {
      const pair = [statement.subject, statement.object].sort().join('|');
      if (pairs.has(pair)) throw new Error('Each pair of letters may appear only once per trial.');
      pairs.add(pair); adjacency.get(statement.subject).add(statement.object); adjacency.get(statement.object).add(statement.subject);
    }
    const degrees = letters.map(letter => adjacency.get(letter).size).sort((a, b) => a - b);
    const expectedDegrees = count === 1 ? [1, 1] : count === 2 ? [1, 1, 2] : [2, 2, 2];
    if (degrees.some((degree, index) => degree !== expectedDegrees[index])) throw new Error('Premises must form one edge, a two-edge path, or a three-edge triangle.');
    return Object.freeze({ premiseCount: count, letterCount: requiredLetters, letters: Object.freeze(letters),
      directionResolution, topology: count === 1 ? 'edge' : count === 2 ? 'path' : 'triangle' });
  }
  function makeTrial(premises, directionResolution) {
    const trial = { mode: 0, publicMode: 1, premiseCount: premises.length, directionResolution,
      premises: premises.map(statement => ({ subject: statement.subject, relation: statement.relation, object: statement.object })) };
    const shape = validateTrial(trial);
    trial.letters = [...shape.letters]; trial.symbols = [...shape.letters]; trial.topology = shape.topology;
    return trial;
  }
  const EXPOSURE_WINDOW = 32;
  function summariseExposure(recentTrials) {
    const counts = Object.fromEntries(LETTERS.map(letter => [letter, 0]));
    const streaks = Object.fromEntries(LETTERS.map(letter => [letter, 0]));
    for (const usedLetters of recentTrials) {
      const used = new Set(usedLetters);
      for (const letter of LETTERS) {
        counts[letter] += Number(used.has(letter));
        streaks[letter] = used.has(letter) ? streaks[letter] + 1 : 0;
      }
    }
    return { trialCount: recentTrials.length, counts, streaks, recentTrials };
  }
  function exposureBefore(previous) {
    if (!previous) return summariseExposure([]);
    const previousLetters = trialLetters(previous), recorded = previous.letterExposure;
    const recent = recorded?.recentTrials;
    const valid = recorded?.version === 2 && Array.isArray(recent) && recent.length > 0 && recent.length <= EXPOSURE_WINDOW &&
      recent.every(row => Array.isArray(row) && row.length === previousLetters.length && new Set(row).size === row.length &&
        row.every(letter => LETTERS.includes(letter))) && recent[recent.length - 1].every(letter => previousLetters.includes(letter));
    // Counts are recomputed from a bounded, validated history. Plain trials
    // and earlier exposure formats provide only one known observation.
    return summariseExposure(valid ? recent.map(row => [...row]) : [[...previousLetters]]);
  }
  function recordExposure(trial, previous) {
    const before = exposureBefore(previous);
    const recentTrials = [...before.recentTrials, trialLetters(trial)].slice(-EXPOSURE_WINDOW);
    const exposure = summariseExposure(recentTrials);
    // trialCount/counts/streaks describe this rolling window, not lifetime
    // totals. Their size and values therefore stay bounded for long sessions.
    trial.letterExposure = Object.freeze({ version: 2, windowSize: EXPOSURE_WINDOW,
      trialCount: exposure.trialCount, counts: Object.freeze(exposure.counts), streaks: Object.freeze(exposure.streaks),
      recentTrials: Object.freeze(recentTrials.map(row => Object.freeze([...row]))) });
    return trial;
  }
  function sampleLetters(rng, candidates, count, exposure) {
    const remaining = [...candidates], selected = [];
    if (!Number.isInteger(count) || count < 0 || count > remaining.length) throw new Error('Invalid letter sample size.');
    while (selected.length < count) {
      // Every eligible letter retains positive probability. Recent exposure
      // and streaks are soft penalties, never a deterministic least-used deck.
      const weights = remaining.map(letter => 1 / (1 + 0.5 * exposure.counts[letter] + 2 * exposure.streaks[letter] ** 2));
      let threshold = random(rng) * weights.reduce((sum, weight) => sum + weight, 0);
      let selectedIndex = weights.length - 1;
      for (let index = 0; index < weights.length; index++) {
        threshold -= weights[index];
        if (threshold < 0) { selectedIndex = index; break; }
      }
      selected.push(remaining.splice(selectedIndex, 1)[0]);
    }
    return selected;
  }
  function renderStatement(statement) {
    validStatement(statement);
    return `${statement.subject} is ${direction(statement.relation).name} of ${statement.object}`;
  }
  function renderTrial(trial) { return `${statements(trial).map(renderStatement).join('; ')}.`; }
  function renameTrial(trial, replacements) {
    validateTrial(trial);
    const rename = letter => Object.hasOwn(replacements, letter) ? replacements[letter] : letter;
    return makeTrial(trial.premises.map(statement => ({ subject: rename(statement.subject), relation: statement.relation, object: rename(statement.object) })), normaliseResolution(trial.directionResolution));
  }
  function permutations(values) {
    if (values.length < 2) return [values.slice()];
    return values.flatMap((value, index) => permutations(values.slice(0, index).concat(values.slice(index + 1))).map(rest => [value, ...rest]));
  }
  function canonicalStatement(statement, mapping) {
    const direct = `${mapping[statement.subject]}>${statement.relation}>${mapping[statement.object]}`;
    const inverse = `${mapping[statement.object]}>${opposite(statement.relation)}>${mapping[statement.subject]}`;
    return direct < inverse ? direct : inverse;
  }
  function analyseAlignment(target, current) {
    const targetShape = validateTrial(target), currentShape = validateTrial(current), count = currentShape.premiseCount;
    if (targetShape.premiseCount !== count) throw new Error('N-back target and current trial have different premise counts.');
    if (targetShape.directionResolution !== currentShape.directionResolution) throw new Error('N-back target and current trial use different direction pools.');
    const targetLetters = [...targetShape.letters], currentLetters = [...currentShape.letters];
    const assignments = permutations(Array.from({ length: count }, (_, index) => index));
    const identity = Object.fromEntries(currentLetters.map(letter => [letter, letter]));
    const currentCanonical = current.premises.map(statement => canonicalStatement(statement, identity));
    let best = null;
    for (const assignedLetters of permutations(currentLetters)) {
      const map = Object.fromEntries(targetLetters.map((letter, index) => [letter, assignedLetters[index]]));
      const targetCanonical = target.premises.map(statement => canonicalStatement(statement, map));
      for (const assignment of assignments) {
        const vector = current.premises.map((_, index) => targetCanonical[assignment[index]] === currentCanonical[index]);
        const matchedCount = vector.filter(Boolean).length;
        // The source's deterministic tie order is retained: greatest count,
        // then false before true at the earliest premise, assignment, mapping.
        const key = `${count - matchedCount}|${vector.map(Number).join('')}|${assignment.join('')}|${targetLetters.map(letter => map[letter]).join('')}`;
        if (!best || matchedCount > best.count || matchedCount === best.count && key.localeCompare(best.key) < 0) best = { count: matchedCount, vector, assignment, map, key };
      }
    }
    return Object.freeze({ statementMatches: Object.freeze([...best.vector]), matchedCount: best.count,
      assignment: Object.freeze([...best.assignment]), letterMapping: Object.freeze({ ...best.map }),
      wholeTrialMatch: best.count === count, premiseCount: count, directionResolution: currentShape.directionResolution });
  }
  function evaluateConflictMatrix(target, current) {
    const alignment = analyseAlignment(target, current);
    return Object.freeze({ ...alignment, responseVector: Object.freeze([...alignment.statementMatches]) });
  }
  function freshTrial(rng, count, directionResolution, previous, blocked) {
    const available = blocked ? LETTERS.filter(l => !blocked.has(l)) : LETTERS;
    const letters = shuffle(rng, sampleLetters(rng, available, count === 1 ? 2 : 3, exposureBefore(previous))), pool = allowedCodes(directionResolution);
    const pairs = count === 1 ? [[0, 1]] : count === 2 ? [[0, 1], [1, 2]] : [[0, 1], [1, 2], [0, 2]];
    // Independent pool draws: mixed axes, cycles, and contradictory spatial
    // readings are valid stimuli. Warmups do not inherit a preceding graph.
    const premises = pairs.map(([subject, object]) => ({ subject: letters[subject], relation: pick(rng, pool), object: letters[object] }));
    return recordExposure(makeTrial(shuffle(rng, premises.map(statement => random(rng) < 0.5 ? invert(statement) : statement)), directionResolution), previous);
  }
  function generateTrial(rng, options = {}) {
    return freshTrial(rng, normalisePremiseCount(options.premiseCount), normaliseResolution(options.directionResolution), null);
  }
  const overlap = (first, second) => first.filter(letter => second.includes(letter));
  function chooseIdentityUpdatePlan(rng, target, previous = target, blocked) {
    previous = previous || target;
    const targetLetters = trialLetters(target), previousLetters = trialLetters(previous), before = exposureBefore(previous);
    // Draw 0..k−1 retained identities before selecting any match/nonmatch
    // structure. The same distribution is used for both requested outcomes.
    // There is no permanent anchor or mandatory predecessor bridge.
    const targetOverlapCount = Math.floor(random(rng) * targetLetters.length);
    const retainedTargetLetters = sampleLetters(rng, targetLetters, targetOverlapCount, before);
    const introducedLetters = sampleLetters(rng, LETTERS.filter(letter => !targetLetters.includes(letter) && !blocked?.has(letter)), targetLetters.length - targetOverlapCount, before);
    const currentLetters = [...retainedTargetLetters, ...introducedLetters];
    const removedTargetLetters = targetLetters.filter(letter => !retainedTargetLetters.includes(letter));
    if (new Set(currentLetters).size !== targetLetters.length || overlap(currentLetters, targetLetters).length !== targetOverlapCount) throw new Error('The variable letter-overlap plan failed.');
    return { targetLetters, previousLetters, retainedTargetLetters, removedTargetLetters, introducedLetters,
      // Legacy singular fields remain truthful only when exactly one changes.
      changedTargetLetter: removedTargetLetters.length === 1 ? removedTargetLetters[0] : null,
      replacementLetter: introducedLetters.length === 1 ? introducedLetters[0] : null,
      currentLetters, targetOverlapCount, previousOverlapCount: overlap(currentLetters, previousLetters).length,
      identityPolicy: 'variable-overlap-random-roles' };
  }
  // Compare these keys only inside a single shape and compass resolution.
  function canonicalKey(premises, mappings) {
    let best = null;
    for (const mapping of mappings) {
      const key = premises.map(statement => canonicalStatement(statement, mapping)).sort().join(';');
      if (best === null || key < best) best = key;
    }
    return best;
  }
  function canonicalMappings(letters) {
    return permutations(LETTERS.slice(0, letters.length)).map(assigned =>
      Object.fromEntries(letters.map((letter, index) => [letter, assigned[index]])));
  }
  function fromKey(key, resolution) {
    const premises = key.split(';').map(edge => {
      const [subject, relation, object] = edge.split('>');
      return { subject, relation, object };
    });
    return makeTrial(premises, resolution);
  }
  const NONMATCH_CACHE_LIMIT = 64;
  const nonmatchCache = new Map();
  function freezePrototype(trial) {
    trial.premises = Object.freeze(trial.premises.map(statement => Object.freeze({ ...statement })));
    trial.letters = Object.freeze([...trial.letters]); trial.symbols = Object.freeze([...trial.symbols]);
    return Object.freeze(trial);
  }
  function enumerateNonmatchClasses(target) {
    const shape = validateTrial(target);
    const original = canonicalKey(target.premises, canonicalMappings(shape.letters));
    const cacheKey = `${shape.directionResolution}|${shape.premiseCount}|${original}`;
    const cached = nonmatchCache.get(cacheKey);
    if (cached) {
      nonmatchCache.delete(cacheKey); nonmatchCache.set(cacheKey, cached);
      return cached;
    }
    const base = fromKey(original, shape.directionResolution), letters = base.letters, count = base.premises.length;
    const mappings = canonicalMappings(letters);
    const pool = allowedCodes(base.directionResolution), classes = new Set(), pairs = [];
    for (let first = 0; first < letters.length; first++) for (let second = first + 1; second < letters.length; second++) {
      pairs.push([letters[first], letters[second]]);
    }
    // Completeness: every exact P−1 alignment maps P−1 target edges onto
    // current edges under one bijection. Its remaining edge is one of the
    // endpoint-pair/direction replacements enumerated below. Both endpoint
    // orientations are covered because every pool includes inverse codes.
    // Unlike direction-only mutation, this permits a two-premise path's hub
    // to move to another endpoint. Triangle topology still fixes its last pair.
    for (let index = 0; index < count; index++) {
      const retained = base.premises.filter((_, position) => position !== index);
      const retainedPairs = new Set(retained.map(statement => [statement.subject, statement.object].sort().join('|')));
      for (const [subject, object] of pairs) {
        if (retainedPairs.has([subject, object].sort().join('|'))) continue;
        for (const relation of pool) {
          // Every candidate already preserves P−1 links under the identity
          // mapping. It preserves all P iff its canonical key is unchanged.
          // Avoid building and rescoring every candidate while audio plays.
          const key = canonicalKey([...retained, { subject, relation, object }], mappings);
          if (key !== original) classes.add(key);
        }
      }
    }
    // Another unsigned compass axis always supplies at least one exact
    // P−1 alternative. Deduplication makes each eligible relational class
    // equally likely, regardless of how many construction paths reach it.
    if (!classes.size) throw new Error('No exact single-premise nonmatch could be constructed.');
    const alternatives = Object.freeze([...classes].sort().map(key => freezePrototype(fromKey(key, shape.directionResolution))));
    nonmatchCache.set(cacheKey, alternatives);
    if (nonmatchCache.size > NONMATCH_CACHE_LIMIT) nonmatchCache.delete(nonmatchCache.keys().next().value);
    return alternatives;
  }
  function generateMaximalScoredTrial(rng, target, previous = target, options = {}) {
    const targetShape = validateTrial(target), count = normalisePremiseCount(options.premiseCount, targetShape.premiseCount);
    const directionResolution = normaliseResolution(options.directionResolution, targetShape.directionResolution);
    if (count !== targetShape.premiseCount || directionResolution !== targetShape.directionResolution) throw new Error('The N-back target does not belong to this session.');
    if (previous) {
      const previousShape = validateTrial(previous);
      if (previousShape.premiseCount !== count || previousShape.directionResolution !== directionResolution) throw new Error('The preceding trial does not belong to this session.');
    }
    const match = Boolean(options.match), plan = chooseIdentityUpdatePlan(rng, target, previous || target, options.blocked);
    const prototype = match ? target : pick(rng, enumerateNonmatchClasses(target));
    // Randomize the full bijection, including retained letter identities.
    // A retained letter is no longer tied to its former hub/leaf role.
    const assignedLetters = shuffle(rng, plan.currentLetters), sourceLetters = trialLetters(prototype);
    const roleMapping = Object.fromEntries(sourceLetters.map((letter, index) => [letter, assignedLetters[index]]));
    let trial = renameTrial(prototype, roleMapping);
    trial = makeTrial(shuffle(rng, trial.premises.map(statement => random(rng) < 0.5 ? invert(statement) : statement)), directionResolution);
    let evaluation = evaluateConflictMatrix(target, trial);
    if (options.groupOrder) {
      // Convert the generator's shuffled edges to the shared headphone order.
      // Recompute per-statement results in that order, including any lure.
      const rows = options.groupOrder.map(old => evaluation.assignment.indexOf(old));
      trial = makeTrial(rows.map(i => trial.premises[i]), directionResolution);
      const vector = rows.map(i => evaluation.statementMatches[i]);
      evaluation = { ...evaluation, assignment: options.groupOrder, statementMatches: vector, responseVector: vector };
    }
    if (evaluation.matchedCount !== (match ? count : count - 1) || evaluation.wholeTrialMatch !== match) throw new Error('Generated N-back answers failed independent evaluation.');
    const changedStatement = match ? null : evaluation.statementMatches.findIndex(value => !value);
    const currentLetters = trialLetters(trial);
    Object.assign(trial, { nBackWarmup: false, scored: true, submitted: false,
      nBackRequestedMatch: match, nBackMatch: evaluation.wholeTrialMatch, isMatch: evaluation.wholeTrialMatch,
      statementMatchVector: [...evaluation.statementMatches], conflictResponseVector: [...evaluation.responseVector],
      interferenceLevel: 100, maxLogicalInterference: true,
      logicalInterference: { ...plan, currentLetters, source: 'n-back-target', level: 100,
        retainedIdentityValid: plan.retainedTargetLetters.every(letter => currentLetters.includes(letter)),
        changedIdentityRemoved: plan.removedTargetLetters.every(letter => !currentLetters.includes(letter)),
        rolesRandomized: true, changedStatement,
        statementMatchCount: evaluation.matchedCount, wholeTrialMatch: evaluation.wholeTrialMatch,
        exactSinglePremiseLure: !match && evaluation.matchedCount === count - 1, valid: true } });
    return recordExposure(trial, previous || target);
  }
  function generateMaximalWarmupTrial(rng, previous, options = {}) {
    const count = normalisePremiseCount(options.premiseCount, previous?.premises.length ?? 3);
    const directionResolution = normaliseResolution(options.directionResolution, previous?.directionResolution ?? 16);
    if (previous) {
      const previousShape = validateTrial(previous);
      if (previousShape.premiseCount !== count || previousShape.directionResolution !== directionResolution) throw new Error('The preceding trial does not belong to this session.');
    }
    const trial = freshTrial(rng, count, directionResolution, previous, options.blocked);
    Object.assign(trial, { nBackWarmup: true, scored: false, submitted: false,
      nBackRequestedMatch: false, nBackMatch: false, isMatch: false,
      statementMatchVector: Array(count).fill(false), conflictResponseVector: Array(count).fill(false),
      interferenceLevel: 100, maxLogicalInterference: true });
    trial.logicalInterference = { source: 'independent-warmup', level: 100, initialTrial: !previous,
      statementMatchCount: null, wholeTrialMatch: false, exactSinglePremiseLure: false, valid: true };
    return trial;
  }
  function evaluateHistory(history, currentIndex, nBackLevel) {
    const level = Math.max(1, Math.round(Number(nBackLevel) || 1)), targetIndex = currentIndex - level;
    const current = history[currentIndex], shape = validateTrial(current);
    if (targetIndex < 0) return Object.freeze({ warmup: true, scored: false, isMatch: false, currentIndex, targetIndex, nBackLevel: level,
      statementMatches: Object.freeze(Array(shape.premiseCount).fill(false)), responseVector: Object.freeze(Array(shape.premiseCount).fill(false)),
      wholeTrialMatch: false, premiseCount: shape.premiseCount, directionResolution: shape.directionResolution });
    const evaluation = evaluateConflictMatrix(history[targetIndex], current);
    return Object.freeze({ ...evaluation, warmup: false, scored: true, isMatch: evaluation.wholeTrialMatch, currentIndex, targetIndex, nBackLevel: level });
  }
  return Object.freeze({ version: 1, LETTERS, DIRECTIONS, direction, opposite, allowedCodes, invert,
    normalisePremiseCount, normaliseResolution, permutations, canonicalStatement, statements, trialLetters, validateTrial, renderStatement, renderTrial, renameTrial,
    analyseAlignment, evaluateConflictMatrix, evaluateHistory, generateTrial,
    generateMaximalScoredTrial, generateMaximalWarmupTrial, chooseIdentityUpdatePlan, enumerateNonmatchClasses });
});
(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.__relationalNumberCore = api;
})(typeof globalThis !== 'undefined' ? globalThis : window, function () {
  'use strict';

  const MAX_PREMISES = 3;
  const UINT32_RANGE = 0x100000000;
  const ACCEPT_BELOW = UINT32_RANGE - (UINT32_RANGE % 9);
  const MAX_ATTEMPTS_PER_DIGIT = 128;

  function validateCount(count) {
    if (!Number.isInteger(count) || count < 1 || count > MAX_PREMISES) {
      throw new RangeError('The number stream needs 1 to 3 numbers per trial.');
    }
  }

  function validateDigits(numbers, label) {
    if (!Array.isArray(numbers)) throw new TypeError(label + ' must be an array.');
    validateCount(numbers.length);
    for (let i = 0; i < numbers.length; i++) {
      if (!Number.isInteger(numbers[i]) || numbers[i] < 1 || numbers[i] > 9) {
        throw new RangeError(label + ' must contain only whole numbers from 1 to 9.');
      }
    }
  }

  function validateBooleans(values, label, allowNull) {
    if (!Array.isArray(values)) throw new TypeError(label + ' must be an array.');
    validateCount(values.length);
    for (let i = 0; i < values.length; i++) {
      if (typeof values[i] !== 'boolean' && !(allowNull && values[i] === null)) {
        throw new TypeError(label + ' must contain ' + (allowNull ? 'booleans or null.' : 'booleans.'));
      }
    }
  }

  /** Independent uniform draws; repeated digits are allowed within and across trials. */
  function createGenerator(cryptoObject = globalThis.crypto) {
    if (!cryptoObject || typeof cryptoObject.getRandomValues !== 'function') {
      throw new Error('The number N-back option requires a browser with crypto.getRandomValues.');
    }

    function generate(count) {
      validateCount(count);
      const sample = new Uint32Array(1);
      const numbers = [];
      for (let position = 0; position < count; position++) {
        let accepted = false;
        for (let attempt = 0; attempt < MAX_ATTEMPTS_PER_DIGIT; attempt++) {
          cryptoObject.getRandomValues(sample);
          // 2^32 is not divisible by 9. Discard the final four uint32 values
          // so that every accepted remainder, and hence every digit, is equiprobable.
          if (sample[0] < ACCEPT_BELOW) {
            numbers.push((sample[0] % 9) + 1);
            accepted = true;
            break;
          }
        }
        if (!accepted) {
          throw new Error('The number N-back random source failed. Stop and restart the session.');
        }
      }
      return Object.freeze(numbers);
    }

    return Object.freeze({ generate });
  }

  /** The caller supplies the trial exactly N trials back, never a flattened stream. */
  function evaluate(targetNumbers, currentNumbers) {
    validateDigits(targetNumbers, 'Target numbers');
    validateDigits(currentNumbers, 'Current numbers');
    if (targetNumbers.length !== currentNumbers.length) {
      throw new RangeError('Target and current trials must have the same number count.');
    }
    return Object.freeze(currentNumbers.map((number, position) => number === targetNumbers[position]));
  }

  /** Score only eligible response trials. Listening and warm-up trials are unscored. */
  function assess(answers, expected) {
    validateBooleans(answers, 'Number answers', true);
    validateBooleans(expected, 'Expected number matches', false);
    if (answers.length !== expected.length) {
      throw new RangeError('Number answers and expected matches must have the same length.');
    }
    let correct = 0;
    let omissions = 0;
    for (let position = 0; position < expected.length; position++) {
      if (answers[position] === null) omissions++;
      else if (answers[position] === expected[position]) correct++;
    }
    return Object.freeze({
      decisions: expected.length,
      correct,
      omissions,
      perfect: correct === expected.length
    });
  }

  return Object.freeze({ createGenerator, evaluate, assess });
});
