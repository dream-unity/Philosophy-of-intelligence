'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');

const reorderings = [[1,0,2], [2,1,0], [0,2,1], [1,2,0], [2,0,1]];

function winner(c, rows) {
  if (c.valid && rows.some(values => !c.valid(...values))) return -1;
  const scores = rows.map(values => Number(c.score(...values)));
  const best = Math.max(...scores);
  return scores.indexOf(best) === scores.lastIndexOf(best) ? scores.indexOf(best) : -1;
}

function repeatedValues(rows) {
  const role = rows.map((row, i) => row.reduce((mask, value, field) => {
    const left = rows[(i+1)%3][field], right = rows[(i+2)%3][field];
    return left === right && value !== left ? mask | (1 << field) : mask;
  }, 0));
  return {key:role.slice().sort((a,b) => a-b).join(','), role};
}

function sameFindingsDifferentPatient(c, rows) {
  return [0,1,2].some(field => reorderings.some(order => {
    const swapped = rows.map((row,i) => row.map((value,j) => j === field ? rows[order[i]][j] : value));
    return winner(c, swapped) > 0;
  }));
}

test('N-back clinical rounds resist reading frequencies and permit a changed call at fixed chart totals', async () => {
  const { CLINICAL_CASES } = await import('../trauma-medicine/clinical-evidence.js');
  const { clinicalForms } = await import('../trauma-medicine/clinical-forms.js');
  const { triadDeck } = await import('../trauma-medicine/clinical-triads.js');
  for (const number of CLINICAL_CASES.keys()) {
    for (const c of clinicalForms(number)) {
      const observations = [new Map(), new Map(), new Map(), new Map()];
      const supported = new Set();
      for (const group of triadDeck(c)) {
        for (const role of group.roles) {
          for (const panel of group.choices.get(role)) supported.add(panel);
        }
      }
      const maskedRanges = new Map();
      for (const panel of supported) {
        const rows = panel.map(p => p.values);
        assert.equal(winner(c, rows), 0, c.title + ': bedside winner');
        assert.ok(sameFindingsDifferentPatient(c, rows), c.title + ': reallocating printed readings must matter');
        const {role} = repeatedValues(rows);
        for (let f = 0; f < 4; f++) {
          const values = f < 3 ? rows.map(row => row[f]) : role;
          const key = JSON.stringify(values.slice().sort());
          const group = observations[f].get(key) || {values, winners:new Set()};
          group.winners.add(values[0]);
          observations[f].set(key, group);
          if (f === 3) continue;
          const intervals = rows.map(row => {
            const visible = JSON.stringify([f, ...row.filter((_, field) => field !== f)]);
            if (!maskedRanges.has(visible)) {
              const scores = [];
              for (const reading of c.values[f]) {
                const filled = row.map((value,j) => j === f ? reading : value);
                if (!c.valid || c.valid(...filled)) scores.push(Number(c.score(...filled)));
              }
              maskedRanges.set(visible, [Math.min(...scores),Math.max(...scores)]);
            }
            return maskedRanges.get(visible);
          });
          assert.ok(intervals.some(([_, best], i) => i > 0 &&
            intervals.every(([low], j) => j === i || best > low)), c.title + ': finding '+f+' is optional');
        }
      }
      for (const registry of observations) {
        for (const group of registry.values()) {
          const possible = group.values.filter(value => group.winners.has(value));
          assert.ok(possible.length >= 2, c.title + ': a full column or its repetitions identify one patient');
        }
      }
    }
  }
});

