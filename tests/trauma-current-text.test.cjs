'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { items: originals, screenOrder } = require('./fixtures/trauma-item-text-6b98e9f.json');

// The snapshot contains the actual, pre-edit prompts, headings and value palettes.
// Compare like layouts with the same patients, shortlist setting, handoff format
// and chart constraints. Changing the random draw must not borrow space from an
// unrelated question, a longer patient's name, a different mode or a harder tier.
const { measure, renderedText, container, wardLength, nbackLength, seedFor } = require('./helpers/trauma-item-metrics.cjs');
const load = file => import('../trauma-medicine/' + file + '.js');
const metricNames = ['words', 'characters'];

async function currentForms() {
  const { REASONING_TYPE_LIST } = await load('reasoning-types');
  const { clinicalForms } = await load('clinical-forms');
  assert.equal(REASONING_TYPE_LIST.length, originals.length);
  return REASONING_TYPE_LIST.flatMap(type => {
    const original = originals[type.number - 1];
    assert.equal(original.number, type.number);
    const forms = clinicalForms(type.number);
    assert.ok(forms.length >= 2, 'Missing transfer form for ' + type.name);
    return forms.map((item, formIndex) => ({ type, item, original, formIndex }));
  });
}

// Each stored pair comes from one complete rendered item at 6b98e9f, with
// the same fixed reasoning type, tier/format, shortlist setting, and draw.
// Ward uses draws 0–2. N-back uses draws 0–5, depth 1+draw, winner draw%3,
// and the names drawn by the normal stream on that seed. The alternate chart
// view changes only '? Test Flip' to '↺ Alt On', three code points shorter.
function originalScreen(original, mode, draw, flipCount = 0) {
  const [words, chars] = original.screens[screenOrder.indexOf(mode)][draw];
  return [words, chars - 3 * flipCount];
}

function check(errors, id, measured, allowed) {
  for (let i = 0; i < metricNames.length; i++) {
    if (measured[i] > allowed[i]) {
      errors.push(`${id}: ${measured[i]} > ${allowed[i]} ${metricNames[i]}`);
    }
  }
}

// Unchanged readings keep their exact widths. Replacements in a field with
// the same number of alternatives use the old reading in the corresponding
// slot. A new choice without an old slot gets the shortest old alternative.
// The choice may be different for words and Unicode code points.
function originalReading(current, original, field, value, metric) {
  const before = original.values[field];
  if (before.some(old => String(old) === String(value))) return value;
  const after = current.values[field];
  const slot = after.indexOf(value);
  assert.ok(slot >= 0, 'undeclared chart reading: ' + value);
  if (after.length === before.length) return before[slot];
  return before.reduce((a, b) => measure([a])[metric] <= measure([b])[metric] ? a : b);
}

test('every authored directive and every possible three- or ten-patient evidence display fits its current counterpart', async () => {
  const errors = [];
  for (const { item, original, formIndex } of await currentForms()) {
    const id = '#' + item.number + ' form ' + formIndex;
    check(errors, id + ' directive', measure([item.question]), measure([original.question]));
    assert.equal(item.fields.length, 3);
    for (const [mode, copies, patients] of [['N-back', 1, 3], ['ward', 2, 10]]) {
      const fixed = c => measure([c.title, c.question, ...Array(copies).fill(c.fields).flat()]);
      const actual = fixed(item), allowed = fixed(original);
      for (let metric = 0; metric < 2; metric++) {
        // Take the worst INCREASE for each column even if those readings could
        // not all appear together. Equal numbers of inter-token spaces cancel.
        for (let field = 0; field < 3; field++) {
          const increases = item.values[field].map(value => measure([value])[metric]
            - measure([originalReading(item, original, field, value, metric)])[metric]);
          actual[metric] += patients * Math.max(...increases);
        }
      }
      check(errors, id + ' ' + mode + ' authored budget', actual, allowed);
    }
  }
  assert.equal(errors.length, 0, errors.join('\n'));
});

