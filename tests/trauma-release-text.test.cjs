'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const frozen = require('./fixtures/trauma-item-text-9bd1236.json');
const { measure } = require('./helpers/trauma-item-metrics.cjs');

const tierForFrame = [1,1,2,2,3,3,4,4,5,5,5,5,6,6,6,6,6,6,6];

test('every form fits its own 9bd1236 directive, evidence and pre-answer display in the same gameplay state', async () => {
  const { captureRelease, revision, sampleLabels } = await import('./helpers/trauma-release-text.mjs');
  assert.equal(frozen.revision, revision);
  const now = await captureRelease(path.resolve(__dirname, '..'));
  assert.equal(now.forms.length, 160);
  const over = new Map();
  function compare(id, dimension, actual, limit) {
    if (actual <= limit) return;
    const key = id + ' ' + dimension;
    over.set(key, Math.max(actual - limit, over.get(key) || 0));
  }

  for (const [index, current] of now.forms.entries()) {
    const old = frozen.forms[index];
    assert.deepEqual([current.number,current.formIndex], [old.number,old.formIndex]);
    const tag = '#' + old.number + ' ' + (old.formIndex ? 'transfer' : 'primary');
    const words = ['words','characters'];
    const axes = ['brief words','brief characters','display words','display characters'];
    for (let m=0; m<2; m++) compare(tag + ' directive', words[m], measure([current.question])[m], measure([old.question])[m]);

    const labels = sampleLabels(current, now.wardDraws, now.nbackDraws);
    assert.equal(current.samples.length, old.samples.length);
    assert.equal(current.frames.length, old.frames.length);
    for (const [n, actual] of current.samples.entries()) {
      const previous = old.table[old.samples[n]];
      for (let m=0; m<4; m++) compare(tag + ' ' + labels[n].split(' draw-')[0], axes[m], actual[m], previous[m]);
    }

    for (const [i, actual] of current.marked.entries()) {
      const previous = old.table[old.marked[i]];
      for (let m=0; m<4; m++) compare(tag + ' ward-' + (i+1) + ' marked', axes[m], actual[m], previous[m]);
    }

    // Subtract the same layout with one-token placeholders for the readings
    // and clause text. The remaining parts include the actual title, directive,
    // repeated headings, flip/shortlist controls, memory labels and answer UI.
    // The old source bank is the predecessor for each unchanged model: the
    // ward selection gate covers every interval of its uniform winning-variant
    // draw and the N-back reweighting stays inside each original size class.
    const sameModel = current.model === old.model;
    for (const [n, shell] of current.frames.entries()) {
      const tier = tierForFrame[n];
      const indexGroup = !tier ? 3 : tier < 3 ? 0 : tier === 3 ? 1 : 2;
      const oldData = old.bounds[indexGroup], newData = current.bounds[indexGroup];
      const layers = tier && tier >= 3 ? 2 : 1;
      const oldShell = old.table[old.frames[n]];
      const state = tier ? 'ward-' + tier : 'N-back';
      for (let m=0; m<4; m++) {
        const dim = m % 2;
        // Coupled chart disputes can retry entire boards, changing which
        // panel is present on the same seed. In that case compare against the
        // shortest old evidence even if the medical scoring rule itself stayed.
        // A single disputed filing uses exactly one random choice,
        // and a corroborating observation is guaranteed without a retry.
        const sourceMatches = current.source[indexGroup] === old.source[indexGroup];
        const matchedData = sameModel && sourceMatches && (!tier || tier <= 4 || !now.newChecks);
        const readings = matchedData ? Math.max(0, newData[2+dim] - oldData[2+dim])
          : newData[2+dim] - oldData[dim];
        const clauses = tier >= 4 && (now.newChecks || !sameModel)
          ? current.checks[tier-4][2+dim] - old.checks[tier-4][dim] : 0;
        compare(tag + ' ' + state + ' all draws', axes[m], shell[m] + layers * readings + clauses, oldShell[m]);
      }
    }
  }
  assert.equal(over.size, 0, [...over].map(([name, amount]) => name + ' +' + amount).join('\n'));
});
