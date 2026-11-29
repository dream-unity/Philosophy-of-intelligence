// Verify the snapshot without changing the historical checkout or writing fixtures.
// node tests/helpers/verify-trauma-text-baseline.mjs /path/to/checkout-at-6b98e9f
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import metrics from './trauma-item-metrics.cjs';

const { measure, wardLength, nbackLength, container, seedFor } = metrics;
if (!process.argv[2]) throw new Error('Pass the original 6b98e9f repository directory.');
const historical = pathToFileURL(resolve(process.argv[2], 'trauma-medicine') + '/');
const load = file => import(new URL(file + '.js', historical));
const fixture = JSON.parse(await readFile(new URL('../fixtures/trauma-item-text-6b98e9f.json', import.meta.url)));
const { synthesizeTrial } = await load('case-decks');
const { DIFFICULTY_TIERS } = await load('case-families');
const { REASONING_TYPE_LIST, getClinicalPhase } = await load('reasoning-types');
const { NBACK_DOMAIN_BY_ID } = await load('nback-domains');
const { PATIENTS } = await load('roster');
const { createRng } = await load('case-layout');
const { NBACK_CLASH_CAPABLE_IDS, NBACK_ENGINES, ClinicalNBackStream } = await load('nback-cases');
const { renderClinicalDossier, renderNBackView } = await load('case-view');

// Expose the exact old draw pools in memory. Relative imports resolve against
// their original location, including the original clinical scoring functions.
const source = await readFile(new URL('clinical-evidence.js', historical), 'utf8');
const instrumented = source.replace(/from '(\.\/[^']+)'/g, (_, path) => "from '" + new URL(path, historical).href + "'")
  + '\nexport { caseProfiles, eligibleTriads };';
const evidence = await import('data:text/javascript;base64,' + Buffer.from(instrumented).toString('base64'));
const total = (parts, metric) => parts.reduce((n, s) => n + measure([s])[metric] + Number(metric === 1), 0);
const rowCost = (row, metric) => total(row.values, metric);
const min = (rows, cost) => rows.reduce((best, row) => Math.min(best, cost(row)), Infinity);

function minimumWardData(groups, size, close, metric) {
  const cost = row => rowCost(row, metric);
  const cheapest = rows => rows.slice().sort((a,b) => cost(a) - cost(b));
  return min(groups, ({ winner, foils, weaker }) => {
    const selected = foils.map(eligible => {
      const nearest = Math.max(...eligible.map(p => p.score));
      return cheapest(close ? eligible.filter(p => p.score === nearest) : eligible)[0];
    });
    const remaining = cheapest(weaker.filter(p => !selected.includes(p)));
    const rows = [winner, ...selected, ...remaining.slice(0, size - 4)];
    // The original may reuse a weaker reading only when all have been drawn.
    while (rows.length < size) rows.push(cheapest(weaker)[0]);
    return rows.reduce((n, row) => n + cost(row), 0);
  });
}

const names = PATIENTS.map(p => p.name);
const originalClauses = ['✓ = A and B have matching label status.', '✓ ≠ Exactly one of A and B was swapped.',
  '✓ ⇒ If A is correct, then B is correct.', '✓ or A is correct or B is correct (possibly both).',
  '✓ not both Cannot both hold: A is correct, B is correct.'];