function oldChartConstraint(check, anchor) {
  const a = 'ABCDEF'[check.aIdx], b = 'ABCDEF'[check.bIdx];
  if (anchor) return `${check.opId === 'eq' ? '=' : '≠'} ${a} and confirmed ${b} have ${check.opId === 'eq' ? 'matching' : 'opposite'} label status.`;
  const lhs = a + (check.aNeg ? ' was swapped' : ' is correct');
  const rhs = b + (check.bNeg ? ' was swapped' : ' is correct');
  switch (check.opId) {
    case 'eq': return `= ${a} and ${b} have matching label status.`;
    case 'neq': return `≠ Exactly one of ${a} and ${b} was swapped.`;
    case 'imp': return `⇒ If ${lhs}, then ${rhs}.`;
    case 'or': return `or ${lhs} or ${rhs} (possibly both).`;
    case 'nand': return `not both Cannot both hold: ${lhs}, ${rhs}.`;
    default: throw new Error('No original budget for chart constraint ' + check.opId);
  }
}

test('rendered ward briefs fit the current item at all 480 type/tier pairings, with shortlists and alternate views', async () => {
  const { synthesizeTrial } = await load('case-decks');
  const { DIFFICULTY_TIERS } = await load('case-families');
  const { PATIENT_BY_ID } = await load('roster');
  const { renderClinicalDossier } = await load('case-view');
  const errors = [];
  const forms = await currentForms();
  for (const { type, item, original: old, formIndex } of forms) for (const tier of DIFFICULTY_TIERS) {
    const detail = tier.rank < 3 ? 'One patient across both wings.' : tier.rank === 3
      ? 'One patient per wing.' : 'One per wing. Ties go to the lower bay number.';
    for (let draw = 0; draw < 3; draw++) {
      const seed = seedFor(type.number, draw);
      const trial = synthesizeTrial({ seed, tierId: tier.id, pinnedReasoningType: type.id, formIndex });
      assert.equal(trial.order, item.question);
      assert.equal(trial.records.length, 6);
      assert.equal(trial.crossChecks.length, [0, 0, 0, 1, 3, 6][tier.rank - 1]);
      const names = trial.shortlist.map(id => PATIENT_BY_ID[id].name);
      const alternatives = tier.rank <= 3 ? [false] : [false, true];
      for (const showShortlist of tier.rank <= 3 ? [false, true] : [false]) for (const alternate of alternatives) {
        const flips = new Set(trial.records.filter(r => r.disputed && alternate).map(r => r.index));
        const output = container();
        renderClinicalDossier(output, { trial, selectedIds: [], useShortlist: showShortlist, hypothesisFlips: flips });
        const html = output.innerHTML;
        const directive = renderedText(html, 'div', 'tm-order-main');
        const sub = renderedText(html, 'span', 'tm-order-detail');
        const measured = wardLength(html);
        const id = '#' + type.number + ' form ' + formIndex + ' ' + tier.short + ' seed ' + seed + (showShortlist ? ' shortlist' : '') + (alternate ? ' alternate' : '');
        check(errors, id + ' directive', measure([directive, sub]), measure([old.question, detail]));
        const allowed = metricNames.map((_, metric) => {
          const parts = [old.title, old.question, detail];
          if (showShortlist) {
            assert.equal(names.length, tier.rank < 3 ? 4 : 6);
            parts.push('Shortlist', names.join(' · '));
          }
          for (const rec of trial.records) {
            const field = rec.index % 3;
            parts.push('ABCDEF'[rec.index], rec.siteIdx ? 'West' : 'East', old.fields[field]);
            if (rec.disputed) parts.push(alternate ? '↺ Alt On' : '? Test Flip', 'Labels disputed');
            const rows = flips.has(rec.index) ? rec.alternate : rec.shown;
            assert.equal(rows.length, 5);
            for (const row of rows) parts.push(PATIENT_BY_ID[row.id].name, originalReading(item, old, field, row.value, metric));
          }
          if (trial.crossChecks.length) {
            parts.push('Cross-Checks', 'Flip disputed charts to check combinations');
            const novel = trial.crossChecks.some(rule => rule.opId === 'observation' || rule.cIdx !== undefined);
            if (novel) {
              // The new evidence has no one-clause counterpart. Use the least
              // expensive possible complete 6b98e9f system at this tier.
              const ops = tier.rank === 4 ? ['eq'] : ['eq','neq','imp','or','nand'];
              const clauses = ops.map(opId => oldChartConstraint({ opId, aIdx:0, bIdx:1 }, tier.rank === 4))
                .sort((a,b) => measure([a])[metric] - measure([b])[metric]);
              const distinct = [1,2,3][tier.rank - 4];
              const cheapest = [...clauses.slice(0,distinct), ...Array(trial.crossChecks.length-distinct).fill(clauses[0])];
              for (const clause of cheapest) parts.push('✓',clause);
            } else {
              for (const rule of trial.crossChecks) parts.push('✓',oldChartConstraint(rule,tier.rank === 4));
            }
          }
          return measure(parts)[metric];
        });
        check(errors, id + ' matched evidence', measured, allowed);
        const mode = 'ward-' + tier.rank + (showShortlist ? '-shortlist' : '');
        check(errors, id + ' original rendered item', measured, originalScreen(old, mode, draw, flips.size));
      }
    }
  }
  assert.equal(errors.length, 0, errors.slice(0, 40).join('\n'));
});

