// 80 Symmetric 3-Patient Peer-Coupled N-Back Clinical Models spanning all 80
// reasoning types, all 8 families, and all 3 clinical phases for "Climb the Ladder".
// Every patient row is 100% structurally symmetric (no dead anchor labels that shrink
// guesses from 3 to 2), blocks single-column shortcuts, varies across seeds, respects
// winIdx for zero positional bias, and composes seamlessly with Clinical Handoffs & Partner Constraints.
import { pick, shuffle } from './case-layout.js';
import { REASONING_TYPE_LIST } from './reasoning-types.js';
import {
  makeClinicalHandoff,
  reportsAgree,
  supportsPartnerExclusion,
  formatPartnerExclusion,
} from './nback-clashes.js';
import {
  assignSlots,
  buildCondorcet,
  buildMillsTriad,
  buildTriangle,
  buildFeasiblePair,
  buildRivalGame,
  buildDiscrepancyDrop,
} from './nback-coupled-helpers.js';
import { EXTRA_NBACK_COUPLED_MODELS } from './nback-coupled-extra.js';

export const NBACK_COUPLED_MODELS = Object.freeze([
  // =========================================================================
  // FAMILY 1 · DIAGNOSTIC & INVESTIGATIVE (#1, #2, #3, #5, #6, #8, #9)
  // =========================================================================
  {
    id: 'nb-condorcet-shock',
    number: 1,
    partner: 55,
    domain: 'shock',
    title: 'Condorcet shock triage',
    question: 'Shock dominance (Condorcet): one bay beats BOTH peers on ≥2 axes (lower BP, higher HR, higher Lac). Who?',
    fields: ['BP', 'HR', 'Lac'],
    term: 'Comparing all three bays pairwise across BP, heart rate, and lactate isolates the lone Condorcet shock leader without single-column shortcuts.',
    build(rng, names, winIdx) {
      const s = pick(rng, [0, 2]);
      const built = buildCondorcet(rng, winIdx, {
        axes: [[94 + s, 84 + s, 74 + s], [108, 128, 146], [5, 7, 11]],
        worseHigh: [false, true, true],
      });
      const { rows } = assignSlots(winIdx, built.wVals, built.r1Vals, built.r2Vals, rng);
      return {
        rows,
        reasons: rows.map((v, i) => built.explain(v, rows.filter((_, j) => j !== i))),
      };
    },
  },
  {
    id: 'nb-mills-toxidrome',
    number: 2,
    partner: 3,
    domain: 'neuro-tox',
    title: 'Shared poison triad',
    question: 'Top-2 Lactate (acid) bays share 1 culprit toxin. Between those 2 carriers, who got higher Dose?',
    fields: ['Toxins', 'Lac', 'Dose'],
    term: 'Mill’s Method of Difference intersects the two acidotic bays to abduct the shared toxin, ignoring the non-carrier with highest raw dose.',
    build(rng, names, winIdx) {
      return buildMillsTriad(rng, winIdx, {
        letters: ['A', 'B', 'C', 'D'],
        metricName: 'Lactate',
        tieName: 'Dose',
        highVals: [8, 10],
        lowVal: 3,
        tieVals: [5, 8, 11],
      });
    },
  },
  {
    id: 'nb-mills-allergy',
    number: 3,
    partner: 2,
    domain: 'airway',
    title: 'Anaphylaxis drug filter',
    question: 'Top-2 Wheeze (airway spasm) bays share 1 trigger drug. Between those 2, who has lower SpO₂?',
    fields: ['Drugs', 'Wheeze', 'SpO₂'],
    term: 'Eliminating the uninvolved drug isolates the true anaphylaxis trigger before treating the more hypoxic carrier.',
    build(rng, names, winIdx) {
      const [x, y, z] = shuffle(rng, ['K', 'M', 'Q', 'V']);
      const [w1, w2] = shuffle(rng, [8, 10]);
      const { rows } = assignSlots(winIdx, [x + y, w1, 86], [x + z, w2, 91], [y + z, 3, 82], rng);
      return {
        rows,
        reasons: rows.map((r, i) => {
          const [pair, wh, o2] = r;
          if (i === winIdx) return `Top-2 Wheeze isolate trigger ${x}; ${pair} has lower SpO₂ (${o2}%) among carriers.`;
          if (pair.includes(x)) return `Carries trigger ${x} (${pair}, Wheeze ${wh}), but higher SpO₂ (${o2}%).`;
          return `Lowest raw SpO₂ (${o2}%), but low Wheeze (${wh}) rules out trigger ${x}.`;
        }),
      };
    },
  },
  {
    id: 'nb-law-fluid',
    number: 5,
    partner: 22,
    domain: 'shock',
    title: 'Fluid-response outlier',
    question: 'Two bays share the exact same BP rise per L fluid (bolus law). Who breaks it (occult bleed)?',
    fields: ['Fluid L', 'Pre BP', 'Post BP'],
    term: 'Inferring the shared fluid-responsiveness ratio across peers exposes the lone refractory patient still bleeding internally.',
    build(rng, names, winIdx) {
      const k = pick(rng, [8, 10]);
      const r1 = [1, 70, 70 + k];
      const r2 = [3, 66, 66 + 3 * k];
      const w = [2, 68, 68 + 2 * (k - 4)]; // middle Fluid, middle Pre BP!
      const { rows } = assignSlots(winIdx, w, r1, r2, rng);
      return {
        rows,
        reasons: rows.map((v, i) => {
          const rate = (v[2] - v[1]) / v[0];
          return i === winIdx
            ? `Rose only +${rate}/L (${v[1]}→${v[2]} on ${v[0]}L), breaking peers’ +${k}/L response.`
            : `Obeys shared +${k}/L fluid response (${v[1]}→${v[2]} on ${v[0]}L).`;
        }),
      };
    },
  },
  {
    id: 'nb-contact-root',
    number: 6,
    partner: 15,
    domain: 'autopsy-mm',
    title: 'Index contagion origin',
    question: 'Infection spreads only if Met h ≥ peer’s Sick h (contagion). Who is Patient Zero (source)?',
    fields: ['Met', 'Met h', 'Sick h'],
    term: 'Tracing peer-to-peer contact timestamps identifies Patient Zero—the sole bay sick before any contact with an infected peer.',
    build(rng, names, winIdx) {
      const rivals = shuffle(rng, [0, 1, 2].filter(i => i !== winIdx));
      const [b, c] = rivals;
      const base = pick(rng, [1, 2]);
      // W (source): sick at base+1, met C at base (C not sick until base+5!)
      // B: met W at base+2 (>= W sick base+1), sick at base+3
      // C: met B at base+4 (>= B sick base+3), sick at base+5
      const rows = [];
      rows[winIdx] = [names[c], base, base + 1];
      rows[b] = [names[winIdx], base + 2, base + 3];
      rows[c] = [names[b], base + 4, base + 5];
      const reasons = [];
      reasons[winIdx] = `Sick at ${base + 1}h after meeting ${names[c]} at ${base}h (long before ${names[c]} fell sick at ${base + 5}h) — Patient Zero.`;
      reasons[b] = `Met already-sick ${names[winIdx]} (${base + 1}h) at ${base + 2}h, then fell sick at ${base + 3}h.`;
      reasons[c] = `Met already-sick ${names[b]} (${base + 3}h) at ${base + 4}h, then fell sick at ${base + 5}h.`;
      return { rows, reasons };
    },
  },
  {
    id: 'nb-mills-vial',
    number: 8,
    partner: 72,
    domain: 'autopsy-mm',
    title: 'Tainted vial triad',
    question: 'Top-2 Fever °C bays share 1 bad vial (sepsis lot). Between those 2, who got more Doses?',
    fields: ['Vials', 'Temp', 'Doses'],
    term: 'Forensic lot matching intersects the two febrile bays to isolate the contaminated vial before ranking dose exposure.',
    build(rng, names, winIdx) {
      return buildMillsTriad(rng, winIdx, {
        letters: ['P', 'Q', 'R', 'S'],
        metricName: 'Temp',
        tieName: 'Doses',
        highVals: [39.4, 39.8],
        lowVal: 37.2,
        tieVals: [2, 4, 6],
      });
    },
  },
  {
    id: 'nb-evid-discrepancy',
    number: 9,
    partner: 74,
    domain: 'shock',
    title: 'Lab-scan error screen',
    question: 'Drop bay with largest |Lab−Scan| discrepancy (artifact). Between reliable 2, who has highest Lactate?',
    fields: ['Lab', 'Scan', 'Lac'],
    term: 'Evidential screening removes the single discordant chart whose lab and scan diverge widest before comparing true lactate.',
    build(rng, names, winIdx) {
      const s = pick(rng, [0, 2, 4]);
      const lS = pick(rng, [0, 1, 2]);
      return buildDiscrepancyDrop(rng, winIdx, {
        r2Row: [24 + s, 12 + s, 10 + lS],
        wRow: [16 + s, 14 + s, 8 + lS],
        r1Row: [15 + s, 16 + s, 5 + lS],
        gapLabel: 'Lab−Scan',
        scoreLabel: 'Lactate',
      });
    },
  },

  // =========================================================================
  // FAMILY 2 · LOGICAL & FORMAL (#15, #17, #19, #20)
  // =========================================================================
  {
    id: 'nb-contact-relay',
    number: 15,
    partner: 30,
    domain: 'triage',
    title: 'Contagion relay bridge',
    question: 'Spread needs Met h ≥ peer Sick h. Who is the relay (infected by one peer, infected the third)?',
    fields: ['Met', 'Met h', 'Sick h'],
    term: 'Transitive contact tracing isolates the middle bridge who both acquired infection from the index case and transmitted it onward.',
    build(rng, names, winIdx) {
      const rivals = shuffle(rng, [0, 1, 2].filter(i => i !== winIdx));
      const [src, end] = rivals;
      const base = pick(rng, [1, 2]);
      const rows = [];
      rows[src] = [names[end], base, base + 1];          // source (min Met, min Sick)
      rows[winIdx] = [names[src], base + 2, base + 3];   // RELAY (middle Met, middle Sick!)
      rows[end] = [names[winIdx], base + 4, base + 5];   // terminal (max Met, max Sick)
      const reasons = [];
      reasons[src] = `Index source (sick ${base + 1}h before ${names[end]} at ${base + 5}h); not infected by any peer.`;
      reasons[winIdx] = `Relay: infected by ${names[src]} at ${base + 2}h (sick ${base + 3}h), then infected ${names[end]} at ${base + 4}h.`;
      reasons[end] = `Terminal victim: infected by ${names[winIdx]} at ${base + 4}h; infected no one after ${base + 5}h.`;
      return { rows, reasons };
    },
  },
  {
    id: 'nb-triangle-bp',
    number: 17,
    partner: 72,
    domain: 'autopsy-mm',
    title: 'Arterial cuff paradox',
    question: 'All 3 Peer−Self BP gaps are verified true. Exactly 1 bay’s printed BP is wrong (contradiction). Who?',
    fields: ['BP', 'Peer', 'Peer−Self'],
    term: 'Checking pairwise consistency across a 3-patient arterial triangle uniquely pinpoints the lone corrupted blood-pressure chart.',
    build(rng, names, winIdx) {
      return buildTriangle(rng, names, winIdx, {
        unit: ' mmHg',
        baseVals: [78, 90, 104],
        corruptShift: [12, -12],
      });
    },
  },
  {
    id: 'nb-pair-blood',
    number: 19,
    partner: 46,
    domain: 'hemorrhage',
    title: 'Shared 10-U blood bank',
    question: 'Bank holds 10 U O-neg (universal) blood. Find the unique pair with Need sum ≤10; higher Shock?',
    fields: ['Need U', 'Shock', 'Crash m'],
    term: 'Combinatorial resource triage pairs two compatible patients inside a 10-unit blood cap, rejecting the unpairable extreme-shock bay.',
    build(rng, names, winIdx) {
      const need = pick(rng, [[4, 6, 7], [3, 7, 8], [4, 5, 7]]);
      const pS = pick(rng, [0, 1, 2]);
      const aS = pick(rng, [0, 2, 4]);
      return buildFeasiblePair(rng, winIdx, {
        cap: 10,
        needTriplet: need,
        prioTriplet: [6 + pS, 8 + pS, 10 + pS],
        auxTriplet: [18 + aS, 12 + aS, 8 + aS],
        unit: ' U',
        prioName: 'Shock',
      });
    },
  },
  {
    id: 'nb-pair-or',
    number: 20,
    partner: 43,
    domain: 'triage',
    title: 'Shared 20-min OR slot',
    question: 'One OR (theatre) has 20 min left. Find the unique pair with Op sum ≤20 min; higher Risk?',
    fields: ['Op', 'Risk', 'Wait'],
    term: 'Multi-constraint surgical scheduling finds the lone feasible 2-patient pair inside the 20-minute window before ranking risk.',
    build(rng, names, winIdx) {
      const need = pick(rng, [[8, 12, 13], [7, 13, 14], [9, 11, 13]]);
      const pS = pick(rng, [0, 1, 2]);
      const aS = pick(rng, [0, 2, 4]);
      return buildFeasiblePair(rng, winIdx, {
        cap: 20,
        needTriplet: need,
        prioTriplet: [5 + pS, 8 + pS, 10 + pS],
        auxTriplet: [16 + aS, 10 + aS, 6 + aS],
        unit: ' m',
        prioName: 'Risk',
      });
    },
  },

  // =========================================================================
  // FAMILY 3 · RELATIONAL & ABSTRACT (#22, #23, #25, #30)
  // =========================================================================
  {
    id: 'nb-law-pressor',
    number: 22,
    partner: 5,
    domain: 'shock',
    title: 'Refractory pressor outlier',
    question: 'Two bays share the exact same BP rise per pressor (BP drug) unit. Who breaks it (refractory)?',
    fields: ['Units', 'Pre BP', 'Post BP'],
    term: 'Anomalous vasopressor resistance stands out immediately when two peers share an identical pressure gain per unit infused.',
    build(rng, names, winIdx) {
      const k = pick(rng, [6, 8]);
      const r1 = [2, 68, 68 + 2 * k];
      const r2 = [4, 62, 62 + 4 * k];
      const w = [3, 66, 66 + 3 * (k - 3)]; // middle Units & Pre BP!
      const { rows } = assignSlots(winIdx, w, r1, r2, rng);
      return {
        rows,
        reasons: rows.map((v, i) => {
          const rate = (v[2] - v[1]) / v[0];
          return i === winIdx
            ? `Gained only +${rate}/U (${v[1]}→${v[2]} on ${v[0]}U), breaking peers’ +${k}/U pressor law.`
            : `Obeys shared +${k}/U pressor law (${v[1]}→${v[2]} on ${v[0]}U).`;
        }),
      };
    },
  },
  {
    id: 'nb-triangle-k',
    number: 23,
    partner: 17,
    domain: 'shock',
    title: 'Hemolyzed K⁺ triangle',
    question: 'All 3 Peer−Self K⁺ (potassium) gaps are verified. Exactly 1 bay’s printed K⁺ is corrupted. Who?',
    fields: ['K⁺', 'Peer', 'Peer−Self'],
    term: 'Antinomic lab verification uses pairwise potassium differences to catch one hemolyzed blood sample before wrongful arrest treatment.',
    build(rng, names, winIdx) {
      return buildTriangle(rng, names, winIdx, {
        unit: '',
        baseVals: [3.8, 4.6, 5.4],
        corruptShift: [1.4, -1.2],
      });
    },
  },
  {
    id: 'nb-law-rate',
    number: 25,
    partner: 40,
    domain: 'neuro-tox',
    title: 'Beta-blocker rate law',
    question: 'Two bays share the same HR drop per mg blocker (rate drug). Who breaks that higher-order ratio?',
    fields: ['Dose mg', 'Pre HR', 'Post HR'],
    term: 'Higher-order relational reasoning compares response-per-milligram ratios across bays to uncover hidden drug resistance.',
    build(rng, names, winIdx) {
      const k = pick(rng, [6, 8]);
      const r1 = [2, 122, 122 - 2 * k];
      const r2 = [4, 140, 140 - 4 * k];
      const w = [3, 130, 130 - 3 * (k - 4)];
      const { rows } = assignSlots(winIdx, w, r1, r2, rng);
      return {
        rows,
        reasons: rows.map((v, i) => {
          const drop = (v[1] - v[2]) / v[0];
          return i === winIdx
            ? `Dropped only ${drop} bpm/mg (${v[1]}→${v[2]} on ${v[0]}mg) vs peers’ ${k} bpm/mg.`
            : `Obeys shared ${k} bpm/mg drop (${v[1]}→${v[2]} on ${v[0]}mg).`;
        }),
      };
    },
  },
  {
    id: 'nb-contact-victim',
    number: 30,
    partner: 15,
    domain: 'triage',
    title: 'Two-hop contagion chain',
    question: 'Spread needs Met h ≥ peer Sick h. Trace the chain to the second-hop bay (infected by the relay).',
    fields: ['Met', 'Met h', 'Sick h'],
    term: 'Temporal ordering follows a 3-patient contact chain forward from source through relay to isolate the downstream second-hop exposure.',
    build(rng, names, winIdx) {
      const rivals = shuffle(rng, [0, 1, 2].filter(i => i !== winIdx));
      const [src, mid] = rivals;
      const base = pick(rng, [2, 3]);
      // Scramble Met h slightly? No, valid chain requires mid Met >= src Sick, win Met >= mid Sick!
      // Make src Met = base + 5 (after winIdx sick? No, if src Met winIdx at base+6, src Met is MAX so max Met isn't winIdx!)
      const rows = [];
      rows[src] = [names[winIdx], base + 6, base];       // source: Met h is MAX (base+6)!!
      rows[mid] = [names[src], base + 1, base + 2];      // relay
      rows[winIdx] = [names[mid], base + 3, base + 4];   // second-hop victim: MIDDLE Met h!
      const reasons = [];
      reasons[src] = `Patient Zero (sick ${base}h); met ${names[winIdx]} later at ${base + 6}h.`;
      reasons[mid] = `First-hop relay: infected by ${names[src]} at ${base + 1}h, sick ${base + 2}h.`;
      reasons[winIdx] = `Second-hop victim: infected by relay ${names[mid]} at ${base + 3}h (after ${names[mid]} sick at ${base + 2}h).`;
      return { rows, reasons };
    },
  },

  // =========================================================================
  // FAMILY 4 · PREDICTIVE & QUANTITATIVE (#34, #35, #37, #40)
  // =========================================================================
  {
    id: 'nb-stat-outlier',
    number: 34,
    partner: 58,
    domain: 'shock',
    title: 'Arterial line drift check',
    question: 'Drop bay with largest |Cuff−Art| drift (bad line). Between accurate 2, who has lower Art BP?',
    fields: ['Cuff', 'Art BP', 'HR'],
    term: 'Statistical outlier rejection removes the widest cuff-versus-arterial discrepancy before treating true hypotension.',
    build(rng, names, winIdx) {
      const bS = pick(rng, [0, 4, 8]);
      const hS = pick(rng, [0, 4, 8]);
      const r2Row = [96 + bS, 66 + bS, 142 + hS];
      const wRow = [80 + bS, 78 + bS, 128 + hS];
      const r1Row = [90 + bS, 88 + bS, 112 + hS];
      const { rows, r1, r2 } = assignSlots(winIdx, wRow, r1Row, r2Row, rng);
      return {
        rows,
        reasons: rows.map((v, i) => {
          const g = Math.abs(v[0] - v[1]);
          if (i === r2) return `Dropped: huge Cuff−Art drift (${g} mmHg), despite lowest raw Art BP (${v[1]}).`;
          if (i === winIdx) return `Accurate line (drift ${g}); lower Art BP (${v[1]} vs ${rows[r1][1]}) among valid lines.`;
          return `Accurate line (drift ${g}), but higher Art BP (${v[1]} vs ${rows[winIdx][1]}).`;
        }),
      };
    },
  },
  {
    id: 'nb-counterfactual-plt',
    number: 35,
    partner: 19,
    domain: 'hemorrhage',
    title: 'Shared 8-U platelet pool',
    question: 'Pool has 8 platelet (clotting) U. Find unique pair with Need sum ≤8 U; lower Plt count?',
    fields: ['Need', 'Plt', 'Bleed'],
    term: 'Counterfactual pooling identifies the sole two-patient pair fitting 8 platelet units, bypassing an unpairable low-platelet bay.',
    build(rng, names, winIdx) {
      const need = pick(rng, [[3, 5, 6], [2, 6, 7], [3, 4, 6]]);
      const pS = pick(rng, [0, 3, 6]);
      const bS = pick(rng, [0, 50, 100]);
      const r1Row = [need[0], 34 + pS, 400 + bS];
      const wRow = [need[1], 24 + pS, 650 + bS];
      const r2Row = [need[2], 14 + pS, 900 + bS];
      const { rows, r1, r2 } = assignSlots(winIdx, wRow, r1Row, r2Row, rng);
      return {
        rows,
        reasons: rows.map((v, i) => {
          if (i === winIdx) return `Only ≤8 U pair is ${v[0]}+${rows[r1][0]}=${v[0] + rows[r1][0]} U; lower Plt (${v[1]}k vs ${rows[r1][1]}k).`;
          if (i === r1) return `Fits ≤8 U pair (${v[0]}+${rows[winIdx][0]}=${v[0] + rows[winIdx][0]} U), but higher Plt (${v[1]}k vs ${rows[winIdx][1]}k).`;
          return `Needs ${v[0]} U: exceeds 8 U with either peer, despite lowest Plt (${v[1]}k).`;
        }),
      };
    },
  },
  {
    id: 'nb-predictive-surge',
    number: 37,
    partner: 38,
    domain: 'shock',
    title: 'Two-hour crash forecast',
    question: 'Drop bay with safest 2h BP (Now − 2×Drop). Between the other 2, who has higher Lactate (acid)?',
    fields: ['Now', 'Drop', 'Lac'],
    term: 'Predictive triage projects each patient’s blood pressure 2 hours ahead to rule out the stabilizing bay before ranking shock acid.',
    build(rng, names, winIdx) {
      const bS = pick(rng, [0, 4, 8]);
      const lS = pick(rng, [0, 1, 2]);
      const r2Row = [104 + bS, 6, 11 + lS];
      const wRow = [90 + bS, 12, 8 + lS];
      const r1Row = [82 + bS, 10, 5 + lS];
      const { rows, r1, r2 } = assignSlots(winIdx, wRow, r1Row, r2Row, rng);
      return {
        rows,
        reasons: rows.map((v, i) => {
          const f = v[0] - 2 * v[1];
          if (i === r2) return `Dropped: highest 2h forecast BP (${v[0]}−2×${v[1]}=${f}), despite raw Lactate ${v[2]}.`;
          if (i === winIdx) return `At-risk 2h BP (${f}); higher Lactate (${v[2]} vs ${rows[r1][2]}) among at-risk pair.`;
          return `At-risk 2h BP (${f}), but lower Lactate (${v[2]} vs ${rows[winIdx][2]}).`;
        }),
      };
    },
  },
  {
    id: 'nb-law-o2',
    number: 40,
    partner: 22,
    domain: 'airway',
    title: 'Shunt oxygenation law',
    question: 'Two bays share the exact same SpO₂ gain per L oxygen (ratio). Who breaks it (lung shunt)?',
    fields: ['O₂ L', 'Pre %', 'Post %'],
    term: 'A pulmonary shunt breaks the normal oxygen-gain-per-litre proportionality observed across peer airways.',
    build(rng, names, winIdx) {
      const k = pick(rng, [3, 4]);
      const r1 = [2, 84, 84 + 2 * k];
      const r2 = [4, 80, 80 + 4 * k];
      const w = [3, 82, 82 + 3 * (k - 2)]; // middle O2 L & Pre %!
      const { rows } = assignSlots(winIdx, w, r1, r2, rng);
      return {
        rows,
        reasons: rows.map((v, i) => {
          const gain = (v[2] - v[1]) / v[0];
          return i === winIdx
            ? `Gained only +${gain}%/L (${v[1]}→${v[2]}% on ${v[0]}L) vs peers’ +${k}%/L (shunt).`
            : `Obeys shared +${k}%/L oxygen gain (${v[1]}→${v[2]}% on ${v[0]}L).`;
        }),
      };
    },
  },

  // =========================================================================
  // FAMILY 5 · STRATEGIC & SYSTEMIC (#43, #44, #45, #46, #50, #52)
  // =========================================================================
  {
    id: 'nb-pair-vent',
    number: 43,
    partner: 20,
    domain: 'airway',
    title: 'Shared 16-L O₂ manifold',
    question: 'Manifold supplies 16 L/min O₂ (oxygen pipe). Find unique pair with Flow ≤16; lower SpO₂?',
    fields: ['Flow L', 'SpO₂', 'RR'],
    term: 'Strategic airway allocation selects the lone pair fitting shared manifold flow before prioritizing the more hypoxic bay.',
    build(rng, names, winIdx) {
      const need = pick(rng, [[6, 10, 11], [5, 11, 12], [7, 9, 11]]);
      const oS = pick(rng, [-2, 0, 2]);
      const rS = pick(rng, [0, 2, 4]);
      const r1Row = [need[0], 90 + oS, 22 + rS];
      const wRow = [need[1], 86 + oS, 28 + rS];
      const r2Row = [need[2], 80 + oS, 34 + rS];
      const { rows, r1, r2 } = assignSlots(winIdx, wRow, r1Row, r2Row, rng);
      return {
        rows,
        reasons: rows.map((v, i) => {
          if (i === winIdx) return `Only ≤16L pair is ${v[0]}+${rows[r1][0]}=${v[0] + rows[r1][0]}L; lower SpO₂ (${v[1]}% vs ${rows[r1][1]}%).`;
          if (i === r1) return `Fits ≤16L pair (${v[0]}+${rows[winIdx][0]}=${v[0] + rows[winIdx][0]}L), but higher SpO₂ (${v[1]}% vs ${rows[winIdx][1]}%).`;
          return `Needs ${v[0]}L: exceeds 16L manifold with either peer, despite lowest SpO₂ (${v[1]}%).`;
        }),
      };
    },
  },
  {
    id: 'nb-game-rival-or',
    number: 44,
    partner: 45,
    domain: 'triage',
    title: 'Rival surgical crew',
    question: 'Fast crew takes shortest OR (surgery) min. Between remaining 2 bays, who has higher Bleed mL?',
    fields: ['OR', 'Bleed', 'Crash'],
    term: 'Game-theoretic triage anticipates the rival team’s fastest-case claim so your team covers the worst remaining haemorrhage.',
    build(rng, names, winIdx) {
      const oS = pick(rng, [0, 2, 4]);
      const bS = pick(rng, [0, 50, 100]);
      const cS = pick(rng, [0, 2, 4]);
      return buildRivalGame(rng, winIdx, {
        rivalTakesMin: true,
        colA: [26 + oS, 18 + oS, 10 + oS],
        colB: [550 + bS, 800 + bS, 950 + bS],
        colC: [24 + cS, 15 + cS, 9 + cS],
        rivalName: 'Fast crew',
        colALabel: 'OR min',
        colBLabel: 'Bleed mL',
      });
    },
  },
  {
    id: 'nb-game-worst-case',
    number: 45,
    partner: 44,
    domain: 'shock',
    title: 'Evac helicopter claim',
    question: 'Air-evac takes highest Surv % (survival). Between remaining 2 bays, who has lower BP (shock)?',
    fields: ['Surv', 'BP', 'HR'],
    term: 'Adversarial/sequential triage removes the highest-survival evacuation pick to focus bedside resuscitation on the deeper shock left behind.',
    build(rng, names, winIdx) {
      const sS = pick(rng, [-4, 0, 4]);
      const bS = pick(rng, [0, 4, 8]);
      const hS = pick(rng, [0, 4, 8]);
      const r2Row = [92 + sS, 68 + bS, 146 + hS];
      const wRow = [80 + sS, 76 + bS, 130 + hS];
      const r1Row = [70 + sS, 88 + bS, 114 + hS];
      const { rows, r1, r2 } = assignSlots(winIdx, wRow, r1Row, r2Row, rng);
      return {
        rows,
        reasons: rows.map((v, i) => {
          if (i === r2) return `Taken by Air-evac (highest Surv ${v[0]}%), despite lowest BP (${v[1]}).`;
          if (i === winIdx) return `Remaining bay after Air-evac; lower BP (${v[1]} vs ${rows[r1][1]}).`;
          return `Remaining bay, but higher BP (${v[1]} vs ${rows[winIdx][1]}).`;
        }),
      };
    },
  },
  {
    id: 'nb-pair-staff',
    number: 46,
    partner: 19,
    domain: 'triage',
    title: '12-min surge prep cap',
    question: 'Team has 12 min before surge (mass arrival). Find unique pair with Prep ≤12; higher Acuity?',
    fields: ['Prep', 'Acuity', 'Wait'],
    term: 'Optimisation under a surge deadline identifies the only two bays that finish preparation before arrival, then prioritizes acuity.',
    build(rng, names, winIdx) {
      const need = pick(rng, [[5, 7, 8], [4, 8, 9], [5, 6, 8]]);
      const pS = pick(rng, [0, 1, 2]);
      const aS = pick(rng, [0, 2, 4]);
      return buildFeasiblePair(rng, winIdx, {
        cap: 12,
        needTriplet: need,
        prioTriplet: [6 + pS, 8 + pS, 10 + pS],
        auxTriplet: [20 + aS, 14 + aS, 7 + aS],
        unit: ' m',
        prioName: 'Acuity',
      });
    },
  },
  {
    id: 'nb-game-utility',
    number: 50,
    partner: 44,
    domain: 'hemorrhage',
    title: 'Fast-team utility split',
    question: 'Fast team takes lowest Need U (blood). Between remaining 2 bays, who has higher Net Gain?',
    fields: ['Need', 'Gain', 'Hgb'],
    term: 'Decision-theoretic coordination assigns your senior bay to maximize net survival gain after the rapid crew clears the low-volume case.',
    build(rng, names, winIdx) {
      const nS = pick(rng, [0, 1, 2]);
      const gS = pick(rng, [0, 1, 2]);
      const hS = pick(rng, [0, 1, 2]);
      return buildRivalGame(rng, winIdx, {
        rivalTakesMin: true,
        colA: [6 + nS, 4 + nS, 2 + nS],
        colB: [5 + gS, 8 + gS, 10 + gS],
        colC: [9 + hS, 7 + hS, 6 + hS],
        rivalName: 'Fast team',
        colALabel: 'Need U',
        colBLabel: 'Net Gain',
      });
    },
  },
  {
    id: 'nb-reverse-chain',
    number: 52,
    partner: 6,
    domain: 'autopsy-mm',
    title: 'Reverse line audit',
    question: 'Catheter sepsis (line infection) spreads if Pass ≥ donor Sick. Trace back from latest Sick to direct donor.',
    fields: ['From', 'Pass', 'Sick'],
    term: 'Reverse reasoning starts at the closing sepsis case and steps backward one causal link to identify who directly transmitted the fault.',
    build(rng, names, winIdx) {
      const rivals = shuffle(rng, [0, 1, 2].filter(i => i !== winIdx));
      const [root, latest] = rivals;
      const base = pick(rng, [1, 2]);
      // root -> winIdx (donor to latest!) -> latest (max Sick h)
      const rows = [];
      rows[root] = [names[latest], base + 6, base];        // root (Passed h MAX!)
      rows[winIdx] = [names[root], base + 1, base + 2];    // direct donor to latest! (MIDDLE Passed & Sick!)
      rows[latest] = [names[winIdx], base + 3, base + 5];  // latest Sick h -> points back to winIdx!
      const reasons = [];
      reasons[root] = `Earliest source (${base}h), two steps back from latest case ${names[latest]}.`;
      reasons[winIdx] = `Direct donor to latest case ${names[latest]} (passed at ${base + 3}h after falling sick at ${base + 2}h).`;
      reasons[latest] = `Latest Sick h (${base + 5}h); received tainted line directly from ${names[winIdx]}.`;
      return { rows, reasons };
    },
  },

  // =========================================================================
  // FAMILY 6 · CREATIVE & SYNTHETIC (#54, #55, #58, #61)
  // =========================================================================
  {
    id: 'nb-donor-rescue',
    number: 54,
    partner: 66,
    domain: 'hemorrhage',
    title: 'Peer blood rescue',
    question: 'O→all, A→A/AB, B→B/AB (blood match). Which OTHER bay can donate its Type to the highest-Acuity bay?',
    fields: ['Type', 'Acuity', 'Hgb'],
    term: 'Cross-matching links the sickest bay’s blood group to peers, isolating the sole compatible bedside donor.',
    build(rng, names, winIdx) {
      const targetType = pick(rng, ['A', 'B']);
      const badType = targetType === 'A' ? 'B' : 'A';
      const goodType = pick(rng, [targetType, 'O']);
      const r2Row = [targetType, 10, 6]; // sickest recipient!
      const wRow = [goodType, 7, 13];    // compatible donor!
      const r1Row = [badType, 8, 14];    // incompatible peer!
      const { rows, r2 } = assignSlots(winIdx, wRow, r1Row, r2Row, rng);
      return {
        rows,
        reasons: rows.map((v, i) => {
          if (i === r2) return `Highest-Acuity recipient (Acuity 10, Type ${targetType}) needing a compatible peer donor.`;
          if (i === winIdx) return `Type ${v[0]} safely donates to highest-Acuity bay ${names[r2]} (Type ${targetType}).`;
          return `Type ${v[0]} is incompatible with highest-Acuity bay ${names[r2]} (Type ${targetType}).`;
        }),
      };
    },
  },
  {
    id: 'nb-condorcet-sepsis',
    number: 55,
    partner: 1,
    domain: 'shock',
    title: 'Condorcet sepsis leader',
    question: 'Organ failure (Condorcet): one bay is worse than BOTH peers on ≥2 axes (Temp, WBC, Lac). Who?',
    fields: ['Temp', 'WBC', 'Lac'],
    term: 'Synthesizing temperature, white blood cell count, and lactate pairwise exposes the sole dominant sepsis deterioration.',
    build(rng, names, winIdx) {
      const built = buildCondorcet(rng, winIdx, {
        axes: [[37.4, 38.6, 39.8], [9, 15, 22], [2, 5, 9]],
        worseHigh: [true, true, true],
      });
      const { rows } = assignSlots(winIdx, built.wVals, built.r1Vals, built.r2Vals, rng);
      return {
        rows,
        reasons: rows.map((v, i) => built.explain(v, rows.filter((_, j) => j !== i))),
      };
    },
  },
  {
    id: 'nb-triangle-o2',
    number: 58,
    partner: 17,
    domain: 'airway',
    title: 'Pulse-ox drift triangle',
    question: 'All 3 Peer−Self SpO₂ (oxygen) gaps are verified. Exactly 1 bay’s printed SpO₂ is drifted. Who?',
    fields: ['SpO₂', 'Peer', 'Peer−Self'],
    term: 'Lateral cross-calibration across three simultaneous oximeters pinpoints the single drifted sensor without an extra blood gas.',
    build(rng, names, winIdx) {
      return buildTriangle(rng, names, winIdx, {
        unit: '%',
        baseVals: [85, 91, 96],
        corruptShift: [6, -6],
      });
    },
  },
  {
    id: 'nb-pair-plasma',
    number: 61,
    partner: 19,
    domain: 'hemorrhage',
    title: 'Shared 10-U plasma pool',
    question: 'Reserve holds 10 U plasma (clotting). Find unique pair with Need ≤10 U; lower Hgb (haemoglobin)?',
    fields: ['Need U', 'Hgb', 'BP'],
    term: 'Emergent reserve limits couple clotting-factor allocation across bays so the viable pair is treated instead of an unpairable outlier.',
    build(rng, names, winIdx) {
      const need = pick(rng, [[4, 6, 7], [3, 7, 8], [4, 5, 7]]);
      const hS = pick(rng, [0, 1, 2]);
      const bS = pick(rng, [0, 4, 8]);
      const r1Row = [need[0], 9 + hS, 92 + bS];
      const wRow = [need[1], 7 + hS, 82 + bS];
      const r2Row = [need[2], 5 + hS, 70 + bS];
      const { rows, r1, r2 } = assignSlots(winIdx, wRow, r1Row, r2Row, rng);
      return {
        rows,
        reasons: rows.map((v, i) => {
          if (i === winIdx) return `Only ≤10U pair is ${v[0]}+${rows[r1][0]}=${v[0] + rows[r1][0]}U; lower Hgb (${v[1]} vs ${rows[r1][1]}).`;
          if (i === r1) return `Fits ≤10U pair (${v[0]}+${rows[winIdx][0]}=${v[0] + rows[winIdx][0]}U), but higher Hgb (${v[1]} vs ${rows[winIdx][1]}).`;
          return `Needs ${v[0]}U: exceeds 10U with either peer, despite lowest Hgb (${v[1]}).`;
        }),
      };
    },
  },

  // =========================================================================
  // FAMILY 7 · SOCIAL, PSYCHOLOGICAL & ETHICAL (#62, #65, #66)
  // =========================================================================
  {
    id: 'nb-proxy-match',
    number: 62,
    partner: 66,
    domain: 'family-ethics',
    title: 'Multi-casualty kin link',
    question: 'Find the highest-Acuity bay’s Proxy (family code). Which OTHER bay shares that Proxy (kin)?',
    fields: ['Proxy', 'Acuity', 'Age'],
    term: 'Linking shared family surrogates across a mass-casualty triad ensures relatives receive coordinated updates before consent calls.',
    build(rng, names, winIdx) {
      const [kin, other] = shuffle(rng, ['F1', 'F2', 'F3']);
      const r2Row = [kin, 10, 44];   // highest Acuity
      const wRow = [kin, 6, 38];     // OTHER bay sharing kin!
      const r1Row = [other, 8, 52];  // higher acuity than W, wrong proxy!
      const { rows, r2 } = assignSlots(winIdx, wRow, r1Row, r2Row, rng);
      return {
        rows,
        reasons: rows.map((v, i) => {
          if (i === r2) return `Highest-Acuity bay (10), establishing target Proxy ${kin}.`;
          if (i === winIdx) return `Shares Proxy ${kin} with highest-Acuity bay ${names[r2]}.`;
          return `Proxy ${v[0]} differs from highest-Acuity bay ${names[r2]}’s Proxy (${kin}).`;
        }),
      };
    },
  },
  {
    id: 'nb-condorcet-icu',
    number: 65,
    partner: 66,
    domain: 'family-ethics',
    title: 'Condorcet ICU priority',
    question: 'Moral priority (Condorcet): one bay beats BOTH peers on ≥2 axes (Need, Gain, Years). Who?',
    fields: ['Need', 'Gain', 'Years'],
    term: 'Pairwise multi-principle triage reconciles Need, survival Gain, and life-Years without letting one extreme override both peers.',
    build(rng, names, winIdx) {
      const built = buildCondorcet(rng, winIdx, {
        axes: [[5, 7, 10], [4, 7, 9], [10, 25, 45]],
        worseHigh: [true, true, true],
      });
      const { rows } = assignSlots(winIdx, built.wVals, built.r1Vals, built.r2Vals, rng);
      return {
        rows,
        reasons: rows.map((v, i) => built.explain(v, rows.filter((_, j) => j !== i))),
      };
    },
  },
  {
    id: 'nb-organ-match',
    number: 66,
    partner: 62,
    domain: 'family-ethics',
    title: 'Living-donor HLA match',
    question: 'Find highest-Need bay’s HLA (tissue tag). Which OTHER bay matches that HLA with Consent = Yes?',
    fields: ['HLA', 'Need', 'Consent'],
    term: 'Ethical tissue matching requires both biological HLA compatibility with the highest-need recipient and explicit donor consent.',
    build(rng, names, winIdx) {
      const [tag, alt] = shuffle(rng, ['H1', 'H2', 'H3']);
      const r2Row = [tag, 10, 'Yes']; // highest Need recipient
      const wRow = [tag, 5, 'Yes'];   // consenting matching donor!
      const r1Row = [pick(rng, [tag, alt]), 7, 'No']; // declined consent (or wrong tag)
      const { rows, r2 } = assignSlots(winIdx, wRow, r1Row, r2Row, rng);
      return {
        rows,
        reasons: rows.map((v, i) => {
          if (i === r2) return `Highest-Need recipient (Need 10, HLA ${tag}).`;
          if (i === winIdx) return `Matches ${names[r2]}’s HLA (${tag}) with Consent = Yes.`;
          return `Consent is ${v[2]} (HLA ${v[0]}): cannot serve as donor for ${names[r2]}.`;
        }),
      };
    },
  },

  // =========================================================================
  // FAMILY 8 · METACOGNITIVE & EPISTEMOLOGICAL (#71, #72, #74, #75, #77, #80)
  // =========================================================================
  {
    id: 'nb-meta-anchoring',
    number: 71,
    partner: 73,
    domain: 'shock',
    title: 'Anchoring bias filter',
    question: 'Anchoring guard: drop loudest Pain bay (distractor). Between remaining 2, who has higher HR−BP?',
    fields: ['Pain', 'HR', 'BP'],
    term: 'Metacognitive triage sets aside the loudest pain complaint to compare objective shock gap (HR − BP) between the quiet bays.',
    build(rng, names, winIdx) {
      const hS = pick(rng, [0, 4, 8]);
      const bS = pick(rng, [0, 4, 8]);
      return buildRivalGame(rng, winIdx, {
        rivalTakesMin: false,
        colA: [3, 6, 10],
        colB: [118 + hS, 134 + hS, 148 + hS],
        colC: [88 + bS, 78 + bS, 70 + bS],
        rivalName: 'Anchoring drop',
        colALabel: 'Pain',
        colBLabel: 'HR−BP',
        diffScore: true,
      });
    },
  },
  {
    id: 'nb-mills-arrhythmia',
    number: 72,
    partner: 3,
    domain: 'neuro-tox',
    title: 'QT-prolonging drug triad',
    question: 'Top-2 QT (ECG alarm) bays share 1 culprit drug. Between those 2 carriers, higher Risk?',
    fields: ['Drugs', 'QT ms', 'Risk'],
    term: 'Epistemic drug screening intersects the two prolonged-QT bays to pinpoint the offending medication before treating the higher-risk carrier.',
    build(rng, names, winIdx) {
      return buildMillsTriad(rng, winIdx, {
        letters: ['D', 'F', 'H', 'L'],
        metricName: 'QT',
        tieName: 'Risk',
        highVals: [510, 540],
        lowVal: 410,
        tieVals: [4, 7, 10],
      });
    },
  },
  {
    id: 'nb-triangle-icp',
    number: 74,
    partner: 17,
    domain: 'neuro-tox',
    title: 'Skull-bolt drift triangle',
    question: 'All 3 Peer−Self ICP (skull pressure) gaps are verified. Exactly 1 bay’s printed ICP is drifted. Who?',
    fields: ['ICP', 'Peer', 'Peer−Self'],
    term: 'Critical verification checks pairwise intracranial pressure differences to expose a single miscalibrated skull bolt.',
    build(rng, names, winIdx) {
      return buildTriangle(rng, names, winIdx, {
        unit: '',
        baseVals: [12, 18, 26],
        corruptShift: [8, -7],
      });
    },
  },
  {
    id: 'nb-falsify-drop',
    number: 75,
    partner: 9,
    domain: 'hemorrhage',
    title: 'Bleed-estimate audit',
    question: 'Drop bay with largest |Est−Meas| bleed gap (bad estimate). Between reliable 2, higher Meas mL?',
    fields: ['Est mL', 'Meas mL', 'BP'],
    term: 'Falsifying visual blood-loss estimates excludes the wildly misjudged chart before prioritizing verified haemorrhage volume.',
    build(rng, names, winIdx) {
      const mS = pick(rng, [0, 50, 100]);
      const bS = pick(rng, [0, 4, 8]);
      const r2Row = [350 + mS, 950 + mS, 72 + bS];
      const wRow = [720 + mS, 750 + mS, 82 + bS];
      const r1Row = [520 + mS, 500 + mS, 94 + bS];
      const { rows, r1, r2 } = assignSlots(winIdx, wRow, r1Row, r2Row, rng);
      return {
        rows,
        reasons: rows.map((v, i) => {
          const g = Math.abs(v[0] - v[1]);
          if (i === r2) return `Dropped: largest Est−Meas gap (${g} mL), despite raw Meas ${v[1]} mL.`;
          if (i === winIdx) return `Reliable estimate (gap ${g} mL); higher Meas (${v[1]} vs ${rows[r1][1]} mL).`;
          return `Reliable estimate (gap ${g} mL), but lower Meas (${v[1]} vs ${rows[winIdx][1]} mL).`;
        }),
      };
    },
  },
  {
    id: 'nb-nonmono-drop',
    number: 77,
    partner: 38,
    domain: 'neuro-tox',
    title: 'Re-scan withdrawal rule',
    question: 'Withdraw bay improving most (Old−New ICP, skull pressure). Between remaining 2, higher New ICP?',
    fields: ['Old', 'New', 'Shift'],
    term: 'Non-monotonic reassessment withdraws the fastest-improving head injury before escalating care on refractory skull pressure.',
    build(rng, names, winIdx) {
      const iS = pick(rng, [0, 2, 4]);
      const shS = pick(rng, [0, 1, 2]);
      const r2Row = [32 + iS, 24 + iS, 9 + shS];
      const wRow = [22 + iS, 21 + iS, 7 + shS];
      const r1Row = [19 + iS, 17 + iS, 5 + shS];
      const { rows, r1, r2 } = assignSlots(winIdx, wRow, r1Row, r2Row, rng);
      return {
        rows,
        reasons: rows.map((v, i) => {
          const drop = v[0] - v[1];
          if (i === r2) return `Withdrawn: largest ICP drop (+${drop}, ${v[0]}→${v[1]}), despite raw New ICP ${v[1]}.`;
          if (i === winIdx) return `Refractory (drop +${drop}); higher New ICP (${v[1]} vs ${rows[r1][1]}).`;
          return `Refractory (drop +${drop}), but lower New ICP (${v[1]} vs ${rows[winIdx][1]}).`;
        }),
      };
    },
  },
  {
    id: 'nb-condorcet-trauma',
    number: 80,
    partner: 55,
    domain: 'triage',
    title: 'Integrative trauma leader',
    question: 'Capstone (Condorcet): one bay is worse than BOTH peers on ≥2 axes (Bleed, HR, Deficit). Who?',
    fields: ['Bleed', 'HR', 'Deficit'],
    term: 'Integrative bedside triage synthesizes haemorrhage, heart rate, and oxygen deficit pairwise to isolate the dominant trauma priority.',
    build(rng, names, winIdx) {
      const bS = pick(rng, [0, 50, 100]);
      const hS = pick(rng, [0, 4, 8]);
      const dS = pick(rng, [0, 1, 2]);
      const built = buildCondorcet(rng, winIdx, {
        axes: [[400 + bS, 700 + bS, 1000 + bS], [105 + hS, 128 + hS, 148 + hS], [3 + dS, 6 + dS, 10 + dS]],
        worseHigh: [true, true, true],
      });
      const { rows } = assignSlots(winIdx, built.wVals, built.r1Vals, built.r2Vals, rng);
      return {
        rows,
        reasons: rows.map((v, i) => built.explain(v, rows.filter((_, j) => j !== i))),
      };
    },
  },
  ...EXTRA_NBACK_COUPLED_MODELS,
]);

