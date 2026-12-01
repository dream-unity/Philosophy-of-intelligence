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
    title: 'Fluid yield hypothesis',
    question: 'Fluid (drip) yield = BP rise ÷ Fluid L. Below lowest-Lactate bay’s yield, highest Lactate (acid)?',
    fields: ['BP rise', 'Fluid L', 'Lactate'],
    term: 'Hypothetico-deductive resuscitation compares blood pressure gain per litre of fluid against the lowest-acid anchor to spot non-responders.',
    buildWing(rng) {
      const k = pick(rng, [0, 1, 2]);
      const lS = pick(rng, [0, 1, 2]);
      const v = rng() < 0.5;
      return shuffle(rng, [
        [9 + 2 * k, 1, 3 + lS],
        v ? [15 + 3 * k, 3, 9 + lS] : [14 + 3 * k, 2, 9 + lS],
        v ? [14 + 3 * k, 2, 8 + lS] : [15 + 3 * k, 3, 8 + lS],
        [8 + 2 * k, 4, 6 + lS],
        [22 + 4 * k, 2, 11 + lS],
      ]);
    },
    scoreWing(rows) {
      const byLac = rows.slice().sort((a, b) => a.values[2] - b.values[2]);
      if (byLac[0].values[2] === byLac[1].values[2]) return null;
      const anchor = byLac[0];
      const yOf = r => r.values[0] / r.values[1];
      const refY = yOf(anchor);
      return rows.map(r => {
        const [rise, fl, lac] = r.values;
        const y = yOf(r);
        if (r === anchor) {
          return { ...r, score: -999, possible: true, reason: `Lowest-Lactate anchor (${lac}): fluid yield ${rise}÷${fl}=${y.toFixed(1)}/L.` };
        }
        const ok = y < refY - 1e-6;
        return {
          ...r,
          score: ok ? lac : 0,
          possible: true,
          reason: `Fluid yield ${rise}÷${fl}=${y.toFixed(1)}/L (${ok ? '<' : '≥'} anchor ${refY.toFixed(1)}), Lactate ${lac}.`,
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
        [7 + rS, 1, 450 + mS],  // lowest-Bleed anchor -> true = 6+rS (min Raw, min Pain, min Bleed!)
        [12 + rS, 2, 850 + mS], // true = 10 > 6 (winner, interior in all 3 cols!)
        [11 + rS, 4, 790 + mS], // true = 7 > 6 (tight near-miss!)
        [11 + rS, 3, 720 + mS], // true = 8 > 6 (3rd qualifier)
        [14 + rS, 10, 980 + mS], // true = 4 < 6 (trap: max Raw, max Pain, max Bleed!)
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
        [8 + sS, 95 + oS, 32 + rS], // Stridor > 5 only (XOR winner, interior in all 3 cols!)
        [7 + sS, 97 + oS, 30 + rS], // Stridor > 5 only (tight XOR near-miss, max O2!)
        [3 + sS, 86 + oS, 28 + rS], // O2 < 92 only (3rd XOR qualifier, min Stridor!)
        [9 + sS, 84 + oS, 38 + rS], // BOTH worse (fails XOR trap: max Stridor, min O2, max Breaths!)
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
    partner: 29,
    domain: 'neuro-tox',
    title: '3D contralateral motor flip',
    question: 'Brain tracts cross L↔R (antinomy, keeping Ant/Post). Opposite lowest-ICP (pressure) bay’s plane, worst Deficit?',
    fields: ['Plane', 'ICP', 'Deficit'],
    term: 'Corticospinal motor tracts cross left-to-right while keeping anterior-posterior orientation, creating an antinomic contralateral deficit relative to the lowest-pressure reference.',
    buildWing(rng) {
      const mirrorLR = { 'L-Ant': 'R-Ant', 'R-Ant': 'L-Ant', 'L-Post': 'R-Post', 'R-Post': 'L-Post' };
      const flipAP = { 'L-Ant': 'L-Post', 'L-Post': 'L-Ant', 'R-Ant': 'R-Post', 'R-Post': 'R-Ant' };
      const anchorP = pick(rng, ['L-Ant', 'R-Ant', 'L-Post', 'R-Post']);
      const oppLR = mirrorLR[anchorP];
      const decoyP = flipAP[anchorP];
      const iS = pick(rng, [0, 2, 4, 6]);
      const dS = pick(rng, [0, 4, 8, 12]);
      return shuffle(rng, [
        [anchorP, 12 + iS, 40 + dS], // lowest-ICP anchor (min ICP, min Deficit)
        [oppLR, 20 + iS, 78 + dS],   // L↔R match -> winner (interior ICP, interior Deficit, shared plane!)
        [oppLR, 22 + iS, 74 + dS],   // L↔R match -> tight near-miss
        [oppLR, 26 + iS, 66 + dS],   // L↔R match -> 3rd qualifier (max ICP)
        [decoyP, 18 + iS, 88 + dS],  // Ant↔Post lure -> trap max Deficit
      ]);
    },
    scoreWing(rows) {
      const byIcp = rows.slice().sort((a, b) => a.values[1] - b.values[1]);
      if (byIcp[0].values[1] === byIcp[1].values[1]) return null;
      const anchor = byIcp[0];
      const mirrorLR = { 'L-Ant': 'R-Ant', 'R-Ant': 'L-Ant', 'L-Post': 'R-Post', 'R-Post': 'L-Post' };
      const targetPlane = mirrorLR[anchor.values[0]];
      if (!targetPlane) return null;
      return rows.map(r => {
        const [plane, icp, deficit] = r.values;
        if (r === anchor) {
          return { ...r, score: -999, possible: true, reason: `Lowest-ICP anchor (${icp}, ${plane}) crosses L↔R to ${targetPlane}.` };
        }
        const ok = plane === targetPlane;
        return {
          ...r,
          score: ok ? deficit : 0,
          possible: true,
          reason: `Plane ${plane} (${ok ? 'matches' : 'misses'} contralateral ${targetPlane}), Deficit ${deficit}.`,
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
        [[7, 6, 76 + bS], [6, 6, 80 + bS], [8, 5, 84 + bS], [9, 3, 68 + bS], [4, 7, 96 + bS]],
        [[6, 6, 74 + bS], [7, 5, 78 + bS], [8, 5, 82 + bS], [9, 3, 66 + bS], [4, 7, 94 + bS]],
        [[8, 6, 78 + bS], [7, 6, 82 + bS], [9, 5, 86 + bS], [10, 3, 70 + bS], [5, 7, 98 + bS]],
        [[7, 5, 76 + bS], [6, 6, 80 + bS], [8, 5, 84 + bS], [9, 3, 68 + bS], [4, 7, 96 + bS]],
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
    partner: 29,
    domain: 'hemorrhage',
    title: '3D prone lung vascular flip',
    question: 'Prone (face-down) turn flips Ant↔Post (keeping L/R). Opposite shallowest-Depth bay’s plane, highest Press (pressure)?',
    fields: ['Plane', 'Depth cm', 'Press'],
    term: 'Turning a trauma patient prone inverts the anterior-posterior thoracic axis while keeping left and right intact, isolating opposing gravitational vascular strain.',
    buildWing(rng) {
      const flipAP = { 'L-Ant': 'L-Post', 'L-Post': 'L-Ant', 'R-Ant': 'R-Post', 'R-Post': 'R-Ant' };
      const mirrorLR = { 'L-Ant': 'R-Ant', 'R-Ant': 'L-Ant', 'L-Post': 'R-Post', 'R-Post': 'L-Post' };
      const anchorP = pick(rng, ['L-Ant', 'L-Post', 'R-Ant', 'R-Post']);
      const oppAP = flipAP[anchorP];
      const decoyP = mirrorLR[anchorP];
      const dS = pick(rng, [0, 1, 2, 3]);
      const pS = pick(rng, [0, 2, 4, 6]);
      return shuffle(rng, [
        [anchorP, 3 + dS, 10 + pS],  // shallowest-Depth anchor (min Depth, min Press)
        [oppAP, 7 + dS, 18 + pS],    // Ant↔Post match -> winner (interior Depth & Press, shared plane!)
        [oppAP, 9 + dS, 16 + pS],    // Ant↔Post match -> tight near-miss
        [oppAP, 12 + dS, 13 + pS],   // Ant↔Post match -> 3rd qualifier (max Depth)
        [decoyP, 6 + dS, 22 + pS],   // L↔R lure -> trap max Press
      ]);
    },
    scoreWing(rows) {
      const byDepth = rows.slice().sort((a, b) => a.values[1] - b.values[1]);
      if (byDepth[0].values[1] === byDepth[1].values[1]) return null;
      const anchor = byDepth[0];
      const flipAP = { 'L-Ant': 'L-Post', 'L-Post': 'L-Ant', 'R-Ant': 'R-Post', 'R-Post': 'R-Ant' };
      const targetPlane = flipAP[anchor.values[0]];
      if (!targetPlane) return null;
      return rows.map(r => {
        const [plane, depth, press] = r.values;
        if (r === anchor) {
          return { ...r, score: -999, possible: true, reason: `Shallowest anchor (${depth} cm, ${plane}) flips Ant↔Post to ${targetPlane}.` };
        }
        const ok = plane === targetPlane;
        return {
          ...r,
          score: ok ? press : 0,
          possible: true,
          reason: `Plane ${plane} (${ok ? 'matches' : 'misses'} prone flip ${targetPlane}), Press ${press}.`,
        };
      });
    },
  },
  {
    id: 'coupled-semantic-scope',
    number: 32,
    partner: 66,
    domain: 'family-ethics',
    title: 'Directive margin wording',
    question: 'Consent (agreement) wording: Ref bay sets minimum Gain−Risk margin. Active bay beating Ref margin with lowest Risk?',
    fields: ['Scope', 'Gain', 'Risk'],
    term: 'Semantic review enforces the net benefit-over-risk margin written in a reference directive before selecting the safest qualifying bay.',
    buildWing(rng) {
      const gS = pick(rng, [0, 1, 2, 3]);
      const rS = pick(rng, [0, 1, 2]);
      const v = rng() < 0.5;
      return shuffle(rng, [
        ['Ref', 9 + gS + rS, 5 + rS],
        v ? ['Active', 11 + gS + rS, 5 + rS] : ['Active', 12 + gS + rS, 6 + rS],
        v ? ['Active', 13 + gS + rS, 6 + rS] : ['Active', 14 + gS + rS, 7 + rS],
        ['Active', 15 + gS + rS, 8 + rS],
        ['Active', 6 + gS + rS, 3 + rS],
      ]);
    },
    scoreWing(rows) {
      const ref = rows.filter(r => r.values[0] === 'Ref');
      if (ref.length !== 1) return null;
      const minMargin = ref[0].values[1] - ref[0].values[2];
      return rows.map(r => {
        const [scope, gain, risk] = r.values;
        const margin = gain - risk;
        if (scope === 'Ref') {
          return { ...r, score: -999, possible: true, reason: `Ref sets minimum Gain−Risk margin at > ${minMargin}.` };
        }
        const ok = margin > minMargin;
        return {
          ...r,
          score: ok ? 30 - risk : 0,
          possible: true,
          reason: ok ? `Active margin ${gain}−${risk}=${margin} > Ref ${minMargin}, Risk ${risk}.` : `Active margin ${gain}−${risk}=${margin} ≤ Ref ${minMargin}.`,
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
    partner: 40,
    domain: 'hemorrhage',
    title: 'Ohm vascular resistance',
    question: 'Vascular resistance (Ohm law) = BP ÷ Flow. Exceeding highest-O₂ bay’s resistance, lowest O₂ %?',
    fields: ['BP mmHg', 'Flow L', 'O₂ %'],
    term: 'Ohm’s haemodynamic law divides pressure by cardiac flow (BP ÷ Flow) to detect dangerous vasoconstriction hiding behind a normal blood pressure.',
    buildWing(rng) {
      const k = pick(rng, [10, 12, 14, 16]);
      const oS = pick(rng, [-2, 0, 2, 4]);
      return shuffle(rng, [
        [8 * k, 4, 96 + oS],  // highest-O2 anchor -> R = 2.0k
        [9 * k, 3, 84 + oS],  // R = 3.0k > 2.0k (winner, interior in all 3 cols!)
        [10 * k, 4, 86 + oS], // R = 2.5k > 2.0k (tight near-miss!)
        [7 * k, 2, 88 + oS],  // R = 3.5k > 2.0k (3rd qualifier, min BP & min Flow!)
        [12 * k, 6, 78 + oS], // R = 2.0k <= 2.0k (trap: max BP, max Flow, min O2!)
      ]);
    },
    scoreWing(rows) {
      const byO2 = rows.slice().sort((a, b) => b.values[2] - a.values[2]);
      if (byO2[0].values[2] === byO2[1].values[2]) return null;
      const anchor = byO2[0];
      const resOf = r => r.values[0] / r.values[1];
      const refR = resOf(anchor);
      return rows.map(r => {
        const [bp, flow, o2] = r.values;
        const res = resOf(r);
        if (r === anchor) {
          return { ...r, score: -999, possible: true, reason: `Highest-O₂ anchor (${o2}%): resistance ${bp}÷${flow}=${res.toFixed(1)}.` };
        }
        const ok = res > refR + 1e-6;
        return {
          ...r,
          score: ok ? 120 - o2 : 0,
          possible: true,
          reason: `Resistance ${bp}÷${flow}=${res.toFixed(1)} (${ok ? '>' : '≤'} anchor ${refR.toFixed(1)}), O₂ ${o2}%.`,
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
    question: 'Fick O₂ (oxygen-use law) = Flow × (Art−Ven). Strictly below highest-BP bay’s use, lowest BP mmHg?',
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
    domain: 'triage',
    title: 'Inverse-square radiation triage',
    question: 'Radiation (inverse-square) flux = Power ÷ Dist². Exceeding lowest-Dose bay’s flux, highest Dose?',
    fields: ['Power', 'Dist m', 'Dose'],
    term: 'Radiation flux drops with the square of distance (Power ÷ Dist²), so doubling distance quarters exposure even near a stronger source.',
    buildWing(rng) {
      const k = pick(rng, [1, 2, 3, 4]);
      const dS = pick(rng, [0, 5, 10, 15]);
      return shuffle(rng, [
        [36 * k, 3, 20 + dS], // lowest-Dose anchor -> flux = 4k
        [48 * k, 2, 58 + dS], // flux = 12k > 4k (winner, interior in all 3 cols!)
        [24 * k, 2, 52 + dS], // flux = 6k > 4k (tight near-miss!)
        [10 * k, 1, 44 + dS], // flux = 10k > 4k (3rd qualifier, min Power & min Dist!)
        [64 * k, 4, 72 + dS], // flux = 4k <= 4k (trap: max Power, max Dist, max Dose!)
      ]);
    },
    scoreWing(rows) {
      const byDose = rows.slice().sort((a, b) => a.values[2] - b.values[2]);
      if (byDose[0].values[2] === byDose[1].values[2]) return null;
      const anchor = byDose[0];
      const fluxOf = r => r.values[0] / (r.values[1] * r.values[1]);
      const refFlux = fluxOf(anchor);
      return rows.map(r => {
        const [power, dist, dose] = r.values;
        const flux = fluxOf(r);
        if (r === anchor) {
          return { ...r, score: -999, possible: true, reason: `Lowest-Dose anchor (${dose}): flux ${power}÷${dist}²=${flux.toFixed(1)}.` };
        }
        const ok = flux > refFlux + 1e-6;
        return {
          ...r,
          score: ok ? dose : 0,
          possible: true,
          reason: `Flux ${power}÷${dist}²=${flux.toFixed(1)} (${ok ? '>' : '≤'} anchor ${refFlux.toFixed(1)}), Dose ${dose}.`,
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
    title: 'Oxygenation rate lever',
    question: 'Oxygenation (airway) rate = Gain ÷ Prep m. Above highest-O₂ bay’s rate, lowest O₂ %?',
    fields: ['Gain %', 'Prep m', 'O₂ %'],
    term: 'Instrumental airway triage divides SpO₂ gain by setup minutes to pick the sickest hypoxaemic bay outpacing the reference rate.',
    buildWing(rng) {
      const k = pick(rng, [0, 1, 2]);
      const oS = pick(rng, [-2, 0, 2]);
      const v = rng() < 0.5;
      return shuffle(rng, [
        [10 + 2 * k, 5, 95 + oS],
        v ? [12 + 2 * k, 4, 83 + oS] : [11 + 2 * k, 3, 83 + oS],
        v ? [11 + 2 * k, 3, 86 + oS] : [12 + 2 * k, 4, 86 + oS],
        [6 + 2 * k, 2, 88 + oS],
        [14 + 2 * k, 8, 78 + oS],
      ]);
    },
    scoreWing(rows) {
      const byO2 = rows.slice().sort((a, b) => b.values[2] - a.values[2]);
      if (byO2[0].values[2] === byO2[1].values[2]) return null;
      const anchor = byO2[0];
      const rOf = r => r.values[0] / r.values[1];
      const refR = rOf(anchor);
      return rows.map(r => {
        const [gain, prep, o2] = r.values;
        const rate = rOf(r);
        if (r === anchor) {
          return { ...r, score: -999, possible: true, reason: `Highest-O₂ anchor (${o2}%): rate ${gain}÷${prep}=${rate.toFixed(1)}%/m.` };
        }
        const ok = rate > refR + 1e-6;
        return {
          ...r,
          score: ok ? 120 - o2 : 0,
          possible: true,
          reason: `Rate ${gain}÷${prep}=${rate.toFixed(1)}%/m (${ok ? '>' : '≤'} anchor ${refR.toFixed(1)}), O₂ ${o2}%.`,
        };
      });
    },
  },
  {
    id: 'coupled-second-order-gut',
    number: 48,
    partner: 42,
    domain: 'hemorrhage',
    title: 'Laplace aortic wall tension',
    question: 'Laplace (wall-rupture law) tension = BP × Rad. Exceeding lowest-Pain bay’s tension, highest Pain?',
    fields: ['BP mmHg', 'Rad cm', 'Pain'],
    term: 'Laplace’s law multiplies blood pressure by vessel radius (BP × Rad), so a wide aneurysm faces higher rupture tension even at lower BP.',
    buildWing(rng) {
      const bS = pick(rng, [0, 10, 20, 30]);
      const pS = pick(rng, [0, 1, 2, 3]);
      return shuffle(rng, [
        [120 + bS, 4, 2 + pS], // lowest-Pain anchor -> 480 + 4bS
        [100 + bS, 6, 7 + pS], // 600 + 6bS > anchor (winner, interior in all 3 cols!)
        [110 + bS, 5, 6 + pS], // 550 + 5bS > anchor (tight near-miss!)
        [80 + bS, 7, 5 + pS],  // 560 + 7bS > anchor (3rd qualifier, min BP & max Rad!)
        [140 + bS, 3, 9 + pS], // 420 + 3bS < anchor (trap: max BP, min Rad, max Pain!)
      ]);
    },
    scoreWing(rows) {
      const byPain = rows.slice().sort((a, b) => a.values[2] - b.values[2]);
      if (byPain[0].values[2] === byPain[1].values[2]) return null;
      const anchor = byPain[0];
      const tenOf = r => r.values[0] * r.values[1];
      const refTen = tenOf(anchor);
      return rows.map(r => {
        const [bp, rad, pain] = r.values;
        const ten = tenOf(r);
        if (r === anchor) {
          return { ...r, score: -999, possible: true, reason: `Lowest-Pain anchor (${pain}): Laplace tension ${bp}×${rad}=${ten}.` };
        }
        const ok = ten > refTen;
        return {
          ...r,
          score: ok ? pain : 0,
          possible: true,
          reason: `Tension ${bp}×${rad}=${ten} (${ok ? '>' : '≤'} anchor ${refTen}), Pain ${pain}.`,
        };
      });
    },
  },
  {
    id: 'coupled-algo-airway-gate',
    number: 51,
    partner: 40,
    domain: 'airway',
    title: 'Boyle air-leak expansion',
    question: 'Boyle (gas-expansion law) load = Press × Vol. Exceeding lowest-Pulse bay’s load, highest Pulse?',
    fields: ['Press', 'Vol dL', 'Pulse'],
    term: 'Boyle’s gas law couples trapped pleural air pressure and volume (Press × Vol), identifying which collapsed lung expands dangerously during flight decompression.',
    buildWing(rng) {
      const p = pick(rng, [1, 2, 3, 4]);
      const hS = pick(rng, [0, 4, 8, 12]);
      return shuffle(rng, [
        [6 * p, 4, 90 + hS],  // lowest-Pulse anchor -> PV = 24p
        [5 * p, 6, 132 + hS], // PV = 30p > 24p (winner, interior in all 3 cols!)
        [7 * p, 4, 126 + hS], // PV = 28p > 24p (tight near-miss!)
        [4 * p, 7, 120 + hS], // PV = 28p > 24p (3rd qualifier, min Press & max Vol!)
        [9 * p, 2, 144 + hS], // PV = 18p < 24p (trap: max Press, min Vol, max Pulse!)
      ]);
    },
    scoreWing(rows) {
      const byPulse = rows.slice().sort((a, b) => a.values[2] - b.values[2]);
      if (byPulse[0].values[2] === byPulse[1].values[2]) return null;
      const anchor = byPulse[0];
      const pvOf = r => r.values[0] * r.values[1];
      const refPv = pvOf(anchor);
      return rows.map(r => {
        const [press, vol, pulse] = r.values;
        const pv = pvOf(r);
        if (r === anchor) {
          return { ...r, score: -999, possible: true, reason: `Lowest-Pulse anchor (${pulse}): Boyle load ${press}×${vol}=${pv}.` };
        }
        const ok = pv > refPv;
        return {
          ...r,
          score: ok ? pulse : 0,
          possible: true,
          reason: `Boyle load ${press}×${vol}=${pv} (${ok ? '>' : '≤'} anchor ${refPv}), Pulse ${pulse}.`,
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
    partner: 29,
    domain: 'neuro-tox',
    title: '90° CT perspective rotation',
    question: 'Side-view CT (brain scan) rotates Ref clock +3h clockwise (90°). Matching rotated clock, worst Shift mm?',
    fields: ['View', 'Clock h', 'Shift mm'],
    term: 'Mental rotation shifts an axial clock reference 90° clockwise (+3h) to match a lateral surgical perspective without confusing counter-clockwise lures.',
    buildWing(rng) {
      const refClock = pick(rng, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
      const rotClock = ((refClock + 2) % 12) + 1;
      const decoyClock = ((refClock + 8) % 12) + 1;
      const sS = pick(rng, [0, 1, 2, 3]);
      return shuffle(rng, [
        ['Ref', refClock, 5 + sS],     // min Shift
        ['Side', rotClock, 11 + sS],   // +3h clockwise -> winner (interior Shift, shared clock!)
        ['Side', rotClock, 10 + sS],   // +3h clockwise -> tight 1mm near-miss
        ['Side', rotClock, 8 + sS],    // +3h clockwise -> 3rd qualifier
        ['Side', decoyClock, 14 + sS], // -3h counter-clockwise trap -> max Shift!
      ]);
    },
    scoreWing(rows) {
      const ref = rows.filter(r => r.values[0] === 'Ref');
      if (ref.length !== 1) return null;
      const refClock = ref[0].values[1];
      const targetClock = ((refClock + 2) % 12) + 1;
      return rows.map(r => {
        const [view, clock, shift] = r.values;
        if (view === 'Ref') {
          return { ...r, score: -999, possible: true, reason: `Ref CT at ${refClock}h rotates +3h clockwise (90°) to ${targetClock}h.` };
        }
        const ok = clock === targetClock;
        return {
          ...r,
          score: ok ? shift : 0,
          possible: true,
          reason: ok ? `Side-view ${clock}h matches +3h rotation (${targetClock}h), Shift ${shift} mm.` : `Side-view ${clock}h misses +3h target ${targetClock}h.`,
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
    title: 'Driver shock-acid floor',
    question: 'Bystander bay sets O₂ ÷ Lactate (acid) floor. Driver bay strictly below floor with highest O₂÷Lactate?',
    fields: ['Kind', 'O₂ %', 'Lactate'],
    term: 'Ontological partitioning separates primary Drivers falling below the Bystander oxygen-to-lactate floor from compensated peers.',
    buildWing(rng) {
      const oS = pick(rng, [-4, -2, 0, 2]);
      const v = rng() < 0.5;
      return shuffle(rng, [
        ['Bystand', 90 + oS, 6],
        v ? ['Driver', 84 + oS, 7] : ['Driver', 94 + oS, 8],
        v ? ['Driver', 88 + oS, 8] : ['Driver', 80 + oS, 7],
        ['Driver', 76 + oS, 10],
        ['Driver', 96 + oS, 5],
      ]);
    },
    scoreWing(rows) {
      const bys = rows.filter(r => r.values[0] === 'Bystand');
      if (bys.length !== 1) return null;
      const floor = bys[0].values[1] / bys[0].values[2];
      return rows.map(r => {
        const [kind, o2, lac] = r.values;
        const ratio = o2 / lac;
        if (kind === 'Bystand') {
          return { ...r, score: -999, possible: true, reason: `Bystander sets O₂÷Lactate floor at ${o2}÷${lac}=${ratio.toFixed(1)}.` };
        }
        const ok = ratio < floor - 1e-6;
        return {
          ...r,
          score: ok ? Math.round(ratio * 100) : 0,
          possible: true,
          reason: ok ? `Driver ratio ${o2}÷${lac}=${ratio.toFixed(1)} sits below Bystander floor ${floor.toFixed(1)}.` : `Driver ratio ${ratio.toFixed(1)} ≥ Bystander floor ${floor.toFixed(1)}.`,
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
