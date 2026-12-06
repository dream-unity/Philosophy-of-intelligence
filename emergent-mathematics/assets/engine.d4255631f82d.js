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

  function classifyNumericError(received, expected, answer = {}) {
    if (!Number.isFinite(received) || !Number.isFinite(expected)) return null;
    const tol = toleranceFor({ value: expected, ...(answer || {}) });
    const diff = Math.abs(received - expected);
    if (diff <= tol) return null;
    // Sign error: right magnitude, opposite sign
    if (Math.abs(expected) > Math.max(tol * 2, 1e-6) && closeEnough(received, -expected, Math.max(tol * 2, Math.abs(expected) * 0.02))) {
      return { code: 'sign', label: 'Sign reversal', cue: 'Check the sign — your magnitude is close, but the sign is reversed.' };
    }
    // Probability complement error: 1 - p instead of p
    const isProb = (answer.unit === '' || !answer.unit) && expected > 0.001 && expected < 0.999 && /probab|tail|chance|p\(/i.test(answer.label || '');
    if (isProb && Math.abs(expected - 0.5) > 0.03 && closeEnough(received, 1 - expected, Math.max(tol * 2, 0.005))) {
      return { code: 'complement', label: 'Probability complement (1 − p)', cue: 'Check which event or tail you computed — your value is close to the complement (1 − p).' };
    }
    // Degrees vs radians mismatch
    if (Math.abs(expected) > 1e-4) {
      const degToRad = received * Math.PI / 180;
      const radToDeg = received * 180 / Math.PI;
      if (closeEnough(degToRad, expected, Math.max(tol * 2, Math.abs(expected) * 0.015)) || closeEnough(radToDeg, expected, Math.max(tol * 2, Math.abs(expected) * 0.015))) {
        return { code: 'angle-units', label: 'Degrees / radians mismatch', cue: 'Check angle units — this is close to a degrees/radians conversion difference.' };
      }
    }
    // Factor of 2 or 1/2 (classic missing factor in ½r²θ, 2t, ½mv², etc.)
    if (Math.abs(expected) > Math.max(tol * 4, 1e-5)) {
      if (closeEnough(received, expected * 2, Math.max(tol * 2, Math.abs(expected) * 0.015)) || closeEnough(received, expected / 2, Math.max(tol * 2, Math.abs(expected) * 0.015))) {
        return { code: 'factor-two', label: 'Factor of 2 or ½', cue: 'Check for a factor of 2 in the formula or derivative.' };
      }
    }
    // Order-of-magnitude / powers of 10 (unit conversion or percent/decimal slip)
    if (Math.abs(expected) > Math.max(tol * 5, 1e-5) && Math.abs(received) > 1e-7) {
      const ratio = Math.abs(received / expected);
      if ([10, 0.1, 100, 0.01].some(f => Math.abs(ratio - f) / f < 0.015)) {
        return { code: 'magnitude', label: 'Power-of-10 / unit scaling', cue: 'Check decimal placement or unit scaling — your answer differs by a power of 10.' };
      }
    }
    // Reciprocal / inverted ratio
    if (Math.abs(expected) > 0.05 && Math.abs(expected - 1) > 0.08 && Math.abs(expected + 1) > 0.08 && Math.abs(received) > 1e-6) {
      if (closeEnough(received, 1 / expected, Math.max(tol * 2, Math.abs(1 / expected) * 0.015))) {
        return { code: 'reciprocal', label: 'Inverted ratio (1 / x)', cue: 'Check the ratio direction — your value is close to the reciprocal of the target.' };
      }
    }
    // Near miss: likely premature rounding
    if (diff <= Math.max(tol * 8, Math.abs(expected) * 0.015)) {
      return { code: 'rounding', label: 'Premature rounding', cue: 'Very close — retain extra intermediate digits before final rounding.' };
    }
    return null;
  }

  function diagnoseNumericError(received, expected, answer = {}) {
    const info = classifyNumericError(received, expected, answer);
    return info ? info.cue : '';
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
      let errorCode = null;
      if (received === null) message = `Enter a number or mathematical expression for ${label}. Leave the unit outside the answer box.`;
      else if (!ok) {
        const info = classifyNumericError(received, expected, answer);
        diagnosis = info ? info.cue : '';
        errorCode = info ? info.code : 'calculation';
        message = diagnosis ? `Check ${label}. ${diagnosis}` : `Check ${label}. Your answer is outside the accepted rounding tolerance.`;
      }
      return { ok, message, diagnosis, errorCode, expected, received };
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
        return { ok: false, kind: 'distractor', errorCode: 'distractor', stepId: id, correctCount,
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
      return { ok: false, kind: 'dependency', errorCode: 'dependency', stepId: step.id, missing: blockedBy, correctCount,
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
        const info = classifyNumericError(received, step.gap.value, step.gap);
        const diagnosis = info ? info.cue : '';
        return { ok: false, kind: 'gap', errorCode: info ? info.code : 'calculation', stepId: gapStepId, correctCount: Math.max(0, steps.size - 1),
          message: diagnosis ? `The order works. ${diagnosis}` : 'The order works. Recalculate the missing value using the preceding steps.' };
      }
    }
    return { ok: true, kind: 'correct', correctCount: steps.size, message: 'Your steps form a valid mathematical explanation.' };
  }

  // Safe symbolic expression compiler supporting free variables, implicit
  // multiplication, unicode operators/superscripts, and standard A-level functions.
  const SYMBOLIC_VARS = Object.freeze(['x', 't', 'u', 'v', 'n', 'k', 'r', 'z', 'y', 's', 'theta', 'p', 'q', 'a', 'b', 'c', 'm', 'h', 'w']);
  function normalizeSymbolic(raw) {
    return String(raw || '').trim()
      .replace(/[−–—]/g, '-')
      .replace(/[×·]/g, '*')
      .replace(/÷/g, '/')
      .replace(/π/g, 'pi')
      .replace(/θ/g, 'theta')
      .replace(/√/g, 'sqrt')
      .replace(/∛/g, 'cbrt')
      .replace(/\*\*/g, '^')
      .replace(/²/g, '^2')
      .replace(/³/g, '^3')
      .replace(/⁴/g, '^4')
      .replace(/⁻¹/g, '^(-1)');
  }

  function parseSymbolic(input, allowedVars = SYMBOLIC_VARS) {
    if (typeof input !== 'string' || !input.trim() || input.length > LIMITS.length) return null;
    const varSet = new Set(allowedVars.map(v => String(v).toLowerCase()));
    const source = normalizeSymbolic(input);
    const tokens = [];
    let cursor = 0;
    while (cursor < source.length) {
      const rest = source.slice(cursor);
      const ws = /^\s+/.exec(rest);
      if (ws) { cursor += ws[0].length; continue; }
      const num = /^(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?/.exec(rest);
      if (num) {
        const value = Number(num[0]);
        if (!Number.isFinite(value)) return null;
        tokens.push({ type: 'number', value });
        cursor += num[0].length;
      } else {
        const ident = /^[a-zA-Z][a-zA-Z0-9_]*/.exec(rest);
        if (ident) {
          const name = ident[0].toLowerCase();
          if (hasOwn(FUNCTIONS, name)) tokens.push({ type: 'fn', value: name });
          else if (hasOwn(CONSTANTS, name) && !varSet.has(name)) tokens.push({ type: 'const', value: CONSTANTS[name] });
          else if (hasOwn(CONSTANTS, name)) tokens.push({ type: 'const', value: CONSTANTS[name], varName: name });
          else if (varSet.has(name)) tokens.push({ type: 'var', value: name });
          else if (name.length > 1 && [...name].every(ch => varSet.has(ch) || hasOwn(CONSTANTS, ch))) {
            // Split juxtaposed single-letter variables like "xy" or "ut"
            for (const ch of name) {
              if (hasOwn(CONSTANTS, ch) && !varSet.has(ch)) tokens.push({ type: 'const', value: CONSTANTS[ch] });
              else tokens.push({ type: 'var', value: ch });
            }
          } else return null;
          cursor += ident[0].length;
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
    const usedVars = new Set();
    const peek = type => tokens[index] && tokens[index].type === type;
    const fail = () => { throw new Error('Invalid symbolic expression.'); };
    const nested = op => {
      depth += 1;
      if (depth > LIMITS.depth) fail();
      try { return op(); } finally { depth -= 1; }
    };
    const take = type => { if (!peek(type)) fail(); return tokens[index++]; };
    function expression() {
      let node = product();
      while (peek('+') || peek('-')) {
        const op = tokens[index++].type;
        const right = product();
        const left = node;
        node = env => op === '+' ? left(env) + right(env) : left(env) - right(env);
      }
      return node;
    }
    function product() {
      let node = unary();
      while (index < tokens.length) {
        if (peek('*') || peek('/')) {
          const op = tokens[index++].type;
          const right = unary();
          const left = node;
          node = env => op === '*' ? left(env) * right(env) : left(env) / right(env);
        } else if (peek('(') || peek('fn') || peek('var') || peek('const')) {
          const right = unary();
          const left = node;
          node = env => left(env) * right(env);
        } else break;
      }
      return node;
    }
    function unary() {
      if (peek('+') || peek('-')) {
        const neg = tokens[index++].type === '-';
        const child = nested(unary);
        return neg ? env => -child(env) : child;
      }
      return power();
    }
    function power() {
      const base = primary();
      if (!peek('^')) return base;
      index += 1;
      const exp = nested(unary);
      return env => {
        const eVal = exp(env);
        if (!Number.isFinite(eVal) || Math.abs(eVal) > LIMITS.exponent) return NaN;
        return Math.pow(base(env), eVal);
      };
    }
    function primary() {
      if (peek('number')) { const val = tokens[index++].value; return () => val; }
      if (peek('const')) {
        const tok = tokens[index++];
        return env => (tok.varName && env && Number.isFinite(env[tok.varName])) ? env[tok.varName] : tok.value;
      }
      if (peek('var')) {
        const name = tokens[index++].value;
        usedVars.add(name);
        return env => (env && Number.isFinite(env[name])) ? env[name] : NaN;
      }
      if (peek('fn')) {
        const name = tokens[index++].value;
        take('(');
        const arg = nested(expression);
        take(')');
        return env => FUNCTIONS[name](arg(env));
      }
      if (peek('(')) {
        index += 1;
        const inner = nested(expression);
        take(')');
        return inner;
      }
      return fail();
    }
    try {
      const fn = expression();
      if (index !== tokens.length) return null;
      return {
        evaluate: (env = {}) => {
          const val = fn(env);
          return Number.isFinite(val) ? val : NaN;
        },
        vars: [...usedVars],
        source
      };
    } catch (_) { return null; }
  }

  function probePoints(xMin, xMax, count = 19) {
    const lo = Number.isFinite(xMin) ? xMin : -4;
    const hi = Number.isFinite(xMax) && xMax > lo ? xMax : lo + 8;
    const span = hi - lo;
    const rand = rng(49157);
    const pts = [];
    for (let i = 0; i < count; i++) {
      const t = (i + 0.17 + 0.66 * rand()) / count;
      pts.push(lo + span * t);
    }
    return pts;
  }

  function functionsEquivalent(fnA, fnB, xMin = -4, xMax = 4, relTol = 1e-4) {
    const pts = probePoints(xMin, xMax, 21);
    let matched = 0;
    for (const x of pts) {
      let a, b;
      try { a = fnA(x); b = fnB(x); } catch (_) { continue; }
      if (!Number.isFinite(a) || !Number.isFinite(b)) continue;
      const scale = Math.max(1, Math.abs(a), Math.abs(b));
      if (Math.abs(a - b) > relTol * scale + 1e-6) return false;
      matched += 1;
    }
    return matched >= 6;
  }

  function expressionsEquivalent(rawA, rawB, primaryVar = 'x', domain = [-4, 4]) {
    const a = typeof rawA === 'string' ? parseSymbolic(rawA) : rawA;
    const b = typeof rawB === 'string' ? parseSymbolic(rawB) : rawB;
    if (!a || !b) return false;
    const varA = a.vars.length === 1 ? a.vars[0] : primaryVar;
    const varB = b.vars.length === 1 ? b.vars[0] : primaryVar;
    if (a.vars.length > 1 || b.vars.length > 1) {
      const allVars = [...new Set([...a.vars, ...b.vars])];
      const rand = rng(73121);
      let matched = 0;
      for (let i = 0; i < 20; i++) {
        const env = {};
        for (const v of allVars) env[v] = domain[0] + (domain[1] - domain[0]) * rand();
        const va = a.evaluate(env), vb = b.evaluate(env);
        if (!Number.isFinite(va) || !Number.isFinite(vb)) continue;
        if (Math.abs(va - vb) > 1e-4 * Math.max(1, Math.abs(va), Math.abs(vb)) + 1e-6) return false;
        matched += 1;
      }
      return matched >= 6;
    }
    return functionsEquivalent(x => a.evaluate({ [varA]: x }), x => b.evaluate({ [varB]: x }), domain[0], domain[1]);
  }

  function verifyWorkingLine(rawLine, problem) {
    const cleaned = String(rawLine || '').trim();
    if (!cleaned) return { ok: false, kind: 'empty', label: 'Enter a line', message: 'Type an algebraic expression or equation from your working (e.g. an equivalent form or derivative).' };
    if (!problem || !problem.scene) return { ok: false, kind: 'unavailable', label: 'Unavailable', message: 'No model is active for symbolic checking.' };
    const s = problem.scene;
    const xMin = Number.isFinite(s.xMin) ? s.xMin : -4;
    const xMax = Number.isFinite(s.xMax) ? s.xMax : 4;
    const span = Math.max(1e-3, xMax - xMin);
    const hStep = Math.max(1e-5, span * 1e-4);

    // Strip optional LHS function labels like "h(t) =", "h'(t) =", "dy/dx =", "y ="
    let exprText = cleaned;
    let equationSides = null;
    if (cleaned.includes('=')) {
      const parts = cleaned.split('=');
      if (parts.length !== 2) {
        return { ok: false, kind: 'syntax', label: 'Single equation needed', message: 'Check one expression or one equation (a single "=" sign) at a time.' };
      }
      const lhs = parts[0].trim();
      const rhs = parts[1].trim();
      const isLabelLhs = /^(?:[a-zA-Z](?:['′″"]{1,2})?(?:\([a-zA-Zθ]+\))?|d[a-zA-Z]\/d[a-zA-Z]|d2[a-zA-Z]\/d[a-zA-Z]2)$/i.test(lhs);
      if (isLabelLhs) {
        exprText = rhs;
      } else {
        equationSides = [lhs, rhs];
      }
    }

    const primary = s.curves?.[0]?.fn;
    const secondary = s.curves?.[1]?.fn;

    if (equationSides) {
      const leftC = parseSymbolic(equationSides[0]);
      const rightC = parseSymbolic(equationSides[1]);
      if (!leftC || !rightC) {
        return { ok: false, kind: 'syntax', label: 'Could not parse equation', message: 'Use standard algebraic notation such as 20 - 4t = 0, -2(t - 5)^2 + 55, or sin(x) = 0.5.' };
      }
      const vName = leftC.vars[0] || rightC.vars[0] || 'x';
      const diffFn = x => leftC.evaluate({ [vName]: x }) - rightC.evaluate({ [vName]: x });
      // Check if learner wrote an algebraic identity (e.g. completed square = expanded form)
      if (functionsEquivalent(x => leftC.evaluate({ [vName]: x }), x => rightC.evaluate({ [vName]: x }), xMin, xMax)) {
        if (primary && functionsEquivalent(x => leftC.evaluate({ [vName]: x }), primary, xMin, xMax)) {
          return { ok: true, kind: 'model-identity', label: 'Valid equivalent form', message: 'Both sides are identically equal and match the scenario’s model across its domain.' };
        }
        return { ok: true, kind: 'identity', label: 'Algebraic identity holds', message: 'Both sides are algebraically equivalent across the domain.' };
      }
      // Check if equation corresponds to f'(x) = 0 (or non-zero scalar multiple of f'(x))
      if (primary) {
        const derivFn = x => (primary(x + hStep) - primary(x - hStep)) / (2 * hStep);
        const testX = xMin + span * 0.37;
        const d0 = diffFn(testX), f0 = derivFn(testX);
        if (Number.isFinite(d0) && Number.isFinite(f0) && Math.abs(f0) > 1e-5) {
          const ratio = d0 / f0;
          if (Math.abs(ratio) > 1e-5 && functionsEquivalent(diffFn, x => ratio * derivFn(x), xMin, xMax, 1e-3)) {
            return { ok: true, kind: 'stationary-equation', label: 'Valid stationary-point equation', message: 'Your equation is equivalent to setting the model’s rate of change to zero.' };
          }
        }
        // Check if equation represents curve intersection f1(x) = f2(x)
        if (secondary) {
          const interFn = x => primary(x) - secondary(x);
          const i0 = interFn(testX);
          if (Number.isFinite(d0) && Number.isFinite(i0) && Math.abs(i0) > 1e-5) {
            const ratio = d0 / i0;
            if (Math.abs(ratio) > 1e-5 && functionsEquivalent(diffFn, x => ratio * interFn(x), xMin, xMax, 1e-3)) {
              return { ok: true, kind: 'intersection-equation', label: 'Valid intersection condition', message: 'Your equation correctly sets the two relationships equal to each other.' };
            }
          }
        }
      }
      // Check if equation is satisfied at the scenario's primary numerical solution (without being trivial)
      const ans0 = problem.answers?.[0]?.value;
      if (Number.isFinite(ans0) && leftC.vars.length + rightC.vars.length > 0) {
        const atSol = diffFn(ans0);
        const elsewhere = diffFn(ans0 + 1.37);
        if (Number.isFinite(atSol) && Math.abs(atSol) < 1e-3 && Number.isFinite(elsewhere) && Math.abs(elsewhere) > 1e-2) {
          return { ok: true, kind: 'solution-equation', label: 'Consistent with the solution', message: 'Your equation is satisfied by the scenario’s target value and is non-trivial.' };
        }
      }
      return { ok: false, kind: 'mismatch', label: 'Check equation', message: 'This equation does not match an identity of the model, its rate-of-change condition, or the target relation. Check signs and coefficients.' };
    }

    const compiled = parseSymbolic(exprText);
    if (!compiled) {
      return { ok: false, kind: 'syntax', label: 'Could not parse expression', message: 'Use standard algebraic notation such as -2(t - 5)^2 + 55, 20 - 4t, sqrt(x), or exp(-0.5*t).' };
    }
    const vName = compiled.vars[0] || 'x';
    const userFn = x => compiled.evaluate({ [vName]: x });

    if (primary) {
      if (functionsEquivalent(userFn, primary, xMin, xMax)) {
        return { ok: true, kind: 'model-equivalent', label: 'Equivalent to the model', message: 'Your expression matches the scenario’s model curve identically across its domain (valid algebraic rearrangement such as completing the square or factoring).' };
      }
      const d1 = x => (primary(x + hStep) - primary(x - hStep)) / (2 * hStep);
      if (functionsEquivalent(userFn, d1, xMin, xMax, 5e-4)) {
        return { ok: true, kind: 'derivative-equivalent', label: 'Valid first derivative', message: 'Your expression matches the first derivative (rate of change) of the model across its domain.' };
      }
      const d2 = x => (primary(x + hStep) - 2 * primary(x) + primary(x - hStep)) / (hStep * hStep);
      if (functionsEquivalent(userFn, d2, xMin, xMax, 2e-3)) {
        return { ok: true, kind: 'second-derivative-equivalent', label: 'Valid second derivative', message: 'Your expression matches the second derivative (concavity / acceleration) of the model.' };
      }
    }
    if (secondary && functionsEquivalent(userFn, secondary, xMin, xMax)) {
      return { ok: true, kind: 'secondary-equivalent', label: 'Matches second curve', message: 'Your expression matches the secondary relationship in the scenario.' };
    }
    if (!compiled.vars.length) {
      const val = compiled.evaluate({});
      const matchStep = (problem.steps || []).find(st => {
        const rhs = String(st.math || '').split('=').pop();
        const parsed = parseNumber(rhs?.replace(/[a-zA-Z°%²³]+$/g, '').trim());
        return parsed !== null && closeEnough(val, parsed, Math.max(1e-2, Math.abs(parsed) * 0.005));
      });
      if (matchStep) {
        return { ok: true, kind: 'intermediate-value', label: 'Matches an intermediate quantity', message: 'That constant value matches a valid intermediate calculation in this scenario.' };
      }
    }
    return { ok: false, kind: 'mismatch', label: 'Not equivalent yet', message: 'That expression is not algebraically equivalent to the model or its derivatives. Double-check signs, powers, or coefficients.' };
  }

  // Build a "Spot the flaw" proof/reasoning critique challenge for any scenario.
  const FALLACY_POOL = Object.freeze([
    'A sign or subtraction order was reversed during rearrangement.',
    'A required factor (such as ½, 2, or the chain-rule inner derivative) was omitted.',
    'The wrong domain, boundary condition, or complementary event was applied.',
    'Two quantities were treated as independent or commutative when order matters.',
    'An intermediate result was substituted before its governing relation was established.'
  ]);

  function mutateStepForFlaw(step, seed) {
    const math = String(step?.math || '');
    // Try flipping a clear operator sign
    if (/[−-]/.test(math) && !/^[^=]+=\s*[−-]/.test(math)) {
      return {
        math: math.replace(/\s[−-]\s/, ' + '),
        explanation: 'A subtraction sign was turned into addition, reversing the direction of the term.'
      };
    }
    if (/\s\+\s/.test(math)) {
      return {
        math: math.replace(/\s\+\s/, ' − '),
        explanation: 'An addition was replaced by subtraction, breaking the algebraic balance.'
      };
    }
    // Try doubling/halving a standalone numeric value on the RHS
    const numMatch = math.match(/(=[^=]*?)(-?\d+(?:\.\d+)?)/);
    if (numMatch) {
      const original = Number(numMatch[2]);
      if (Number.isFinite(original) && Math.abs(original) > 0.05) {
        const mutated = original < 0 ? Math.abs(original) : Number((original * 2).toFixed(3));
        return {
          math: math.replace(numMatch[0], numMatch[1] + String(mutated)),
          explanation: original < 0
            ? 'The negative sign was dropped when evaluating this quantity.'
            : 'A factor of 2 error was introduced when evaluating the expression.'
        };
      }
    }
    return {
      math: math + ' (ignoring sign & domain limits)',
      explanation: 'Valid domain and sign restrictions must be preserved at this step.'
    };
  }

  function buildFlawChallenge(problem, seed = 1) {
    const steps = Array.isArray(problem?.steps) ? problem.steps : [];
    if (!steps.length) return null;
    const rand = rng(hashSeed(seed) ^ 0x51f29a);
    const distractors = Array.isArray(problem.distractors) ? problem.distractors.filter(d => d && d.math) : [];
    let flawIndex = steps.length > 2 ? 1 + Math.floor(rand() * (steps.length - 1)) : 0;
    let flawedMath = '';
    let trueReason = '';
    let repairStep = steps[flawIndex];

    if (distractors.length) {
      const picked = distractors[Math.floor(rand() * distractors.length)];
      flawedMath = picked.math;
      trueReason = picked.explanation || 'This step contradicts the governing mathematical relationship of the model.';
      // Try aligning the distractor to the most topically similar step by shared tokens
      const tokensOf = str => new Set(String(str).toLowerCase().match(/[a-z]+/g) || []);
      const dTokens = tokensOf(picked.math + ' ' + (picked.explanation || ''));
      let bestIdx = flawIndex, bestScore = -1;
      steps.forEach((st, idx) => {
        const sTokens = tokensOf(st.math + ' ' + (st.explanation || ''));
        let score = 0;
        for (const t of dTokens) if (sTokens.has(t)) score += 1;
        if (score > bestScore) { bestScore = score; bestIdx = idx; }
      });
      flawIndex = bestIdx;
      repairStep = steps[flawIndex];
    } else {
      const mut = mutateStepForFlaw(steps[flawIndex], seed);
      flawedMath = mut.math;
      trueReason = mut.explanation;
    }

    const lines = steps.map((st, idx) => ({
      index: idx,
      id: st.id,
      math: idx === flawIndex ? flawedMath : st.math,
      originalMath: st.math,
      explanation: st.explanation,
      isFlawed: idx === flawIndex
    }));

    const redHerrings = shuffle(
      FALLACY_POOL.filter(r => r.toLowerCase().slice(0, 18) !== trueReason.toLowerCase().slice(0, 18)),
      hashSeed(seed) + 773
    ).slice(0, 2);
    const reasonOptions = shuffle([
      { id: 'true', label: trueReason },
      { id: 'decoy-1', label: redHerrings[0] },
      { id: 'decoy-2', label: redHerrings[1] }
    ], hashSeed(seed) + 919);

    return {
      lines,
      flawIndex,
      flawedIndex: flawIndex,
      correctReasonId: 'true',
      repairedStep: repairStep,
      repairMath: repairStep.math,
      repairExplanation: repairStep.explanation,
      trueReason,
      reasonOptions
    };
  }

  function checkFlawChoice(challenge, selectedIndex, selectedReasonId) {
    if (!challenge) return { ok: false, kind: 'invalid', message: 'No critique challenge is active.' };
    if (!Number.isInteger(selectedIndex) || selectedIndex < 0 || selectedIndex >= challenge.lines.length) {
      return { ok: false, kind: 'incomplete', message: 'First select the line in the worked reasoning that contains a mathematical flaw.' };
    }
    if (!selectedReasonId) {
      return { ok: false, kind: 'incomplete', message: 'Now choose the mathematical reason explaining why that line is invalid.' };
    }
    if (selectedIndex !== challenge.flawIndex) {
      return {
        ok: false, kind: 'wrong-line', errorCode: 'flaw-missed',
        message: `Line ${selectedIndex + 1} is mathematically valid (${challenge.lines[selectedIndex].explanation}). Inspect the other steps closely for a broken identity, sign, or condition.`
      };
    }
    if (selectedReasonId !== 'true') {
      return {
        ok: false, kind: 'wrong-reason', errorCode: 'flaw-missed',
        message: `You found the flawed line (Line ${selectedIndex + 1})! Re-examine which mathematical principle it actually violates.`
      };
    }
    return {
      ok: true, kind: 'correct',
      message: `Sharp catch. Line ${challenge.flawIndex + 1} breaks down because: ${challenge.trueReason}`
    };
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

  // Semantic mathematical perturbation synthesizer: builds a rich, mathematically
  // faithful interactive what-if lab tailored to each syllabus section & scene kind
  // (including discrete distributions, continuous densities, calculus, transformations,
  // multi-curve intersections, and kinematics/mechanics).
  function buildDomainVariation(problem) {
    const s = problem && problem.scene;
    if (!s || !Array.isArray(s.curves) || !s.curves.length) return null;
    const primary = s.curves[0];
    const xMin = Number.isFinite(s.xMin) ? s.xMin : 0;
    const xMax = Number.isFinite(s.xMax) ? s.xMax : 1;
    const yMin = Number.isFinite(s.yMin) ? s.yMin : 0;
    const yMax = Number.isFinite(s.yMax) ? s.yMax : 1;
    const xSpan = Math.max(1e-3, xMax - xMin);
    const ySpan = Math.max(1e-3, yMax - yMin);
    const midX = (xMin + xMax) / 2;
    const sec = String(problem.sectionId || '');
    const safeEval = (fn, x) => { try { const v = fn(x); return Number.isFinite(v) ? v : NaN; } catch (_) { return NaN; } };

    // 1. Discrete probability distributions (binomial, Poisson, geometric, discrete tables)
    if (s.kind === 'distribution' && s.params?.discrete) {
      const kLo = Math.ceil(xMin);
      const kHi = Math.floor(xMax);
      const support = [];
      for (let k = kLo; k <= Math.min(kLo + 40, kHi); k++) {
        const p = safeEval(primary.fn, k);
        if (Number.isFinite(p) && p >= 0) support.push([k, p]);
      }
      const totalP = support.reduce((acc, [, p]) => acc + p, 0);
      if (support.length >= 2 && totalP > 1e-6) {
        const baseMean = support.reduce((acc, [k, p]) => acc + k * p, 0) / totalP;
        const splitK = Math.ceil(baseMean);
        const baseTail = support.filter(([k]) => k >= splitK).reduce((acc, [, p]) => acc + p, 0) / totalP;
        const tiltedMap = lam => {
          const raw = support.map(([k, p]) => [k, p * Math.exp(lam * (k - baseMean))]);
          const z = raw.reduce((acc, [, w]) => acc + w, 0) || 1;
          const map = new Map(raw.map(([k, w]) => [k, w / z]));
          const mean = raw.reduce((acc, [k, w]) => acc + k * (w / z), 0);
          const tail = raw.filter(([k]) => k >= splitK).reduce((acc, [, w]) => acc + (w / z), 0);
          return { map, mean, tail };
        };
        return {
          title: 'Tilt the discrete distribution toward higher outcomes',
          prompt: `Suppose we shift probability weight toward larger outcomes (exponential tilt λ = +0.4) while keeping total probability ΣP(X = k) = 1. Before testing, predict how the mean E(X) and upper-tail probability P(X ≥ ${splitK}) respond.`,
          parameter: { label: 'Distribution tilt λ', unit: '', min: -0.6, max: 0.6, step: 0.1, base: 0, test: 0.4 },
          predictionOptions: [
            { id: 'both-rise', label: `Both E(X) and P(X ≥ ${splitK}) increase while lower-tail bars shrink so ΣP stays equal to 1.` },
            { id: 'sum-grows', label: 'Every bar rises together so the total probability becomes greater than 1.' },
            { id: 'mean-fixed', label: 'The mean E(X) stays unchanged and only the variance changes.' }
          ],
          correctPrediction: 'both-rise',
          explain: val => {
            const { mean, tail } = tiltedMap(val);
            return `Re-weighting by e^(λ(k − μ)) with λ = ${val >= 0 ? '+' : '−'}${Math.abs(val).toFixed(1)} transfers probability mass ${val >= 0 ? 'rightward' : 'leftward'} while normalising ΣP = 1. The expectation shifts from ${baseMean.toFixed(2)} to ${mean.toFixed(2)} and P(X ≥ ${splitK}) moves from ${baseTail.toFixed(3)} to ${tail.toFixed(3)}.`;
          },
          evaluate: val => {
            const { map, mean, tail } = tiltedMap(val);
            return {
              curves: [{ label: `Tilted P(X) (λ=${val.toFixed(1)})`, fn: k => map.get(Math.round(k)) ?? 0 }],
              metrics: [
                { label: 'Mean E(X)', base: baseMean.toFixed(2), perturbed: mean.toFixed(2) },
                { label: `P(X ≥ ${splitK})`, base: baseTail.toFixed(3), perturbed: tail.toFixed(3) },
                { label: 'Total probability', base: '1.000', perturbed: '1.000' }
              ]
            };
          }
        };
      }
    }

    // 2. Continuous probability densities (normal, continuous RV, sampling, hypothesis tests)
    if (s.kind === 'distribution' && !s.params?.discrete) {
      const samples = 60;
      const dx = xSpan / samples;
      let area = 0, weighted = 0, basePeak = 0;
      for (let i = 0; i <= samples; i++) {
        const x = xMin + i * dx;
        const y = safeEval(primary.fn, x);
        if (Number.isFinite(y) && y >= 0) {
          const w = (i === 0 || i === samples) ? 0.5 : 1;
          area += w * y * dx;
          weighted += w * x * y * dx;
          if (y > basePeak) basePeak = y;
        }
      }
      const mu = area > 1e-6 ? weighted / area : midX;
      return {
        title: 'Stretch the spread while conserving total area = 1',
        prompt: 'Suppose the distribution’s spread scales by a factor s = 1.5 around its centre while total probability area stays equal to 1. Before testing, predict what happens to the peak density height and the tails.',
        parameter: { label: 'Spread scale s', unit: '×', min: 0.6, max: 1.8, step: 0.1, base: 1, test: 1.5 },
        predictionOptions: [
          { id: 'flatter-wider', label: 'The curve widens and its peak drops by 1/s so total area remains 1; tail probabilities grow.' },
          { id: 'taller-wider', label: 'The curve widens while keeping the exact same peak density height.' },
          { id: 'narrower', label: 'Increasing s narrows the curve toward the centre.' }
        ],
        correctPrediction: 'flatter-wider',
        explain: val => `Replacing f(x) by (1/s)·f(μ + (x − μ)/s) with s = ${val.toFixed(1)}× scales horizontal spread by ${val.toFixed(1)}× and vertical peak density by ${(1 / val).toFixed(2)}× (from ${basePeak.toFixed(3)} to ${(basePeak / val).toFixed(3)}), strictly preserving total probability area = 1.`,
        evaluate: val => ({
          curves: [{ label: `Spread ×${val.toFixed(1)}`, fn: x => safeEval(primary.fn, mu + (x - mu) / val) / val }],
          metrics: [
            { label: 'Spread factor', base: '1.0×', perturbed: `${val.toFixed(1)}×` },
            { label: 'Peak density', base: basePeak.toFixed(3), perturbed: (basePeak / val).toFixed(3) },
            { label: 'Total area', base: '1.00', perturbed: '1.00' }
          ]
        })
      };
    }

    // 3. Calculus: Differentiation & Integration — amplitude scaling k·f(x)
    if (/(?:9709-(?:1\.7|1\.8|2\.4|2\.5|3\.4|3\.5)|9231-(?:2\.3|2\.4))/.test(sec)) {
      const h = Math.max(1e-4, xSpan * 1e-3);
      const baseMid = safeEval(primary.fn, midX);
      const baseSlope = (safeEval(primary.fn, midX + h) - safeEval(primary.fn, midX - h)) / (2 * h);
      let baseArea = 0;
      const nInt = 40, dx = xSpan / nInt;
      for (let i = 0; i <= nInt; i++) {
        const y = safeEval(primary.fn, xMin + i * dx);
        if (Number.isFinite(y)) baseArea += ((i === 0 || i === nInt) ? 0.5 : 1) * y * dx;
      }
      return {
        title: 'Scale the function vertically by k · f(x)',
        prompt: 'Suppose we multiply the function by k = 2 across its domain. Before running the model, predict how its zero-crossings, local gradient f′(x), and signed integral ∫f(x) dx respond.',
        parameter: { label: 'Vertical scale k', unit: '×', min: 0.5, max: 2.5, step: 0.25, base: 1, test: 2 },
        predictionOptions: [
          { id: 'linear-scale', label: 'Roots stay at the same x-values, while every height, gradient, and signed area scales by k.' },
          { id: 'roots-shift', label: 'Every root shifts right by k and the area scales by k².' },
          { id: 'slope-fixed', label: 'Heights double while gradients and areas stay unchanged.' }
        ],
        correctPrediction: 'linear-scale',
        explain: val => `Both differentiation and integration are linear operators: d/dx[k·f(x)] = k·f′(x) and ∫k·f(x)dx = k·∫f(x)dx. Scaling by k = ${val.toFixed(2)}× leaves every root f(x) = 0 fixed while multiplying mid-domain slope (${Number.isFinite(baseSlope) ? baseSlope.toFixed(2) : '—'} → ${Number.isFinite(baseSlope) ? (baseSlope * val).toFixed(2) : '—'}) and signed area (${baseArea.toFixed(2)} → ${(baseArea * val).toFixed(2)}) by ${val.toFixed(2)}.`,
        evaluate: val => ({
          curves: s.curves.map((c, idx) => idx === 0 ? { ...c, label: `${val.toFixed(2)}× ${c.label || 'f(x)'}`, fn: x => val * safeEval(c.fn, x) } : c),
          metrics: [
            { label: 'Scale factor k', base: '1.00×', perturbed: `${val.toFixed(2)}×` },
            { label: 'Mid-domain slope', base: Number.isFinite(baseSlope) ? baseSlope.toFixed(2) : '—', perturbed: Number.isFinite(baseSlope) ? (baseSlope * val).toFixed(2) : '—' },
            { label: 'Signed area ∫f dx', base: baseArea.toFixed(2), perturbed: (baseArea * val).toFixed(2) }
          ]
        })
      };
    }

    // 4. Functions, Trigonometry & Hyperbolics — horizontal stretch f(c·x)
    if (/(?:9709-(?:1\.2|1\.5|2\.3|3\.3)|9231-(?:1\.2|2\.1))/.test(sec) && s.curves.length === 1) {
      const f0 = safeEval(primary.fn, 0);
      const baseMid = safeEval(primary.fn, midX);
      return {
        title: 'Compress or stretch the input horizontally: f(c · x)',
        prompt: 'Suppose we replace x with c·x using c = 2. Before testing on the graph, predict how horizontal features and the y-intercept behave.',
        parameter: { label: 'Input factor c', unit: '×', min: 0.5, max: 2.5, step: 0.25, base: 1, test: 2 },
        predictionOptions: [
          { id: 'compress', label: 'The graph compresses horizontally by factor 1/c toward the y-axis, while f(0) stays fixed.' },
          { id: 'stretch', label: 'The graph stretches horizontally wider by factor c.' },
          { id: 'vertical-double', label: 'All y-values double while x-positions stay fixed.' }
        ],
        correctPrediction: 'compress',
        explain: val => `Multiplying the input by c = ${val.toFixed(2)} reaches each original output at x/c instead of x — compressing horizontal distances by ${(1 / val).toFixed(2)}× (or stretching when c < 1). At x = 0, c·0 = 0 so the y-intercept stays invariant.`,
        evaluate: val => ({
          curves: [{ ...primary, label: `${primary.label || 'f'}(${val.toFixed(2)}x)`, fn: x => safeEval(primary.fn, val * x) }],
          metrics: [
            { label: 'Horizontal scale', base: '1.00×', perturbed: `${(1 / val).toFixed(2)}×` },
            { label: 'Value at x = 0', base: Number.isFinite(f0) ? f0.toFixed(2) : '—', perturbed: Number.isFinite(f0) ? f0.toFixed(2) : '—' },
            { label: `Value at x = ${midX.toFixed(1)}`, base: Number.isFinite(baseMid) ? baseMid.toFixed(2) : '—', perturbed: (() => { const v = safeEval(primary.fn, val * midX); return Number.isFinite(v) ? v.toFixed(2) : '—'; })() }
          ]
        })
      };
    }

    // 5. Multi-curve systems: vertical shift Δy on secondary curve to explore intersections
    const baseMidY = safeEval(primary.fn, midX);
    if (Number.isFinite(baseMidY) && s.curves.length >= 2) {
      const targetCurve = s.curves[1];
      const stepSize = Number(Math.max(0.1, ySpan * 0.15).toPrecision(2));
      const minVal = Number((-stepSize * 2).toPrecision(2));
      const maxVal = Number((stepSize * 2).toPrecision(2));
      const base2 = safeEval(targetCurve.fn, midX);
      return {
        title: 'Shift the second relationship vertically',
        prompt: `Suppose we shift “${targetCurve.label || 'the second curve'}” upward by +${stepSize}. Before running the model, predict what happens to every y-value on that curve and its crossings with “${primary.label || 'the first curve'}”.`,
        parameter: { label: 'Vertical shift Δy', unit: '', min: minVal, max: maxVal, step: Number(Math.max(0.02, stepSize / 5).toPrecision(2)), base: 0, test: stepSize },
        predictionOptions: [
          { id: 'shifts-up', label: 'The second curve rises everywhere by Δy, shifting intersection x-values where the curves meet.' },
          { id: 'stays-fixed', label: 'The intersection points stay at the exact same x-coordinates.' },
          { id: 'scales-slope', label: 'The slope of the second curve changes while its intercept stays fixed.' }
        ],
        correctPrediction: 'shifts-up',
        explain: val => `Adding Δy = ${val >= 0 ? '+' : '−'}${Math.abs(val).toFixed(2)} translates every output on “${targetCurve.label || 'the second curve'}” vertically without altering its gradient. Because the first curve does not move, the equality condition changes and any intersection x-coordinate shifts (or may merge/disappear).`,
        evaluate: val => ({
          curves: s.curves.map((c, idx) => idx === 1 ? { ...c, label: `${c.label} (${val >= 0 ? '+' : '−'}${Math.abs(val).toFixed(2)})`, fn: x => safeEval(c.fn, x) + val } : c),
          metrics: [
            { label: 'Vertical shift Δy', base: '0', perturbed: `${val >= 0 ? '+' : '−'}${Math.abs(val).toFixed(2)}` },
            { label: `${targetCurve.label || 'Curve 2'} at mid-x`, base: Number.isFinite(base2) ? base2.toFixed(2) : '—', perturbed: Number.isFinite(base2) ? (base2 + val).toFixed(2) : '—' }
          ]
        })
      };
    }

    // 6. Single continuous curve: vertical translation Δc tracking zero-crossings OR input translation f(x - δ)
    const countCrossings = fn => {
      let c = 0, prev = safeEval(fn, xMin);
      for (let i = 1; i <= 60; i++) {
        const curr = safeEval(fn, xMin + (i / 60) * xSpan);
        if (Number.isFinite(prev) && Number.isFinite(curr) && prev * curr <= 0 && (prev !== 0 || curr !== 0)) c++;
        prev = curr;
      }
      return c;
    };
    const baseCrossings = countCrossings(primary.fn);
    if (/(?:9709-(?:1\.1|3\.1)|9231-1\.1)/.test(sec) || baseCrossings >= 1) {
      const dyStep = Number(Math.max(0.2, ySpan * 0.18).toPrecision(2));
      return {
        title: 'Shift the constraint vertically by Δc',
        prompt: `Suppose we add Δc = +${dyStep} to “${primary.label || 'the model curve'}”. Before testing on the graph, predict how its vertical height, gradient, and horizontal zero-crossings respond.`,
        parameter: { label: 'Vertical shift Δc', unit: '', min: Number((-dyStep * 2).toPrecision(2)), max: Number((dyStep * 2).toPrecision(2)), step: Number(Math.max(0.05, dyStep / 4).toPrecision(2)), base: 0, test: dyStep },
        predictionOptions: [
          { id: 'roots-change', label: 'Every height shifts by Δc with identical slope, which moves or changes the number of zero-crossings.' },
          { id: 'roots-same', label: 'Zero-crossings stay at the same x-values because the shape did not stretch.' },
          { id: 'slope-changes', label: 'The gradient increases by Δc at every point.' }
        ],
        correctPrediction: 'roots-change',
        explain: val => {
          const nextCross = countCrossings(x => safeEval(primary.fn, x) + val);
          return `Adding a constant Δc = ${val >= 0 ? '+' : '−'}${Math.abs(val).toFixed(2)} preserves f′(x) everywhere while lifting or lowering the graph relative to y = 0. Zero-crossings on the visible window go from ${baseCrossings} to ${nextCross}.`;
        },
        evaluate: val => {
          const fn = x => safeEval(primary.fn, x) + val;
          return {
            curves: [{ ...primary, label: `${primary.label || 'f(x)'} ${val >= 0 ? '+' : '−'} ${Math.abs(val).toFixed(2)}`, fn }],
            metrics: [
              { label: 'Vertical shift Δc', base: '0', perturbed: `${val >= 0 ? '+' : '−'}${Math.abs(val).toFixed(2)}` },
              { label: `Value at x = ${midX.toFixed(1)}`, base: Number.isFinite(baseMidY) ? baseMidY.toFixed(2) : '—', perturbed: Number.isFinite(baseMidY) ? (baseMidY + val).toFixed(2) : '—' },
              { label: 'Visible zero-crossings', base: String(baseCrossings), perturbed: String(countCrossings(fn)) }
            ]
          };
        }
      };
    }

    const dxStep = Number(Math.max(0.1, xSpan * 0.15).toPrecision(2));
    return {
      title: 'Explore an input translation f(x − δ)',
      prompt: `Suppose we replace x with (x − δ) using δ = +${dxStep} on “${primary.label || 'the model curve'}”. Before testing it, predict which way the graph moves.`,
      parameter: { label: 'Horizontal shift δ', unit: '', min: Number((-dxStep * 2).toPrecision(2)), max: Number((dxStep * 2).toPrecision(2)), step: Number(Math.max(0.02, dxStep / 5).toPrecision(2)), base: 0, test: dxStep },
      predictionOptions: [
        { id: 'right', label: 'The graph shifts to the right by δ; outputs occur at larger x-values.' },
        { id: 'left', label: 'The graph shifts to the left by δ because of the minus sign.' },
        { id: 'vertical', label: 'The graph shifts vertically upward by δ.' }
      ],
      correctPrediction: 'right',
      explain: val => `Replacing x by (x − δ) means x must be ${Math.abs(val).toFixed(2)} ${val >= 0 ? 'larger' : 'smaller'} to feed the same original input into the model. That shifts every landmark (roots, turning points, asymptotes) horizontally by ${val >= 0 ? '+' : '−'}${Math.abs(val).toFixed(2)} while keeping heights unchanged.`,
      evaluate: val => ({
        curves: s.curves.map((c, idx) => idx === 0 ? { ...c, label: `${c.label} shifted`, fn: x => safeEval(c.fn, x - val) } : c),
        metrics: [
          { label: 'Horizontal shift δ', base: '0', perturbed: `${val >= 0 ? '+' : '−'}${Math.abs(val).toFixed(2)}` },
          { label: `Value at x = ${midX.toFixed(2)}`, base: Number.isFinite(baseMidY) ? baseMidY.toFixed(2) : '—', perturbed: (() => { const v = safeEval(primary.fn, midX - val); return Number.isFinite(v) ? v.toFixed(2) : '—'; })() }
        ]
      })
    };
  }

  return Object.freeze({
    parseNumber, parseSymbolic, expressionsEquivalent, verifyWorkingLine,
    hashSeed, rng, shuffle, shuffleSteps, validateOrder, checkAnswers,
    classifyNumericError, diagnoseNumericError,
    buildFlawChallenge, checkFlawChoice,
    buildDependencyGraph, buildDomainVariation, buildFallbackVariation: buildDomainVariation,
    gapOperationText, LIMITS
  });
});
