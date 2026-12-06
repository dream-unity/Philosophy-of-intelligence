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

  // ---------------------------------------------------------------------------
  // Pillar A: Inverse Modeling ("Shape a model to fit")
  // Learners actively synthesize equations, force polygons, distributions, or
  // linear transformations to satisfy concrete geometric/physical constraints.
  // ---------------------------------------------------------------------------
  function normalCdfApprox(z) {
    const sign = z < 0 ? -1 : 1;
    const x = Math.abs(z) / Math.SQRT2;
    const t = 1 / (1 + 0.3275911 * x);
    const poly = (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t;
    const erf = 1 - poly * Math.exp(-x * x);
    return 0.5 * (1 + sign * erf);
  }

  function buildInverseChallenge(problem, seed = 1) {
    const s = problem?.scene;
    const sec = String(problem?.sectionId || problem?.section || '');
    const group = String(problem?.group || (s?.kind === 'distribution' ? 'Statistics' : s?.kind === 'force' ? 'Mechanics' : 'Pure'));
    const rand = rng(hashSeed(seed) ^ 0x62a1d7);
    const pick = arr => arr[Math.floor(rand() * arr.length)];

    // 1. Mechanics: Force-Polygon Equilibrium (direct canvas dragging + sliders)
    if (group === 'Mechanics' || s?.kind === 'force' || /^9709-4\.|^9231-3\./.test(sec)) {
      const weight = pick([10, 12, 14, 16]);
      const targetAngle = pick([30, 45, 60]);
      const targetF1 = Number((weight / (2 * Math.sin(targetAngle * Math.PI / 180))).toFixed(1));
      return {
        id: 'inv-forces',
        kind: 'force-equilibrium',
        title: 'Synthesise static force equilibrium',
        prompt: `A suspended mass pulls downward with weight W = ${weight} N. Tune or drag the two tension cables F₁ and F₂ directly on the diagram until horizontal and vertical forces balance completely (ΣFₓ = 0 and ΣFᵧ = 0).`,
        weight,
        params: [
          { id: 'f1', label: 'Left tension F₁', unit: ' N', min: 2, max: 20, step: 0.5, initial: Number(Math.max(3, (targetF1 * 0.65)).toFixed(1)) },
          { id: 'a1', label: 'Left angle θ₁ (above horizontal)', unit: '°', min: 15, max: 75, step: 5, initial: 25 },
          { id: 'f2', label: 'Right tension F₂', unit: ' N', min: 2, max: 20, step: 0.5, initial: Number(Math.min(18, (targetF1 * 1.25)).toFixed(1)) },
          { id: 'a2', label: 'Right angle θ₂ (above horizontal)', unit: '°', min: 15, max: 75, step: 5, initial: 65 }
        ],
        formulaText: v => `ΣFₓ = ${v.f2.toFixed(1)}cos(${v.a2}°) − ${v.f1.toFixed(1)}cos(${v.a1}°)  ·  ΣFᵧ = ${v.f1.toFixed(1)}sin(${v.a1}°) + ${v.f2.toFixed(1)}sin(${v.a2}°) − ${weight}`,
        evaluateForce: v => {
          const r1 = v.a1 * Math.PI / 180, r2 = v.a2 * Math.PI / 180;
          const fx1 = -v.f1 * Math.cos(r1), fy1 = v.f1 * Math.sin(r1);
          const fx2 = v.f2 * Math.cos(r2), fy2 = v.f2 * Math.sin(r2);
          const rx = fx1 + fx2, ry = fy1 + fy2 - weight;
          return { weight, f1: [fx1, fy1], f2: [fx2, fy2], resultant: [rx, ry], mag: Math.hypot(rx, ry) };
        },
        constraints: [
          {
            id: 'horiz',
            label: 'Horizontal balance: |ΣFₓ| ≤ 0.6 N',
            evaluate: v => {
              const rx = v.f2 * Math.cos(v.a2 * Math.PI / 180) - v.f1 * Math.cos(v.a1 * Math.PI / 180);
              return { met: Math.abs(rx) <= 0.6, actual: `${rx >= 0 ? '+' : '−'}${Math.abs(rx).toFixed(2)} N`, target: '0.00 N' };
            }
          },
          {
            id: 'vert',
            label: `Vertical balance: F₁sin(θ₁) + F₂sin(θ₂) = ${weight} N (±0.6 N)`,
            evaluate: v => {
              const up = v.f1 * Math.sin(v.a1 * Math.PI / 180) + v.f2 * Math.sin(v.a2 * Math.PI / 180);
              return { met: Math.abs(up - weight) <= 0.6, actual: `${up.toFixed(2)} N upward`, target: `${weight}.00 N` };
            }
          }
        ],
        insight: `Equilibrium is a closed vector polygon: horizontal components must cancel exactly (F₁cos θ₁ = F₂cos θ₂) while vertical lifts sum to the weight (${weight} N). Symmetric angles θ₁ = θ₂ = ${targetAngle}° give F₁ = F₂ ≈ ${targetF1} N, though asymmetric equilibria also exist!`
      };
    }

    // 2. Statistics: Normal Density Synthesis
    if (group === 'Statistics' || s?.kind === 'distribution' || /^9709-[56]\.|^9231-4\./.test(sec)) {
      const muTarget = pick([4, 5, 6]);
      const sigTarget = pick([1.0, 1.2, 1.5]);
      const cutX = Number((muTarget + sigTarget).toFixed(1));
      const targetTail = 1 - normalCdfApprox(1); // ~0.1587
      return {
        id: 'inv-normal',
        kind: 'curve-fit',
        title: 'Synthesise a Normal distribution from summary constraints',
        prompt: `Shape a Normal density N(μ, σ²) whose peak sits at μ = ${muTarget} and whose upper tail P(X > ${cutX}) matches 15.9% (one standard deviation above the mean).`,
        domain: { xMin: 0, xMax: 10, yMin: 0, yMax: 0.55 },
        params: [
          { id: 'mu', label: 'Mean μ', unit: '', min: 2, max: 8, step: 0.2, initial: Number((muTarget > 5 ? 3.2 : 7.2).toFixed(1)) },
          { id: 'sigma', label: 'Standard deviation σ', unit: '', min: 0.6, max: 2.4, step: 0.1, initial: 2.0 }
        ],
        formulaText: v => `X ~ N(${v.mu.toFixed(1)}, ${v.sigma.toFixed(1)}²)  ·  peak f(μ) = ${(1 / (v.sigma * Math.sqrt(2 * Math.PI))).toFixed(3)}`,
        evaluateCurve: v => x => (1 / (v.sigma * Math.sqrt(2 * Math.PI))) * Math.exp(-0.5 * ((x - v.mu) / v.sigma) ** 2),
        targetPins: [
          { x: muTarget, y: 1 / (sigTarget * Math.sqrt(2 * Math.PI)), label: `Peak μ=${muTarget}` },
          { x: cutX, y: (1 / (sigTarget * Math.sqrt(2 * Math.PI))) * Math.exp(-0.5), label: `c=${cutX}` }
        ],
        constraints: [
          {
            id: 'mean',
            label: `Centre the peak at μ = ${muTarget} (±0.2)`,
            evaluate: v => ({ met: Math.abs(v.mu - muTarget) <= 0.21, actual: `μ = ${v.mu.toFixed(1)}`, target: `${muTarget}` })
          },
          {
            id: 'tail',
            label: `Match upper tail P(X > ${cutX}) ≈ 0.159 (±0.025)`,
            evaluate: v => {
              const p = 1 - normalCdfApprox((cutX - v.mu) / v.sigma);
              return { met: Math.abs(p - targetTail) <= 0.025, actual: p.toFixed(3), target: targetTail.toFixed(3) };
            }
          }
        ],
        insight: `A Normal curve’s peak locates μ, while P(X > μ + 1σ) is always ≈ 15.9% regardless of scale — so knowing one tail probability and the centre uniquely pins down σ = ${sigTarget.toFixed(1)}.`
      };
    }

    // 3. Vectors / Matrices / Further Pure 1: Matrix Determinant & Trace Synthesis
    if (s?.kind === 'vectors' || /(?:9709-3\.7|9231-1\.[2345])/.test(sec)) {
      const targetDet = pick([-2, 2, 3, -1]);
      const targetTrace = pick([1, 2, 3]);
      return {
        id: 'inv-matrix',
        kind: 'matrix-fit',
        title: 'Synthesise a 2×2 transformation from invariants',
        prompt: `Choose matrix entries M = [[a, b], [1, d]] so that the transformation has determinant det(M) = ${targetDet} (${targetDet < 0 ? 'orientation reversed' : 'orientation preserved'}) and trace tr(M) = a + d = ${targetTrace}.`,
        params: [
          { id: 'a', label: 'Entry a (e₁ x-component)', unit: '', min: -3, max: 4, step: 0.5, initial: 1 },
          { id: 'b', label: 'Entry b (e₂ x-component)', unit: '', min: -4, max: 4, step: 0.5, initial: 0 },
          { id: 'd', label: 'Entry d (e₂ y-component)', unit: '', min: -3, max: 4, step: 0.5, initial: 1 }
        ],
        formulaText: v => `M = [[${v.a}, ${v.b}], [1, ${v.d}]]  ·  det = ${(v.a * v.d - v.b).toFixed(2)}  ·  tr = ${(v.a + v.d).toFixed(2)}`,
        evaluateMatrix: v => [[v.a, v.b], [1, v.d]],
        constraints: [
          {
            id: 'det',
            label: `Match area & orientation factor: det(M) = ad − b = ${targetDet}`,
            evaluate: v => {
              const det = v.a * v.d - v.b;
              return { met: Math.abs(det - targetDet) <= 0.15, actual: det.toFixed(2), target: String(targetDet) };
            }
          },
          {
            id: 'trace',
            label: `Match trace (sum of eigenvalues): tr(M) = a + d = ${targetTrace}`,
            evaluate: v => {
              const tr = v.a + v.d;
              return { met: Math.abs(tr - targetTrace) <= 0.15, actual: tr.toFixed(2), target: String(targetTrace) };
            }
          }
        ],
        insight: `The characteristic equation λ² − tr(M)λ + det(M) = 0 depends purely on trace and determinant — so many distinct matrices share the exact same eigenvalues and area scaling (${targetDet}).`
      };
    }

    // 4. Trigonometry: Harmonic Wave Synthesis
    if (/(?:9709-(?:1\.5|2\.3|3\.3)|9231-2\.1)/.test(sec)) {
      const targetA = pick([2, 3]);
      const targetB = pick([1, 2]);
      const targetC = pick([1, 2]);
      const peakX = Number((Math.PI / (2 * targetB)).toFixed(2));
      return {
        id: 'inv-trig',
        kind: 'curve-fit',
        title: 'Synthesise a wave from amplitude, midline & frequency',
        prompt: `Shape y = A·sin(Bx) + C so the wave oscillates around midline y = ${targetC}, reaches peak height y = ${targetC + targetA}, and hits its first peak at x = π/${2 * targetB} (≈ ${peakX}).`,
        domain: { xMin: 0, xMax: 6.4, yMin: -2, yMax: 7 },
        params: [
          { id: 'A', label: 'Amplitude A', unit: '', min: 0.5, max: 4, step: 0.5, initial: 1 },
          { id: 'B', label: 'Angular frequency B', unit: '', min: 0.5, max: 3, step: 0.5, initial: targetB === 1 ? 2 : 1 },
          { id: 'C', label: 'Vertical midline C', unit: '', min: -1, max: 4, step: 0.5, initial: 0 }
        ],
        formulaText: v => `y = ${v.A}·sin(${v.B}x) ${v.C >= 0 ? '+' : '−'} ${Math.abs(v.C)}`,
        evaluateCurve: v => x => v.A * Math.sin(v.B * x) + v.C,
        targetPins: [
          { x: 0, y: targetC, label: `Midline (0, ${targetC})` },
          { x: peakX, y: targetC + targetA, label: `Peak (${peakX}, ${targetC + targetA})` }
        ],
        constraints: [
          {
            id: 'midline',
            label: `Midline intercept f(0) = ${targetC}`,
            evaluate: v => ({ met: Math.abs(v.C - targetC) <= 0.15, actual: `C = ${v.C}`, target: String(targetC) })
          },
          {
            id: 'peakY',
            label: `Maximum height A + C = ${targetC + targetA}`,
            evaluate: v => ({ met: Math.abs((v.A + v.C) - (targetC + targetA)) <= 0.15, actual: String(v.A + v.C), target: String(targetC + targetA) })
          },
          {
            id: 'peakX',
            label: `First peak at x = ${peakX} (f(${peakX}) = ${targetC + targetA})`,
            evaluate: v => {
              const val = v.A * Math.sin(v.B * peakX) + v.C;
              return { met: Math.abs(val - (targetC + targetA)) <= 0.25 && Math.abs(v.B - targetB) <= 0.15, actual: `B = ${v.B}`, target: `B = ${targetB}` };
            }
          }
        ],
        insight: `Each parameter controls one independent geometric feature: C lifts the axis of oscillation, A sets half the peak-to-trough height, and B compresses the period to 2π/B.`
      };
    }

    // 5. Calculus (Differentiation / Integration): Slope & Turning-Point Synthesis
    if (/(?:9709-(?:1\.7|1\.8|2\.4|2\.5|3\.4|3\.5)|9231-(?:2\.3|2\.4))/.test(sec)) {
      const targetA = pick([-1, 1, 2]);
      const targetPeakX = pick([2, 3]);
      const targetB = -2 * targetA * targetPeakX;
      const targetC = pick([1, 2, 3]);
      const targetSlopeAt0 = targetB;
      return {
        id: 'inv-calculus',
        kind: 'curve-fit',
        title: 'Synthesise a curve from derivative & intercept conditions',
        prompt: `Shape f(x) = ax² + bx + c so that f(0) = ${targetC}, its gradient at x = 0 is f′(0) = ${targetSlopeAt0}, and its stationary point (f′(x) = 0) lies at x = ${targetPeakX}.`,
        domain: { xMin: 0, xMax: 6, yMin: -6, yMax: 14 },
        params: [
          { id: 'a', label: 'Curvature coefficient a', unit: '', min: -2.5, max: 2.5, step: 0.5, initial: targetA > 0 ? -0.5 : 0.5 },
          { id: 'b', label: 'Initial slope b = f′(0)', unit: '', min: -12, max: 12, step: 1, initial: 0 },
          { id: 'c', label: 'Intercept c = f(0)', unit: '', min: -2, max: 6, step: 0.5, initial: 0 }
        ],
        formulaText: v => `f(x) = ${v.a}x² ${v.b >= 0 ? '+' : '−'} ${Math.abs(v.b)}x ${v.c >= 0 ? '+' : '−'} ${Math.abs(v.c)}   ·   f′(x) = ${2 * v.a}x ${v.b >= 0 ? '+' : '−'} ${Math.abs(v.b)}`,
        evaluateCurve: v => x => v.a * x * x + v.b * x + v.c,
        targetPins: [
          { x: 0, y: targetC, label: `f(0)=${targetC}` },
          { x: targetPeakX, y: targetA * targetPeakX * targetPeakX + targetB * targetPeakX + targetC, label: `Stationary x=${targetPeakX}` }
        ],
        constraints: [
          {
            id: 'intercept',
            label: `Match intercept f(0) = ${targetC}`,
            evaluate: v => ({ met: Math.abs(v.c - targetC) <= 0.15, actual: `f(0) = ${v.c}`, target: String(targetC) })
          },
          {
            id: 'slope0',
            label: `Match initial gradient f′(0) = ${targetSlopeAt0}`,
            evaluate: v => ({ met: Math.abs(v.b - targetSlopeAt0) <= 0.25, actual: `f′(0) = ${v.b}`, target: String(targetSlopeAt0) })
          },
          {
            id: 'stationary',
            label: `Place stationary point f′(${targetPeakX}) = 0`,
            evaluate: v => {
              const d = 2 * v.a * targetPeakX + v.b;
              return { met: Math.abs(d) <= 0.35 && Math.abs(v.a) >= 0.25, actual: `f′(${targetPeakX}) = ${d.toFixed(1)}`, target: '0.0' };
            }
          }
        ],
        insight: `A polynomial’s Taylor coefficients at x = 0 separate cleanly: c sets height, b sets initial slope, and setting f′(x*) = 2ax* + b = 0 fixes curvature a = −b/(2x*) = ${targetA}.`
      };
    }

    // 6. Default Pure (Quadratics, Functions, Algebra, Series): Completed-Square Arch Synthesis
    const hTarget = pick([2, 3, 4]);
    const kTarget = pick([6, 8, 9]);
    const aTarget = pick([-0.5, -1]);
    const y0Target = Number((aTarget * hTarget * hTarget + kTarget).toFixed(1));
    return {
      id: 'inv-quadratic',
      kind: 'curve-fit',
      title: 'Synthesise a quadratic model from geometric landmarks',
      prompt: `Shape f(x) = a(x − h)² + k so the arch peaks at (${hTarget}, ${kTarget}) and starts at y-intercept f(0) = ${y0Target}. Watch the gold curve align with the mint target pins.`,
      domain: { xMin: 0, xMax: Math.max(7, hTarget * 2 + 1), yMin: Math.min(-2, y0Target - 2), yMax: kTarget + 3 },
      params: [
        { id: 'a', label: 'Curvature a', unit: '', min: -2, max: 1, step: 0.25, initial: -0.25 },
        { id: 'h', label: 'Vertex x-position h', unit: '', min: 0.5, max: 6, step: 0.5, initial: hTarget === 2 ? 4.5 : 1.5 },
        { id: 'k', label: 'Peak height k', unit: '', min: 2, max: 12, step: 0.5, initial: 4 }
      ],
      formulaText: v => `f(x) = ${v.a}(x − ${v.h})² + ${v.k}`,
      evaluateCurve: v => x => v.a * (x - v.h) * (x - v.h) + v.k,
      targetPins: [
        { x: 0, y: y0Target, label: `f(0) = ${y0Target}` },
        { x: hTarget, y: kTarget, label: `Peak (${hTarget}, ${kTarget})` }
      ],
      constraints: [
        {
          id: 'vertexX',
          label: `Align axis of symmetry at h = ${hTarget}`,
          evaluate: v => ({ met: Math.abs(v.h - hTarget) <= 0.15, actual: `h = ${v.h}`, target: String(hTarget) })
        },
        {
          id: 'vertexY',
          label: `Reach peak height k = ${kTarget} (opening downward, a < 0)`,
          evaluate: v => ({ met: Math.abs(v.k - kTarget) <= 0.2 && v.a < 0, actual: `k = ${v.k}, a = ${v.a}`, target: `k = ${kTarget}, a < 0` })
        },
        {
          id: 'y0',
          label: `Pass through launch height f(0) = ${y0Target} (±0.35)`,
          evaluate: v => {
            const y0 = v.a * v.h * v.h + v.k;
            return { met: Math.abs(y0 - y0Target) <= 0.35, actual: `f(0) = ${y0.toFixed(2)}`, target: String(y0Target) };
          }
        }
      ],
      insight: `In completed-square form f(x) = a(x − h)² + k, the vertex fixes (h, k) directly, and one extra point f(0) = ${y0Target} uniquely solves for curvature a = (f(0) − k) / h² = ${aTarget}.`
    };
  }

  function verifyInverseModel(challenge, paramValues) {
    if (!challenge || !Array.isArray(challenge.constraints)) {
      return { ok: false, metCount: 0, total: 0, results: [], message: 'No inverse synthesis challenge is active.' };
    }
    const vals = {};
    for (const p of challenge.params) {
      const raw = paramValues?.[p.id];
      const n = Number(raw);
      vals[p.id] = Number.isFinite(n) ? n : p.initial;
    }
    const results = challenge.constraints.map(c => ({ id: c.id, label: c.label, ...c.evaluate(vals) }));
    const metCount = results.filter(r => r.met).length;
    const total = results.length;
    const ok = metCount === total;
    const missed = results.find(r => !r.met);
    return {
      ok,
      metCount,
      total,
      results,
      formula: challenge.formulaText ? challenge.formulaText(vals) : '',
      errorCode: ok ? null : 'constraint-miss',
      message: ok
        ? `Model synthesised! All ${total} geometric/physical constraints are satisfied simultaneously.`
        : `${metCount} of ${total} constraints satisfied. Next focus: ${missed.label} (currently ${missed.actual}, target ${missed.target}).`
    };
  }

  // ---------------------------------------------------------------------------
  // Pillar C: Structured Proof & Mathematical Induction Builder
  // Builds formal deductive & inductive proofs with realistic fallacy traps
  // (circular reasoning, skipped base cases, logic gaps).
  // ---------------------------------------------------------------------------
  const PROOF_BANK = [
    {
      id: 'proof-induction-sum',
      sections: ['9709-1.6', '9231-1.1', '9231-1.5', '9231-1.6', '9709-1.1', '9709-1.2'],
      groups: ['Pure'],
      architecture: 'Proof by Mathematical Induction',
      title: 'Sum of the first n odd integers',
      claim: 'Prove by mathematical induction that for every integer n ≥ 1, 1 + 3 + 5 + … + (2n − 1) = n².',
      slots: [
        {
          id: 'base',
          role: '1. Base Case (n = 1)',
          options: [
            { id: 'ok', text: 'When n = 1, LHS = 2(1) − 1 = 1 and RHS = 1² = 1, so the statement holds for n = 1.' },
            { id: 'err-skip', text: 'The formula clearly looks true for small numbers, so we can start directly at n = k.', errorCode: 'base-case-skip', feedback: 'Induction fails without an explicit anchor! Even a false formula like 1 + 3 + … + (2n − 1) = n² + 1 satisfies the inductive step if you skip checking n = 1.' },
            { id: 'err-wrong', text: 'When n = 0, LHS = 1 and RHS = 0², which begins the sequence.', errorCode: 'base-case-skip', feedback: 'The domain starts at n = 1, and 1 ≠ 0 anyway. Always test the exact starting value n = 1.' }
          ]
        },
        {
          id: 'hyp',
          role: '2. Inductive Hypothesis',
          options: [
            { id: 'ok', text: 'Assume true for some integer n = k ≥ 1: 1 + 3 + … + (2k − 1) = k².' },
            { id: 'err-circ', text: 'Assume true for all integers n ≥ 1, including n = k + 1.', errorCode: 'circular-proof', feedback: 'Circular reasoning! Assuming the statement holds for all n (or for k + 1) assumes the exact conclusion you are trying to prove.' },
            { id: 'err-gap', text: 'Assume the (k + 1)th odd number equals (k + 1)².', errorCode: 'logic-gap', feedback: 'The inductive hypothesis is about the sum of the first k terms, not a single term.' }
          ]
        },
        {
          id: 'step',
          role: '3. Inductive Step (n = k + 1)',
          options: [
            { id: 'ok', text: 'Add the next odd term (2k + 1) to the k-term sum: [1 + 3 + … + (2k − 1)] + (2k + 1) = k² + 2k + 1 = (k + 1)².' },
            { id: 'err-circ2', text: 'Replace k with k + 1 on both sides directly to obtain 1 + 3 + … + (2k + 1) = (k + 1)².', errorCode: 'circular-proof', feedback: 'Replacing k by k + 1 assumes the formula already holds for k + 1! You must start from the LHS for k + 1, substitute the k-hypothesis, and algebraically derive (k + 1)².' },
            { id: 'err-gap2', text: 'Add 2k to k² to obtain k² + 2k = (k + 1)².', errorCode: 'logic-gap', feedback: 'The (k + 1)th odd integer is 2(k + 1) − 1 = 2k + 1, not 2k (and k² + 2k ≠ (k + 1)²).' }
          ]
        },
        {
          id: 'close',
          role: '4. Formal Conclusion',
          options: [
            { id: 'ok', text: 'Since the statement holds for n = 1 and truth for n = k implies truth for n = k + 1, by mathematical induction it holds for all integers n ≥ 1. Q.E.D.' },
            { id: 'err-weak', text: 'Because we checked n = 1 and n = k + 1, the formula works for k = 2 and probably larger n.', errorCode: 'logic-gap', feedback: 'The closing induction principle links the base case and the implication k ⇒ k + 1 to establish the result for ALL integers n ≥ 1 with certainty.' }
          ]
        }
      ],
      qedSummary: 'Base case n = 1 anchors the chain, and k² + (2k + 1) = (k + 1)² geometrically wraps an L-shaped gnomon of (2k + 1) unit squares around a k × k square.'
    },
    {
      id: 'proof-contradiction-sqrt2',
      sections: ['9709-2.1', '9709-3.1', '9709-1.3', '9709-1.4', '9709-3.9', '9231-2.2'],
      groups: ['Pure'],
      architecture: 'Proof by Contradiction',
      title: 'Irrationality of √2',
      claim: 'Prove by contradiction that √2 cannot be written as a fraction p/q of integers.',
      slots: [
        {
          id: 'assume',
          role: '1. Assumption for Contradiction',
          options: [
            { id: 'ok', text: 'Suppose for contradiction that √2 = p/q where p, q are positive integers in lowest terms (no common factor > 1).' },
            { id: 'err-circ', text: 'Suppose √2 is irrational, so p and q share no common factor.', errorCode: 'circular-proof', feedback: 'In proof by contradiction you negate the claim you want to prove — assume √2 IS rational first.' },
            { id: 'err-gap', text: 'Suppose √2 = p/q for some integers p and q (without reducing to lowest terms).', errorCode: 'logic-gap', feedback: 'Reducing p/q to lowest terms (gcd(p, q) = 1) is the crucial condition that creates the eventual contradiction.' }
          ]
        },
        {
          id: 'deduce1',
          role: '2. Parity of p',
          options: [
            { id: 'ok', text: 'Squaring gives 2q² = p², so p² is even; since the square of an odd integer is odd, p must be even: write p = 2m.' },
            { id: 'err-gap2', text: 'Squaring gives 2q = p², so p is divisible by 2.', errorCode: 'logic-gap', feedback: 'Squaring (p/q)² gives p²/q² = 2, so p² = 2q² — don’t drop the square on q!' }
          ]
        },
        {
          id: 'deduce2',
          role: '3. Parity of q & Contradiction',
          options: [
            { id: 'ok', text: 'Substituting p = 2m gives 2q² = 4m², hence q² = 2m², so q is also even — contradicting that p/q was in lowest terms.' },
            { id: 'err-circ2', text: 'Since p = 2m, √2 = 2m/q must already be irrational.', errorCode: 'circular-proof', feedback: 'You haven’t reached a contradiction yet — substitute p = 2m into 2q² = p² to show q is ALSO even.' }
          ]
        },
        {
          id: 'close',
          role: '4. Formal Conclusion',
          options: [
            { id: 'ok', text: 'The contradiction proves our assumption is impossible; therefore √2 is irrational. Q.E.D.' },
            { id: 'err-weak', text: 'Therefore p/q only fails when both p and q are even.', errorCode: 'logic-gap', feedback: 'Every rational number HAS a lowest-terms representation, so ruling out lowest-terms fractions rules out ALL rational representations.' }
          ]
        }
      ],
      qedSummary: 'Infinite descent on common factors of 2 shows no reduced fraction can ever square to 2.'
    },
    {
      id: 'proof-calculus-first-principles',
      sections: ['9709-1.7', '9709-1.8', '9709-2.4', '9709-2.5', '9709-3.4', '9709-3.5', '9231-2.3', '9231-2.4'],
      groups: ['Pure'],
      architecture: 'Direct Proof from First Principles',
      title: 'Differentiation of f(x) = x² from first principles',
      claim: 'Prove directly from the limit definition of the derivative that d/dx(x²) = 2x.',
      slots: [
        {
          id: 'def',
          role: '1. Difference Quotient Setup',
          options: [
            { id: 'ok', text: 'Form the secant slope: [f(x + h) − f(x)] / h = [(x + h)² − x²] / h for h ≠ 0.' },
            { id: 'err-gap', text: 'Substitute h = 0 immediately into [(x + h)² − x²] / h to get 0/0.', errorCode: 'logic-gap', feedback: 'Setting h = 0 before cancelling the factor of h produces the indeterminate form 0/0.' }
          ]
        },
        {
          id: 'expand',
          role: '2. Exact Algebraic Expansion',
          options: [
            { id: 'ok', text: 'Expand (x + h)² = x² + 2xh + h², giving (2xh + h²) / h.' },
            { id: 'err-miss', text: 'Expand (x + h)² = x² + h², giving h² / h = h.', errorCode: 'logic-gap', feedback: 'Don’t forget the cross term 2xh in (x + h)² = x² + 2xh + h²!' }
          ]
        },
        {
          id: 'cancel',
          role: '3. Cancel h (valid while h ≠ 0)',
          options: [
            { id: 'ok', text: 'Since h ≠ 0 inside the limit, factor and cancel h: h(2x + h) / h = 2x + h.' },
            { id: 'err-circ', text: 'Apply the power rule d/dx(x²) = 2x to simplify the quotient.', errorCode: 'circular-proof', feedback: 'Circular reasoning! You cannot invoke the power rule inside a first-principles proof of the power rule.' }
          ]
        },
        {
          id: 'limit',
          role: '4. Take the Limit h → 0',
          options: [
            { id: 'ok', text: 'As h → 0, 2x + h → 2x; hence f′(x) = lim_{h→0} (2x + h) = 2x. Q.E.D.' },
            { id: 'err-weak', text: 'Drop h because h is small, leaving 2x + h² ≈ 2x.', errorCode: 'logic-gap', feedback: 'After dividing by h, the remaining term is linear h (not h²), and taking the limit makes it vanish exactly, not approximately.' }
          ]
        }
      ],
      qedSummary: 'Expanding the chord slope before taking h → 0 turns the indeterminate 0/0 into the exact limit 2x + h → 2x.'
    },
    {
      id: 'proof-trig-identity',
      sections: ['9709-1.5', '9709-2.3', '9709-3.3', '9231-2.1'],
      groups: ['Pure'],
      architecture: 'Direct Deductive Identity Proof',
      title: 'Deriving cos(2θ) = 1 − 2sin²θ',
      claim: 'Prove rigorously from cos(A + B) and the Pythagorean identity that cos(2θ) = 1 − 2sin²θ for all θ.',
      slots: [
        {
          id: 'start',
          role: '1. Invoke Addition Formula',
          options: [
            { id: 'ok', text: 'Start from LHS = cos(θ + θ) = cos θ cos θ − sin θ sin θ = cos²θ − sin²θ.' },
            { id: 'err-gap', text: 'Start from cos(θ + θ) = cos²θ + sin²θ.', errorCode: 'logic-gap', feedback: 'Check the sign in cos(A + B) = cos A cos B − sin A sin B (a minus sign, not plus!).' }
          ]
        },
        {
          id: 'pyth',
          role: '2. Eliminate cos²θ Using Pythagorean Identity',
          options: [
            { id: 'ok', text: 'Since cos²θ + sin²θ = 1, substitute cos²θ = 1 − sin²θ.' },
            { id: 'err-circ', text: 'Assume 1 − 2sin²θ = cos(2θ) and rearrange both sides.', errorCode: 'circular-proof', feedback: 'Never assume the identity you are proving — transform one side step by step into the other.' }
          ]
        },
        {
          id: 'combine',
          role: '3. Combine Like Terms',
          options: [
            { id: 'ok', text: 'Then cos(2θ) = (1 − sin²θ) − sin²θ = 1 − 2sin²θ.' },
            { id: 'err-gap2', text: 'Then cos(2θ) = (1 − sin²θ) − sin²θ = 1 − sin²(2θ).', errorCode: 'logic-gap', feedback: 'Adding two −sin²θ terms doubles the coefficient (−2sin²θ), not the angle inside sine.' }
          ]
        },
        {
          id: 'close',
          role: '4. Formal Conclusion',
          options: [
            { id: 'ok', text: 'Every step holds for all real θ, so cos(2θ) ≡ 1 − 2sin²θ. Q.E.D.' },
            { id: 'err-weak', text: 'Checking θ = 0 gives 1 = 1, which proves the identity for all angles.', errorCode: 'logic-gap', feedback: 'One numerical angle can only confirm a single point, never an identity for all θ.' }
          ]
        }
      ],
      qedSummary: 'Combining cos(θ + θ) = cos²θ − sin²θ with cos²θ = 1 − sin²θ expresses cos(2θ) purely in terms of sin²θ.'
    },
    {
      id: 'proof-mechanics-work-energy',
      sections: ['9709-4.1', '9709-4.2', '9709-4.3', '9709-4.4', '9709-4.5', '9231-3.1', '9231-3.2', '9231-3.3', '9231-3.4', '9231-3.5', '9231-3.6'],
      groups: ['Mechanics'],
      architecture: 'Direct Physical Derivation Proof',
      title: 'The Work–Energy Theorem from Newton’s Second Law',
      claim: 'Prove that constant resultant force F acting over displacement s increases kinetic energy by Fs = ½mv² − ½mu².',
      slots: [
        {
          id: 'n2',
          role: '1. Governing Law (Newton II)',
          options: [
            { id: 'ok', text: 'For constant mass m and constant resultant force F, Newton’s second law gives F = ma (so acceleration a is constant).' },
            { id: 'err-gap', text: 'Assume F = mv directly without acceleration.', errorCode: 'logic-gap', feedback: 'mv is momentum, not force — Newton’s second law links resultant force to mass × acceleration (F = ma).' }
          ]
        },
        {
          id: 'suvat',
          role: '2. Constant-Acceleration Kinematics',
          options: [
            { id: 'ok', text: 'With constant acceleration a over displacement s, v² = u² + 2as, so as = ½(v² − u²).' },
            { id: 'err-gap2', text: 'Use s = vt as if velocity remained constant throughout.', errorCode: 'logic-gap', feedback: 'Because a ≠ 0, speed changes continuously from u to v; use v² = u² + 2as.' }
          ]
        },
        {
          id: 'sub',
          role: '3. Combine Work Fs with Kinematics',
          options: [
            { id: 'ok', text: 'Multiply both sides of as = ½(v² − u²) by mass m: mas = ½mv² − ½mu², hence Fs = ΔKE.' },
            { id: 'err-circ', text: 'Assume work equals change in kinetic energy, so Fs = ½mv² − ½mu².', errorCode: 'circular-proof', feedback: 'That assumes the exact theorem we are proving from F = ma!' }
          ]
        },
        {
          id: 'close',
          role: '4. Formal Conclusion',
          options: [
            { id: 'ok', text: 'Therefore net work done by the constant resultant force equals the exact gain in kinetic energy: Fs = ½mv² − ½mu². Q.E.D.' },
            { id: 'err-weak', text: 'Therefore force always equals kinetic energy.', errorCode: 'logic-gap', feedback: 'Force × displacement (work, in joules) equals the change in kinetic energy, not force alone.' }
          ]
        }
      ],
      qedSummary: 'Multiplying v² − u² = 2as by ½m directly connects Newton’s second law (F = ma) to the Work–Energy theorem.'
    },
    {
      id: 'proof-stats-variance',
      sections: ['9709-5.1', '9709-5.2', '9709-5.3', '9709-5.4', '9709-5.5', '9709-6.1', '9709-6.2', '9709-6.3', '9709-6.4', '9709-6.5', '9231-4.1', '9231-4.2', '9231-4.3', '9231-4.4', '9231-4.5'],
      groups: ['Statistics'],
      architecture: 'Direct Expectation Proof',
      title: 'Computational Variance Formula Var(X) = E(X²) − [E(X)]²',
      claim: 'Prove from Var(X) = E[(X − μ)²] (where μ = E(X)) that Var(X) = E(X²) − μ².',
      slots: [
        {
          id: 'def',
          role: '1. Expand the Definition',
          options: [
            { id: 'ok', text: 'Start from Var(X) = E[(X − μ)²] = E[X² − 2μX + μ²].' },
            { id: 'err-gap', text: 'Start from E[(X − μ)²] = E[X² − μ²].', errorCode: 'logic-gap', feedback: 'Expanding (X − μ)² produces the cross term −2μX as well as +μ²!' }
          ]
        },
        {
          id: 'lin',
          role: '2. Apply Linearity of Expectation',
          options: [
            { id: 'ok', text: 'Because μ is a constant and expectation is linear, E[X² − 2μX + μ²] = E(X²) − 2μ·E(X) + μ².' },
            { id: 'err-circ', text: 'Assume E(X²) − μ² = Var(X) directly.', errorCode: 'circular-proof', feedback: 'Circular reasoning! Use linearity of E[·] on the expanded quadratic instead.' }
          ]
        },
        {
          id: 'sub',
          role: '3. Substitute E(X) = μ',
          options: [
            { id: 'ok', text: 'Replace E(X) with μ: E(X²) − 2μ(μ) + μ² = E(X²) − 2μ² + μ² = E(X²) − μ².' },
            { id: 'err-gap2', text: 'Drop the −2μ·E(X) term because mean deviations cancel to zero.', errorCode: 'logic-gap', feedback: 'It is E(X − μ) that equals 0, NOT −2μ·E(X) = −2μ² — keeping it and adding +μ² produces the exact −μ².' }
          ]
        },
        {
          id: 'close',
          role: '4. Formal Conclusion',
          options: [
            { id: 'ok', text: 'Hence Var(X) = E(X²) − [E(X)]² for any random variable with finite second moment (and ≥ 0 implies E(X²) ≥ [E(X)]²). Q.E.D.' },
            { id: 'err-weak', text: 'Hence E(X²) always equals [E(X)]².', errorCode: 'logic-gap', feedback: 'They are equal only when Var(X) = 0 (a constant random variable); in general E(X²) = [E(X)]² + Var(X).' }
          ]
        }
      ],
      qedSummary: 'Linearity of expectation turns E[(X − μ)²] into E(X²) − 2μ² + μ² = E(X²) − μ² cleanly.'
    }
  ];

  function parameteriseProof(base, seed) {
    const h = hashSeed(seed);
    const variant = h % 3;
    // Variant 0 preserves the canonical proof verbatim; variants 1 & 2 generate fresh parameterised proofs
    if (variant === 0) return base;

    if (base.id === 'proof-induction-sum' && variant === 1) {
      const c = [2, 3, 4][h % 3];
      return {
        ...base,
        title: `Sum of the first n multiples of ${c}`,
        claim: `Prove by mathematical induction that for every integer n ≥ 1, ${c} + ${2 * c} + ${3 * c} + … + ${c}n = (${c}/2)·n(n + 1).`,
        slots: [
          {
            id: 'base',
            role: '1. Base Case (n = 1)',
            options: [
              { id: 'ok', text: `When n = 1, LHS = ${c}(1) = ${c} and RHS = (${c}/2)(1)(2) = ${c}, so the statement holds for n = 1.` },
              { id: 'err-skip', text: 'The pattern holds intuitively, so we can skip n = 1 and begin directly at n = k.', errorCode: 'base-case-skip', feedback: 'Without verifying n = 1 explicitly, the inductive chain has no starting anchor!' },
              { id: 'err-wrong', text: `When n = 0, LHS = ${c} and RHS = 0, which begins the induction.`, errorCode: 'base-case-skip', feedback: 'The claim starts at n = 1 (and LHS ≠ RHS at n = 0).' }
            ]
          },
          {
            id: 'hyp',
            role: '2. Inductive Hypothesis',
            options: [
              { id: 'ok', text: `Assume true for some integer n = k ≥ 1: ${c} + ${2 * c} + … + ${c}k = (${c}/2)·k(k + 1).` },
              { id: 'err-circ', text: 'Assume true for all integers n ≥ 1 including n = k + 1.', errorCode: 'circular-proof', feedback: 'Circular reasoning! You may only assume the formula holds for one arbitrary integer k, never for k + 1.' },
              { id: 'err-gap', text: `Assume the single term ${c}(k + 1) equals (${c}/2)·k(k + 1).`, errorCode: 'logic-gap', feedback: 'The hypothesis describes the cumulative sum of the first k multiples, not one term.' }
            ]
          },
          {
            id: 'step',
            role: '3. Inductive Step (n = k + 1)',
            options: [
              { id: 'ok', text: `Add the (k + 1)th term ${c}(k + 1): (${c}/2)·k(k + 1) + ${c}(k + 1) = (${c}/2)(k + 1)(k + 2).` },
              { id: 'err-circ2', text: `Replace k with k + 1 on both sides directly to obtain (${c}/2)(k + 1)(k + 2).`, errorCode: 'circular-proof', feedback: 'Substituting k + 1 into the RHS assumes the target formula! Start from the LHS and factor out (k + 1).' },
              { id: 'err-gap2', text: `Add ${c}k instead of ${c}(k + 1) to obtain (${c}/2)(k + 1)(k + 2).`, errorCode: 'logic-gap', feedback: `The (k + 1)th multiple of ${c} is ${c}(k + 1), not ${c}k.` }
            ]
          },
          {
            id: 'close',
            role: '4. Formal Conclusion',
            options: [
              { id: 'ok', text: 'Since the base case n = 1 holds and truth for n = k implies truth for n = k + 1, by mathematical induction the identity holds for all integers n ≥ 1. Q.E.D.' },
              { id: 'err-weak', text: 'Checking n = 1 and factoring k + 1 suggests the pattern probably continues.', errorCode: 'logic-gap', feedback: 'Mathematical induction establishes certainty for ALL integers n ≥ 1, not probability.' }
            ]
          }
        ],
        qedSummary: `Factoring (${c}/2)(k + 1) out of (${c}/2)·k(k + 1) + ${c}(k + 1) cleanly produces (${c}/2)(k + 1)(k + 2).`
      };
    }

    if (base.id === 'proof-contradiction-sqrt2' && variant === 2) {
      const p = [3, 5][h % 2];
      return {
        ...base,
        title: `Irrationality of √${p}`,
        claim: `Prove by contradiction that √${p} cannot be written as a fraction a/b of integers.`,
        slots: [
          {
            id: 'assume',
            role: '1. Assumption for Contradiction',
            options: [
              { id: 'ok', text: `Suppose for contradiction that √${p} = a/b where a, b are positive integers in lowest terms (gcd(a, b) = 1).` },
              { id: 'err-circ', text: `Suppose √${p} is already irrational and has no fraction form.`, errorCode: 'circular-proof', feedback: 'Proof by contradiction starts by negating the conclusion — assume √' + p + ' IS rational.' },
              { id: 'err-gap', text: `Suppose √${p} = a/b without reducing a/b to lowest terms.`, errorCode: 'logic-gap', feedback: 'Reducing a/b to lowest terms is essential so that a shared factor of ' + p + ' produces a contradiction.' }
            ]
          },
          {
            id: 'deduce1',
            role: `2. Divisibility of a by ${p}`,
            options: [
              { id: 'ok', text: `Squaring gives ${p}b² = a², so ${p} divides a². Since ${p} is prime, ${p} must divide a: write a = ${p}m.` },
              { id: 'err-gap2', text: `Squaring gives ${p}b = a², so a is divisible by ${p}.`, errorCode: 'logic-gap', feedback: `Don’t drop the square on b: (a/b)² = ${p} gives a² = ${p}b².` }
            ]
          },
          {
            id: 'deduce2',
            role: `3. Divisibility of b by ${p} & Contradiction`,
            options: [
              { id: 'ok', text: `Substituting a = ${p}m gives ${p}b² = ${p * p}m², hence b² = ${p}m², so ${p} also divides b — contradicting gcd(a, b) = 1.` },
              { id: 'err-circ2', text: `Because a = ${p}m, the fraction immediately proves √${p} is irrational.`, errorCode: 'circular-proof', feedback: `You still need to show b is also divisible by ${p} to contradict lowest terms.` }
            ]
          },
          {
            id: 'close',
            role: '4. Formal Conclusion',
            options: [
              { id: 'ok', text: `The contradiction shows no such fraction exists; therefore √${p} is irrational. Q.E.D.` },
              { id: 'err-weak', text: `Therefore √${p} only fails to be rational when a is a multiple of ${p}.`, errorCode: 'logic-gap', feedback: 'Every rational number has a lowest-terms form, so ruling out reduced fractions rules out ALL rationals.' }
            ]
          }
        ],
        qedSummary: `Because ${p} is prime, ${p} | a² implies ${p} | a, forcing both numerator and denominator to share factor ${p}.`
      };
    }

    if (base.id === 'proof-calculus-first-principles' && variant !== 0) {
      const k = variant === 1 ? 2 : 3;
      return {
        ...base,
        title: `Differentiation of f(x) = ${k}x² from first principles`,
        claim: `Prove directly from the limit definition of the derivative that d/dx(${k}x²) = ${2 * k}x.`,
        slots: [
          {
            id: 'def',
            role: '1. Difference Quotient Setup',
            options: [
              { id: 'ok', text: `Form the secant slope: [f(x + h) − f(x)] / h = [${k}(x + h)² − ${k}x²] / h for h ≠ 0.` },
              { id: 'err-gap', text: `Set h = 0 immediately into [${k}(x + h)² − ${k}x²] / h to evaluate 0/0.`, errorCode: 'logic-gap', feedback: 'You must expand and cancel h while h ≠ 0 before taking the limit h → 0.' }
            ]
          },
          {
            id: 'expand',
            role: '2. Exact Algebraic Expansion',
            options: [
              { id: 'ok', text: `Expand ${k}(x + h)² − ${k}x² = ${k}(x² + 2xh + h²) − ${k}x² = ${2 * k}xh + ${k}h².` },
              { id: 'err-miss', text: `Expand ${k}(x + h)² − ${k}x² = ${k}h² by dropping the cross term.`, errorCode: 'logic-gap', feedback: `Don’t omit the ${2 * k}xh cross term when expanding ${k}(x + h)²!` }
            ]
          },
          {
            id: 'cancel',
            role: '3. Cancel h (valid while h ≠ 0)',
            options: [
              { id: 'ok', text: `Divide numerator and denominator by h ≠ 0: h(${2 * k}x + ${k}h) / h = ${2 * k}x + ${k}h.` },
              { id: 'err-circ', text: `Use the power rule d/dx(${k}x²) = ${2 * k}x directly here.`, errorCode: 'circular-proof', feedback: 'Circular reasoning! You cannot invoke the power rule while proving it from first principles.' }
            ]
          },
          {
            id: 'limit',
            role: '4. Take the Limit h → 0',
            options: [
              { id: 'ok', text: `As h → 0, ${2 * k}x + ${k}h → ${2 * k}x; hence f′(x) = lim_{h→0}(${2 * k}x + ${k}h) = ${2 * k}x. Q.E.D.` },
              { id: 'err-weak', text: `Approximate ${2 * k}x + ${k}h ≈ ${2 * k}x because h is tiny.`, errorCode: 'logic-gap', feedback: 'Taking the limit makes the result exact, not an approximation.' }
            ]
          }
        ],
        qedSummary: `Expanding ${k}(x + h)² − ${k}x² cancels h cleanly, leaving lim_{h→0}(${2 * k}x + ${k}h) = ${2 * k}x.`
      };
    }

    if (base.id === 'proof-stats-variance' && variant === 2) {
      const a = [2, 3][h % 2];
      const b = 5;
      return {
        ...base,
        title: `Linear Scaling of Variance: Var(${a}X + ${b}) = ${a * a}Var(X)`,
        claim: `Prove from the definition of variance that for constants a = ${a}, b = ${b}, Var(${a}X + ${b}) = ${a * a}·Var(X).`,
        slots: [
          {
            id: 'def',
            role: '1. Mean of the Transformed Variable',
            options: [
              { id: 'ok', text: `Let Y = ${a}X + ${b} and μ = E(X). By linearity, E(Y) = ${a}μ + ${b}.` },
              { id: 'err-gap', text: `Let E(Y) = ${a}μ because adding constant ${b} does not affect expectation.`, errorCode: 'logic-gap', feedback: `Adding a constant shifts the mean by +${b}: E(${a}X + ${b}) = ${a}μ + ${b}.` }
            ]
          },
          {
            id: 'lin',
            role: '2. Deviation from the Mean',
            options: [
              { id: 'ok', text: `Subtract the mean: Y − E(Y) = (${a}X + ${b}) − (${a}μ + ${b}) = ${a}(X − μ).` },
              { id: 'err-circ', text: `Assume Var(${a}X + ${b}) = ${a * a}Var(X) and expand both sides.`, errorCode: 'circular-proof', feedback: 'Never assume the identity you are proving — compute Y − E(Y) directly.' }
            ]
          },
          {
            id: 'sub',
            role: '3. Square and Take Expectation',
            options: [
              { id: 'ok', text: `Var(Y) = E[(Y − E(Y))²] = E[${a * a}(X − μ)²] = ${a * a}·E[(X − μ)²] = ${a * a}·Var(X).` },
              { id: 'err-gap2', text: `Var(Y) = E[${a}(X − μ)²] = ${a}·Var(X).`, errorCode: 'logic-gap', feedback: `Squaring ${a}(X − μ) squares the scale factor to ${a * a}, not ${a}!` }
            ]
          },
          {
            id: 'close',
            role: '4. Formal Conclusion',
            options: [
              { id: 'ok', text: `Adding constant ${b} cancels completely in deviations while scaling by ${a} multiplies variance by ${a}² = ${a * a}. Q.E.D.` },
              { id: 'err-weak', text: `Therefore adding ${b} adds ${b * b} to the variance.`, errorCode: 'logic-gap', feedback: `Shifting every data value by +${b} moves the centre without changing spread at all.` }
            ]
          }
        ],
        qedSummary: `Translation +${b} cancels in Y − E(Y), while squaring scales the spread factor ${a} into ${a * a}.`
      };
    }

    return base;
  }

  function buildProofChallenge(problem, seed = 1) {
    const sec = String(problem?.sectionId || problem?.section || '');
    const group = String(problem?.group || (problem?.scene?.kind === 'distribution' ? 'Statistics' : problem?.scene?.kind === 'force' ? 'Mechanics' : 'Pure'));
    let pool = PROOF_BANK.filter(item => item.sections.includes(sec));
    if (!pool.length) pool = PROOF_BANK.filter(item => item.groups.includes(group));
    if (!pool.length) pool = PROOF_BANK;
    const base = pool[hashSeed(seed) % pool.length];
    const chosen = parameteriseProof(base, seed);
    return {
      ...chosen,
      slots: chosen.slots.map((slot, idx) => ({
        id: slot.id,
        role: slot.role,
        options: shuffle(slot.options.map(o => ({ ...o })), hashSeed(seed) + 313 * (idx + 1))
      }))
    };
  }

  function verifyProofBuilder(challenge, selectedBySlot) {
    if (!challenge || !Array.isArray(challenge.slots)) {
      return { ok: false, kind: 'invalid', results: [], message: 'No proof challenge is active.' };
    }
    const results = [];
    for (const slot of challenge.slots) {
      const choiceId = selectedBySlot?.[slot.id];
      if (!choiceId) {
        return {
          ok: false,
          kind: 'incomplete',
          results,
          message: `Complete every logical slot first — “${slot.role}” still needs a statement.`
        };
      }
      const opt = slot.options.find(o => o.id === choiceId);
      const valid = Boolean(opt && opt.id === 'ok');
      results.push({
        slotId: slot.id,
        role: slot.role,
        ok: valid,
        errorCode: valid ? null : (opt?.errorCode || 'logic-gap'),
        feedback: valid ? 'Logically sound.' : (opt?.feedback || 'This statement breaks the deductive chain.')
      });
    }
    const firstErr = results.find(r => !r.ok);
    if (firstErr) {
      return {
        ok: false,
        kind: 'flaw',
        results,
        errorCode: firstErr.errorCode,
        message: `Check ${firstErr.role}: ${firstErr.feedback}`
      };
    }
    return {
      ok: true,
      kind: 'proved',
      results,
      qedSummary: challenge.qedSummary,
      message: `Q.E.D. — every link in this ${challenge.architecture.toLowerCase()} is logically airtight.`
    };
  }

  // ---------------------------------------------------------------------------
  // Pillar B: Live Step-to-Canvas Geometric Cue Extractor
  // Maps an algebraic step (math + explanation) to an exact visual highlight on
  // the active problem's canvas plot (stationary point, tangent, area, root,
  // intersection, or evaluated coordinate pin).
  // ---------------------------------------------------------------------------
  function extractStepVisualCue(step, problem) {
    const s = problem?.scene;
    if (!step || !s || !Array.isArray(s.curves) || !s.curves.length) return null;
    const primary = s.curves[0];
    if (typeof primary.fn !== 'function') return null;
    const xMin = Number.isFinite(s.xMin) ? s.xMin : 0;
    const xMax = Number.isFinite(s.xMax) && s.xMax > xMin ? s.xMax : xMin + 1;
    const xSpan = xMax - xMin;
    const safeEval = (fn, x) => { try { const v = fn(x); return Number.isFinite(v) ? v : NaN; } catch (_) { return NaN; } };
    const math = String(step.math || '');
    const exp = String(step.explanation || '');
    const blob = `${math} ${exp}`.toLowerCase();
    const eps = Math.max(1e-4, xSpan * 1e-3);
    const slopeAt = x => {
      const ya = safeEval(primary.fn, Math.max(xMin, x - eps));
      const yb = safeEval(primary.fn, Math.min(xMax, x + eps));
      const d = Math.min(xMax, x + eps) - Math.max(xMin, x - eps);
      return (Number.isFinite(ya) && Number.isFinite(yb) && d > 1e-9) ? (yb - ya) / d : NaN;
    };

    // Helper: find numeric stationary point on [xMin, xMax]
    const findExtrema = () => {
      let bestX = null, bestAbsSlope = Infinity;
      const N = 80;
      for (let i = 1; i < N; i++) {
        const x = xMin + (i / N) * xSpan;
        const sl = slopeAt(x);
        if (Number.isFinite(sl) && Math.abs(sl) < bestAbsSlope) {
          bestAbsSlope = Math.abs(sl);
          bestX = x;
        }
      }
      if (bestX === null) return null;
      const y = safeEval(primary.fn, bestX);
      return Number.isFinite(y) ? { x: bestX, y } : null;
    };

    // Helper: extract explicit variable assignment like t = 5, x = 3.2, f(2) = 9
    const extractPinnedX = () => {
      const fnCall = math.match(/[a-zA-Z]\(\s*(-?\d+(?:\.\d+)?)\s*\)/);
      if (fnCall) {
        const val = Number(fnCall[1]);
        if (Number.isFinite(val) && val >= xMin - 1e-6 && val <= xMax + 1e-6) return val;
      }
      const assign = math.match(/\b(?:x|t|u|k|θ)\s*=\s*(-?\d+(?:\.\d+)?)/i);
      if (assign) {
        const val = Number(assign[1]);
        if (Number.isFinite(val) && val >= xMin - 1e-6 && val <= xMax + 1e-6) return val;
      }
      return null;
    };

    // 1. Intersection of two curves
    if (s.curves.length >= 2 && /intersect|meet|equal|simultaneous|cross/.test(blob)) {
      const c2 = s.curves[1];
      let bestX = null, bestDiff = Infinity;
      for (let i = 0; i <= 100; i++) {
        const x = xMin + (i / 100) * xSpan;
        const d = Math.abs(safeEval(primary.fn, x) - safeEval(c2.fn, x));
        if (Number.isFinite(d) && d < bestDiff) { bestDiff = d; bestX = x; }
      }
      if (bestX !== null) {
        const y = safeEval(primary.fn, bestX);
        if (Number.isFinite(y)) {
          return { kind: 'intersection', x: bestX, y, label: `Intersection (${Number(bestX.toFixed(2))}, ${Number(y.toFixed(2))})` };
        }
      }
    }

    // 2. Integral / Area / Probability region
    if (/∫|integral|area|p\(|probab|tail|cumulat|trapezium|region/.test(blob)) {
      const pinned = extractPinnedX();
      const xA = xMin;
      const xB = pinned !== null && pinned > xMin + xSpan * 0.05 ? pinned : xMin + xSpan * 0.65;
      return { kind: 'area', x: xA, x2: xB, label: `Shaded region [${Number(xA.toFixed(2))}, ${Number(xB.toFixed(2))}]` };
    }

    // 3. Stationary point / turning point / vertex / maximum / minimum
    if (/stationary|turning|maximum|minimum|vertex|peak|trough|″|''|second derivative/.test(blob) || (/['′]\([^)]*\)\s*=\s*0/.test(math))) {
      const pinned = extractPinnedX();
      const ext = pinned !== null ? { x: pinned, y: safeEval(primary.fn, pinned) } : findExtrema();
      if (ext && Number.isFinite(ext.y)) {
        return { kind: 'stationary', x: ext.x, y: ext.y, slope: 0, label: `Stationary (${Number(ext.x.toFixed(2))}, ${Number(ext.y.toFixed(2))})` };
      }
    }

    // 4. Local gradient / derivative / tangent
    if (/['′]|dy\/dx|dh\/dt|ds\/dt|dv\/dt|gradient|tangent|slope|rate of change|differentiat/.test(blob)) {
      const pinned = extractPinnedX();
      const x = pinned !== null ? pinned : (xMin + xSpan * 0.35);
      const y = safeEval(primary.fn, x);
      const sl = slopeAt(x);
      if (Number.isFinite(y) && Number.isFinite(sl)) {
        return { kind: 'tangent', x, y, slope: sl, label: `Tangent slope ≈ ${Number(sl.toFixed(2))}` };
      }
    }

    // 5. Explicit x / t value pin
    const pinned = extractPinnedX();
    if (pinned !== null) {
      const y = safeEval(primary.fn, pinned);
      if (Number.isFinite(y)) {
        return { kind: 'point', x: pinned, y, label: `(${Number(pinned.toFixed(2))}, ${Number(y.toFixed(2))})` };
      }
    }

    // 6. Root / zero crossing
    if (/root|zero|ground|x-intercept|f\(x\)\s*=\s*0/.test(blob)) {
      const roots = findNumericRoots(x => safeEval(primary.fn, x), xMin, xMax, 120);
      if (roots.length) {
        const rx = roots[0];
        return { kind: 'point', x: rx, y: 0, label: `Root x ≈ ${Number(rx.toFixed(2))}` };
      }
    }

    return null;
  }

  // ---------------------------------------------------------------------------
  // Pillar D: Linked Multi-Part (a) -> (b) -> (c) Synoptic Investigations
  // with genuine Error-Carried-Forward (ECF) method-mark evaluation.
  // ---------------------------------------------------------------------------
  function buildSynopticInvestigation(problem, seed = 1) {
    const rand = rng(hashSeed(seed) ^ 0x4a7b2c);
    const pick = arr => arr[Math.floor(rand() * arr.length)];
    const sec = String(problem?.sectionId || problem?.section || '');
    const group = String(problem?.group || (problem?.scene?.kind === 'distribution' ? 'Statistics' : problem?.scene?.kind === 'force' ? 'Mechanics' : 'Pure'));

    // 1. Mechanics: Linked Kinematics + Work-Energy Chain
    if (group === 'Mechanics' || problem?.scene?.kind === 'force' || /^9709-4\.|^9231-3\./.test(sec)) {
      const m = pick([2, 4, 5]);
      const u = pick([12, 16, 20]);
      const decel = pick([2, 4]);
      const tStop = u / decel;
      const dist = 0.5 * u * tStop;
      const brakeF = m * decel;
      const workDone = brakeF * dist;
      return {
        id: 'syn-mechanics',
        title: 'Linked braking & energy investigation',
        context: `A ${m} kg trolley enters a braking zone at u = ${u} m/s under a constant opposing force of F = ${brakeF} N (deceleration a = −${decel} m/s²).`,
        parts: [
          {
            id: 'a',
            label: 'Part (a)',
            prompt: 'Find the time t* required for the trolley to come instantaneously to rest (v = 0).',
            unit: 's',
            precision: 2,
            exactValue: tStop,
            hint: `Use v = u + at with v = 0, u = ${u}, and a = −${decel}.`,
            explanation: `0 = ${u} − ${decel}t* ⇒ t* = ${u}/${decel} = ${tStop} s.`
          },
          {
            id: 'b',
            label: 'Part (b)',
            prompt: 'Using your stopping time t* from Part (a), calculate the braking distance s covered before stopping.',
            unit: 'm',
            precision: 2,
            exactValue: dist,
            ecfEvaluate: prev => Number.isFinite(prev.a) ? 0.5 * u * prev.a : NaN,
            hint: `Use s = ½(u + v)·t* = ½(${u} + 0)·t* with your Part (a) value.`,
            explanation: `s = ½(${u})(${tStop}) = ${dist} m (or from v² = u² + 2as).`
          },
          {
            id: 'c',
            label: 'Part (c)',
            prompt: `Using your braking distance s from Part (b), calculate the work done against the ${brakeF} N braking force (W = F·s).`,
            unit: 'J',
            precision: 1,
            exactValue: workDone,
            ecfEvaluate: prev => Number.isFinite(prev.b) ? brakeF * prev.b : NaN,
            hint: `Multiply the braking force ${brakeF} N by your Part (b) distance s — notice it also equals the initial kinetic energy ½mu²!`,
            explanation: `W = ${brakeF} × ${dist} = ${workDone} J = ½(${m})(${u}²) (Work–Energy Theorem).`
          }
        ]
      };
    }

    // 2. Statistics: Linked Standardisation -> Probability -> Expected Count
    if (group === 'Statistics' || problem?.scene?.kind === 'distribution' || /^9709-[56]\.|^9231-4\./.test(sec)) {
      const mu = pick([50, 60, 80]);
      const sig = pick([4, 5, 8]);
      const zExact = pick([1.0, 1.5, 2.0]);
      const xCut = mu + zExact * sig;
      const tailProb = Number((1 - normalCdfApprox(zExact)).toFixed(4));
      const nBatch = pick([200, 400, 500]);
      const expected = Number((nBatch * tailProb).toFixed(1));
      return {
        id: 'syn-stats',
        title: 'Linked Normal standardisation & batch forecast',
        context: `Component lifetimes follow X ~ N(${mu}, ${sig}²). Quality control inspects a threshold at x = ${xCut}.`,
        parts: [
          {
            id: 'a',
            label: 'Part (a)',
            prompt: `Standardise x = ${xCut} to find the z-score z = (x − μ) / σ.`,
            unit: '',
            precision: 2,
            exactValue: zExact,
            hint: `Compute (${xCut} − ${mu}) / ${sig}.`,
            explanation: `z = (${xCut} − ${mu}) / ${sig} = ${zExact.toFixed(2)}.`
          },
          {
            id: 'b',
            label: 'Part (b)',
            prompt: `Using your z-score from Part (a), find the upper-tail probability P(X > ${xCut}) = 1 − Φ(z) (use the Standard normal reference on the left).`,
            unit: '',
            precision: 3,
            exactValue: tailProb,
            ecfEvaluate: prev => Number.isFinite(prev.a) ? 1 - normalCdfApprox(prev.a) : NaN,
            hint: 'Look up Right-tail probability 1 − Φ(z) in the Standard normal reference.',
            explanation: `P(Z > ${zExact.toFixed(2)}) = 1 − Φ(${zExact.toFixed(2)}) ≈ ${tailProb.toFixed(4)}.`
          },
          {
            id: 'c',
            label: 'Part (c)',
            prompt: `In an independent batch of N = ${nBatch} components, use your probability from Part (b) to find the expected number exceeding ${xCut}.`,
            unit: 'items',
            precision: 1,
            exactValue: expected,
            ecfEvaluate: prev => Number.isFinite(prev.b) ? nBatch * prev.b : NaN,
            hint: `Expected count for Binomial(${nBatch}, p) is E = N·p.`,
            explanation: `E = ${nBatch} × ${tailProb.toFixed(4)} ≈ ${expected} components.`
          }
        ]
      };
    }

    // 3. Vectors (3D): Dot Product -> Angle -> Scalar Projection
    if (problem?.scene?.kind === 'vectors' || /(?:9709-3\.7|9231-1\.2)/.test(sec)) {
      const aVec = pick([[2, 1, 2], [2, 2, 1], [1, 2, 2]]);
      const bVec = pick([[0, 3, 4], [3, 0, 4], [4, 3, 0]]);
      const dot = aVec[0] * bVec[0] + aVec[1] * bVec[1] + aVec[2] * bVec[2];
      const magA = Math.hypot(...aVec); // 3
      const magB = Math.hypot(...bVec); // 5
      const angleDeg = Number((Math.acos(dot / (magA * magB)) * 180 / Math.PI).toFixed(2));
      const proj = Number((dot / magB).toFixed(3));
      return {
        id: 'syn-vectors',
        title: 'Linked 3D vector geometry investigation',
        context: `Two displacement vectors in 3D space are a = (${aVec.join(', ')}) (|a| = ${magA}) and b = (${bVec.join(', ')}) (|b| = ${magB}).`,
        parts: [
          {
            id: 'a',
            label: 'Part (a)',
            prompt: 'Compute the scalar dot product a · b.',
            unit: '',
            precision: 2,
            exactValue: dot,
            hint: `Sum the component products: (${aVec[0]})(${bVec[0]}) + (${aVec[1]})(${bVec[1]}) + (${aVec[2]})(${bVec[2]}).`,
            explanation: `a · b = ${aVec[0]}·${bVec[0]} + ${aVec[1]}·${bVec[1]} + ${aVec[2]}·${bVec[2]} = ${dot}.`
          },
          {
            id: 'b',
            label: 'Part (b)',
            prompt: 'Using your dot product from Part (a), find the angle θ between a and b in degrees.',
            unit: '°',
            precision: 1,
            exactValue: angleDeg,
            ecfEvaluate: prev => {
              if (!Number.isFinite(prev.a)) return NaN;
              const c = prev.a / (magA * magB);
              return Math.abs(c) <= 1 ? Math.acos(c) * 180 / Math.PI : NaN;
            },
            hint: `Use cos θ = (a · b) / (|a|·|b|) = (a · b) / ${magA * magB}, then convert radians to degrees.`,
            explanation: `cos θ = ${dot} / ${magA * magB} ⇒ θ = ${angleDeg.toFixed(1)}°.`
          },
          {
            id: 'c',
            label: 'Part (c)',
            prompt: 'Using your dot product from Part (a), find the scalar projection of a onto b: (a · b) / |b|.',
            unit: '',
            precision: 2,
            exactValue: proj,
            ecfEvaluate: prev => Number.isFinite(prev.a) ? prev.a / magB : NaN,
            hint: `Divide your Part (a) dot product by |b| = ${magB}.`,
            explanation: `Projection = ${dot} / ${magB} = ${proj.toFixed(2)}.`
          }
        ]
      };
    }

    // 4. Default Pure / Calculus / Quadratics: Stationary Point -> Peak Value -> Definite Area
    const aCoeff = pick([1, 2]);
    const xStar = pick([2, 3, 4]);
    const bCoeff = 2 * aCoeff * xStar;
    const cCoeff = pick([3, 5, 6]);
    const yStar = -aCoeff * xStar * xStar + bCoeff * xStar + cCoeff;
    const areaExact = Number(((-aCoeff / 3) * xStar ** 3 + (bCoeff / 2) * xStar ** 2 + cCoeff * xStar).toFixed(3));
    return {
      id: 'syn-calculus',
      title: 'Linked calculus optimisation & accumulation investigation',
      context: `A curved profile follows f(x) = −${aCoeff}x² + ${bCoeff}x + ${cCoeff} for x ≥ 0.`,
      parts: [
        {
          id: 'a',
          label: 'Part (a)',
          prompt: 'Differentiate f(x) and solve f′(x*) = 0 to locate the stationary point x*.',
          unit: '',
          precision: 2,
          exactValue: xStar,
          hint: `f′(x) = −${2 * aCoeff}x + ${bCoeff}. Set f′(x*) = 0.`,
          explanation: `−${2 * aCoeff}x* + ${bCoeff} = 0 ⇒ x* = ${xStar}.`
        },
        {
          id: 'b',
          label: 'Part (b)',
          prompt: 'Substitute your x* from Part (a) into f(x) to calculate the maximum height y* = f(x*).',
          unit: '',
          precision: 2,
          exactValue: yStar,
          ecfEvaluate: prev => Number.isFinite(prev.a) ? (-aCoeff * prev.a * prev.a + bCoeff * prev.a + cCoeff) : NaN,
          hint: `Evaluate f(x*) = −${aCoeff}(x*)² + ${bCoeff}(x*) + ${cCoeff} using your Part (a) value.`,
          explanation: `f(${xStar}) = −${aCoeff}(${xStar}²) + ${bCoeff}(${xStar}) + ${cCoeff} = ${yStar}.`
        },
        {
          id: 'c',
          label: 'Part (c)',
          prompt: 'Integrate f(x) from x = 0 to your x* from Part (a) to find the exact area ∫₀^{x*} f(x) dx.',
          unit: '',
          precision: 2,
          exactValue: areaExact,
          ecfEvaluate: prev => Number.isFinite(prev.a) ? ((-aCoeff / 3) * prev.a ** 3 + (bCoeff / 2) * prev.a ** 2 + cCoeff * prev.a) : NaN,
          hint: `Antiderivative is F(x) = −(${aCoeff}/3)x³ + ${bCoeff / 2}x² + ${cCoeff}x. Evaluate F(x*) − F(0).`,
          explanation: `∫₀^${xStar} f(x) dx = −(${aCoeff}/3)(${xStar}³) + ${bCoeff / 2}(${xStar}²) + ${cCoeff}(${xStar}) = ${areaExact.toFixed(2)}.`
        }
      ]
    };
  }

  function verifySynopticInvestigation(investigation, submittedRaw) {
    if (!investigation || !Array.isArray(investigation.parts)) {
      return { ok: false, kind: 'invalid', parts: [], exactCount: 0, ecfCount: 0, total: 0, message: 'No synoptic investigation is active.' };
    }
    const parsedNums = {};
    for (const part of investigation.parts) {
      const val = parseNumber(submittedRaw?.[part.id] ?? '');
      if (val === null) {
        return {
          ok: false,
          kind: 'incomplete',
          parts: [],
          exactCount: 0,
          ecfCount: 0,
          total: investigation.parts.length,
          message: `Enter a number or mathematical expression for ${part.label} before checking.`
        };
      }
      parsedNums[part.id] = val;
    }

    const parts = [];
    let anyEarlierWrong = false;
    for (const part of investigation.parts) {
      const val = parsedNums[part.id];
      const tol = Math.max(0.5 * Math.pow(10, -(part.precision ?? 2)), Math.abs(part.exactValue) * 0.004, 1e-4);
      if (closeEnough(val, part.exactValue, tol)) {
        parts.push({
          id: part.id,
          label: part.label,
          status: 'exact',
          submitted: val,
          expected: part.exactValue,
          errorCode: null,
          message: `Exact! ${part.explanation}`
        });
      } else {
        let isEcf = false;
        let ecfExpected = NaN;
        if (anyEarlierWrong && typeof part.ecfEvaluate === 'function') {
          ecfExpected = part.ecfEvaluate(parsedNums);
          if (Number.isFinite(ecfExpected)) {
            const ecfTol = Math.max(0.5 * Math.pow(10, -(part.precision ?? 2)), Math.abs(ecfExpected) * 0.006, 1e-3);
            isEcf = closeEnough(val, ecfExpected, ecfTol);
          }
        }
        if (isEcf) {
          parts.push({
            id: part.id,
            label: part.label,
            status: 'ecf',
            submitted: val,
            expected: part.exactValue,
            ecfExpected,
            errorCode: 'ecf-cascade',
            message: `Method mark (Error Carried Forward)! Your formula in ${part.label} is mathematically sound for your earlier answer — repair the earlier part to unlock the exact value.`
          });
        } else {
          anyEarlierWrong = true;
          const diag = classifyNumericError(val, part.exactValue);
          parts.push({
            id: part.id,
            label: part.label,
            status: 'wrong',
            submitted: val,
            expected: part.exactValue,
            errorCode: diag?.code || 'calculation',
            message: diag ? `${part.label}: ${diag.message}` : `${part.label} does not match yet. ${part.hint}`
          });
        }
      }
    }

    const exactCount = parts.filter(p => p.status === 'exact').length;
    const ecfCount = parts.filter(p => p.status === 'ecf').length;
    const total = parts.length;
    const ok = exactCount === total;
    const firstWrong = parts.find(p => p.status === 'wrong');
    const summary = ok
      ? `All ${total} linked parts exact! Your reasoning carried cleanly across every stage.`
      : ecfCount > 0
        ? `${exactCount}/${total} exact · ${ecfCount} Error-Carried-Forward method mark${ecfCount > 1 ? 's' : ''} awarded! Fix ${firstWrong ? firstWrong.label : 'the earlier slip'} and re-evaluate downstream parts.`
        : `${exactCount}/${total} exact. Revisit ${firstWrong ? firstWrong.label : 'your first slip'} before propagating into later parts.`;
    return {
      ok,
      kind: ok ? 'exact' : ecfCount > 0 ? 'ecf' : 'wrong',
      exactCount,
      ecfCount,
      total,
      parts,
      errorCode: ok ? null : (ecfCount > 0 ? 'ecf-cascade' : (firstWrong?.errorCode || 'calculation')),
      message: summary
    };
  }

  // ---------------------------------------------------------------------------
  // Pillar E: Interactive "Mind's Eye" Mental Visualisation Challenge
  // Veils the animated graph so the learner predicts global shape, key landmark
  // position, and midpoint rate of change purely from the model equations.
  // ---------------------------------------------------------------------------
  function buildMindsEyeChallenge(problem, seed = 1) {
    const s = problem?.scene;
    const fn = s?.curves?.[0]?.fn;
    const xMin = Number.isFinite(s?.xMin) ? s.xMin : 0;
    const xMax = Number.isFinite(s?.xMax) && s.xMax > xMin ? s.xMax : xMin + 1;
    const xSpan = xMax - xMin;
    const safeEval = x => { try { const v = fn(x); return Number.isFinite(v) ? v : NaN; } catch (_) { return NaN; } };

    const N = 60;
    const pts = [];
    if (typeof fn === 'function') {
      for (let i = 0; i <= N; i++) {
        const u = i / N;
        const x = xMin + u * xSpan;
        const y = safeEval(x);
        if (Number.isFinite(y)) pts.push({ u, x, y });
      }
    }

    let maxPt = pts[0] || { u: 0.5, x: (xMin + xMax) / 2, y: 0 };
    let minPt = maxPt;
    for (const p of pts) {
      if (p.y > maxPt.y) maxPt = p;
      if (p.y < minPt.y) minPt = p;
    }
    const ySpan = Math.max(1e-6, maxPt.y - minPt.y);

    // Count interior sign changes of slope to classify global shape accurately
    let posSteps = 0, negSteps = 0, turns = 0, prevSign = 0;
    let firstTurnPt = null;
    for (let i = 1; i < pts.length; i++) {
      const dy = pts[i].y - pts[i - 1].y;
      if (Math.abs(dy) < ySpan * 0.004) continue;
      const sg = dy > 0 ? 1 : -1;
      if (sg > 0) posSteps++; else negSteps++;
      if (prevSign !== 0 && sg !== prevSign) {
        turns++;
        if (!firstTurnPt) firstTurnPt = pts[i - 1];
      }
      prevSign = sg;
    }

    let trueShape = 'rising';
    let landmarkPt = maxPt;
    let landmarkDesc = 'the highest point (maximum)';
    if (turns >= 2) {
      trueShape = 'oscillating';
      landmarkPt = firstTurnPt || maxPt;
      landmarkDesc = 'the first turning peak/trough';
    } else if (turns === 1) {
      const interiorMax = maxPt.u > 0.06 && maxPt.u < 0.94;
      const interiorMin = minPt.u > 0.06 && minPt.u < 0.94;
      if (interiorMax && (!interiorMin || (maxPt.y - pts[0].y) >= (pts[0].y - minPt.y))) {
        trueShape = 'arch-peak';
        landmarkPt = maxPt;
        landmarkDesc = 'the peak (maximum)';
      } else {
        trueShape = 'valley-trough';
        landmarkPt = minPt;
        landmarkDesc = 'the trough (minimum)';
      }
    } else if (negSteps > posSteps * 1.4) {
      trueShape = 'falling';
      landmarkPt = minPt;
      landmarkDesc = 'the lowest value (endpoint minimum)';
    } else {
      trueShape = 'rising';
      landmarkPt = maxPt;
      landmarkDesc = 'the highest value (endpoint maximum)';
    }

    // Midpoint derivative sign
    const midX = xMin + 0.5 * xSpan;
    const eps = Math.max(1e-4, xSpan * 0.015);
    const yL = typeof fn === 'function' ? safeEval(Math.max(xMin, midX - eps)) : 0;
    const yR = typeof fn === 'function' ? safeEval(Math.min(xMax, midX + eps)) : 0;
    const midSlope = (Number.isFinite(yL) && Number.isFinite(yR)) ? (yR - yL) / (2 * eps) : 0;
    const scaledMidSlope = midSlope * (xSpan / ySpan);
    const trueMidSign = Math.abs(scaledMidSlope) < 0.18 ? 'flat' : scaledMidSlope > 0 ? 'rising' : 'falling';

    const shapeOptions = shuffle([
      { id: 'arch-peak', label: 'Rises to an interior peak (maximum), then falls' },
      { id: 'valley-trough', label: 'Falls to an interior trough (minimum), then rises' },
      { id: 'rising', label: 'Increases steadily across the domain' },
      { id: 'falling', label: 'Decreases steadily across the domain' },
      { id: 'oscillating', label: 'Oscillates through multiple turning points' }
    ].filter(o => o.id === trueShape || o.id !== 'oscillating' || turns >= 1).slice(0, 4), hashSeed(seed) + 401);
    if (!shapeOptions.some(o => o.id === trueShape)) {
      shapeOptions[0] = { id: trueShape, label: trueShape === 'oscillating' ? 'Oscillates through multiple turning points' : 'Rises to an interior peak (maximum), then falls' };
    }

    return {
      xMin,
      xMax,
      xLabel: s?.xLabel || 'x',
      trueShape,
      shapeOptions,
      landmarkDesc,
      trueLandmarkU: Number(landmarkPt.u.toFixed(3)),
      trueLandmarkX: Number(landmarkPt.x.toFixed(2)),
      trueLandmarkY: Number(landmarkPt.y.toFixed(2)),
      midX: Number(midX.toFixed(2)),
      trueMidSign,
      midSlope: Number(midSlope.toFixed(2))
    };
  }

  function verifyMindsEye(challenge, answers) {
    if (!challenge) return { ok: false, kind: 'invalid', score: 0, total: 3, message: 'No Mind’s Eye challenge active.' };
    if (!answers?.shape || !answers?.midSign || !Number.isFinite(Number(answers?.landmarkU))) {
      return { ok: false, kind: 'incomplete', score: 0, total: 3, message: 'Commit to all three mental predictions (shape, landmark position, and midpoint direction) before lifting the veil.' };
    }
    const shapeOk = answers.shape === challenge.trueShape;
    const predU = Math.max(0, Math.min(1, Number(answers.landmarkU)));
    const landmarkErr = Math.abs(predU - challenge.trueLandmarkU);
    const landmarkOk = landmarkErr <= 0.16;
    const midOk = answers.midSign === challenge.trueMidSign;
    const score = Number(shapeOk) + Number(landmarkOk) + Number(midOk);
    const ok = score >= 2;
    const predX = Number((challenge.xMin + predU * (challenge.xMax - challenge.xMin)).toFixed(2));
    return {
      ok,
      kind: ok ? 'confirmed' : 'surprise',
      score,
      total: 3,
      shapeOk,
      landmarkOk,
      midOk,
      predX,
      trueX: challenge.trueLandmarkX,
      trueY: challenge.trueLandmarkY,
      errorCode: ok ? null : 'mental-model-gap',
      message: score === 3
        ? `Sharp Mind’s Eye (3/3)! Your mental image matched the shape, landmark (${challenge.trueLandmarkX}), and midpoint slope cleanly.`
        : ok
          ? `Strong mental forecast (${score}/3)! The veil is lifted — compare your predicted landmark (${predX}) against the true landmark (${challenge.trueLandmarkX}) on the live graph.`
          : `Useful surprise (${score}/3) — watch the unveiled graph closely! The true landmark sits at ${challenge.trueLandmarkX} and the midpoint slope is ${challenge.trueMidSign} (${challenge.midSlope}).`
    };
  }

  // ---------------------------------------------------------------------------
  // Pillar F: Crisp XSS-Safe Semantic Math Typesetter
  // Escapes HTML first, then formats superscripts, subscripts, square roots,
  // clean inline fractions, and Greek / calculus operators.
  // ---------------------------------------------------------------------------
  function formatMathHTML(input) {
    const raw = String(input ?? '');
    let out = raw.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
    // Wrap unambiguous derivative and simple numeric/symbolic fractions
    out = out.replace(/\b(d[²2]?[a-zA-Z]?)\s*\/\s*(d[a-zA-Z][²2]?)\b/g, '<span class="m-frac"><span class="m-num">$1</span><span class="m-den">$2</span></span>');
    out = out.replace(/\[([^\[\]]+)\]\s*\/\s*([a-zA-Z0-9]+)\b/g, '<span class="m-frac"><span class="m-num">$1</span><span class="m-den">$2</span></span>');
    out = out.replace(/\b(\d{1,2})\s*\/\s*(\d{1,2})\b/g, '<span class="m-frac"><span class="m-num">$1</span><span class="m-den">$2</span></span>');
    // Square roots: sqrt(expr) or √(expr) or √2
    out = out.replace(/(?:sqrt|√)\(([^()]+)\)/g, '<span class="m-sqrt"><span class="m-rad">√</span><span class="m-radicand">$1</span></span>');
    out = out.replace(/√([a-zA-Z0-9]+)/g, '<span class="m-sqrt"><span class="m-rad">√</span><span class="m-radicand">$1</span></span>');
    // Braced superscripts & subscripts: e^{-0.5t}, lim_{h->0}, x^{n+1}
    out = out.replace(/\^\{([^}]+)\}/g, '<sup class="m-sup">$1</sup>');
    out = out.replace(/_\{([^}]+)\}/g, '<sub class="m-sub">$1</sub>');
    // Simple caret powers: x^2, (x+1)^3, 10^-2
    out = out.replace(/\^(-?[a-zA-Z0-9]+)/g, '<sup class="m-sup">$1</sup>');
    // Simple subscripts: u_1, h_0, x_n (avoid snake_case words longer than 2 chars)
    out = out.replace(/\b([a-zA-ZΦσμ])_([a-zA-Z0-9]{1,3})\b/g, '$1<sub class="m-sub">$2</sub>');
    // Unicode superscripts -> semantic <sup> for crisp baseline alignment
    out = out.replace(/([a-zA-Z0-9\)\]])([²³⁴⁵⁶⁷⁸⁹⁰¹]+)/g, (_, base, sup) => {
      const map = { '⁰': '0', '¹': '1', '²': '2', '³': '3', '⁴': '4', '⁵': '5', '⁶': '6', '⁷': '7', '⁸': '8', '⁹': '9' };
      return base + '<sup class="m-sup">' + sup.split('').map(ch => map[ch] || ch).join('') + '</sup>';
    });
    // Clean standalone Greek words only when typed as math tokens
    out = out.replace(/\bpi\b/g, 'π').replace(/\btheta\b/g, 'θ').replace(/\blambda\b/g, 'λ').replace(/\bsigma\b/g, 'σ');
    // Clean arrows & inequalities inside math expressions (matching HTML-escaped tokens)
    out = out.replace(/-&gt;/g, '→').replace(/=&gt;/g, '⇒').replace(/&lt;=/g, '≤').replace(/&gt;=/g, '≥').replace(/!=/g, '≠');
    return out;
  }

  return Object.freeze({
    parseNumber, parseSymbolic, expressionsEquivalent, verifyWorkingLine,
    gradeDerivativeSketch, verifyDerivationChain,
    buildCounterexampleChallenge, verifyCounterexample,
    buildRepresentationBridge,
    buildInverseChallenge, verifyInverseModel,
    buildProofChallenge, verifyProofBuilder,
    buildSynopticInvestigation, verifySynopticInvestigation,
    buildMindsEyeChallenge, verifyMindsEye,
    formatMathHTML,
    extractStepVisualCue,
    hashSeed, rng, shuffle, shuffleSteps, validateOrder, checkAnswers,
    classifyNumericError, diagnoseNumericError,
    buildFlawChallenge, checkFlawChoice,
    buildDependencyGraph, buildDomainVariation, buildFallbackVariation: buildDomainVariation,
    gapOperationText, LIMITS
  });
});
