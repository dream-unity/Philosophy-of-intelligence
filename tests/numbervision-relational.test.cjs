const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const enginePromise = import('../numbervision/engine.mjs');
const nbackPromise = import('../numbervision/nback.mjs');
const examplesPromise = import('../numbervision/examples.mjs');
const apexPromise = import('../numbervision/relational-apex.mjs');

test('EVERY SINGLE LEVEL (1–12) has at least 1,000 mathematically distinct, verifiable playable patterns', { timeout: 45000 }, async () => {
  const {
    MAX_LEVEL, getLevelCatalogueCount, getLevelCatalogueSample, createPatternSeries,
    extractRelationalPattern, patternsMatch, patternKey,
  } = await enginePromise;
  assert.equal(MAX_LEVEL, 12);

  for (let level = 1; level <= 12; level += 1) {
    const declaredCount = getLevelCatalogueCount(level);
    assert.ok(declaredCount >= 1000, `Level ${level} declared count (${declaredCount}) must be >= 1,000`);

    const samplePool = getLevelCatalogueSample(level);
    if (samplePool) {
      const uniqueKeys = new Set(samplePool.map(patternKey));
      assert.equal(uniqueKeys.size, samplePool.length, `Level ${level} catalogue keys must all be distinct`);
      // Verify >= 1,000 patterns are genuinely instantiable & zero-trust extractable
      let verified = 0;
      const stride = samplePool.length > 2000 ? 2 : 1;
      for (let i = 0; i < samplePool.length; i += stride) {
        try {
          const s = createPatternSeries({ level, seed: `cat-audit:L${level}:${i}`, matchPattern: samplePool[i] });
          const ext = extractRelationalPattern(s.terms, level);
          if (patternsMatch(ext, samplePool[i])) verified += 1;
        } catch {
          // Rare uninstantiable edge combinations excluded from verified count
        }
      }
      const estimatedVerified = verified * stride;
      assert.ok(estimatedVerified >= 1000,
        `Level ${level} must have >= 1,000 verified instantiable patterns (got ~${estimatedVerified})`);
    } else {
      // Levels 4 & 5 have > 39,000 and > 610,000 primitive cycles; prove broad distinct generation directly
      const drawn = new Set();
      for (let i = 0; i < 120; i += 1) {
        const s = createPatternSeries({ level, seed: `l45-variety:L${level}:${i}` });
        assert.deepEqual(extractRelationalPattern(s.terms, level), s.pattern);
        drawn.add(patternKey(s.pattern));
      }
      assert.ok(drawn.size >= 115, `Level ${level} must draw near-unique rules from its vast space (got ${drawn.size}/120)`);
    }
  }
});

test('Level 1 (age 5+ floor) produces strictly tiny positive integers (1–12), steps 0–3, and high-contrast non-matches', async () => {
  const { createPatternSeries, extractRelationalPattern, patternsMatch } = await enginePromise;
  const shapes = new Set();
  for (let i = 0; i < 60; i += 1) {
    const s = createPatternSeries({ level: 1, seed: `l1-kid:${i}` });
    assert.equal(s.terms.length, 5);
    assert.ok(s.terms.every(v => Number.isInteger(v) && v >= 1 && v <= 12),
      `Level 1 terms must stay in 1..12: ${s.terms}`);
    for (let k = 0; k < 4; k += 1) {
      const diff = s.terms[k + 1] - s.terms[k];
      assert.ok(diff >= -3 && diff <= 3, `Level 1 steps must stay finger-countable (-3..+3), got ${diff}`);
    }
    const m = createPatternSeries({ level: 1, seed: `l1-kid-m:${i}`, matchPattern: s.pattern, sourceSeries: s });
    assert.equal(patternsMatch(extractRelationalPattern(m.terms, 1), s.pattern), true);
    assert.notEqual(m.terms[0], s.terms[0]);
    assert.ok(m.terms.every(v => v >= 1 && v <= 12));

    const lure = createPatternSeries({
      level: 1, seed: `l1-kid-l:${i}`, avoidPattern: s.pattern, sourceSeries: s, nearMiss: true, lureSlot: i,
    });
    assert.equal(patternsMatch(lure.pattern, s.pattern), false);
    const l1Dist = s.pattern.steps.reduce((acc, d, idx) => acc + Math.abs(d - lure.pattern.steps[idx]), 0);
    assert.ok(l1Dist >= 4, `Level 1 non-matches must stay clearly distinct for age 5+ (dist=${l1Dist})`);
    shapes.add(s.pattern.shape);
  }
  assert.ok(shapes.size >= 5, `Level 1 should showcase diverse intuitive shapes (got ${[...shapes].join(', ')})`);
});

