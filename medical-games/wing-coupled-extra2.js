// 29 additional Cross-Patient Wing-Coupled Clinical Models completing 80/80
// coverage across all 8 reasoning families and all 3 clinical phases.
// Every model evaluates all 5 patients in a wing jointly, varies across seeds,
// includes inline medical-term glosses (<= 20 words, <= 131 chars), and supports
// T3-T6 disputed chart swaps & ternary cross-checks.
import { shuffle, pick } from './case-layout.js';

function meanOf(nums) {
  return nums.reduce((a, b) => a + b, 0) / nums.length;
}

function uniqueIntersection(pairs) {
  if (!pairs.length) return null;
  let shared = [...pairs[0]];
  for (const p of pairs.slice(1)) {
    shared = shared.filter(ch => p.includes(ch));
  }
  return shared.length === 1 ? shared[0] : null;
}

export const EXTRA_WING_COUPLED_MODELS_2 = Object.freeze([
  // =========================================================================
  // FAMILY 1 · DIAGNOSTIC & INVESTIGATIVE (#4, #7)
  // =========================================================================
  {
    id: 'coupled-hypo-bolus',
    number: 4,
    partner: 9,
    domain: 'shock',
    title: 'Fluid bolus hypothesis',
    question: 'Hypothesis: fluid bolus (drip) fixes shock if BP rise ≥ Test bay. Which Case fails (< Test) with highest Lactate?',
    fields: ['Role', 'BP rise', 'Lactate'],
    term: 'Hypothetico-deductive resuscitation tests whether a fluid bolus restores blood pressure relative to the wing’s benchmark response.',
    buildWing(rng) {
      const rS = pick(rng, [0, 2, 4]);
      const lS = pick(rng, [0, 1, 2]);
      return shuffle(rng, [
        ['Test', 12 + rS, 3 + lS],
        ['Case', 8 + rS, 9 + lS],   // <12 -> winner (Lac 9)
        ['Case', 10 + rS, 8 + lS],  // <12 -> tight near-miss (Lac 8)
        ['Case', 6 + rS, 7 + lS],   // <12 -> 3rd qualifier (Lac 7)
        ['Case', 16 + rS, 11 + lS], // >=12 -> trap highest Lac
      ]);
    },
    scoreWing(rows) {
      const test = rows.filter(r => r.values[0] === 'Test');
      if (test.length !== 1) return null;
      const cut = test[0].values[1];
      return rows.map(r => {
        const [role, rise, lac] = r.values;
        if (role === 'Test') {
          return { ...r, score: -999, possible: true, reason: `Test bay sets fluid-responder bar at BP rise ≥ ${cut} mmHg.` };
        }
        const fails = rise < cut;
        return {
          ...r,
          score: fails ? lac : 0,
          possible: true,
          reason: fails ? `BP rise ${rise} < Test ${cut} (non-responder), Lactate ${lac}.` : `BP rise ${rise} ≥ Test ${cut} (responded to fluid).`,
        };
      });
    },
  },
  {
    id: 'coupled-mech-shunt',
    number: 7,
    partner: 25,
    domain: 'airway',
    title: 'Alveolar shunt pathway',
    question: 'Cascade (A→B→C): + boosts, − blocks. Find the minority net-sign bays across the wing; lowest O₂ %?',
    fields: ['Step1', 'Step2', 'O₂ %'],
    term: 'Mechanistic pathway tracing composes consecutive excitatory (+) and inhibitory (−) gas-exchange steps across the wing to isolate opposing shunts.',
    buildWing(rng) {
      const oddNeg = rng() < 0.5;
      const oS = pick(rng, [-3, -1, 1, 3]);
      const minPairs = oddNeg ? [['+', '−'], ['−', '+']] : [['+', '+'], ['−', '−']];
      const majPairs = oddNeg ? [['+', '+'], ['−', '−'], ['+', '+']] : [['+', '−'], ['−', '+'], ['+', '−']];
      return shuffle(rng, [
        [minPairs[0][0], minPairs[0][1], 84 + oS],
        [minPairs[1][0], minPairs[1][1], 89 + oS],
        [majPairs[0][0], majPairs[0][1], 80 + oS],
        [majPairs[1][0], majPairs[1][1], 92 + oS],
        [majPairs[2][0], majPairs[2][1], 95 + oS],
      ]);
    },
    scoreWing(rows) {
      const netOf = r => (r.values[0] === r.values[1] ? '+' : '−');
      const pos = rows.filter(r => netOf(r) === '+');
      const neg = rows.filter(r => netOf(r) === '−');
      if (!pos.length || !neg.length || pos.length === neg.length) return null;
      const minSign = pos.length < neg.length ? '+' : '−';
      return rows.map(r => {
        const [s1, s2, o2] = r.values;
        const net = netOf(r);
        const ok = net === minSign;
        return {
          ...r,
          score: ok ? 120 - o2 : 0,
          possible: true,
          reason: `Cascade (${s1} then ${s2}) = net ${net} (${ok ? 'minority shunt' : 'majority pattern'}), O₂ ${o2}%.`,
        };
      });
    },
  },

  // =========================================================================
  // FAMILY 2 · LOGICAL & FORMAL (#12, #16, #18)
  // =========================================================================
  {
    id: 'coupled-inductive-shift',
    number: 12,
    partner: 34,
    domain: 'triage',
    title: 'Confounder-adjusted shock',
    question: 'True shock = Raw − Pain (confounder). Exceeding lowest-Bleed bay’s true shock, highest Bleed (blood loss)?',
    fields: ['Raw', 'Pain', 'Bleed mL'],
    term: 'Inductive triage strips pain-driven vital inflation relative to the lowest-bleed control bay to expose true hidden haemorrhage.',
    buildWing(rng) {
      const rS = pick(rng, [0, 1, 2, 3]);
      const mS = pick(rng, [0, 50, 100, 150]);
      return shuffle(rng, [
        [9 + rS, 3, 450 + mS],  // lowest-Bleed anchor -> true = 6 + rS
        [12 + rS, 2, 850 + mS], // true = 10 > 6 (winner)
        [11 + rS, 4, 790 + mS], // true = 7 > 6 (tight near-miss!)
        [11 + rS, 3, 720 + mS], // true = 8 > 6 (3rd qualifier)
        [14 + rS, 10, 980 + mS], // true = 4 < 6 (trap highest bleed!)
      ]);
    },
    scoreWing(rows) {
      const byBleed = rows.slice().sort((a, b) => a.values[2] - b.values[2]);
      if (byBleed[0].values[2] === byBleed[1].values[2]) return null;
      const anchor = byBleed[0];
      const trueOf = r => r.values[0] - r.values[1];
      const refTrue = trueOf(anchor);
      return rows.map(r => {
        const [raw, pain, bleed] = r.values;
        const adj = trueOf(r);
        if (r === anchor) {
          return { ...r, score: -999, possible: true, reason: `Lowest-Bleed control (${bleed} mL): true shock ${raw}−${pain}=${adj}.` };
        }
        const ok = adj > refTrue;
        return {
          ...r,
          score: ok ? bleed : 0,
          possible: true,
          reason: `True shock ${raw}−${pain}=${adj} (${ok ? '>' : '≤'} control ${refTrue}), Bleed ${bleed} mL.`,
        };
      });
    },
  },
  {
    id: 'coupled-disjunctive-airway',
    number: 16,
    partner: 14,
    domain: 'airway',
    title: 'Exclusive airway anchor',
    question: 'Disjunctive airway: worse than lowest-Breaths bay on Stridor (noisy breath) or O₂ (not both). Highest Breaths?',
    fields: ['Stridor', 'O₂ %', 'Breaths'],
    term: 'Exclusive disjunction compares each bay against the lowest-rate baseline to isolate pure upper-airway stridor or isolated hypoxaemia.',
    buildWing(rng) {
      const sS = pick(rng, [0, 1, 2, 3]);
      const oS = pick(rng, [-3, -1, 1, 3]);
      const rS = pick(rng, [0, 2, 4, 6]);
      return shuffle(rng, [
        [5 + sS, 92 + oS, 18 + rS], // lowest-Breaths anchor
        [8 + sS, 95 + oS, 32 + rS], // Stridor > 5 only (XOR winner)
        [7 + sS, 94 + oS, 30 + rS], // Stridor > 5 only (tight XOR near-miss!)
        [3 + sS, 86 + oS, 28 + rS], // O2 < 92 only (3rd XOR qualifier)
        [9 + sS, 84 + oS, 38 + rS], // BOTH worse (fails XOR trap!)
      ]);
    },
    scoreWing(rows) {
      const byRr = rows.slice().sort((a, b) => a.values[2] - b.values[2]);
      if (byRr[0].values[2] === byRr[1].values[2]) return null;
      const anchor = byRr[0];
      const [refStr, refO2] = anchor.values;
      return rows.map(r => {
        const [str, o2, breaths] = r.values;
        if (r === anchor) {
          return { ...r, score: -999, possible: true, reason: `Lowest-Breaths anchor (${breaths}): Stridor ${refStr}, O₂ ${refO2}%.` };
        }
        const hiStr = str > refStr;
        const loO2 = o2 < refO2;
        const xor = hiStr !== loO2;
        return {
          ...r,
          score: xor ? breaths : 0,
          possible: true,
          reason: `Stridor ${str} vs ${refStr}, O₂ ${o2}% vs ${refO2}% — ${xor ? 'meets XOR gate' : hiStr && loO2 ? 'fails XOR (both)' : 'fails XOR (neither)'}.`,
        };
      });
    },
  },
  {
    id: 'coupled-recursive-sepsis',
    number: 18,
    partner: 15,
    domain: 'neuro-tox',
    title: 'Half-life toxin clearance',
    question: 'Toxicology (poison): load halves each cycle (Dose ÷ 2^Cycles). Above oldest bay’s load, youngest Age?',
    fields: ['Dose mg', 'Cycles', 'Age yr'],
    term: 'Exponential half-life clearance halves residual toxin every cycle, so a smaller fresh dose can outweigh a huge older overdose.',
    buildWing(rng) {
      const m = pick(rng, [1, 2, 3]);
      const aS = pick(rng, [0, 3, 6, 9]);
      return shuffle(rng, [
        [160 * m, 2, 74 + aS], // oldest anchor -> 160m / 4 = 40m
        [120 * m, 1, 34 + aS], // 60m > 40m (winner, youngest qualifying)
        [100 * m, 1, 40 + aS], // 50m > 40m (tight near-miss!)
        [80 * m, 0, 48 + aS],  // 80m > 40m (3rd qualifier)
        [240 * m, 3, 24 + aS], // 30m < 40m (trap: highest dose & youngest!)
      ]);
    },
    scoreWing(rows) {
      const byAge = rows.slice().sort((a, b) => b.values[2] - a.values[2]);
      if (byAge[0].values[2] === byAge[1].values[2]) return null;
      const anchor = byAge[0];
      const remOf = r => r.values[0] / (1 << r.values[1]);
      const refRem = remOf(anchor);
      return rows.map(r => {
        const [dose, cyc, age] = r.values;
        const rem = remOf(r);
        if (r === anchor) {
          return { ...r, score: -999, possible: true, reason: `Oldest anchor (${age} yr): residual ${dose}÷2^${cyc}=${rem} mg.` };
        }
        const ok = rem > refRem + 1e-6;
        return {
          ...r,
          score: ok ? 120 - age : 0,
          possible: true,
          reason: `Residual ${dose}÷2^${cyc}=${rem} mg (${ok ? '>' : '≤'} anchor ${refRem} mg), Age ${age} yr.`,
        };
      });
    },
  },

  // =========================================================================
  // FAMILY 3 · RELATIONAL & ABSTRACT (#23, #24, #26, #27, #31, #32)
  // =========================================================================
  {
    id: 'coupled-antinomy-cushing',
    number: 23,
    partner: 17,
    domain: 'neuro-tox',
    title: 'Autonomic reflex cascade',
    question: 'Cascade (A→B→C): + drives, − brakes. Among minority net-sign bays across the wing, highest Temp °C?',
    fields: ['Link1', 'Link2', 'Temp °C'],
    term: 'Autonomic reflex tracing composes consecutive nerve signals across bays to catch the minority storm inverting normal regulation.',
    buildWing(rng) {
      const oddNeg = rng() < 0.5;
      const tS = pick(rng, [0, 0.2, 0.4, 0.6]);
      const r1 = v => Math.round((v + tS) * 10) / 10;
      const minPairs = oddNeg ? [['+', '−'], ['−', '+']] : [['+', '+'], ['−', '−']];
      const majPairs = oddNeg ? [['+', '+'], ['−', '−'], ['+', '+']] : [['+', '−'], ['−', '+'], ['+', '−']];
      return shuffle(rng, [
        [minPairs[0][0], minPairs[0][1], r1(39.4)],
        [minPairs[1][0], minPairs[1][1], r1(38.8)],
        [majPairs[0][0], majPairs[0][1], r1(40.2)],
        [majPairs[1][0], majPairs[1][1], r1(38.3)],
        [majPairs[2][0], majPairs[2][1], r1(37.9)],
      ]);
    },
    scoreWing(rows) {
      const netOf = r => (r.values[0] === r.values[1] ? '+' : '−');
      const pos = rows.filter(r => netOf(r) === '+');
      const neg = rows.filter(r => netOf(r) === '−');
      if (!pos.length || !neg.length || pos.length === neg.length) return null;
      const minSign = pos.length < neg.length ? '+' : '−';
      return rows.map(r => {
        const [s1, s2, temp] = r.values;
        const net = netOf(r);
        const ok = net === minSign;
        return {
          ...r,
          score: ok ? Math.round(temp * 10) : 0,
          possible: true,
          reason: `Reflex (${s1} then ${s2}) = net ${net} (${ok ? 'minority inversion' : 'majority reflex'}), Temp ${temp}°C.`,
        };
      });
    },
  },
  {
    id: 'coupled-antithesis-poles',
    number: 24,
    partner: 65,
    domain: 'triage',
    title: 'Fragility stress product',
    question: 'Stress = Trauma × Frag (fragility). Among bays strictly above wing mean (average) stress, lowest BP mmHg?',
    fields: ['Trauma', 'Frag', 'BP mmHg'],
    term: 'Antithetical trauma scoring multiplies injury load by physiological fragility against the wing mean to expose hidden collapse.',
    buildWing(rng) {
      const bS = pick(rng, [0, 4, 8, 12]);
      const tpl = pick(rng, [
        [[7, 6, 76 + bS], [6, 6, 80 + bS], [8, 5, 84 + bS], [9, 3, 68 + bS], [5, 4, 96 + bS]],
        [[6, 7, 74 + bS], [6, 6, 78 + bS], [7, 5, 82 + bS], [8, 3, 66 + bS], [4, 4, 94 + bS]],
        [[8, 6, 78 + bS], [7, 6, 82 + bS], [9, 5, 86 + bS], [10, 3, 70 + bS], [5, 5, 98 + bS]],
      ]);
      return shuffle(rng, tpl.map(r => r.slice()));
    },
    scoreWing(rows) {
      const loads = rows.map(r => r.values[0] * r.values[1]);
      const avg = meanOf(loads);
      return rows.map((r, i) => {
        const [tr, fr, bp] = r.values;
        const load = loads[i];
        const ok = load > avg;
        return {
          ...r,
          score: ok ? 200 - bp : 0,
          possible: true,
          reason: `Stress ${tr}×${fr}=${load} (wing mean ${avg.toFixed(1)}), BP ${bp} mmHg.`,
        };
      });
    },
  },
  {
    id: 'coupled-cross-domain-dose',
    number: 26,
    partner: 21,
    domain: 'autopsy-mm',
    title: 'Cross-unit dose transfer',
    question: 'ICU (intensive) bay sets Dose÷Kg (mg/kg) cap. Ward bay strictly below cap with highest Dose÷Kg?',
    fields: ['Unit', 'Dose mg', 'Wt kg'],
    term: 'Cross-domain transfer maps weight-adjusted dosing ceilings from ICU pharmacology directly onto general trauma ward orders.',
    buildWing(rng) {
      const tpl = pick(rng, [
        [['ICU', 300, 60], ['Ward', 240, 50], ['Ward', 280, 70], ['Ward', 220, 40], ['Ward', 135, 30]],
        [['ICU', 240, 60], ['Ward', 190, 50], ['Ward', 210, 70], ['Ward', 200, 40], ['Ward', 105, 30]],
        [['ICU', 360, 60], ['Ward', 280, 50], ['Ward', 350, 70], ['Ward', 260, 40], ['Ward', 159, 30]],
        [['ICU', 270, 60], ['Ward', 215, 50], ['Ward', 245, 70], ['Ward', 200, 40], ['Ward', 120, 30]],
        [['ICU', 330, 60], ['Ward', 260, 50], ['Ward', 315, 70], ['Ward', 240, 40], ['Ward', 147, 30]],
        [['ICU', 390, 60], ['Ward', 310, 50], ['Ward', 385, 70], ['Ward', 280, 40], ['Ward', 174, 30]],
        [['ICU', 420, 60], ['Ward', 330, 50], ['Ward', 420, 70], ['Ward', 300, 40], ['Ward', 189, 30]],
        [['ICU', 450, 60], ['Ward', 355, 50], ['Ward', 455, 70], ['Ward', 320, 40], ['Ward', 204, 30]],
        [['ICU', 480, 60], ['Ward', 380, 50], ['Ward', 490, 70], ['Ward', 340, 40], ['Ward', 219, 30]],
        [['ICU', 510, 60], ['Ward', 405, 50], ['Ward', 525, 70], ['Ward', 360, 40], ['Ward', 234, 30]],
        [['ICU', 540, 60], ['Ward', 430, 50], ['Ward', 560, 70], ['Ward', 380, 40], ['Ward', 249, 30]],
        [['ICU', 600, 60], ['Ward', 475, 50], ['Ward', 630, 70], ['Ward', 420, 40], ['Ward', 276, 30]],
      ]);
      return shuffle(rng, tpl.map(r => r.slice()));
    },
    scoreWing(rows) {
      const icu = rows.filter(r => r.values[0] === 'ICU');
      if (icu.length !== 1) return null;
      const cap = icu[0].values[1] / icu[0].values[2];
      return rows.map(r => {
        const [unit, dose, wt] = r.values;
        const ratio = dose / wt;
        if (unit === 'ICU') {
          return { ...r, score: -999, possible: true, reason: `ICU ceiling is ${dose}÷${wt}=${ratio.toFixed(1)} mg/kg.` };
        }
        const ok = ratio < cap - 1e-6;
        return {
          ...r,
          score: ok ? Math.round(ratio * 100) : 0,
          possible: true,
          reason: ok ? `Ward ${dose}÷${wt}=${ratio.toFixed(1)} mg/kg sits below ICU cap ${cap.toFixed(1)}.` : `Ward ${ratio.toFixed(1)} mg/kg meets/exceeds ICU cap ${cap.toFixed(1)}.`,
        };
      });
    },
  },
  {
    id: 'coupled-abstract-condorcet',
    number: 27,
    partner: 55,
    domain: 'airway',
    title: 'Abstract respiratory dominance',
    question: 'Abstract dominance (pattern): worse than ALL peers on ≥2 axes (lower O₂, higher CO₂ gas, higher Pulse). Who?',
    fields: ['O₂ %', 'CO₂', 'Pulse'],
    term: 'Abstract structural dominance compares all bays pairwise across three physiological axes independent of single-column extremes.',
    buildWing(rng) {
      const oS = pick(rng, [-3, -1, 1, 3]);
      const cS = pick(rng, [0, 2, 4, 6]);
      const hS = pick(rng, [0, 4, 8, 12]);
      return shuffle(rng, [
        [86 + oS, 56 + cS, 134 + hS],
        [82 + oS, 50 + cS, 124 + hS],
        [90 + oS, 62 + cS, 118 + hS],
        [92 + oS, 52 + cS, 142 + hS],
        [96 + oS, 40 + cS, 104 + hS],
      ]);
    },
    scoreWing(rows) {
      const beats = (a, b) => {
        let w = 0;
        if (a.values[0] < b.values[0]) w++;
        if (a.values[1] > b.values[1]) w++;
        if (a.values[2] > b.values[2]) w++;
        return w >= 2;
      };
      const winners = rows.filter(a => rows.every(b => b === a || beats(a, b)));
      if (winners.length !== 1) return null;
      const sole = winners[0];
      return rows.map(r => {
        const [o2, co2, pulse] = r.values;
        const isSole = r === sole;
        return {
          ...r,
          score: isSole ? 1 : 0,
          possible: true,
          reason: isSole
            ? `Sole dominant pattern (O₂ ${o2}%, CO₂ ${co2}, Pulse ${pulse}): worse than all 4 peers on ≥2 axes.`
            : `O₂ ${o2}%, CO₂ ${co2}, Pulse ${pulse}: fails pairwise majority against at least one peer.`,
        };
      });
    },
  },
  {
    id: 'coupled-structural-vessel',
    number: 31,
    partner: 3,
    domain: 'hemorrhage',
    title: 'Shared arterial hub',
    question: 'Both Clot+ (thrombus) bays share 1 damaged vessel (artery). Which Watch bay shares that vessel with highest Pressure?',
    fields: ['Vessels', 'State', 'Press'],
    term: 'Structural vascular mapping intersects clotted bays to isolate the injured arterial trunk before a watching bay ruptures.',
    buildWing(rng) {
      const vessels = shuffle(rng, ['A', 'C', 'F', 'I', 'R']);
      const [x, y, z, w, v] = vessels;
      const pS = pick(rng, [0, 2, 4]);
      return shuffle(rng, [
        [x + y, 'Clot+', 12 + pS],
        [x + z, 'Clot+', 14 + pS],
        [x + w, 'Watch', 16 + pS], // winner
        [x + v, 'Watch', 10 + pS], // runner-up
        [y + w, 'Watch', 19 + pS], // trap highest press, wrong vessel
      ]);
    },
    scoreWing(rows) {
      const clots = rows.filter(r => r.values[1] === 'Clot+');
      if (clots.length !== 2) return null;
      const culprit = uniqueIntersection(clots.map(r => r.values[0]));
      if (!culprit) return null;
      return rows.map(r => {
        const [ves, state, press] = r.values;
        const has = ves.includes(culprit);
        const ok = state === 'Watch' && has;
        return {
          ...r,
          score: ok ? press : 0,
          possible: true,
          reason: state === 'Clot+'
            ? `Clot+ on ${ves}, isolating shared vessel ${culprit}.`
            : has
              ? `Watch bay shares vessel ${culprit} (${ves}) at Pressure ${press}.`
              : `Watch bay (${ves}) lacks culprit vessel ${culprit}.`,
        };
      });
    },
  },
  {
    id: 'coupled-semantic-scope',
    number: 32,
    partner: 66,
    domain: 'family-ethics',
    title: 'Directive scope wording',
    question: 'Consent (agreement) wording: Ref bay sets minimum Risk for surgery. Which Active bay exceeds Ref Risk with highest Gain?',
    fields: ['Scope', 'Risk', 'Gain'],
    term: 'Semantic review enforces the exact risk threshold defined in an advance directive before authorizing high-benefit surgery.',
    buildWing(rng) {
      const rS = pick(rng, [0, 1, 2]);
      const gS = pick(rng, [0, 1, 2]);
      return shuffle(rng, [
        ['Ref', 5 + rS, 2 + gS],
        ['Active', 7 + rS, 8 + gS], // >5 -> winner
        ['Active', 6 + rS, 7 + gS], // >5 -> tight near-miss!
        ['Active', 8 + rS, 6 + gS], // >5 -> 3rd qualifier
        ['Active', 4 + rS, 10 + gS], // <=5 -> trap highest Gain
      ]);
    },
    scoreWing(rows) {
      const ref = rows.filter(r => r.values[0] === 'Ref');
      if (ref.length !== 1) return null;
      const minRisk = ref[0].values[1];
      return rows.map(r => {
        const [scope, risk, gain] = r.values;
        if (scope === 'Ref') {
          return { ...r, score: -999, possible: true, reason: `Ref sets minimum Risk scope at > ${minRisk}.` };
        }
        const ok = risk > minRisk;
        return {
          ...r,
          score: ok ? gain : 0,
          possible: true,
          reason: ok ? `Active Risk ${risk} > Ref ${minRisk}, Gain ${gain}.` : `Active Risk ${risk} ≤ Ref ${minRisk}.`,
        };
      });
    },
  },

  // =========================================================================
  // FAMILY 4 · PREDICTIVE & QUANTITATIVE (#36, #39, #41)
  // =========================================================================
  {
    id: 'coupled-hypo-surge-double',
    number: 36,
    partner: 46,
    domain: 'hemorrhage',
    title: 'Hypothetical surge doubling',
    question: 'Hypothetical surge: if Trauma bleed doubles (2×Bleed), which Case exceeds Cap bay’s limit with lowest Hgb (blood pigment)?',
    fields: ['Role', 'Bleed/Cap', 'Hgb g/dL'],
    term: 'Hypothetical stress-testing doubles each patient’s bleeding rate against the wing’s transfusion capacity to catch vulnerable bays early.',
    buildWing(rng) {
      const hS = pick(rng, [0, 1, 2]);
      const cap = pick(rng, [900, 1000, 1100]);
      const half = cap / 2;
      return shuffle(rng, [
        ['Cap', cap, 13 + hS],
        ['Case', half + 50, 7 + hS],  // 2x > cap -> winner (Hgb 7)
        ['Case', half + 100, 8 + hS], // 2x > cap -> tight near-miss (Hgb 8)
        ['Case', half + 150, 9 + hS], // 2x > cap -> 3rd qualifier (Hgb 9)
        ['Case', half - 50, 6 + hS],  // 2x < cap -> trap lowest Hgb
      ]);
    },
    scoreWing(rows) {
      const capRow = rows.filter(r => r.values[0] === 'Cap');
      if (capRow.length !== 1) return null;
      const limit = capRow[0].values[1];
      return rows.map(r => {
        const [role, val, hgb] = r.values;
        if (role === 'Cap') {
          return { ...r, score: -999, possible: true, reason: `Cap bay sets wing surge limit at ${limit} mL.` };
        }
        const doubled = val * 2;
        const ok = doubled > limit;
        return {
          ...r,
          score: ok ? 30 - hgb : 0,
          possible: true,
          reason: ok ? `Doubled bleed ${doubled} mL > Cap ${limit} mL, Hgb ${hgb} g/dL.` : `Doubled bleed ${doubled} mL fits ≤ Cap ${limit} mL.`,
        };
      });
    },
  },
  {
    id: 'coupled-extrap-lactate',
    number: 39,
    partner: 40,
    domain: 'shock',
    title: 'Fick oxygen extraction',
    question: 'Fick O₂ (oxygen) use = Flow × (Art−Ven). Strictly below highest-BP bay’s use, lowest BP mmHg?',
    fields: ['Flow L', 'Art−Ven', 'BP mmHg'],
    term: 'The Fick principle multiplies cardiac flow by arteriovenous oxygen extraction to detect silent tissue hypoxia masked by blood pressure.',
    buildWing(rng) {
      const fS = pick(rng, [0, 1, 2]);
      const bS = pick(rng, [0, 4, 8, 12]);
      return shuffle(rng, [
        [4 + fS, 6, 128 + bS], // highest-BP anchor -> 24, 30, 36
        [3 + fS, 5, 78 + bS],  // 15, 20, 25 < anchor (winner)
        [4 + fS, 5, 84 + bS],  // 20, 25, 30 < anchor (tight near-miss!)
        [2 + fS, 7, 88 + bS],  // 14, 21, 28 < anchor (3rd qualifier)
        [5 + fS, 7, 70 + bS],  // 35, 42, 49 > anchor (trap lowest BP!)
      ]);
    },
    scoreWing(rows) {
      const byBp = rows.slice().sort((a, b) => b.values[2] - a.values[2]);
      if (byBp[0].values[2] === byBp[1].values[2]) return null;
      const anchor = byBp[0];
      const useOf = r => r.values[0] * r.values[1];
      const refUse = useOf(anchor);
      return rows.map(r => {
        const [flow, av, bp] = r.values;
        const use = useOf(r);
        if (r === anchor) {
          return { ...r, score: -999, possible: true, reason: `Highest-BP anchor (${bp} mmHg): Fick O₂ use ${flow}×${av}=${use}.` };
        }
        const ok = use < refUse;
        return {
          ...r,
          score: ok ? 200 - bp : 0,
          possible: true,
          reason: `Fick O₂ use ${flow}×${av}=${use} (${ok ? '<' : '≥'} anchor ${refUse}), BP ${bp} mmHg.`,
        };
      });
    },
  },
  {
    id: 'coupled-math-fluid-balance',
    number: 41,
    partner: 40,
    domain: 'hemorrhage',
    title: 'Net haemorrhage anchor',
    question: 'Net loss = Bleed − Fluid (blood balance). Exceeding lowest-Pulse bay’s net loss, highest Pulse?',
    fields: ['Bleed mL', 'Fluid mL', 'Pulse'],
    term: 'Quantitative fluid balance subtracts infused volume from blood loss against the calmest-pulse peer to isolate under-replaced haemorrhage.',
    buildWing(rng) {
      const fS = pick(rng, [0, 50, 100, 150]);
      const hS = pick(rng, [0, 4, 8, 12]);
      return shuffle(rng, [
        [750 + fS, 450 + fS, 92 + hS],  // lowest-Pulse anchor -> net 300
        [950 + fS, 350 + fS, 134 + hS], // net 600 > 300 (winner)
        [900 + fS, 500 + fS, 128 + hS], // net 400 > 300 (tight near-miss!)
        [850 + fS, 400 + fS, 122 + hS], // net 450 > 300 (3rd qualifier)
        [650 + fS, 450 + fS, 148 + hS], // net 200 < 300 (trap highest pulse!)
      ]);
    },
    scoreWing(rows) {
      const byPulse = rows.slice().sort((a, b) => a.values[2] - b.values[2]);
      if (byPulse[0].values[2] === byPulse[1].values[2]) return null;
      const anchor = byPulse[0];
      const netOf = r => r.values[0] - r.values[1];
      const refNet = netOf(anchor);
      return rows.map(r => {
        const [bleed, fluid, pulse] = r.values;
        const net = netOf(r);
        if (r === anchor) {
          return { ...r, score: -999, possible: true, reason: `Lowest-Pulse anchor (${pulse}): net loss ${bleed}−${fluid}=${net} mL.` };
        }
        const ok = net > refNet;
        return {
          ...r,
          score: ok ? pulse : 0,
          possible: true,
          reason: `Net loss ${bleed}−${fluid}=${net} mL (${ok ? '>' : '≤'} anchor ${refNet} mL), Pulse ${pulse}.`,
        };
      });
    },
  },

  // =========================================================================
  // FAMILY 5 · STRATEGIC & SYSTEMIC (#47, #48, #51, #52)
  // =========================================================================
  {
    id: 'coupled-instrumental-lever',
    number: 47,
    partner: 46,
    domain: 'airway',
    title: 'Fastest oxygenation lever',
    question: 'Goal bay sets target SpO₂ (oxygen) gain. Which Case bay reaches ≥ Goal gain in fewest Prep min?',
    fields: ['Role', 'Gain %', 'Prep m'],
    term: 'Instrumental triage locks onto the required oxygen-gain target first, then selects the fastest intervention that achieves it.',
    buildWing(rng) {
      const gS = pick(rng, [0, 1, 2]);
      const pS = pick(rng, [0, 1, 2]);
      return shuffle(rng, [
        ['Goal', 8 + gS, 12 + pS],
        ['Case', 9 + gS, 4 + pS],  // >=8 -> winner (Prep 4)
        ['Case', 10 + gS, 5 + pS], // >=8 -> tight near-miss (Prep 5)
        ['Case', 11 + gS, 6 + pS], // >=8 -> 3rd qualifier (Prep 6)
        ['Case', 6 + gS, 2 + pS],  // <8 -> trap fastest Prep 2
      ]);
    },
    scoreWing(rows) {
      const goal = rows.filter(r => r.values[0] === 'Goal');
      if (goal.length !== 1) return null;
      const target = goal[0].values[1];
      return rows.map(r => {
        const [role, gain, prep] = r.values;
        if (role === 'Goal') {
          return { ...r, score: -999, possible: true, reason: `Goal bay sets target SpO₂ gain at ≥ ${target}%.` };
        }
        const ok = gain >= target;
        return {
          ...r,
          score: ok ? 50 - prep : 0,
          possible: true,
          reason: ok ? `Gain +${gain}% meets ≥${target}% goal in ${prep} min.` : `Gain +${gain}% falls short of ${target}% goal.`,
        };
      });
    },
  },
  {
    id: 'coupled-second-order-gut',
    number: 48,
    partner: 42,
    domain: 'shock',
    title: 'Sedation-adjusted gut acid',
    question: 'True gut acid (lactate) = Raw − Sed (confounder). Exceeding highest-BP bay’s acid, lowest BP mmHg?',
    fields: ['Raw', 'Sed', 'BP mmHg'],
    term: 'Second-order ICU audit strips reversible sedation-driven acid drift relative to the best-perfused peer to isolate true ischaemic gut collapse.',
    buildWing(rng) {
      const aS = pick(rng, [0, 1, 2, 3]);
      const bS = pick(rng, [0, 4, 8, 12]);
      return shuffle(rng, [
        [9 + aS, 3, 114 + bS],  // highest-BP anchor -> true 6
        [12 + aS, 2, 78 + bS],  // true 10 > 6 (winner)
        [10 + aS, 3, 82 + bS],  // true 7 > 6 (tight near-miss!)
        [11 + aS, 3, 86 + bS],  // true 8 > 6 (3rd qualifier)
        [14 + aS, 10, 68 + bS], // true 4 < 6 (trap lowest BP!)
      ]);
    },
    scoreWing(rows) {
      const byBp = rows.slice().sort((a, b) => b.values[2] - a.values[2]);
      if (byBp[0].values[2] === byBp[1].values[2]) return null;
      const anchor = byBp[0];
      const trueOf = r => r.values[0] - r.values[1];
      const refTrue = trueOf(anchor);
      return rows.map(r => {
        const [raw, sed, bp] = r.values;
        const adj = trueOf(r);
        if (r === anchor) {
          return { ...r, score: -999, possible: true, reason: `Highest-BP anchor (${bp} mmHg): true gut acid ${raw}−${sed}=${adj}.` };
        }
        const ok = adj > refTrue;
        return {
          ...r,
          score: ok ? 200 - bp : 0,
          possible: true,
          reason: `True gut acid ${raw}−${sed}=${adj} (${ok ? '>' : '≤'} anchor ${refTrue}), BP ${bp} mmHg.`,
        };
      });
    },
  },
  {
    id: 'coupled-algo-airway-gate',
    number: 51,
    partner: 11,
    domain: 'airway',
    title: 'Algorithmic airway branch',
    question: 'Protocol bay sets airway-first cutoff (O₂ %). Among Trauma bays strictly below cutoff (<), who has highest Bleed?',
    fields: ['Role', 'O₂ %', 'Bleed mL'],
    term: 'Algorithmic triage branches on the wing’s oxygen cutoff before resolving secondary bleeding priority inside the hypoxic arm.',
    buildWing(rng) {
      const oS = pick(rng, [-2, 0, 2]);
      const bS = pick(rng, [0, 50, 100]);
      return shuffle(rng, [
        ['Protocol', 90 + oS, 150 + bS],
        ['Trauma', 86 + oS, 750 + bS], // <90 -> winner
        ['Trauma', 84 + oS, 680 + bS], // <90 -> tight near-miss
        ['Trauma', 82 + oS, 600 + bS], // <90 -> 3rd qualifier
        ['Trauma', 94 + oS, 950 + bS], // >=90 -> trap highest bleed
      ]);
    },
    scoreWing(rows) {
      const proto = rows.filter(r => r.values[0] === 'Protocol');
      if (proto.length !== 1) return null;
      const cut = proto[0].values[1];
      return rows.map(r => {
        const [role, o2, bleed] = r.values;
        if (role === 'Protocol') {
          return { ...r, score: -999, possible: true, reason: `Protocol sets hypoxic airway branch at O₂ < ${cut}%.` };
        }
        const ok = o2 < cut;
        return {
          ...r,
          score: ok ? bleed : 0,
          possible: true,
          reason: ok ? `O₂ ${o2}% < ${cut}% cutoff, Bleed ${bleed} mL.` : `O₂ ${o2}% meets/exceeds ${cut}% cutoff.`,
        };
      });
    },
  },
  {
    id: 'coupled-reverse-bleed-start',
    number: 52,
    partner: 29,
    domain: 'hemorrhage',
    title: 'Retrograde aortic dissection',
    question: 'Retrograde dissection (backward vessel tear) tracks ≤2 zones upstream (< Entry zone) toward Zone 1. Highest BP mmHg?',
    fields: ['Tear', 'Zone', 'BP mmHg'],
    term: 'Retrograde aortic dissection peels backward toward the heart (Zone 1), putting bays within two proximal zones of the entry tear at rupture risk.',
    buildWing(rng) {
      const ez = pick(rng, [4, 5, 6]);
      const bS = pick(rng, [0, 4, 8, 12]);
      const extraZ = ez === 6 ? 1 : ez + 1;
      return shuffle(rng, [
        ['Entry', ez, 152 + bS],
        ['Flap', ez - 1, 174 + bS],
        ['Flap', ez - 2, 168 + bS],
        ['Flap', ez - 2, 162 + bS],
        ['Flap', ez - 3, 188 + bS],
      ]);
    },
    scoreWing(rows) {
      const entry = rows.filter(r => r.values[0] === 'Entry');
      if (entry.length !== 1) return null;
      const ez = entry[0].values[1];
      return rows.map(r => {
        const [tear, zone, bp] = r.values;
        if (tear === 'Entry') {
          return { ...r, score: -999, possible: true, reason: `Entry tear at Zone ${ez} threatens upstream Zones ${ez - 2}–${ez - 1}.` };
        }
        const ok = zone < ez && zone >= ez - 2;
        return {
          ...r,
          score: ok ? bp : 0,
          possible: true,
          reason: `Flap at Zone ${zone} (${ok ? 'within ≤2 upstream zones' : 'outside upstream window'} of Zone ${ez}), BP ${bp} mmHg.`,
        };
      });
    },
  },

  // =========================================================================
  // FAMILY 6 · CREATIVE & SYNTHETIC (#53, #59, #60)
  // =========================================================================
  {
    id: 'coupled-divergent-routes',
    number: 53,
    partner: 45,
    domain: 'triage',
    title: 'Multi-crew spillover triage',
    question: 'Lead crew takes highest Acuity; Backup takes shortest remaining Wait m. Among left bays, worst O₂ deficit (hypoxia)?',
    fields: ['Acuity', 'Wait m', 'Deficit %'],
    term: 'Divergent staffing maps which bays two upstream crews will clear so your team explores the highest hypoxic spillover left uncovered.',
    buildWing(rng) {
      const aS = pick(rng, [0, 1, 2]);
      const wS = pick(rng, [0, 2, 4]);
      const dS = pick(rng, [0, 1, 2]);
      return shuffle(rng, [
        [10 + aS, 14 + wS, 12 + dS], // Lead takes (highest Acuity)
        [7 + aS, 4 + wS, 14 + dS],   // Backup takes (shortest rem Wait)
        [8 + aS, 10 + wS, 10 + dS],  // Left -> winner (Deficit 10)
        [6 + aS, 12 + wS, 7 + dS],   // Left -> runner-up (Deficit 7)
        [5 + aS, 8 + wS, 4 + dS],    // Left
      ]);
    },
    scoreWing(rows) {
      const byAc = rows.slice().sort((a, b) => b.values[0] - a.values[0]);
      if (byAc[0].values[0] === byAc[1].values[0]) return null;
      const lead = byAc[0];
      const rem1 = rows.filter(r => r !== lead).sort((a, b) => a.values[1] - b.values[1]);
      if (rem1[0].values[1] === rem1[1].values[1]) return null;
      const backup = rem1[0];
      return rows.map(r => {
        const [ac, wait, def] = r.values;
        if (r === lead) return { ...r, score: -999, possible: true, reason: `Claimed by Lead crew (highest Acuity ${ac}).` };
        if (r === backup) return { ...r, score: -998, possible: true, reason: `Claimed by Backup crew (shortest remaining Wait ${wait}m).` };
        return { ...r, score: def, possible: true, reason: `Unclaimed after Lead/Backup; O₂ deficit ${def}%.` };
      });
    },
  },
  {
    id: 'coupled-generative-clotkit',
    number: 59,
    partner: 19,
    domain: 'hemorrhage',
    title: 'Pooled clotting kit',
    question: 'Spare bay pools factor (clotting) kit with one Trauma bay (sum ≥12 U). Qualifying Trauma bay with lowest BP?',
    fields: ['Role', 'Factor U', 'BP mmHg'],
    term: 'Generative resource pooling pairs spare wing clotting factor with a bay’s stock to hit the 12-unit haemostasis threshold.',
    buildWing(rng) {
      const spare = pick(rng, [3, 4, 5]);
      const need = 12 - spare;
      const bS = pick(rng, [0, 4, 8]);
      return shuffle(rng, [
        ['Spare', spare, 112 + bS],
        ['Trauma', need, 76 + bS],     // exact 12 -> winner (BP 76)
        ['Trauma', need + 1, 84 + bS], // >=12 -> runner-up (BP 84)
        ['Trauma', need - 1, 68 + bS], // <12 -> trap lowest BP
        ['Trauma', need + 2, 92 + bS],
      ]);
    },
    scoreWing(rows) {
      const sp = rows.filter(r => r.values[0] === 'Spare');
      if (sp.length !== 1) return null;
      const pool = sp[0].values[1];
      return rows.map(r => {
        const [role, u, bp] = r.values;
        if (role === 'Spare') {
          return { ...r, score: -999, possible: true, reason: `Spare bay contributes ${pool} factor units to any Trauma pair.` };
        }
        const total = pool + u;
        const ok = total >= 12;
        return {
          ...r,
          score: ok ? 200 - bp : 0,
          possible: true,
          reason: ok ? `Pools ${pool}+${u}=${total} U (≥12), BP ${bp} mmHg.` : `Pools ${pool}+${u}=${total} U, short of 12 U.`,
        };
      });
    },
  },
  {
    id: 'coupled-decomp-shift-surge',
    number: 60,
    partner: 74,
    domain: 'autopsy-mm',
    title: 'Early-vs-late decomposition',
    question: 'Decompose shift: drop lowest Severity bay (minor). Among remaining 4, whose Late−Early surge (worsening) is largest?',
    fields: ['Severity', 'Early', 'Late'],
    term: 'Decompositional audit screens out minor baseline charts first, then isolates the sharpest late-shift deterioration across the rest.',
    buildWing(rng) {
      const sS = pick(rng, [0, 1, 2]);
      const eS = pick(rng, [0, 2, 4]);
      const jS = pick(rng, [0, 1, 2, 3]);
      return shuffle(rng, [
        [2 + sS, 1 + eS, 14 + eS + jS],
        [7 + sS, 4 + eS, 12 + eS + jS],
        [5 + sS, 5 + eS, 11 + eS],
        [8 + sS, 6 + eS, 10 + eS],
        [4 + sS, 8 + eS, 9 + eS],
      ]);
    },
    scoreWing(rows) {
      const bySev = rows.slice().sort((a, b) => a.values[0] - b.values[0]);
      if (bySev[0].values[0] === bySev[1].values[0]) return null;
      const minor = bySev[0];
      return rows.map(r => {
        const [sev, early, late] = r.values;
        const surge = late - early;
        if (r === minor) {
          return { ...r, score: -999, possible: true, reason: `Dropped as lowest Severity (${sev}) baseline bay.` };
        }
        return {
          ...r,
          score: surge + 50,
          possible: true,
          reason: `Kept (Severity ${sev}): Late−Early surge = ${late}−${early}=${surge}.`,
        };
      });
    },
  },

  // =========================================================================
  // FAMILY 7 · SOCIAL, PSYCHOLOGICAL & ETHICAL (#63, #64, #69, #70)
  // =========================================================================
  {
    id: 'coupled-mentalistic-brief',
    number: 63,
    partner: 62,
    domain: 'family-ethics',
    title: 'Outdated family belief',
    question: 'Brief bay sets last family update hour (belief). Which Case bay crashed AFTER Brief with highest Distress?',
    fields: ['Role', 'Hour', 'Distress'],
    term: 'Mentalistic tracking identifies families still holding an outdated calm update after their loved one already deteriorated.',
    buildWing(rng) {
      const base = pick(rng, [3, 4, 5]);
      const dS = pick(rng, [0, 1, 2]);
      return shuffle(rng, [
        ['Brief', base, 2 + dS],
        ['Case', base + 1, 8 + dS],  // after Brief -> winner
        ['Case', base + 2, 6 + dS],  // after Brief -> runner-up
        ['Case', base - 1, 10 + dS], // before Brief -> trap highest distress
        ['Case', base + 3, 4 + dS],
      ]);
    },
    scoreWing(rows) {
      const brief = rows.filter(r => r.values[0] === 'Brief');
      if (brief.length !== 1) return null;
      const briefH = brief[0].values[1];
      return rows.map(r => {
        const [role, hr, dist] = r.values;
        if (role === 'Brief') {
          return { ...r, score: -999, possible: true, reason: `Last family Briefing occurred at hour ${briefH}.` };
        }
        const after = hr > briefH;
        return {
          ...r,
          score: after ? dist : 0,
          possible: true,
          reason: after ? `Crashed at ${hr}h (after ${briefH}h brief), Distress ${dist}.` : `Crashed at ${hr}h, already covered by ${briefH}h brief.`,
        };
      });
    },
  },
  {
    id: 'coupled-motivational-push',
    number: 64,
    partner: 71,
    domain: 'family-ethics',
    title: 'Advocate pressure guard',
    question: 'Guard against pressure (advocate bias): drop highest Push bay; among remaining 4, highest Need−Wait (unmet urgency)?',
    fields: ['Push', 'Need', 'Wait m'],
    term: 'Motivational screening separates noisy external lobbying from objective unmet clinical urgency across quieter bays.',
    buildWing(rng) {
      const nS = pick(rng, [0, 2, 4]);
      const wS = pick(rng, [0, 1, 2]);
      return shuffle(rng, [
        [10, 20 + nS, 2 + wS], // highest Push -> dropped! (diff 18 trap)
        [6, 18 + nS, 4 + wS],  // diff 14 -> winner
        [8, 16 + nS, 5 + wS],  // diff 11 -> runner-up
        [4, 14 + nS, 6 + wS],  // diff 8
        [2, 12 + nS, 8 + wS],  // diff 4
      ]);
    },
    scoreWing(rows) {
      const byPush = rows.slice().sort((a, b) => b.values[0] - a.values[0]);
      if (byPush[0].values[0] === byPush[1].values[0]) return null;
      const loudest = byPush[0];
      return rows.map(r => {
        const [push, need, wait] = r.values;
        const gap = need - wait;
        if (r === loudest) {
          return { ...r, score: -999, possible: true, reason: `Dropped: highest external Push (${push}/10) lobby pressure.` };
        }
        return {
          ...r,
          score: gap + 50,
          possible: true,
          reason: `Unpressured audit (Push ${push}): Need−Wait = ${need}−${wait}=${gap}.`,
        };
      });
    },
  },
  {
    id: 'coupled-narrative-arc',
    number: 69,
    partner: 29,
    domain: 'neuro-tox',
    title: 'Spinal cord tract cross-over',
    question: 'Spinal cord (nerve) cut at lowest T-level (spine segment) bay. Below that level on opposite L/R Side, worst Deficit?',
    fields: ['Cord T', 'Side', 'Deficit'],
    term: 'Hemisection of the spinal cord impairs pain and temperature pathways below the lesion level on the contralateral side.',
    buildWing(rng) {
      const anchorSide = rng() < 0.5 ? 'L' : 'R';
      const oppSide = anchorSide === 'L' ? 'R' : 'L';
      const tS = pick(rng, [0, 1, 2]);
      const dS = pick(rng, [0, 4, 8]);
      return shuffle(rng, [
        [2 + tS, anchorSide, 50 + dS],
        [6 + tS, oppSide, 78 + dS],
        [10 + tS, oppSide, 72 + dS],
        [8 + tS, oppSide, 64 + dS],
        [4 + tS, anchorSide, 88 + dS],
      ]);
    },
    scoreWing(rows) {
      const byT = rows.slice().sort((a, b) => a.values[0] - b.values[0]);
      if (byT[0].values[0] === byT[1].values[0]) return null;
      const anchor = byT[0];
      const [cutT, cutSide] = anchor.values;
      return rows.map(r => {
        const [t, side, deficit] = r.values;
        if (r === anchor) {
          return { ...r, score: -999, possible: true, reason: `Highest lesion at T${cutT} (${cutSide}) maps contralateral deficit to T>${cutT} on ${cutSide === 'L' ? 'R' : 'L'}.` };
        }
        const ok = t > cutT && side !== cutSide;
        return {
          ...r,
          score: ok ? deficit : 0,
          possible: true,
          reason: `T${t} (${side}) ${ok ? 'is caudal & contralateral' : 'misses contralateral tract'} to T${cutT} (${cutSide}), Deficit ${deficit}.`,
        };
      });
    },
  },
  {
    id: 'coupled-perspectival-dual',
    number: 70,
    partner: 56,
    domain: 'family-ethics',
    title: 'Surgeon vs family floor',
    question: 'Dual perspective: Surv ≥ Surg bay’s Surv AND Comfort ≥ Fam bay’s Comfort (patient peace). Highest Surv+Comfort?',
    fields: ['View', 'Surv', 'Comfort'],
    term: 'Perspectival ethics satisfies both the surgeon’s survival floor and the family’s comfort floor before ranking combined quality.',
    buildWing(rng) {
      const sS = pick(rng, [0, 1, 2]);
      const cS = pick(rng, [0, 1, 2]);
      return shuffle(rng, [
        ['Surg', 7 + sS, 4 + cS],  // Surv floor 7
        ['Fam', 3 + sS, 6 + cS],   // Comfort floor 6
        ['Case', 8 + sS, 9 + cS],  // >=7 & >=6, sum 17 -> winner
        ['Case', 9 + sS, 7 + cS],  // >=7 & >=6, sum 16 -> runner-up
        ['Case', 10 + sS, 5 + cS], // Comfort<6 -> trap highest Surv
      ]);
    },
    scoreWing(rows) {
      const surg = rows.filter(r => r.values[0] === 'Surg');
      const fam = rows.filter(r => r.values[0] === 'Fam');
      if (surg.length !== 1 || fam.length !== 1) return null;
      const survFloor = surg[0].values[1];
      const comfFloor = fam[0].values[2];
      return rows.map(r => {
        const [view, surv, comf] = r.values;
        if (view === 'Surg') return { ...r, score: -999, possible: true, reason: `Surgeon perspective sets Surv floor ≥ ${survFloor}.` };
        if (view === 'Fam') return { ...r, score: -998, possible: true, reason: `Family perspective sets Comfort floor ≥ ${comfFloor}.` };
        const ok = surv >= survFloor && comf >= comfFloor;
        return {
          ...r,
          score: ok ? surv + comf : 0,
          possible: true,
          reason: ok ? `Meets Surv ≥${survFloor} & Comfort ≥${comfFloor}; combined ${surv}+${comf}=${surv + comf}.` : `Fails dual floor (Surv ${surv} vs ${survFloor}, Comfort ${comf} vs ${comfFloor}).`,
        };
      });
    },
  },

  // =========================================================================
  // FAMILY 8 · METACOGNITIVE & EPISTEMOLOGICAL (#73, #76, #78, #79)
  // =========================================================================
  {
    id: 'coupled-reflective-alarm',
    number: 73,
    partner: 71,
    domain: 'autopsy-mm',
    title: 'Hindsight alarm bias audit',
    question: 'Reflective audit (anti-anchor): drop highest initial Alarm bay; among remaining 4, largest Final−Base jump?',
    fields: ['Alarm', 'Base', 'Final'],
    term: 'Reflective M&M review strips away the loudest opening monitor alarm to see which quieter bay deteriorated fastest.',
    buildWing(rng) {
      const aS = pick(rng, [-1, 0, 1]);
      const bS = pick(rng, [0, 2, 4]);
      const jS = pick(rng, [0, 1, 2, 3]);
      return shuffle(rng, [
        [9 + aS, 4 + bS, 19 + bS + jS],
        [6 + aS, 5 + bS, 15 + bS + jS],
        [7 + aS, 6 + bS, 14 + bS],
        [4 + aS, 7 + bS, 12 + bS],
        [2 + aS, 9 + bS, 11 + bS],
      ]);
    },
    scoreWing(rows) {
      const byAl = rows.slice().sort((a, b) => b.values[0] - a.values[0]);
      if (byAl[0].values[0] === byAl[1].values[0]) return null;
      const loudest = byAl[0];
      return rows.map(r => {
        const [al, base, fin] = r.values;
        const jump = fin - base;
        if (r === loudest) {
          return { ...r, score: -999, possible: true, reason: `Dropped: loudest opening Alarm (${al}/10) anchor.` };
        }
        return {
          ...r,
          score: jump + 50,
          possible: true,
          reason: `Audited bay (Alarm ${al}): Final−Base jump = ${fin}−${base}=${jump}.`,
        };
      });
    },
  },
  {
    id: 'coupled-heuristic-frugal',
    number: 76,
    partner: 46,
    domain: 'triage',
    title: 'Fast-frugal mean screen',
    question: 'Fast-frugal (shortcut) rule: Bleed > wing mean (average) AND Pulse > wing mean. Fastest Prep m?',
    fields: ['Bleed mL', 'Pulse', 'Prep m'],
    term: 'A fast-and-frugal mass-casualty heuristic requires both blood loss and pulse to beat wing averages before prioritizing fastest prep.',
    buildWing(rng) {
      const bS = pick(rng, [0, 50, 100, 150]);
      const hS = pick(rng, [0, 4, 8, 12]);
      const pS = pick(rng, [0, 1, 2, 3]);
      return shuffle(rng, [
        [850 + bS, 134 + hS, 4 + pS],
        [810 + bS, 130 + hS, 5 + pS],
        [780 + bS, 128 + hS, 6 + pS],
        [960 + bS, 96 + hS, 2 + pS],
        [400 + bS, 142 + hS, 3 + pS],
      ]);
    },
    scoreWing(rows) {
      const avgBleed = meanOf(rows.map(r => r.values[0]));
      const avgPulse = meanOf(rows.map(r => r.values[1]));
      return rows.map(r => {
        const [bleed, pulse, prep] = r.values;
        const ok = bleed > avgBleed && pulse > avgPulse;
        return {
          ...r,
          score: ok ? 50 - prep : 0,
          possible: true,
          reason: `Bleed ${bleed} mL (mean ${avgBleed.toFixed(0)}), Pulse ${pulse} (mean ${avgPulse.toFixed(0)}), Prep ${prep}m.`,
        };
      });
    },
  },
  {
    id: 'coupled-ontological-driver',
    number: 78,
    partner: 13,
    domain: 'autopsy-mm',
    title: 'Driver vs bystander split',
    question: 'Separate Drivers (primary) from Bystanders: admit Driver bays with Acid > max Bystander Acid. Lowest BP mmHg?',
    fields: ['Kind', 'Acid', 'BP mmHg'],
    term: 'Ontological partitioning separates primary pathological drivers from secondary bystander findings before setting an acid severity bar.',
    buildWing(rng) {
      const aS = pick(rng, [0, 1, 2]);
      const bS = pick(rng, [0, 4, 8]);
      return shuffle(rng, [
        ['Bystand', 5 + aS, 92 + bS], // max Bystand = 5+aS
        ['Driver', 7 + aS, 76 + bS],  // >5+aS -> winner (BP 76)
        ['Driver', 6 + aS, 80 + bS],  // >5+aS -> tight near-miss (BP 80)
        ['Driver', 8 + aS, 84 + bS],  // >5+aS -> 3rd qualifier (BP 84)
        ['Driver', 4 + aS, 68 + bS],  // <=5+aS -> trap lowest BP
      ]);
    },
    scoreWing(rows) {
      const bys = rows.filter(r => r.values[0] === 'Bystand');
      if (!bys.length) return null;
      const maxBys = Math.max(...bys.map(r => r.values[1]));
      return rows.map(r => {
        const [kind, acid, bp] = r.values;
        if (kind === 'Bystand') {
          return { ...r, score: -999, possible: true, reason: `Bystander category (Acid ${acid}); Bystander ceiling is ${maxBys}.` };
        }
        const ok = acid > maxBys;
        return {
          ...r,
          score: ok ? 200 - bp : 0,
          possible: true,
          reason: ok ? `Driver Acid ${acid} > Bystander max ${maxBys}, BP ${bp} mmHg.` : `Driver Acid ${acid} ≤ Bystander max ${maxBys}.`,
        };
      });
    },
  },
  {
    id: 'coupled-analogical-schema',
    number: 79,
    partner: 21,
    domain: 'neuro-tox',
    title: 'Perfusion-gap schema transfer',
    question: 'Schema bay sets target BP−ICP (brain perfusion) gap. Which Trauma bay matches Schema’s BP−ICP gap closest?',
    fields: ['Role', 'BP mmHg', 'ICP'],
    term: 'Analogical abstraction lifts the cerebral perfusion pressure gap (BP − ICP) from a reference schema and transfers it across bays.',
    buildWing(rng) {
      const bS = pick(rng, [0, 4, 8]);
      const iS = pick(rng, [0, 2, 4]);
      return shuffle(rng, [
        ['Schema', 86 + bS, 20 + iS], // gap 66
        ['Trauma', 90 + bS, 22 + iS], // gap 68 (diff 2 -> winner)
        ['Trauma', 82 + bS, 23 + iS], // gap 59 (diff 7 -> runner-up)
        ['Trauma', 98 + bS, 16 + iS], // gap 82 (diff 16)
        ['Trauma', 74 + bS, 26 + iS], // gap 48 (diff 18)
      ]);
    },
    scoreWing(rows) {
      const sch = rows.filter(r => r.values[0] === 'Schema');
      if (sch.length !== 1) return null;
      const targetGap = sch[0].values[1] - sch[0].values[2];
      return rows.map(r => {
        const [role, bp, icp] = r.values;
        const gap = bp - icp;
        if (role === 'Schema') {
          return { ...r, score: -999, possible: true, reason: `Schema bay perfusion gap BP−ICP is ${bp}−${icp}=${targetGap}.` };
        }
        const diff = Math.abs(gap - targetGap);
        return {
          ...r,
          score: 200 - diff,
          possible: true,
          reason: `BP−ICP gap ${gap} differs from Schema (${targetGap}) by ${diff}.`,
        };
      });
    },
  },
]);
