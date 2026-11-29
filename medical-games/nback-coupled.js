// 38 Symmetric 3-Patient Peer-Coupled N-Back Clinical Models spanning all 8 reasoning
// families and all 3 clinical phases for "Climb the Ladder" (1-Back to 6-Back).
// Every patient row is 100% structurally symmetric (no dead anchor labels that shrink
// guesses from 3 to 2), blocks single-column shortcuts, respects winIdx for zero
// positional bias, and composes seamlessly with Clinical Handoffs & Clashes.
import { pick, shuffle } from './case-layout.js';
import { REASONING_TYPE_LIST } from './reasoning-types.js';
import { makeClinicalHandoff, reportsAgree } from './nback-clashes.js';

function assignSlots(winIdx, winnerRow, r1Row, r2Row, rng) {
  const rivals = shuffle(rng, [0, 1, 2].filter(i => i !== winIdx));
  const out = [];
  out[winIdx] = winnerRow;
  out[rivals[0]] = r1Row;
  out[rivals[1]] = r2Row;
  return { rows: out, r1: rivals[0], r2: rivals[1] };
}

// Architecture A helper: Condorcet 3-axis dominance (randomizes which 1 axis holds W's extreme)
function buildCondorcet(rng, winIdx, { axes, worseHigh }) {
  // axisRank[row][col] in {0=best, 1=mid, 2=worst}:
  // W holds worst on exactly 1 randomly chosen axis and mid on the other 2 -> beats BOTH rivals 2-1!
  // R1 holds worst on axis b and mid on a; R2 holds worst on axis c and best on a,b.
  const perm = shuffle(rng, [0, 1, 2]);
  const [a, b, c] = perm;
  const wRanks = [1, 1, 1]; wRanks[a] = 2;
  const r1Ranks = [0, 0, 0]; r1Ranks[a] = 1; r1Ranks[b] = 2;
  const r2Ranks = [0, 0, 0]; r2Ranks[c] = 2;

  const val = (col, rank) => {
    const arr = axes[col]; // sorted best -> worst
    return arr[rank];
  };
  const makeVals = ranks => [val(0, ranks[0]), val(1, ranks[1]), val(2, ranks[2])];
  const wVals = makeVals(wRanks);
  const r1Vals = makeVals(r1Ranks);
  const r2Vals = makeVals(r2Ranks);

  const beatsCount = (u, v) => [0, 1, 2].reduce((n, i) =>
    n + ((worseHigh[i] ? u[i] > v[i] : u[i] < v[i]) ? 1 : 0), 0);

  return {
    wVals, r1Vals, r2Vals,
    explain(vals, peers) {
      const wins = peers.map(p => beatsCount(vals, p));
      if (wins.every(w => w >= 2)) {
        return `Condorcet leader (${vals.join(' / ')}): beats both peers on ≥2 of 3 axes.`;
      }
      return `(${vals.join(' / ')}): fails majority dominance against at least one peer.`;
    },
  };
}

// Architecture B helper: Mill's 3-Bay Cyclic Shared-Culprit (XY, XZ, YZ)
function buildMillsTriad(rng, winIdx, { letters, metricName, tieName, highVals, lowVal, tieVals }) {
  const [x, y, z] = shuffle(rng, letters);
  const [h1, h2] = shuffle(rng, highVals); // randomize whether W or R1 has highest raw metric!
  // W = culprit carrier with higher tieVal; R1 = culprit carrier with lower tieVal;
  // R2 = non-carrier with HIGHEST raw tieVal (trap!) and lowest metric!
  const w = { values: [x + y, h1, tieVals[1]], culprit: x };
  const r1 = { values: [x + z, h2, tieVals[0]], culprit: x };
  const r2 = { values: [y + z, lowVal, tieVals[2]], culprit: x };
  const { rows } = assignSlots(winIdx, w, r1, r2, rng);
  return {
    rows: rows.map(r => r.values),
    reasons: rows.map((r, i) => {
      const [pair, m, t] = r.values;
      if (i === winIdx) return `Top-2 ${metricName} (${m}) isolate culprit ${x}; ${pair} carries ${x} with higher ${tieName} (${t}).`;
      if (pair.includes(x)) return `Carries shared culprit ${x} (${pair}, ${metricName} ${m}), but lower ${tieName} (${t}) than winner.`;
      return `Highest raw ${tieName} (${t}), but lowest ${metricName} (${m}) excludes ${pair} from culprit ${x}.`;
    }),
  };
}