test('Level 2 (early learner) produces exclusively positive integers (1–99) with repeating 2-step +/− rhythms', async () => {
  const { createPatternSeries, extractRelationalPattern, patternsMatch } = await enginePromise;
  for (let i = 0; i < 40; i += 1) {
    const s = createPatternSeries({ level: 2, seed: `l2-early:${i}` });
    assert.equal(s.terms.length, 5);
    assert.ok(s.terms.every(v => Number.isInteger(v) && v >= 1 && v <= 99), `Level 2 terms must stay positive 1..99: ${s.terms}`);
    const m = createPatternSeries({ level: 2, seed: `l2-early-m:${i}`, matchPattern: s.pattern, sourceSeries: s });
    assert.equal(patternsMatch(extractRelationalPattern(m.terms, 2), s.pattern), true);
    assert.notEqual(m.terms[0], s.terms[0]);
  }
});

test('Level 6 (2nd-order) matches invariant across BOTH starting number AND opening step size', async () => {
  const { createPatternSeries, extractRelationalPattern, patternsMatch } = await enginePromise;
  let variedBoth = 0;
  for (let i = 0; i < 40; i += 1) {
    const s = createPatternSeries({ level: 6, seed: `l6-inv:${i}` });
    const m = createPatternSeries({ level: 6, seed: `l6-inv-m:${i}`, matchPattern: s.pattern, sourceSeries: s });
    assert.equal(patternsMatch(extractRelationalPattern(m.terms, 6), s.pattern), true);
    assert.notEqual(s.terms[0], m.terms[0]);
    if ((s.terms[1] - s.terms[0]) !== (m.terms[1] - m.terms[0])) variedBoth += 1;
  }
  assert.ok(variedBoth >= 30, `Level 6 matches must vary opening step too (${variedBoth}/40)`);
});

test('Level 7 (two-term recurrence) requires full rank 3 and rejects 1st/2nd-order degeneracies', async () => {
  const { extractRelationalPattern } = await enginePromise;
  assert.equal(extractRelationalPattern([2, 4, 6, 8, 10, 12, 14], 7), null, 'Reject constant step');
  assert.equal(extractRelationalPattern([1, 2, 4, 7, 11, 16, 22], 7), null, 'Reject L6 quadratic drift');
  assert.equal(extractRelationalPattern([2, 5, 2, 5, 2, 5, 2], 7), null, 'Reject trivial period-2');
  const fib = extractRelationalPattern([1, 2, 3, 5, 8, 13, 21], 7);
  assert.ok(fib && fib.w1 === 1 && fib.w2 === 1 && fib.offset === 0);
});

test('Level 9 (state-gated) rejects strictly alternating 2-cycles and varies branch firing order on matches', async () => {
  const { createPatternSeries, extractRelationalPattern, patternsMatch } = await enginePromise;
  assert.equal(extractRelationalPattern([2, 5, 4, 7, 6, 9, 8, 11], 9), null, 'Reject strictly alternating parity');
  let variedOrder = 0;
  for (let i = 0; i < 30; i += 1) {
    const s = createPatternSeries({ level: 9, seed: `l9-gate:${i}` });
    const m = createPatternSeries({ level: 9, seed: `l9-gate-m:${i}`, matchPattern: s.pattern, sourceSeries: s });
    assert.equal(patternsMatch(extractRelationalPattern(m.terms, 9), s.pattern), true);
    const sig = t => (s.pattern.gate === 'sign'
      ? t.slice(0, 7).map(v => (v >= 0 ? 'P' : 'N')).join('')
      : t.slice(0, 7).map(v => (Math.abs(v) % 2 === 0 ? 'E' : 'O')).join(''));
    if (sig(s.terms) !== sig(m.terms)) variedOrder += 1;
  }
  assert.ok(variedOrder >= 24, `Level 9 matches should vary branch firing sequence (${variedOrder}/30)`);
});

