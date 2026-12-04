const test = require('node:test');
const assert = require('node:assert/strict');
const engine = import('../numbervision/engine.mjs');

const apply = (value, operation) => operation.kind === 'add' ? value + operation.value
  : operation.kind === 'multiply' ? value * operation.value : value / operation.value;

function assertLegacySeries(series, level, extractPattern, patternsMatch) {
  const period = level + 1;
  assert.equal(series.level, level);
  assert.equal(series.terms.length, period * 2 + 1);
  assert.equal(series.pattern.period, period);
  assert.equal(series.pattern.operations.length, period);
  assert.ok(series.terms.every(value => Number.isSafeInteger(value) && Math.abs(value) <= 9999));
  assert.ok(Number.isSafeInteger(series.nextValue) && Math.abs(series.nextValue) <= 9999);
  assert.deepEqual(extractPattern(series.terms, period, { generatorVersion: 2 }), series.pattern);
  assert.equal(patternsMatch(extractPattern(series.terms), series.pattern), true);
  for (let index = 0; index < series.terms.length - 1; index += 1) {
    assert.equal(apply(series.terms[index], series.pattern.operations[index % period]), series.terms[index + 1]);
  }
  for (let phase = 0; phase < period; phase += 1) assert.notEqual(series.terms[phase], series.terms[phase + period]);
  assert.equal(apply(series.terms.at(-1), series.pattern.operations[0]), series.nextValue);
}

test('a match preserves every operation, operand and phase while ignoring the starting number', async () => {
  const { extractPattern, patternsMatch, patternKey, describePattern } = await engine;
  const first = extractPattern([2, 5, 10, 13, 26], 2);
  const second = extractPattern([7, 10, 20, 23, 46], 2);
  const reordered = extractPattern([2, 4, 7, 14, 17], 2);
  const changedOperand = extractPattern([2, 7, 14, 19, 38], 2);
  assert.deepEqual(first.operations, [{ kind: 'add', value: 3 }, { kind: 'multiply', value: 2 }]);
  assert.equal(patternsMatch(first, second), true);
  assert.equal(patternKey(first), patternKey(second));
  assert.equal(patternsMatch(first, reordered), false);
  assert.equal(patternsMatch(first, changedOperand), false);
  assert.equal(patternsMatch({ ...first, signature: patternKey(reordered) }, reordered), false);
  assert.equal(patternsMatch(null, first), false);
  assert.equal(describePattern(first), '+3, ×2');
  assert.equal(describePattern(extractPattern([8, 4, 10, 5, 11], 2)), '÷2, +6');
});

test('visible values resolve ambiguous individual transitions and reject ambiguous or trivial cycles', async () => {
  const { extractPattern } = await engine;
  assert.deepEqual(extractPattern([3, 6, 10, 20, 24], 2).operations,
    [{ kind: 'multiply', value: 2 }, { kind: 'add', value: 4 }], '3 to 6 alone could also be +3; 10 to 20 resolves the rule');
  for (const terms of [[2, 4, 2, 4, 2], [1, 3, 5, 7, 9], [0, 0, 0, 0, 0], [2, 5, 10, 13, 27]]) {
    assert.throws(() => extractPattern(terms, 2), TypeError);
  }
  assert.throws(() => extractPattern([2, 5, 10], 2), TypeError);
  assert.throws(() => extractPattern([2, 5, 10, 13, 26], 1), TypeError);
  assert.throws(() => extractPattern([2, 5, 10, 13, Infinity], 2), TypeError);
});

test('legacy v2 six levels generate bounded, uniquely inferable rules and different-value targets', { timeout: 15000 }, async () => {
  const { createPatternSeries, extractPattern, patternsMatch } = await engine;
  const kinds = new Set();
  const uniquePatterns = new Set();
  for (let level = 1; level <= 6; level += 1) for (let sample = 0; sample < 24; sample += 1) {
    const source = createPatternSeries({ level, seed: `number-source:${level}:${sample}`, generatorVersion: 2 });
    const before = JSON.stringify(source);
    const target = createPatternSeries({ level, seed: `number-target:${level}:${sample}`, matchPattern: source.pattern, sourceSeries: source, generatorVersion: 2 });
    assertLegacySeries(source, level, extractPattern, patternsMatch);
    assertLegacySeries(target, level, extractPattern, patternsMatch);
    assert.equal(patternsMatch(source.pattern, target.pattern), true);
    assert.notEqual(source.terms[0], target.terms[0]);
    assert.notDeepEqual(source.terms, target.terms);
    assert.equal(JSON.stringify(source), before, 'Generating targets must not change earlier trials');
    source.pattern.operations.forEach(operation => kinds.add(operation.kind));
    uniquePatterns.add(JSON.stringify(source.pattern));
  }
  assert.deepEqual([...kinds].sort(), ['add', 'divide', 'multiply']);
  assert.ok(uniquePatterns.size >= 120, 'The generator must offer broad rule variety');
});