// When the handoff structure differs, use the shortest original three-link
// description possible for these patients and this clinical outcome.
function oldHandoffReports(round, names, winner, metric) {
  const oldKey = key => key === 'call' || key === 'review' || (Number.isInteger(key) && key >= 0 && key < 3);
  const label = key => key === 'call' ? 'Call' : key === 'review' ? 'Review' : names[key];
  if (round.links.length === 3 && round.links.flat().every(oldKey)) {
    return round.links.map(pair => pair.map(label).join(' before '));
  }
  const others = names.filter(name => name !== winner);
  const options = others.map((other, i) => ['Call before ' + other, other + ' before Review',
    'Review before ' + (round.isClash ? winner : others[1-i])]);
  return options.reduce((a, b) => measure(a)[metric] <= measure(b)[metric] ? a : b);
}

test('rendered N-back cases fit their current plain, signed and ordered handoff budgets for each role', async () => {
  const { NBACK_CLASH_CAPABLE_IDS, NBACK_ENGINES, ClinicalNBackStream } = await load('nback-cases');
  const { renderNBackView } = await load('case-view');
  const { createRng } = await load('case-layout');
  const errors = [];
  for (const { type, item, original: old, formIndex } of await currentForms()) {
    const formats = NBACK_CLASH_CAPABLE_IDS.includes(type.id) ? ['plain', 'agreement', 'clash'] : ['plain'];
    for (let draw = 0; draw < 6; draw++) {
      const seat = draw % 3;
      const seed = seedFor(type.number, draw);
      const stream = new ClinicalNBackStream(1 + draw, seed);
      const live = stream.nextTrial({ forcedReasoningId: type.id, formIndex });
      assert.equal(live.directive, item.question);
      for (const format of formats) {
        const names = live.names;
        const round = NBACK_ENGINES[type.id]({rng: createRng(seed), names, winIdx: seat,
          allowClash: format === 'clash', useHandoff: format !== 'plain', formIndex});
        assert.equal(round.directive, item.question);
        const output = container();
        renderNBackView(output, {trial: {...live, ...round}, answers: {verdict: null}});
        const measured = nbackLength(output.innerHTML);
        const wasSigned = format !== 'plain' && [8, 11, 14, 15, 17, 20].includes(type.number);
        assert.equal(Boolean(round.excludedPatient), wasSigned);
        assert.equal(Boolean(round.handoff), format !== 'plain' && !wasSigned);
        const allowed = metricNames.map((_, metric) => {
          const parts = [old.title, old.question];
          if (wasSigned) parts.push('Handoff excluded ' + round.excludedPatient + '.');
          parts.push('Patient', ...old.fields);
          if (round.handoff) parts.push('Handoffs (Call = selected patient)');
          assert.equal(round.entries.length, 3);
          for (const entry of round.entries) {
            parts.push(entry.label);
            assert.equal(entry.values.length, 3);
            entry.values.forEach((value, field) => parts.push(originalReading(item, old, field, value, metric)));
          }
          if (round.handoff) parts.push(...oldHandoffReports(round, names, names[seat], metric));
          return measure(parts)[metric];
        });
        const id = '#' + type.number + ' form ' + formIndex + ' N-back ' + format + ' seed ' + seed;
        check(errors, id + ' matched evidence', measured, allowed);
        const mode = 'nback-' + (format === 'agreement' ? 'agree' : format);
        check(errors, id + ' original rendered item', measured, originalScreen(old, mode, draw));
      }
    }
  }
  assert.equal(errors.length, 0, errors.slice(0, 40).join('\n'));
});

