const test = require('node:test');
const assert = require('node:assert/strict');

const examplesPromise = import('../cognivision/examples.mjs');
const relationalPromise = import('../cognivision/relational.mjs');

test('createWorkedExamples generates 36 zero-trust verified area-free comparisons across all 12 levels', async () => {
  const { createWorkedExamples, exampleMazeSvg } = await examplesPromise;
  const { extractPattern, patternsMatch } = await relationalPromise;

  const all = createWorkedExamples();
  assert.equal(all.length, 36, '3 comparisons x 12 levels = 36 worked examples');

  for (let level = 1; level <= 12; level += 1) {
    const group = all.filter(ex => ex.level === level);
    assert.equal(group.length, 3, `Level ${level} must have 3 worked comparisons`);
    assert.deepEqual(group.map(g => g.kind), ['match', 'near', 'different']);

    for (const ex of group) {
      const ePat = extractPattern(ex.earlier);
      const cPat = extractPattern(ex.current);
      assert.equal(patternsMatch(ePat, cPat), ex.kind === 'match', `Zero-trust check failed for ${ex.id}`);
      assert.equal(ex.earlier.regions.length, 0);
      assert.equal(ex.current.regions.length, 0);

      const text = `${ex.title} ${ex.verdict} ${ex.explanation} ${ex.parts.map(p => `${p.label} ${p.earlier} ${p.current}`).join(' ')}`;
      assert.equal(/\bIQ\b/i.test(text), false, `Example ${ex.id} must never mention IQ`);

      const svg = exampleMazeSvg(ex.current, ex.id);
      assert.ok(svg.startsWith('<svg') && svg.endsWith('</svg>'));
      assert.equal(svg.includes('maze-region-outline'), false, 'SVGs must not contain artificial dashed area boxes');
    }
  }

  assert.throws(() => createWorkedExamples({ level: 0 }), RangeError);
  assert.throws(() => createWorkedExamples({ level: 13 }), RangeError);
});