test('deeper N-back rounds prefer ambiguity that recurs in the playable deck', async () => {
  const { CLINICAL_CASES } = await import('../trauma-medicine/clinical-evidence.js');
  const { clinicalForms } = await import('../trauma-medicine/clinical-forms.js');
  const { drawTriad, triadDeck } = await import('../trauma-medicine/clinical-triads.js');
  const { createRng } = await import('../trauma-medicine/case-layout.js');
  let strengthened = 0;
  for (const id of CLINICAL_CASES.keys()) {
    for (const c of clinicalForms(id)) {
      const masked = [new Map(), new Map(), new Map()];
      const observe = (panel, field) => {
        const visible = panel.map(p => JSON.stringify(p.values.filter((_, i) => i !== field)));
        return {visible, key:JSON.stringify(visible.slice().sort())};
      };
      for (const group of triadDeck(c)) {
        for (const pool of group.choices.values()) {
          for (const panel of new Set(pool)) {
            for (let f=0; f<3; f++) {
              const {visible, key} = observe(panel, f);
              if (!masked[f].has(key)) masked[f].set(key, new Set());
              masked[f].get(key).add(visible[0]);
            }
          }
        }
      }
      const depthScore = (seed, level) => {
        const panel = drawTriad(c, createRng(seed), level);
        return masked.filter((view,f) => {
          const {visible,key} = observe(panel,f);
          return visible.filter(value => view.get(key).has(value)).length >= 2;
        }).length;
      };
      for (let i=0; i<15; i++) {
        const seed = id * 3053 + i;
        const shallow = depthScore(seed,1), deep = depthScore(seed,6);
        assert.ok(deep >= shallow, c.title + ': depth lowered the ambiguity of the underlying case');
        if (deep > shallow) strengthened++;
      }
    }
  }
  assert.ok(strengthened > 0, 'at least some deeper rounds must require extra discrimination');
});

test('depth weighting keeps any single clinical field within its shallow accuracy or a two-thirds ceiling', async () => {
  const { CLINICAL_CASES } = await import('../trauma-medicine/clinical-evidence.js');
  const { clinicalForms } = await import('../trauma-medicine/clinical-forms.js');
  const { triadDeck } = await import('../trauma-medicine/clinical-triads.js');

  function singleFieldAccuracy(deck, isDeep) {
    const fields = [new Map(), new Map(), new Map()];
    for (const group of deck) {
      const bias = isDeep ? group.maxDeepFraction : 0;
      for (const role of group.roles) {
        const pools = [[group.choices.get(role), 1-bias], [group.advanced.get(role).panels, bias]];
        for (const [panels, weight] of pools) {
          const probability = weight / (deck.length * group.roles.length * panels.length);
          for (const panel of panels) {
            fields.forEach((field, axis) => {
              const values = panel.map(row => row.coordinates[axis]);
              const visible = values.slice().sort((a,b) => a-b).join(',');
              const winning = values[0];
              const indistinguishable = values.filter(value => value === winning).length;
              if (!field.has(visible)) field.set(visible,new Map());
              const answers = field.get(visible);
              answers.set(winning, (answers.get(winning) || 0) + probability / indistinguishable);
            });
          }
        }
      }
    }
    return fields.map(field => [...field.values()].reduce((sum, answers) => sum + Math.max(...answers.values()), 0));
  }

  for (const number of CLINICAL_CASES.keys()) {
    for (const c of clinicalForms(number)) {
      const deck = triadDeck(c);
      const shallow = singleFieldAccuracy(deck,false);
      const deep = singleFieldAccuracy(deck,true);
      deep.forEach((risk, axis) => assert.ok(risk <= Math.max(2/3,shallow[axis]) + 1e-9,
        c.title + ': weighting lets one clinical column carry too many rounds'));
    }
  }
});