// Each floor is a lower bound for EVERY 6b98e9f screen of this type and layout.
// For N-back we enumerated all eligible original triads. For each original ward
// winner we selected the shortest legal foil on each axis, then the shortest
// unused weaker rows (with the original repetition rule after exhaustion).
// Resident and both five-patient wings restricted each foil to the closest
// eligible score. We minimized over winners, valid rosters, shortlist names,
// and handoff roles. For coupled charts even a hypothetical combination of
// the shortest clauses with the required two/three different operators counts.
// Both minima use the original renderer, single spaces and Unicode code points.
const dimensions = [0, 1];
const add = (parts, metric) => parts.reduce((total, part) =>
  total + measure([part])[metric] + (metric === 1 ? 1 : 0), 0);
const dataSize = (rows, metric) => add(rows.flatMap(row => row.values), metric);

function maximumWardData(item, size, shortlistSize, drawWardPanel, slots) {
  const max = [0, 0];
  for (let slot = 0; slot < slots; slot++) {
    // Selecting the same slot twice exposes the entire unweighted pool for that
    // slot. The two-slot difficulty choice may use any of these panels.
    const panel = drawWardPanel(item, () => (slot + 0.5) / slots, size, shortlistSize, false);
    for (const version of panel.variants) for (const metric of dimensions) {
      max[metric] = Math.max(max[metric], dataSize(version.rows, metric));
    }
  }
  return max;
}

// Phase, target and domain are themselves tested. The same three people and
// clock state appear in both views, so their repeated names, BPMs and controls
// cancel. The real rendering counts the domain on all three bays and again in
// encoding, as well as the phase header and its short form when encoding.
function memoryCueOverhead(live, original, renderNBackView) {
  function cues(trial) {
    const out = container();
    renderNBackView(out, { trial, answers: { verdict: null } });
    return measure([renderedText(out.innerHTML, 'span', 'tm-phase-text'),
      renderedText(out.innerHTML, 'section', 'tm-nb-bay-grid'), renderedText(out.innerHTML, 'section', 'tm-nb-console')]);
  }
  const before = original.memory;
  return [false, true].map(isEncoding => {
    const trial = { ...live, index: isEncoding ? 1 : live.level + 1, truth: { ...live.truth, isEncoding } };
    const actual = cues(trial);
    const previous = cues({ ...trial, phaseMeta: { ...trial.phaseMeta, label: before.phase, shortLabel: before.shortPhase },
      domain: { ...trial.domain, short: before.domain },
      patients: trial.patients.map(patient => ({ ...patient, condition: before.domain })) });
    return actual.map((value, metric) => value - previous[metric]);
  });
}

