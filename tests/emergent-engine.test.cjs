'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const Engine = require('../emergent-mathematics/engine.js');

test('mathematical input accepts exact arithmetic, scientific notation, functions and Unicode', () => {
  const samples = [
    ['1/4', 0.25], ['2 + 3 * 4', 14], ['(2+3)*4', 20], ['1.25e-3', 0.00125],
    ['−6 × 2 ÷ 3', -4], ['sqrt(81)', 9], ['√(25)', 5], ['ln(e)', 1],
    ['log(1000)', 3], ['exp(0)', 1], ['sin(pi/2)', 1], ['cos(0)', 1],
    ['2π', 2 * Math.PI], ['3(1 + 2)', 9], ['2sin(π/2)', 2], ['.5 + .25', 0.75]
  ];
  for (const [input, expected] of samples) assert.equal(Engine.parseNumber(input), expected, input);
  assert.equal(Engine.parseNumber(0), 0);
  assert.equal(Engine.parseNumber(-12.5), -12.5);
});

test('powers have mathematical precedence and are right-associative', () => {
  const samples = [
    ['-2^2', -4], ['(-2)^2', 4], ['2^-2', 0.25], ['2^3^2', 512],
    ['2^(-3)', 0.125], ['-2^-2', -0.25], ['4^0.5', 2], ['2**3', 8]
  ];
  for (const [input, expected] of samples) assert.equal(Engine.parseNumber(input), expected, input);
});

test('exact answers support the cube-root and inverse-trigonometric operations used by the scenarios', () => {
  assert.equal(Engine.parseNumber('cbrt(-8)'), -2);
  assert.equal(Engine.parseNumber('∛(27)'), 3);
  assert.equal(Engine.parseNumber('asin(0.5)'), Math.asin(0.5));
  assert.equal(Engine.parseNumber('acos(0.5)'), Math.acos(0.5));
  assert.equal(Engine.parseNumber('atan(1)'), Math.atan(1));
  assert.equal(Engine.parseNumber('asin(2)'), null);
});

test('empty, malformed, non-finite and code inputs cannot become numerical answers', () => {
  const inputs = [
    '', ' ', null, undefined, false, [], {}, NaN, Infinity,
    '20 metres', '3s', '1 2', '12abc', '1e+', '2+', '*2', '3,5',
    'sin()', 'sqrt(-1)', 'ln(0)', '1/0', '0/0', 'exp(1000)', 'Infinity', 'NaN',
    'Math.PI', 'window.alert(1)', 'alert(1)', 'constructor(1)', '1;throw 2',
    '1//2', 'sin(1,2)', '[1]', '(()=>1)()', '2^1025'
  ];
  for (const input of inputs) assert.equal(Engine.parseNumber(input), null, String(input));
});

test('expression size and nesting limits reject work beyond the input budget', () => {
  assert.equal(Engine.parseNumber('1'.repeat(257)), null);
  assert.equal(Engine.parseNumber('('.repeat(30) + '1' + ')'.repeat(30)), null);
  assert.equal(Engine.parseNumber(Array(80).fill('1').join('+')), null);
  assert.equal(Engine.parseNumber('-'.repeat(30) + '1'), null);
  assert.equal(Engine.parseNumber('('.repeat(10) + '1' + ')'.repeat(10)), 1);
});

const peakProblem = {
  steps: [
    { id: 'd', math: 'h′(t) = 12 − 4t', requires: [] },
    { id: 's', math: '12 − 4t = 0', requires: ['d'] },
    { id: 't', math: 't = 3', requires: ['s'], gap: { before: 't = ', after: ' s', value: 3, tolerance: 0.005 } },
    { id: 'c', math: 'h″(t) = −4 < 0', requires: ['d'] },
    { id: 'h', math: 'h(3) = 20', requires: ['t'] }
  ],
  distractors: [{ id: 'wrong', math: 'h(t) = 0', explanation: 'Zero height identifies a crossing of the ground, not the greatest height.' }],
  answers: [
    { label: 'time', value: 3, unit: 's', precision: 2, tolerance: 0.005 },
    { label: 'height', value: 20, unit: 'm', precision: 2, tolerance: 0.005 }
  ]
};