test('the rendered debrief distinguishes a wrong patient, a false clash and a missed clash on every supported form', async () => {
  const { nbackRival } = await import('../trauma-medicine/clinical-round.js');
  const { renderNBackView } = await import('../trauma-medicine/case-view.js');
  const { ClinicalNBackStream, NBACK_ENGINES, NBACK_CLASH_CAPABLE_IDS, evaluateNBackTruth } = await import('../trauma-medicine/nback-cases.js');
  const { clinicalForms } = await import('../trauma-medicine/clinical-forms.js');
  const { REASONING_TYPE_LIST } = await import('../trauma-medicine/reasoning-types.js');
  const { createRng } = await import('../trauma-medicine/case-layout.js');
  const stream = new ClinicalNBackStream(2, 18561);
  const container = {innerHTML:'', querySelector:() => null};
  const debrief = {correct:0, total:1, elapsedMs:4000, perfect:false, checks:{}};
  const checked = new Set();
  for (const type of REASONING_TYPE_LIST) {
    for (const c of clinicalForms(type.number)) {
      const sample = stream.nextTrial({forcedReasoningId:type.id, formIndex:c.formIndex});
      const formats = NBACK_CLASH_CAPABLE_IDS.includes(type.id) ? ['plain','signed-off','clash'] : ['plain'];
      for (const format of formats) {
        const round = NBACK_ENGINES[type.id]({rng:createRng(16579+type.number), names:sample.names,
          winIdx:1, useHandoff:format !== 'plain', allowClash:format === 'clash', formIndex:c.formIndex});
        const trial = {...sample, ...round, explanation:{...sample.explanation, rival:round.rival, proof:round.proof}};
        trial.truth = evaluateNBackTruth(trial,null);
        const call = trial.entries[winner(c,trial.entries.map(row => row.values))].label;
        for (const verdict of [0,1,2,'clash']) {
          const response = nbackRival(trial,verdict);
          renderNBackView(container,{trial, answers:{verdict}, debrief});
          const line = /<div class="tm-debrief-rival">([^<]*)<\/div>/.exec(container.innerHTML)[1];
          const plain = line.replaceAll('&lt;','<').replaceAll('&gt;','>').replaceAll('&quot;','"')
            .replaceAll('&#39;',"'").replaceAll('&amp;','&');
          assert.equal(plain,response,c.title + ': debrief did not render the selected answer');
          if (verdict === trial.verdict) { assert.equal(response, trial.explanation.rival); continue; }
          if (verdict === 'clash') {
            assert.ok(response.includes(call),c.title + ': explain which patient fits');
            if (trial.handoff) { assert.match(response,/order|agree/); checked.add('false ordered'); }
            else if (trial.excludedPatient) { assert.ok(response.includes(trial.excludedPatient)); checked.add('false signed'); }
            else { assert.match(response,/no conflicting handoff/); checked.add('false plain'); }
            continue;
          }
          const choice = trial.entries.find(entry => entry.label === trial.names[verdict]);
          assert.ok(response.includes(choice.label),c.title + ': acknowledge the chosen patient');
          if (choice.label !== call) assert.ok(response.includes(c.explain(...choice.values)), c.title + ': explain their actual clinical readings');
          if (trial.isClash) {
            assert.ok(response.includes(call) && response.includes('Clinical Clash'));
            assert.match(response,trial.handoff ? /precede itself/ : /handoff excludes/);
            checked.add(trial.handoff ? 'missed ordered' : 'missed signed');
          }
        }
      }
    }
  }
  assert.deepEqual([...checked].sort(),['false ordered','false plain','false signed','missed ordered','missed signed']);
});

test('identical bedside data and handoff vocabulary admit either verdict when the order changes', async () => {
  const { NBACK_CLASH_CAPABLE_IDS, NBACK_ENGINES } = await import('../trauma-medicine/nback-cases.js');
  const { createRng } = await import('../trauma-medicine/case-layout.js');
  const names = ['Caleb','Maren','Gideon'];
  const vocabulary = r => r.entries.flatMap(entry => entry.report.split(' ')).sort();
  const data = r => r.entries.map(entry => [entry.label, ...entry.values]).sort((a,b) => a[0].localeCompare(b[0]));
  let ordered = 0;
  for (const id of NBACK_CLASH_CAPABLE_IDS) {
    let paired = false;
    for (let seed = 1; seed <= 18; seed++) {
      const make = allowClash => NBACK_ENGINES[id]({rng:createRng(seed), names, winIdx:seed%3, useHandoff:true, allowClash});
      const consistent = make(false), conflict = make(true);
      if (!conflict.handoff) break; // Signed exclusions deliberately fit a shorter brief.
      assert.equal(conflict.verdict, 'clash');
      assert.equal(consistent.verdict, seed%3);
      assert.deepEqual(data(consistent), data(conflict));
      if (JSON.stringify(vocabulary(consistent)) === JSON.stringify(vocabulary(conflict))) {
        assert.ok(consistent.entries.some(entry => entry.report.includes(names[seed%3])), 'the selected patient may appear in a consistent report');
        paired = true;
        break;
      }
    }
    const sample = NBACK_ENGINES[id]({rng:createRng(19), names, winIdx:0, allowClash:true});
    if (sample.handoff) { ordered++; assert.ok(paired, id + ': chronology should distinguish the pair'); }
  }
  assert.ok(ordered > 0);
});