test('every reachable ward and N-back panel stays within the shortest original display at its tier and format', async () => {
  const { synthesizeTrial } = await load('case-decks');
  const { DIFFICULTY_TIERS } = await load('case-families');
  const { drawWardPanel, WARD_PANEL_SLOTS } = await load('clinical-evidence');
  const { formatWardCheck } = await load('clinical-board');
  const { WARD_RELATION_SHAPES } = await load('case-logic');
  const { wardClauseSets } = await import('./helpers/trauma-release-text.mjs');
  const { triadDeck } = await load('clinical-triads');
  const { PATIENTS, PATIENT_BY_ID } = await load('roster');
  const { renderClinicalDossier, renderNBackView } = await load('case-view');
  const { ClinicalNBackStream, NBACK_ENGINES, NBACK_CLASH_CAPABLE_IDS } = await load('nback-cases');
  const { createRng } = await load('case-layout');
  const errors = [];
  const roster = PATIENTS.map(p => p.name).sort((a, b) => [...b].length - [...a].length);
  assert.ok(roster.every(name => measure([name])[0] === 1), 'Sort roster lengths separately if names gain words');
  for (const { type, item, original, formIndex } of await currentForms()) {
    const id = '#' + type.number + ' form ' + formIndex;
    const floor = mode => original.floors[screenOrder.indexOf(mode)];
    const apply = (mode, upper) => check(errors, id + ' ' + mode + ' all-draw ceiling', upper, floor(mode));
    const whole = maximumWardData(item, 10, 4, drawWardPanel, WARD_PANEL_SLOTS);
    const wing3 = maximumWardData(item, 5, 3, drawWardPanel, WARD_PANEL_SLOTS);
    const wing5 = maximumWardData(item, 5, 5, drawWardPanel, WARD_PANEL_SLOTS);
    for (const tier of DIFFICULTY_TIERS) {
      const trial = synthesizeTrial({ seed: 137 + type.number, tierId: tier.id, pinnedReasoningType: type.id, formIndex });
      const data = trial.records.flatMap(rec => rec.shown.map(row => row.value));
      const names = trial.shortlist.map(pid => PATIENT_BY_ID[pid].name);
      for (const useShortlist of tier.rank <= 3 ? [false, true] : [false]) {
        const upper = dimensions.map(metric => {
          const cost = checks => measure(checks.flatMap(check => [check.symbol, check.text]))[metric];
          const sets = wardClauseSets({ formatWardCheck, WARD_RELATION_SHAPES, PATIENTS,
            cost:text => measure([text]) }, item, tier.disputed);
          const crossChecks = sets.reduce((a,b) => cost(a) >= cost(b) ? a : b);
          const out = container();
          renderClinicalDossier(out, { trial: {...trial, crossChecks}, selectedIds: [], useShortlist });
          const html = out.innerHTML;
          const active = wardLength(html)[metric];
          const readings = tier.rank < 3 ? whole[metric] : 2 * (tier.rank === 3 ? wing3 : wing5)[metric];
          const longerNames = useShortlist ? add(roster.slice(0, names.length), metric) - add(names, metric) : 0;
          // Swapping chart labels only permutes observations. The active flip
          // control is shorter by the same three characters as in the original.
          return active - add(data, metric) + readings + longerNames;
        });
        apply('ward-' + tier.rank + (useShortlist ? '-shortlist' : ''), upper);
      }
    }
    const maxTriad = [0, 0];
    for (const group of triadDeck(item)) for (const panels of group.choices.values()) for (const rows of panels) {
      for (const metric of dimensions) maxTriad[metric] = Math.max(maxTriad[metric], dataSize(rows, metric));
    }
    const stream = new ClinicalNBackStream(1, 137 + type.number);
    const live = stream.nextTrial({forcedReasoningId: type.id, formIndex});
    const memoryExpenses = memoryCueOverhead(live, original, renderNBackView);
    const formats = NBACK_CLASH_CAPABLE_IDS.includes(type.id) ? ['plain','agree','clash'] : ['plain'];
    for (const mode of formats) {
      const names = roster.slice(0, 3);
      const round = NBACK_ENGINES[type.id]({rng:createRng(555 + type.number), names, winIdx:0, formIndex,
        useHandoff:mode !== 'plain', allowClash:mode === 'clash'});
      const out = container();
      renderNBackView(out, {trial:{...live,...round}, answers:{verdict:null}});
      const active = nbackLength(out.innerHTML);
      const values = round.entries.flatMap(entry => entry.values);
      let extraName = round.excludedPatient;
      if (round.handoff) {
        // Orientation, order and fork/clash only rearrange these six endpoints.
        const keys = round.links.flat();
        const patients = keys.filter(Number.isInteger);
        assert.equal(patients.length, 1);
        assert.deepEqual(keys.filter(k => !Number.isInteger(k)).sort(), ['Note','Note','Page','Page','call']);
        extraName = names[patients[0]];
      }
      const upper = dimensions.map(m => active[m] - add(values, m) + maxTriad[m] +
        (extraName ? add([names[0]], m) - add([extraName], m) : 0));
      apply('nback-' + mode, upper);
      for (const expenses of memoryExpenses) {
        const combined = upper.map((length, metric) => length + expenses[metric]);
        check(errors, id + ' nback-' + mode + ' with memory cues', combined, floor('nback-' + mode));
      }
    }
  }
  assert.equal(errors.length, 0, errors.join('\n'));
});
