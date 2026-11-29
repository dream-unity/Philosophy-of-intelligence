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
} from './nback-coupled-helpers.js';

export const EXTRA_NBACK_COUPLED_MODELS = Object.freeze([
  // =========================================================================
  // FAMILY 1 · DIAGNOSTIC & INVESTIGATIVE (#4, #7, #10)
  // =========================================================================
  {
    id: 'nb-hypo-bolus-law',
    number: 4,
    partner: 9,
    domain: 'shock',
    title: 'Bolus response law',
    question: 'Two bays share the same BP gain per L fluid (bolus rule). Who refutes it (bleed)?',
    fields: ['Fluid', 'Pre', 'Post'],
    term: 'Hypothetico-deductive fluid resuscitation tests each bay against the shared blood-pressure response law to catch occult bleeding.',
    build(rng, names, winIdx) {
      const k = pick(rng, [8, 10, 12]);
      const bS = pick(rng, [0, 2, 4]);
      const r1 = [1, 72 + bS, 72 + bS + k];
      const r2 = [3, 66 + bS, 66 + bS + 3 * k];
      const w = [2, 69 + bS, 69 + bS + 2 * (k - 4)];
      const { rows } = assignSlots(winIdx, w, r1, r2, rng);
      return {
        rows,
        reasons: rows.map((v, i) => {
          const rate = (v[2] - v[1]) / v[0];
          return i === winIdx
            ? `Gained only +${rate}/L (${v[1]}→${v[2]} on ${v[0]}L), refuting peers’ +${k}/L bolus law.`
            : `Fits shared +${k}/L bolus law (${v[1]}→${v[2]} on ${v[0]}L).`;
        }),
      };
    },
  },
  {
    id: 'nb-mech-shunt-condorcet',
    number: 7,
    partner: 25,
    domain: 'airway',
    title: 'Ventilation shunt dominance',
    question: 'Ventilation shunt (Condorcet): one bay beats BOTH peers on ≥2 axes (lower O₂, higher CO₂, faster RR). Who?',
    fields: ['O₂', 'CO₂', 'RR'],
    term: 'Mechanistic gas-exchange triage compares oxygen, carbon dioxide, and breathing rate pairwise to isolate dominant ventilatory failure.',
    build(rng, names, winIdx) {
      const oS = pick(rng, [-2, 0, 2]);
      const cS = pick(rng, [0, 2, 4]);
      const rS = pick(rng, [0, 2, 4]);
      const built = buildCondorcet(rng, winIdx, {
        axes: [[95 + oS, 89 + oS, 82 + oS], [40 + cS, 52 + cS, 64 + cS], [18 + rS, 26 + rS, 36 + rS]],
        worseHigh: [false, true, true],
      });
      const { rows } = assignSlots(winIdx, built.wVals, built.r1Vals, built.r2Vals, rng);
      return { rows, reasons: rows.map((v, i) => built.explain(v, rows.filter((_, j) => j !== i))) };
    },
  },
  {
    id: 'nb-bayes-pathogen',
    number: 10,
    partner: 33,
    domain: 'airway',
    title: 'Outbreak pathogen triad',
    question: 'Top-2 Fever bays share 1 pathogen (germ). Between those 2 carriers, who has lower SpO₂?',
    fields: ['Germs', 'Temp', 'SpO₂'],
    term: 'Intersecting the two febrile bays updates pathogen likelihood before selecting the more hypoxic carrier.',
    build(rng, names, winIdx) {
      const [x, y, z] = shuffle(rng, ['A', 'B', 'C', 'D']);
      const [t1, t2] = shuffle(rng, [39.3, 39.8]);
      const oS = pick(rng, [-2, 0, 2]);
      const { rows } = assignSlots(winIdx, [x + y, t1, 86 + oS], [x + z, t2, 91 + oS], [y + z, 37.1, 82 + oS], rng);
      return {
        rows,
        reasons: rows.map((r, i) => {
          const [pair, temp, o2] = r;
          if (i === winIdx) return `Top-2 Fever isolate pathogen ${x}; ${pair} has lower SpO₂ (${o2}%) among carriers.`;
          if (pair.includes(x)) return `Carries pathogen ${x} (${pair}, ${temp}°C), but higher SpO₂ (${o2}%).`;
          return `Lowest raw SpO₂ (${o2}%), but normal Temp (${temp}°C) rules out pathogen ${x}.`;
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
    partner: 5,
    domain: 'shock',
    title: 'Lactate clearance rule',
    question: 'Two bays share the same Lactate (acid) drop per hour. Who breaks that induced rule?',
    fields: ['Hrs', 'Pre', 'Post'],
    term: 'Inductive monitoring generalizes the shared hourly lactate clearance rate across peers to spot the lone non-clearing bay.',
    build(rng, names, winIdx) {
      const k = pick(rng, [2, 3]);
      const lS = pick(rng, [0, 1, 2]);
      const r1 = [2, 9 + lS, 9 + lS - 2 * k];
      const r2 = [4, 15 + lS, 15 + lS - 4 * k];
      const w = [3, 12 + lS, 12 + lS - 3 * (k - 1)];
      const { rows } = assignSlots(winIdx, w, r1, r2, rng);
      return {
        rows,
        reasons: rows.map((v, i) => {
          const rate = (v[1] - v[2]) / v[0];
          return i === winIdx
            ? `Cleared only ${rate}/h (${v[1]}→${v[2]} over ${v[0]}h) vs peers’ ${k}/h clearance rule.`
            : `Fits shared ${k}/h lactate clearance (${v[1]}→${v[2]} over ${v[0]}h).`;
        }),
      };
    },
  },
  {
    id: 'nb-syllogism-evac',
    number: 13,
    partner: 11,
    domain: 'triage',
    title: 'Chopper extraction rule',
    question: 'Chopper takes fastest Prep m (triage rule). Between remaining 2 bays, who has higher Shock?',
    fields: ['Prep', 'Shock', 'Wait'],
    term: 'Syllogistic triage applies the evacuation rule first to remove the fastest-prep bay before comparing remaining shock scores.',
    build(rng, names, winIdx) {
      const pS = pick(rng, [0, 2, 4]);
      const sS = pick(rng, [0, 1, 2]);
      const wS = pick(rng, [0, 2, 4]);
      return buildRivalGame(rng, winIdx, {
        rivalTakesMin: true,
        colA: [16 + pS, 11 + pS, 5 + pS],
        colB: [5 + sS, 8 + sS, 10 + sS],
        colC: [20 + wS, 12 + wS, 6 + wS],
        rivalName: 'Chopper',
        colALabel: 'Prep',
        colBLabel: 'Shock',
      });
    },
  },
  {
    id: 'nb-cond-coag-triad',
    number: 14,
    partner: 51,
    domain: 'hemorrhage',
    title: 'Coagulopathy fault triad',
    question: 'Top-2 Bleed bays share 1 coag (clotting) fault. Between those 2, who has lower Hgb?',
    fields: ['Faults', 'Bleed', 'Hgb'],
    term: 'Conditional transfusion targets the shared clotting defect across top bleeders before prioritizing the lower haemoglobin.',
    build(rng, names, winIdx) {
      const [x, y, z] = shuffle(rng, ['F', 'P', 'T', 'V']);
      const bS = pick(rng, [0, 50, 100]);
      const hS = pick(rng, [0, 1, 2]);
      const [b1, b2] = shuffle(rng, [850 + bS, 950 + bS]);
      const { rows } = assignSlots(winIdx, [x + y, b1, 7 + hS], [x + z, b2, 9 + hS], [y + z, 350 + bS, 6 + hS], rng);
      return {
        rows,
        reasons: rows.map((r, i) => {
          const [pair, bl, hgb] = r;
          if (i === winIdx) return `Top-2 Bleed isolate fault ${x}; ${pair} has lower Hgb (${hgb}) among carriers.`;
          if (pair.includes(x)) return `Carries fault ${x} (${pair}, ${bl} mL), but higher Hgb (${hgb}).`;
          return `Lowest raw Hgb (${hgb}), but low Bleed (${bl} mL) rules out fault ${x}.`;
        }),
      };
    },
  },
  {
    id: 'nb-disj-co2-triangle',
    number: 16,
    partner: 14,
    domain: 'airway',
    title: 'Capnograph drift triangle',
    question: 'All 3 Peer−Self CO₂ (waste gas) gaps hold. Exactly 1 bay’s printed CO₂ is wrong. Who?',
    fields: ['CO₂', 'Peer', 'Peer−Self'],
    term: 'Disjunctive sensor auditing uses verified pairwise CO₂ differences to pinpoint the lone drifted capnograph.',
    build(rng, names, winIdx) {
      const s = pick(rng, [0, 2, 4]);
      return buildTriangle(rng, names, winIdx, {
        unit: '',
        baseVals: [36 + s, 46 + s, 58 + s],
        corruptShift: [9, -9],
      });
    },
  },
  {
    id: 'nb-recursive-relay',
    number: 18,
    partner: 15,
    domain: 'neuro-tox',
    title: 'Meningitis relay chain',
    question: 'Spread needs Met ≥ peer Sick h (contagion). Who is the middle relay between source and end?',
    fields: ['Met', 'Met-h', 'Sick'],
    term: 'Recursive transmission tracing applies the contagion step twice to isolate the middle patient bridging index and terminal cases.',
    build(rng, names, winIdx) {
      const rivals = shuffle(rng, [0, 1, 2].filter(i => i !== winIdx));
      const [src, end] = rivals;
      const base = pick(rng, [1, 2, 3]);
      const rows = [];
      rows[src] = [names[end], base, base + 1];
      rows[winIdx] = [names[src], base + 2, base + 3];
      rows[end] = [names[winIdx], base + 4, base + 5];
      const reasons = [];
      reasons[src] = `Index case (sick ${base + 1}h before ${names[end]} at ${base + 5}h); not infected by peers.`;
      reasons[winIdx] = `Middle relay: caught infection from ${names[src]} at ${base + 2}h, passed to ${names[end]} at ${base + 4}h.`;
      reasons[end] = `Terminal case: infected by ${names[winIdx]} at ${base + 4}h; infected no one after ${base + 5}h.`;
      return { rows, reasons };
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
    title: 'Pressor-HR slope analogy',
    question: 'Two bays share the same HR rise per pressor (BP drug) unit. Who breaks that analogy?',
    fields: ['Units', 'Pre', 'Post'],
    term: 'Analogical pharmacology compares heart-rate acceleration per vasopressor unit across bays to catch blunted chronotropy.',
    build(rng, names, winIdx) {
      const k = pick(rng, [5, 7, 9]);
      const hS = pick(rng, [0, 4, 8]);
      const r1 = [2, 92 + hS, 92 + hS + 2 * k];
      const r2 = [4, 88 + hS, 88 + hS + 4 * k];
      const w = [3, 90 + hS, 90 + hS + 3 * (k - 3)];
      const { rows } = assignSlots(winIdx, w, r1, r2, rng);
      return {
        rows,
        reasons: rows.map((v, i) => {
          const rate = (v[2] - v[1]) / v[0];
          return i === winIdx
            ? `Rose only +${rate} bpm/U (${v[1]}→${v[2]} on ${v[0]}U) vs peers’ +${k} bpm/U.`
            : `Fits shared +${k} bpm/U slope (${v[1]}→${v[2]} on ${v[0]}U).`;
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
    question: 'Team holds 12 ICU units (capacity). Find unique pair with Need ≤12; lower Reserve?',
    fields: ['Need', 'Res', 'Acuity'],
    term: 'Antithetical capacity planning pairs two patients inside 12 ICU units and acts first on the partner with lower physiological reserve.',
    build(rng, names, winIdx) {
      const need = pick(rng, [[5, 7, 8], [4, 8, 9], [5, 6, 8]]);
      const rS = pick(rng, [0, 1, 2]);
      const aS = pick(rng, [0, 1, 2]);
      const r1Row = [need[0], 7 + rS, 5 + aS];
      const wRow = [need[1], 4 + rS, 8 + aS];   // lower Reserve 4 -> winner (MIDDLE!)
      const r2Row = [need[2], 2 + rS, 10 + aS]; // trap lowest Reserve 2, unpairable!
      const { rows, r1, r2 } = assignSlots(winIdx, wRow, r1Row, r2Row, rng);
      return {
        rows,
        reasons: rows.map((v, i) => {
          if (i === winIdx) return `Only ≤12U pair is ${v[0]}+${rows[r1][0]}=${v[0] + rows[r1][0]}U; lower Reserve (${v[1]} vs ${rows[r1][1]}).`;
          if (i === r1) return `Fits ≤12U pair (${v[0]}+${rows[winIdx][0]}=${v[0] + rows[winIdx][0]}U), but higher Reserve (${v[1]} vs ${rows[winIdx][1]}).`;
          return `Needs ${v[0]}U: exceeds 12U with either peer, despite lowest Reserve (${v[1]}).`;
        }),
      };
    },
  },
  {
    id: 'nb-cross-domain-sedation',
    number: 26,
    partner: 21,
    domain: 'autopsy-mm',
    title: 'Cross-unit sedation ratio',
    question: 'Two bays share the same sedation (sleep) BP drop per mg. Who breaks that cross-unit ratio?',
    fields: ['Dose', 'Pre', 'Post'],
    term: 'Cross-domain transfer carries blood-pressure drop per milligram across units to expose one hypersensitive hypotensive reaction.',
    build(rng, names, winIdx) {
      const k = pick(rng, [4, 6]);
      const bS = pick(rng, [0, 4, 8]);
      const r1 = [2, 118 + bS, 118 + bS - 2 * k];
      const r2 = [4, 126 + bS, 126 + bS - 4 * k];
      const w = [3, 122 + bS, 122 + bS - 3 * (k + 4)];
      const { rows } = assignSlots(winIdx, w, r1, r2, rng);
      return {
        rows,
        reasons: rows.map((v, i) => {
          const drop = (v[1] - v[2]) / v[0];
          return i === winIdx
            ? `Dropped ${drop} mmHg/mg (${v[1]}→${v[2]} on ${v[0]}mg), breaking peers’ ${k} mmHg/mg ratio.`
            : `Obeys shared ${k} mmHg/mg drop (${v[1]}→${v[2]} on ${v[0]}mg).`;
        }),
      };
    },
  },
  {
    id: 'nb-abstract-shock-shape',
    number: 27,
    partner: 55,
    domain: 'shock',
    title: 'Abstract acid-shock shape',
    question: 'Abstract dominance (shape): one bay worsens BOTH peers on ≥2 axes (lower BP, higher Lac, higher Base). Who?',
    fields: ['BP', 'Lac', 'Base'],
    term: 'Abstract pairwise dominance compares blood pressure, lactate, and base deficit structurally without single-column shortcuts.',
    build(rng, names, winIdx) {
      const bS = pick(rng, [0, 4, 8]);
      const lS = pick(rng, [0, 1, 2]);
      const dS = pick(rng, [0, 2, 4]);
      const built = buildCondorcet(rng, winIdx, {
        axes: [[96 + bS, 84 + bS, 72 + bS], [4 + lS, 7 + lS, 11 + lS], [5 + dS, 10 + dS, 16 + dS]],
        worseHigh: [false, true, true],
      });
      const { rows } = assignSlots(winIdx, built.wVals, built.r1Vals, built.r2Vals, rng);
      return { rows, reasons: rows.map((v, i) => built.explain(v, rows.filter((_, j) => j !== i))) };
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
    partner: 58,
    domain: 'airway',
    title: 'Aerosol spacing triangle',
    question: 'All 3 Peer−Self Bay-m (floor distance) gaps hold. Exactly 1 bay’s printed Pos is wrong. Who?',
    fields: ['Pos', 'Peer', 'Peer−Self'],
    term: 'Spatial triangulation checks pairwise floor distances to catch the single mislogged isolation bay.',
    build(rng, names, winIdx) {
      const s = pick(rng, [0, 2, 4]);
      return buildTriangle(rng, names, winIdx, {
        unit: ' m',
        baseVals: [4 + s, 10 + s, 18 + s],
        corruptShift: [5, -5],
      });
    },
  },
  {
    id: 'nb-struct-artery-triad',
    number: 31,
    partner: 3,
    domain: 'hemorrhage',
    title: 'Shared arterial hub',
    question: 'Top-2 Bleed bays share 1 torn vessel (artery). Between those 2, who has lower BP?',
    fields: ['Artery', 'Bleed', 'BP'],
    term: 'Structural vascular intersection pinpoints the shared injured artery before prioritizing the more hypotensive carrier.',
    build(rng, names, winIdx) {
      const [x, y, z] = shuffle(rng, ['A', 'C', 'F', 'I']);
      const bS = pick(rng, [0, 50, 100]);
      const pS = pick(rng, [0, 4, 8]);
      const [b1, b2] = shuffle(rng, [820 + bS, 940 + bS]);
      const { rows } = assignSlots(winIdx, [x + y, b1, 78 + pS], [x + z, b2, 88 + pS], [y + z, 320 + bS, 70 + pS], rng);
      return {
        rows,
        reasons: rows.map((r, i) => {
          const [pair, bl, bp] = r;
          if (i === winIdx) return `Top-2 Bleed isolate artery ${x}; ${pair} has lower BP (${bp}) among carriers.`;
          if (pair.includes(x)) return `Shares artery ${x} (${pair}, ${bl} mL), but higher BP (${bp}).`;
          return `Lowest raw BP (${bp}), but low Bleed (${bl} mL) excludes artery ${x}.`;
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
      const r2Row = [wit, 10 + aS, 42 + yS];
      const wRow = [wit, 6 + aS, 36 + yS];
      const r1Row = [other, 8 + aS, 50 + yS];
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
    title: 'Embolus odds dominance',
    question: 'Embolus (clot) dominance: one bay beats BOTH peers on ≥2 axes (higher Dimer, faster HR, lower O₂). Who?',
    fields: ['Dimer', 'HR', 'O₂'],
    term: 'Probabilistic clot triage weighs D-dimer, heart rate, and oxygen saturation pairwise to isolate the dominant pulmonary embolism.',
    build(rng, names, winIdx) {
      const dS = pick(rng, [0, 1, 2]);
      const hS = pick(rng, [0, 4, 8]);
      const oS = pick(rng, [-2, 0, 2]);
      const built = buildCondorcet(rng, winIdx, {
        axes: [[3 + dS, 7 + dS, 12 + dS], [98 + hS, 120 + hS, 142 + hS], [96 + oS, 90 + oS, 84 + oS]],
        worseHigh: [true, true, false],
      });
      const { rows } = assignSlots(winIdx, built.wVals, built.r1Vals, built.r2Vals, rng);
      return { rows, reasons: rows.map((v, i) => built.explain(v, rows.filter((_, j) => j !== i))) };
    },
  },
  {
    id: 'nb-hypo-surge-o2',
    number: 36,
    partner: 46,
    domain: 'airway',
    title: '18-L surge O₂ pair',
    question: 'Surge manifold holds 18 L O₂ (oxygen). Find unique pair with Flow ≤18; higher RR?',
    fields: ['Flow', 'RR', 'SpO₂'],
    term: 'Hypothetical surge planning finds the sole two-patient oxygen pair under 18 L/min before treating the faster breather.',
    build(rng, names, winIdx) {
      const need = pick(rng, [[7, 11, 12], [6, 12, 13], [8, 10, 12]]);
      const rS = pick(rng, [0, 2, 4]);
      const oS = pick(rng, [-2, 0, 2]);
      return buildFeasiblePair(rng, winIdx, {
        cap: 18,
        needTriplet: need,
        prioTriplet: [20 + rS, 28 + rS, 36 + rS],
        auxTriplet: [92 + oS, 88 + oS, 82 + oS],
        unit: ' L',
        prioName: 'RR',
      });
    },
  },
  {
    id: 'nb-prog-coma-arc',
    number: 38,
    partner: 37,
    domain: 'neuro-tox',
    title: 'Two-hour coma prognosis',
    question: 'Drop bay with best 2h GCS (Now+2×Gain, coma). Between other 2, who has higher ICP?',
    fields: ['Now', 'Gain', 'ICP'],
    term: 'Prognostic coma projection removes the fastest-recovering patient before treating higher skull pressure.',
    build(rng, names, winIdx) {
      const gS = pick(rng, [0, 1, 2]);
      const iS = pick(rng, [0, 2, 4]);
      const r2Row = [7 + gS, 3, 28 + iS]; // 2h GCS = 13+gS (best -> dropped!), trap highest ICP!
      const wRow = [6 + gS, 1, 23 + iS];  // 2h GCS = 8+gS, MIDDLE on all 3! Higher ICP 23!
      const r1Row = [5 + gS, 2, 18 + iS]; // 2h GCS = 9+gS, lower ICP 18
      const { rows, r1, r2 } = assignSlots(winIdx, wRow, r1Row, r2Row, rng);
      return {
        rows,
        reasons: rows.map((v, i) => {
          const f = v[0] + 2 * v[1];
          if (i === r2) return `Dropped: best 2h GCS (${v[0]}+2×${v[1]}=${f}), despite raw ICP ${v[2]}.`;
          if (i === winIdx) return `Poor 2h GCS (${f}); higher ICP (${v[2]} vs ${rows[r1][2]}).`;
          return `Poor 2h GCS (${f}), but lower ICP (${v[2]} vs ${rows[winIdx][2]}).`;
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
      const r2Row = [3 + lS, 1, 68 + bS]; // 1h Lac = 4 (lowest -> dropped!), trap lowest BP 68!
      const wRow = [6 + lS, 3, 78 + bS];  // 1h Lac = 9, MIDDLE on all 3! Lower BP 78!
      const r1Row = [8 + lS, 2, 88 + bS]; // 1h Lac = 10, higher BP 88
      const { rows, r1, r2 } = assignSlots(winIdx, wRow, r1Row, r2Row, rng);
      return {
        rows,
        reasons: rows.map((v, i) => {
          const f = v[0] + v[1];
          if (i === r2) return `Dropped: lowest 1h Lactate (${v[0]}+${v[1]}=${f}), despite lowest raw BP (${v[2]}).`;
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
    domain: 'hemorrhage',
    title: 'Drip-to-urine ratio law',
    question: 'Two bays share the same urine gain per L drip (ratio). Who breaks it (kidney shut)?',
    fields: ['Drip', 'Pre', 'Post'],
    term: 'Quantitative renal monitoring compares urine gain per litre infused across peers to flag acute kidney shutdown.',
    build(rng, names, winIdx) {
      const k = pick(rng, [10, 12, 15]);
      const uS = pick(rng, [0, 5, 10]);
      const r1 = [1, 25 + uS, 25 + uS + k];
      const r2 = [3, 15 + uS, 15 + uS + 3 * k];
      const w = [2, 20 + uS, 20 + uS + 2 * (k - 5)];
      const { rows } = assignSlots(winIdx, w, r1, r2, rng);
      return {
        rows,
        reasons: rows.map((v, i) => {
          const rate = (v[2] - v[1]) / v[0];
          return i === winIdx
            ? `Urine rose only +${rate}/L (${v[1]}→${v[2]} on ${v[0]}L) vs peers’ +${k}/L.`
            : `Fits shared +${k}/L renal response (${v[1]}→${v[2]} on ${v[0]}L).`;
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
    title: 'Renal-pressor feedback loop',
    question: 'Drop bay with best renal margin (Urine−Press, organ loop). Between other 2, higher Lac?',
    fields: ['Urine', 'Press', 'Lac'],
    term: 'Systems reasoning removes the healthiest urine-minus-pressor margin to isolate the worst escalating organ-perfusion loop.',
    build(rng, names, winIdx) {
      const uS = pick(rng, [0, 4, 8]);
      const lS = pick(rng, [0, 1, 2]);
      const r2Row = [44 + uS, 6, 11 + lS];  // margin 38 (best -> dropped!), trap highest Lac!
      const wRow = [26 + uS, 14, 8 + lS];   // margin 12, MIDDLE on all 3! Higher Lac 8!
      const r1Row = [20 + uS, 16, 5 + lS];  // margin 4, lower Lac 5
      const { rows, r1, r2 } = assignSlots(winIdx, wRow, r1Row, r2Row, rng);
      return {
        rows,
        reasons: rows.map((v, i) => {
          const m = v[0] - v[1];
          if (i === r2) return `Dropped: safest Urine−Pressor margin (${v[0]}−${v[1]}=${m}), despite raw Lac ${v[2]}.`;
          if (i === winIdx) return `Tight organ loop (margin ${m}); higher Lactate (${v[2]} vs ${rows[r1][2]}).`;
          return `Tight organ loop (margin ${m}), but lower Lactate (${v[2]} vs ${rows[winIdx][2]}).`;
        }),
      };
    },
  },
  {
    id: 'nb-instr-airway-pair',
    number: 47,
    partner: 46,
    domain: 'airway',
    title: '10-min airway kit pair',
    question: 'Airway kit has 10 min before arrest (cap). Find unique pair with Prep ≤10; lower O₂?',
    fields: ['Prep', 'O₂', 'RR'],
    term: 'Instrumental airway triage fits two viable setups inside a 10-minute arrest ceiling before prioritizing deeper hypoxia.',
    build(rng, names, winIdx) {
      const need = pick(rng, [[4, 6, 7], [3, 7, 8], [4, 5, 7]]);
      const oS = pick(rng, [-2, 0, 2]);
      const rS = pick(rng, [0, 2, 4]);
      const r1Row = [need[0], 91 + oS, 22 + rS];
      const wRow = [need[1], 86 + oS, 28 + rS];   // lower O2 -> winner (MIDDLE!)
      const r2Row = [need[2], 80 + oS, 34 + rS];  // trap lowest O2, unpairable!
      const { rows, r1, r2 } = assignSlots(winIdx, wRow, r1Row, r2Row, rng);
      return {
        rows,
        reasons: rows.map((v, i) => {
          if (i === winIdx) return `Only ≤10m pair is ${v[0]}+${rows[r1][0]}=${v[0] + rows[r1][0]}m; lower O₂ (${v[1]}% vs ${rows[r1][1]}%).`;
          if (i === r1) return `Fits ≤10m pair (${v[0]}+${rows[winIdx][0]}=${v[0] + rows[winIdx][0]}m), but higher O₂ (${v[1]}% vs ${rows[winIdx][1]}%).`;
          return `Needs ${v[0]}m: exceeds 10m with either peer, despite lowest O₂ (${v[1]}%).`;
        }),
      };
    },
  },
  {
    id: 'nb-second-order-gut',
    number: 48,
    partner: 42,
    domain: 'shock',
    title: 'Pressor gut-flow rebound',
    question: 'Drop bay with safest gut flow (Base−Press, rebound). Between other 2, higher Lac?',
    fields: ['Base', 'Press', 'Lac'],
    term: 'Second-order triage removes the best-perfused gut margin before acting on the higher-lactate ischaemic rebound.',
    build(rng, names, winIdx) {
      const fS = pick(rng, [0, 4, 8]);
      const lS = pick(rng, [0, 1, 2]);
      const r2Row = [36 + fS, 6, 11 + lS];  // res 30 (safest -> dropped!), trap highest Lac!
      const wRow = [28 + fS, 14, 8 + lS];   // res 14, MIDDLE on all 3! Higher Lac 8!
      const r1Row = [22 + fS, 16, 5 + lS];  // res 6, lower Lac 5
      const { rows, r1, r2 } = assignSlots(winIdx, wRow, r1Row, r2Row, rng);
      return {
        rows,
        reasons: rows.map((v, i) => {
          const res = v[0] - v[1];
          if (i === r2) return `Dropped: safest residual gut flow (${v[0]}−${v[1]}=${res}), despite raw Lac ${v[2]}.`;
          if (i === winIdx) return `Low gut flow (${res}); higher Lactate (${v[2]} vs ${rows[r1][2]}).`;
          return `Low gut flow (${res}), but lower Lactate (${v[2]} vs ${rows[winIdx][2]}).`;
        }),
      };
    },
  },
  {
    id: 'nb-risk-stroke-condorcet',
    number: 49,
    partner: 33,
    domain: 'neuro-tox',
    title: 'Stroke risk dominance',
    question: 'Stroke risk (Condorcet): one bay beats BOTH peers on ≥2 axes (higher NIH, higher ICP, lower BP). Who?',
    fields: ['NIH', 'ICP', 'BP'],
    term: 'Risk-based neuro-triage compares stroke severity, skull pressure, and blood pressure pairwise to isolate the dominant threat.',
    build(rng, names, winIdx) {
      const nS = pick(rng, [0, 2, 4]);
      const iS = pick(rng, [0, 2, 4]);
      const bS = pick(rng, [0, 4, 8]);
      const built = buildCondorcet(rng, winIdx, {
        axes: [[8 + nS, 14 + nS, 22 + nS], [12 + iS, 20 + iS, 28 + iS], [104 + bS, 88 + bS, 74 + bS]],
        worseHigh: [true, true, false],
      });
      const { rows } = assignSlots(winIdx, built.wVals, built.r1Vals, built.r2Vals, rng);
      return { rows, reasons: rows.map((v, i) => built.explain(v, rows.filter((_, j) => j !== i))) };
    },
  },
  {
    id: 'nb-algo-airway-branch',
    number: 51,
    partner: 11,
    domain: 'airway',
    title: 'Protocol branch handoff',
    question: 'Airway team takes lowest O₂ (protocol branch). Between remaining 2 bays, who has higher Bleed?',
    fields: ['O₂', 'Bleed', 'HR'],
    term: 'Algorithmic team branching assigns the airway crew to the lowest oxygen so your bay resolves the heavier bleed.',
    build(rng, names, winIdx) {
      const oS = pick(rng, [-2, 0, 2]);
      const bS = pick(rng, [0, 50, 100]);
      const hS = pick(rng, [0, 4, 8]);
      return buildRivalGame(rng, winIdx, {
        rivalTakesMin: true,
        colA: [94 + oS, 88 + oS, 80 + oS],
        colB: [500 + bS, 780 + bS, 960 + bS],
        colC: [108 + hS, 126 + hS, 144 + hS],
        rivalName: 'Airway team',
        colALabel: 'O₂',
        colBLabel: 'Bleed',
      });
    },
  },

  // =========================================================================
  // FAMILY 6 · CREATIVE & SYNTHETIC (#53, #56, #57, #59, #60)
  // =========================================================================
  {
    id: 'nb-divergent-spillover',
    number: 53,
    partner: 45,
    domain: 'triage',
    title: 'Spillover crew split',
    question: 'Fast crew takes shortest Wait m (triage). Between remaining 2 bays, who has higher Deficit?',
    fields: ['Wait', 'Def', 'HR'],
    term: 'Divergent staffing accounts for the quick-turnaround bay claimed by the fast crew before prioritizing leftover oxygen deficit.',
    build(rng, names, winIdx) {
      const wS = pick(rng, [0, 2, 4]);
      const dS = pick(rng, [0, 1, 2]);
      const hS = pick(rng, [0, 4, 8]);
      return buildRivalGame(rng, winIdx, {
        rivalTakesMin: true,
        colA: [18 + wS, 11 + wS, 4 + wS],
        colB: [4 + dS, 8 + dS, 12 + dS],
        colC: [108 + hS, 126 + hS, 144 + hS],
        rivalName: 'Fast crew',
        colALabel: 'Wait',
        colBLabel: 'Deficit',
      });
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
    title: 'Oxygen-delivery law',
    question: 'Two bays share the same O₂ gain per Hgb (blood pigment) unit. Who breaks it?',
    fields: ['Hgb', 'Pre', 'Post'],
    term: 'First-principles physiology checks oxygen delivery per haemoglobin unit across peers to spot impaired unloading.',
    build(rng, names, winIdx) {
      const k = pick(rng, [3, 4]);
      const oS = pick(rng, [0, 2, 4]);
      const r1 = [2, 62 + oS, 62 + oS + 2 * k];
      const r2 = [4, 56 + oS, 56 + oS + 4 * k];
      const w = [3, 59 + oS, 59 + oS + 3 * (k - 2)];
      const { rows } = assignSlots(winIdx, w, r1, r2, rng);
      return {
        rows,
        reasons: rows.map((v, i) => {
          const rate = (v[2] - v[1]) / v[0];
          return i === winIdx
            ? `Gained only +${rate}/Hgb (${v[1]}→${v[2]} on ${v[0]} Hgb) vs peers’ +${k}/Hgb.`
            : `Obeys shared +${k}/Hgb delivery law (${v[1]}→${v[2]} on ${v[0]} Hgb).`;
        }),
      };
    },
  },
  {
    id: 'nb-generative-factor-pair',
    number: 59,
    partner: 19,
    domain: 'hemorrhage',
    title: 'Shared 14-U clotting kit',
    question: 'Kit holds 14 factor (clotting) units. Find unique pair with Need ≤14; lower BP?',
    fields: ['Need', 'BP', 'Hgb'],
    term: 'Generative resource pooling finds the only two-patient factor pair fitting 14 units before treating the lower blood pressure.',
    build(rng, names, winIdx) {
      const need = pick(rng, [[6, 8, 9], [5, 9, 10], [6, 7, 9]]);
      const bS = pick(rng, [0, 4, 8]);
      const hS = pick(rng, [0, 1, 2]);
      const r1Row = [need[0], 90 + bS, 9 + hS];
      const wRow = [need[1], 78 + bS, 7 + hS];
      const r2Row = [need[2], 66 + bS, 5 + hS];
      const { rows, r1, r2 } = assignSlots(winIdx, wRow, r1Row, r2Row, rng);
      return {
        rows,
        reasons: rows.map((v, i) => {
          if (i === winIdx) return `Only ≤14U pair is ${v[0]}+${rows[r1][0]}=${v[0] + rows[r1][0]}U; lower BP (${v[1]} vs ${rows[r1][1]}).`;
          if (i === r1) return `Fits ≤14U pair (${v[0]}+${rows[winIdx][0]}=${v[0] + rows[winIdx][0]}U), but higher BP (${v[1]} vs ${rows[winIdx][1]}).`;
          return `Needs ${v[0]}U: exceeds 14U with either peer, despite lowest BP (${v[1]}).`;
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
    partner: 15,
    domain: 'triage',
    title: 'Fever context triangle',
    question: 'All 3 Peer−Self Temp °C (fever context) gaps hold. Exactly 1 bay’s printed Temp is drifted. Who?',
    fields: ['Temp', 'Peer', 'Peer−Self'],
    term: 'Contextual sensor checking verifies pairwise temperature differences to pinpoint the lone miscalibrated probe.',
    build(rng, names, winIdx) {
      const s = pick(rng, [0, 0.2, 0.4]);
      const r1 = v => Math.round((v + s) * 10) / 10;
      return buildTriangle(rng, names, winIdx, {
        unit: '°C',
        baseVals: [r1(37.2), r1(38.4), r1(39.6)],
        corruptShift: [1.2, -1.2],
      });
    },
  },
  {
    id: 'nb-narrative-zero',
    number: 69,
    partner: 63,
    domain: 'family-ethics',
    title: 'Shift escalation origin',
    question: 'Escalation spreads if Hand ≥ peer Crash h (arc). Who is the index Patient Zero?',
    fields: ['Peer', 'Hand', 'Crash'],
    term: 'Narrative reconstruction traces handoff timestamps backward across three bays to identify who triggered the shift cascade.',
    build(rng, names, winIdx) {
      const rivals = shuffle(rng, [0, 1, 2].filter(i => i !== winIdx));
      const [b, c] = rivals;
      const base = pick(rng, [1, 2, 3]);
      const rows = [];
      rows[winIdx] = [names[c], base, base + 1];
      rows[b] = [names[winIdx], base + 2, base + 3];
      rows[c] = [names[b], base + 4, base + 5];
      const reasons = [];
      reasons[winIdx] = `Crashed at ${base + 1}h after handing to ${names[c]} at ${base}h (before ${names[c]} crashed at ${base + 5}h) — origin.`;
      reasons[b] = `Received handoff from ${names[winIdx]} at ${base + 2}h, crashed at ${base + 3}h.`;
      reasons[c] = `Received handoff from ${names[b]} at ${base + 4}h, crashed at ${base + 5}h.`;
      return { rows, reasons };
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
      const bS = pick(rng, [0, 2, 4]);
      return buildRivalGame(rng, winIdx, {
        rivalTakesMin: false,
        colA: [3, 6, 10],
        colB: [10 + bS, 16 + bS, 21 + bS],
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
    title: 'Fast-frugal 14-U pair',
    question: 'Fast-frugal (shortcut) cap is 14 blood units. Find unique pair with Need ≤14; higher HR?',
    fields: ['Need', 'HR', 'Wait'],
    term: 'A fast-and-frugal blood cap picks the sole feasible pair under 14 units and prioritizes the faster heart rate.',
    build(rng, names, winIdx) {
      const need = pick(rng, [[6, 8, 9], [5, 9, 10], [6, 7, 9]]);
      const hS = pick(rng, [0, 4, 8]);
      const wS = pick(rng, [0, 2, 4]);
      return buildFeasiblePair(rng, winIdx, {
        cap: 14,
        needTriplet: need,
        prioTriplet: [110 + hS, 130 + hS, 148 + hS],
        auxTriplet: [18 + wS, 12 + wS, 6 + wS],
        unit: ' U',
        prioName: 'HR',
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
      const { rows } = assignSlots(winIdx, [x + y, a1, 78 + bS], [x + z, a2, 88 + bS], [y + z, 3 + aS, 70 + bS], rng);
      return {
        rows,
        reasons: rows.map((r, i) => {
          const [pair, acid, bp] = r;
          if (i === winIdx) return `Top-2 Acid isolate Driver ${x}; ${pair} has lower BP (${bp}) among carriers.`;
          if (pair.includes(x)) return `Carries Driver ${x} (${pair}, Acid ${acid}), but higher BP (${bp}).`;
          return `Lowest raw BP (${bp}), but low Acid (${acid}) rules out Driver ${x}.`;
        }),
      };
    },
  },
  {
    id: 'nb-analogical-cpp-triangle',
    number: 79,
    partner: 21,
    domain: 'neuro-tox',
    title: 'Perfusion-gap triangle',
    question: 'All 3 Peer−Self CPP (brain perfusion) gaps hold. Exactly 1 bay’s printed CPP is wrong. Who?',
    fields: ['CPP', 'Peer', 'Peer−Self'],
    term: 'Analogical schema transfer uses verified pairwise cerebral perfusion differences to isolate a single drifted monitor.',
    build(rng, names, winIdx) {
      const s = pick(rng, [0, 3, 6]);
      return buildTriangle(rng, names, winIdx, {
        unit: '',
        baseVals: [54 + s, 66 + s, 78 + s],
        corruptShift: [10, -10],
      });
    },
  },
]);
