'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const load = name => import('../trauma-medicine/' + name + '.js');

// These examples have independently calculated outcomes taken from the question text.
test('Clinical scoring examples distinguish the primary operation in each of the eight families', async () => {
  const { CLINICAL_CASES } = await load('clinical-evidence');
  const examples = [
    [1, [6, 9, 7], 1],                         // The bleed forecast misses by one, the dilution forecast by two.
    [18, [104, 64, 76], 1], [18, [72, 64, 76], 0], // Display 84→80 while raw pulse rises 64→76.
    [26, [78, 50, 4], 7],                        // Pressure difference 28, flow 4.
    [35, [16, 6, 5], 50],                        // Relative to continued bleeding, 10 mL/min saved for 5 min.
    [44, [4, 4, 5], -10], [44, [8, 4, 5], -5],  // Other crew's choice changes our available route.
    [56, [87, 93, 94], 1/6], [56, [90, 93, 96], 1], [56, [96, 93, 94], 0],
    [66, [3, 4, 10], 10], [66, [2, 5, 10], 0], // Ten extra days fall short of twelve; equality meets the second patient’s minimum.
    [80, [18, 8, 5], 90], [80, [24, 11, 3], 164], // Peak can precede transfusion or occur at repair.
  ];
  for (const [id, findings, expected] of examples) {
    assert.equal(Number(CLINICAL_CASES.get(id).score(...findings)), expected, 'type ' + id);
  }
});

test('a larger total bleed and final deficit can both point to the wrong peak shortfall', async () => {
  const { clinicalForm } = await load('clinical-forms');
  const c = clinicalForm(80);
  // Both repairs occur at minute 11, with a single 100 mL transfusion.
  // The first patient loses 264 mL in total versus 198, yet the second reaches
  // a greater shortfall before the later transfusion. Moving that transfusion
  // earlier reverses the call while preserving both totals and final deficits.
  const fastBleed = c.score(24, 11, 3);
  const lateBlood = c.score(18, 11, 10);
  const earlyBlood = c.score(18, 11, 3);
  assert.deepEqual([fastBleed, lateBlood, earlyBlood], [164, 180, 98]);
});

function consistent(check, mask) {
  if (check.opId === 'observation') return Boolean(mask & (1 << check.aIdx)) === check.matchesPrinted;
  if (check.cIdx !== undefined) {
    const swapped = [check.aIdx, check.bIdx, check.cIdx].filter(index => !(mask & (1 << index))).length;
    if (check.opId === 'odd') return swapped === 1 || swapped === 3;
    if (check.opId === 'even') return swapped === 0 || swapped === 2;
    if (check.opId === 'mostCorrect') return swapped <= 1;
    if (check.opId === 'mostSwapped') return swapped >= 2;
    throw new Error('Unknown three-chart check: ' + check.opId);
  }
  const literal = (field, negated) => Boolean(mask & (1 << field)) !== negated;
  const a = literal(check.aIdx, check.aNeg);
  const b = literal(check.bIdx, check.bNeg);
  switch (check.opId) {
    case 'eq': return a === b;
    case 'neq': return a !== b;
    case 'imp': return !a || b;
    case 'or': return a || b;
    case 'nand': return !(a && b);
    default: throw new Error('Unknown chart check: ' + check.opId);
  }
}

function reconstruct(trial, clinicalCase, mask, bayOrder) {
  const charts = new Map();
  for (const record of trial.records) {
    const field = clinicalCase.fields.indexOf(record.label);
    assert.notEqual(field, -1, 'unknown finding label: ' + record.label);
    const evidence = mask & (1 << record.index) ? record.shown : record.alternate;
    for (const { id, value } of evidence) {
      if (!charts.has(id)) charts.set(id, { id, wing: record.site, values: [] });
      charts.get(id).values[field] = value;
    }
  }
  const rows = [...charts.values()];
  if (clinicalCase.valid && rows.some(r => !clinicalCase.valid(...r.values))) return null;
  for (const row of rows) {
    assert.ok(row.values.length === 3 && Object.keys(row.values).length === 3, 'incomplete chart');
    row.score = Number(clinicalCase.score(...row.values));
    assert.ok(Number.isFinite(row.score), 'nonfinite chart score');
  }
  rows.sort((a, b) => b.score - a.score || bayOrder.get(a.id) - bayOrder.get(b.id));
  const winners = trial.tierRank < 3 ? [rows[0]]
    : [...new Set(rows.map(row => row.wing))].map(wing => rows.find(row => row.wing === wing));
  return { rows, winners, key: winners.map(row => row.id).sort().join('/') };
}

