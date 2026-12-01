// 39 additional Cross-Patient Wing-Coupled Clinical Models spanning all 8 reasoning
// families and all 3 clinical phases (expanding WING_COUPLED_MODELS from 12 -> 51).
// Every model evaluates all 5 patients in a wing jointly, includes inline medical-term
// glosses (<= 20 words, <= 131 chars), and supports T3-T6 disputed chart swaps & cross-checks.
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

export const EXTRA_WING_COUPLED_MODELS = Object.freeze([
  // =========================================================================
  // FAMILY 1 · DIAGNOSTIC & INVESTIGATIVE (#1, #2, #6, #9, #10)
  // =========================================================================
  {
    id: 'coupled-shock-cluster',
    number: 1,
    partner: 40,
    domain: 'shock',
    title: 'Poiseuille vessel collapse',
    question: 'Poiseuille (vessel-flow law) = BP × Rad⁴. Below the lowest-BP bay’s flow, highest Lactate (acid)?',
    fields: ['Rad mm', 'BP mmHg', 'Lactate'],
    term: 'Poiseuille’s law scales vascular flow with radius to the fourth power (r⁴), so mild vessel narrowing collapses flow even when arterial BP looks higher.',
    buildWing(rng) {
      const s = pick(rng, [0, 4, 8, 12]);
      const lS = pick(rng, [0, 1, 2, 3]);
      return shuffle(rng, [
        [3, 64 + s, 5 + lS],   // lowest-BP anchor: flow = 81*(64+s) = 5184+
        [2, 76 + s, 9 + lS],   // Rad 2 -> flow 1216..1408 < anchor (winner)
        [1, 128 + s, 8 + lS],  // Rad 1 -> flow 128..140 < anchor (tight near-miss!)
        [1, 136 + s, 7 + lS],  // Rad 1 -> flow 136..148 < anchor (3rd qualifier)
        [3, 88 + s, 11 + lS],  // Rad 3 -> flow 7128+ > anchor (trap highest lactate)
      ]);
    },
    scoreWing(rows) {
      const byBp = rows.slice().sort((a, b) => a.values[1] - b.values[1]);
      if (byBp[0].values[1] === byBp[1].values[1]) return null;
      const anchor = byBp[0];
      const flowOf = r => r.values[1] * (r.values[0] ** 4);
      const refFlow = flowOf(anchor);
      return rows.map(r => {
        const [rad, bp, lac] = r.values;
        const flow = flowOf(r);
        if (r === anchor) {
          return { ...r, score: -999, possible: true, reason: `Lowest-BP anchor (${bp} mmHg, Rad ${rad}): Poiseuille flow = ${flow}.` };
        }
        const ok = flow < refFlow;
        return {
          ...r,
          score: ok ? lac : 0,
          possible: true,
          reason: `Flow ${bp}×${rad}⁴=${flow} (${ok ? '<' : '≥'} anchor ${refFlow}), Lactate ${lac}.`,
        };
      });
    },
  },
  {
    id: 'coupled-toxidrome-pair',
    number: 2,
    partner: 3,
    domain: 'neuro-tox',
    title: 'Shared poison syndrome',
    question: 'Every Arrest bay shares one toxidrome (poison sign). Which Watch bay shares it with lowest GCS (coma)?',
    fields: ['Signs', 'State', 'GCS'],
    term: 'A toxidrome is a cluster of poisoning signs. Comparing arrested bays abducts the shared poison before Watch bays decompensate.',
    buildWing(rng) {
      const codes = shuffle(rng, ['M', 'T', 'S', 'R', 'P']);
      const [x, y, z, w, v] = codes;
      const gS = pick(rng, [0, 1, 2]);
      const gcs = [5 + gS, 7 + gS, 9 + gS, 10 + gS, 12 + gS];
      return shuffle(rng, [
        [x + y, 'Arrest', gcs[2]],
        [x + z, 'Arrest', gcs[3]],
        [x + w, 'Watch', gcs[1]],
        [x + v, 'Watch', gcs[4]],
        [y + w, 'Watch', gcs[0]],
      ]);
    },
    scoreWing(rows) {
      const arrests = rows.filter(r => r.values[1] === 'Arrest');
      if (arrests.length !== 2) return null;
      const culprit = uniqueIntersection(arrests.map(r => r.values[0]));
      if (!culprit) return null;
      return rows.map(r => {
        const [signs, state, gcs] = r.values;
        const has = signs.includes(culprit);
        const score = state === 'Watch' && has ? 20 - gcs : 0;
        const reason = state === 'Arrest'
          ? `Arrested with signs ${signs}, isolating shared toxidrome ${culprit}.`
          : has
            ? `Watch bay shares culprit sign ${culprit} (${signs}) with GCS ${gcs}.`
            : `Watch bay (${signs}) lacks shared toxidrome ${culprit}.`;
        return { ...r, score, possible: true, reason };
      });
    },
  },
  {
    id: 'coupled-root-vector',
    number: 6,
    partner: 15,
    domain: 'autopsy-mm',
    title: 'Pump failure origin',
    question: 'Source bay marks pump failure hour (root cause). Which Post bay had largest BP drop (mmHg) AFTER failure?',
    fields: ['Role', 'Hour', 'BP drop'],
    term: 'Root-cause review anchors the upstream equipment failure hour so pre-existing drops are not misattributed to the pump fault.',
    buildWing(rng) {
      const base = pick(rng, [2, 3, 4, 5]);
      const gap = pick(rng, [1, 2]);
      const dS = pick(rng, [0, 4, 8, 12]);
      return shuffle(rng, [
        ['Source', base, 8 + dS],
        ['Post', base + gap, 34 + dS],
        ['Post', base + 2 * gap, 26 + dS],
        ['Post', base - 1, 44 + dS],
        ['Post', base + 3 * gap, 18 + dS],
      ]);
    },
    scoreWing(rows) {
      const src = rows.filter(r => r.values[0] === 'Source');
      if (src.length !== 1) return null;
      const startH = src[0].values[1];
      return rows.map(r => {
        const [role, hr, drop] = r.values;
        if (role === 'Source') {
          return { ...r, score: -999, possible: true, reason: `Source pump failed at hour ${startH}.` };
        }
        const after = hr > startH;
        return {
          ...r,
          score: after ? drop : 0,
          possible: true,
          reason: after
            ? `Dropped ${drop} mmHg at hour ${hr} (after failure hour ${startH}).`
            : `Dropped ${drop} mmHg at hour ${hr}, before pump failure (${startH}h).`,
        };
      });
    },
  },
  {
    id: 'coupled-sepsis-concordance',
    number: 9,
    partner: 40,
    domain: 'shock',
    title: 'Sepsis subgroup ratio',
    question: 'Sepsis (blood infection): Fever=Yes bay whose CRP (marker)÷WBC (cells) beats every Fever=No bay. Highest CRP?',
    fields: ['Fever', 'CRP', 'WBC'],
    term: 'Subgroup ratio dominance compares inflammatory marker-to-white-cell ratios across febrile and afebrile peers to prevent Simpson-style misreads.',
    buildWing(rng) {
      const w = pick(rng, [8, 10, 12]);
      const c = pick(rng, [0, 2, 4, 6]);
      return shuffle(rng, [
        ['No', 16 + c, w],
        ['Yes', 28 + c, w],
        ['Yes', 26 + c, w],
        ['Yes', 24 + c, w - 2],
        ['Yes', 32 + c, 2 * w + 4],
      ]);
    },
    scoreWing(rows) {
      const noBays = rows.filter(r => r.values[0] === 'No');
      const yesBays = rows.filter(r => r.values[0] === 'Yes');
      if (!noBays.length || !yesBays.length) return null;
      const maxNoRatio = Math.max(...noBays.map(r => r.values[1] / r.values[2]));
      return rows.map(r => {
        const [fever, crp, wbc] = r.values;
        const ratio = crp / wbc;
        if (fever !== 'Yes') {
          return { ...r, score: -999, possible: true, reason: `Fever=No benchmark bay: CRP÷WBC = ${crp}÷${wbc}=${ratio.toFixed(2)}.` };
        }
        const ok = ratio > maxNoRatio + 1e-6;
        return {
          ...r,
          score: ok ? crp : 0,
          possible: true,
          reason: `Fever=Yes, CRP÷WBC=${ratio.toFixed(2)} (${ok ? 'beats' : '≤'} max Fever=No ${maxNoRatio.toFixed(2)}), CRP ${crp}.`,
        };
      });
    },
  },
  {
    id: 'coupled-bayes-cluster',
    number: 10,
    partner: 33,
    domain: 'airway',
    title: 'Outbreak swab prior',
    question: 'Prior update: treat Pos (flu+) bay with O₂ below lowest Neg (flu−) bay. Highest Fever °C?',
    fields: ['Swab', 'O₂ %', 'Fever °C'],
    term: 'Comparing rapid-swab positive bays against the lowest oxygen reading among swab-negative controls isolates true hypoxic flu deterioration.',
    buildWing(rng) {
      const s = pick(rng, [-2, 0, 2, 4]);
      const tS = pick(rng, [0, 0.2, 0.4]);
      const r1 = v => Math.round((v + tS) * 10) / 10;
      return shuffle(rng, [
        ['Pos', 86 + s, r1(39.2)],
        ['Pos', 88 + s, r1(39.0)],
        ['Pos', 84 + s, r1(38.6)],
        ['Pos', 94 + s, r1(39.8)],
        ['Neg', 90 + s, r1(40.1)],
      ]);
    },
    scoreWing(rows) {
      const negs = rows.filter(r => r.values[0] === 'Neg');
      if (!negs.length) return null;
      const minNeg = Math.min(...negs.map(r => r.values[1]));
      return rows.map(r => {
        const [swab, o2, fever] = r.values;
        if (swab === 'Neg') {
          return { ...r, score: -999, possible: true, reason: `Neg control bay (O₂ ${o2}%); lowest Neg O₂ sets bar at < ${minNeg}%.` };
        }
        const ok = o2 < minNeg;
        return {
          ...r,
          score: ok ? Math.round(fever * 10) : 0,
          possible: true,
          reason: `Swab Pos, O₂ ${o2}% (lowest Neg ${minNeg}%), Fever ${fever}°C — ${ok ? 'qualifies for urgent antiviral/O₂' : 'above Neg floor'}.`,
        };
      });
    },
  },

  // =========================================================================
  // FAMILY 2 · LOGICAL & FORMAL (#11, #13, #14, #17, #19)
  // =========================================================================
  {
    id: 'coupled-deductive-protocol',
    number: 11,
    partner: 13,
    domain: 'triage',
    title: 'Shock index protocol',
    question: 'Shock index = Pulse ÷ BP. Exceeding lowest-Bleed bay’s index, highest Bleed (blood loss) mL?',
    fields: ['Pulse', 'BP mmHg', 'Bleed mL'],
    term: 'Deductive trauma rules compare each bay’s Shock Index (Pulse ÷ BP) against the lowest-bleed control bay to flag compensated shock.',
    buildWing(rng) {
      const k = pick(rng, [0, 6, 12]);
      const bS = pick(rng, [0, 50, 100, 150]);
      const v = rng() < 0.5;
      return shuffle(rng, [
        [100 + k, 100 + k, 350 + bS],
        v ? [128 + k, 86 + k, 800 + bS] : [134 + k, 92 + k, 800 + bS],
        v ? [136 + k, 94 + k, 720 + bS] : [122 + k, 84 + k, 720 + bS],
        [114 + k, 76 + k, 640 + bS],
        [142 + k, 146 + k, 960 + bS],
      ]);
    },
    scoreWing(rows) {
      const byBleed = rows.slice().sort((a, b) => a.values[2] - b.values[2]);
      if (byBleed[0].values[2] === byBleed[1].values[2]) return null;
      const anchor = byBleed[0];
      const idxOf = r => r.values[0] / r.values[1];
      const refIdx = idxOf(anchor);
      return rows.map(r => {
        const [pulse, bp, bleed] = r.values;
        const idx = idxOf(r);
        if (r === anchor) {
          return { ...r, score: -999, possible: true, reason: `Lowest-Bleed anchor (${bleed} mL): Shock Index ${pulse}÷${bp}=${idx.toFixed(2)}.` };
        }
        const ok = idx > refIdx + 1e-6;
        return {
          ...r,
          score: ok ? bleed : 0,
          possible: true,
          reason: `Shock Index ${pulse}÷${bp}=${idx.toFixed(2)} (${ok ? '>' : '≤'} anchor ${refIdx.toFixed(2)}), Bleed ${bleed} mL.`,
        };
      });
    },
  },
  {
    id: 'coupled-syllogism-overlap',
    number: 13,
    partner: 11,
    domain: 'triage',
    title: 'Red-under-Yellow perfusion',
    question: 'Yellow (delayed) bay sets O₂ × BP (perfusion) ceiling. Red (emergent) bay strictly below ceiling with highest O₂×BP?',
    fields: ['Tag', 'BP mmHg', 'O₂ %'],
    term: 'Syllogistic triage isolates emergent Red bays whose oxygen-pressure perfusion product (O₂ × BP) falls strictly below the delayed Yellow ceiling.',
    buildWing(rng) {
      const bS = pick(rng, [0, 4, 8]);
      const oS = pick(rng, [-2, 0, 2]);
      const v = rng() < 0.5;
      return shuffle(rng, [
        ['Yellow', 90 + bS, 90 + oS],
        v ? ['Red', 84 + bS, 94 + oS] : ['Red', 86 + bS, 92 + oS],
        v ? ['Red', 86 + bS, 88 + oS] : ['Red', 82 + bS, 93 + oS],
        ['Red', 68 + bS, 98 + oS],
        ['Red', 104 + bS, 84 + oS],
      ]);
    },
    scoreWing(rows) {
      const yellows = rows.filter(r => r.values[0] === 'Yellow');
      if (yellows.length !== 1) return null;
      const cap = yellows[0].values[1] * yellows[0].values[2];
      return rows.map(r => {
        const [tag, bp, o2] = r.values;
        const perf = bp * o2;
        if (tag === 'Yellow') {
          return { ...r, score: -999, possible: true, reason: `Yellow bay sets O₂×BP ceiling at ${bp}×${o2}=${cap}.` };
        }
        const ok = perf < cap;
        return {
          ...r,
          score: ok ? perf : 0,
          possible: true,
          reason: ok ? `Red perfusion ${bp}×${o2}=${perf} sits below Yellow cap ${cap}.` : `Red perfusion ${bp}×${o2}=${perf} ≥ Yellow cap ${cap}.`,
        };
      });
    },
  },
  {
    id: 'coupled-conditional-branch',
    number: 14,
    partner: 51,
    domain: 'hemorrhage',
    title: 'Weight-adjusted bleed rate',
    question: 'Blood loss rate = Bleed ÷ Wt (kg). Exceeding highest-Hgb bay’s rate, lowest Hgb (blood pigment)?',
    fields: ['Bleed mL', 'Wt kg', 'Hgb g/dL'],
    term: 'Normalising haemorrhage volume by body weight (mL/kg) exposes smaller patients losing a higher fraction of circulating blood volume.',
    buildWing(rng) {
      const k = pick(rng, [0, 1, 2]);
      const hS = pick(rng, [0, 1, 2]);
      const v = rng() < 0.5;
      return shuffle(rng, [
        [720 + 80 * k, 80, 13 + hS],
        v ? [840 + 70 * k, 70, 8 + hS] : [780 + 60 * k, 60, 8 + hS],
        v ? [750 + 60 * k, 60, 9 + hS] : [840 + 70 * k, 70, 9 + hS],
        [550 + 50 * k, 50, 10 + hS],
        [880 + 100 * k, 100, 6 + hS],
      ]);
    },
    scoreWing(rows) {
      const byHgb = rows.slice().sort((a, b) => b.values[2] - a.values[2]);
      if (byHgb[0].values[2] === byHgb[1].values[2]) return null;
      const anchor = byHgb[0];
      const rateOf = r => r.values[0] / r.values[1];
      const refRate = rateOf(anchor);
      return rows.map(r => {
        const [bleed, wt, hgb] = r.values;
        const rate = rateOf(r);
        if (r === anchor) {
          return { ...r, score: -999, possible: true, reason: `Highest-Hgb anchor (${hgb} g/dL): loss rate ${bleed}÷${wt}=${rate.toFixed(1)} mL/kg.` };
        }
        const ok = rate > refRate + 1e-6;
        return {
          ...r,
          score: ok ? 30 - hgb : 0,
          possible: true,
          reason: `Loss rate ${bleed}÷${wt}=${rate.toFixed(1)} mL/kg (${ok ? '>' : '≤'} anchor ${refRate.toFixed(1)}), Hgb ${hgb} g/dL.`,
        };
      });
    },
  },
  {
    id: 'coupled-contradiction-chart',
    number: 17,
    partner: 72,
    domain: 'autopsy-mm',
    title: 'Baseline offset clash',
    question: 'Index bay’s Lab−Scan sets wing baseline offset (drift). Which Case bay contradicts that offset most?',
    fields: ['Role', 'Lab', 'Scan'],
    term: 'Comparing each bay’s Lab-versus-Scan difference against the wing’s baseline reference exposes the sharpest chart contradiction.',
    buildWing(rng) {
      const s = pick(rng, [0, 2, 4, 6]);
      const e1 = pick(rng, [2, 3, 4]);
      const e2 = pick(rng, [0, 1, 2]);
      return shuffle(rng, [
        ['Index', 12 + s, 16 + s],           // refDiff = -4
        ['Case', 18 + s + e1, 11 + s],       // diff = +7+e1, dev = 11+e1 (winner, interior in Lab & Scan!)
        ['Case', 9 + s, 21 + s + e2],        // diff = -12-e2, dev = 8+e2 (runner-up)
        ['Case', 6 + s, 10 + s],             // diff = -4, dev = 0 (min Lab & min Scan trap!)
        ['Case', 23 + s + e1, 25 + s],       // diff = -2+e1, dev = 2+e1 (max Lab & max Scan!)
      ]);
    },
    scoreWing(rows) {
      const idx = rows.filter(r => r.values[0] === 'Index');
      if (idx.length !== 1) return null;
      const refDiff = idx[0].values[1] - idx[0].values[2];
      return rows.map(r => {
        const [role, lab, scan] = r.values;
        const diff = lab - scan;
        if (role === 'Index') {
          return { ...r, score: -999, possible: true, reason: `Index baseline Lab−Scan offset is ${refDiff >= 0 ? '+' : ''}${refDiff}.` };
        }
        const dev = Math.abs(diff - refDiff);
        return {
          ...r,
          score: dev + 1,
          possible: true,
          reason: `Lab−Scan is ${diff >= 0 ? '+' : ''}${diff}, contradicting Index offset (${refDiff >= 0 ? '+' : ''}${refDiff}) by ${dev}.`,
        };
      });
    },
  },
  {
    id: 'coupled-combo-blood-kit',
    number: 19,
    partner: 46,
    domain: 'hemorrhage',
    title: 'Pooled plasma pair',
    question: 'Reserve pools plasma (clot fluid) with a Trauma bay (sum ≥10 U). Qualifying bay with lowest Hgb (blood pigment)?',
    fields: ['Role', 'Units', 'Hgb g/dL'],
    term: 'Combinatorial pooling checks whether the wing’s reserve plasma combines with a bay’s ready units to hit the 10-unit resuscitation threshold.',
    buildWing(rng) {
      const pool = pick(rng, [2, 3, 4]);
      const need = 10 - pool;
      const hs = pick(rng, [0, 1, 2, 3]);
      return shuffle(rng, [
        ['Reserve', pool, 13 + hs],
        ['Trauma', need, 7 + hs],
        ['Trauma', need + 1, 8 + hs],
        ['Trauma', need - 1, 6 + hs],
        ['Trauma', need + 2, 9 + hs],
      ]);
    },
    scoreWing(rows) {
      const res = rows.filter(r => r.values[0] === 'Reserve');
      if (res.length !== 1) return null;
      const pool = res[0].values[1];
      return rows.map(r => {
        const [role, units, hgb] = r.values;
        if (role === 'Reserve') {
          return { ...r, score: -999, possible: true, reason: `Reserve bay contributes ${pool} plasma units to any Trauma pair.` };
        }
        const total = pool + units;
        const ok = total >= 10;
        return {
          ...r,
          score: ok ? 30 - hgb : 0,
          possible: true,
          reason: ok ? `Pools ${pool}+${units}=${total} U (≥10) with Hgb ${hgb} g/dL.` : `Pools ${pool}+${units}=${total} U, short of 10 U.`,
        };
      });
    },
  },

  // =========================================================================
  // FAMILY 3 · RELATIONAL & ABSTRACT (#21, #22, #25, #28, #29, #30)
  // =========================================================================
  {
    id: 'coupled-analogy-ratio',
    number: 21,
    partner: 40,
    domain: 'shock',
    title: 'Shock gap analogy',
    question: 'Model bay sets target Pulse−BP gap (shock analogy). Which Trauma bay’s Pulse−BP gap matches Model’s closest?',
    fields: ['Role', 'Pulse', 'BP mmHg'],
    term: 'Structural analogy transfers the pulse-minus-blood-pressure tension from a known Model bay onto unfamiliar Trauma bays.',
    buildWing(rng) {
      const s = pick(rng, [0, 4, 8, 12]);
      const gap = pick(rng, [36, 40, 44]);
      const err = pick(rng, [1, 2, 3]);
      return shuffle(rng, [
        ['Model', 80 + s + gap, 80 + s],
        ['Trauma', 88 + s + gap + err, 88 + s], // diff = err (winner, interior in Pulse & BP!)
        ['Trauma', 76 + s + gap - 6, 76 + s],   // diff = 6 (runner-up)
        ['Trauma', 96 + s + gap + 14, 96 + s],  // diff = 14 (max Pulse & max BP trap!)
        ['Trauma', 72 + s + gap - 12, 72 + s],  // diff = 12 (min Pulse & min BP!)
      ]);
    },
    scoreWing(rows) {
      const mod = rows.filter(r => r.values[0] === 'Model');
      if (mod.length !== 1) return null;
      const targetGap = mod[0].values[1] - mod[0].values[2];
      return rows.map(r => {
        const [role, pulse, bp] = r.values;
        const gap = pulse - bp;
        if (role === 'Model') {
          return { ...r, score: -999, possible: true, reason: `Model bay Pulse−BP gap is ${pulse}−${bp}=${targetGap}.` };
        }
        const diff = Math.abs(gap - targetGap);
        return {
          ...r,
          score: 200 - diff,
          possible: true,
          reason: `Pulse−BP gap ${gap} differs from Model (${targetGap}) by ${diff}.`,
        };
      });
    },
  },
  {
    id: 'coupled-anomaly-median',
    number: 22,
    partner: 29,
    domain: 'neuro-tox',
    title: 'Axial CT mirror-plane',
    question: 'Axial CT (brain scan) mirrors across 12–6. On opposite side to Ref clock, worst Shift mm?',
    fields: ['Role', 'Scan h', 'Shift mm'],
    term: 'Axial CT imaging flips left and right across the 12-to-6 midline; mental reflection maps a contralateral bleed to the opposite clock hemifield.',
    buildWing(rng) {
      const leftRef = rng() < 0.5;
      const refClock = leftRef ? pick(rng, [2, 3, 4]) : pick(rng, [8, 9, 10]);
      const s = pick(rng, [0, 1, 2, 3]);
      const oppClocks = leftRef ? [8, 9, 10] : [2, 3, 4];
      const sameClock = leftRef ? pick(rng, [1, 5]) : pick(rng, [7, 11]);
      return shuffle(rng, [
        ['Ref', refClock, 9 + s],
        ['Case', oppClocks[1], 11 + s], // middle opposite clock -> strictly interior in Scan h & Shift mm!
        ['Case', oppClocks[0], 10 + s],
        ['Case', oppClocks[2], 8 + s],
        ['Case', sameClock, 14 + s],
      ]);
    },
    scoreWing(rows) {
      const refs = rows.filter(r => r.values[0] === 'Ref');
      if (refs.length !== 1) return null;
      const refClock = refs[0].values[1];
      if (refClock === 6 || refClock === 12) return null;
      const wantHigh = refClock < 6;
      return rows.map(r => {
        const [role, clock, shift] = r.values;
        if (role === 'Ref') {
          return { ...r, score: -999, possible: true, reason: `Ref scan at ${refClock}h sets mirror side to ${wantHigh ? '7–11h' : '1–5h'}.` };
        }
        const ok = wantHigh ? (clock > 6 && clock < 12) : (clock > 0 && clock < 6);
        return {
          ...r,
          score: ok ? shift : 0,
          possible: true,
          reason: `Clock ${clock}h is ${ok ? 'opposite' : 'same side as'} Ref ${refClock}h, Shift ${shift} mm.`,
        };
      });
    },
  },
  {
    id: 'coupled-higher-order-gap',
    number: 25,
    partner: 29,
    domain: 'airway',
    title: '3D bronchoscope inversion',
    question: '3D airway scope (bronchoscope): opposite shallowest bay in both L↔R and Ant↔Post (front/back). Lowest O₂ %?',
    fields: ['Plane', 'Depth cm', 'O₂ %'],
    term: 'Three-dimensional bronchial orientation maps left-right and anterior-posterior planes simultaneously relative to the shallowest airway anchor.',
    buildWing(rng) {
      const quads = [
        ['L-Ant', 'R-Post', 'L-Post', 'R-Ant'],
        ['R-Ant', 'L-Post', 'R-Post', 'L-Ant'],
        ['L-Post', 'R-Ant', 'L-Ant', 'R-Post'],
        ['R-Post', 'L-Ant', 'R-Ant', 'L-Post'],
      ];
      const [anchorP, oppP, sameSideP, sameFBP] = pick(rng, quads);
      const dS = pick(rng, [0, 1, 2]);
      const oS = pick(rng, [-2, 0, 2]);
      return shuffle(rng, [
        [anchorP, 3 + dS, 93 + oS],
        [oppP, 7 + dS, 84 + oS],
        [oppP, 9 + dS, 86 + oS],
        [oppP, 11 + dS, 88 + oS],
        [sameSideP, 5 + dS, 79 + oS],
      ]);
    },
    scoreWing(rows) {
      const byDepth = rows.slice().sort((a, b) => a.values[1] - b.values[1]);
      if (byDepth[0].values[1] === byDepth[1].values[1]) return null;
      const anchor = byDepth[0];
      const oppMap = { 'L-Ant': 'R-Post', 'R-Post': 'L-Ant', 'R-Ant': 'L-Post', 'L-Post': 'R-Ant' };
      const targetPlane = oppMap[anchor.values[0]];
      if (!targetPlane) return null;
      return rows.map(r => {
        const [plane, depth, o2] = r.values;
        if (r === anchor) {
          return { ...r, score: -999, possible: true, reason: `Shallowest anchor at ${depth} cm (${plane}) targets diagonal opposite ${targetPlane}.` };
        }
        const ok = plane === targetPlane;
        return {
          ...r,
          score: ok ? 100 - o2 : 0,
          possible: true,
          reason: `Plane ${plane} (${ok ? 'matches' : 'misses'} opposite ${targetPlane}), O₂ ${o2}%.`,
        };
      });
    },
  },
  {
    id: 'coupled-hierarchy-chain',
    number: 28,
    partner: 15,
    domain: 'triage',
    title: 'Priority tier margin',
    question: 'Within the wing’s top active Triage tier (1 highest, 3 lowest), who has tightest margin (Crash − Prep m)?',
    fields: ['Tier', 'Crash m', 'Prep m'],
    term: 'Hierarchical triage locks onto the highest active priority tier before sorting patients by remaining survival margin.',
    buildWing(rng) {
      const s = pick(rng, [0, 2, 4]);
      const mW = pick(rng, [2, 3, 4]);
      const tShift = pick(rng, [0, 1]);
      return shuffle(rng, [
        [1 + tShift, 10 + s + mW, 10 + s],      // margin mW (winner, interior in Crash & Prep!)
        [1 + tShift, 9 + s + mW + 1, 9 + s],    // margin mW+1 (tight runner-up)
        [1 + tShift, 12 + s + mW + 2, 12 + s],  // margin mW+2 (3rd qualifier)
        [2 + tShift, 9 + s, 8 + s],             // margin 1, Tier 2 trap (MIN Crash & MIN Prep!)
        [3 + tShift, 19 + s, 14 + s],           // margin 5, Tier 3 (MAX Crash & MAX Prep!)
      ]);
    },
    scoreWing(rows) {
      const topTier = Math.min(...rows.map(r => r.values[0]));
      return rows.map(r => {
        const [tier, crash, prep] = r.values;
        const margin = crash - prep;
        const ok = tier === topTier && margin >= 0;
        return {
          ...r,
          score: ok ? 100 - margin : 0,
          possible: true,
          reason: tier === topTier
            ? `Top active Tier ${tier}: margin ${crash}−${prep}=${margin} min.`
            : `Tier ${tier} is subordinated to active Tier ${topTier} bays.`,
        };
      });
    },
  },
  {
    id: 'coupled-spatial-contagion',
    number: 29,
    partner: 58,
    domain: 'airway',
    title: 'Aerosol bay exposure',
    question: 'Cough bay (aerosol source) exposes adjacent Bay #s (±1). Which exposed Watch bay has lowest O₂ %?',
    fields: ['Role', 'Bay #', 'O₂ %'],
    term: 'Spatial triage maps physical bay adjacency around an infectious aerosol source before prioritising hypoxic neighbours.',
    buildWing(rng) {
      const center = pick(rng, [2, 3, 4]);
      const oS = pick(rng, [-3, -1, 1, 3]);
      const gap = pick(rng, [0, 1, 2]);
      const others = [1, 2, 3, 4, 5].filter(b => b !== center);
      const adj = others.filter(b => Math.abs(b - center) === 1);
      const far = others.filter(b => Math.abs(b - center) > 1);
      return shuffle(rng, [
        ['Cough', center, 96 + oS],
        ['Watch', adj[0], 86 + oS - gap],
        ['Watch', adj[0], 88 + oS],
        ['Watch', adj[1], 91 + oS],
        ['Watch', far[0], 80 + oS - gap],
      ]);
    },
    scoreWing(rows) {
      const cough = rows.filter(r => r.values[0] === 'Cough');
      if (cough.length !== 1) return null;
      const srcBay = cough[0].values[1];
      return rows.map(r => {
        const [role, bay, o2] = r.values;
        if (role === 'Cough') {
          return { ...r, score: -999, possible: true, reason: `Cough source at Bay #${srcBay} exposes bays ±1.` };
        }
        const exposed = Math.abs(bay - srcBay) === 1;
        return {
          ...r,
          score: exposed ? 120 - o2 : 0,
          possible: true,
          reason: exposed ? `Bay #${bay} is adjacent to Cough Bay #${srcBay}, O₂ ${o2}%.` : `Bay #${bay} is not adjacent to Bay #${srcBay}.`,
        };
      });
    },
  },
  {
    id: 'coupled-temporal-window',
    number: 30,
    partner: 15,
    domain: 'neuro-tox',
    title: 'Stroke urgency rate',
    question: 'Stroke (brain-clot) urgency = NIH ÷ Hour. Above lowest-BP bay’s urgency, highest BP mmHg?',
    fields: ['NIH score', 'Hour', 'BP mmHg'],
    term: 'Dividing NIH stroke severity by elapsed arrival hours isolates rapidly progressing strokes outpacing the lowest-pressure reference.',
    buildWing(rng) {
      const k = pick(rng, [0, 1, 2]);
      const bS = pick(rng, [0, 6, 12]);
      const v = rng() < 0.5;
      return shuffle(rng, [
        [15 + 5 * k, 5, 118 + bS],
        v ? [18 + 4 * k, 4, 174 + bS] : [16 + 3 * k, 3, 174 + bS],
        v ? [16 + 3 * k, 3, 162 + bS] : [18 + 4 * k, 4, 162 + bS],
        [10 + 2 * k, 2, 148 + bS],
        [21 + 6 * k, 7, 188 + bS],
      ]);
    },
    scoreWing(rows) {
      const byBp = rows.slice().sort((a, b) => a.values[2] - b.values[2]);
      if (byBp[0].values[2] === byBp[1].values[2]) return null;
      const anchor = byBp[0];
      const urgOf = r => r.values[0] / r.values[1];
      const refUrg = urgOf(anchor);
      return rows.map(r => {
        const [nih, hr, bp] = r.values;
        const urg = urgOf(r);
        if (r === anchor) {
          return { ...r, score: -999, possible: true, reason: `Lowest-BP anchor (${bp} mmHg): urgency ${nih}÷${hr}=${urg.toFixed(1)}/h.` };
        }
        const ok = urg > refUrg + 1e-6;
        return {
          ...r,
          score: ok ? bp : 0,
          possible: true,
          reason: `Urgency ${nih}÷${hr}=${urg.toFixed(1)}/h (${ok ? '>' : '≤'} anchor ${refUrg.toFixed(1)}), BP ${bp} mmHg.`,
        };
      });
    },
  },

  // =========================================================================
  // FAMILY 4 · PREDICTIVE & QUANTITATIVE (#33, #35, #37, #38, #40)
  // =========================================================================
  {
    id: 'coupled-prob-outbreak',
    number: 33,
    partner: 10,
    domain: 'hemorrhage',
    title: 'Clot-risk ceiling',
    question: 'Control bay sets anticoagulation (blood-thinner) cap (Base × Mult). Which Patient stays strictly below cap with highest score?',
    fields: ['Role', 'Base', 'Mult×'],
    term: 'Multiplying baseline risk by a clinical multiplier estimates clotting odds relative to the wing’s safe treatment ceiling.',
    buildWing(rng) {
      const tpl = pick(rng, [
        [['Control', 5, 3], ['Patient', 7, 2], ['Patient', 4, 3], ['Patient', 8, 2], ['Patient', 3, 3]],
        [['Control', 6, 3], ['Patient', 8, 2], ['Patient', 5, 3], ['Patient', 9, 2], ['Patient', 4, 3]],
        [['Control', 7, 3], ['Patient', 10, 2], ['Patient', 6, 3], ['Patient', 11, 2], ['Patient', 5, 3]],
        [['Control', 8, 3], ['Patient', 11, 2], ['Patient', 7, 3], ['Patient', 12, 2], ['Patient', 6, 3]],
        [['Control', 9, 3], ['Patient', 13, 2], ['Patient', 8, 3], ['Patient', 14, 2], ['Patient', 7, 3]],
        [['Control', 4, 4], ['Patient', 5, 3], ['Patient', 7, 2], ['Patient', 6, 3], ['Patient', 3, 4]],
        [['Control', 5, 4], ['Patient', 6, 3], ['Patient', 8, 2], ['Patient', 7, 3], ['Patient', 3, 4]],
        [['Control', 6, 4], ['Patient', 7, 3], ['Patient', 10, 2], ['Patient', 8, 3], ['Patient', 4, 4]],
        [['Control', 7, 4], ['Patient', 9, 3], ['Patient', 12, 2], ['Patient', 10, 3], ['Patient', 5, 4]],
        [['Control', 8, 4], ['Patient', 10, 3], ['Patient', 14, 2], ['Patient', 11, 3], ['Patient', 6, 4]],
        [['Control', 4, 5], ['Patient', 6, 3], ['Patient', 4, 4], ['Patient', 7, 3], ['Patient', 3, 5]],
        [['Control', 5, 5], ['Patient', 8, 3], ['Patient', 5, 4], ['Patient', 9, 3], ['Patient', 3, 5]],
        [['Control', 6, 5], ['Patient', 9, 3], ['Patient', 6, 4], ['Patient', 10, 3], ['Patient', 4, 5]],
      ]);
      return shuffle(rng, tpl.map(r => r.slice()));
    },
    scoreWing(rows) {
      const ctrl = rows.filter(r => r.values[0] === 'Control');
      if (ctrl.length !== 1) return null;
      const cap = ctrl[0].values[1] * ctrl[0].values[2];
      return rows.map(r => {
        const [role, base, mult] = r.values;
        const val = base * mult;
        if (role === 'Control') {
          return { ...r, score: -999, possible: true, reason: `Control sets cap at ${base}×${mult}=${cap}.` };
        }
        const ok = val < cap;
        return {
          ...r,
          score: ok ? val : 0,
          possible: true,
          reason: ok ? `Score ${base}×${mult}=${val} stays strictly below cap ${cap}.` : `Score ${base}×${mult}=${val} reaches/exceeds cap ${cap}.`,
        };
      });
    },
  },
  {
    id: 'coupled-counterfactual-blood',
    number: 35,
    partner: 43,
    domain: 'hemorrhage',
    title: 'Platelet reserve pool',
    question: 'Wing has 8 platelet (clot cell) units; Bleed-1 draws first. Which Wait bay fits remaining units with lowest Plt?',
    fields: ['Role', 'Need U', 'Plt k'],
    term: 'Counterfactual allocation subtracts the first bleeding bay’s platelet draw to reveal which waiting bay still fits the pool.',
    buildWing(rng) {
      const take = pick(rng, [2, 3]);
      const left = 8 - take;
      const ps = pick(rng, [0, 2, 4, 6]);
      return shuffle(rng, [
        ['Bleed-1', take, 45 + ps],
        ['Wait', left, 22 + ps],
        ['Wait', left - 1, 30 + ps],
        ['Wait', left + 1, 14 + ps],
        ['Wait', take === 2 ? 4 : 2, 38 + ps],
      ]);
    },
    scoreWing(rows) {
      const first = rows.filter(r => r.values[0] === 'Bleed-1');
      if (first.length !== 1) return null;
      const left = 8 - first[0].values[1];
      if (left <= 0) return null;
      return rows.map(r => {
        const [role, need, plt] = r.values;
        if (role === 'Bleed-1') {
          return { ...r, score: -999, possible: true, reason: `Bleed-1 takes ${need} of 8 platelet units, leaving ${left} U.` };
        }
        const ok = need <= left;
        return {
          ...r,
          score: ok ? 100 - plt : 0,
          possible: true,
          reason: ok ? `Needs ${need} U (≤${left} left) with Plt ${plt}k.` : `Needs ${need} U, exceeding ${left} remaining units.`,
        };
      });
    },
  },
  {
    id: 'coupled-predictive-cascade',
    number: 37,
    partner: 38,
    domain: 'shock',
    title: 'Two-hour BP overtake',
    question: 'Forecast 2h BP = Now − 2×Drop. Falling below lowest-Lactate bay’s 2h BP, highest Lactate (acid)?',
    fields: ['Now BP', 'Drop/h', 'Lactate'],
    term: 'Projecting each bay’s blood pressure two hours forward against the lowest-acid baseline isolates impending shock overtaking stable peers.',
    buildWing(rng) {
      const s = pick(rng, [0, 4, 8]);
      const lS = pick(rng, [0, 1, 2, 3]);
      const dS = pick(rng, [0, 1, 2]);
      return shuffle(rng, [
        [88 + s, 4 + dS, 4 + lS],   // lowest-Lactate anchor -> 2h = 80+s-2dS (min Now BP, min Drop, min Lac!)
        [96 + s, 11 + dS, 8 + lS],  // 2h = 74 < 80 (winner, interior in all 3 cols!)
        [94 + s, 9 + dS, 7 + lS],   // 2h = 76 < 80 (tight near-miss!)
        [100 + s, 14 + dS, 6 + lS], // 2h = 72 < 80 (3rd qualifier, max Drop!)
        [104 + s, 10 + dS, 10 + lS], // 2h = 84 > 80 (trap: max Now BP & max Lac; Drop 14 swap flips to 76 < 80!)
      ]);
    },
    scoreWing(rows) {
      const byLac = rows.slice().sort((a, b) => a.values[2] - b.values[2]);
      if (byLac[0].values[2] === byLac[1].values[2]) return null;
      const anchor = byLac[0];
      const fOf = r => r.values[0] - 2 * r.values[1];
      const refF = fOf(anchor);
      return rows.map(r => {
        const [bp, drop, lac] = r.values;
        const f = fOf(r);
        if (r === anchor) {
          return { ...r, score: -999, possible: true, reason: `Lowest-Lactate anchor (${lac}): 2h BP = ${bp}−2×${drop}=${f}.` };
        }
        const ok = f < refF;
        return {
          ...r,
          score: ok ? lac : 0,
          possible: true,
          reason: `2h BP ${bp}−2×${drop}=${f} (${ok ? '<' : '≥'} anchor ${refF}), Lactate ${lac}.`,
        };
      });
    },
  },
  {
    id: 'coupled-prognosis-arc',
    number: 38,
    partner: 37,
    domain: 'neuro-tox',
    title: 'Coma recovery lag',
    question: 'GCS (coma) gain = Now − Admit. Trailing the lowest-ICP bay’s gain, highest ICP (skull pressure)?',
    fields: ['Admit', 'Now', 'ICP'],
    term: 'Comparing Glasgow Coma Scale (GCS) gains against the lowest-pressure peer flags stalled neurological recovery with dangerous skull pressure.',
    buildWing(rng) {
      const s = pick(rng, [0, 1, 2]);
      const icpS = pick(rng, [0, 2, 4, 6]);
      return shuffle(rng, [
        [7 + s, 10 + s, 14 + icpS], // lowest-ICP anchor -> gain +3
        [6 + s, 8 + s, 24 + icpS],  // gain +2 < +3 (winner)
        [7 + s, 9 + s, 22 + icpS],  // gain +2 < +3 (tight near-miss!)
        [5 + s, 6 + s, 19 + icpS],  // gain +1 < +3 (3rd qualifier)
        [8 + s, 12 + s, 29 + icpS], // gain +4 > +3 (trap highest ICP)
      ]);
    },
    scoreWing(rows) {
      const byIcp = rows.slice().sort((a, b) => a.values[2] - b.values[2]);
      if (byIcp[0].values[2] === byIcp[1].values[2]) return null;
      const anchor = byIcp[0];
      const gainOf = r => r.values[1] - r.values[0];
      const refGain = gainOf(anchor);
      return rows.map(r => {
        const [admit, now, icp] = r.values;
        const gain = gainOf(r);
        if (r === anchor) {
          return { ...r, score: -999, possible: true, reason: `Lowest-ICP anchor (${icp}): GCS gain +${gain} (${admit}→${now}).` };
        }
        const ok = gain < refGain;
        return {
          ...r,
          score: ok ? icp : 0,
          possible: true,
          reason: `GCS gain +${gain} (${ok ? 'trails' : 'meets/beats'} anchor +${refGain}), ICP ${icp}.`,
        };
      });
    },
  },
  {
    id: 'coupled-proportional-o2',
    number: 40,
    partner: 21,
    domain: 'airway',
    title: 'Lung efficiency cap',
    question: 'Index bay sets lung cap (PaO₂ blood-O₂ ÷ Flow L). Trauma bay strictly below cap with highest ratio?',
    fields: ['Role', 'PaO₂', 'Flow L'],
    term: 'Dividing arterial oxygen (PaO₂) by delivered oxygen flow measures gas-exchange efficiency across the wing.',
    buildWing(rng) {
      const tpl = pick(rng, [
        [['Index', 120, 4], ['Trauma', 140, 5], ['Trauma', 150, 6], ['Trauma', 96, 3], ['Trauma', 168, 7]],
        [['Index', 100, 4], ['Trauma', 120, 5], ['Trauma', 132, 6], ['Trauma', 84, 3], ['Trauma', 147, 7]],
        [['Index', 140, 4], ['Trauma', 165, 5], ['Trauma', 180, 6], ['Trauma', 114, 3], ['Trauma', 203, 7]],
        [['Index', 160, 4], ['Trauma', 185, 5], ['Trauma', 204, 6], ['Trauma', 132, 3], ['Trauma', 231, 7]],
        [['Index', 112, 4], ['Trauma', 130, 5], ['Trauma', 138, 6], ['Trauma', 90, 3], ['Trauma', 154, 7]],
        [['Index', 128, 4], ['Trauma', 150, 5], ['Trauma', 162, 6], ['Trauma', 105, 3], ['Trauma', 182, 7]],
        [['Index', 136, 4], ['Trauma', 160, 5], ['Trauma', 174, 6], ['Trauma', 111, 3], ['Trauma', 196, 7]],
        [['Index', 144, 4], ['Trauma', 170, 5], ['Trauma', 186, 6], ['Trauma', 120, 3], ['Trauma', 210, 7]],
        [['Index', 152, 4], ['Trauma', 180, 5], ['Trauma', 198, 6], ['Trauma', 126, 3], ['Trauma', 224, 7]],
        [['Index', 168, 4], ['Trauma', 195, 5], ['Trauma', 216, 6], ['Trauma', 138, 3], ['Trauma', 245, 7]],
        [['Index', 176, 4], ['Trauma', 205, 5], ['Trauma', 228, 6], ['Trauma', 144, 3], ['Trauma', 259, 7]],
        [['Index', 180, 4], ['Trauma', 210, 5], ['Trauma', 234, 6], ['Trauma', 147, 3], ['Trauma', 266, 7]],
      ]);
      return shuffle(rng, tpl.map(r => r.slice()));
    },
    scoreWing(rows) {
      const idx = rows.filter(r => r.values[0] === 'Index');
      if (idx.length !== 1) return null;
      const cap = idx[0].values[1] / idx[0].values[2];
      return rows.map(r => {
        const [role, pao2, o2l] = r.values;
        const ratio = pao2 / o2l;
        if (role === 'Index') {
          return { ...r, score: -999, possible: true, reason: `Index efficiency cap is ${pao2}÷${o2l}=${ratio.toFixed(1)}.` };
        }
        const ok = ratio < cap - 1e-6;
        return {
          ...r,
          score: ok ? Math.round(ratio * 100) : 0,
          possible: true,
          reason: ok ? `Ratio ${pao2}÷${o2l}=${ratio.toFixed(1)} sits below cap ${cap.toFixed(1)}.` : `Ratio ${ratio.toFixed(1)} meets/exceeds cap ${cap.toFixed(1)}.`,
        };
      });
    },
  },

  // =========================================================================
  // FAMILY 5 · STRATEGIC & SYSTEMIC (#42, #45, #46, #49, #50)
  // =========================================================================
  {
    id: 'coupled-systems-loop',
    number: 42,
    partner: 40,
    domain: 'shock',
    title: 'Acid-base buffer ratio',
    question: 'Buffer (acid-base) ratio = Base ÷ CO₂ (waste gas). Below highest-O₂ bay’s ratio, lowest O₂ %?',
    fields: ['Base', 'CO₂', 'O₂ %'],
    term: 'Henderson-Hasselbalch balance tracks bicarbonate Base divided by dissolved CO₂; falling below the best-oxygenated peer flags uncompensated acidosis.',
    buildWing(rng) {
      const c = pick(rng, [0, 2, 4]);
      const oS = pick(rng, [-2, 0, 2, 4]);
      return shuffle(rng, [
        [24 + c, 40 + c, 96 + oS], // highest-O2 anchor -> ratio ~0.60
        [18 + c, 44 + c, 84 + oS], // ratio ~0.41 < 0.60 (winner, interior in all 3 cols!)
        [20 + c, 42 + c, 86 + oS], // ratio ~0.48 < 0.60 (tight near-miss!)
        [14 + c, 48 + c, 88 + oS], // ratio ~0.29 < 0.60 (3rd qualifier, min Base & max CO2!)
        [28 + c, 36 + c, 78 + oS], // ratio ~0.78 > 0.60 (trap: max Base, min CO2, min O2!)
      ]);
    },
    scoreWing(rows) {
      const byO2 = rows.slice().sort((a, b) => b.values[2] - a.values[2]);
      if (byO2[0].values[2] === byO2[1].values[2]) return null;
      const anchor = byO2[0];
      const ratioOf = r => r.values[0] / r.values[1];
      const refR = ratioOf(anchor);
      return rows.map(r => {
        const [base, co2, o2] = r.values;
        const ratio = ratioOf(r);
        if (r === anchor) {
          return { ...r, score: -999, possible: true, reason: `Highest-O₂ anchor (${o2}%): Base÷CO₂ = ${base}÷${co2}=${ratio.toFixed(2)}.` };
        }
        const ok = ratio < refR - 1e-6;
        return {
          ...r,
          score: ok ? 100 - o2 : 0,
          possible: true,
          reason: `Base÷CO₂=${ratio.toFixed(2)} (${ok ? '<' : '≥'} anchor ${refR.toFixed(2)}), O₂ ${o2}%.`,
        };
      });
    },
  },
  {
    id: 'coupled-adversarial-surge',
    number: 45,
    partner: 44,
    domain: 'triage',
    title: 'Rival-crew triage',
    question: 'Fast crew takes shortest OR (surgery) min; Senior takes highest remaining Bleed. Among left bays, highest Risk?',
    fields: ['OR min', 'Bleed', 'Risk'],
    term: 'Strategic triage predicts which cases rival surgical teams will claim first so your team secures the highest-risk leftover bay.',
    buildWing(rng) {
      const oS = pick(rng, [0, 2, 4]);
      const bS = pick(rng, [0, 50, 100]);
      const rS = pick(rng, [0, 1, 2]);
      return shuffle(rng, [
        [10 + oS, 900 + bS, 9 + rS],
        [25 + oS, 850 + bS, 10 + rS],
        [20 + oS, 600 + bS, 8 + rS],
        [30 + oS, 700 + bS, 6 + rS],
        [15 + oS, 500 + bS, 4 + rS],
      ]);
    },
    scoreWing(rows) {
      const byOr = rows.slice().sort((a, b) => a.values[0] - b.values[0]);
      if (byOr[0].values[0] === byOr[1].values[0]) return null;
      const fast = byOr[0];
      const rem1 = rows.filter(r => r !== fast).sort((a, b) => b.values[1] - a.values[1]);
      if (rem1[0].values[1] === rem1[1].values[1]) return null;
      const senior = rem1[0];
      return rows.map(r => {
        const [orM, bleed, risk] = r.values;
        if (r === fast) return { ...r, score: -999, possible: true, reason: `Claimed by Fast crew (shortest OR ${orM} min).` };
        if (r === senior) return { ...r, score: -998, possible: true, reason: `Claimed by Senior crew (highest remaining Bleed ${bleed}).` };
        return { ...r, score: risk, possible: true, reason: `Unclaimed after Fast/Senior crews; clinical Risk ${risk}.` };
      });
    },
  },
  {
    id: 'coupled-opt-budget',
    number: 46,
    partner: 43,
    domain: 'triage',
    title: 'Theatre yield optimisation',
    question: 'Theatre (operating room) yield = Net Gain ÷ Room min. Exceeding lowest-Risk bay’s yield, highest Risk?',
    fields: ['Net Gain', 'Room min', 'Risk'],
    term: 'Optimising surgical capacity compares Net Gain per theatre minute against the lowest-risk baseline before assigning high-risk cases.',
    buildWing(rng) {
      const k = pick(rng, [0, 1, 2]);
      const rS = pick(rng, [0, 1, 2, 3]);
      const v = rng() < 0.5;
      return shuffle(rng, [
        [15 + 3 * k, 30, 2 + rS],
        v ? [18 + 3 * k, 25, 8 + rS] : [16 + 3 * k, 20, 8 + rS],
        v ? [16 + 3 * k, 20, 7 + rS] : [18 + 3 * k, 25, 7 + rS],
        [10 + 2 * k, 15, 5 + rS],
        [24 + 4 * k, 50, 10 + rS],
      ]);
    },
    scoreWing(rows) {
      const byRisk = rows.slice().sort((a, b) => a.values[2] - b.values[2]);
      if (byRisk[0].values[2] === byRisk[1].values[2]) return null;
      const anchor = byRisk[0];
      const yOf = r => r.values[0] / r.values[1];
      const refY = yOf(anchor);
      return rows.map(r => {
        const [gain, mins, risk] = r.values;
        const y = yOf(r);
        if (r === anchor) {
          return { ...r, score: -999, possible: true, reason: `Lowest-Risk anchor (${risk}): Theatre yield ${gain}÷${mins}=${y.toFixed(2)}/m.` };
        }
        const ok = y > refY + 1e-6;
        return {
          ...r,
          score: ok ? risk : 0,
          possible: true,
          reason: `Theatre yield ${gain}÷${mins}=${y.toFixed(2)}/m (${ok ? '>' : '≤'} anchor ${refY.toFixed(2)}), Risk ${risk}.`,
        };
      });
    },
  },
  {
    id: 'coupled-risk-threshold',
    number: 49,
    partner: 40,
    domain: 'neuro-tox',
    title: 'Kinetic impact trauma',
    question: 'Kinetic trauma (impact energy) = Mass × Vel². Exceeding lowest-Pain bay’s energy, highest Pain?',
    fields: ['Mass kg', 'Vel m/s', 'Pain'],
    term: 'Kinetic impact energy scales with velocity squared (Mass × Vel²), so high-speed trauma delivers far greater internal injury risk than heavier low-speed impact.',
    buildWing(rng) {
      const m = pick(rng, [1, 2, 3, 4]);
      const pS = pick(rng, [0, 1, 2, 3]);
      return shuffle(rng, [
        [36 * m, 2, 2 + pS], // lowest-Pain anchor -> 144m
        [25 * m, 3, 7 + pS], // 225m > 144m (winner, interior in all 3 cols!)
        [20 * m, 3, 6 + pS], // 180m > 144m (tight near-miss!)
        [12 * m, 4, 5 + pS], // 192m > 144m (3rd qualifier, min Mass & max Vel!)
        [45 * m, 1, 9 + pS], // 45m < 144m (trap: max Mass, min Vel, max Pain!)
      ]);
    },
    scoreWing(rows) {
      const byPain = rows.slice().sort((a, b) => a.values[2] - b.values[2]);
      if (byPain[0].values[2] === byPain[1].values[2]) return null;
      const anchor = byPain[0];
      const keOf = r => r.values[0] * r.values[1] * r.values[1];
      const refKe = keOf(anchor);
      return rows.map(r => {
        const [mass, vel, pain] = r.values;
        const ke = keOf(r);
        if (r === anchor) {
          return { ...r, score: -999, possible: true, reason: `Lowest-Pain anchor (${pain}): kinetic energy ${mass}×${vel}²=${ke}.` };
        }
        const ok = ke > refKe;
        return {
          ...r,
          score: ok ? pain : 0,
          possible: true,
          reason: `Energy ${mass}×${vel}²=${ke} (${ok ? '>' : '≤'} anchor ${refKe}), Pain ${pain}.`,
        };
      });
    },
  },
  {
    id: 'coupled-decision-utility',
    number: 50,
    partner: 65,
    domain: 'triage',
    title: 'Multi-team utility call',
    question: 'Fast team takes highest Surv %; Lead takes shortest remaining OR (surgery) min. Among left bays, highest Utility?',
    fields: ['Surv %', 'OR min', 'Utility'],
    term: 'Decision-theoretic triage computes remaining net utility after higher-priority crews absorb the most survivable and fastest cases.',
    buildWing(rng) {
      const sS = pick(rng, [-4, 0, 4]);
      const oS = pick(rng, [0, 2, 4]);
      const uS = pick(rng, [0, 1, 2]);
      return shuffle(rng, [
        [92 + sS, 24 + oS, 9 + uS],
        [76 + sS, 12 + oS, 10 + uS],
        [80 + sS, 20 + oS, 8 + uS],
        [70 + sS, 28 + oS, 6 + uS],
        [84 + sS, 18 + oS, 5 + uS],
      ]);
    },
    scoreWing(rows) {
      const bySurv = rows.slice().sort((a, b) => b.values[0] - a.values[0]);
      if (bySurv[0].values[0] === bySurv[1].values[0]) return null;
      const fast = bySurv[0];
      const rem1 = rows.filter(r => r !== fast).sort((a, b) => a.values[1] - b.values[1]);
      if (rem1[0].values[1] === rem1[1].values[1]) return null;
      const lead = rem1[0];
      return rows.map(r => {
        const [surv, orM, util] = r.values;
        if (r === fast) return { ...r, score: -999, possible: true, reason: `Taken by Fast team (highest Surv ${surv}%).` };
        if (r === lead) return { ...r, score: -998, possible: true, reason: `Taken by Lead (shortest remaining OR ${orM} min).` };
        return { ...r, score: util, possible: true, reason: `Remaining bay after Fast/Lead; net Utility ${util}.` };
      });
    },
  },

  // =========================================================================
  // FAMILY 6 · CREATIVE & SYNTHETIC (#55, #56, #57, #61)
  // =========================================================================
  {
    id: 'coupled-condorcet-shock',
    number: 55,
    partner: 65,
    domain: 'shock',
    title: 'Condorcet shock leader',
    question: 'Shock dominance (Condorcet): one bay is sicker than EVERY peer on ≥2 axes (lower BP, higher Pulse, higher Acid). Who?',
    fields: ['BP mmHg', 'Pulse', 'Acid'],
    term: 'A Condorcet shock leader beats every peer in head-to-head majority across BP, pulse rate, and acid—even without holding any single extreme.',
    buildWing(rng) {
      const s = pick(rng, [0, 2, 4, 6]);
      const pS = pick(rng, [0, 4, 8]);
      return shuffle(rng, [
        [76 + s, 134 + pS, 8],
        [72 + s, 126 + pS, 7],
        [82 + s, 140 + pS, 6],
        [84 + s, 130 + pS, 9],
        [94 + s, 112 + pS, 5],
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
        const [bp, pulse, acid] = r.values;
        const isSole = r === sole;
        const losses = rows.filter(b => b !== r && !beats(r, b)).length;
        return {
          ...r,
          score: isSole ? 1 : 0,
          possible: true,
          reason: isSole
            ? `Condorcet shock leader (BP ${bp}, Pulse ${pulse}, Acid ${acid}): sicker than all 4 peers on ≥2 of 3 axes.`
            : `BP ${bp}, Pulse ${pulse}, Acid ${acid}: loses/ties majority against ${losses} peer${losses === 1 ? '' : 's'}.`,
        };
      });
    },
  },
  {
    id: 'coupled-dialectical-flip',
    number: 56,
    partner: 65,
    domain: 'family-ethics',
    title: 'Dialectical triage floor',
    question: 'Reconcile views: qualify only if Need ≥ Thesis bay’s Need AND Gain ≥ Anti bay’s Gain. Highest Need+Gain (synthesis)?',
    fields: ['Role', 'Need', 'Gain'],
    term: 'Dialectical synthesis bridges competing ethical priorities by enforcing both clinical Need and survival Gain floors simultaneously.',
    buildWing(rng) {
      const nS = pick(rng, [0, 1, 2]);
      const gS = pick(rng, [0, 1, 2]);
      return shuffle(rng, [
        ['Thesis', 7 + nS, 11 + gS], // sets Need floor; holds max Gain trap!
        ['Anti', 3 + nS, 6 + gS],    // sets Gain floor; holds min Need!
        ['Case', 8 + nS, 9 + gS],    // >=7 & >=6, sum 17 (winner, interior in Need & Gain!)
        ['Case', 9 + nS, 7 + gS],    // >=7 & >=6, sum 16 (tight near-miss!)
        ['Case', 10 + nS, 5 + gS],   // fails Gain floor (max Need & min Gain trap!)
      ]);
    },
    scoreWing(rows) {
      const th = rows.filter(r => r.values[0] === 'Thesis');
      const an = rows.filter(r => r.values[0] === 'Anti');
      if (th.length !== 1 || an.length !== 1) return null;
      const needFloor = th[0].values[1];
      const gainFloor = an[0].values[2];
      return rows.map(r => {
        const [role, need, gain] = r.values;
        if (role === 'Thesis') return { ...r, score: -999, possible: true, reason: `Thesis sets Need floor ≥ ${needFloor}.` };
        if (role === 'Anti') return { ...r, score: -998, possible: true, reason: `Anti sets Gain floor ≥ ${gainFloor}.` };
        const ok = need >= needFloor && gain >= gainFloor;
        return {
          ...r,
          score: ok ? need + gain : 0,
          possible: true,
          reason: ok ? `Meets Need ≥${needFloor} & Gain ≥${gainFloor}; synthesis ${need}+${gain}=${need + gain}.` : `Fails dual floor (Need ${need} vs ${needFloor}, Gain ${gain} vs ${gainFloor}).`,
        };
      });
    },
  },
  {
    id: 'coupled-first-principles-flow',
    number: 57,
    partner: 25,
    domain: 'shock',
    title: 'Oxygen delivery floor',
    question: 'O₂ delivery = Flow × Hgb (haemoglobin). Index bay sets safe floor; which Shock bay sits closest strictly below floor?',
    fields: ['Role', 'Flow L', 'Hgb g/dL'],
    term: 'First-principles physiology couples cardiac Flow and haemoglobin (Hgb) to quantify oxygen delivery against the wing’s safe floor.',
    buildWing(rng) {
      const tpl = pick(rng, [
        [['Index', 5, 10], ['Shock', 6, 8], ['Shock', 4, 11], ['Shock', 8, 7], ['Shock', 3, 13]],
        [['Index', 6, 10], ['Shock', 7, 8], ['Shock', 5, 11], ['Shock', 9, 7], ['Shock', 4, 13]],
        [['Index', 5, 11], ['Shock', 6, 9], ['Shock', 4, 13], ['Shock', 8, 7], ['Shock', 3, 14]],
        [['Index', 6, 9], ['Shock', 5, 10], ['Shock', 6, 8], ['Shock', 8, 7], ['Shock', 3, 14]],
        [['Index', 7, 8], ['Shock', 6, 9], ['Shock', 5, 10], ['Shock', 9, 7], ['Shock', 4, 12]],
        [['Index', 7, 9], ['Shock', 6, 10], ['Shock', 5, 11], ['Shock', 9, 8], ['Shock', 4, 13]],
        [['Index', 8, 8], ['Shock', 7, 9], ['Shock', 6, 10], ['Shock', 10, 7], ['Shock', 5, 11]],
        [['Index', 6, 11], ['Shock', 7, 9], ['Shock', 5, 12], ['Shock', 9, 8], ['Shock', 4, 14]],
        [['Index', 7, 10], ['Shock', 8, 8], ['Shock', 6, 10], ['Shock', 10, 7], ['Shock', 5, 11]],
        [['Index', 8, 9], ['Shock', 7, 10], ['Shock', 6, 11], ['Shock', 10, 8], ['Shock', 5, 12]],
        [['Index', 7, 11], ['Shock', 8, 9], ['Shock', 6, 11], ['Shock', 10, 8], ['Shock', 5, 12]],
        [['Index', 8, 10], ['Shock', 7, 11], ['Shock', 6, 12], ['Shock', 10, 9], ['Shock', 5, 13]],
      ]);
      return shuffle(rng, tpl.map(r => r.slice()));
    },
    scoreWing(rows) {
      const idx = rows.filter(r => r.values[0] === 'Index');
      if (idx.length !== 1) return null;
      const floor = idx[0].values[1] * idx[0].values[2];
      return rows.map(r => {
        const [role, flow, hgb] = r.values;
        const deliv = flow * hgb;
        if (role === 'Index') {
          return { ...r, score: -999, possible: true, reason: `Index safe O₂ delivery floor is ${flow}×${hgb}=${floor}.` };
        }
        const ok = deliv < floor;
        return {
          ...r,
          score: ok ? deliv : 0,
          possible: true,
          reason: ok ? `Delivery ${flow}×${hgb}=${deliv} sits below floor ${floor}.` : `Delivery ${deliv} meets/exceeds floor ${floor}.`,
        };
      });
    },
  },
  {
    id: 'coupled-emergent-overload',
    number: 61,
    partner: 42,
    domain: 'airway',
    title: 'Shared oxygen manifold',
    question: 'Wing O₂ manifold (pipe) supplies 40 L/min; Vent-1 draws first. Which Wait bay fits left flow with lowest O₂ %?',
    fields: ['Role', 'Need L', 'O₂ %'],
    term: 'Emergent wall-oxygen capacity limits couple every waiting patient’s airway rescue to what the ventilated bay leaves in the manifold.',
    buildWing(rng) {
      const vNeed = pick(rng, [16, 18, 20]);
      const left = 40 - vNeed;
      const oS = pick(rng, [-3, -1, 1, 3]);
      return shuffle(rng, [
        ['Vent-1', vNeed, 95 + oS],
        ['Wait', left - 2, 86 + oS],
        ['Wait', left - 7, 89 + oS],
        ['Wait', left + 3, 81 + oS],
        ['Wait', left - 10, 92 + oS],
      ]);
    },
    scoreWing(rows) {
      const vent = rows.filter(r => r.values[0] === 'Vent-1');
      if (vent.length !== 1) return null;
      const left = 40 - vent[0].values[1];
      if (left <= 0) return null;
      return rows.map(r => {
        const [role, need, o2] = r.values;
        if (role === 'Vent-1') {
          return { ...r, score: -999, possible: true, reason: `Vent-1 draws ${need} of 40 L/min, leaving ${left} L/min.` };
        }
        const ok = need <= left;
        return {
          ...r,
          score: ok ? 120 - o2 : 0,
          possible: true,
          reason: ok ? `Needs ${need} L/min (≤${left} left), O₂ ${o2}%.` : `Needs ${need} L/min, exceeding ${left} L/min left.`,
        };
      });
    },
  },

  // =========================================================================
  // FAMILY 7 · SOCIAL, PSYCHOLOGICAL & ETHICAL (#62, #66, #67, #68)
  // =========================================================================
  {
    id: 'coupled-interpersonal-surrogate',
    number: 62,
    partner: 65,
    domain: 'family-ethics',
    title: 'Shared surrogate liaison',
    question: 'One Proxy (surrogate) represents both Crit bays. Which Watch bay shares that Proxy with highest Distress?',
    fields: ['Proxy', 'Status', 'Distress'],
    term: 'Mapping family surrogates across a multi-casualty wing identifies which waiting relative faces compounding shock before consent talks.',
    buildWing(rng) {
      const proxies = shuffle(rng, ['P1', 'P2', 'P3']);
      const [shared, other] = proxies;
      const dS = pick(rng, [0, 1, 2]);
      return shuffle(rng, [
        [shared, 'Crit', 6 + dS],
        [shared, 'Crit', 8 + dS],
        [shared, 'Watch', 7 + dS],
        [shared, 'Watch', 4 + dS],
        [other, 'Watch', 9 + dS],
      ]);
    },
    scoreWing(rows) {
      const crits = rows.filter(r => r.values[1] === 'Crit');
      if (crits.length !== 2 || crits[0].values[0] !== crits[1].values[0]) return null;
      const proxy = crits[0].values[0];
      return rows.map(r => {
        const [p, status, dist] = r.values;
        if (status === 'Crit') {
          return { ...r, score: -999, possible: true, reason: `Critical bay represented by Proxy ${p}.` };
        }
        const ok = p === proxy;
        return {
          ...r,
          score: ok ? dist : 0,
          possible: true,
          reason: ok ? `Watch bay shares Proxy ${proxy}, Distress ${dist}.` : `Watch bay has Proxy ${p}, not ${proxy}.`,
        };
      });
    },
  },
  {
    id: 'coupled-ethical-autonomy',
    number: 66,
    partner: 65,
    domain: 'family-ethics',
    title: 'Autonomy futility ceiling',
    question: 'Honor DNR (no-CPR): DNR bay sets Risk × Wait ceiling. Full-code bay strictly below ceiling with highest Risk×Wait?',
    fields: ['Code', 'Risk', 'Wait m'],
    term: 'Respecting Do-Not-Resuscitate (DNR) orders protects autonomy while directing urgent Full-code care to the highest treatable load below the futility ceiling.',
    buildWing(rng) {
      const wM = pick(rng, [1, 2]);
      const v = rng() < 0.5;
      const tpl = pick(rng, [
        [['DNR', 6, 12], v ? ['Full', 5, 14] : ['Full', 7, 10], v ? ['Full', 7, 9] : ['Full', 4, 16], ['Full', 3, 19], ['Full', 10, 8]],
        [['DNR', 7, 12], v ? ['Full', 6, 13] : ['Full', 8, 10], v ? ['Full', 8, 9] : ['Full', 5, 15], ['Full', 4, 17], ['Full', 11, 9]],
        [['DNR', 8, 12], v ? ['Full', 7, 13] : ['Full', 9, 10], v ? ['Full', 9, 9] : ['Full', 5, 17], ['Full', 4, 19], ['Full', 12, 9]],
      ]);
      return shuffle(rng, tpl.map(([c, r, w]) => [c, r, w * wM]));
    },
    scoreWing(rows) {
      const dnrs = rows.filter(r => r.values[0] === 'DNR');
      if (dnrs.length !== 1) return null;
      const cap = dnrs[0].values[1] * dnrs[0].values[2];
      return rows.map(r => {
        const [code, risk, wait] = r.values;
        const load = risk * wait;
        if (code === 'DNR') {
          return { ...r, score: -999, possible: true, reason: `DNR order honored: sets Risk×Wait ceiling at ${risk}×${wait}=${cap}.` };
        }
        const ok = load < cap;
        return {
          ...r,
          score: ok ? load : 0,
          possible: true,
          reason: ok ? `Full-code ${risk}×${wait}=${load} stays below DNR cap ${cap}.` : `Full-code ${risk}×${wait}=${load} ≥ DNR cap ${cap}.`,
        };
      });
    },
  },
  {
    id: 'coupled-pragmatic-shift',
    number: 67,
    partner: 45,
    domain: 'triage',
    title: 'Rival-team impact claim',
    question: 'Pragmatic triage (doable now): Team-1 takes highest Impact÷Prep bay. Among remaining 4 bays, highest Acuity?',
    fields: ['Prep m', 'Impact', 'Acuity'],
    term: 'Pragmatic multi-team triage removes the single highest impact-per-minute bay claimed by Team-1 before allocating the next crew by acuity.',
    buildWing(rng) {
      const pS = pick(rng, [0, 1, 2]);
      const iS = pick(rng, [0, 2, 4]);
      const aS = pick(rng, [0, 1, 2]);
      return shuffle(rng, [
        [3 + pS, 15 + iS, 10 + aS], // Team-1 claims (highest Impact/Prep AND highest Acuity!)
        [6 + pS, 12 + iS, 9 + aS],  // Remaining winner (Acuity 9)
        [8 + pS, 10 + iS, 7 + aS],  // Runner-up (Acuity 7)
        [5 + pS, 9 + iS, 6 + aS],
        [9 + pS, 6 + iS, 5 + aS],
      ]);
    },
    scoreWing(rows) {
      const effs = rows.map(r => ({ r, eff: r.values[1] / r.values[0] })).sort((a, b) => b.eff - a.eff);
      if (Math.abs(effs[0].eff - effs[1].eff) < 1e-6) return null;
      const claimed = effs[0].r;
      return rows.map(r => {
        const [prep, impact, acuity] = r.values;
        const eff = impact / prep;
        if (r === claimed) {
          return { ...r, score: -999, possible: true, reason: `Claimed by Team-1: highest Impact÷Prep (${impact}÷${prep}=${eff.toFixed(2)}).` };
        }
        return {
          ...r,
          score: acuity,
          possible: true,
          reason: `Remaining bay (Impact÷Prep ${eff.toFixed(2)}), Acuity ${acuity}.`,
        };
      });
    },
  },
  {
    id: 'coupled-contextual-unit',
    number: 68,
    partner: 29,
    domain: 'triage',
    title: '180° endoscope context',
    question: 'Flipped scope (180° context): true bleed lies opposite Ref clock (±6h). Matching opposite clock, lowest BP mmHg?',
    fields: ['Role', 'Clock h', 'BP mmHg'],
    term: 'Contextual orientation accounts for a 180° inverted endoscope camera, mapping true bleeding sites directly across the clock face (±6h) before triaging hypotension.',
    buildWing(rng) {
      const refClock = pick(rng, [2, 3, 4, 8, 9, 10]);
      const oppClock = refClock <= 6 ? refClock + 6 : refClock - 6;
      const decoyClock = pick(rng, [1, 5, 7, 11]);
      const bS = pick(rng, [0, 4, 8, 12]);
      return shuffle(rng, [
        ['Ref', refClock, 114 + bS],    // highest BP
        ['Bay', oppClock, 78 + bS],     // opposite clock -> winner (interior BP & shared clock!)
        ['Bay', oppClock, 84 + bS],     // opposite clock -> tight near-miss
        ['Bay', oppClock, 92 + bS],     // opposite clock -> 3rd qualifier
        ['Bay', decoyClock, 70 + bS],   // wrong clock -> trap lowest BP
      ]);
    },
    scoreWing(rows) {
      const ref = rows.filter(r => r.values[0] === 'Ref');
      if (ref.length !== 1) return null;
      const refClock = ref[0].values[1];
      const targetClock = refClock <= 6 ? refClock + 6 : refClock - 6;
      return rows.map(r => {
        const [role, clock, bp] = r.values;
        if (role === 'Ref') {
          return { ...r, score: -999, possible: true, reason: `Ref scope at ${refClock}h maps 180° opposite bleed to ${targetClock}h.` };
        }
        const ok = clock === targetClock;
        return {
          ...r,
          score: ok ? 200 - bp : 0,
          possible: true,
          reason: ok ? `Clock ${clock}h matches 180° opposite (${targetClock}h), BP ${bp} mmHg.` : `Clock ${clock}h misses opposite ${targetClock}h.`,
        };
      });
    },
  },

  // =========================================================================
  // FAMILY 8 · METACOGNITIVE & EPISTEMOLOGICAL (#71, #74, #75, #77, #80)
  // =========================================================================
  {
    id: 'coupled-meta-anchoring',
    number: 71,
    partner: 73,
    domain: 'shock',
    title: 'Anchoring bias guard',
    question: 'Guard against anchoring bias (loudest symptom): drop highest Pain bay; among remaining 4, highest Pulse−BP (shock gap)?',
    fields: ['Pain', 'Pulse', 'BP mmHg'],
    term: 'Metacognitive triage deliberately sets aside the loudest pain complaint to audit objective haemodynamic shock across the rest of the wing.',
    buildWing(rng) {
      const hS = pick(rng, [0, 4, 8, 12]);
      const bS = pick(rng, [0, 4, 8]);
      return shuffle(rng, [
        [10, 148 + hS, 72 + bS],
        [6, 134 + hS, 78 + bS],
        [8, 128 + hS, 82 + bS],
        [4, 118 + hS, 90 + bS],
        [2, 110 + hS, 96 + bS],
      ]);
    },
    scoreWing(rows) {
      const byPain = rows.slice().sort((a, b) => b.values[0] - a.values[0]);
      if (byPain[0].values[0] === byPain[1].values[0]) return null;
      const loudest = byPain[0];
      return rows.map(r => {
        const [pain, pulse, bp] = r.values;
        const gap = pulse - bp;
        if (r === loudest) {
          return { ...r, score: -999, possible: true, reason: `Dropped as loudest Pain (${pain}/10) to avoid anchoring bias.` };
        }
        return {
          ...r,
          score: gap + 100,
          possible: true,
          reason: `Remaining bay (Pain ${pain}): shock gap Pulse−BP = ${pulse}−${bp}=${gap}.`,
        };
      });
    },
  },
  {
    id: 'coupled-critical-audit',
    number: 74,
    partner: 9,
    domain: 'airway',
    title: 'Bad-probe exclusion',
    question: 'Critical audit: ignore bay with lowest Signal % (bad probe). Among remaining 4, whose O₂ deficit (Goal−O₂) is worst?',
    fields: ['Signal %', 'O₂ %', 'Goal %'],
    term: 'Critical monitoring rejects the weakest pulse-oximeter waveform before prioritising true oxygen deficits.',
    buildWing(rng) {
      const sS = pick(rng, [0, 3, 6]);
      const oS = pick(rng, [-2, 0, 2]);
      const dS = pick(rng, [0, 1, 2, 3]);
      return shuffle(rng, [
        [35 + sS, 78 + oS, 96 + oS + dS],
        [82 + sS, 85 + oS, 95 + oS + dS],
        [74 + sS, 88 + oS, 94 + oS + dS],
        [91 + sS, 90 + oS, 93 + oS + dS],
        [68 + sS, 90 + oS, 90 + oS + dS],
      ]);
    },
    scoreWing(rows) {
      const bySig = rows.slice().sort((a, b) => a.values[0] - b.values[0]);
      if (bySig[0].values[0] === bySig[1].values[0]) return null;
      const bad = bySig[0];
      return rows.map(r => {
        const [sig, o2, goal] = r.values;
        const def = goal - o2;
        if (r === bad) {
          return { ...r, score: -999, possible: true, reason: `Excluded: lowest probe Signal (${sig}%) is unreliable.` };
        }
        return {
          ...r,
          score: def + 50,
          possible: true,
          reason: `Reliable Signal (${sig}%): O₂ deficit ${goal}−${o2}=${def}%.`,
        };
      });
    },
  },
  {
    id: 'coupled-falsify-rule',
    number: 75,
    partner: 17,
    domain: 'hemorrhage',
    title: 'Falsify benign BP ratio',
    question: 'Falsify “high BP means safe”: Bleed (blood loss) ÷ BP exceeds lowest-Pulse bay’s ratio. Highest Pulse?',
    fields: ['Bleed mL', 'BP mmHg', 'Pulse'],
    term: 'Falsification compares Bleed-to-BP ratio against the calmest-pulse anchor to expose occult haemorrhage hiding behind preserved pressure.',
    buildWing(rng) {
      const k = pick(rng, [0, 1, 2]);
      const hS = pick(rng, [0, 4, 8]);
      const v = rng() < 0.5;
      return shuffle(rng, [
        [700 + 50 * k, 100, 88 + hS],
        v ? [900 + 50 * k, 105, 134 + hS] : [840 + 50 * k, 95, 134 + hS],
        v ? [840 + 50 * k, 95, 126 + hS] : [900 + 50 * k, 105, 126 + hS],
        [600 + 40 * k, 75, 114 + hS],
        [1000 + 60 * k, 150, 144 + hS],
      ]);
    },
    scoreWing(rows) {
      const byPulse = rows.slice().sort((a, b) => a.values[2] - b.values[2]);
      if (byPulse[0].values[2] === byPulse[1].values[2]) return null;
      const anchor = byPulse[0];
      const rOf = r => r.values[0] / r.values[1];
      const refR = rOf(anchor);
      return rows.map(r => {
        const [bleed, bp, pulse] = r.values;
        const ratio = rOf(r);
        if (r === anchor) {
          return { ...r, score: -999, possible: true, reason: `Lowest-Pulse anchor (${pulse}): Bleed÷BP = ${bleed}÷${bp}=${ratio.toFixed(1)}.` };
        }
        const ok = ratio > refR + 1e-6;
        return {
          ...r,
          score: ok ? pulse : 0,
          possible: true,
          reason: `Bleed÷BP=${ratio.toFixed(1)} (${ok ? '>' : '≤'} anchor ${refR.toFixed(1)}), Pulse ${pulse}.`,
        };
      });
    },
  },
  {
    id: 'coupled-nonmonotonic-revoke',
    number: 77,
    partner: 3,
    domain: 'neuro-tox',
    title: 'ICP response withdrawal',
    question: 'Non-monotonic (revised) rule: withdraw bays beating smallest-Shift bay’s ICP (skull) drop (Old−New). Worst Shift mm?',
    fields: ['Old ICP', 'New ICP', 'Shift mm'],
    term: 'Non-monotonic reassessment withdraws patients whose intracranial pressure drops faster than the mildest-shift benchmark, leaving refractory brain shift.',
    buildWing(rng) {
      const iS = pick(rng, [0, 2, 4]);
      const shS = pick(rng, [0, 1, 2, 3]);
      return shuffle(rng, [
        [18 + iS, 16 + iS, 4 + shS],  // smallest-Shift anchor -> drop +2 (min Old, min New, min Shift!)
        [22 + iS, 23 + iS, 9 + shS],  // drop -1 <= +2 (kept, winner, interior in all 3 cols!)
        [22 + iS, 20 + iS, 8 + shS],  // drop +2 <= +2 (kept, tight 1mm near-miss!)
        [20 + iS, 19 + iS, 7 + shS],  // drop +1 <= +2 (kept, 3rd qualifier)
        [30 + iS, 25 + iS, 12 + shS], // drop +5 > +2 (withdrawn trap: max Old, max New, max Shift!)
      ]);
    },
    scoreWing(rows) {
      const byShift = rows.slice().sort((a, b) => a.values[2] - b.values[2]);
      if (byShift[0].values[2] === byShift[1].values[2]) return null;
      const anchor = byShift[0];
      const dropOf = r => r.values[0] - r.values[1];
      const refDrop = dropOf(anchor);
      return rows.map(r => {
        const [oldI, newI, shift] = r.values;
        const drop = dropOf(r);
        const kept = drop <= refDrop;
        return {
          ...r,
          score: kept ? shift : 0,
          possible: true,
          reason: kept
            ? `ICP drop ${drop >= 0 ? '+' : ''}${drop} (≤ anchor +${refDrop}): kept, Shift ${shift} mm.`
            : `ICP drop +${drop} beats anchor (+${refDrop}): withdrawn.`,
        };
      });
    },
  },
  {
    id: 'coupled-integrative-capstone',
    number: 80,
    partner: 55,
    domain: 'shock',
    title: 'Wing shock capstone',
    question: 'Capstone shock index = Lactate (acid) ÷ BP. Exceeding highest-O₂ bay’s index, lowest O₂ %?',
    fields: ['Lactate', 'BP mmHg', 'O₂ %'],
    term: 'Integrative triage pairs metabolic-to-pressure ratio (Lactate ÷ BP) against the best-oxygenated peer with hypoxaemic collapse.',
    buildWing(rng) {
      const k = pick(rng, [0, 1, 2]);
      const oS = pick(rng, [-2, 0, 2]);
      const v = rng() < 0.5;
      return shuffle(rng, [
        [6 + k, 100, 96 + oS],
        v ? [7 + k, 84, 82 + oS] : [6 + k, 74, 82 + oS],
        v ? [6 + k, 74, 85 + oS] : [7 + k, 84, 85 + oS],
        [5 + k, 68, 88 + oS],
        [8 + k, 140, 76 + oS],
      ]);
    },
    scoreWing(rows) {
      const byO2 = rows.slice().sort((a, b) => b.values[2] - a.values[2]);
      if (byO2[0].values[2] === byO2[1].values[2]) return null;
      const anchor = byO2[0];
      const idxOf = r => r.values[0] / r.values[1];
      const refIdx = idxOf(anchor);
      return rows.map(r => {
        const [lac, bp, o2] = r.values;
        const idx = idxOf(r);
        if (r === anchor) {
          return { ...r, score: -999, possible: true, reason: `Highest-O₂ anchor (${o2}%): index ${lac}÷${bp}=${idx.toFixed(3)}.` };
        }
        const ok = idx > refIdx + 1e-6;
        return {
          ...r,
          score: ok ? 120 - o2 : 0,
          possible: true,
          reason: `Shock index ${lac}÷${bp}=${idx.toFixed(3)} (${ok ? '>' : '≤'} anchor ${refIdx.toFixed(3)}), O₂ ${o2}%.`,
        };
      });
    },
  },
]);