export const NBACK_COUPLED_BY_NUMBER = Object.freeze(
  Object.fromEntries(NBACK_COUPLED_MODELS.map(m => [m.number, m]))
);

export const NBACK_COUPLED_BY_ID = Object.freeze(
  Object.fromEntries(NBACK_COUPLED_MODELS.map(m => [m.id, m]))
);

export function generateCoupledNBackRound(model, { rng, names, winIdx, domain, allowClash, useHandoff = false }) {
  const built = model.build(rng, names, winIdx);
  const rivals = [0, 1, 2].filter(i => i !== winIdx);

  const checkHandoff = allowClash || useHandoff;
  const readback = checkHandoff && supportsPartnerExclusion(model.number) && rng() < 0.42;
  const handoff = checkHandoff && !readback;
  const steps = handoff
    ? makeClinicalHandoff(rng, winIdx, rivals, allowClash, names, domain?.id || model.domain, model.number)
    : null;
  const excluded = readback ? (allowClash ? winIdx : pick(rng, rivals)) : null;
  const exclusionMeta = readback ? formatPartnerExclusion(model.number, names[excluded]) : null;
  const links = steps?.links || [];
  const clash = readback ? excluded === winIdx : !reportsAgree(links, winIdx);

  const entries = shuffle(rng, [0, 1, 2]).map((id, i) => ({
    label: names[id],
    values: built.rows[id],
    report: handoff ? steps.reports[i] : '',
  }));
  const lines = entries.map(row => [row.label, ...row.values, row.report].filter(v => v !== '').join(' '));

  const rowReasons = Object.fromEntries(names.map((name, i) => [name, `${name}: ${built.reasons[i]}`]));
  const closestRival = rivals[0];
  const deduction = `${names[winIdx]}: ${built.reasons[winIdx]}`;
  const extraProof = handoff ? steps.proof : exclusionMeta ? exclusionMeta.text : '';

  return {
    nbackCoupledId: model.id,
    coupledBedsideWinner: names[winIdx],
    rowReasons,
    directive: model.question,
    title: model.title,
    fields: model.fields,
    term: model.term,
    entries,
    lines,
    links,
    handoff,
    formIndex: 0,
    excludedPatient: readback ? names[excluded] : null,
    exclusionText: exclusionMeta ? exclusionMeta.text : null,
    verdict: clash ? 'clash' : winIdx,
    isClash: clash,
    proof: [deduction, extraProof].filter(Boolean).join(' '),
    rival: rowReasons[names[closestRival]],
    partner: exclusionMeta
      ? exclusionMeta.partner
      : handoff
        ? 'Temporal reconstruction'
        : REASONING_TYPE_LIST.find(t => t.number === model.partner)?.shortName,
  };
}