// Architecture D helper: Epistemic 3-Bay Corrupted-Monitor Triangle
function buildTriangle(rng, names, winIdx, { unit, baseVals, corruptShift }) {
  const sorted = shuffle(rng, baseVals);
  const rivals = shuffle(rng, [0, 1, 2].filter(i => i !== winIdx));
  const [r1, r2] = rivals;
  // True readings: assign baseVals to [r1, winIdx, r2]
  const trueVal = [];
  trueVal[r1] = sorted[0];
  trueVal[winIdx] = sorted[1];
  trueVal[r2] = sorted[2];
  // Corrupt ONLY winIdx's printed value so r1->r2 holds, while r2->W and W->r1 both fail!
  const shownVal = trueVal.slice();
  const delta = pick(rng, corruptShift);
  shownVal[winIdx] = Math.round((trueVal[winIdx] + delta) * 10) / 10;

  // Cyclic peer pointers: r1 -> r2 (true), r2 -> winIdx (uses trueVal[winIdx]), winIdx -> r1 (uses trueVal[winIdx])
  const peerOf = [];
  peerOf[r1] = r2;
  peerOf[r2] = winIdx;
  peerOf[winIdx] = r1;

  const fmtDiff = d => {
    const v = Math.round(d * 10) / 10;
    return v >= 0 ? `+${v}` : `${v}`;
  };

  const rows = [0, 1, 2].map(i => {
    const p = peerOf[i];
    const trueDiff = trueVal[p] - trueVal[i];
    return [shownVal[i], names[p], fmtDiff(trueDiff)];
  });

  const reasons = [0, 1, 2].map(i => {
    if (i === winIdx) {
      return `Printed ${shownVal[i]}${unit} breaks both verified peer gaps touching ${names[i]} (true ${trueVal[i]}${unit}), while ${names[r1]}↔${names[r2]} agrees.`;
    }
    return `Verified consistent: ${names[r1]} (${shownVal[r1]}) + (${fmtDiff(trueVal[r2] - trueVal[r1])}) = ${names[r2]} (${shownVal[r2]}).`;
  });

  return { rows, reasons };
}

// Architecture F helper: Feasible-Pair Resource Bottleneck (winner MIDDLE on all 3 cols!)
function buildFeasiblePair(rng, winIdx, { cap, needTriplet, prioTriplet, auxTriplet, higherPrioWins = true, unit, prioName }) {
  // needTriplet = [r1Need, wNeed, r2Need] where r1Need + wNeed <= cap, wNeed + r2Need > cap, r1Need + r2Need > cap
  // prioTriplet = [r1Prio, wPrio, r2Prio] where r2 has trap extreme, W beats R1, so W is MIDDLE on prio!
  // auxTriplet = [r1Aux, wAux, r2Aux] where W is MIDDLE!
  const wRow = [needTriplet[1], prioTriplet[1], auxTriplet[1]];
  const r1Row = [needTriplet[0], prioTriplet[0], auxTriplet[0]];
  const r2Row = [needTriplet[2], prioTriplet[2], auxTriplet[2]];
  const { rows, r1, r2 } = assignSlots(winIdx, wRow, r1Row, r2Row, rng);
  return {
    rows,
    reasons: rows.map((vals, i) => {
      if (i === winIdx) {
        return `Only pair fitting ≤${cap}${unit} is ${vals[0]}+${rows[r1][0]}=${vals[0] + rows[r1][0]}${unit}; beats partner on ${prioName} (${vals[1]} vs ${rows[r1][1]}).`;
      }
      if (i === r1) {
        return `Fits the unique ≤${cap}${unit} pair (${vals[0]}+${rows[winIdx][0]}=${vals[0] + rows[winIdx][0]}${unit}), but loses on ${prioName} (${vals[1]} vs ${rows[winIdx][1]}).`;
      }
      return `Needs ${vals[0]}${unit}: exceeds ${cap}${unit} with either peer (${vals[0]}+${rows[r1][0]} and ${vals[0]}+${rows[winIdx][0]}), despite extreme ${prioName} (${vals[1]}).`;
    }),
  };
}