test('Every clinical type at every ward tier has the displayed answer and every disputed check affects it', async () => {
  const { clinicalForms } = await load('clinical-forms');
  const { synthesizeTrial } = await load('case-decks');
  const { DIFFICULTY_TIERS } = await load('case-families');
  const { REASONING_TYPE_LIST } = await load('reasoning-types');
  const { PATIENTS } = await load('roster');
  const bayOrder = new Map(PATIENTS.map((p, i) => [p.id, i]));
  for (const type of REASONING_TYPE_LIST) {
    for (const c of clinicalForms(type.number)) {
      for (const tier of DIFFICULTY_TIERS) {
        const description = '#' + type.number + '/' + c.formIndex + ' ' + tier.id;
        const trial = synthesizeTrial({ pinnedReasoningType: type.id, tierId: tier.id, formIndex: c.formIndex, seed: 4081 + 113 * type.number + tier.rank });
        assert.equal(trial.order, c.question, description);
        const confirmed = trial.records.reduce((mask, r) => r.disputed ? mask : mask | (1 << r.index), 0);
        const expected = [...trial.targets].sort().join('/');
        const solutions = [];
        const indispensable = new Set();
        for (let mask = 0; mask < (1 << trial.records.length); mask++) {
          if ((mask & confirmed) !== confirmed) continue;
          const failed = trial.crossChecks.flatMap((check, i) => consistent(check, mask) ? [] : [i]);
          if (failed.length > 1) continue;
          const chart = reconstruct(trial, c, mask, bayOrder);
          if (failed.length === 0) {
            assert.ok(chart, description + ' has impossible confirmed readings');
            solutions.push(mask);
            assert.equal(chart.key, expected, description + ' incorrect patient selection');
            for (const winner of chart.winners) {
              const peers = chart.rows.filter(row => row.id !== winner.id && (trial.tierRank < 3 || row.wing === winner.wing));
              assert.ok(peers.every(row => row.score < winner.score), description + ' tied clinical answer');
              assert.ok(trial.shortlist.includes(winner.id), description + ' missing shortlist winner');
            }
          } else if (chart && chart.key !== expected) {
            indispensable.add(failed[0]);
          }
        }
        assert.deepEqual(solutions, [trial.trueWorldMask], description + ' check truth');
        assert.equal(indispensable.size, trial.crossChecks.length, description + ' redundant check');
      }
    }
  }
});

// Enumerate substitutions independently of the production panel selector. A different
// patient must become the unique winner when only the omitted finding can vary.
function possibleWinners(c, entries, hidden) {
  const intervals = entries.map(({ values }) => {
    const scores = [];
    for (const candidate of c.values[hidden]) {
      const completion = values.map((v, i) => i === hidden ? candidate : v);
      if (!c.valid || c.valid(...completion)) scores.push(Number(c.score(...completion)));
    }
    return [Math.min(...scores), Math.max(...scores)];
  });
  return intervals.filter(([, highest], i) =>
    intervals.every(([lowest], j) => i === j || highest > lowest)).length;
}

function possibleOrders(labels, edges, order = []) {
  if (order.length === labels.length) return edges.every(([a, b]) => order.indexOf(a) < order.indexOf(b));
  return labels.some(label => !order.includes(label) && possibleOrders(labels, edges, [...order, label]));
}