test('all orders respecting mathematical dependencies are accepted', () => {
  for (const order of [
    ['d', 's', 't', 'c', 'h'],
    ['d', 'c', 's', 't', 'h'],
    ['d', 's', 't', 'h', 'c'],
    ['d', 's', 'c', 't', 'h']
  ]) {
    const result = Engine.validateOrder(peakProblem, order);
    assert.equal(result.ok, true, order.join(','));
    assert.equal(result.correctCount, 5);
  }
});

test('ordering feedback identifies dependency failures without requiring one canonical solution', () => {
  const result = Engine.validateOrder(peakProblem, ['d', 't', 's', 'c', 'h']);
  assert.equal(result.ok, false);
  assert.equal(result.kind, 'dependency');
  assert.equal(result.stepId, 't');
  assert.deepEqual(result.missing, ['s']);
  assert.equal(result.correctCount, 1);
  assert.match(result.message, /12 − 4t = 0/);
});

test('distractors, duplicates, unknown and missing steps cannot pass', () => {
  const cases = [
    [['d', 's', 't', 'c', 'h', 'wrong'], 'distractor'],
    [['d', 's', 't', 'c', 'h', 'h'], 'duplicate'],
    [['d', 's', 't', 'c', 'h', 'unknown'], 'unknown'],
    [['d', 's', 't'], 'missing'],
    [[], 'missing'],
    [null, 'invalid-selection']
  ];
  for (const [order, kind] of cases) {
    const result = Engine.validateOrder(peakProblem, order);
    assert.equal(result.ok, false);
    assert.equal(result.kind, kind);
  }
  assert.match(Engine.validateOrder(peakProblem, ['wrong']).message, /crossing of the ground/);
  assert.deepEqual(Engine.validateOrder(peakProblem, ['d', 's', 't']).missing, ['c', 'h']);
});

test('only an explicitly requested missing value is checked, and a blank is never zero', () => {
  const order = ['d', 'c', 's', 't', 'h'];
  const snapshot = JSON.stringify(peakProblem);
  assert.equal(Engine.validateOrder(peakProblem, order).ok, true);
  assert.equal(Engine.validateOrder(peakProblem, order, {}, { gapStepId: 't' }).kind, 'gap');
  assert.equal(Engine.validateOrder(peakProblem, order, { t: '9/3' }, { gapStepId: 't' }).ok, true);
  assert.equal(Engine.validateOrder(peakProblem, order, { t: '3 s' }, { gapStepId: 't' }).ok, false);
  assert.equal(Engine.validateOrder(peakProblem, order, { t: '4' }, { gapStepId: 't' }).kind, 'gap');
  assert.equal(Engine.validateOrder(peakProblem, order, {}, { gapStepId: 'missing' }).kind, 'invalid-problem');
  assert.equal(JSON.stringify(peakProblem), snapshot);
});

test('missing-value ordering feedback never quotes the hidden answer or its downstream calculation', () => {
  const problem = {
    steps: [
      { id: 'start', math: 'x = a + b', requires: [], explanation: 'Add the given values.' },
      { id: 'gap', math: 'x = 73', requires: ['start'], gap: { before: 'x = ', value: 73, after: ' m' } },
      { id: 'later', math: 'y = 2 × 73 = 146', requires: ['gap'], explanation: 'Double the previous result.' },
      { id: 'last', math: 'z = 146 + 1 = 147', requires: ['later'], explanation: 'Add one to that result.' }
    ]
  };
  for (const order of [
    ['gap', 'start', 'later', 'last'],
    ['start', 'later', 'gap', 'last'],
    ['start', 'gap', 'last', 'later']
  ]) {
    const result = Engine.validateOrder(problem, order, { gap: '1' }, { gapStepId: 'gap' });
    assert.equal(result.kind, 'dependency');
    assert.doesNotMatch(result.message, /73|146|147/);
    assert.match(result.message, /earlier result/);
  }
  const unmasked = Engine.validateOrder(problem, ['gap', 'start', 'later', 'last']);
  assert.match(unmasked.message, /x = 73/);
  assert.equal(Engine.validateOrder(problem, ['start', 'gap', 'later', 'last'], { gap: '73' }, { gapStepId: 'gap' }).ok, true);
});