test('v3 twelve relational levels generate bounded, uniquely inferable rules and varied targets', { timeout: 25000 }, async () => {
  const { createPatternSeries, extractRelationalPattern, patternsMatch, patternKey, getLevelRule } = await engine;
  const uniqueKeys = new Set();
  for (let level = 1; level <= 12; level += 1) {
    const rule = getLevelRule(level);
    for (let sample = 0; sample < 16; sample += 1) {
      const source = createPatternSeries({ level, seed: `v3-source:${level}:${sample}` });
      const before = JSON.stringify(source);
      const target = createPatternSeries({ level, seed: `v3-target:${level}:${sample}`, matchPattern: source.pattern, sourceSeries: source });
      assert.equal(source.terms.length, rule.termCount);
      assert.equal(target.terms.length, rule.termCount);
      assert.deepEqual(extractRelationalPattern(source.terms, level), source.pattern);
      assert.deepEqual(extractRelationalPattern(target.terms, level), target.pattern);
      assert.equal(patternsMatch(source.pattern, target.pattern), true);
      assert.notEqual(source.terms[0], target.terms[0]);
      assert.notDeepEqual(source.terms, target.terms);
      assert.equal(JSON.stringify(source), before);
      uniqueKeys.add(patternKey(source.pattern));
    }
  }
  assert.ok(uniqueKeys.size >= 160, 'The 12-level generator must offer wide relational variety');
});

test('near misses never accidentally match the avoided pattern across all twelve levels', { timeout: 20000 }, async () => {
  const { createPatternSeries, extractRelationalPattern, patternsMatch } = await engine;
  let targetedCount = 0;
  for (let level = 1; level <= 12; level += 1) for (let sample = 0; sample < 10; sample += 1) {
    const source = createPatternSeries({ level, seed: `v3-near-source:${level}:${sample}` });
    const near = createPatternSeries({ level, seed: `v3-near:${level}:${sample}`, avoidPattern: source.pattern, sourceSeries: source, nearMiss: true, lureSlot: sample });
    const other = createPatternSeries({ level, seed: `v3-other:${level}:${sample}`, avoidPattern: source.pattern });
    for (const candidate of [near, other]) {
      assert.deepEqual(extractRelationalPattern(candidate.terms, level), candidate.pattern);
      assert.equal(patternsMatch(candidate.pattern, source.pattern), false);
    }
    if (near.generation.method !== 'new-series') targetedCount += 1;
  }
  assert.ok(targetedCount >= 110, 'Targeted lures must fire reliably across all 12 levels');
});

test('seeded trials replay and malformed constraints cannot silently mislabel a target', async () => {
  const { createPatternSeries } = await engine;
  for (let level = 1; level <= 12; level += 1) {
    const settings = { level, seed: `number-replay:${level}` };
    const source = createPatternSeries(settings);
    assert.deepEqual(createPatternSeries(settings), source);
    const targetSettings = { level, seed: `number-replay-target:${level}`, sourceSeries: source, matchPattern: source.pattern };
    assert.deepEqual(createPatternSeries(targetSettings), createPatternSeries(JSON.parse(JSON.stringify(targetSettings))));
  }
  for (const level of [0, 13, 1.5, NaN]) assert.throws(() => createPatternSeries({ level }), RangeError);
  assert.throws(() => createPatternSeries({ level: 7, generatorVersion: 2 }), RangeError);
  assert.throws(() => createPatternSeries({ matchPattern: { period: 2, operations: [] } }), TypeError);
  const source = createPatternSeries({ level: 3, seed: 'invalid-source-check' });
  assert.throws(() => createPatternSeries({ level: 3, matchPattern: source.pattern, sourceSeries: { ...source, terms: [1, 2, 3, 4, 5] } }), TypeError);
  assert.throws(() => createPatternSeries({ level: 3, matchPattern: source.pattern, avoidPattern: source.pattern }), TypeError);
});
