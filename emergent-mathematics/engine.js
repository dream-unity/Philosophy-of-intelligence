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

  // ---------------------------------------------------------------------------
  // Pillar 1: Direct Canvas Derivative Sketch Grader
  // Evaluates a learner's freehand sketch of f'(x) (array of {u, v} where u in
  // [0,1] across domain and v in [-1,1] relative to the zero line) against the
  // true numerical derivative of the scene's primary curve.
  // ---------------------------------------------------------------------------
  function gradeDerivativeSketch(strokePoints, problem) {
    const s = problem && problem.scene;
    const fn = s?.curves?.[0]?.fn;
    if (!fn || !Array.isArray(strokePoints) || strokePoints.length < 4) {
      return {
        ok: false,
        enoughData: false,
        score: 0,
        signAccuracy: 0,
        correlation: 0,
        message: 'Drag across the graph to sketch the sign and shape of the gradient f′(x) across at least half the domain.'
      };
    }
    const xMin = Number.isFinite(s.xMin) ? s.xMin : 0;
    const xMax = Number.isFinite(s.xMax) && s.xMax > xMin ? s.xMax : xMin + 1;
    const xSpan = xMax - xMin;
    const eps = Math.max(1e-5, xSpan * 1e-4);
    const sorted = strokePoints
      .filter(p => p && Number.isFinite(p.u) && Number.isFinite(p.v))
      .map(p => ({ u: Math.max(0, Math.min(1, p.u)), v: Math.max(-1, Math.min(1, p.v)) }))
      .sort((a, b) => a.u - b.u);
    if (sorted.length < 4 || (sorted[sorted.length - 1].u - sorted[0].u) < 0.25) {
      return {
        ok: false,
        enoughData: false,
        score: 0,
        signAccuracy: 0,
        correlation: 0,
        message: 'Sketch further across the horizontal axis (at least a quarter of the graph) so the slope trend can be assessed.'
      };
    }
    const sampleUser = u => {
      if (u <= sorted[0].u) return sorted[0].v;
      if (u >= sorted[sorted.length - 1].u) return sorted[sorted.length - 1].v;
      for (let i = 1; i < sorted.length; i++) {
        if (sorted[i].u >= u) {
          const a = sorted[i - 1], b = sorted[i];
          const span = Math.max(1e-9, b.u - a.u);
          const t = (u - a.u) / span;
          return a.v + t * (b.v - a.v);
        }
      }
      return sorted[sorted.length - 1].v;
    };
    const uLo = sorted[0].u, uHi = sorted[sorted.length - 1].u;
    const N = 28;
    const userVals = [], trueVals = [];
    for (let i = 0; i < N; i++) {
      const u = uLo + (uHi - uLo) * (i / (N - 1));
      const x = xMin + u * xSpan;
      const xa = Math.max(xMin, x - eps), xb = Math.min(xMax, x + eps);
      let ya, yb;
      try { ya = fn(xa); yb = fn(xb); } catch (_) { continue; }
      if (!Number.isFinite(ya) || !Number.isFinite(yb) || xb <= xa) continue;
      const d = (yb - ya) / (xb - xa);
      if (!Number.isFinite(d)) continue;
      userVals.push(sampleUser(u));
      trueVals.push(d);
    }
    if (trueVals.length < 6) {
      return { ok: false, enoughData: false, score: 0, signAccuracy: 0, correlation: 0, message: 'Could not sample the derivative on this interval.' };
    }
    const maxTrue = Math.max(...trueVals.map(Math.abs), 1e-6);
    const normTrue = trueVals.map(v => v / maxTrue);
    const maxUser = Math.max(...userVals.map(Math.abs), 1e-6);

    // Sign agreement (above/below zero line where |true| is non-negligible)
    let signHits = 0, signTotal = 0;
    let truePos = 0, trueNeg = 0, userPos = 0, userNeg = 0;
    for (let i = 0; i < normTrue.length; i++) {
      const tv = normTrue[i], uv = userVals[i];
      if (Math.abs(tv) > 0.08) {
        signTotal += 1;
        if (tv > 0) truePos += 1; else trueNeg += 1;
        if (uv > 0.04) userPos += 1; else if (uv < -0.04) userNeg += 1;
        if ((tv > 0 && uv > -0.04) || (tv < 0 && uv < 0.04)) signHits += 1;
      }
    }
    const signAccuracy = signTotal ? signHits / signTotal : 1;

    // Shape similarity: check if true derivative is nearly constant first
    const meanT = normTrue.reduce((a, b) => a + b, 0) / normTrue.length;
    const meanU = userVals.reduce((a, b) => a + b, 0) / userVals.length;
    const varT = normTrue.reduce((a, v) => a + (v - meanT) ** 2, 0);
    const varU = userVals.reduce((a, v) => a + (v - meanU) ** 2, 0);
    let shapeScore;
    let correlation = 0;
    if (varT < 0.015) {
      // Constant slope (linear curve): good sketch is nearly flat with matching sign
      const flatness = Math.max(0, 1 - Math.sqrt(varU / userVals.length) * 2.2);
      correlation = flatness;
      shapeScore = 0.65 * signAccuracy + 0.35 * flatness;
    } else if (varU < 0.004) {
      // True derivative varies strongly, but user drew a flat horizontal line
      correlation = 0;
      shapeScore = 0.45 * signAccuracy;
    } else {
      let cov = 0;
      for (let i = 0; i < normTrue.length; i++) cov += (normTrue[i] - meanT) * (userVals[i] - meanU);
      correlation = cov / Math.sqrt(varT * varU);
      const corrScore = Math.max(0, (correlation + 0.2) / 1.2);
      shapeScore = 0.52 * signAccuracy + 0.48 * corrScore;
    }
    // Check turning point / zero crossing alignment if true derivative changes sign
    let trueZeroU = null, userZeroU = null;
    for (let i = 1; i < normTrue.length; i++) {
      if (trueZeroU === null && normTrue[i - 1] * normTrue[i] <= 0 && (normTrue[i - 1] !== 0 || normTrue[i] !== 0)) {
        trueZeroU = uLo + (uHi - uLo) * ((i - 0.5) / (N - 1));
      }
      if (userZeroU === null && userVals[i - 1] * userVals[i] <= 0 && (Math.abs(userVals[i - 1]) > 0.03 || Math.abs(userVals[i]) > 0.03)) {
        userZeroU = uLo + (uHi - uLo) * ((i - 0.5) / (N - 1));
      }
    }
    let zeroNote = '';
    if (trueZeroU !== null) {
      if (userZeroU !== null && Math.abs(userZeroU - trueZeroU) <= 0.14) {
        shapeScore = Math.min(1, shapeScore + 0.08);
        zeroNote = ' Your zero-crossing lines up closely with the turning point.';
      } else if (userZeroU === null) {
        shapeScore *= 0.84;
        zeroNote = ' Notice the original curve has a turning point where f′(x) must cross zero.';
      } else {
        zeroNote = ' Look closely at where the curve flattens — f′(x) crosses the dashed zero line right beneath the turning point.';
      }
    }
    const score = Math.round(Math.max(0, Math.min(1, shapeScore)) * 100);
    const ok = score >= 68 && signAccuracy >= 0.65;
    let cue;
    if (ok) {
      cue = `Strong geometric intuition (${score}% match · ${Math.round(signAccuracy * 100)}% sign accuracy).${zeroNote} Compare your gold sketch against the dashed blue f′(x) overlay.`;
    } else if (signAccuracy < 0.55) {
      cue = `Check the sign of the slope (${Math.round(signAccuracy * 100)}% sign match): draw above the zero line where the curve rises, and below where it falls.${zeroNote}`;
    } else {
      cue = `You mostly caught the sign (${Math.round(signAccuracy * 100)}%), but check how the steepness evolves (${score}% shape match).${zeroNote}`;
    }
    return {
      ok,
      enoughData: true,
      score,
      signAccuracy: Math.round(signAccuracy * 100),
      correlation: Number(correlation.toFixed(2)),
      maxTrueSlope: maxTrue,
      maxUser,
      message: cue
    };
  }

  // ---------------------------------------------------------------------------
  // Pillar 2: Chained Multi-Step Algebraic Derivation Verifier
  // Audits an ordered sequence of algebraic lines, checking step-to-step logical
  // equivalence, valid calculus transitions (differentiation), and diagnosing
  // classical illegal moves (extraneous roots from squaring, lost roots from
  // dividing by a variable factor, or broken coefficients/signs).
  // ---------------------------------------------------------------------------
  function parseLineForm(rawLine) {
    const cleaned = String(rawLine || '').trim();
    if (!cleaned) return null;
    if (cleaned.includes('=')) {
      const parts = cleaned.split('=');
      if (parts.length !== 2) return { kind: 'invalid', raw: cleaned };
      const lhsText = parts[0].trim(), rhsText = parts[1].trim();
      const isDerivLabel = /^(?:[a-zA-Z]['′](?:\([a-zA-Zθ]+\))?|d[a-zA-Z]\/d[a-zA-Z])$/i.test(lhsText);
      const isSecondDerivLabel = /^(?:[a-zA-Z](?:''|″|")(?:\([a-zA-Zθ]+\))?|d2[a-zA-Z]\/d[a-zA-Z]2)$/i.test(lhsText);
      const isFuncLabel = /^(?:[a-zA-Z]\([a-zA-Zθ]+\)|y|f|g|h|v|a|s)$/i.test(lhsText);
      if (isDerivLabel || isSecondDerivLabel || isFuncLabel) {
        const rhs = parseSymbolic(rhsText);
        if (!rhs) return { kind: 'invalid', raw: cleaned };
        return {
          kind: 'expr',
          labelRole: isSecondDerivLabel ? 'd2' : isDerivLabel ? 'd1' : 'fn',
          compiled: rhs,
          varName: rhs.vars[0] || 'x',
          raw: cleaned
        };
      }
      const left = parseSymbolic(lhsText);
      const right = parseSymbolic(rhsText);
      if (!left || !right) return { kind: 'invalid', raw: cleaned };
      const varName = left.vars[0] || right.vars[0] || 'x';
      return {
        kind: 'equation',
        left,
        right,
        varName,
        diffFn: x => left.evaluate({ [varName]: x }) - right.evaluate({ [varName]: x }),
        raw: cleaned
      };
    }
    const expr = parseSymbolic(cleaned);
    if (!expr) return { kind: 'invalid', raw: cleaned };
    return {
      kind: 'expr',
      labelRole: null,
      compiled: expr,
      varName: expr.vars[0] || 'x',
      raw: cleaned
    };
  }

  function findNumericRoots(fn, lo = -12, hi = 12, steps = 240) {
    const roots = [];
    const step = (hi - lo) / steps;
    const addRoot = r => {
      if (!Number.isFinite(r)) return;
      if (!roots.some(old => Math.abs(old - r) < 1e-2)) roots.push(r);
    };
    let prevX = lo, prevY;
    try { prevY = fn(prevX); } catch (_) { prevY = NaN; }
    if (Number.isFinite(prevY) && Math.abs(prevY) < 1e-5) addRoot(prevX);
    for (let i = 1; i <= steps; i++) {
      const x = lo + i * step;
      let y;
      try { y = fn(x); } catch (_) { y = NaN; }
      if (Number.isFinite(y) && Math.abs(y) < 1e-5) addRoot(x);
      else if (Number.isFinite(prevY) && Number.isFinite(y) && prevY * y < 0) {
        let a = prevX, b = x, fa = prevY;
        for (let k = 0; k < 28; k++) {
          const m = 0.5 * (a + b);
          let fm;
          try { fm = fn(m); } catch (_) { break; }
          if (!Number.isFinite(fm)) break;
          if (Math.abs(fm) < 1e-9) { a = b = m; break; }
          if (fa * fm <= 0) b = m; else { a = m; fa = fm; }
        }
        addRoot(0.5 * (a + b));
      }
      prevX = x; prevY = y;
    }
    return roots;
  }

  function verifyDerivationChain(rawLines, problem) {
    const list = (Array.isArray(rawLines) ? rawLines : String(rawLines || '').split(/\r?\n/))
      .map(s => String(s || '').trim())
      .filter(Boolean);
    if (!list.length) {
      return { ok: false, allValid: false, hasWarnings: false, steps: [], summary: 'Enter two or more algebraic lines (one per line) to verify your derivation chain.' };
    }
    const s = problem?.scene;
    const xMin = Number.isFinite(s?.xMin) ? Math.min(s.xMin, -6) : -6;
    const xMax = Number.isFinite(s?.xMax) ? Math.max(s.xMax, 6) : 6;
    const span = Math.max(1e-2, xMax - xMin);
    const hStep = Math.max(1e-5, span * 1e-4);

    const parsed = list.map(parseLineForm);
    const steps = [];
    let allValid = true;
    let hasWarnings = false;

    for (let i = 0; i < parsed.length; i++) {
      const cur = parsed[i];
      if (!cur || cur.kind === 'invalid') {
        allValid = false;
        steps.push({ index: i, line: list[i], status: 'error', badge: 'Syntax', message: 'Could not parse this line. Use standard algebraic syntax such as 20 - 4t = 0 or -2(t - 5)^2 + 55.' });
        continue;
      }
      if (i === 0) {
        const anchor = problem ? verifyWorkingLine(list[0], problem) : { ok: true, kind: 'start', label: 'Starting line', message: 'Starting expression recorded.' };
        if (anchor.ok) {
          steps.push({ index: 0, line: list[0], status: 'ok', badge: anchor.label || 'Valid anchor', message: anchor.message });
        } else {
          steps.push({ index: 0, line: list[0], status: 'warn', badge: 'Starting claim', message: 'Starting line accepted as premise for chain checking (does not directly match the model curve yet).' });
          hasWarnings = true;
        }
        continue;
      }
      const prev = parsed[i - 1];
      if (!prev || prev.kind === 'invalid') {
        allValid = false;
        steps.push({ index: i, line: list[i], status: 'error', badge: 'Unlinked', message: 'Fix the syntax on the previous line before this transition can be verified.' });
        continue;
      }

      // Case A: Expression -> Expression
      if (prev.kind === 'expr' && cur.kind === 'expr') {
        const fnPrev = x => prev.compiled.evaluate({ [prev.varName]: x });
        const fnCur = x => cur.compiled.evaluate({ [cur.varName]: x });
        if (functionsEquivalent(fnPrev, fnCur, xMin, xMax)) {
          steps.push({ index: i, line: list[i], status: 'ok', badge: 'Equivalent', message: 'Algebraically equivalent to the previous line across the domain.' });
          continue;
        }
        const dPrev = x => (fnPrev(x + hStep) - fnPrev(x - hStep)) / (2 * hStep);
        if (functionsEquivalent(fnCur, dPrev, xMin, xMax, 1e-3)) {
          steps.push({ index: i, line: list[i], status: 'ok', badge: 'Differentiated', message: 'Valid calculus step: this is the first derivative of the previous line.' });
          continue;
        }
        const dCur = x => (fnCur(x + hStep) - fnCur(x - hStep)) / (2 * hStep);
        if (functionsEquivalent(dCur, fnPrev, xMin, xMax, 1e-3)) {
          steps.push({ index: i, line: list[i], status: 'ok', badge: 'Integrated', message: 'Valid antiderivative of the previous line (up to a constant).' });
          continue;
        }
        allValid = false;
        steps.push({ index: i, line: list[i], status: 'error', badge: 'Broken step', message: 'Not algebraically equivalent to the previous line (nor its derivative/antiderivative). Check signs, powers, or expansion.' });
        continue;
      }

      // Case B: Expression -> Equation (e.g. setting derivative = 0, or writing model = target)
      if (prev.kind === 'expr' && cur.kind === 'equation') {
        const fnPrev = x => prev.compiled.evaluate({ [prev.varName]: x });
        const dPrev = x => (fnPrev(x + hStep) - fnPrev(x - hStep)) / (2 * hStep);
        const testX = xMin + span * 0.37;
        const c0 = cur.diffFn(testX), p0 = fnPrev(testX), dp0 = dPrev(testX);
        if (Number.isFinite(c0) && Number.isFinite(p0) && Math.abs(p0) > 1e-5 && functionsEquivalent(cur.diffFn, x => (c0 / p0) * fnPrev(x), xMin, xMax, 1e-3)) {
          steps.push({ index: i, line: list[i], status: 'ok', badge: 'Set to zero', message: 'Valid transition: sets the previous expression equal to zero.' });
          continue;
        }
        if (Number.isFinite(c0) && Number.isFinite(dp0) && Math.abs(dp0) > 1e-5 && functionsEquivalent(cur.diffFn, x => (c0 / dp0) * dPrev(x), xMin, xMax, 1e-3)) {
          steps.push({ index: i, line: list[i], status: 'ok', badge: 'Stationary condition', message: 'Valid calculus transition: sets the derivative of the previous line to zero.' });
          continue;
        }
        // Check if equation matches scenario condition directly
        const lineCheck = problem ? verifyWorkingLine(list[i], problem) : null;
        if (lineCheck?.ok) {
          steps.push({ index: i, line: list[i], status: 'ok', badge: lineCheck.label, message: lineCheck.message });
          continue;
        }
        allValid = false;
        steps.push({ index: i, line: list[i], status: 'error', badge: 'Broken link', message: 'This equation does not follow from setting the previous expression (or its derivative) to zero.' });
        continue;
      }

      // Case C: Equation -> Equation (algebraic manipulation + extraneous/lost root detection!)
      if (prev.kind === 'equation' && cur.kind === 'equation') {
        // 1. Check exact non-zero constant proportionality (strictly equivalent equations)
        const probes = probePoints(xMin, xMax, 13);
        let ratio = null;
        for (const x of probes) {
          const a = prev.diffFn(x), b = cur.diffFn(x);
          if (Number.isFinite(a) && Number.isFinite(b) && Math.abs(a) > 1e-4) {
            ratio = b / a;
            break;
          }
        }
        if (ratio !== null && Math.abs(ratio) > 1e-6 && functionsEquivalent(cur.diffFn, x => ratio * prev.diffFn(x), xMin, xMax, 1e-3)) {
          steps.push({ index: i, line: list[i], status: 'ok', badge: 'Equivalent equation', message: 'Valid reversible rearrangement: both sides were transformed identically without losing or adding solutions.' });
          continue;
        }
        // 2. Compare solution sets over [-15, 15] to detect extraneous roots or lost roots!
        const rLo = Math.min(-15, xMin - 4), rHi = Math.max(15, xMax + 4);
        const prevRoots = findNumericRoots(prev.diffFn, rLo, rHi, 300);
        const curRoots = findNumericRoots(cur.diffFn, rLo, rHi, 300);
        if (prevRoots.length && curRoots.length) {
          const lost = prevRoots.filter(r => !curRoots.some(cr => Math.abs(cr - r) < 2e-2));
          const extra = curRoots.filter(r => !prevRoots.some(pr => Math.abs(pr - r) < 2e-2));
          if (!lost.length && !extra.length) {
            steps.push({ index: i, line: list[i], status: 'ok', badge: 'Same solution set', message: 'Valid step: preserves the exact solution set of the previous equation.' });
            continue;
          }
          if (lost.length && !extra.length) {
            allValid = false;
            const lostStr = lost.slice(0, 2).map(r => Number(r.toFixed(2))).join(', ');
            steps.push({ index: i, line: list[i], status: 'error', badge: 'Lost root', errorCode: 'lost-root', message: `Illegal cancellation: this step dropped valid solution(s) near ${prev.varName} = ${lostStr} (often caused by dividing by a variable factor that can be zero). Factor instead of dividing.` });
            continue;
          }
          if (!lost.length && extra.length) {
            hasWarnings = true;
            const extraStr = extra.slice(0, 2).map(r => Number(r.toFixed(2))).join(', ');
            steps.push({ index: i, line: list[i], status: 'warn', badge: 'Extraneous root', errorCode: 'extraneous-root', message: `Caution: non-reversible step (such as squaring both sides or multiplying by a variable) introduced extraneous solution(s) near ${cur.varName} = ${extraStr}. Remember to substitute back into the original equation.` });
            continue;
          }
        }
        allValid = false;
        steps.push({ index: i, line: list[i], status: 'error', badge: 'Not equivalent', message: 'This equation does not have the same solutions as the previous line. Check sign changes, factorisation, or arithmetic.' });
        continue;
      }

      // Case D: Equation -> Expression (e.g. evaluating a constant value at the end)
      if (prev.kind === 'equation' && cur.kind === 'expr' && !cur.compiled.vars.length) {
        const val = cur.compiled.evaluate({});
        const res = prev.diffFn(val);
        if (Number.isFinite(res) && Math.abs(res) < 1e-3) {
          steps.push({ index: i, line: list[i], status: 'ok', badge: 'Valid solution', message: 'That value satisfies the previous equation.' });
          continue;
        }
      }
      allValid = false;
      steps.push({ index: i, line: list[i], status: 'error', badge: 'Check link', message: 'Could not verify how this line follows from the previous line.' });
    }

    const validCount = steps.filter(st => st.status === 'ok').length;
    const summary = allValid && !hasWarnings
      ? `All ${steps.length} derivation lines verified cleanly.`
      : allValid && hasWarnings
        ? `${validCount} of ${steps.length} lines verified, with a domain/extraneous-root caution to check.`
        : `Found a break in the derivation chain (${validCount} of ${steps.length} lines verified). Inspect the flagged transition below.`;
    return { ok: allValid, allValid, hasWarnings, steps, summary };
  }

  // ---------------------------------------------------------------------------
  // Pillar 3: Counterexample Construction Challenges
  // Domain-mapped tempting false conjectures where the learner must construct a
  // concrete numerical counterexample that satisfies the premise yet falsifies
  // the conclusion. Catches boundary coincidences where a false rule accidentally
  // holds (e.g. a = 0 in sqrt(a^2 + b^2) = a + b).
  // ---------------------------------------------------------------------------
  const COUNTEREXAMPLE_BANK = [
    {
      id: 'ce-sqrt-add',
      sections: ['9709-1.1', '9709-1.2', '9709-2.1', '9709-3.1', '9231-1.1'],
      groups: ['Pure'],
      title: 'The freshman’s square-root dream',
      claim: '“For all real numbers a ≥ 0 and b ≥ 0, √(a² + b²) = a + b.”',
      premise: 'Choose non-negative real numbers a ≥ 0 and b ≥ 0 that disprove this claim.',
      fields: [
        { id: 'a', label: 'a', placeholder: 'e.g. 3' },
        { id: 'b', label: 'b', placeholder: 'e.g. 4' }
      ],
      validateDomain: ({ a, b }) => (a >= 0 && b >= 0) ? null : 'Both a and b must satisfy the premise a ≥ 0 and b ≥ 0.',
      evaluate: ({ a, b }) => {
        const lhs = Math.sqrt(a * a + b * b);
        const rhs = a + b;
        return { lhs, rhs, lhsLabel: '√(a² + b²)', rhsLabel: 'a + b', holds: closeEnough(lhs, rhs, 1e-6) };
      },
      coincidenceHint: 'When either a = 0 or b = 0, the cross term 2ab vanishes so both sides accidentally agree! Choose two strictly positive numbers.',
      repairedTheorem: 'Squaring gives (a + b)² = a² + 2ab + b², so √(a² + b²) < a + b whenever a > 0 and b > 0 (the strict triangle inequality for perpendicular legs).'
    },
    {
      id: 'ce-log-sum',
      sections: ['9709-2.2', '9709-3.2', '9231-2.1'],
      groups: ['Pure'],
      title: 'Logarithm of a sum',
      claim: '“For all positive real numbers x > 0 and y > 0, ln(x + y) = ln(x) + ln(y).”',
      premise: 'Choose positive numbers x > 0 and y > 0 that falsify the claim.',
      fields: [
        { id: 'x', label: 'x', placeholder: 'e.g. 1' },
        { id: 'y', label: 'y', placeholder: 'e.g. 1' }
      ],
      validateDomain: ({ x, y }) => (x > 0 && y > 0) ? null : 'Both x and y must be strictly positive so ln(x) and ln(y) are defined.',
      evaluate: ({ x, y }) => {
        const lhs = Math.log(x + y);
        const rhs = Math.log(x) + Math.log(y);
        return { lhs, rhs, lhsLabel: 'ln(x + y)', rhsLabel: 'ln(x) + ln(y)', holds: closeEnough(lhs, rhs, 1e-6) };
      },
      coincidenceHint: 'You landed right on the special curve xy = x + y (such as x = 2, y = 2)! Pick almost any other pair of positive numbers, such as x = 1, y = 1.',
      repairedTheorem: 'Logarithms turn multiplication into addition: ln(x · y) = ln(x) + ln(y), NOT ln(x + y). Equality ln(x + y) = ln(xy) occurs only on the hyperbola 1/x + 1/y = 1.'
    },
    {
      id: 'ce-sin-add',
      sections: ['9709-1.5', '9709-2.3', '9709-3.3'],
      groups: ['Pure'],
      title: 'Linearity of sine',
      claim: '“For all angles α and β (in radians), sin(α + β) = sin(α) + sin(β).”',
      premise: 'Choose angles α and β in radians (e.g. pi/2, 1) to disprove this.',
      fields: [
        { id: 'a', label: 'α (rad)', placeholder: 'e.g. pi/2' },
        { id: 'b', label: 'β (rad)', placeholder: 'e.g. pi/2' }
      ],
      validateDomain: () => null,
      evaluate: ({ a, b }) => {
        const lhs = Math.sin(a + b);
        const rhs = Math.sin(a) + Math.sin(b);
        return { lhs, rhs, lhsLabel: 'sin(α + β)', rhsLabel: 'sin(α) + sin(β)', holds: closeEnough(lhs, rhs, 1e-6) };
      },
      coincidenceHint: 'At your chosen angles (e.g. a multiple of π or α = −β), the identity happens to coincide! Try two acute or right angles like pi/2 and pi/2.',
      repairedTheorem: 'The exact addition formula is sin(α + β) = sin(α)cos(β) + cos(α)sin(β). In particular, |sin(α + β)| ≤ 1 even when sin(α) + sin(β) reaches 2.'
    },
    {
      id: 'ce-stationary-extremum',
      sections: ['9709-1.7', '9709-2.4', '9709-3.4', '9231-2.3'],
      groups: ['Pure'],
      title: 'Stationary points are always maxima or minima',
      claim: '“For f(x) = x³, since f′(0) = 0, x = 0 must be a local minimum — so f(x) ≥ f(0) for all x near 0.”',
      premise: 'Choose a single real number x close to 0 (with |x| ≤ 1) that proves f(x) < f(0), refuting that 0 is a local minimum.',
      fields: [
        { id: 'x', label: 'x (with |x| ≤ 1)', placeholder: 'e.g. -0.5' }
      ],
      validateDomain: ({ x }) => (Math.abs(x) <= 1) ? null : 'Keep |x| ≤ 1 so your point tests the local neighbourhood around x = 0.',
      evaluate: ({ x }) => {
        const lhs = x * x * x;
        const rhs = 0;
        return { lhs, rhs, lhsLabel: 'f(x) = x³', rhsLabel: 'f(0) = 0', holds: lhs >= rhs - 1e-9 };
      },
      coincidenceHint: 'For x ≥ 0 we do have x³ ≥ 0, which does not refute a local minimum. Test the other side of x = 0!',
      repairedTheorem: 'f′(c) = 0 is necessary for a smooth local extremum, NOT sufficient. At x = 0, f(x) = x³ has a horizontal point of inflection because f′(x) = 3x² does not change sign across 0.'
    },
    {
      id: 'ce-integral-product',
      sections: ['9709-1.8', '9709-2.5', '9709-3.5', '9231-2.4'],
      groups: ['Pure'],
      title: 'Integral of a product',
      claim: '“For any upper limit b > 0, ∫₀ᵇ x · x dx = (∫₀ᵇ x dx) · (∫₀ᵇ x dx).”',
      premise: 'Choose an upper limit b > 0 to disprove this tempting product rule for integrals.',
      fields: [
        { id: 'b', label: 'Upper limit b > 0', placeholder: 'e.g. 2' }
      ],
      validateDomain: ({ b }) => b > 0 ? null : 'Choose a strictly positive upper limit b > 0.',
      evaluate: ({ b }) => {
        const lhs = (b * b * b) / 3;
        const single = (b * b) / 2;
        const rhs = single * single;
        return { lhs, rhs, lhsLabel: '∫₀ᵇ x² dx = b³/3', rhsLabel: '(∫₀ᵇ x dx)² = b⁴/4', holds: closeEnough(lhs, rhs, 1e-6) };
      },
      coincidenceHint: 'At b = 4/3, b³/3 and b⁴/4 accidentally intersect! Pick almost any other positive limit such as b = 1 or b = 2.',
      repairedTheorem: 'Integration is linear, NOT multiplicative: ∫f(x)g(x)dx ≠ (∫f dx)(∫g dx). Products require integration by parts or substitution.'
    },
    {
      id: 'ce-prob-union',
      sections: ['9709-5.2', '9709-5.3', '9709-5.4', '9709-5.5', '9709-6.1', '9709-6.2', '9709-6.3', '9709-6.4', '9709-6.5', '9231-4.1', '9231-4.2', '9231-4.3', '9231-4.4', '9231-4.5'],
      groups: ['Statistics'],
      title: 'Adding probabilities of independent events',
      claim: '“If two independent events A and B have probabilities p and q, then P(A ∪ B) = p + q.”',
      premise: 'Choose valid probabilities p and q in [0, 1] that make P(A ∪ B) = p + q − pq disagree with p + q.',
      fields: [
        { id: 'p', label: 'P(A) = p', placeholder: 'e.g. 0.5' },
        { id: 'q', label: 'P(B) = q', placeholder: 'e.g. 0.5' }
      ],
      validateDomain: ({ p, q }) => (p >= 0 && p <= 1 && q >= 0 && q <= 1) ? null : 'Both probabilities p and q must lie between 0 and 1 inclusive.',
      evaluate: ({ p, q }) => {
        const lhs = p + q - p * q;
        const rhs = p + q;
        return { lhs, rhs, lhsLabel: 'True P(A ∪ B) = p + q − pq', rhsLabel: 'Claimed p + q', holds: closeEnough(lhs, rhs, 1e-6) };
      },
      coincidenceHint: 'When p = 0 or q = 0, the overlap P(A ∩ B) = pq is zero so the two formulas coincide! Pick two non-zero probabilities (even better, notice p = 0.6, q = 0.6 would claim P(A ∪ B) = 1.2 > 1!).',
      repairedTheorem: 'By inclusion–exclusion, P(A ∪ B) = P(A) + P(B) − P(A ∩ B). Adding p + q holds only for mutually exclusive events, never for two non-zero independent events.'
    },
    {
      id: 'ce-avg-speed',
      sections: ['9709-4.1', '9709-4.2', '9709-4.3', '9709-4.4', '9709-4.5', '9231-3.1', '9231-3.2', '9231-3.3', '9231-3.4', '9231-3.5', '9231-3.6'],
      groups: ['Mechanics'],
      title: 'Average speed over equal distances',
      claim: '“If a vehicle travels 60 km at constant speed v₁ > 0 and returns 60 km at constant speed v₂ > 0, its overall average speed is (v₁ + v₂) / 2.”',
      premise: 'Choose two positive speeds v₁ > 0 and v₂ > 0 (km/h) that disprove the arithmetic-mean claim.',
      fields: [
        { id: 'v1', label: 'Outbound speed v₁', placeholder: 'e.g. 30' },
        { id: 'v2', label: 'Return speed v₂', placeholder: 'e.g. 60' }
      ],
      validateDomain: ({ v1, v2 }) => (v1 > 0 && v2 > 0) ? null : 'Both speeds v₁ and v₂ must be strictly positive.',
      evaluate: ({ v1, v2 }) => {
        const lhs = (2 * v1 * v2) / (v1 + v2);
        const rhs = (v1 + v2) / 2;
        return { lhs, rhs, lhsLabel: 'True average speed = total d / total t', rhsLabel: 'Claimed (v₁ + v₂)/2', holds: closeEnough(lhs, rhs, 1e-6) };
      },
      coincidenceHint: 'When v₁ = v₂, the harmonic mean equals the arithmetic mean! Choose two distinct speeds so the vehicle spends more time on the slower leg.',
      repairedTheorem: 'Over equal distances, average speed is the harmonic mean 2v₁v₂/(v₁ + v₂), which is strictly less than (v₁ + v₂)/2 whenever v₁ ≠ v₂ because more time is spent at the slower speed.'
    },
    {
      id: 'ce-matrix-commute',
      sections: ['9709-3.7', '9231-1.2', '9231-1.3', '9231-1.4', '9231-1.5', '9231-1.6', '9231-1.7', '9231-2.2'],
      groups: ['Pure'],
      title: 'Matrix multiplication commutes',
      claim: '“For A = [[1, a], [0, 1]] and B = [[1, 0], [b, 1]], the top-left entry of AB equals the top-left entry of BA (so AB = BA).”',
      premise: 'Choose real entries a and b so that (AB)₁₁ ≠ (BA)₁₁, proving matrix multiplication is not commutative.',
      fields: [
        { id: 'a', label: 'Entry a in A', placeholder: 'e.g. 1' },
        { id: 'b', label: 'Entry b in B', placeholder: 'e.g. 1' }
      ],
      validateDomain: () => null,
      evaluate: ({ a, b }) => {
        const lhs = 1 + a * b;
        const rhs = 1;
        return { lhs, rhs, lhsLabel: '(AB)₁₁ = 1 + ab', rhsLabel: '(BA)₁₁ = 1', holds: closeEnough(lhs, rhs, 1e-6) };
      },
      coincidenceHint: 'When a = 0 or b = 0, one matrix becomes the identity matrix I, which commutes with everything! Pick both a ≠ 0 and b ≠ 0.',
      repairedTheorem: 'Matrix multiplication represents composition of linear transformations, which depends on order: (AB)₁₁ = 1 + ab whereas (BA)₁₁ = 1, so AB ≠ BA whenever ab ≠ 0.'
    },
    {
      id: 'ce-geometric-series',
      sections: ['9709-1.6', '9709-1.3', '9709-1.4', '9709-3.6', '9709-3.8', '9709-3.9', '9231-2.5', '9231-2.6'],
      groups: ['Pure'],
      title: 'Using S∞ = a / (1 − r) outside |r| < 1',
      claim: '“For any r ≠ 1, the sum 1 + r + r² + r³ + … converges to 1 / (1 − r), which must be positive whenever r > 0.”',
      premise: 'Choose a ratio r > 0 (r ≠ 1) where the formula 1 / (1 − r) produces a nonsensical negative value for a sum of positive terms.',
      fields: [
        { id: 'r', label: 'Common ratio r > 0', placeholder: 'e.g. 2' }
      ],
      validateDomain: ({ r }) => (r > 0 && Math.abs(r - 1) > 1e-9) ? null : 'Choose a positive ratio r > 0 with r ≠ 1.',
      evaluate: ({ r }) => {
        const formulaVal = 1 / (1 - r);
        const partialSum = 1 + r + r * r + r * r * r;
        return { lhs: formulaVal, rhs: partialSum, lhsLabel: 'Formula 1/(1 − r)', rhsLabel: 'First 4 terms (all positive)', holds: r < 1 };
      },
      coincidenceHint: 'For 0 < r < 1 the geometric series genuinely converges to 1/(1 − r) > 0! Test a ratio r > 1 where terms grow instead of shrinking.',
      repairedTheorem: 'The sum-to-infinity formula S∞ = a/(1 − r) holds strictly for |r| < 1. For r ≥ 1, partial sums diverge to +∞ and substituting into 1/(1 − r) is invalid.'
    }
  ];

  function buildCounterexampleChallenge(problem, seed = 1) {
    const sec = String(problem?.sectionId || problem?.section || '');
    const group = String(problem?.group || (problem?.scene?.kind === 'distribution' ? 'Statistics' : problem?.scene?.kind === 'force' ? 'Mechanics' : 'Pure'));
    let pool = COUNTEREXAMPLE_BANK.filter(item => item.sections.includes(sec));
    if (!pool.length) pool = COUNTEREXAMPLE_BANK.filter(item => item.groups.includes(group));
    if (!pool.length) pool = COUNTEREXAMPLE_BANK;
    const chosen = pool[hashSeed(seed) % pool.length];
    return {
      ...chosen,
      fields: chosen.fields.map(f => ({ ...f }))
    };
  }

  function verifyCounterexample(challenge, rawValues) {
    if (!challenge) return { ok: false, kind: 'invalid', message: 'No counterexample challenge is active.' };
    const values = {};
    for (const field of challenge.fields) {
      const raw = Array.isArray(rawValues) ? rawValues[challenge.fields.indexOf(field)] : rawValues?.[field.id];
      const num = parseNumber(raw);
      if (num === null) {
        return { ok: false, kind: 'incomplete', message: `Enter a valid number or mathematical expression for ${field.label}.` };
      }
      values[field.id] = num;
    }
    const domainErr = challenge.validateDomain ? challenge.validateDomain(values) : null;
    if (domainErr) {
      return { ok: false, kind: 'domain', errorCode: 'counterexample-domain', message: domainErr };
    }
    const res = challenge.evaluate(values);
    const fmt = n => Number.isFinite(n) ? Number(n.toFixed(4)).toString().replace(/-/g, '−') : 'undefined';
    if (res.holds) {
      return {
        ok: false,
        kind: 'coincidence',
        errorCode: 'counterexample-coincidence',
        lhs: res.lhs,
        rhs: res.rhs,
        message: `${res.lhsLabel} = ${fmt(res.lhs)} and ${res.rhsLabel} = ${fmt(res.rhs)} — the claim happens to hold there. ${challenge.coincidenceHint}`
      };
    }
    return {
      ok: true,
      kind: 'disproved',
      lhs: res.lhs,
      rhs: res.rhs,
      message: `Counterexample verified! ${res.lhsLabel} = ${fmt(res.lhs)}, whereas ${res.rhsLabel} = ${fmt(res.rhs)} — one concrete contradiction disproves a universal claim.`,
      repairedTheorem: challenge.repairedTheorem
    };
  }

  // ---------------------------------------------------------------------------
  // Pillar 4: Cross-Representation Synthesis Bridge
  // Connects Graphical, Tabular (4-point numeric readout), Verbal/Qualitative,
  // and Symbolic views of the active problem's curve.
  // ---------------------------------------------------------------------------
  function buildRepresentationBridge(problem, seed = 1) {
    const s = problem && problem.scene;
    const primary = s?.curves?.[0];
    if (!s || !primary || typeof primary.fn !== 'function') return null;
    const xMin = Number.isFinite(s.xMin) ? s.xMin : 0;
    const xMax = Number.isFinite(s.xMax) && s.xMax > xMin ? s.xMax : xMin + 1;
    const xSpan = xMax - xMin;
    const discrete = s.kind === 'distribution' && s.params?.discrete;
    const safeEval = x => { try { const v = primary.fn(x); return Number.isFinite(v) ? v : NaN; } catch (_) { return NaN; } };

    // Build 4 clean sample points across the active domain
    const xs = discrete
      ? (() => {
        const lo = Math.ceil(xMin), hi = Math.floor(xMax);
        const span = Math.max(1, hi - lo);
        return [...new Set([lo, Math.round(lo + span / 3), Math.round(lo + 2 * span / 3), hi])].slice(0, 4);
      })()
      : [0.1, 0.36, 0.64, 0.9].map(f => Number((xMin + f * xSpan).toPrecision(3)));

    const eps = Math.max(1e-4, xSpan * 1e-3);
    const rows = xs.map(x => {
      const y = safeEval(x);
      let slope = NaN;
      if (!discrete) {
        const ya = safeEval(Math.max(xMin, x - eps)), yb = safeEval(Math.min(xMax, x + eps));
        const denom = Math.min(xMax, x + eps) - Math.max(xMin, x - eps);
        if (Number.isFinite(ya) && Number.isFinite(yb) && denom > 1e-9) slope = (yb - ya) / denom;
      }
      return { x, y, slope };
    }).filter(r => Number.isFinite(r.y));

    if (rows.length < 3) return null;

    // Analyze qualitative behavior across the table
    const slopes = rows.map(r => r.slope).filter(Number.isFinite);
    const diffs = [];
    for (let i = 1; i < rows.length; i++) {
      const dx = rows[i].x - rows[i - 1].x;
      diffs.push({
        from: rows[i - 1].x,
        to: rows[i].x,
        dy: rows[i].y - rows[i - 1].y,
        avgRate: dx > 1e-9 ? (rows[i].y - rows[i - 1].y) / dx : 0
      });
    }
    const allRising = diffs.every(d => d.dy > 1e-6);
    const allFalling = diffs.every(d => d.dy < -1e-6);
    const hasPeak = diffs.some(d => d.dy > 1e-6) && diffs.some(d => d.dy < -1e-6) && diffs[0].dy > 0;
    const hasTrough = diffs.some(d => d.dy > 1e-6) && diffs.some(d => d.dy < -1e-6) && diffs[0].dy < 0;

    let trueProfile, explanation, decoys;
    if (allRising) {
      const concaveUp = diffs[diffs.length - 1].avgRate > diffs[0].avgRate * 1.08;
      const concaveDown = diffs[diffs.length - 1].avgRate < diffs[0].avgRate * 0.92;
      trueProfile = concaveUp
        ? 'Strictly increasing and accelerating upward (positive slope growing steeper across the table).'
        : concaveDown
          ? 'Strictly increasing but slowing down (positive slope decreasing as x grows).'
          : 'Increasing at a steady linear rate (constant positive Δy/Δx across intervals).';
      explanation = `Every tabular step has Δy > 0 (${diffs.map(d => (d.dy >= 0 ? '+' : '') + d.dy.toFixed(2)).join(', ')}), matching an upward-sloping graph where ${concaveUp ? 'successive average rates grow larger' : concaveDown ? 'successive average rates taper off' : 'the rate stays nearly uniform'}.`;
      decoys = [
        'Reaches an interior maximum where the rate changes sign from positive to negative.',
        'Decreases steadily across the entire table (negative average rate on every interval).'
      ];
    } else if (allFalling) {
      const flattening = Math.abs(diffs[diffs.length - 1].avgRate) < Math.abs(diffs[0].avgRate) * 0.92;
      trueProfile = flattening
        ? 'Strictly decreasing while flattening out (negative slope becoming gentler as x grows).'
        : 'Strictly decreasing across the table (negative Δy/Δx on every interval).';
      explanation = `Each step drops (Δy = ${diffs.map(d => d.dy.toFixed(2)).join(', ')}), confirming a negative gradient everywhere${flattening ? ' whose magnitude shrinks as the curve levels off' : ''}.`;
      decoys = [
        'Strictly increasing across the table with positive slope on every interval.',
        'Crosses a minimum in the middle and climbs back up on the right.'
      ];
    } else if (hasPeak) {
      trueProfile = 'Rises first (Δy > 0) then falls (Δy < 0), signalling a peak or maximum between the sampled points.';
      explanation = `Because the output increases initially and then decreases across the table, the rate of change crosses zero from positive to negative — matching the visual peak on the graph.`;
      decoys = [
        'Falls first and then rises, signalling an interior minimum (trough).',
        'Changes at a constant non-zero slope with no turning point.'
      ];
    } else if (hasTrough) {
      trueProfile = 'Falls first (Δy < 0) then rises (Δy > 0), signalling an interior minimum (trough) between the sampled points.';
      explanation = `The change Δy flips from negative to positive across the table, matching a trough where the slope passes upward through zero.`;
      decoys = [
        'Rises first and then falls, signalling an interior maximum (peak).',
        'Strictly decreases across the entire visible domain.'
      ];
    } else {
      trueProfile = 'Nearly constant output across the sampled domain (Δy ≈ 0 across intervals).';
      explanation = 'The tabular values barely change across the domain, corresponding to a nearly horizontal trace with slope near zero.';
      decoys = [
        'Rises steeply then plunges sharply across the domain.',
        'Strictly decreases at an accelerating rate.'
      ];
    }

    const options = shuffle([
      { id: 'true', label: trueProfile },
      { id: 'decoy-1', label: decoys[0] },
      { id: 'decoy-2', label: decoys[1] }
    ], hashSeed(seed) + 409);

    // Also identify the interval with largest |avgRate|
    const steepest = diffs.reduce((best, d) => Math.abs(d.avgRate) > Math.abs(best.avgRate) ? d : best, diffs[0]);
    const highlightU = Math.max(0.05, Math.min(0.95, (((steepest.from + steepest.to) / 2) - xMin) / xSpan));

    return {
      xLabel: s.xLabel || 'x',
      yLabel: primary.label || s.yLabel || 'f(x)',
      discrete,
      rows,
      diffs,
      prompt: 'Read the numerical table below without leaning on the formula. Which verbal & graphical profile matches these values?',
      options,
      correctId: 'true',
      explanation,
      steepestInterval: steepest,
      highlightU
    };
  }

  return Object.freeze({
    parseNumber, parseSymbolic, expressionsEquivalent, verifyWorkingLine,
    gradeDerivativeSketch, verifyDerivationChain,
    buildCounterexampleChallenge, verifyCounterexample,
    buildRepresentationBridge,
    hashSeed, rng, shuffle, shuffleSteps, validateOrder, checkAnswers,
    classifyNumericError, diagnoseNumericError,
    buildFlawChallenge, checkFlawChoice,
    buildDependencyGraph, buildDomainVariation, buildFallbackVariation: buildDomainVariation,
    gapOperationText, LIMITS
  });
});