test('independent answers admit exact alternatives and enforce the stated tolerance', () => {
  assert.equal(Engine.checkAnswers(peakProblem, ['12/4', '2+12*3-2*3^2']).ok, true);
  assert.equal(Engine.checkAnswers(peakProblem, ['3.005', '19.995']).ok, true);
  assert.equal(Engine.checkAnswers(peakProblem, ['3.006', '20']).ok, false);
  assert.equal(Engine.checkAnswers(peakProblem, ['3', '20.006']).ok, false);
  const invalid = Engine.checkAnswers(peakProblem, ['', '20']);
  assert.equal(invalid.ok, false);
  assert.equal(invalid.results[0].received, null);
  assert.equal(invalid.results[1].ok, true);
  assert.equal(Engine.checkAnswers({ answers: [{ value: 0, tolerance: 0 }] }, ['']).ok, false);
  assert.equal(Engine.checkAnswers({ answers: [{ value: 0, tolerance: 0 }] }, ['0']).ok, true);
  assert.equal(Engine.checkAnswers({ answers: [{ value: 0.3, tolerance: 0 }] }, ['0.1+0.2']).ok, true);
  assert.equal(Engine.checkAnswers({ answers: [{ value: 2.345, precision: 2 }] }, ['2.35']).ok, true);
  assert.equal(Engine.checkAnswers({ answers: [{ value: 2.345, precision: 2 }] }, ['2.36']).ok, false);
});

test('seeded shuffling is deterministic, non-mutating, and preserves each entry exactly once', () => {
  const values = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
  const initial = values.slice();
  const first = Engine.shuffle(values, 'a scenario seed');
  assert.deepEqual(first, Engine.shuffle(values, 'a scenario seed'));
  assert.notDeepEqual(first, Engine.shuffle(values, 'a different seed'));
  assert.deepEqual(first.slice().sort(), values.slice().sort());
  assert.deepEqual(values, initial);
  for (const seed of [0, 1, -7, 'chapter-1']) {
    const random = Engine.rng(seed);
    for (let index = 0; index < 100; index += 1) {
      const value = random();
      assert.ok(value >= 0 && value < 1);
    }
  }
});

test('jumbled banks never present an already valid reasoning order, including with distractors', () => {
  const original = JSON.stringify(peakProblem);
  for (const includeDistractors of [false, true]) {
    for (let seed = 0; seed < 100; seed++) {
      const cards = Engine.shuffleSteps(peakProblem, seed, includeDistractors);
      const correctIds = cards.filter(card => card.id !== 'wrong').map(card => card.id);
      assert.equal(Engine.validateOrder(peakProblem, correctIds).kind, 'dependency');
      assert.deepEqual(cards, Engine.shuffleSteps(peakProblem, seed, includeDistractors));
      assert.equal(cards.length, peakProblem.steps.length + Number(includeDistractors));
      assert.equal(new Set(cards.map(card => card.id)).size, cards.length);
    }
  }
  assert.equal(JSON.stringify(peakProblem), original);
});

test('malformed internal problems fail closed with recoverable feedback', () => {
  assert.equal(Engine.validateOrder({}, []).kind, 'invalid-problem');
  assert.equal(Engine.validateOrder({ steps: [{ id: 'a' }, { id: 'a' }] }, ['a']).kind, 'invalid-problem');
  assert.equal(Engine.validateOrder({ steps: [{ id: 'a', requires: ['missing'] }] }, ['a']).kind, 'invalid-problem');
  assert.equal(Engine.checkAnswers({}, []).ok, false);
  assert.equal(Engine.checkAnswers({ answers: [{ value: NaN }] }, []).ok, false);
});