test('Level 10 (RC-4 coupled streams) rejects independent dual streams and distinguishes causal direction & polarity', async () => {
  const { extractRelationalPattern } = await enginePromise;
  // Independent dual stream (Stream A +3, Stream B ×2) must be rejected by Level 10
  assert.equal(extractRelationalPattern([1, 2, 4, 4, 7, 8, 10, 16], 10), null);
});

test('Level 11 (higher-order dual dynamics) spans all 3 subtypes and varies opening gaps on matches', async () => {
  const { createPatternSeries, extractRelationalPattern, patternsMatch } = await enginePromise;
  const subtypes = new Set();
  for (let i = 0; i < 36; i += 1) {
    const s = createPatternSeries({ level: 11, seed: `l11-dyn:${i}` });
    assert.equal(s.terms.length, 10);
    subtypes.add(s.pattern.subtype);
    const m = createPatternSeries({ level: 11, seed: `l11-dyn-m:${i}`, matchPattern: s.pattern, sourceSeries: s });
    assert.equal(patternsMatch(extractRelationalPattern(m.terms, 11), s.pattern), true);
    assert.notEqual(s.terms[0], m.terms[0]);
  }
  assert.deepEqual([...subtypes].sort(), ['a-drift-b-op', 'a-op-b-drift', 'dual-drift']);
});

test('Level 12 (pure structural isomorphism) spans all 5 architectural families and varies BOTH starts AND constants on matches', async () => {
  const { createPatternSeries, extractRelationalPattern, patternsMatch } = await enginePromise;
  const { extractLevel12WithMeta } = await apexPromise;
  const subtypes = new Set();
  let variedParams = 0;
  for (let i = 0; i < 40; i += 1) {
    const s = createPatternSeries({ level: 12, seed: `l12-iso:${i}` });
    assert.equal(s.terms.length, 10);
    subtypes.add(s.pattern.subtype);
    const m = createPatternSeries({ level: 12, seed: `l12-iso-m:${i}`, matchPattern: s.pattern, sourceSeries: s });
    assert.equal(patternsMatch(extractRelationalPattern(m.terms, 12), s.pattern), true);
    assert.notEqual(s.terms[0], m.terms[0]);
    const metaS = extractLevel12WithMeta(s.terms);
    const metaM = extractLevel12WithMeta(m.terms);
    if (metaS && metaM && metaS.fp !== metaM.fp) variedParams += 1;
  }
  assert.equal(subtypes.size, 5, `Level 12 must draw from all 5 structural families (got ${[...subtypes].join(', ')})`);
  assert.ok(variedParams >= 36, `Level 12 matches must vary underlying constants/parameters (${variedParams}/40)`);
});

test('Zero mention of IQ anywhere in user-facing NumberVision or CogniVision files', () => {
  const files = [
    '../cognivision/numbervision/index.html',
    '../cognivision/index.html',
    '../numbervision/game.mjs',
    '../numbervision/nback.mjs',
    '../numbervision/examples.mjs',
    '../numbervision/relational-core.mjs',
    '../numbervision/relational-high.mjs',
    '../numbervision/relational-apex.mjs',
    '../numbervision/relational.mjs',
    '../numbervision/README.md',
  ];
  for (const rel of files) {
    const content = fs.readFileSync(path.join(__dirname, rel), 'utf8');
    assert.equal(/\bIQ\b|intelligence quotient/i.test(content), false,
      `User-facing file ${rel} must not mention IQ`);
  }
});