function oldFloor(c, mode, data, metric) {
  const cost = text => total([text], metric);
  const shortest = names.slice().sort((a,b) => cost(a) - cost(b));
  const parts = [c.title, c.question];
  if (mode.startsWith('nback')) {
    parts.push('Patient', ...c.fields, ...shortest.slice(0, 3));
    if (mode !== 'nback-plain') {
      const [a,b] = shortest;
      if ([8, 11, 14, 15, 17, 20].includes(c.number)) parts.push('Handoff excluded ' + a + '.');
      else parts.push('Handoffs (Call = selected patient)', 'Call before ' + a, a + ' before Review', 'Review before ' + b);
    }
    return total(parts, metric) + data.triad - Number(metric === 1);
  }
  const rank = Number(mode.split('-')[1]);
  const disputed = DIFFICULTY_TIERS[rank - 1].disputed;
  parts.push(rank < 3 ? 'One patient across both wings.' : rank === 3 ? 'One patient per wing.'
    : 'One per wing. Ties go to the lower bay number.');
  if (mode.endsWith('-shortlist')) {
    const count = rank < 3 ? 4 : 6;
    parts.push('Shortlist', ...shortest.slice(0, count), ...Array(count-1).fill('·'));
  }
  for (let i = 0; i < 6; i++) parts.push('ABCDEF'[i], i < 3 ? 'East' : 'West', c.fields[i%3]);
  parts.push(...names, ...names, ...names);
  if (disputed) {
    parts.push(...Array(disputed).fill('? Test Flip Labels disputed'), 'Cross-Checks', 'Flip disputed charts to check combinations');
    if (disputed === 1) parts.push('✓ = A and confirmed B have matching label status.');
    else {
      const distinct = disputed === 3 ? 2 : 3;
      const ordered = originalClauses.slice().sort((a,b) => cost(a) - cost(b));
      parts.push(...ordered.slice(0, distinct), ...Array(disputed-distinct).fill(ordered[0]));
    }
  }
  return total(parts, metric) + (rank === 1 ? data.intern : rank === 2 ? data.resident : 2 * data.wing) - Number(metric === 1);
}

for (const type of REASONING_TYPE_LIST) {
  const c = evidence.CLINICAL_CASES.get(type.number), old = fixture.items[type.number - 1];
  const phase = getClinicalPhase(type.phase);
  assert.deepEqual(old.memory, { phase: phase.label, shortPhase: phase.shortLabel, domain: NBACK_DOMAIN_BY_ID[c.domain].short });
  for (const key of ['number','title','question','fields','values']) assert.deepEqual(c[key], old[key]);
  const groups = evidence.caseProfiles(c).choices, triads = evidence.eligibleTriads(c);
  const data = [0,1].map(m => ({
    intern: minimumWardData(groups, 10, false, m), resident: minimumWardData(groups, 10, true, m),
    wing: minimumWardData(groups, 5, true, m), triad: min(triads, rows => rows.reduce((n,r) => n + rowCost(r,m), 0)),
  }));
  for (const [i, mode] of fixture.screenOrder.entries()) {
    const ward = mode.startsWith('ward');
    if (!ward && mode !== 'nback-plain' && !NBACK_CLASH_CAPABLE_IDS.includes(type.id)) {
      assert.equal(old.screens[i], null);
      assert.equal(old.floors[i], null);
      continue;
    }
    const expected = data.map((d,m) => oldFloor(c, mode, d, m));
    assert.deepEqual(old.floors[i], expected, '#' + type.number + ' ' + mode + ' floors');
    const samples = Array.from({ length: ward ? 3 : 6 }, (_, draw) => {
      const seed = seedFor(type.number, draw), out = container();
      if (ward) {
        const tier = DIFFICULTY_TIERS[Number(mode.split('-')[1]) - 1];
        const trial = synthesizeTrial({ seed, tierId:tier.id, pinnedReasoningType:type.id });
        renderClinicalDossier(out, { trial, selectedIds:[], useShortlist:mode.endsWith('-shortlist') });
        return wardLength(out.innerHTML);
      }
      const trial = new ClinicalNBackStream(1 + draw, seed).nextTrial({ forcedReasoningId:type.id });
      const round = NBACK_ENGINES[type.id]({ rng:createRng(seed), names:trial.names, winIdx:draw%3,
        useHandoff:mode !== 'nback-plain', allowClash:mode === 'nback-clash' });
      renderNBackView(out, { trial:{...trial, ...round}, answers:{verdict:null} });
      return nbackLength(out.innerHTML);
    });
    assert.deepEqual(old.screens[i], samples, '#' + type.number + ' ' + mode + ' samples');
    for (const sample of samples) assert.ok(sample.every((value, m) => value >= expected[m]));
  }
}
console.log('Verified ' + fixture.items.length + ' baseline items against ' + fixture.revision + '.');
