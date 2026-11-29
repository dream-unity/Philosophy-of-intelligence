// 39 additional Cross-Patient Wing-Coupled Clinical Models spanning all 8 reasoning
// families and all 3 clinical phases (expanding WING_COUPLED_MODELS from 12 -> 51).
// Every model evaluates all 5 patients in a wing jointly, includes inline medical-term
// glosses (<= 20 words, <= 131 chars), and supports T3-T6 disputed chart swaps & cross-checks.
import { shuffle, pick } from './case-layout.js';

function medianOf(nums) {
  const s = nums.slice().sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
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
    partner: 34,
    domain: 'shock',
    title: 'Obstructive shock screen',
    question: 'Obstructive shock (blocked fill): CVP (venous pressure) > wing median AND BP < median. Highest HR?',
    fields: ['BP mmHg', 'CVP cm', 'HR bpm'],
    term: 'Obstructive shock pairs low arterial BP with high central venous pressure (CVP) because blood backs up behind a mechanical block.',
    buildWing(rng) {
      const s = pick(rng, [0, 2, 4]);
      return shuffle(rng, [
        [72 + s, 18, 134 + s], // BP<88, CVP>12 -> winner
        [68 + s, 16, 118 + s], // BP<88, CVP>12 -> runner-up
        [88 + s, 12, 146 + s], // median anchor
        [104 + s, 6, 152 + s], // trap: high HR, low CVP
        [96 + s, 8, 106 + s],  // stable
      ]);
    },
    scoreWing(rows) {
      const medBp = medianOf(rows.map(r => r.values[0]));
      const medCvp = medianOf(rows.map(r => r.values[1]));
      return rows.map(r => {
        const [bp, cvp, hr] = r.values;
        const ok = bp < medBp && cvp > medCvp;
        return {
          ...r,
          score: ok ? hr : 0,
          possible: true,
          reason: `BP ${bp} (med ${medBp}), CVP ${cvp} (med ${medCvp}), HR ${hr} — ${ok ? 'obstructive shock profile' : 'fails dual median screen'}.`,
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
      const gcs = [5, 7, 9, 10, 12];
      return shuffle(rng, [
        [x + y, 'Arrest', gcs[2]],
        [x + z, 'Arrest', gcs[3]],
        [x + w, 'Watch', gcs[1]], // winner: culprit x, GCS 7
        [x + v, 'Watch', gcs[4]], // culprit x, higher GCS 12
        [y + w, 'Watch', gcs[0]], // trap: lowest GCS 5, no culprit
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
      const base = pick(rng, [2, 3, 4]);
      return shuffle(rng, [
        ['Source', base, 8],
        ['Post', base + 1, 34], // winner
        ['Post', base + 2, 26], // runner-up
        ['Post', base - 1, 44], // trap: larger drop BEFORE failure
        ['Post', base + 3, 18],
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
    partner: 34,
    domain: 'shock',
    title: 'Sepsis biomarker screen',
    question: 'Reliable sepsis needs CRP (inflammation) > wing median AND WBC (white cells) > median. Highest Temp °C?',
    fields: ['CRP', 'WBC', 'Temp °C'],
    term: 'Independent corroboration combines C-reactive protein (CRP) and white blood cell count (WBC) to separate true sepsis from isolated fever.',
    buildWing(rng) {
      const s = pick(rng, [0, 2]);
      return shuffle(rng, [
        [18 + s, 17 + s, 39.4], // >12, >13 -> winner
        [16 + s, 15 + s, 38.7], // >12, >13 -> runner-up
        [12 + s, 13 + s, 39.8], // median anchor
        [6 + s, 8 + s, 40.2],   // trap: highest fever, normal labs
        [9 + s, 10 + s, 38.1],
      ]);
    },
    scoreWing(rows) {
      const medCrp = medianOf(rows.map(r => r.values[0]));
      const medWbc = medianOf(rows.map(r => r.values[1]));
      return rows.map(r => {
        const [crp, wbc, temp] = r.values;
        const ok = crp > medCrp && wbc > medWbc;
        return {
          ...r,
          score: ok ? Math.round(temp * 10) : 0,
          possible: true,
          reason: `CRP ${crp} (med ${medCrp}), WBC ${wbc} (med ${medWbc}), Temp ${temp}°C — ${ok ? 'corroborated sepsis' : 'uncorroborated'}.`,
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
    question: 'Prior shift: treat Pos (confirmed flu) bay with O₂ < wing median and highest Fever °C (pyrexia).',
    fields: ['Swab', 'O₂ %', 'Fever °C'],
    term: 'Combining rapid-swab confirmation with relative hypoxaemia updates clinical priority beyond isolated fever spikes.',
    buildWing(rng) {
      const s = pick(rng, [0, 1]);
      return shuffle(rng, [
        ['Pos', 86 + s, 39.2], // Pos, O2 < 90 -> winner
        ['Pos', 84 + s, 38.6], // Pos, O2 < 90 -> runner-up
        ['Pos', 94 + s, 39.8], // Pos, O2 > 90
        ['Neg', 90 + s, 40.1], // Neg, trap highest fever
        ['Neg', 96 + s, 38.1],
      ]);
    },
    scoreWing(rows) {
      const medO2 = medianOf(rows.map(r => r.values[1]));
      return rows.map(r => {
        const [swab, o2, fever] = r.values;
        const ok = swab === 'Pos' && o2 < medO2;
        return {
          ...r,
          score: ok ? Math.round(fever * 10) : 0,
          possible: true,
          reason: `Swab ${swab}, O₂ ${o2}% (med ${medO2}%), Fever ${fever}°C — ${ok ? 'qualifies for urgent antiviral/O₂' : 'excluded'}.`,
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
    title: 'Wing shock cutoff',
    question: 'Code bay sets wing shock cutoff (BP mmHg). Which Trauma bay sits below cutoff with highest Bleed mL?',
    fields: ['Role', 'BP/Cut', 'Bleed mL'],
    term: 'Deductive trauma rules apply the wing’s active hypotension threshold across every bay to route direct theatre priority.',
    buildWing(rng) {
      const cut = pick(rng, [88, 90, 92]);
      return shuffle(rng, [
        ['Code', cut, 100],
        ['Trauma', cut - 6, 700], // below cut -> winner
        ['Trauma', cut - 10, 500], // below cut -> runner-up
        ['Trauma', cut + 6, 950], // above cut -> trap
        ['Trauma', cut - 2, 350],
      ]);
    },
    scoreWing(rows) {
      const code = rows.filter(r => r.values[0] === 'Code');
      if (code.length !== 1) return null;
      const cut = code[0].values[1];
      return rows.map(r => {
        const [role, bp, bleed] = r.values;
        if (role === 'Code') {
          return { ...r, score: -999, possible: true, reason: `Code bay sets wing shock cutoff at BP < ${cut} mmHg.` };
        }
        const ok = bp < cut;
        return {
          ...r,
          score: ok ? bleed : 0,
          possible: true,
          reason: ok ? `BP ${bp} < cutoff ${cut} with ${bleed} mL blood loss.` : `BP ${bp} meets/exceeds cutoff ${cut}.`,
        };
      });
    },
  },
  {
    id: 'coupled-syllogism-overlap',
    number: 13,
    partner: 11,
    domain: 'triage',
    title: 'Red-over-Yellow rule',
    question: 'Admit Red (emergent) bays with Lactate (acid) > highest Yellow (delayed) Lactate. Which qualifies with highest HR?',
    fields: ['Tag', 'Lactate', 'HR bpm'],
    term: 'Syllogistic triage enforces that emergent Red admissions strictly surpass the worst acid load among delayed Yellow bays.',
    buildWing(rng) {
      const s = pick(rng, [0, 1]);
      return shuffle(rng, [
        ['Yellow', 5 + s, 138], // max Yellow lactate = 5+s
        ['Yellow', 3 + s, 104],
        ['Red', 7 + s, 132],    // winner: >5+s, HR 132
        ['Red', 8 + s, 118],    // runner-up: higher lactate so Tag swaps shift cleanly
        ['Red', 4 + s, 148],    // trap: highest HR, lactate <= max Yellow
      ]);
    },
    scoreWing(rows) {
      const yellows = rows.filter(r => r.values[0] === 'Yellow');
      if (!yellows.length) return null;
      const maxYellow = Math.max(...yellows.map(r => r.values[1]));
      return rows.map(r => {
        const [tag, lac, hr] = r.values;
        if (tag === 'Yellow') {
          return { ...r, score: -999, possible: true, reason: `Yellow bay (Lactate ${lac}); highest Yellow sets bar at ${maxYellow}.` };
        }
        const ok = lac > maxYellow;
        return {
          ...r,
          score: ok ? hr : 0,
          possible: true,
          reason: ok ? `Red bay Lactate ${lac} > Yellow max ${maxYellow}, HR ${hr}.` : `Red bay Lactate ${lac} does not exceed Yellow max ${maxYellow}.`,
        };
      });
    },
  },
  {
    id: 'coupled-conditional-branch',
    number: 14,
    partner: 51,
    domain: 'hemorrhage',
    title: 'Massive transfusion gate',
    question: 'Activate MTP (blood protocol) for Shock bays whose Bleed > highest Stable Bleed. Which has lowest Hgb?',
    fields: ['State', 'Bleed mL', 'Hgb g/dL'],
    term: 'Massive Transfusion Protocol (MTP) triggers when shock blood loss exceeds every stable bay’s loss, prioritizing lowest haemoglobin (Hgb).',
    buildWing(rng) {
      const s = pick(rng, [0, 50]);
      return shuffle(rng, [
        ['Stable', 600 + s, 11],
        ['Stable', 400 + s, 12],
        ['Shock', 850 + s, 7],  // winner: >600+s, Hgb 7
        ['Shock', 1000 + s, 8], // runner-up: highest bleed so State swaps shift cleanly
        ['Shock', 500 + s, 6],  // trap: lowest Hgb, bleed <= max Stable
      ]);
    },
    scoreWing(rows) {
      const stables = rows.filter(r => r.values[0] === 'Stable');
      if (!stables.length) return null;
      const maxStable = Math.max(...stables.map(r => r.values[1]));
      return rows.map(r => {
        const [state, bleed, hgb] = r.values;
        if (state === 'Stable') {
          return { ...r, score: -999, possible: true, reason: `Stable bay (${bleed} mL); max Stable bleed sets bar at ${maxStable} mL.` };
        }
        const ok = bleed > maxStable;
        return {
          ...r,
          score: ok ? 30 - hgb : 0,
          possible: true,
          reason: ok ? `Shock bleed ${bleed} mL > Stable max ${maxStable} mL, Hgb ${hgb} g/dL.` : `Shock bleed ${bleed} mL ≤ Stable max ${maxStable} mL.`,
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
      const s = pick(rng, [0, 2]);
      return shuffle(rng, [
        ['Index', 10 + s, 14 + s], // ref diff = -4
        ['Case', 16 + s, 10 + s],  // diff +6 -> dev 10 (winner)
        ['Case', 8 + s, 21 + s],   // diff -13 -> dev 9 (runner-up)
        ['Case', 12 + s, 16 + s],  // diff -4 -> dev 0
        ['Case', 20 + s, 22 + s],  // diff -2 -> dev 2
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
    question: 'Reserve bay pools plasma (clotting fluid) with one Trauma bay (sum ≥10 U). Which qualifying Trauma bay has lowest Hgb?',
    fields: ['Role', 'Units', 'Hgb g/dL'],
    term: 'Combinatorial pooling checks whether the wing’s reserve plasma combines with a bay’s ready units to hit the 10-unit resuscitation threshold.',
    buildWing(rng) {
      const pool = pick(rng, [2, 3, 4]);
      const need = 10 - pool;
      const hs = pick(rng, [0, 1, 2]);
      return shuffle(rng, [
        ['Reserve', pool, 13 + hs],
        ['Trauma', need, 7 + hs],      // exact 10 -> winner
        ['Trauma', need + 1, 8 + hs],  // >=10 -> runner-up
        ['Trauma', need - 1, 6 + hs],  // <10 -> trap lowest Hgb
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
    question: 'Model bay sets target HR−BP gap (shock analogy). Which Trauma bay’s HR−BP gap matches Model’s closest?',
    fields: ['Role', 'HR bpm', 'BP mmHg'],
    term: 'Structural analogy transfers the heart-rate-minus-blood-pressure tension from a known Model bay onto unfamiliar Trauma bays.',
    buildWing(rng) {
      const s = pick(rng, [0, 4]);
      return shuffle(rng, [
        ['Model', 120 + s, 80 + s],  // gap 40
        ['Trauma', 132 + s, 90 + s], // gap 42 (diff 2 -> winner)
        ['Trauma', 110 + s, 76 + s], // gap 34 (diff 6 -> runner-up)
        ['Trauma', 142 + s, 86 + s], // gap 56 (diff 16)
        ['Trauma', 98 + s, 72 + s],  // gap 26 (diff 14)
      ]);
    },
    scoreWing(rows) {
      const mod = rows.filter(r => r.values[0] === 'Model');
      if (mod.length !== 1) return null;
      const targetGap = mod[0].values[1] - mod[0].values[2];
      return rows.map(r => {
        const [role, hr, bp] = r.values;
        const gap = hr - bp;
        if (role === 'Model') {
          return { ...r, score: -999, possible: true, reason: `Model bay HR−BP gap is ${hr}−${bp}=${targetGap}.` };
        }
        const diff = Math.abs(gap - targetGap);
        return {
          ...r,
          score: 200 - diff,
          possible: true,
          reason: `HR−BP gap ${gap} differs from Model (${targetGap}) by ${diff}.`,
        };
      });
    },
  },
  {
    id: 'coupled-anomaly-median',
    number: 22,
    partner: 34,
    domain: 'airway',
    title: 'Paradoxical tachypnoea',
    question: 'Anomaly: fast RR (breaths/min) usually drops O₂. Which bay exceeds wing median on BOTH RR and O₂ with highest HR?',
    fields: ['RR /min', 'O₂ %', 'HR bpm'],
    term: 'Rapid breathing with high oxygen saturation breaks the typical hypoxia pattern, pointing to pain, anxiety, or metabolic acidosis.',
    buildWing(rng) {
      const s = pick(rng, [0, 1]);
      return shuffle(rng, [
        [28 + s, 96, 132], // >22, >92 -> winner
        [26 + s, 94, 118], // >22, >92 -> runner-up
        [22 + s, 92, 144], // median anchor
        [16 + s, 88, 150], // trap: highest HR, low RR/O2
        [18 + s, 90, 106],
      ]);
    },
    scoreWing(rows) {
      const medRr = medianOf(rows.map(r => r.values[0]));
      const medO2 = medianOf(rows.map(r => r.values[1]));
      return rows.map(r => {
        const [rr, o2, hr] = r.values;
        const ok = rr > medRr && o2 > medO2;
        return {
          ...r,
          score: ok ? hr : 0,
          possible: true,
          reason: `RR ${rr} (med ${medRr}), O₂ ${o2}% (med ${medO2}%), HR ${hr} — ${ok ? 'paradoxical high-RR/high-O₂ anomaly' : 'expected pattern'}.`,
        };
      });
    },
  },
  {
    id: 'coupled-higher-order-gap',
    number: 25,
    partner: 21,
    domain: 'neuro-tox',
    title: 'Skull pressure surge',
    question: 'Track ICP (skull pressure) rise (Now−Pre). Among bays rising strictly above wing median, whose BP is lowest?',
    fields: ['Pre ICP', 'Now ICP', 'BP mmHg'],
    term: 'Higher-order relational triage compares each bay’s rate of pressure change against the wing median before isolating poor brain perfusion.',
    buildWing(rng) {
      const s = pick(rng, [0, 1]);
      return shuffle(rng, [
        [10 + s, 20 + s, 84], // rise 10 > med 5 -> winner (BP 84)
        [14 + s, 22 + s, 92], // rise 8 > med 5 -> runner-up (BP 92)
        [12 + s, 17 + s, 76], // rise 5 = med -> trap lowest BP
        [16 + s, 19 + s, 78], // rise 3 < med -> trap lower BP
        [19 + s, 21 + s, 104], // rise 2 < med
      ]);
    },
    scoreWing(rows) {
      const rises = rows.map(r => r.values[1] - r.values[0]);
      const medRise = medianOf(rises);
      return rows.map((r, i) => {
        const [pre, now, bp] = r.values;
        const rise = rises[i];
        const ok = rise > medRise;
        return {
          ...r,
          score: ok ? 200 - bp : 0,
          possible: true,
          reason: `ICP rose +${rise} (${pre}→${now}, wing med +${medRise}), BP ${bp} mmHg.`,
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
      const s = pick(rng, [0, 2]);
      return shuffle(rng, [
        [1, 13 + s, 8 + s],  // Tier 1, margin 5 -> winner
        [1, 14 + s, 7 + s],  // Tier 1, margin 7 -> runner-up
        [2, 11 + s, 10 + s], // Tier 2, margin 1 -> trap!
        [2, 16 + s, 6 + s],
        [3, 15 + s, 5 + s],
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
      const others = [1, 2, 3, 4, 5].filter(b => b !== center);
      const adj = others.filter(b => Math.abs(b - center) === 1);
      const far = others.filter(b => Math.abs(b - center) > 1);
      return shuffle(rng, [
        ['Cough', center, 96],
        ['Watch', adj[0], 87], // adjacent -> winner
        ['Watch', adj[1], 91], // adjacent -> runner-up
        ['Watch', far[0], 82], // non-adjacent trap lowest O2
        ['Watch', far[1], 84], // non-adjacent trap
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
    title: 'Clot-buster deadline',
    question: 'Cutoff bay sets tPA (clot-buster) deadline hour. Which Arrive bay beats Cutoff (<) with highest NIH (stroke) score?',
    fields: ['Role', 'Hour', 'NIH score'],
    term: 'Thrombolysis (tPA) dissolves stroke clots safely only before the time cutoff; late arrivals risk fatal brain haemorrhage.',
    buildWing(rng) {
      const cut = pick(rng, [4, 5]);
      return shuffle(rng, [
        ['Cutoff', cut, 6],
        ['Arrive', cut - 2, 16], // beats cutoff -> winner
        ['Arrive', cut - 1, 12], // beats cutoff -> runner-up
        ['Arrive', cut + 1, 22], // late trap!
        ['Arrive', cut + 2, 19],
      ]);
    },
    scoreWing(rows) {
      const cutRow = rows.filter(r => r.values[0] === 'Cutoff');
      if (cutRow.length !== 1) return null;
      const deadline = cutRow[0].values[1];
      return rows.map(r => {
        const [role, hr, nih] = r.values;
        if (role === 'Cutoff') {
          return { ...r, score: -999, possible: true, reason: `Cutoff sets wing tPA window at < hour ${deadline}.` };
        }
        const ok = hr < deadline;
        return {
          ...r,
          score: ok ? nih : 0,
          possible: true,
          reason: ok ? `Arrived at ${hr}h (< ${deadline}h cutoff), NIH stroke score ${nih}.` : `Arrived at ${hr}h, missing < ${deadline}h cutoff.`,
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
        [['Control', 4, 4], ['Patient', 5, 3], ['Patient', 7, 2], ['Patient', 6, 3], ['Patient', 3, 4]],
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
    title: 'Two-hour BP forecast',
    question: 'Forecast 2h BP = Now − 2×Drop. Among bays strictly below wing median forecast, whose Lactate (acid) is highest?',
    fields: ['Now BP', 'Drop/h', 'Lactate'],
    term: 'Projecting each bay’s blood pressure two hours forward isolates impending shock before the current reading crosses a hard floor.',
    buildWing(rng) {
      const s = pick(rng, [0, 4]);
      return shuffle(rng, [
        [90 + s, 12, 8],  // F=66 < med 76 -> winner (Lac 8)
        [96 + s, 13, 6],  // F=70 < med 76 -> runner-up (Lac 6)
        [94 + s, 9, 9],   // F=76 = med -> trap
        [102 + s, 8, 10], // F=86 > med -> trap highest Lac
        [108 + s, 10, 5], // F=88 > med
      ]);
    },
    scoreWing(rows) {
      const forecasts = rows.map(r => r.values[0] - 2 * r.values[1]);
      const medF = medianOf(forecasts);
      return rows.map((r, i) => {
        const [bp, drop, lac] = r.values;
        const f = forecasts[i];
        const ok = f < medF;
        return {
          ...r,
          score: ok ? lac : 0,
          possible: true,
          reason: `2h BP forecast ${bp}−2×${drop}=${f} (wing med ${medF}), Lactate ${lac}.`,
        };
      });
    },
  },
  {
    id: 'coupled-prognosis-arc',
    number: 38,
    partner: 37,
    domain: 'neuro-tox',
    title: 'Coma recovery arc',
    question: 'GCS (coma) gain = Now − Admit. Among bays below wing median gain, whose ICP (skull pressure) is highest?',
    fields: ['Admit', 'Now', 'ICP'],
    term: 'Comparing Glasgow Coma Scale (GCS) trajectories against the wing median flags non-recovering head injuries with elevated skull pressure.',
    buildWing(rng) {
      const s = pick(rng, [0, 1, 2]);
      const icpS = pick(rng, [0, 2, 4]);
      return shuffle(rng, [
        [6 + s, 8 + s, 24 + icpS],
        [5 + s, 6 + s, 19 + icpS],
        [7 + s, 10 + s, 27 + icpS],
        [8 + s, 12 + s, 29 + icpS],
        [9 + s, 14 + s, 15 + icpS],
      ]);
    },
    scoreWing(rows) {
      const gains = rows.map(r => r.values[1] - r.values[0]);
      const medGain = medianOf(gains);
      return rows.map((r, i) => {
        const [admit, now, icp] = r.values;
        const gain = gains[i];
        const ok = gain < medGain;
        return {
          ...r,
          score: ok ? icp : 0,
          possible: true,
          reason: `GCS gain +${gain} (${admit}→${now}, wing med +${medGain}), ICP ${icp}.`,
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
    question: 'Index bay sets wing lung-efficiency cap (PaO₂ ÷ O₂ L). Which Trauma bay sits strictly below cap with highest ratio?',
    fields: ['Role', 'PaO₂', 'O₂ L'],
    term: 'Dividing arterial oxygen (PaO₂) by delivered oxygen flow measures gas-exchange efficiency across the wing.',
    buildWing(rng) {
      const tpl = pick(rng, [
        [['Index', 120, 4], ['Trauma', 140, 5], ['Trauma', 150, 6], ['Trauma', 96, 3], ['Trauma', 70, 2]],
        [['Index', 100, 4], ['Trauma', 120, 5], ['Trauma', 132, 6], ['Trauma', 84, 3], ['Trauma', 60, 2]],
        [['Index', 140, 4], ['Trauma', 165, 5], ['Trauma', 180, 6], ['Trauma', 114, 3], ['Trauma', 80, 2]],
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
    partner: 34,
    domain: 'shock',
    title: 'Renal-pressor feedback',
    question: 'Shock loop: Urine < wing median AND Pressor (BP drug) > wing median. Which looping bay has highest Lactate?',
    fields: ['Urine mL', 'Pressor', 'Lactate'],
    term: 'Escalating vasopressors paired with falling urine output signal a dangerous organ-perfusion feedback loop.',
    buildWing(rng) {
      const uS = pick(rng, [0, 5, 10]);
      const pS = pick(rng, [0, 2, 4]);
      const lS = pick(rng, [0, 1, 2]);
      return shuffle(rng, [
        [15 + uS, 16 + pS, 8 + lS],
        [20 + uS, 14 + pS, 6 + lS],
        [30 + uS, 10 + pS, 9 + lS],
        [45 + uS, 4 + pS, 11 + lS],
        [50 + uS, 6 + pS, 5 + lS],
      ]);
    },
    scoreWing(rows) {
      const medUrine = medianOf(rows.map(r => r.values[0]));
      const medPressor = medianOf(rows.map(r => r.values[1]));
      return rows.map(r => {
        const [urine, pressor, lac] = r.values;
        const ok = urine < medUrine && pressor > medPressor;
        return {
          ...r,
          score: ok ? lac : 0,
          possible: true,
          reason: `Urine ${urine} mL (med ${medUrine}), Pressor ${pressor} (med ${medPressor}), Lactate ${lac}.`,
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
    title: 'Theatre time ceiling',
    question: 'Cap bay sets wing OR (theatre) time ceiling. Which Case bay fits ≤Cap with highest Net Gain?',
    fields: ['Role', 'OR min', 'Net Gain'],
    term: 'Optimisation under surgical time caps rejects over-budget operations and selects the highest net survival gain inside the window.',
    buildWing(rng) {
      const s = pick(rng, [0, 5]);
      return shuffle(rng, [
        ['Cap', 30 + s, 1],
        ['Case', 25 + s, 8], // <=30+s -> winner
        ['Case', 20 + s, 6], // <=30+s -> runner-up
        ['Case', 35 + s, 10], // >30+s -> trap highest gain
        ['Case', 15 + s, 4],
      ]);
    },
    scoreWing(rows) {
      const capRow = rows.filter(r => r.values[0] === 'Cap');
      if (capRow.length !== 1) return null;
      const cap = capRow[0].values[1];
      return rows.map(r => {
        const [role, mins, gain] = r.values;
        if (role === 'Cap') {
          return { ...r, score: -999, possible: true, reason: `Cap bay sets wing OR ceiling at ≤ ${cap} min.` };
        }
        const ok = mins <= cap;
        return {
          ...r,
          score: ok ? gain : 0,
          possible: true,
          reason: ok ? `OR ${mins} min fits ≤ ${cap} min cap; Net Gain ${gain}.` : `OR ${mins} min exceeds ${cap} min cap.`,
        };
      });
    },
  },
  {
    id: 'coupled-risk-threshold',
    number: 49,
    partner: 33,
    domain: 'neuro-tox',
    title: 'Clot vs bleed gate',
    question: 'Index bay sets wing clot-buster (tPA) gate: qualify only if Clot > Index AND Bleed < Index. Highest Clot?',
    fields: ['Role', 'Clot', 'Bleed'],
    term: 'Risk-based thrombolysis balances stroke severity against haemorrhage danger relative to the wing’s calibrated index case.',
    buildWing(rng) {
      const cS = pick(rng, [0, 1, 2]);
      const bS = pick(rng, [0, 1, 2]);
      return shuffle(rng, [
        ['Index', 5 + cS, 6 + bS],
        ['Bay', 8 + cS, 4 + bS],
        ['Bay', 7 + cS, 3 + bS],
        ['Bay', 9 + cS, 7 + bS],
        ['Bay', 4 + cS, 8 + bS],
      ]);
    },
    scoreWing(rows) {
      const idx = rows.filter(r => r.values[0] === 'Index');
      if (idx.length !== 1) return null;
      const [, minClot, maxBleed] = idx[0].values;
      return rows.map(r => {
        const [role, clot, bleed] = r.values;
        if (role === 'Index') {
          return { ...r, score: -999, possible: true, reason: `Index gate requires Clot > ${minClot} and Bleed < ${maxBleed}.` };
        }
        const ok = clot > minClot && bleed < maxBleed;
        return {
          ...r,
          score: ok ? clot : 0,
          possible: true,
          reason: ok ? `Clot ${clot} > ${minClot} and Bleed ${bleed} < ${maxBleed}.` : `Fails Index gate (Clot ${clot}, Bleed ${bleed}).`,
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
    question: 'Shock dominance (Condorcet): one bay is sicker than EVERY peer on ≥2 axes (lower BP, higher HR, higher Lac). Who?',
    fields: ['BP mmHg', 'HR bpm', 'Lactate'],
    term: 'A Condorcet shock leader beats every peer in head-to-head majority across BP, heart rate, and lactate—even without holding any single extreme.',
    buildWing(rng) {
      const s = pick(rng, [0, 2]);
      return shuffle(rng, [
        [76 + s, 134, 8], // Condorcet winner (beats all 4 peers on >=2 axes!)
        [72 + s, 126, 7], // lowest BP trap (HR swap makes it winner)
        [82 + s, 140, 6], // highest HR trap (Lac swap makes it winner)
        [84 + s, 130, 9], // highest Lac trap (BP swap makes it winner)
        [94 + s, 112, 5], // stable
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
        const [bp, hr, lac] = r.values;
        const isSole = r === sole;
        const losses = rows.filter(b => b !== r && !beats(r, b)).length;
        return {
          ...r,
          score: isSole ? 1 : 0,
          possible: true,
          reason: isSole
            ? `Condorcet shock leader (BP ${bp}, HR ${hr}, Lac ${lac}): sicker than all 4 peers on ≥2 of 3 axes.`
            : `BP ${bp}, HR ${hr}, Lac ${lac}: loses/ties majority against ${losses} peer${losses === 1 ? '' : 's'}.`,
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
        ['Thesis', 7 + nS, 4 + gS],
        ['Anti', 3 + nS, 6 + gS],
        ['Case', 8 + nS, 9 + gS],
        ['Case', 9 + nS, 7 + gS],
        ['Case', 10 + nS, 5 + gS],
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
        [['Index', 5, 10], ['Shock', 6, 8], ['Shock', 4, 11], ['Shock', 7, 9], ['Shock', 3, 13]],
        [['Index', 6, 10], ['Shock', 7, 8], ['Shock', 5, 11], ['Shock', 8, 9], ['Shock', 4, 13]],
        [['Index', 5, 11], ['Shock', 6, 9], ['Shock', 4, 13], ['Shock', 7, 8], ['Shock', 3, 14]],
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
    question: 'Wing O₂ manifold (pipe) supplies 40 L/min; Vent-1 draws first. Which Wait bay fits left flow with lowest SpO₂?',
    fields: ['Role', 'Need L', 'SpO₂ %'],
    term: 'Emergent wall-oxygen capacity limits couple every waiting patient’s airway rescue to what the ventilated bay leaves in the manifold.',
    buildWing(rng) {
      const vNeed = pick(rng, [16, 18, 20]);
      const left = 40 - vNeed;
      const oS = pick(rng, [-2, 0, 2]);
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
        const [role, need, spo2] = r.values;
        if (role === 'Vent-1') {
          return { ...r, score: -999, possible: true, reason: `Vent-1 draws ${need} of 40 L/min, leaving ${left} L/min.` };
        }
        const ok = need <= left;
        return {
          ...r,
          score: ok ? 120 - spo2 : 0,
          possible: true,
          reason: ok ? `Needs ${need} L/min (≤${left} left), SpO₂ ${spo2}%.` : `Needs ${need} L/min, exceeding ${left} L/min left.`,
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
      return shuffle(rng, [
        [shared, 'Crit', 6],
        [shared, 'Crit', 8],
        [shared, 'Watch', 7], // winner
        [shared, 'Watch', 4], // runner-up
        [other, 'Watch', 9],  // trap highest distress, wrong proxy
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
    title: 'Autonomy vs ICU need',
    question: 'Honor DNR (no-CPR). Admit Full-code bays whose Need exceeds highest DNR bay’s Need; among those, highest Gain?',
    fields: ['Code', 'Need', 'Gain'],
    term: 'Respecting Do-Not-Resuscitate (DNR) orders protects autonomy while directing scarce ICU beds to consenting patients with superior need and gain.',
    buildWing(rng) {
      const nS = pick(rng, [0, 1, 2]);
      const gS = pick(rng, [0, 1, 2]);
      return shuffle(rng, [
        ['DNR', 6 + nS, 9 + gS],
        ['DNR', 4 + nS, 8 + gS],
        ['Full', 8 + nS, 7 + gS],
        ['Full', 9 + nS, 5 + gS],
        ['Full', 5 + nS, 10 + gS],
      ]);
    },
    scoreWing(rows) {
      const dnrs = rows.filter(r => r.values[0] === 'DNR');
      if (!dnrs.length) return null;
      const maxDnr = Math.max(...dnrs.map(r => r.values[1]));
      return rows.map(r => {
        const [code, need, gain] = r.values;
        if (code === 'DNR') {
          return { ...r, score: -999, possible: true, reason: `DNR order honored (Need ${need}); highest DNR Need is ${maxDnr}.` };
        }
        const ok = need > maxDnr;
        return {
          ...r,
          score: ok ? gain : 0,
          possible: true,
          reason: ok ? `Full-code Need ${need} > DNR max ${maxDnr}, Gain ${gain}.` : `Full-code Need ${need} ≤ DNR max ${maxDnr}.`,
        };
      });
    },
  },
  {
    id: 'coupled-pragmatic-shift',
    number: 67,
    partner: 46,
    domain: 'triage',
    title: 'Pragmatic quick-impact',
    question: 'Pragmatic triage (doable now): Prep min < wing median AND Impact > wing median. Which qualifying bay has highest Acuity?',
    fields: ['Prep m', 'Impact', 'Acuity'],
    term: 'Pragmatic triage balances feasibility (fast setup) against clinical impact across the active wing before ranking acuity.',
    buildWing(rng) {
      const pS = pick(rng, [0, 2, 4]);
      const iS = pick(rng, [0, 1, 2]);
      const aS = pick(rng, [0, 1, 2]);
      return shuffle(rng, [
        [4 + pS, 9 + iS, 8 + aS],
        [6 + pS, 8 + iS, 6 + aS],
        [8 + pS, 6 + iS, 9 + aS],
        [12 + pS, 4 + iS, 10 + aS],
        [10 + pS, 5 + iS, 5 + aS],
      ]);
    },
    scoreWing(rows) {
      const medPrep = medianOf(rows.map(r => r.values[0]));
      const medImpact = medianOf(rows.map(r => r.values[1]));
      return rows.map(r => {
        const [prep, impact, acuity] = r.values;
        const ok = prep < medPrep && impact > medImpact;
        return {
          ...r,
          score: ok ? acuity : 0,
          possible: true,
          reason: `Prep ${prep}m (med ${medPrep}), Impact ${impact} (med ${medImpact}), Acuity ${acuity}.`,
        };
      });
    },
  },
  {
    id: 'coupled-contextual-unit',
    number: 68,
    partner: 15,
    domain: 'triage',
    title: 'Local baseline context',
    question: 'Norm bay sets wing baseline (context). Which Bay worsens BOTH (BP<Norm, HR>Norm) with highest HR?',
    fields: ['Role', 'BP mmHg', 'HR bpm'],
    term: 'Contextual reasoning calibrates danger relative to the unit’s baseline norm rather than relying on one static cutoff.',
    buildWing(rng) {
      const s = pick(rng, [0, 4]);
      return shuffle(rng, [
        ['Norm', 100 + s, 96],
        ['Bay', 84 + s, 128],  // worse on both -> winner (HR 128)
        ['Bay', 88 + s, 120],  // worse on both -> runner-up (HR 120)
        ['Bay', 108 + s, 136], // BP>=Norm -> trap highest HR
        ['Bay', 112 + s, 88],  // enables Role swap!
      ]);
    },
    scoreWing(rows) {
      const norm = rows.filter(r => r.values[0] === 'Norm');
      if (norm.length !== 1) return null;
      const [, normBp, normHr] = norm[0].values;
      return rows.map(r => {
        const [role, bp, hr] = r.values;
        if (role === 'Norm') {
          return { ...r, score: -999, possible: true, reason: `Wing baseline Norm is BP ${normBp}, HR ${normHr}.` };
        }
        const ok = bp < normBp && hr > normHr;
        return {
          ...r,
          score: ok ? hr : 0,
          possible: true,
          reason: ok ? `Worse than Norm on both (BP ${bp} < ${normBp}, HR ${hr} > ${normHr}).` : `Does not worsen both Norm benchmarks (BP ${bp}, HR ${hr}).`,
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
    question: 'Guard against anchoring bias (loudest symptom): drop highest Pain bay; among remaining 4, highest HR−BP (shock gap)?',
    fields: ['Pain', 'HR bpm', 'BP mmHg'],
    term: 'Metacognitive triage deliberately sets aside the loudest pain complaint to audit objective haemodynamic shock across the rest of the wing.',
    buildWing(rng) {
      const hS = pick(rng, [0, 4, 8]);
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
        const [pain, hr, bp] = r.values;
        const gap = hr - bp;
        if (r === loudest) {
          return { ...r, score: -999, possible: true, reason: `Dropped as loudest Pain (${pain}/10) to avoid anchoring bias.` };
        }
        return {
          ...r,
          score: gap + 100,
          possible: true,
          reason: `Remaining bay (Pain ${pain}): shock gap HR−BP = ${hr}−${bp}=${gap}.`,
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
      return shuffle(rng, [
        [35 + sS, 78 + oS, 96 + oS],
        [82 + sS, 85 + oS, 95 + oS],
        [74 + sS, 88 + oS, 94 + oS],
        [91 + sS, 90 + oS, 93 + oS],
        [68 + sS, 90 + oS, 90 + oS],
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
    title: 'Falsify benign BP claim',
    question: 'Falsify “Only BP < Control bleeds badly.” Which Trauma bay has BP ≥ Control (normotensive) with highest Bleed mL?',
    fields: ['Role', 'BP mmHg', 'Bleed mL'],
    term: 'Falsification hunts for normotensive occult haemorrhage—patients bleeding heavily despite normal blood pressure.',
    buildWing(rng) {
      const s = pick(rng, [0, 4]);
      return shuffle(rng, [
        ['Control', 92 + s, 200],
        ['Trauma', 96 + s, 850],  // BP>=Control -> winner
        ['Trauma', 102 + s, 700], // BP>=Control -> runner-up
        ['Trauma', 82 + s, 950],  // BP<Control -> trap highest bleed
        ['Trauma', 86 + s, 600],
      ]);
    },
    scoreWing(rows) {
      const ctrl = rows.filter(r => r.values[0] === 'Control');
      if (ctrl.length !== 1) return null;
      const refBp = ctrl[0].values[1];
      return rows.map(r => {
        const [role, bp, bleed] = r.values;
        if (role === 'Control') {
          return { ...r, score: -999, possible: true, reason: `Control sets BP benchmark at ${refBp} mmHg.` };
        }
        const ok = bp >= refBp;
        return {
          ...r,
          score: ok ? bleed : 0,
          possible: true,
          reason: ok ? `Falsifier: BP ${bp} ≥ ${refBp} yet bleeding ${bleed} mL.` : `BP ${bp} < ${refBp} (does not falsify claim).`,
        };
      });
    },
  },
  {
    id: 'coupled-nonmonotonic-revoke',
    number: 77,
    partner: 3,
    domain: 'neuro-tox',
    title: 'ICP response update',
    question: 'Non-monotonic update: withdraw bays whose ICP (skull) drop (Old−New) exceeds wing median. Among rest, worst Shift mm?',
    fields: ['Old ICP', 'New ICP', 'Shift mm'],
    term: 'Non-monotonic reassessment withdraws patients responding faster than the wing median to focus neurosurgery on refractory brain shift.',
    buildWing(rng) {
      const iS = pick(rng, [0, 2, 4]);
      const shS = pick(rng, [0, 1, 2]);
      return shuffle(rng, [
        [22 + iS, 24 + iS, 9 + shS],
        [20 + iS, 21 + iS, 7 + shS],
        [18 + iS, 17 + iS, 5 + shS],
        [24 + iS, 19 + iS, 11 + shS],
        [26 + iS, 20 + iS, 10 + shS],
      ]);
    },
    scoreWing(rows) {
      const drops = rows.map(r => r.values[0] - r.values[1]);
      const medDrop = medianOf(drops);
      return rows.map((r, i) => {
        const [oldI, newI, shift] = r.values;
        const drop = drops[i];
        const kept = drop <= medDrop;
        return {
          ...r,
          score: kept ? shift : 0,
          possible: true,
          reason: kept
            ? `ICP drop ${drop >= 0 ? '+' : ''}${drop} (≤ med ${medDrop}): kept, Shift ${shift} mm.`
            : `ICP drop +${drop} exceeds wing median (+${medDrop}): withdrawn.`,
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
    question: 'Capstone: Ref bay sets wing Lactate (acid) floor. Which Trauma bay strictly exceeds Ref Lactate with lowest BP?',
    fields: ['Role', 'Lactate', 'BP mmHg'],
    term: 'Integrative triage combines relative acid screening against a reference bay with haemodynamic shock prioritization.',
    buildWing(rng) {
      const s = pick(rng, [0, 1]);
      return shuffle(rng, [
        ['Ref', 4 + s, 102],
        ['Trauma', 7 + s, 78], // >Ref, BP 78 -> winner
        ['Trauma', 8 + s, 84], // >Ref, BP 84 -> runner-up
        ['Trauma', 3 + s, 72], // <=Ref -> trap lowest BP
        ['Trauma', 2 + s, 94], // enables Role swap!
      ]);
    },
    scoreWing(rows) {
      const ref = rows.filter(r => r.values[0] === 'Ref');
      if (ref.length !== 1) return null;
      const floor = ref[0].values[1];
      return rows.map(r => {
        const [role, lac, bp] = r.values;
        if (role === 'Ref') {
          return { ...r, score: -999, possible: true, reason: `Ref bay sets wing Lactate floor at > ${floor}.` };
        }
        const ok = lac > floor;
        return {
          ...r,
          score: ok ? 200 - bp : 0,
          possible: true,
          reason: ok ? `Lactate ${lac} > Ref ${floor}, BP ${bp} mmHg.` : `Lactate ${lac} ≤ Ref ${floor}.`,
        };
      });
    },
  },
]);
