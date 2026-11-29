'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const { container } = require('./helpers/trauma-item-metrics.cjs');

const load = name => import('../trauma-medicine/' + name + '.js');

test('a replacement must fit every original draw interval in words and Unicode characters', async () => {
  const { fitsWardReadings } = await load('ward-comparison');
  const panel = (...values) => ({ variants:values.map(value => ({ rows:[{ values:[value] }] })) });
  // The middle third overlaps both original halves, including the shorter first half.
  assert.equal(fitsWardReadings(panel('🌡', 'ab', 'cccc'), panel('x', 'dddd')), false);
  assert.equal(fitsWardReadings(panel('🌡', '🫁', 'cccc'), panel('x', 'dddd')), true);
  assert.equal(fitsWardReadings(panel('a b'), panel('abcd')), false);
  assert.equal(fitsWardReadings(panel('aaaa'), panel('a b')), false);
});

// Calculate bounds directly from the original clinical measurements. Omit one
// or more cells, then ask which scores still fit the measurements left on view.
function independentDemand(panel, profiles) {
  const subsets = [[],[0],[1],[2],[0,1],[0,2],[1,2],[0,1,2]];
  const cache = new Map();
  function possibilities(row) {
    if (!cache.has(row)) {
      cache.set(row, subsets.map(fields => {
        const scores = profiles.filter(p => fields.every(f => p.values[f] === row.values[f])).map(p => p.score);
        return { n:fields.length, low:Math.min(...scores), high:Math.max(...scores) };
      }));
    }
    return cache.get(row);
  }
  let sum = 0;
  for (const version of panel.variants) {
    const winner = version.rows[version.winner];
    const rivals = panel.shortlist.filter(i => i !== version.winner).map(i => possibilities(version.rows[i]));
    const certificates = possibilities(winner).map(({n,low}) =>
      n + rivals.reduce((total, rival) => total + Math.min(...rival.filter(r => r.high <= low).map(r => r.n)), 0));
    const possibleAfterTwo = rivals.flat().filter(r => r.n === 2 && r.high >= winner.score).length;
    sum += Math.min(...certificates) + possibleAfterTwo / (3 * rivals.length + 1);
  }
  return sum / panel.variants.length;
}

test('fixed tiers calibrate verification burden without revealing the winner or advancing the live draw', async () => {
  const [{ drawWardPanel, clinicalProfiles },{ clinicalForms },{ createRng },{ fitsWardReadings }] =
    await Promise.all(['clinical-evidence','clinical-forms','case-layout','ward-comparison'].map(load));
  const improved = new Set();
  const seen = new Set();
  const key = panel => panel.variants.map(v => v.rows.map(r => r.id).join(',')).join('/');
  // Include graded, interval, categorical and temporal decisions.
  for (const number of [1,28,38,60,75]) {
    for (const form of clinicalForms(number)) {
      const profiles = clinicalProfiles(form);
      for (const tier of [1,2,3,4,5,6]) {
        const size = tier < 3 ? 10 : 5;
        const shortlist = tier < 3 ? 4 : tier === 3 ? 3 : 5;
        for (let i=0; i<3; i++) {
          const seed = 7001 * number + i * 617 + tier;
          const oldDraw = createRng(seed), newDraw = createRng(seed);
          const original = drawWardPanel(form,oldDraw,size,shortlist,tier>1);
          const chosen = drawWardPanel(form,newDraw,size,shortlist,tier>1,tier);
          assert.equal(newDraw(),oldDraw(),'selecting among layouts must not alter subsequent patient or label assignments');
          assert.ok(fitsWardReadings(chosen,original),form.title + ' evidence exceeds the same draw');
          assert.ok(chosen.variants.every(v => chosen.shortlist.includes(v.winner)));
          assert.equal(new Set(chosen.variants.map(v => v.winner)).size,chosen.variants.length);
          if (key(original) !== key(chosen)) seen.add(tier);
          const difference = independentDemand(chosen,profiles) - independentDemand(original,profiles);
          const full = chart => ({ ...chart, shortlist:chart.variants[0].rows.map((_,k) => k) });
          const unaided = independentDemand(full(chosen),profiles) - independentDemand(full(original),profiles);
          if (tier === 1) {
            assert.ok(Math.abs(difference) <= 1 + 1e-10 && Math.abs(unaided) <= 1 + 1e-10, 'Intern must retain a manageable search');
          } else {
            assert.ok(difference >= -1e-10 && unaided >= -1e-10, form.title + ' lost a necessary comparison');
            if (difference > 1e-10) improved.add(tier);
          }
        }
      }
    }
  }
  assert.deepEqual([...seen].sort(),[1,2,3,4,5,6]);
  assert.deepEqual([...improved].sort(),[2,3,4,5,6]);
});