test('depths one through six carry credible target lures and independently score the three memory comparisons', async () => {
  const { ClinicalNBackStream } = await import('../trauma-medicine/nback-cases.js');
  for (let depth = 1; depth <= 6; depth++) {
    let priorPresent = 0, priorWins = 0, sameDomainDifferentPhase = 0, samePhaseDifferentDomain = 0;
    for (let seed = 1; seed <= 4; seed++) {
      const stream = new ClinicalNBackStream(depth, 2057*seed + depth);
      for (let i = 0; i < 80; i++) {
        const round = stream.nextTrial();
        if (i < depth) { assert.ok(round.truth.isEncoding); continue; }
        const anchor = stream.history[i-depth];
        assert.equal(round.truth.samePhase, round.phase === anchor.phase);
        assert.equal(round.truth.sameDomain, round.domain.id === anchor.domain.id);
        assert.equal(round.truth.sameTarget, round.truth.verdictName === anchor.truth.verdictName);
        if (round.truth.sameDomain && !round.truth.samePhase) sameDomainDifferentPhase++;
        if (!round.truth.sameDomain && round.truth.samePhase) samePhaseDifferentDomain++;
        assert.ok(round.names.filter(n => anchor.names.includes(n)).length >= 2, 'one recurring name would identify a likely target');
        if (!anchor.isClash && round.names.includes(anchor.truth.verdictName)) {
          priorPresent++;
          if (round.truth.sameTarget) priorWins++;
        }
      }
    }
    assert.ok(priorWins/priorPresent > 0.30 && priorWins/priorPresent < 0.65, 'seeing a familiar name must allow genuine hits and lures at '+depth+'-back');
    assert.ok(sameDomainDifferentPhase > 4 && samePhaseDifferentDomain > 4, 'matching phase and matching domain are separate memory tasks');
  }
});


test('promoting to six-back and stepping down uses the exact historical round at each new depth', async () => {
  const { ClinicalNBackStream } = await import('../trauma-medicine/nback-cases.js');
  const stream = new ClinicalNBackStream(1,934191);
  const finished = [];
  function play(perfect) {
    const depth = stream.level, round = stream.nextTrial();
    const anchor = finished[finished.length-depth];
    assert.equal(round.level,depth);
    assert.equal(round.truth.isEncoding,!anchor);
    if (anchor) {
      assert.equal(round.truth.nBackRef.index,anchor.index);
      assert.equal(round.truth.samePhase,round.phase === anchor.phase);
      assert.equal(round.truth.sameTarget,round.truth.verdictName === anchor.truth.verdictName);
      assert.equal(round.truth.sameDomain,round.domain.id === anchor.domain.id);
    }
    finished.push(round);
    return {round, event:anchor ? stream.recordRoundResult(perfect) : null};
  }
  assert.equal(play(true).round.truth.isEncoding,true);
  for (let depth=1; depth<6; depth++) {
    for (let run=0; run<3; run++) assert.equal(play(true).event,null);
    assert.deepEqual(play(true).event,{type:'promoted',level:depth+1});
  }
  for (let i=0;i<5;i++) assert.equal(play(true).event,null);
  assert.equal(play(false).event,null);
  const falling = play(false);
  assert.deepEqual(falling.event,{type:'demoted',level:5});
  const after = play(true).round;
  assert.equal(after.truth.nBackRef.index,falling.round.truth.nBackRef.index+2);
  assert.equal(stream.peakLevel,6);
});
