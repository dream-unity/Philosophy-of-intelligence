'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const load = name => import('../trauma-medicine/' + name + '.js');

function scoreWinner(c, findings) {
  const scores = findings.map(values => {
    assert.ok(!c.valid || c.valid(...values), 'clinically inconsistent chart');
    const score = Number(c.score(...values));
    assert.ok(Number.isFinite(score), 'invalid clinical score');
    return score;
  });
  const max = Math.max(...scores);
  return scores.indexOf(max) === scores.lastIndexOf(max) ? scores.indexOf(max) : -1;
}

function columnPattern(rows) {
  // An observer who throws away the meanings of the readings still knows
  // precisely which patients share each finding. Preserve that entire pattern.
  return [0, 1, 2].map(f => {
    const column = rows.map(row => row.values[f]);
    return column.map(value => column.indexOf(value));
  });
}

test('Identical ward repetition patterns and shortlists support different unique clinical answers in every form', async () => {
  const { drawWardPanel } = await load('clinical-evidence');
  const { clinicalForms } = await load('clinical-forms');
  const { REASONING_TYPE_LIST } = await load('reasoning-types');
  const { createRng } = await load('case-layout');

  for (const type of REASONING_TYPE_LIST) for (const c of clinicalForms(type.number)) {
    for (const [size, shortlistSize] of [[10, 4], [5, 3], [5, 5]]) {
      const id = c.title + ': ' + size + ' candidates, ' + shortlistSize + ' eligible';
      const panel = drawWardPanel(c, createRng(8827 + type.number), size, shortlistSize, true);
      const expected = columnPattern(panel.variants[0].rows);
      assert.equal(panel.shortlist.length, shortlistSize, id);
      const winners = new Set();
      for (const version of panel.variants) {
        const findings = version.rows.map(row => row.values);
        const winner = scoreWinner(c, findings);
        assert.equal(winner, version.winner, id + ' unique solution');
        assert.ok(panel.shortlist.includes(winner), id + ' eligible winner');
        winners.add(winner);
        assert.deepEqual(columnPattern(version.rows), expected, id + ' equality pattern');
        assert.equal(new Set(findings.map(values => JSON.stringify(values))).size, size, id + ' repeated whole patient');

        for (let field = 0; field < 3; field++) {
          const change = version.witnesses[field];
          assert.ok(panel.shortlist.includes(change.rival), id + ' essential finding ' + field);
          assert.deepEqual([...change.labels].sort((a,b) => a-b), findings.map((_, i) => i), id + ' conserved readings');
          const alternative = findings.map((values, i) => values.map((v, f) =>
            f === field ? findings[change.labels[i]][field] : v));
          const newWinner = scoreWinner(c, alternative);
          assert.equal(newWinner, change.rival, id + ' independently reconstructed alternative');
          assert.notEqual(newWinner, winner, id + ' clinical answer must change');
        }
      }
      assert.equal(winners.size, panel.variants.length, id + ' answers counterbalanced');
      assert.ok(winners.size >= 2, id);
    }
  }
});

// Decode the printed words rather than reuse the production predicate. This
// catches a swapped label, polarity error, or unusable corroborating reading.
function agrees(clause, mask, records) {
  const labels = 'ABCDEF';
  const held = letter => Boolean(mask & (1 << labels.indexOf(letter)));
  const pair = /^([A-F]),([A-F]) (match|differ)\.$/.exec(clause.text);
  if (pair) return (held(pair[1]) === held(pair[2])) === (pair[3] === 'match');
  const three = /^([A-F]),([A-F]),([A-F]): (odd swaps|even swaps|most swapped|most correct)\.$/.exec(clause.text);
  if (three) {
    const swapped = three.slice(1,4).filter(label => !held(label)).length;
    if (three[4] === 'odd swaps') return swapped === 1 || swapped === 3;
    if (three[4] === 'even swaps') return swapped === 0 || swapped === 2;
    return three[4] === 'most swapped' ? swapped >= 2 : swapped <= 1;
  }
  const chart = /^([A-F]): (.+)\.$/.exec(clause.text);
  assert.ok(chart, 'unrecognised bedside corroboration: ' + clause.text);
  const record = records.find(r => r.channelId === chart[1]);
  const entries = held(chart[1]) ? record.shown : record.alternate;
  const value = name => entries.find(p => p.id === name.toLowerCase()).value;
  const direct = /^(\w+) = (.+)$/.exec(chart[2]);
  if (direct) return String(value(direct[1])) === direct[2];
  const comparison = /^(\w+) > (\w+)$/.exec(chart[2]);
  if (comparison) return value(comparison[1]) > value(comparison[2]);
  const agreement = /^(\w+),(\w+) (match|differ)$/.exec(chart[2]);
  assert.ok(agreement, 'unrecognised comparison: ' + clause.text);
  return (value(agreement[1]) === value(agreement[2])) === (agreement[3] === 'match');
}