test('seeded ward panels retain their released patient assignments and counterfactuals', async () => {
  const { createHash } = require('node:crypto');
  const [{ drawWardPanel }, { clinicalForm }, { createRng }] =
    await Promise.all(['clinical-evidence', 'clinical-forms', 'case-layout'].map(load));
  // Fingerprints from the released generator include all alternative readings and the next draw.
  const examples = [
    [59, 0, 5, 3, 3, 238, '7139e119290904370c9d83f6748eedb79a16e06c693469b4bf44a3052f88daec'],
    [23, 0, 10, 4, 2, 712, 'da394296497627b66268f15a722a46aee68e3ab9995146fd440ff7f35b136607'],
    [66, 0, 5, 5, 6, 196, 'ad58122620d22b4b40d42505f7ecac53ee24a5cabccc61411aba39d2e2cbb71c'],
    [53, 1, 5, 5, 5, 819, '8fd26a2fc8a9ae5ccfe1b2e06468364d7c49d7c646896ce5420910d8fc357c4e'],
    [56, 0, 10, 4, 1, 1001, '1d68a06e513ebb26bcfdea59693ced5dd4ed0f156893357b029efbf8f03e8373'],
  ];
  for (const [number, formIndex, size, shortlistSize, tier, seed, expected] of examples) {
    const rng = createRng(seed);
    const panel = drawWardPanel(clinicalForm(number, formIndex), rng, size, shortlistSize, tier > 1, tier);
    const versions = panel.variants.map(({ rows, winner, witnesses }) => [
      rows.map(row => row.id), winner, witnesses.map(({ rival, labels }) => [rival, labels]),
    ]);
    const fingerprint = createHash('sha256').update(JSON.stringify([panel.shortlist, versions, rng()])).digest('hex');
    assert.equal(fingerprint, expected, 'case ' + number + ', form ' + formIndex + ', tier ' + tier);
  }
});

test('each debrief check names the specific patient its rival filing would change', async () => {
  const [{ synthesizeTrial },{ scoreClinicalRecords },{ clinicalForm },{ wardCheckContrasts },
    { evalClauseOnWorld },{ PATIENT_BY_ID },{ renderClinicalDossier }] =
    await Promise.all(['case-decks','clinical-board','clinical-forms','ward-debrief','case-logic','roster','case-view'].map(load));
  for (const [tier,count] of [['easy',1],['medium',3],['hard',6]]) {
    for (const formIndex of [0,1]) {
      const trial = synthesizeTrial({tierId:tier,pinnedReasoningType:'falsification-based',formIndex,seed:81225+count});
      const c = clinicalForm(trial.reasoningMeta.number,formIndex);
      const contrasts = wardCheckContrasts(trial);
      assert.equal(contrasts.length,count);
      for (const [i,text] of contrasts.entries()) {
        assert.ok(text.length > 0,'every disputed observation must have a clinically different consequence');
        const alternatives = Array.from({length:64},(_,mask) => mask).filter(mask =>
          trial.records.every(r => r.disputed || (mask & (1 << r.index))) &&
          trial.crossChecks.every((check,n) => evalClauseOnWorld(check,mask) === (n !== i)));
        assert.equal(alternatives.length,1);
        const alternate = scoreClinicalRecords(c,trial.records,alternatives[0]);
        const actual = scoreClinicalRecords(c,trial.records,trial.trueWorldMask);
        for (const wing of [0,1]) {
          const before = actual.find(row => row.wing === wing).id;
          const after = alternate.find(row => row.wing === wing).id;
          const label = wing === 0 ? 'East' : 'West';
          if (before === after) assert.ok(!text.includes(label + ' would switch'));
          else assert.ok(text.includes(label + ' would switch from ' + PATIENT_BY_ID[before].name + ' to ' + PATIENT_BY_ID[after].name));
        }
      }
      const view = container();
      renderClinicalDossier(view,{trial,selectedIds:[]});
      assert.ok(!view.innerHTML.includes('tm-cc-why'));
      renderClinicalDossier(view,{trial,selectedIds:[],debrief:{cleared:true,elapsedMs:5000,chartMask:trial.trueWorldMask}});
      assert.equal((view.innerHTML.match(/<details class="tm-cc-why">/g)||[]).length,count);
    }
  }
});
