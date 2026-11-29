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

function agrees(clause, mask) {
  const literal = (i, negate) => Boolean(mask & (1 << i)) !== negate;
  const a = literal(clause.aIdx, clause.aNeg), b = literal(clause.bIdx, clause.bNeg);
  if (clause.opId === 'eq') return a === b;
  if (clause.opId === 'neq') return a !== b;
  if (clause.opId === 'imp') return !a || b;
  if (clause.opId === 'nand') return !(a && b);
  assert.equal(clause.opId, 'or');
  return a || b;
}

function wingCalls(c, records, mask) {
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
      const essential = new Set();
      for (let mask = 0; mask < 64; mask++) {
        if ((mask & kept) !== kept) continue;
        const failed = chart.checks.flatMap((clause, i) => agrees(clause, mask) ? [] : [i]);
        if (failed.length !== 1) continue;
        const answer = wingCalls(c, chart.records, mask);
        if (answer && answer !== correct) essential.add(failed[0]);
      }
      assert.equal(essential.size, chart.checks.length, id + ' a clue depends only on a tie');
    }
  }
});