// Architecture G helper: Rival-Team Sequential Game (winner MIDDLE on all 3 cols!)
function buildRivalGame(rng, winIdx, { rivalTakesMin, colA, colB, colC, rivalName, colALabel, colBLabel, higherBWins = true, diffScore = false }) {
  // r2 is taken by rival (extreme on colA, trap extreme on colB); W beats R1 on colB (or colB-colC).
  const wRow = [colA[1], colB[1], colC[1]];
  const r1Row = [colA[0], colB[0], colC[0]];
  const r2Row = [colA[2], colB[2], colC[2]];
  const { rows, r1, r2 } = assignSlots(winIdx, wRow, r1Row, r2Row, rng);
  return {
    rows,
    reasons: rows.map((vals, i) => {
      const scoreOf = v => diffScore ? v[1] - v[2] : v[1];
      if (i === r2) {
        return `Claimed first by ${rivalName} (${rivalTakesMin ? 'lowest' : 'highest'} ${colALabel}: ${vals[0]}).`;
      }
      if (i === winIdx) {
        return `Unclaimed after ${rivalName} takes ${colALabel} ${rows[r2][0]}; beats remaining peer on ${colBLabel} (${scoreOf(vals)} vs ${scoreOf(rows[r1])}).`;
      }
      return `Unclaimed, but loses to winner on ${colBLabel} (${scoreOf(vals)} vs ${scoreOf(rows[winIdx])}).`;
    }),
  };
}