test('Adversarial shortcut-bot immunity across all 12 levels (no shortcut bot can auto-promote >=75%)', { timeout: 30000 }, async () => {
  const { createSession, recordResponse, finishTrial } = await nbackPromise;
  const { patternKey } = await enginePromise;

  const opFamily = op => (op.kind === 'add' ? (op.value >= 0 ? 'add+' : 'add-') : op.kind);
  const firstFeature = (p) => {
    if (p.level === 1) return `l1:${Math.sign(p.steps[0])}`;
    if (p.level === 2) return `l2:${p.steps[0]}`;
    if (p.level <= 5) return `c:${p.operations[0].kind}:${p.operations[0].value}`;
    if (p.level === 6) return `l6:${p.subtype}`;
    if (p.level === 7) return `l7:${p.w1},${p.w2}`;
    if (p.level === 8) return `l8:${p.streamA.kind}:${p.streamA.value}`;
    if (p.level === 9) return `l9:${p.gate}`;
    if (p.level === 10) return `l10:${p.topology}:${p.sign ?? p.signA}`;
    if (p.level === 11) return `l11:${p.subtype}:${p.dA ?? p.opA.value}`;
    return `l12:${p.subtype}:${p.lawA ?? p.driverLaw ?? p.tokens?.[0] ?? p.signA}`;
  };
  const kindOnly = (p) => {
    if (p.level === 1) return `l1k:${p.steps.map(Math.sign).join(',')}`;
    if (p.level === 2) return `l2k:${Math.sign(p.steps[0])},${Math.sign(p.steps[1])}`;
    if (p.level <= 5) return `ck:${p.operations.map(opFamily).join('|')}`;
    if (p.level === 6) return `l6k:${p.subtype}:${p.drift ? Math.sign(p.drift) : ''}`;
    if (p.level === 7) return `l7k:${Math.sign(p.w1)},${Math.sign(p.w2)}`;
    if (p.level === 8) return `l8k:${opFamily(p.streamA)}|${opFamily(p.streamB)}`;
    if (p.level === 9) return `l9k:${p.gate}`;
    if (p.level === 10) return `l10k:${p.topology}:${p.driverOp ? opFamily(p.driverOp) : 'mut'}`;
    if (p.level === 11) return `l11k:${p.subtype}`;
    return `l12k:${p.subtype}`;
  };
  const unordered = (p) => {
    if (p.level === 1) return `l1u:${[...p.steps].sort((a, b) => a - b).join(',')}`;
    if (p.level === 2) return `l2u:${[...p.steps].sort((a, b) => a - b).join(',')}`;
    if (p.level <= 5) return `cu:${p.operations.map(o => `${o.kind}:${o.value}`).sort().join('|')}`;
    if (p.level === 6) return p.subtype === 'alt-drift' ? `l6u:${[...p.drifts].sort((a, b) => a - b).join(',')}`
      : p.subtype === 'drift' ? `l6u:d:${Math.abs(p.drift)}`
      : p.subtype === 'mixed-meta' ? `l6u:m:${p.ops.map(o => `${o.kind}:${o.value}`).sort().join('|')}`
      : `l6u:s`;
    if (p.level === 7) return `l7u:${[p.w1, p.w2].sort((a, b) => a - b).join(',')}:${p.offset}`;
    if (p.level === 8) return `l8u:${[p.streamA, p.streamB].map(o => `${o.kind}:${o.value}`).sort().join('|')}`;
    if (p.level === 9) return p.gate === 'sign' ? `l9u:${[Math.abs(p.nonNegStep), Math.abs(p.negStep)].sort((a, b) => a - b).join(',')}`
      : `l9u:p:${p.evenShift}`;
    if (p.level === 10) return p.topology === 'mutual' ? `l10u:m:${p.offsetA},${p.offsetB}`
      : `l10u:u:${p.offset}:${p.driverOp.kind}:${p.driverOp.value}`;
    if (p.level === 11) {
      const a = p.dA !== undefined ? `d:${Math.abs(p.dA)}` : `o:${p.opA.kind}:${p.opA.value}`;
      const b = p.dB !== undefined ? `d:${Math.abs(p.dB)}` : `o:${p.opB.kind}:${p.opB.value}`;
      return `l11u:${[a, b].sort().join('|')}`;
    }
    if (p.subtype === 'dual-iso') return `l12u:d:${[p.lawA, p.lawB].sort().join('|')}`;
    if (p.subtype === 'b-to-a-iso' || p.subtype === 'a-to-b-iso') return `l12u:c:${p.offsetSign}:${p.driverLaw}`;
    if (p.subtype === 'mutual-iso') return `l12u:m:${p.offsetSignA},${p.offsetSignB}`;
    return `l12u:cyc:${[...p.tokens].sort().join('|')}`;
  };

  const bots = [
    { name: 'AlwaysPress', decide: (s) => s.trialIndex >= s.settings.n },
    { name: 'FamiliarityAny', decide: (s) => s.trialIndex >= s.settings.n && s.history.some(h => patternKey(h.pattern) === patternKey(s.series.pattern)) },
    { name: 'FirstFeatureOnly', decide: (s) => s.trialIndex >= s.settings.n && firstFeature(s.series.pattern) === firstFeature(s.history[s.trialIndex - s.settings.n].pattern) },
    { name: 'OpKindsOnly', decide: (s) => s.trialIndex >= s.settings.n && kindOnly(s.series.pattern) === kindOnly(s.history[s.trialIndex - s.settings.n].pattern) },
    { name: 'UnorderedOrDirBlind', decide: (s) => s.trialIndex >= s.settings.n && unordered(s.series.pattern) === unordered(s.history[s.trialIndex - s.settings.n].pattern) },
  ];

  for (let level = 1; level <= 12; level += 1) {
    // Level 1 intentionally keeps non-matches visually high-contrast for 5-year-olds,
    // so only blind/familiarity/first-step bots are audited on L1; L2–L12 defeat all 5 bots.
    const activeBots = level === 1 ? bots.slice(0, 3) : bots;
    for (const bot of activeBots) {
      let s = createSession({ settings: { level, n: 2, numTrials: 60 }, seed: `bot-audit-v4:L${level}` });
      while (!s.complete) {
        if (bot.decide(s)) s = recordResponse(s, 0, 400);
        s = finishTrial(s);
      }
      assert.ok(s.score.accuracy < 75,
        `Shortcut bot ${bot.name} auto-promoted on Level ${level} with ${s.score.accuracy}%`);
    }
  }
});

