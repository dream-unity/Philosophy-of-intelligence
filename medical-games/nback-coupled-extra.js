// 42 additional Symmetric 3-Patient Peer-Coupled N-Back Clinical Models
// completing 80/80 coverage across all 8 reasoning families and all 3 clinical phases.
// Every model is 100% structurally symmetric, varies across seeds (0 static models),
// stays strictly <= 20 words & <= 131 chars with inline glosses, and keeps rendered
// N-Back trials (including 3-line handoffs) <= 45 words.
import { pick, shuffle } from './case-layout.js';
import {
  assignSlots,
  buildCondorcet,
  buildMillsTriad,
  buildTriangle,
  buildFeasiblePair,
  buildRivalGame,
  buildDiscrepancyDrop,
  buildPathwayCascade,
  buildConfounderShift,
  buildScalingInvariant,
  buildMeanIntersection,
} from './nback-coupled-helpers.js';

export const EXTRA_NBACK_COUPLED_MODELS = Object.freeze([
  // =========================================================================
  // FAMILY 1 · DIAGNOSTIC & INVESTIGATIVE (#4, #7, #10)
  // =========================================================================
  {
    id: 'nb-hypo-bolus-law',
    number: 4,
    partner: 40,
    domain: 'shock',
    title: 'Poiseuille vessel flow',
    question: 'Poiseuille (vessel) flow = BP × Rad⁴. Drop highest-flow bay; between other 2, higher Acid (lactate)?',
    fields: ['Rad', 'BP', 'Acid'],
    term: 'Poiseuille’s law scales vascular flow with radius to the fourth power (r⁴), so wider vessels carry far more flow even at lower arterial pressure.',
    build(rng, names, winIdx) {
      const bS = pick(rng, [0, 4, 8, 12]);
      const aS = pick(rng, [0, 1, 2, 3]);
      const swapPair = rng() < 0.5;
      const trapHigh = rng() < 0.5;
      const wBP = swapPair ? 124 + bS : 108 + bS;
      const r1BP = swapPair ? 108 + bS : 124 + bS;
      const r2Row = [2, 68 + bS, trapHigh ? 10 + aS : 4 + aS];
      const wRow = [1, wBP, trapHigh ? 8 + aS : 10 + aS];
      const r1Row = [1, r1BP, trapHigh ? 5 + aS : 7 + aS];
      const { rows, r1, r2 } = assignSlots(winIdx, wRow, r1Row, r2Row, rng);
      return {
        rows,
        reasons: rows.map((v, i) => {
          const flow = v[1] * (v[0] ** 4);
          if (i === r2) return `Dropped: highest Poiseuille flow (${v[1]}×${v[0]}⁴=${flow}; Acid ${v[2]}).`;
          if (i === winIdx) return `Low flow (${flow}); higher Acid (${v[2]} vs ${rows[r1][2]}).`;
          return `Low flow (${flow}), but lower Acid (${v[2]} vs ${rows[winIdx][2]}).`;
        }),
      };
    },
  },
  {
    id: 'nb-mech-shunt-condorcet',
    number: 7,
    partner: 25,
    domain: 'airway',
    title: 'Alveolar shunt pathway',
    question: 'Cascade (A→B→C): + boosts, − blocks. Two bays share the same net O₂ effect; who flips it?',
    fields: ['Step1', 'Step2', 'O₂'],
    term: 'Mechanistic gas-exchange tracing multiplies consecutive excitatory (+) and inhibitory (−) steps to catch the lone opposing shunt outcome.',
    build(rng, names, winIdx) {
      return buildPathwayCascade(rng, winIdx, { effectName: 'O₂ delivery', vitalBase: 86, vitalStep: 3 });
    },
  },
  {
    id: 'nb-bayes-pathogen',
    number: 10,
    partner: 33,
    domain: 'airway',
    title: 'Outbreak pathogen triad',
    question: 'Top-2 Fever bays share 1 pathogen (germ). Between those 2 carriers, who has lower O₂?',
    fields: ['Germs', 'Temp', 'O₂'],
    term: 'Intersecting the two febrile bays updates pathogen likelihood before selecting the more hypoxic carrier.',
    build(rng, names, winIdx) {
      const [x, y, z] = shuffle(rng, ['A', 'B', 'C', 'D']);
      const [t1, t2] = shuffle(rng, pick(rng, [[39.1, 39.7], [39.3, 39.9], [38.9, 39.5]]));
      const oS = pick(rng, [-3, -1, 1, 3]);
      const trapLow = rng() < 0.5;
      const wO2 = trapLow ? 86 + oS : 82 + oS;
      const r1O2 = trapLow ? 91 + oS : 87 + oS;
      const r2O2 = trapLow ? 82 + oS : 93 + oS;
      const { rows } = assignSlots(winIdx, [x + y, t1, wO2], [x + z, t2, r1O2], [y + z, 37.1, r2O2], rng);
      return {
        rows,
        reasons: rows.map((r, i) => {
          const [pair, temp, o2] = r;
          if (i === winIdx) return `Top-2 Fever isolate pathogen ${x}; ${pair} has lower O₂ (${o2}%) among carriers.`;
          if (pair.includes(x)) return `Carries pathogen ${x} (${pair}, ${temp}°C), but higher O₂ (${o2}%).`;
          return `Normal Temp (${temp}°C) rules out pathogen ${x} (O₂ ${o2}%).`;
        }),
      };
    },
  },

  // =========================================================================
  // FAMILY 2 · LOGICAL & FORMAL (#11, #12, #13, #14, #16, #18)
  // =========================================================================
  {
    id: 'nb-deductive-or-pair',
    number: 11,
    partner: 13,
    domain: 'triage',
    title: 'Shared 14-min OR pair',
    question: 'One OR (theatre) has 14 min left. Find unique pair with Op ≤14; higher Bleed?',
    fields: ['Op', 'Bleed', 'Wait'],
    term: 'Deductive scheduling eliminates unpairable surgical durations exceeding 14 minutes before choosing the heavier bleed.',
    build(rng, names, winIdx) {
      const need = pick(rng, [[6, 8, 9], [5, 9, 10], [6, 7, 9]]);
      const bS = pick(rng, [0, 50, 100]);
      const wS = pick(rng, [0, 2, 4]);
      return buildFeasiblePair(rng, winIdx, {
        cap: 14,
        needTriplet: need,
        prioTriplet: [550 + bS, 750 + bS, 950 + bS],
        auxTriplet: [18 + wS, 12 + wS, 6 + wS],
        unit: ' m',
        prioName: 'Bleed',
      });
    },
  },
  {
    id: 'nb-inductive-clearance',
    number: 12,
    partner: 40,
    domain: 'neuro-tox',
    title: 'Half-life toxin decay',
    question: 'Toxin halves each cycle (Dose ÷ 2^Cyc). Drop lowest residual bay; between other 2, younger Age?',
    fields: ['Dose', 'Cyc', 'Age'],
    term: 'Exponential half-life clearance divides toxin load by 2^Cycles, so a huge older overdose can drop below a fresher smaller exposure.',
    build(rng, names, winIdx) {
      const m = pick(rng, [1, 2, 3]);
      const aS = pick(rng, [0, 3, 6, 9]);
      const swapPair = rng() < 0.5;
      const trapYoung = rng() < 0.5;
      const pA = [120 * m, 1];
      const pB = [160 * m, 2];
      const wP = swapPair ? pB : pA;
      const r1P = swapPair ? pA : pB;
      const r2Row = [240 * m, 3, trapYoung ? 26 + aS : 72 + aS];
      const wRow = [wP[0], wP[1], trapYoung ? 42 + aS : 28 + aS];
      const r1Row = [r1P[0], r1P[1], trapYoung ? 64 + aS : 52 + aS];
      const { rows, r1, r2 } = assignSlots(winIdx, wRow, r1Row, r2Row, rng);
      return {
        rows,
        reasons: rows.map((v, i) => {
          const rem = v[0] / (1 << v[1]);
          if (i === r2) return `Dropped: lowest residual (${v[0]}÷2^${v[1]}=${rem}; Age ${v[2]}).`;
          if (i === winIdx) return `High residual (${rem}); younger Age (${v[2]} vs ${rows[r1][2]}).`;
          return `High residual (${rem}), but older Age (${v[2]} vs ${rows[winIdx][2]}).`;
        }),
      };
    },
  },
  {
    id: 'nb-syllogism-evac',
    number: 13,
    partner: 11,
    domain: 'triage',
    title: 'Dual-vital evacuation rule',
    question: 'Chopper requires BOTH Shock and Acuity strictly above the 3-bay mean (average). Who qualifies?',
    fields: ['Shock', 'Acuity', 'Wait'],
    term: 'Syllogistic triage intersects two above-mean vital rules simultaneously so single-axis extremes cannot hijack the evacuation slot.',
    build(rng, names, winIdx) {
      return buildMeanIntersection(rng, winIdx, {
        baseA: 2,
        baseB: 2,
        stepA: 1,
        stepB: 1,
        labelA: 'Shock',
        labelB: 'Acuity',
        auxVals: [6, 12, 18],
      });
    },
  },
  {
    id: 'nb-cond-coag-triad',
    number: 14,
    partner: 51,
    domain: 'hemorrhage',
    title: 'Dilution-adjusted bleed',
    question: 'True blood loss = Raw − Rinse (confounder). After stripping rinse fluid, who bled most?',
    fields: ['Raw', 'Rinse', 'Pulse'],
    term: 'Conditional haemorrhage assessment strips surgical rinse volume from raw suction output to expose true concealed blood loss.',
    build(rng, names, winIdx) {
      return buildConfounderShift(rng, winIdx, {
        rawBase: 300,
        step: 50,
        unit: ' mL',
        rawLabel: 'Raw',
        adjLabel: 'True loss',
      });
    },
  },
  {
    id: 'nb-disj-co2-triangle',
    number: 16,
    partner: 29,
    domain: 'neuro-tox',
    title: '90° axial scan rotation',
    question: 'Two bays rotated 90° clockwise (+3h on 12h scan clock, Start→End). Who rotated counter-clockwise?',
    fields: ['Start', 'End', 'Shift'],
    term: 'Spatial mental rotation on a 12-hour axial scan clock isolates the single image rotated 90° counter-clockwise (−3h) rather than clockwise (+3h).',
    build(rng, names, winIdx) {
      const rot = (h, d) => ((h - 1 + d + 12) % 12) + 1;
      const [h1, h2, h3] = shuffle(rng, [1, 2, 4, 5, 7, 8, 10, 11]);
      const sS = pick(rng, [0, 1, 2, 3]);
      const [shW, sh1, sh2] = shuffle(rng, [5 + sS, 8 + sS, 11 + sS]);
      const r1Row = [h1, rot(h1, 3), sh1];
      const r2Row = [h2, rot(h2, 3), sh2];
      const wRow = [h3, rot(h3, -3), shW];
      const { rows } = assignSlots(winIdx, wRow, r1Row, r2Row, rng);
      return {
        rows,
        reasons: rows.map((v, i) => (
          i === winIdx
            ? `Rotated counter-clockwise −3h (${v[0]}h→${v[1]}h) while both peers rotated clockwise +3h.`
            : `Rotated clockwise +3h (${v[0]}h→${v[1]}h) on the 12h axial clock.`
        )),
      };
    },
  },
  {
    id: 'nb-recursive-relay',
    number: 18,
    partner: 29,
    domain: 'airway',
    title: '180° scope alignment',
    question: 'Endoscope (camera tube) aligns 180° opposite (|Scope−Target|=6h on 12h clock). Two bays align; who drifts?',
    fields: ['Scope', 'Target', 'O₂'],
    term: 'Checking 180-degree opposite clock alignment across three endoscopic views pinpoints the single off-axis camera tube.',
    build(rng, names, winIdx) {
      const rot = (h, d) => ((h - 1 + d + 12) % 12) + 1;
      const [h1, h2, h3] = shuffle(rng, [1, 2, 3, 4, 5, 7, 8, 9, 10, 11]);
      const oS = pick(rng, [-2, 0, 2, 4]);
      const drift = pick(rng, [-2, 2, -3, 3]);
      const [oW, o1, o2] = shuffle(rng, [84 + oS, 88 + oS, 92 + oS]);
      const r1Row = [h1, rot(h1, 6), o1];
      const r2Row = [h2, rot(h2, 6), o2];
      const wRow = [h3, rot(h3, 6 + drift), oW];
      const { rows } = assignSlots(winIdx, wRow, r1Row, r2Row, rng);
      return {
        rows,
        reasons: rows.map((v, i) => (
          i === winIdx
            ? `Off-axis (${v[0]}h vs ${v[1]}h, not 6h apart) while both peers align 180° opposite.`
            : `Aligned 180° opposite on the 12h clock (${v[0]}h ↔ ${v[1]}h, gap 6h).`
        )),
      };
    },
  },

  // =========================================================================
  // FAMILY 3 · RELATIONAL & ABSTRACT (#21, #24, #26, #27, #28, #29, #31, #32)
  // =========================================================================
  {
    id: 'nb-analogy-pressor-hr',
    number: 21,
    partner: 40,
    domain: 'shock',
    title: 'Acid-base buffer ratio',
    question: 'Buffer (acid-base) ratio = Base ÷ CO₂ (waste gas). Drop highest ratio; between other 2, lower O₂?',
    fields: ['Base', 'CO₂', 'O₂'],
    term: 'Henderson-Hasselbalch balance scales blood pH with bicarbonate Base divided by dissolved CO₂, exposing hypoxic acidosis behind higher raw O₂.',
    build(rng, names, winIdx) {
      const oS = pick(rng, [-2, 0, 2, 4]);
      const tpl = pick(rng, [
        [[24, 30], [20, 40], [18, 45]],
        [[28, 35], [22, 44], [16, 40]],
        [[30, 36], [24, 48], [18, 45]],
        [[27, 36], [21, 42], [16, 40]],
      ]);
      const swapPair = rng() < 0.5;
      const trapLow = rng() < 0.5;
      const wP = swapPair ? tpl[2] : tpl[1];
      const r1P = swapPair ? tpl[1] : tpl[2];
      const r2Row = [tpl[0][0], tpl[0][1], trapLow ? 78 + oS : 95 + oS];
      const wRow = [wP[0], wP[1], trapLow ? 86 + oS : 80 + oS];
      const r1Row = [r1P[0], r1P[1], trapLow ? 93 + oS : 88 + oS];
      const { rows, r1, r2 } = assignSlots(winIdx, wRow, r1Row, r2Row, rng);
      return {
        rows,
        reasons: rows.map((v, i) => {
          const ratio = (v[0] / v[1]).toFixed(2);
          if (i === r2) return `Dropped: highest buffer ratio (${v[0]}÷${v[1]}=${ratio}; O₂ ${v[2]}%).`;
          if (i === winIdx) return `Acidotic ratio (${ratio}); lower O₂ (${v[2]}% vs ${rows[r1][2]}%).`;
          return `Acidotic ratio (${ratio}), but higher O₂ (${v[2]}% vs ${rows[winIdx][2]}%).`;
        }),
      };
    },
  },
  {
    id: 'nb-antithesis-icu-pair',
    number: 24,
    partner: 65,
    domain: 'triage',
    title: '12-unit ICU reserve pair',
    question: 'Team holds 12 ICU (intensive) units. Find unique pair with Need ≤12; lower Reserve?',
    fields: ['Need', 'Res', 'Acuity'],
    term: 'Antithetical capacity planning pairs two patients inside 12 ICU units and acts first on the partner with lower physiological reserve.',
    build(rng, names, winIdx) {
      const need = pick(rng, [[5, 7, 8], [4, 8, 9], [5, 6, 8]]);
      const rS = pick(rng, [0, 1, 2]);
      const aS = pick(rng, [0, 1, 2]);
      const swapNeed = rng() < 0.5;
      const trapLow = rng() < 0.5;
      const [aW, a1, a2] = shuffle(rng, [5 + aS, 8 + aS, 10 + aS]);
      const wRow = [swapNeed ? need[0] : need[1], trapLow ? 4 + rS : 2 + rS, aW];
      const r1Row = [swapNeed ? need[1] : need[0], trapLow ? 7 + rS : 5 + rS, a1];
      const r2Row = [need[2], trapLow ? 2 + rS : 9 + rS, a2];
      const { rows, r1, r2 } = assignSlots(winIdx, wRow, r1Row, r2Row, rng);
      return {
        rows,
        reasons: rows.map((v, i) => {
          if (i === winIdx) return `Only ≤12U pair is ${v[0]}+${rows[r1][0]}=${v[0] + rows[r1][0]}U; lower Reserve (${v[1]} vs ${rows[r1][1]}).`;
          if (i === r1) return `Fits ≤12U pair (${v[0]}+${rows[winIdx][0]}=${v[0] + rows[winIdx][0]}U), but higher Reserve (${v[1]} vs ${rows[winIdx][1]}).`;
          return `Needs ${v[0]}U: exceeds 12U with either peer (Reserve ${v[1]}).`;
        }),
      };
    },
  },
  {
    id: 'nb-cross-domain-sedation',
    number: 26,
    partner: 21,
    domain: 'autopsy-mm',
    title: 'Flow-resistance law',
    question: 'Vessel law (Poiseuille): two bays share the same Flow × Resist product (pressure). Who breaks it?',
    fields: ['Flow', 'Resist', 'BP'],
    term: 'Cross-domain haemodynamics transfers the invariant flow-times-resistance pressure law across bays to detect sudden vascular collapse.',
    build(rng, names, winIdx) {
      return buildScalingInvariant(rng, winIdx, { lawName: 'Flow×Resist', unit: '' });
    },
  },
  {
    id: 'nb-abstract-shock-shape',
    number: 27,
    partner: 55,
    domain: 'shock',
    title: 'Neuro-hormonal shock loop',
    question: 'Abstract cascade (A→B→C): + drives, − blocks. Two bays share the same net BP sign; who opposes?',
    fields: ['Link1', 'Link2', 'BP'],
    term: 'Abstract structural reasoning composes signed neuro-hormonal links to find the lone patient reversing the net blood-pressure trend.',
    build(rng, names, winIdx) {
      return buildPathwayCascade(rng, winIdx, { effectName: 'BP drive', vitalBase: 78, vitalStep: 6 });
    },
  },
  {
    id: 'nb-hier-chief-claim',
    number: 28,
    partner: 15,
    domain: 'triage',
    title: 'Chief-team hierarchy',
    question: 'Chief team takes highest Acuity (rank). Between remaining 2 bays, who has higher Bleed?',
    fields: ['Acuity', 'Bleed', 'Wait'],
    term: 'Hierarchical team coordination lets the senior team absorb top acuity so your bay catches the heavier remaining bleed.',
    build(rng, names, winIdx) {
      const aS = pick(rng, [0, 1, 2]);
      const bS = pick(rng, [0, 50, 100]);
      const wS = pick(rng, [0, 2, 4]);
      return buildRivalGame(rng, winIdx, {
        rivalTakesMin: false,
        colA: [4 + aS, 7 + aS, 10 + aS],
        colB: [500 + bS, 780 + bS, 960 + bS],
        colC: [20 + wS, 12 + wS, 6 + wS],
        rivalName: 'Chief team',
        colALabel: 'Acuity',
        colBLabel: 'Bleed',
      });
    },
  },
  {
    id: 'nb-spatial-bay-triangle',
    number: 29,
    partner: 22,
    domain: 'neuro-tox',
    title: 'Axial CT mirror-plane',
    question: 'Axial CT (brain scan) mirrors across 12–6. Ref = lowest Shift. Between other 2, opposite hemifield?',
    fields: ['Scan h', 'Shift', 'BP'],
    term: 'Axial CT imaging reflects left and right across the 12-to-6 midline, mapping contralateral bleeds to the opposite clock hemifield.',
    build(rng, names, winIdx) {
      const leftRef = rng() < 0.5;
      const refClock = leftRef ? pick(rng, [2, 3, 4]) : pick(rng, [8, 9, 10]);
      const oppClock = leftRef ? pick(rng, [8, 9, 10]) : pick(rng, [2, 3, 4]);
      const sameClock = leftRef ? pick(rng, [1, 5]) : pick(rng, [7, 11]);
      const sS = pick(rng, [0, 1, 2, 3]);
      const bS = pick(rng, [0, 4, 8]);
      const swapShift = rng() < 0.5;
      const [bW, b1, b2] = shuffle(rng, [78 + bS, 92 + bS, 108 + bS]);
      const r2Row = [refClock, 3 + sS, b2];
      const wRow = [oppClock, swapShift ? 11 + sS : 7 + sS, bW];
      const r1Row = [sameClock, swapShift ? 7 + sS : 11 + sS, b1];
      const { rows, r2 } = assignSlots(winIdx, wRow, r1Row, r2Row, rng);
      return {
        rows,
        reasons: rows.map((v, i) => {
          if (i === r2) return `Ref bay (lowest Shift ${v[1]} mm) at ${v[0]}h sets opposite hemifield to ${leftRef ? '7–11h' : '1–5h'}.`;
          if (i === winIdx) return `Clock ${v[0]}h sits across the 12–6 midline from ${names[r2]} (${refClock}h).`;
          return `Clock ${v[0]}h sits on the same side as ${names[r2]} (${refClock}h; Shift ${v[1]} mm).`;
        }),
      };
    },
  },
  {
    id: 'nb-struct-artery-triad',
    number: 31,
    partner: 29,
    domain: 'hemorrhage',
    title: 'Heart wall axis flip',
    question: 'Cardiac (heart) mirror: anchor = lowest Risk bay’s Wall. Between other 2, opposite wall (Ant↔Post)?',
    fields: ['Wall', 'Risk', 'Pulse'],
    term: 'Reciprocal coronary wall mapping flips anterior and posterior myocardial planes relative to the lowest-risk anchor bay.',
    build(rng, names, winIdx) {
      const anchorW = rng() < 0.5 ? 'Ant' : 'Post';
      const oppW = anchorW === 'Ant' ? 'Post' : 'Ant';
      const trapW = rng() < 0.5 ? 'Lat' : anchorW;
      const rS = pick(rng, [0, 1, 2, 3]);
      const hS = pick(rng, [0, 4, 8]);
      const swapRisk = rng() < 0.5;
      const [hW, h1, h2] = shuffle(rng, [92 + hS, 114 + hS, 132 + hS]);
      const r2Row = [anchorW, 3 + rS, h2];
      const wRow = [oppW, swapRisk ? 9 + rS : 6 + rS, hW];
      const r1Row = [trapW, swapRisk ? 6 + rS : 9 + rS, h1];
      const { rows, r2 } = assignSlots(winIdx, wRow, r1Row, r2Row, rng);
      return {
        rows,
        reasons: rows.map((v, i) => {
          if (i === r2) return `Anchor (lowest Risk ${v[1]}) on ${v[0]} wall targets reciprocal ${oppW} wall.`;
          if (i === winIdx) return `Sits on opposite ${v[0]} wall to ${names[r2]}’s ${anchorW} anchor.`;
          return `Wall ${v[0]} is not opposite ${names[r2]}’s ${anchorW} anchor (Risk ${v[1]}).`;
        }),
      };
    },
  },
  {
    id: 'nb-semantic-witness-link',
    number: 32,
    partner: 66,
    domain: 'family-ethics',
    title: 'Directive witness link',
    question: 'Find highest-Acuity bay’s Witness (consent code). Which OTHER bay shares that Witness?',
    fields: ['Code', 'Acuity', 'Age'],
    term: 'Semantic consent tracking links the sickest patient’s witness code to the peer covered by the same legal spokesperson.',
    build(rng, names, winIdx) {
      const [wit, other] = shuffle(rng, ['W1', 'W2', 'W3']);
      const aS = pick(rng, [0, 1, 2]);
      const yS = pick(rng, [0, 4, 8]);
      const swapAc = rng() < 0.5;
      const [yW, y1, y2] = shuffle(rng, [36 + yS, 42 + yS, 50 + yS]);
      const r2Row = [wit, 10 + aS, y2];
      const wRow = [wit, swapAc ? 8 + aS : 6 + aS, yW];
      const r1Row = [other, swapAc ? 6 + aS : 8 + aS, y1];
      const { rows, r2 } = assignSlots(winIdx, wRow, r1Row, r2Row, rng);
      return {
        rows,
        reasons: rows.map((v, i) => {
          if (i === r2) return `Highest-Acuity bay (${v[1]}), anchoring Witness ${wit}.`;
          if (i === winIdx) return `Shares Witness ${wit} with highest-Acuity bay ${names[r2]}.`;
          return `Witness ${v[0]} differs from ${names[r2]}’s Witness (${wit}).`;
        }),
      };
    },
  },

  // =========================================================================
  // FAMILY 4 · PREDICTIVE & QUANTITATIVE (#33, #36, #38, #39, #41)
  // =========================================================================
  {
    id: 'nb-prob-embolus-condorcet',
    number: 33,
    partner: 10,
    domain: 'hemorrhage',
    title: 'Baseline-adjusted clot odds',
    question: 'True clot (embolus) risk = Raw − AgeBias (confounder). After adjusting, who carries highest risk?',
    fields: ['Raw', 'Bias', 'O₂'],
    term: 'Probabilistic embolism triage strips age-driven D-dimer elevation from raw clot scores to isolate genuine acute thrombosis.',
    build(rng, names, winIdx) {
      return buildConfounderShift(rng, winIdx, {
        rawBase: 4,
        step: 1,
        unit: '',
        rawLabel: 'Raw',
        adjLabel: 'Adjusted risk',
      });
    },
  },
  {
    id: 'nb-hypo-surge-o2',
    number: 36,
    partner: 46,
    domain: 'airway',
    title: 'Boyle lung-volume law',
    question: 'Gas law (Boyle): two bays preserve the same Press × Vol product (constant). Who leaks (breaks it)?',
    fields: ['Press', 'Vol', 'O₂'],
    term: 'Hypothetical ventilator stress-testing checks whether pressure times tidal volume remains conserved across bays to expose an occult air leak.',
    build(rng, names, winIdx) {
      return buildScalingInvariant(rng, winIdx, { lawName: 'Boyle Press×Vol', unit: '' });
    },
  },
  {
    id: 'nb-prog-coma-arc',
    number: 38,
    partner: 37,
    domain: 'neuro-tox',
    title: 'Two-hour coma prognosis',
    question: 'Drop bay with best 2h GCS (Now+2×Gain, coma). Between other 2, higher Skull P?',
    fields: ['Now', 'Gain', 'Skull P'],
    term: 'Prognostic coma projection removes the fastest-recovering patient before treating higher skull pressure.',
    build(rng, names, winIdx) {
      const gS = pick(rng, [0, 1, 2, 3]);
      const iS = pick(rng, [0, 2, 4, 6, 8]);
      const swapPair = rng() < 0.5;
      const trapHigh = rng() < 0.5;
      const pA = [6 + gS, 1];
      const pB = [5 + gS, 2];
      const wP = swapPair ? pB : pA;
      const r1P = swapPair ? pA : pB;
      const r2Row = [7 + gS, 3, trapHigh ? 28 + iS : 15 + iS];
      const wRow = [wP[0], wP[1], trapHigh ? 23 + iS : 28 + iS];
      const r1Row = [r1P[0], r1P[1], trapHigh ? 18 + iS : 22 + iS];
      const { rows, r1, r2 } = assignSlots(winIdx, wRow, r1Row, r2Row, rng);
      return {
        rows,
        reasons: rows.map((v, i) => {
          const f = v[0] + 2 * v[1];
          if (i === r2) return `Dropped: best 2h GCS (${v[0]}+2×${v[1]}=${f}; Skull P ${v[2]}).`;
          if (i === winIdx) return `Poor 2h GCS (${f}); higher Skull P (${v[2]} vs ${rows[r1][2]}).`;
          return `Poor 2h GCS (${f}), but lower Skull P (${v[2]} vs ${rows[winIdx][2]}).`;
        }),
      };
    },
  },
  {
    id: 'nb-extrap-lactate-slope',
    number: 39,
    partner: 37,
    domain: 'shock',
    title: 'Next-hour lactate slope',
    question: 'Drop bay with lowest 1h Lactate (Now+Rise, acid). Between other 2, who has lower BP?',
    fields: ['Now', 'Rise', 'BP'],
    term: 'Extrapolative screening drops the lowest projected lactate bay before prioritizing deeper hypotension.',
    build(rng, names, winIdx) {
      const lS = pick(rng, [0, 1, 2]);
      const bS = pick(rng, [0, 4, 8]);
      const swapPair = rng() < 0.5;
      const trapLow = rng() < 0.5;
      const pA = [6 + lS, 3];
      const pB = [8 + lS, 2];
      const wP = swapPair ? pB : pA;
      const r1P = swapPair ? pA : pB;
      const r2Row = [3 + lS, 1, trapLow ? 68 + bS : 94 + bS];
      const wRow = [wP[0], wP[1], trapLow ? 78 + bS : 72 + bS];
      const r1Row = [r1P[0], r1P[1], trapLow ? 88 + bS : 84 + bS];
      const { rows, r1, r2 } = assignSlots(winIdx, wRow, r1Row, r2Row, rng);
      return {
        rows,
        reasons: rows.map((v, i) => {
          const f = v[0] + v[1];
          if (i === r2) return `Dropped: lowest 1h Lactate (${v[0]}+${v[1]}=${f}; BP ${v[2]}).`;
          if (i === winIdx) return `High 1h Lactate (${f}); lower BP (${v[2]} vs ${rows[r1][2]}).`;
          return `High 1h Lactate (${f}), but higher BP (${v[2]} vs ${rows[winIdx][2]}).`;
        }),
      };
    },
  },
  {
    id: 'nb-math-renal-ratio',
    number: 41,
    partner: 40,
    domain: 'triage',
    title: 'Inverse-square radiation',
    question: 'Radiation dose = Power ÷ Dist² (inverse-square). Drop lowest dose bay; between other 2, higher Burn?',
    fields: ['Power', 'Dist', 'Burn'],
    term: 'Inverse-square physics divides source power by distance squared, so closer low-power bays absorb more radiation than distant high-power sources.',
    build(rng, names, winIdx) {
      const m = pick(rng, [1, 2, 3]);
      const bS = pick(rng, [0, 1, 2, 3]);
      const swapPair = rng() < 0.5;
      const trapHigh = rng() < 0.5;
      const pA = [120 * m, 2];
      const pB = [40 * m, 1];
      const wP = swapPair ? pB : pA;
      const r1P = swapPair ? pA : pB;
      const r2Row = [180 * m, 3, trapHigh ? 10 + bS : 4 + bS];
      const wRow = [wP[0], wP[1], trapHigh ? 8 + bS : 10 + bS];
      const r1Row = [r1P[0], r1P[1], trapHigh ? 5 + bS : 7 + bS];
      const { rows, r1, r2 } = assignSlots(winIdx, wRow, r1Row, r2Row, rng);
      return {
        rows,
        reasons: rows.map((v, i) => {
          const dose = v[0] / (v[1] * v[1]);
          if (i === r2) return `Dropped: lowest inverse-square dose (${v[0]}÷${v[1]}²=${dose}; Burn ${v[2]}).`;
          if (i === winIdx) return `High dose (${dose}); higher Burn (${v[2]} vs ${rows[r1][2]}).`;
          return `High dose (${dose}), but lower Burn (${v[2]} vs ${rows[winIdx][2]}).`;
        }),
      };
    },
  },

  // =========================================================================
  // FAMILY 5 · STRATEGIC & SYSTEMIC (#42, #47, #48, #49, #51)
  // =========================================================================
  {
    id: 'nb-systems-renal-loop',
    number: 42,
    partner: 34,
    domain: 'shock',
    title: 'Renin-kidney feedback loop',
    question: 'Organ loop (A→B→C): + raises, − drops. Two bays share the same net Urine effect; who flips?',
    fields: ['Step1', 'Step2', 'Acid'],
    term: 'Systems physiology composes consecutive renin-angiotensin signals to pinpoint the lone bay flipping into acute renal shutdown.',
    build(rng, names, winIdx) {
      return buildPathwayCascade(rng, winIdx, { effectName: 'Urine output', vitalBase: 4, vitalStep: 2 });
    },
  },
  {
    id: 'nb-instr-airway-pair',
    number: 47,
    partner: 29,
    domain: 'airway',
    title: 'Prone-flip lung quadrant',
    question: '3D prone roll flips Ant↔Post (front/back), keeps L/R. Anchor = lowest O₂. Other bay matching flipped lobe?',
    fields: ['Lobe', 'O₂', 'Pulse'],
    term: 'Rolling a hypoxic patient prone inverts anterior and posterior lung quadrants while preserving left-right laterality.',
    build(rng, names, winIdx) {
      const quads = [
        ['L-Ant', 'L-Post', 'R-Post', 'R-Ant'],
        ['R-Ant', 'R-Post', 'L-Post', 'L-Ant'],
        ['L-Post', 'L-Ant', 'R-Ant', 'R-Post'],
        ['R-Post', 'R-Ant', 'L-Ant', 'L-Post'],
      ];
      const [anc, match, wrong1, wrong2] = pick(rng, quads);
      const trap = rng() < 0.5 ? wrong1 : wrong2;
      const oS = pick(rng, [-2, 0, 2]);
      const hS = pick(rng, [0, 4, 8]);
      const swapO2 = rng() < 0.5;
      const [hW, h1, h2] = shuffle(rng, [104 + hS, 120 + hS, 136 + hS]);
      const r2Row = [anc, 78 + oS, h2];
      const wRow = [match, swapO2 ? 92 + oS : 86 + oS, hW];
      const r1Row = [trap, swapO2 ? 86 + oS : 92 + oS, h1];
      const { rows, r2 } = assignSlots(winIdx, wRow, r1Row, r2Row, rng);
      return {
        rows,
        reasons: rows.map((v, i) => {
          if (i === r2) return `Lowest-O₂ anchor (${v[1]}%, ${anc}) flips Ant↔Post to ${match}.`;
          if (i === winIdx) return `Matches ${names[r2]}’s prone-flipped lobe (${match}).`;
          return `Lobe ${v[0]} does not match ${names[r2]}’s Ant↔Post flip (${match}).`;
        }),
      };
    },
  },
  {
    id: 'nb-second-order-gut',
    number: 48,
    partner: 40,
    domain: 'hemorrhage',
    title: 'Laplace vessel tension',
    question: 'Laplace (vessel) tension = BP × Rad. Drop lowest tension bay; between other 2, higher Pain?',
    fields: ['BP', 'Rad', 'Pain'],
    term: 'Laplace’s law multiplies arterial pressure by vessel radius, so wide aneurysms carry higher rupture tension even at lower blood pressure.',
    build(rng, names, winIdx) {
      const pS = pick(rng, [0, 1, 2]);
      const tpl = pick(rng, [
        [[150, 2], [110, 4], [90, 5]],
        [[160, 2], [120, 4], [100, 5]],
        [[140, 2], [105, 4], [85, 5]],
        [[155, 2], [115, 4], [95, 5]],
      ]);
      const swapPair = rng() < 0.5;
      const trapHigh = rng() < 0.5;
      const wP = swapPair ? tpl[2] : tpl[1];
      const r1P = swapPair ? tpl[1] : tpl[2];
      const r2Row = [tpl[0][0], tpl[0][1], trapHigh ? 10 + pS : 4 + pS];
      const wRow = [wP[0], wP[1], trapHigh ? 8 + pS : 10 + pS];
      const r1Row = [r1P[0], r1P[1], trapHigh ? 5 + pS : 7 + pS];
      const { rows, r1, r2 } = assignSlots(winIdx, wRow, r1Row, r2Row, rng);
      return {
        rows,
        reasons: rows.map((v, i) => {
          const ten = v[0] * v[1];
          if (i === r2) return `Dropped: lowest Laplace tension (${v[0]}×${v[1]}=${ten}; Pain ${v[2]}).`;
          if (i === winIdx) return `High tension (${ten}); higher Pain (${v[2]} vs ${rows[r1][2]}).`;
          return `High tension (${ten}), but lower Pain (${v[2]} vs ${rows[winIdx][2]}).`;
        }),
      };
    },
  },
  {
    id: 'nb-risk-stroke-condorcet',
    number: 49,
    partner: 33,
    domain: 'neuro-tox',
    title: 'Dual-risk stroke trigger',
    question: 'Thrombectomy (clot pull) needs BOTH Stroke and Swell strictly above 3-bay mean (average). Who?',
    fields: ['Stroke', 'Swell', 'BP'],
    term: 'Risk-based neuro-triage requires simultaneously above-mean deficit and brain swelling so isolated outliers do not trigger futile intervention.',
    build(rng, names, winIdx) {
      return buildMeanIntersection(rng, winIdx, {
        baseA: 6,
        baseB: 8,
        stepA: 2,
        stepB: 2,
        labelA: 'Stroke',
        labelB: 'Swell',
        auxVals: [82, 94, 108],
      });
    },
  },
  {
    id: 'nb-algo-airway-branch',
    number: 51,
    partner: 11,
    domain: 'airway',
    title: 'Dual-branch airway trigger',
    question: 'Protocol branch fires only if BOTH Deficit and Bleed beat the 3-bay mean (average). Who?',
    fields: ['Deficit', 'Bleed', 'Pulse'],
    term: 'Algorithmic airway branching gates escalation on joint above-mean oxygen deficit and haemorrhage rather than any single loud alarm.',
    build(rng, names, winIdx) {
      return buildMeanIntersection(rng, winIdx, {
        baseA: 4,
        baseB: 300,
        stepA: 1,
        stepB: 50,
        labelA: 'Deficit',
        labelB: 'Bleed',
        auxVals: [108, 122, 136],
      });
    },
  },

  // =========================================================================
  // FAMILY 6 · CREATIVE & SYNTHETIC (#53, #56, #57, #59, #60)
  // =========================================================================
  {
    id: 'nb-divergent-spillover',
    number: 53,
    partner: 40,
    domain: 'hemorrhage',
    title: 'Dilution bleed conservation',
    question: 'Pure dilution keeps Hb (blood pigment) × (Vol+Drip) equal across peers. Two conserve it; who bleeds?',
    fields: ['Vol', 'Drip', 'Hb'],
    term: 'Mass conservation keeps haemoglobin times total volume constant under pure fluid dilution; a drop below the peer invariant exposes occult bleeding.',
    build(rng, names, winIdx) {
      const tpl = pick(rng, [
        { k: 48, r1: [2, 1, 16], w: [4, 2, 7], r2: [5, 3, 6] },
        { k: 60, r1: [3, 1, 15], w: [4, 2, 8], r2: [6, 4, 6] },
        { k: 72, r1: [3, 1, 18], w: [4, 2, 9], r2: [5, 4, 8] },
        { k: 90, r1: [3, 2, 18], w: [4, 3, 10], r2: [6, 4, 9] },
        { k: 96, r1: [3, 1, 24], w: [5, 3, 10], r2: [7, 5, 8] },
        { k: 108, r1: [4, 2, 18], w: [5, 4, 10], r2: [7, 5, 9] },
        { k: 48, r1: [4, 2, 8], w: [1, 2, 14], r2: [5, 3, 6] },
        { k: 72, r1: [4, 2, 12], w: [6, 3, 7], r2: [3, 1, 18] },
      ]);
      const { rows } = assignSlots(winIdx, tpl.w, tpl.r1, tpl.r2, rng);
      return {
        rows,
        reasons: rows.map((v, i) => {
          const prod = v[2] * (v[0] + v[1]);
          return i === winIdx
            ? `Mass dropped to ${v[2]}×(${v[0]}+${v[1]})=${prod} vs peers’ conserved ${tpl.k} — occult bleed.`
            : `Conserves dilution invariant ${v[2]}×(${v[0]}+${v[1]})=${prod}.`;
        }),
      };
    },
  },
  {
    id: 'nb-dialectic-synthesis',
    number: 56,
    partner: 65,
    domain: 'family-ethics',
    title: 'Competing-view synthesis',
    question: 'Ethical synthesis (Condorcet): one bay beats BOTH peers on ≥2 axes (higher Need, Gain, Comf). Who?',
    fields: ['Need', 'Gain', 'Comf'],
    term: 'Dialectical synthesis integrates clinical Need, survival Gain, and patient Comfort pairwise to isolate the dominant ethical claim.',
    build(rng, names, winIdx) {
      const nS = pick(rng, [0, 1, 2]);
      const gS = pick(rng, [0, 1, 2]);
      const cS = pick(rng, [0, 1, 2]);
      const built = buildCondorcet(rng, winIdx, {
        axes: [[4 + nS, 7 + nS, 10 + nS], [3 + gS, 6 + gS, 9 + gS], [3 + cS, 6 + cS, 9 + cS]],
        worseHigh: [true, true, true],
      });
      const { rows } = assignSlots(winIdx, built.wVals, built.r1Vals, built.r2Vals, rng);
      return { rows, reasons: rows.map((v, i) => built.explain(v, rows.filter((_, j) => j !== i))) };
    },
  },
  {
    id: 'nb-first-principles-hgb',
    number: 57,
    partner: 25,
    domain: 'shock',
    title: 'Fick cardiac-output law',
    question: 'Output law (Fick): two bays share the same Stroke × Pulse product (blood output). Who breaks it?',
    fields: ['Stroke', 'Pulse', 'O₂'],
    term: 'First-principles physiology verifies whether stroke volume times pulse rate conserves cardiac output across bays to catch pump failure.',
    build(rng, names, winIdx) {
      return buildScalingInvariant(rng, winIdx, { lawName: 'Fick Stroke×Pulse', unit: '' });
    },
  },
  {
    id: 'nb-generative-factor-pair',
    number: 59,
    partner: 40,
    domain: 'triage',
    title: 'Kinetic trauma energy',
    question: 'Impact energy scales Mass × Vel² (speed squared). Drop lowest energy bay; between other 2, lower BP?',
    fields: ['Mass', 'Vel', 'BP'],
    term: 'Kinetic impact energy scales with speed squared (mv²), so faster lighter collisions transfer more lethal blunt trauma than slow heavy impacts.',
    build(rng, names, winIdx) {
      const bS = pick(rng, [0, 4, 8, 12]);
      const tpl = pick(rng, [
        [[90, 1], [40, 2], [20, 3]],
        [[80, 1], [35, 2], [18, 3]],
        [[100, 1], [45, 2], [22, 3]],
        [[75, 1], [32, 2], [16, 3]],
      ]);
      const swapPair = rng() < 0.5;
      const trapLow = rng() < 0.5;
      const wP = swapPair ? tpl[2] : tpl[1];
      const r1P = swapPair ? tpl[1] : tpl[2];
      const r2Row = [tpl[0][0], tpl[0][1], trapLow ? 68 + bS : 96 + bS];
      const wRow = [wP[0], wP[1], trapLow ? 78 + bS : 72 + bS];
      const r1Row = [r1P[0], r1P[1], trapLow ? 90 + bS : 84 + bS];
      const { rows, r1, r2 } = assignSlots(winIdx, wRow, r1Row, r2Row, rng);
      return {
        rows,
        reasons: rows.map((v, i) => {
          const ke = v[0] * v[1] * v[1];
          if (i === r2) return `Dropped: lowest impact energy (${v[0]}×${v[1]}²=${ke}; BP ${v[2]}).`;
          if (i === winIdx) return `High impact energy (${ke}); lower BP (${v[2]} vs ${rows[r1][2]}).`;
          return `High impact energy (${ke}), but higher BP (${v[2]} vs ${rows[winIdx][2]}).`;
        }),
      };
    },
  },
  {
    id: 'nb-decomp-shift-noise',
    number: 60,
    partner: 74,
    domain: 'autopsy-mm',
    title: 'Early-vs-late chart check',
    question: 'Drop bay with widest |Early−Late| mismatch (noise). Between stable 2, who has higher Risk?',
    fields: ['Early', 'Late', 'Risk'],
    term: 'Decompositional audit separates erratic early-versus-late chart swings from consistent high-risk cases.',
    build(rng, names, winIdx) {
      const eS = pick(rng, [0, 2, 4]);
      const rS = pick(rng, [0, 1, 2]);
      return buildDiscrepancyDrop(rng, winIdx, {
        r2Row: [22 + eS, 10 + eS, 10 + rS],
        wRow: [15 + eS, 14 + eS, 8 + rS],
        r1Row: [13 + eS, 15 + eS, 5 + rS],
        gapLabel: 'Early−Late',
        scoreLabel: 'Risk',
      });
    },
  },

  // =========================================================================
  // FAMILY 7 · SOCIAL, PSYCHOLOGICAL & ETHICAL (#63, #64, #67, #68, #69, #70)
  // =========================================================================
  {
    id: 'nb-mentalistic-brief',
    number: 63,
    partner: 62,
    domain: 'family-ethics',
    title: 'Outdated family belief',
    question: 'Social team takes earliest Brief h (belief gap). Between remaining 2, who has higher Dist?',
    fields: ['Brief', 'Dist', 'Acuity'],
    term: 'Mentalistic coordination accounts for the earliest outdated family briefing covered by social work, prioritizing remaining distress.',
    build(rng, names, winIdx) {
      const bS = pick(rng, [0, 1, 2]);
      const dS = pick(rng, [0, 1, 2]);
      const aS = pick(rng, [0, 1, 2]);
      return buildRivalGame(rng, winIdx, {
        rivalTakesMin: true,
        colA: [5 + bS, 3 + bS, 1 + bS],
        colB: [5 + dS, 8 + dS, 10 + dS],
        colC: [5 + aS, 7 + aS, 9 + aS],
        rivalName: 'Social team',
        colALabel: 'Brief',
        colBLabel: 'Distress',
      });
    },
  },
  {
    id: 'nb-motivational-push',
    number: 64,
    partner: 71,
    domain: 'family-ethics',
    title: 'Lobby pressure filter',
    question: 'Pressure guard: drop loudest Push bay (lobby bias). Between remaining 2, higher Need−Wait?',
    fields: ['Push', 'Need', 'Wait'],
    term: 'Motivational screening strips out the loudest external advocacy push to compare objective Need-minus-Wait urgency.',
    build(rng, names, winIdx) {
      const nS = pick(rng, [0, 2, 4]);
      const wS = pick(rng, [0, 1, 2]);
      return buildRivalGame(rng, winIdx, {
        rivalTakesMin: false,
        colA: [3, 6, 10],
        colB: [12 + nS, 17 + nS, 21 + nS],
        colC: [6 + wS, 4 + wS, 2 + wS],
        rivalName: 'Pressure drop',
        colALabel: 'Push',
        colBLabel: 'Need−Wait',
        diffScore: true,
      });
    },
  },
  {
    id: 'nb-pragmatic-window',
    number: 67,
    partner: 46,
    domain: 'triage',
    title: '15-min pragmatic pair',
    question: 'Team has 15 min pragmatic (doable) window. Find unique pair with Prep ≤15; higher Imp?',
    fields: ['Prep', 'Imp', 'Acuity'],
    term: 'Pragmatic triage matches two achievable interventions inside a 15-minute window before ranking clinical impact.',
    build(rng, names, winIdx) {
      const need = pick(rng, [[6, 9, 10], [5, 10, 11], [7, 8, 10]]);
      const iS = pick(rng, [0, 1, 2]);
      const aS = pick(rng, [0, 1, 2]);
      return buildFeasiblePair(rng, winIdx, {
        cap: 15,
        needTriplet: need,
        prioTriplet: [5 + iS, 8 + iS, 10 + iS],
        auxTriplet: [5 + aS, 7 + aS, 9 + aS],
        unit: ' m',
        prioName: 'Impact',
      });
    },
  },
  {
    id: 'nb-contextual-temp-triangle',
    number: 68,
    partner: 29,
    domain: 'neuro-tox',
    title: 'Spinal tract cross-over',
    question: 'Spinal cord (nerve) cut = lowest Cord T bay. Between other 2, opposite L/R Side to cut?',
    fields: ['Cord T', 'Side', 'Deficit'],
    term: 'Spinal hemisection impairs pain and temperature pathways below the lesion on the opposite body side.',
    build(rng, names, winIdx) {
      const cutSide = rng() < 0.5 ? 'L' : 'R';
      const oppSide = cutSide === 'L' ? 'R' : 'L';
      const tS = pick(rng, [0, 1, 2]);
      const dS = pick(rng, [0, 4, 8]);
      const swapT = rng() < 0.5;
      const [dW, d1, d2] = shuffle(rng, [48 + dS, 68 + dS, 88 + dS]);
      const r2Row = [2 + tS, cutSide, d2];
      const wRow = [swapT ? 10 + tS : 6 + tS, oppSide, dW];
      const r1Row = [swapT ? 6 + tS : 10 + tS, cutSide, d1];
      const { rows, r2 } = assignSlots(winIdx, wRow, r1Row, r2Row, rng);
      return {
        rows,
        reasons: rows.map((v, i) => {
          if (i === r2) return `Cord cut anchor at T${v[0]} (${v[1]}) maps contralateral tract to ${oppSide}.`;
          if (i === winIdx) return `Caudal T${v[0]} on opposite ${v[1]} side to ${names[r2]}’s ${cutSide} cord cut.`;
          return `Same ${v[1]} side as ${names[r2]}’s cut (Deficit ${v[2]}).`;
        }),
      };
    },
  },
  {
    id: 'nb-narrative-zero',
    number: 69,
    partner: 29,
    domain: 'neuro-tox',
    title: '3D nerve-root axis',
    question: 'Spine root (nerve) map: anchor = highest Pain bay. Between other 2, deeper Vert (>) and opposite Side?',
    fields: ['Vert', 'Side', 'Pain'],
    term: 'Mapping spine level depth and left-right laterality jointly isolates a caudal contralateral nerve root relative to the peak-pain anchor.',
    build(rng, names, winIdx) {
      const refSide = rng() < 0.5 ? 'L' : 'R';
      const oppSide = refSide === 'L' ? 'R' : 'L';
      const vBase = pick(rng, [4, 5, 6]);
      const pS = pick(rng, [0, 1, 2]);
      const sameSideTrap = rng() < 0.5;
      const swapPain = rng() < 0.5;
      const r2Row = [vBase, refSide, 9 + pS];
      const wRow = [vBase + pick(rng, [2, 3]), oppSide, swapPain ? 7 + pS : 4 + pS];
      const r1Row = sameSideTrap
        ? [vBase + 4, refSide, swapPain ? 4 + pS : 7 + pS]
        : [vBase - 2, oppSide, swapPain ? 4 + pS : 7 + pS];
      const { rows, r2 } = assignSlots(winIdx, wRow, r1Row, r2Row, rng);
      return {
        rows,
        reasons: rows.map((v, i) => {
          if (i === r2) return `Peak-Pain anchor (${v[2]}) at V${v[0]} (${v[1]}) targets Vert > ${v[0]} on ${oppSide}.`;
          if (i === winIdx) return `Deeper V${v[0]} (> V${vBase}) AND opposite ${v[1]} side to ${names[r2]}.`;
          return sameSideTrap
            ? `Deeper V${v[0]}, but same ${v[1]} side as ${names[r2]}’s anchor.`
            : `Opposite ${v[1]} side, but shallower V${v[0]} (< V${vBase}) than ${names[r2]}.`;
        }),
      };
    },
  },
  {
    id: 'nb-perspectival-clash',
    number: 70,
    partner: 56,
    domain: 'family-ethics',
    title: 'Surgeon-vs-family gap',
    question: 'Drop bay with largest |Surg−Fam| clash (viewpoint). Between aligned 2, higher Need?',
    fields: ['Surg', 'Fam', 'Need'],
    term: 'Perspectival ethics sets aside the unresolved surgeon-versus-family conflict to act first on the higher-need aligned case.',
    build(rng, names, winIdx) {
      const sS = pick(rng, [0, 1, 2]);
      const nS = pick(rng, [0, 1, 2]);
      return buildDiscrepancyDrop(rng, winIdx, {
        r2Row: [10 + sS, 2 + sS, 10 + nS],
        wRow: [7 + sS, 6 + sS, 8 + nS],
        r1Row: [5 + sS, 6 + sS, 5 + nS],
        gapLabel: 'Surg−Fam',
        scoreLabel: 'Need',
      });
    },
  },

  // =========================================================================
  // FAMILY 8 · METACOGNITIVE & EPISTEMOLOGICAL (#73, #76, #78, #79)
  // =========================================================================
  {
    id: 'nb-reflective-alarm',
    number: 73,
    partner: 71,
    domain: 'autopsy-mm',
    title: 'Hindsight alarm filter',
    question: 'Reflective guard: drop loudest opening Alarm (anchor). Between remaining 2, higher Final−Base?',
    fields: ['Alarm', 'Final', 'Base'],
    term: 'Reflective review rejects the loudest initial monitor alarm to catch the steepest unannounced deterioration.',
    build(rng, names, winIdx) {
      const aS = pick(rng, [-1, 0, 1]);
      const fS = pick(rng, [0, 2, 4, 6]);
      const bS = pick(rng, [0, 1, 2]);
      return buildRivalGame(rng, winIdx, {
        rivalTakesMin: false,
        colA: [3 + aS, 6 + aS, 9 + aS],
        colB: [10 + fS, 16 + fS, 22 + fS],
        colC: [7 + bS, 5 + bS, 3 + bS],
        rivalName: 'Anchor drop',
        colALabel: 'Alarm',
        colBLabel: 'Final−Base',
        diffScore: true,
      });
    },
  },
  {
    id: 'nb-heuristic-blood-pair',
    number: 76,
    partner: 46,
    domain: 'triage',
    title: 'Fast-frugal dual screen',
    question: 'Fast-frugal (shortcut) screen: escalate ONLY if Bleed and Pulse both exceed 3-bay mean. Who?',
    fields: ['Bleed', 'Pulse', 'Wait'],
    term: 'A fast-and-frugal bedside rule requires both blood loss and pulse rate to beat peer averages before activating massive transfusion.',
    build(rng, names, winIdx) {
      return buildMeanIntersection(rng, winIdx, {
        baseA: 350,
        baseB: 92,
        stepA: 50,
        stepB: 4,
        labelA: 'Bleed',
        labelB: 'Pulse',
        auxVals: [5, 11, 17],
      });
    },
  },
  {
    id: 'nb-ontological-driver',
    number: 78,
    partner: 13,
    domain: 'autopsy-mm',
    title: 'Primary driver triad',
    question: 'Top-2 Acid bays share 1 primary Driver (root toxin). Between those 2, who has lower BP?',
    fields: ['Drivers', 'Acid', 'BP'],
    term: 'Ontological screening intersects the two acidotic bays to isolate the primary causal driver before prioritizing hypotension.',
    build(rng, names, winIdx) {
      const [x, y, z] = shuffle(rng, ['K', 'L', 'M', 'S']);
      const aS = pick(rng, [0, 1, 2]);
      const bS = pick(rng, [0, 4, 8]);
      const [a1, a2] = shuffle(rng, [8 + aS, 10 + aS]);
      const trapLow = rng() < 0.5;
      const wBP = trapLow ? 78 + bS : 70 + bS;
      const r1BP = trapLow ? 88 + bS : 80 + bS;
      const r2BP = trapLow ? 70 + bS : 92 + bS;
      const { rows } = assignSlots(winIdx, [x + y, a1, wBP], [x + z, a2, r1BP], [y + z, 3 + aS, r2BP], rng);
      return {
        rows,
        reasons: rows.map((r, i) => {
          const [pair, acid, bp] = r;
          if (i === winIdx) return `Top-2 Acid isolate Driver ${x}; ${pair} has lower BP (${bp}) among carriers.`;
          if (pair.includes(x)) return `Carries Driver ${x} (${pair}, Acid ${acid}), but higher BP (${bp}).`;
          return `Low Acid (${acid}) rules out Driver ${x} (BP ${bp}).`;
        }),
      };
    },
  },
  {
    id: 'nb-analogical-cpp-triangle',
    number: 79,
    partner: 29,
    domain: 'hemorrhage',
    title: 'Retrograde aortic tear',
    question: 'Retrograde tear (backward vessel peel) starts at highest Zone, reaches ≤2 zones upstream. Other bay hit?',
    fields: ['Zone', 'BP', 'Pain'],
    term: 'Retrograde aortic dissection peels backward from the entry zone toward the heart, hitting bays within two proximal zones.',
    build(rng, names, winIdx) {
      const origin = pick(rng, [5, 6]);
      const hitZ = origin - pick(rng, [1, 2]);
      const farZ = origin - pick(rng, [3, 4]);
      const bS = pick(rng, [0, 4, 8, 12]);
      const pS = pick(rng, [0, 1, 2]);
      const [bW, b1, b2] = shuffle(rng, [152 + bS, 168 + bS, 184 + bS]);
      const [pW, p1, p2] = shuffle(rng, [6 + pS, 8 + pS, 10 + pS]);
      const r2Row = [origin, b2, p2];
      const wRow = [hitZ, bW, pW];
      const r1Row = [farZ, b1, p1];
      const { rows, r2 } = assignSlots(winIdx, wRow, r1Row, r2Row, rng);
      return {
        rows,
        reasons: rows.map((v, i) => {
          if (i === r2) return `Origin tear at highest Zone ${v[0]} threatens Zones ${v[0] - 2}–${v[0] - 1}.`;
          if (i === winIdx) return `Zone ${v[0]} lies ≤2 zones upstream of ${names[r2]}’s Zone ${origin} tear.`;
          return `Zone ${v[0]} is ${origin - v[0]} zones upstream (outside ≤2 window; BP ${v[1]}).`;
        }),
      };
    },
  },
]);
