(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (root) root.EMEngine = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const LIMITS = Object.freeze({ length: 256, tokens: 128, depth: 24, exponent: 1024 });
  const FUNCTIONS = Object.freeze({
    sqrt: Math.sqrt,
    cbrt: Math.cbrt,
    ln: Math.log,
    log: Math.log10,
    exp: Math.exp,
    sin: Math.sin,
    cos: Math.cos,
    tan: Math.tan,
    asin: Math.asin,
    acos: Math.acos,
    atan: Math.atan,
    sinh: Math.sinh,
    cosh: Math.cosh,
    tanh: Math.tanh,
    asinh: Math.asinh,
    acosh: Math.acosh,
    atanh: Math.atanh,
    fact: n => { if(!Number.isInteger(n)||n<0||n>170)return NaN;let value=1;for(let i=2;i<=n;i++)value*=i;return value; },
    abs: Math.abs
  });
  const CONSTANTS = Object.freeze({ pi: Math.PI, e: Math.E });
  const hasOwn = (object, key) => Object.prototype.hasOwnProperty.call(object, key);

  // This is a small mathematical parser, not a JavaScript evaluator. It accepts
  // only the grammar below, and consumes the entire input before returning.
  // An invalid or empty answer returns null; it can never silently become zero.
  function parseNumber(input) {
    if (typeof input === 'number') return Number.isFinite(input) ? input : null;
    if (typeof input !== 'string' || !input.trim() || input.length > LIMITS.length) return null;
    const source = input.trim()
      .replace(/[−–]/g, '-')
      .replace(/[×·]/g, '*')
      .replace(/÷/g, '/')
      .replace(/π/g, 'pi')
      .replace(/√/g, 'sqrt')
      .replace(/∛/g, 'cbrt')
      .replace(/\*\*/g, '^');
    const tokens = [];
    let cursor = 0;
    while (cursor < source.length) {
      const rest = source.slice(cursor);
      const whitespace = /^\s+/.exec(rest);
      if (whitespace) { cursor += whitespace[0].length; continue; }
      const number = /^(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?/.exec(rest);
      if (number) {
        const value = Number(number[0]);
        if (!Number.isFinite(value)) return null;
        tokens.push({ type: 'number', value });
        cursor += number[0].length;
      } else {
        const identifier = /^[a-zA-Z][a-zA-Z0-9_]*/.exec(rest);
        if (identifier) {
          const name = identifier[0].toLowerCase();
          if (!hasOwn(FUNCTIONS, name) && !hasOwn(CONSTANTS, name)) return null;
          tokens.push({ type: 'name', value: name });
          cursor += identifier[0].length;
        } else if ('+-*/^()'.includes(source[cursor])) {
          tokens.push({ type: source[cursor] });
          cursor += 1;
        } else return null;
      }
      if (tokens.length > LIMITS.tokens) return null;
    }
    if (!tokens.length) return null;
    let index = 0;
    let depth = 0;
    const peek = type => tokens[index] && tokens[index].type === type;
    const fail = () => { throw new Error('Invalid mathematical expression.'); };
    const finite = value => Number.isFinite(value) ? value : fail();
    const nested = operation => {
      depth += 1;
      if (depth > LIMITS.depth) fail();
      try { return operation(); }
      finally { depth -= 1; }
    };
    const take = type => {
      if (!peek(type)) fail();
      return tokens[index++];
    };
    function expression() {
      let value = product();
      while (peek('+') || peek('-')) {
        const operator = tokens[index++].type;
        const right = product();
        value = finite(operator === '+' ? value + right : value - right);
      }
      return value;
    }
    function product() {
      let value = unary();
      while (index < tokens.length) {
        if (peek('*') || peek('/')) {
          const operator = tokens[index++].type;
          const right = unary();
          value = finite(operator === '*' ? value * right : value / right);
        } else if (peek('(') || peek('name')) {
          // Conventional 2π, 3(1 + 2) and 2sin(π/2). Two bare numbers
          // separated by whitespace are deliberately not multiplied.
          value = finite(value * unary());
        } else break;
      }
      return value;
    }
    function unary() {
      if (peek('+') || peek('-')) {
        const negative = tokens[index++].type === '-';
        const value = nested(unary);
        return negative ? -value : value;
      }
      return power();
    }
    function power() {
      const value = primary();
      if (!peek('^')) return value;
      index += 1;
      // Parsing the exponent as a unary expression gives right associativity,
      // negative exponents, and the standard precedence: -2^2 = -(2^2).
      const exponent = nested(unary);
      if (Math.abs(exponent) > LIMITS.exponent) fail();
      return finite(Math.pow(value, exponent));
    }
    function primary() {
      if (peek('number')) return tokens[index++].value;
      if (peek('name')) {
        const name = tokens[index++].value;
        if (hasOwn(CONSTANTS, name)) return CONSTANTS[name];
        take('(');
        const argument = nested(expression);
        take(')');
        return finite(FUNCTIONS[name](argument));
      }
      if (peek('(')) {
        index += 1;
        const value = nested(expression);
        take(')');
        return value;
      }
      return fail();
    }
    try {
      const value = expression();
      return index === tokens.length && Number.isFinite(value) ? value : null;
    } catch (_) { return null; }
  }

  function hashSeed(seed) {
    if (typeof seed === 'number' && Number.isFinite(seed)) return Math.trunc(seed) >>> 0;
    const value = String(seed === undefined ? 1 : seed);
    let hash = 2166136261;
    for (let index = 0; index < value.length; index += 1) {
      hash ^= value.charCodeAt(index);
      hash = Math.imul(hash, 16777619);
    }
    return hash >>> 0;
  }

  function rng(seed = 1) {
    let state = hashSeed(seed);
    return function () {
      state = (state + 0x6D2B79F5) >>> 0;
      let value = state;
      value = Math.imul(value ^ (value >>> 15), value | 1);
      value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
      return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
    };
  }

  function shuffle(values, seed = 1) {
    const result = Array.isArray(values) ? values.slice() : [];
    const random = typeof seed === 'function' ? seed : rng(seed);
    for (let index = result.length - 1; index > 0; index -= 1) {
      const sample = random();
      const chosen = Math.floor(Math.max(0, Math.min(1 - Number.EPSILON, sample)) * (index + 1));
      [result[index], result[chosen]] = [result[chosen], result[index]];
    }
    return result;
  }

  function shuffleSteps(problem, seed = 1, includeDistractors = false) {
    const steps = Array.isArray(problem?.steps) ? problem.steps : [];
    const cards = shuffle(includeDistractors ? [...steps, ...(problem.distractors || [])] : steps, seed);
    const stepIds = new Set(steps.map(step => step.id));
    const correctIds = cards.filter(step => stepIds.has(step.id)).map(step => step.id);
    // A random shuffle can accidentally display a complete valid solution.
    // Retain the varied shuffle, but reverse one real prerequisite relationship
    // in that case so constructing an order is always part of the exercise.
    if (validateOrder(problem, correctIds).ok) {
      const dependent = cards.find(step => stepIds.has(step.id) && step.requires?.length);
      if (dependent) {
        const first = cards.findIndex(step => step.id === dependent.requires[0]);
        const second = cards.indexOf(dependent);
        [cards[first], cards[second]] = [cards[second], cards[first]];
      }
    }
    return cards;
  }

  function toleranceFor(answer) {
    if (Number.isFinite(answer.tolerance) && answer.tolerance >= 0) return answer.tolerance;
    if (Number.isInteger(answer.precision) && answer.precision >= 0 && answer.precision <= 12) {
      return 0.5 * Math.pow(10, -answer.precision);
    }
    return Math.max(1e-8, Math.abs(answer.value) * 1e-10);
  }

  function closeEnough(received, expected, tolerance) {
    if (!Number.isFinite(received) || !Number.isFinite(expected)) return false;
    // A tiny allowance for floating-point arithmetic is distinct from the
    // requested rounding tolerance. It admits e.g. 0.1 + 0.2 for 0.3.
    const roundoff = 16 * Number.EPSILON * Math.max(1, Math.abs(expected), Math.abs(received));
    return Math.abs(received - expected) <= tolerance + roundoff;
  }

  function diagnoseNumericError(received, expected, answer = {}) {
    if (!Number.isFinite(received) || !Number.isFinite(expected)) return '';
    const tol = toleranceFor(answer);
    const diff = Math.abs(received - expected);
    if (diff <= tol) return '';
    // Sign error: right magnitude, opposite sign
    if (Math.abs(expected) > Math.max(tol * 2, 1e-6) && closeEnough(received, -expected, Math.max(tol * 2, Math.abs(expected) * 0.02))) {
      return 'Check the sign — your magnitude is close, but the sign is reversed.';
    }
    // Probability complement error: 1 - p instead of p
    const isProb = (answer.unit === '' || !answer.unit) && expected > 0.001 && expected < 0.999 && /probab|tail|chance|p\(/i.test(answer.label || '');
    if (isProb && Math.abs(expected - 0.5) > 0.03 && closeEnough(received, 1 - expected, Math.max(tol * 2, 0.005))) {
      return 'Check which event or tail you computed — your value is close to the complement (1 − p).';
    }
    // Degrees vs radians mismatch
    if (Math.abs(expected) > 1e-4) {
      const degToRad = received * Math.PI / 180;
      const radToDeg = received * 180 / Math.PI;
      if (closeEnough(degToRad, expected, Math.max(tol * 2, Math.abs(expected) * 0.015)) || closeEnough(radToDeg, expected, Math.max(tol * 2, Math.abs(expected) * 0.015))) {
        return 'Check angle units — this is close to a degrees/radians conversion difference.';
      }
    }
    // Factor of 2 or 1/2 (classic missing factor in ½r²θ, 2t, ½mv², etc.)
    if (Math.abs(expected) > Math.max(tol * 4, 1e-5)) {
      if (closeEnough(received, expected * 2, Math.max(tol * 2, Math.abs(expected) * 0.015)) || closeEnough(received, expected / 2, Math.max(tol * 2, Math.abs(expected) * 0.015))) {
        return 'Check for a factor of 2 in the formula or derivative.';
      }
    }
    // Near miss: likely premature rounding
    if (diff <= Math.max(tol * 8, Math.abs(expected) * 0.015)) {
      return 'Very close — retain extra intermediate digits before final rounding.';
    }
    return '';
  }

  function checkAnswers(problem, valuesArray) {
    const answers = problem && problem.answers;
    if (!Array.isArray(answers) || !answers.length || answers.some(answer => !answer || !Number.isFinite(answer.value))) {
      return { ok: false, results: [], message: 'This scenario’s answers could not be checked. Start a new scenario.' };
    }
    const inputs = Array.isArray(valuesArray) ? valuesArray : [];
    const results = answers.map((answer, index) => {
      const received = parseNumber(inputs[index]);
      const expected = answer.value;
      const label = answer.label || 'this answer';
      const ok = received !== null && closeEnough(received, expected, toleranceFor(answer));
      let message = 'Correct.';
      let diagnosis = '';
      if (received === null) message = `Enter a number or mathematical expression for ${label}. Leave the unit outside the answer box.`;
      else if (!ok) {
        diagnosis = diagnoseNumericError(received, expected, answer);
        message = diagnosis ? `Check ${label}. ${diagnosis}` : `Check ${label}. Your answer is outside the accepted rounding tolerance.`;
      }
      return { ok, message, diagnosis, expected, received };
    });
    return { ok: results.every(result => result.ok), results };
  }

  function gapOperationText(step, gap) {
    const explanation=String(step.explanation||'Carry out this operation.');
    if(!gap||!Number.isFinite(gap.value))return explanation;
    return explanation.replace(/[−-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?/g,(token,offset,source)=>{
      const n=Number(token.replace('−','-'));
      const asPercent=source.slice(offset+token.length).trimStart().startsWith('%');
      return closeEnough(asPercent?n/100:n,gap.value,toleranceFor(gap))?'the missing value':token;
    });
  }

  function validateOrder(problem, ids, gapValues = {}, options = {}) {
    const invalidProblem = () => ({
      ok: false, kind: 'invalid-problem', correctCount: 0,
      message: 'This scenario’s steps could not be checked. Start a new scenario.'
    });
    if (!problem || !Array.isArray(problem.steps) || !problem.steps.length || problem.steps.length > 1000) return invalidProblem();
    const steps = new Map();
    for (const step of problem.steps) {
      if (!step || (typeof step.id !== 'string' && typeof step.id !== 'number') || steps.has(step.id)) return invalidProblem();
      if (step.requires !== undefined && !Array.isArray(step.requires)) return invalidProblem();
      steps.set(step.id, step);
    }
    for (const step of steps.values()) {
      if ((step.requires || []).some(id => !steps.has(id) || id === step.id)) return invalidProblem();
    }
    const gapStepId = options && options.gapStepId;
    const gapStep = gapStepId !== undefined && gapStepId !== null ? steps.get(gapStepId) : null;
    if (gapStepId !== undefined && gapStepId !== null && (!gapStep || !gapStep.gap || !Number.isFinite(gapStep.gap.value))) return invalidProblem();
    // Error feedback must preserve the same missing-value exercise as the cards.
    // Quoting an original card here would otherwise reveal its blank, or reveal
    // that value again in a later calculation that the interface concealed.
    const concealed = new Set(gapStep ? [gapStepId,...(problem.concealWorkedValues?problem.steps.map(s=>s.id):[])] : []);
    if (gapStep) {
      for (let pass = 0; pass < steps.size; pass++) {
        let changed = false;
        for (const step of steps.values()) {
          if (!concealed.has(step.id) && (step.requires || []).some(id => concealed.has(id))) {
            concealed.add(step.id); changed = true;
          }
        }
        if (!changed) break;
      }
    }
    const feedbackStep = step => step.id === gapStepId && gapStep
      ? `${step.gap.before || ''}?${step.gap.after || ''}`
      : concealed.has(step.id) ? (problem.concealWorkedValues?gapOperationText(step,gapStep.gap):step.explanation || 'The later calculation') : step.math;
    const distractors = new Map();
    for (const step of problem.distractors || []) {
      if (!step || steps.has(step.id) || distractors.has(step.id)) return invalidProblem();
      distractors.set(step.id, step);
    }
    if (!Array.isArray(ids)) {
      return { ok: false, kind: 'invalid-selection', correctCount: 0, message: 'Select the mathematical steps to build your explanation.' };
    }
    const seen = new Set();
    let firstDependency = null;
    let correctCount = 0;
    for (const id of ids) {
      if (seen.has(id)) {
        return { ok: false, kind: 'duplicate', stepId: id, correctCount, message: 'Use each mathematical step once. Remove the repeated step.' };
      }
      if (distractors.has(id)) {
        const wrong = distractors.get(id);
        return { ok: false, kind: 'distractor', stepId: id, correctCount,
          message: wrong.explanation ? `This step does not fit: ${wrong.explanation}` : 'This step does not fit the given model. Remove it and reconsider the operation.' };
      }
      if (!steps.has(id)) {
        return { ok: false, kind: 'unknown', stepId: id, correctCount, message: 'One selected step does not belong to this scenario. Remove it and try again.' };
      }
      const step = steps.get(id);
      const blockedBy = (step.requires || []).filter(required => !seen.has(required));
      if (blockedBy.length && !firstDependency) firstDependency = { step, blockedBy };
      if (!firstDependency) correctCount += 1;
      seen.add(id);
    }
    const missing = problem.steps.filter(step => !seen.has(step.id)).map(step => step.id);
    if (missing.length) {
      return { ok: false, kind: 'missing', missing, correctCount,
        message: ids.length ? `Your explanation still needs ${missing.length} ${missing.length === 1 ? 'step' : 'steps'}. Add the remaining necessary operations.` : 'Choose a step from the bank to begin your explanation.' };
    }
    if (firstDependency) {
      const { step, blockedBy } = firstDependency;
      const prerequisite = steps.get(blockedBy[0]);
      return { ok: false, kind: 'dependency', stepId: step.id, missing: blockedBy, correctCount,
        message: `“${feedbackStep(step)}” needs an earlier result. Put “${feedbackStep(prerequisite)}” before it.` };
    }
    if (gapStepId !== undefined && gapStepId !== null) {
      const step = gapStep;
      const received = parseNumber(gapValues && hasOwn(gapValues, gapStepId) ? gapValues[gapStepId] : undefined);
      if (received === null) {
        return { ok: false, kind: 'gap', stepId: gapStepId, correctCount: Math.max(0, steps.size - 1),
          message: 'The order works. Fill in the missing value with a number or mathematical expression.' };
      }
      if (!closeEnough(received, step.gap.value, toleranceFor(step.gap))) {
        const diagnosis = diagnoseNumericError(received, step.gap.value, step.gap);
        return { ok: false, kind: 'gap', stepId: gapStepId, correctCount: Math.max(0, steps.size - 1),
          message: diagnosis ? `The order works. ${diagnosis}` : 'The order works. Recalculate the missing value using the preceding steps.' };
      }
    }
    return { ok: true, kind: 'correct', correctCount: steps.size, message: 'Your steps form a valid mathematical explanation.' };
  }

  // Compute topological layers and directed prerequisite edges so learners can
  // inspect parallel independent branches versus strict prerequisite chains.
  function buildDependencyGraph(problem) {
    const steps = Array.isArray(problem?.steps) ? problem.steps : [];
    const byId = new Map(steps.map((s, idx) => [s.id, { ...s, index: idx }]));
    const depth = new Map();
    const resolveDepth = (id, visiting = new Set()) => {
      if (depth.has(id)) return depth.get(id);
      if (visiting.has(id)) return 0;
      visiting.add(id);
      const step = byId.get(id);
      const reqs = Array.isArray(step?.requires) ? step.requires.filter(r => byId.has(r)) : [];
      const d = reqs.length ? 1 + Math.max(...reqs.map(r => resolveDepth(r, visiting))) : 0;
      visiting.delete(id);
      depth.set(id, d);
      return d;
    };
    const nodes = steps.map((s, idx) => ({
      id: s.id,
      index: idx,
      math: s.math,
      explanation: s.explanation || '',
      requires: Array.isArray(s.requires) ? s.requires.filter(r => byId.has(r)) : [],
      dependents: [],
      layer: resolveDepth(s.id)
    }));
    const nodeById = new Map(nodes.map(n => [n.id, n]));
    const edges = [];
    for (const node of nodes) {
      for (const req of node.requires) {
        const parent = nodeById.get(req);
        if (parent) {
          parent.dependents.push(node.id);
          edges.push({ from: req, to: node.id });
        }
      }
    }
    const maxLayer = nodes.reduce((m, n) => Math.max(m, n.layer), 0);
    const layers = Array.from({ length: maxLayer + 1 }, (_, layer) => nodes.filter(n => n.layer === layer));
    const hasParallelBranches = layers.some(layer => layer.length > 1);
    return { nodes, edges, layers, hasParallelBranches };
  }

  // Synthesise a mathematically sound curve perturbation lab for any scenario
  // that does not declare a custom domain-specific variation.
  function buildFallbackVariation(problem) {
    const s = problem && problem.scene;
    if (!s || !Array.isArray(s.curves) || !s.curves.length) return null;
    const primary = s.curves[0];
    const xMin = Number.isFinite(s.xMin) ? s.xMin : 0;
    const xMax = Number.isFinite(s.xMax) ? s.xMax : 1;
    const yMin = Number.isFinite(s.yMin) ? s.yMin : 0;
    const yMax = Number.isFinite(s.yMax) ? s.yMax : 1;
    const ySpan = Math.max(1e-3, yMax - yMin);
    const xSpan = Math.max(1e-3, xMax - xMin);
    const discrete = s.kind === 'distribution' && s.params?.discrete;
    if (discrete) return null;
    // Detect if the curve is non-constant and crosses zero or has a clear shift effect
    const stepSize = Number((ySpan * 0.15).toPrecision(2));
    const minVal = Number((-stepSize * 2).toPrecision(2));
    const maxVal = Number((stepSize * 2).toPrecision(2));
    const midX = (xMin + xMax) / 2;
    const baseMidY = (() => { try { return primary.fn(midX); } catch (_) { return NaN; } })();
    const shiftMode = Number.isFinite(baseMidY) && s.curves.length >= 2;
    if (shiftMode) {
      const targetCurve = s.curves[1];
      return {
        title: 'Shift the second relationship vertically',
        prompt: `Suppose we shift “${targetCurve.label || 'the second curve'}” upward by +${stepSize}. Before running the model, predict what happens to every y-value on that curve and how its crossing with “${primary.label || 'the first curve'}” behaves.`,
        parameter: { label: 'Vertical shift Δy', unit: '', min: minVal, max: maxVal, step: Number((stepSize / 5).toPrecision(2)), base: 0, test: stepSize },
        predictionOptions: [
          { id: 'shifts-up', label: 'The second curve rises everywhere by Δy, shifting intersection x-values where the curves meet.' },
          { id: 'stays-fixed', label: 'The intersection points stay at the exact same x-coordinates.' },
          { id: 'scales-slope', label: 'The slope of the second curve changes while its intercept stays fixed.' }
        ],
        correctPrediction: 'shifts-up',
        explain: (val) => `Adding Δy = ${val >= 0 ? '+' : '−'}${Math.abs(val).toFixed(2)} translates every output on “${targetCurve.label || 'the second curve'}” vertically without changing its gradient. Because the first curve does not move by the same amount, the equality condition changes and any intersection x-coordinate moves (or may disappear/appear).`,
        evaluate: (val) => ({
          curves: s.curves.map((c, idx) => idx === 1 ? { ...c, label: `${c.label} (${val >= 0 ? '+' : '−'}${Math.abs(val).toFixed(2)})`, fn: x => c.fn(x) + val } : c),
          metrics: [
            { label: 'Vertical shift Δy', base: '0', perturbed: `${val >= 0 ? '+' : '−'}${Math.abs(val).toFixed(2)}` },
            { label: `${targetCurve.label || 'Curve 2'} at mid-x`, base: Number.isFinite(targetCurve.fn(midX)) ? targetCurve.fn(midX).toFixed(2) : '—', perturbed: Number.isFinite(targetCurve.fn(midX) + val) ? (targetCurve.fn(midX) + val).toFixed(2) : '—' }
          ]
        })
      };
    }
    const dxStep = Number((xSpan * 0.15).toPrecision(2));
    return {
      title: 'Explore an input translation f(x − δ)',
      prompt: `Suppose we replace x with (x − δ) using δ = +${dxStep} on “${primary.label || 'the model curve'}”. Before testing it, predict which way the graph moves.`,
      parameter: { label: 'Horizontal shift δ', unit: '', min: Number((-dxStep * 2).toPrecision(2)), max: Number((dxStep * 2).toPrecision(2)), step: Number((dxStep / 5).toPrecision(2)), base: 0, test: dxStep },
      predictionOptions: [
        { id: 'right', label: 'The graph shifts to the right by δ; outputs occur at larger x-values.' },
        { id: 'left', label: 'The graph shifts to the left by δ because of the minus sign.' },
        { id: 'vertical', label: 'The graph shifts vertically upward by δ.' }
      ],
      correctPrediction: 'right',
      explain: (val) => `Replacing x by (x − δ) means x must be ${Math.abs(val).toFixed(2)} ${val >= 0 ? 'larger' : 'smaller'} to feed the same original input into the model. That shifts every landmark (roots, turning points, asymptotes) horizontally by ${val >= 0 ? '+' : '−'}${Math.abs(val).toFixed(2)} while keeping heights unchanged.`,
      evaluate: (val) => ({
        curves: s.curves.map((c, idx) => idx === 0 ? { ...c, label: `${c.label} shifted`, fn: x => c.fn(x - val) } : c),
        metrics: [
          { label: 'Horizontal shift δ', base: '0', perturbed: `${val >= 0 ? '+' : '−'}${Math.abs(val).toFixed(2)}` },
          { label: `Value at x = ${midX.toFixed(2)}`, base: Number.isFinite(baseMidY) ? baseMidY.toFixed(2) : '—', perturbed: (() => { try { const v = primary.fn(midX - val); return Number.isFinite(v) ? v.toFixed(2) : '—'; } catch (_) { return '—'; } })() }
        ]
      })
    };
  }

  return Object.freeze({ parseNumber, hashSeed, rng, shuffle, shuffleSteps, validateOrder, checkAnswers, diagnoseNumericError, buildDependencyGraph, buildFallbackVariation, gapOperationText, LIMITS });
});
