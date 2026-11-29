'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const limits = require('./fixtures/trauma-clinical-limits.json');

// Reference tree 20754df, restored on main in 28e26dc. Each four-number row
// contains directive words, directive characters, full-item words, full-item
// characters. Ward has one row per tier. Take each minimum separately: 800
// original N-back draws/type (seed i+27, shuffled roster, rotating domain,
// winner i%3, clashes on even i); five original ward draws/type/tier (seeds
// 4585 + 71*i + type). Whitespace separates words. Characters are code points.
// Count the clinical question and evidence with one space between elements.
// Navigation, answer controls, game status and post-answer feedback sit outside
// the item. Signed readbacks and printed chart-dispute controls are evidence.
const WORDS = 0;
const CHARACTERS = 1;

function size(value, metric) {
  const text = String(value).trim();
  if (metric === CHARACTERS) return Array.from(text).length;
  return text ? text.split(/\s+/u).length : 0;
}

function longest(candidates, metric) {
  return candidates.reduce((best, item) => size(item, metric) > size(best, metric) ? item : best);
}

function within(parts, metric, cap, id) {
  const measured = size(parts.map(String).join(' '), metric);
  const unit = metric === WORDS ? 'words' : 'characters';
  assert.ok(measured <= cap, `${id}: ${measured} ${unit}, historical ceiling ${cap}`);
}

test('all N-back forms and complete briefs fit the historical text limits', async () => {
  const { clinicalForms } = await import('../trauma-medicine/clinical-forms.js');
  const { NBACK_CLASH_CAPABLE_IDS, NBACK_ENGINES } = await import('../trauma-medicine/nback-cases.js');
  const { REASONING_TYPE_LIST } = await import('../trauma-medicine/reasoning-types.js');
  const { PATIENTS } = await import('../trauma-medicine/roster.js');
  const { createRng } = await import('../trauma-medicine/case-layout.js');
  assert.equal(limits.length, REASONING_TYPE_LIST.length);
  for (const type of REASONING_TYPE_LIST) {
    for (const c of clinicalForms(type.number)) {
      const ceiling = limits[type.number-1];
      assert.equal(ceiling.type, type.number);
      const variants = [{allowClash:false, useHandoff:false}];
      if (NBACK_CLASH_CAPABLE_IDS.includes(type.id)) {
        variants.push({allowClash:false, useHandoff:true}, {allowClash:true, useHandoff:true});
      }
      for (const metric of [WORDS, CHARACTERS]) {
        const names = PATIENTS.map(p => p.name).sort((a,b) => size(b,metric)-size(a,metric)).slice(0,3);
        const longestName = names[0];
        const readings = c.values.map(options => longest(options,metric));
        for (const variant of variants) {
          const r = NBACK_ENGINES[type.id]({rng:createRng(42+type.number), names, formIndex:c.formIndex, winIdx:0, ...variant});
          const mode = r.handoff ? 'ordered handoff' : r.excludedPatient ? 'signed readback' : 'ordinary';
          const id = 'N-back #' + type.number + '/' + c.formIndex + ' ' + mode;
          within([r.directive],metric,ceiling.nback[metric],id+' directive');
          const text = [r.title, r.directive];
          if (r.excludedPatient) text.push('Handoff excluded '+longestName+'.');
          text.push('Patient', ...r.fields);
          if (r.handoff) text.push('Handoffs (Call = selected patient)');
          for (const row of r.entries) {
            text.push(row.label, ...readings);
            if (row.report) {
              // Replacing every name in the ordering clues with the longest one
              // bounds every assignment of this case to any three distinct people.
              const report = row.report.split(' ').map(w => names.includes(w) ? longestName : w).join(' ');
              text.push(report);
            }
          }
          within(text,metric,ceiling.nback[2+metric],id+' full item');
        }
      }
    }
  }
});

// Longest legal versions of the chart clauses. Compare with actual generated
// clauses too: edits to their wording should be caught even if this list lags.
const COUPLED_CLAUSES = [
  '= A and B have matching label status.',
  '≠ Exactly one of A and B was swapped.',
  '⇒ If A was swapped, then B was swapped.',
  'or A was swapped or B was swapped (possibly both).',
  'not both Cannot both hold: A was swapped, B was swapped.',
];

test('all ward forms and complete charts fit their own six historical tier limits', async () => {
  const { clinicalForms } = await import('../trauma-medicine/clinical-forms.js');
  const { synthesizeTrial } = await import('../trauma-medicine/case-decks.js');
  const { DIFFICULTY_TIERS } = await import('../trauma-medicine/case-families.js');
  const { REASONING_TYPE_LIST } = await import('../trauma-medicine/reasoning-types.js');
  const { PATIENT_BY_ID } = await import('../trauma-medicine/roster.js');
  for (const type of REASONING_TYPE_LIST) {
    for (const c of clinicalForms(type.number)) {
      for (const tier of DIFFICULTY_TIERS) {
        const cap = limits[type.number-1].ward[tier.rank-1];
        const trial = synthesizeTrial({seed:424242+type.number, tierId:tier.id, pinnedReasoningType:type.id, formIndex:c.formIndex});
        const brief = [trial.order,trial.detail];
        const id = 'ward #' + type.number + '/' + c.formIndex + ' ' + tier.id;
        for (const metric of [WORDS,CHARACTERS]) {
          within(brief,metric,cap[metric],id+' directive');
          const text = [trial.scenario.title,...brief];
          if (tier.rank <= 3) {
            const names = Object.values(PATIENT_BY_ID).map(p => p.name)
              .sort((a,b) => size(b,metric)-size(a,metric)).slice(0,trial.shortlist.length);
            text.push('Shortlist',names.join(' · '));
          }
          const readings = c.values.map(options => longest(options,metric));
          for (const rec of trial.records) {
            text.push(rec.shortLabel, rec.site, rec.label);
            for (const row of rec.shown) text.push(PATIENT_BY_ID[row.id].name, readings[rec.index%3]);
            if (rec.disputed) text.push('? Test Flip Labels disputed');
          }
          if (trial.crossChecks.length) {
            const clauses = trial.crossChecks.map(ch => ch.symbol + ' ' + ch.text);
            const known = tier.disputed === 1 ? ['= A and confirmed B have opposite label status.'] : COUPLED_CLAUSES;
            const worst = longest([...clauses,...known],metric);
            text.push('Cross-Checks', 'Flip disputed charts to check combinations');
            text.push(...Array(trial.crossChecks.length).fill('✓ ' + worst));
          }
          within(text,metric,cap[2+metric],id+' full item');
        }
      }
    }
  }
});