test('N-back answers follow all three findings; signed exclusions and each link of a conflicting handoff can independently be checked', async () => {
  const { clinicalForms } = await load('clinical-forms');
  const { NBACK_ENGINES, NBACK_CLASH_CAPABLE_IDS } = await load('nback-cases');
  const { REASONING_TYPE_LIST } = await load('reasoning-types');
  const { createRng } = await load('case-layout');
  const names = ['Gideon', 'Nadia', 'Caleb'];
  const formats = new Set();
  for (const type of REASONING_TYPE_LIST) {
    for (const c of clinicalForms(type.number)) {
      const settings = NBACK_CLASH_CAPABLE_IDS.includes(type.id) ? ['plain', 'consistent', 'conflict'] : ['plain'];
      for (const format of settings) {
        for (let patient = 0; patient < 3; patient++) {
          const round = NBACK_ENGINES[type.id]({ rng: createRng(4093 + type.number * 41 + patient),
            names, formIndex: c.formIndex, winIdx: patient, allowClash: format === 'conflict', useHandoff: format === 'consistent' });
          const description = '#' + type.number + '/' + c.formIndex + ' ' + format;
          assert.equal(round.directive, c.question, description);
          const scores = round.entries.map(entry => Number(c.score(...entry.values)));
          const winners = round.entries.filter((entry, i) => scores[i] === Math.max(...scores));
          assert.equal(winners.length, 1, description + ' unique bedside answer');
          const call = winners[0].label;
          assert.equal(call, names[patient], description + ' patient identity');
          for (let field = 0; field < 3; field++) {
            assert.ok(possibleWinners(c, round.entries, field) >= 2, description + ': optional ' + c.fields[field]);
          }
          let conflict = false;
          if (round.handoff) {
            formats.add('sequence');
            const edges = round.entries.map(entry => entry.report.split(' before ').map(label => label === 'Call' ? call : label));
            const labels = [...new Set(edges.flat())];
            conflict = !possibleOrders(labels, edges);
            if (conflict) {
              for (let i = 0; i < edges.length; i++) {
                assert.ok(possibleOrders(labels, edges.filter((_, j) => j !== i)), description + ' redundant report');
              }
            }
          } else if (round.excludedPatient) {
            formats.add('signed');
            conflict = round.excludedPatient === call;
          } else {
            formats.add('plain');
            assert.equal(format, 'plain', description + ' missing handoff');
          }
          assert.equal(conflict, format === 'conflict', description);
          assert.equal(round.verdict, conflict ? 'clash' : names.indexOf(call), description + ' verdict');
        }
      }
    }
  }
  assert.deepEqual([...formats].sort(), ['plain', 'sequence', 'signed']);
});

test('Eight resumed twenty-case shifts visit all 160 forms in each mode and restart the memory window', async () => {
  const { readCaseCycle, readCaseForms, rememberCase } = await load('case-cycle');
  const { ClinicalDeckScheduler } = await load('case-decks');
  const { ClinicalNBackStream } = await load('nback-cases');
  const previous = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const storage = new Map();
  Object.defineProperty(globalThis, 'localStorage', { configurable: true,
    value: { getItem: key => storage.get(key) ?? null, setItem: (key, value) => storage.set(key, value) } });
  try {
    for (const mode of ['ward', 'ladder']) {
      const seen = new Set();
      let rotation = [];
      for (let shift = 0; shift < 8; shift++) {
        const history = readCaseCycle(mode);
        const previousForms = readCaseForms(mode);
        assert.deepEqual(history, rotation, mode + ' resumes its rotation');
        const deck = mode === 'ward'
          ? new ClinicalDeckScheduler(197 + shift, { previousTypes: history, previousForms })
          : new ClinicalNBackStream(2, 271 + shift, history, previousForms);
        for (let i = 0; i < 20; i++) {
          const trial = mode === 'ward' ? deck.nextTrial('super-super-easy') : deck.nextTrial();
          if (rotation.length === 80) {
            assert.notEqual(trial.reasoningType, rotation.at(-1), mode + ' repeated a cycle boundary');
            rotation = [];
          }
          assert.ok(!rotation.includes(trial.reasoningType), mode + ' repeated within a cycle');
          const form = trial.reasoningType + '/' + trial.formIndex;
          assert.ok(!seen.has(form), mode + ' repeated an already played clinical form ' + form);
          if (mode === 'ladder' && i === 0) assert.ok(trial.truth.isEncoding, 'memory starts fresh each shift');
          rememberCase(mode, trial.reasoningType, trial.formIndex);
          rotation.push(trial.reasoningType);
          seen.add(form);
        }
      }
      assert.equal(seen.size, 160);
      assert.equal(Object.keys(readCaseForms(mode)).length, 80);
    }
  } finally {
    if (previous) Object.defineProperty(globalThis, 'localStorage', previous);
    else delete globalThis.localStorage;
  }
});