function wingCalls(c, records, mask, distinctPatients = true) {
  const wings = [new Map(), new Map()];
  for (const record of records) {
    const field = c.fields.indexOf(record.label);
    const readings = mask & (1 << record.index) ? record.shown : record.alternate;
    const wing = wings[record.siteIdx];
    for (const entry of readings) {
      if (!wing.has(entry.id)) wing.set(entry.id, []);
      wing.get(entry.id)[field] = entry.value;
    }
  }
  const calls = [];
  for (const wing of wings) {
    const ids = [...wing.keys()], rows = [...wing.values()];
    if (c.valid && rows.some(values => !c.valid(...values))) return null;
    if (distinctPatients && new Set(rows.map(values => JSON.stringify(values))).size !== rows.length) return null;
    const winner = scoreWinner(c, rows);
    if (winner < 0) return null;
    calls.push(ids[winner]);
  }
  return calls.join('/');
}

test('Every ward form has a usable reserve at every tier; each disputed clue can change an outright winner', async () => {
  const { reserveWardChart } = await load('clinical-board');
  const { clinicalForms } = await load('clinical-forms');
  const { DIFFICULTY_TIERS } = await load('case-families');
  const { REASONING_TYPE_LIST } = await load('reasoning-types');
  for (const type of REASONING_TYPE_LIST) for (const c of clinicalForms(type.number)) {
    for (const tier of DIFFICULTY_TIERS) {
      const chart = reserveWardChart(c, tier);
      const id = c.title + ', ' + tier.label;
      assert.equal(chart.records.filter(record => record.disputed).length, tier.disputed, id);
      if (!tier.disputed) continue;
      const kept = chart.records.reduce((mask, r) => r.disputed ? mask : mask | (1 << r.index), 0);
      const correct = wingCalls(c, chart.records, chart.truth);
      assert.ok(correct, id + ' must have unique wing calls');
      const essential = new Set(), signatures = new Set();
      if (tier.rank === 5) assert.equal(new Set(chart.records.filter(r => r.disputed).map(r => r.siteIdx)).size, 2);
      if (tier.rank >= 5) assert.ok(chart.checks.some(clue => clue.cIdx !== undefined), id + ' needs three-chart evidence');
      for (let mask = 0; mask < 64; mask++) {
        if ((mask & kept) !== kept) continue;
        const failed = chart.checks.flatMap((clause, i) => agrees(clause, mask, chart.records) ? [] : [i]);
        signatures.add(failed.join('/'));
        if (mask === chart.truth) assert.equal(failed.length, 0, id + ' printed clue contradicts its truth');
        if (failed.length !== 1) continue;
        // The single Attending chart keeps the original ten patients/readings.
        // Some fixed rosters only admit a distinct winner with two tied distractors.
        const answer = wingCalls(c, chart.records, mask, tier.rank >= 5);
        if (answer && answer !== correct) essential.add(failed[0]);
      }
      assert.equal(essential.size, chart.checks.length, id + ' a clue depends only on a tie');
      assert.equal(signatures.size, 2 ** tier.disputed,
        id + ' a clue polarity is recoverable just by assuming a unique solution');
    }
  }
});