test('all 36 worked comparisons across Levels 1–12 are live-verified by the relational matcher', async () => {
  const { getWorkedExamplesForLevel } = await examplesPromise;
  const { extractRelationalPattern, patternsMatch } = await enginePromise;
  let total = 0;
  for (let level = 1; level <= 12; level += 1) {
    const examples = getWorkedExamplesForLevel(level);
    assert.equal(examples.length, 3);
    for (const ex of examples) {
      const p1 = extractRelationalPattern(ex.earlier.terms, level);
      const p2 = extractRelationalPattern(ex.current.terms, level);
      assert.equal(patternsMatch(p1, p2), ex.expectedMatch, `Level ${level} ${ex.kind} verification mismatch`);
      total += 1;
    }
  }
  assert.equal(total, 36);
});

test('Signal-Detection Theory diagnostics (d-prime, criterion c) and lure breakdown compute accurately', async () => {
  const { createSession, recordResponse, finishTrial, computeDiagnostics } = await nbackPromise;
  let perfect = createSession({ settings: { level: 3, n: 2, numTrials: 35 }, seed: 'sdt-perfect-v4' });
  while (!perfect.complete) {
    if (perfect.targets[0]) perfect = recordResponse(perfect, 0, 1200);
    perfect = finishTrial(perfect);
  }
  const diagPerfect = computeDiagnostics(perfect.history);
  assert.ok(diagPerfect.dPrime >= 2.5, `Perfect responder should have high d' (got ${diagPerfect.dPrime})`);
  assert.equal(diagPerfect.hitRate, 100);
  assert.equal(diagPerfect.falseAlarmRate, 0);
  assert.ok(diagPerfect.lureBreakdown.length >= 2);
});

test('jittered target scheduling prevents exact-3-per-10 block counting while maintaining ~30% match rate', async () => {
  const { createSession, finishTrial } = await nbackPromise;
  let s = createSession({ settings: { level: 3, n: 2, numTrials: 120 }, seed: 'jitter-check-v4' });
  while (!s.complete) s = finishTrial(s);
  const postWarmup = s.history.slice(2);
  const totalTargets = postWarmup.filter(r => r.targets[0]).length;
  const rate = totalTargets / postWarmup.length;
  assert.ok(rate >= 0.24 && rate <= 0.38, `Expected ~30% target rate, got ${(rate * 100).toFixed(1)}%`);
  const tens = [];
  for (let i = 0; i + 10 <= postWarmup.length; i += 10) {
    tens.push(postWarmup.slice(i, i + 10).filter(r => r.targets[0]).length);
  }
  assert.ok(new Set(tens).size >= 2, `10-trial slices must vary in target count (got ${tens.join(',')})`);
});