// Architecture I helper: Discrepancy-Drop + Compare (winner MIDDLE on all 3 cols!)
function buildDiscrepancyDrop(rng, winIdx, { r2Row, wRow, r1Row, higherWins = true, gapLabel, scoreLabel }) {
  const { rows, r1, r2 } = assignSlots(winIdx, wRow, r1Row, r2Row, rng);
  const gap = v => Math.abs(v[0] - v[1]);
  return {
    rows,
    reasons: rows.map((vals, i) => {
      if (i === r2) {
        return `Dropped: largest ${gapLabel} gap (${gap(vals)} = |${vals[0]}−${vals[1]}|), despite extreme ${scoreLabel} (${vals[2]}).`;
      }
      if (i === winIdx) {
        return `Reliable (${gapLabel} gap ${gap(vals)}); beats other reliable bay on ${scoreLabel} (${vals[2]} vs ${rows[r1][2]}).`;
      }
      return `Reliable (${gapLabel} gap ${gap(vals)}), but loses to winner on ${scoreLabel} (${vals[2]} vs ${rows[winIdx][2]}).`;
    }),
  };
}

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
      return buildDiscrepancyDrop(rng, winIdx, {
        r2Row: [24, 12, 10], // gap 12 (dropped!), trap highest Lac 10
        wRow: [16, 14, 8],   // gap 2, MIDDLE on Lab/Scan/Lac!
        r1Row: [15, 16, 5],  // gap 1, lower Lac 5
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
      return buildFeasiblePair(rng, winIdx, {
        cap: 10,
        needTriplet: [4, 6, 7],
        prioTriplet: [6, 8, 10],
        auxTriplet: [18, 12, 8],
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
    fields: ['Op m', 'Risk', 'Wait m'],
    term: 'Multi-constraint surgical scheduling finds the lone feasible 2-patient pair inside the 20-minute window before ranking risk.',
    build(rng, names, winIdx) {
      return buildFeasiblePair(rng, winIdx, {
        cap: 20,
        needTriplet: [8, 12, 13],
        prioTriplet: [5, 8, 10],
        auxTriplet: [16, 10, 6],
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
      const r2Row = [96, 66, 142]; // gap 30 (dropped!), trap lowest Art BP 66
      const wRow = [80, 78, 128];  // gap 2, lower Art BP 78 -> winner (MIDDLE Art BP!)
      const r1Row = [90, 88, 112]; // gap 2, higher Art BP 88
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
    fields: ['Need U', 'Plt k', 'Bleed'],
    term: 'Counterfactual pooling identifies the sole two-patient pair fitting 8 platelet units, bypassing an unpairable low-platelet bay.',
    build(rng, names, winIdx) {
      const r1Row = [3, 34, 400];
      const wRow = [5, 24, 650];   // 3+5=8 <= 8; lower Plt 24 -> winner (MIDDLE on all 3!)
      const r2Row = [6, 14, 900];  // 6+3=9>8, 6+5=11>8 -> unpairable trap!
      const { rows, r1, r2 } = assignSlots(winIdx, wRow, r1Row, r2Row, rng);
      return {
        rows,
        reasons: rows.map((v, i) => {
          if (i === winIdx) return `Only ≤8 U pair is ${v[0]}+${rows[r1][0]}=8 U; lower Plt (${v[1]}k vs ${rows[r1][1]}k).`;
          if (i === r1) return `Fits ≤8 U pair (${v[0]}+${rows[winIdx][0]}=8 U), but higher Plt (${v[1]}k vs ${rows[winIdx][1]}k).`;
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
    fields: ['Now BP', 'Drop/h', 'Lac'],
    term: 'Predictive triage projects each patient’s blood pressure 2 hours ahead to rule out the stabilizing bay before ranking shock acid.',
    build(rng, names, winIdx) {
      const r2Row = [104, 6, 11]; // 2h BP = 92 (safest -> dropped!), trap highest Lac 11!
      const wRow = [90, 12, 8];   // 2h BP = 66, Lac 8 -> winner (MIDDLE on all 3!)
      const r1Row = [82, 10, 5];  // 2h BP = 62, Lac 5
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
      const r1Row = [6, 90, 22];
      const wRow = [10, 86, 28];  // 6+10=16 <=16; lower SpO2 -> winner (MIDDLE on all 3!)
      const r2Row = [11, 80, 34]; // 11+6=17>16 -> unpairable trap!
      const { rows, r1, r2 } = assignSlots(winIdx, wRow, r1Row, r2Row, rng);
      return {
        rows,
        reasons: rows.map((v, i) => {
          if (i === winIdx) return `Only ≤16L pair is ${v[0]}+${rows[r1][0]}=16L; lower SpO₂ (${v[1]}% vs ${rows[r1][1]}%).`;
          if (i === r1) return `Fits ≤16L pair (${v[0]}+${rows[winIdx][0]}=16L), but higher SpO₂ (${v[1]}% vs ${rows[winIdx][1]}%).`;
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
    fields: ['OR m', 'Bleed', 'Crash m'],
    term: 'Game-theoretic triage anticipates the rival team’s fastest-case claim so your team covers the worst remaining haemorrhage.',
    build(rng, names, winIdx) {
      return buildRivalGame(rng, winIdx, {
        rivalTakesMin: true,
        colA: [26, 18, 10],     // r2=10 taken by Fast crew; W=18 MIDDLE!
        colB: [550, 800, 950],  // r2=950 trap; W=800 MIDDLE!
        colC: [24, 15, 9],      // W=15 MIDDLE!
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
    fields: ['Surv %', 'BP', 'HR'],
    term: 'Adversarial/sequential triage removes the highest-survival evacuation pick to focus bedside resuscitation on the deeper shock left behind.',
    build(rng, names, winIdx) {
      const r2Row = [92, 68, 146]; // taken by Air-evac (highest Surv 92%), trap lowest BP 68!
      const wRow = [80, 76, 130];  // MIDDLE on all 3! Lower BP among remaining 2!
      const r1Row = [70, 88, 114];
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
    fields: ['Prep m', 'Acuity', 'Wait m'],
    term: 'Optimisation under a surge deadline identifies the only two bays that finish preparation before arrival, then prioritizes acuity.',
    build(rng, names, winIdx) {
      return buildFeasiblePair(rng, winIdx, {
        cap: 12,
        needTriplet: [5, 7, 8],
        prioTriplet: [6, 8, 10],
        auxTriplet: [20, 14, 7],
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
    fields: ['Need U', 'Gain', 'Hgb'],
    term: 'Decision-theoretic coordination assigns your senior bay to maximize net survival gain after the rapid crew clears the low-volume case.',
    build(rng, names, winIdx) {
      return buildRivalGame(rng, winIdx, {
        rivalTakesMin: true,
        colA: [6, 4, 2],      // r2=2 taken by Fast team; W=4 MIDDLE!
        colB: [5, 8, 10],     // r2=10 trap; W=8 MIDDLE!
        colC: [9, 7, 6],      // W=7 MIDDLE!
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
      const r1Row = [4, 9, 92];
      const wRow = [6, 7, 82];   // 4+6=10 <=10; lower Hgb 7 -> winner (MIDDLE on all 3!)
      const r2Row = [7, 5, 70];  // 7+4=11>10 -> unpairable trap!
      const { rows, r1, r2 } = assignSlots(winIdx, wRow, r1Row, r2Row, rng);
      return {
        rows,
        reasons: rows.map((v, i) => {
          if (i === winIdx) return `Only ≤10U pair is ${v[0]}+${rows[r1][0]}=10U; lower Hgb (${v[1]} vs ${rows[r1][1]}).`;
          if (i === r1) return `Fits ≤10U pair (${v[0]}+${rows[winIdx][0]}=10U), but higher Hgb (${v[1]} vs ${rows[winIdx][1]}).`;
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
      return buildRivalGame(rng, winIdx, {
        rivalTakesMin: false,
        colA: [3, 6, 10],       // r2=10 loudest Pain -> dropped! W=6 MIDDLE!
        colB: [118, 134, 148],  // W=134 MIDDLE!
        colC: [88, 78, 70],     // W=78 MIDDLE! Gaps: r1=30, W=56, r2=78(trap)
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
      const r2Row = [350, 950, 72]; // gap 600 (dropped!), trap highest Meas 950
      const wRow = [720, 750, 82];  // gap 30, MIDDLE Est/Meas/BP! Higher Meas 750!
      const r1Row = [520, 500, 94]; // gap 20, lower Meas 500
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
    fields: ['Old ICP', 'New ICP', 'Shift'],
    term: 'Non-monotonic reassessment withdraws the fastest-improving head injury before escalating care on refractory skull pressure.',
    build(rng, names, winIdx) {
      const r2Row = [32, 24, 9]; // drop +8 (withdrawn!), trap highest New ICP 24!
      const wRow = [22, 21, 7];  // drop +1, MIDDLE on all 3! Higher New ICP 21!
      const r1Row = [18, 17, 5]; // drop +1? Wait: make r1 drop +2 (19->17) so r2 is unique max drop!
      const { rows, r1, r2 } = assignSlots(winIdx, [22, 21, 7], [19, 17, 5], r2Row, rng);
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
      const built = buildCondorcet(rng, winIdx, {
        axes: [[400, 700, 1000], [105, 128, 148], [3, 6, 10]],
        worseHigh: [true, true, true],
      });
      const { rows } = assignSlots(winIdx, built.wVals, built.r1Vals, built.r2Vals, rng);
      return {
        rows,
        reasons: rows.map((v, i) => built.explain(v, rows.filter((_, j) => j !== i))),
      };
    },
  },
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
  const readback = checkHandoff && [8, 15, 17, 20, 52, 72].includes(model.number) && rng() < 0.30;
  const handoff = checkHandoff && !readback;
  const steps = handoff
    ? makeClinicalHandoff(rng, winIdx, rivals, allowClash, names, domain?.id || model.domain, model.number)
    : null;
  const excluded = readback ? (allowClash ? winIdx : pick(rng, rivals)) : null;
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
  const extraProof = handoff ? steps.proof : readback ? `Handoff excluded ${names[excluded]}.` : '';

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
    verdict: clash ? 'clash' : winIdx,
    isClash: clash,
    proof: [deduction, extraProof].filter(Boolean).join(' '),
    rival: rowReasons[names[closestRival]],
    partner: readback
      ? 'Independent corroboration'
      : handoff
        ? 'Temporal reconstruction'
        : REASONING_TYPE_LIST.find(t => t.number === model.partner)?.shortName,
  };
}
