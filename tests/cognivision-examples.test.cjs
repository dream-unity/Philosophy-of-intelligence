const test = require('node:test');
const assert = require('node:assert/strict');

const examples = import('../cognivision/examples.mjs');
const relational = import('../cognivision/relational.mjs');

test('all 36 worked examples across 12 levels are zero-trust verified, area-free, and IQ-free', async () => {
  const { createWorkedExamples } = await examples;
  const { extractPattern, patternsMatch } = await relational;

  const all = createWorkedExamples();
  assert.equal(all.length, 36, '3 comparisons (match, near, different) x 12 levels = 36');

  const iqPattern = /\bIQ\b/i;
  const areaPattern = /outlined\s+areas?|different\s+areas?|dashed\s+area/i;

  for (let lv = 1; lv <= 12; lv += 1) {
    const group = all.filter(item => item.level === lv);
    assert.equal(group.length, 3, `Level ${lv} has 3 worked comparisons`);
    assert.deepEqual(group.map(item => item.kind), ['match', 'near', 'different']);

    for (const ex of group) {
      const earlierPattern = extractPattern(ex.earlier);
      const currentPattern = extractPattern(ex.current);
      assert.equal(
        patternsMatch(earlierPattern, currentPattern),
        ex.isMatch,
        `Level ${lv} (${ex.kind}) example matches live engine truth`,
      );
      assert.equal(ex.earlier.regions.length, 0);
      assert.equal(ex.current.regions.length, 0);

      const partsText = (ex.parts || []).map(p => `${p.label} ${p.earlier} ${p.current}`).join(' ');
      const copy = `${ex.title} ${ex.verdict} ${ex.explanation} ${partsText}`;
      assert.equal(iqPattern.test(copy), false, `Level ${lv} (${ex.kind}) never mentions IQ`);
      assert.equal(areaPattern.test(copy), false, `Level ${lv} (${ex.kind}) never mentions outlined areas`);
    }
  }
});

test('example gallery rejects out-of-range levels cleanly', async () => {
  const { createWorkedExamples } = await examples;
  assert.throws(() => createWorkedExamples({ level: 0 }), RangeError);
  assert.throws(() => createWorkedExamples({ level: 13 }), RangeError);
});
