// Shared builders for symmetric 3-patient peer-coupled N-Back models.
import { pick, shuffle } from './case-layout.js';

export function assignSlots(winIdx, winnerRow, r1Row, r2Row, rng) {
  const rivals = shuffle(rng, [0, 1, 2].filter(i => i !== winIdx));
  const out = [];
  out[winIdx] = winnerRow;
  out[rivals[0]] = r1Row;
  out[rivals[1]] = r2Row;
  return { rows: out, r1: rivals[0], r2: rivals[1] };
}

export function buildCondorcet(rng, winIdx, { axes, worseHigh }) {
  const perm = shuffle(rng, [0, 1, 2]);
  const [a, b, c] = perm;
  const wRanks = [1, 1, 1]; wRanks[a] = 2;
  const r1Ranks = [0, 0, 0]; r1Ranks[a] = 1; r1Ranks[b] = 2;
  const r2Ranks = [0, 0, 0]; r2Ranks[c] = 2;

  const val = (col, rank) => axes[col][rank];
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

export function buildMillsTriad(rng, winIdx, { letters, metricName, tieName, highVals, lowVal, tieVals }) {
  const [x, y, z] = shuffle(rng, letters);
  const [h1, h2] = shuffle(rng, highVals);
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

export function buildTriangle(rng, names, winIdx, { unit, baseVals, corruptShift }) {
  const sorted = shuffle(rng, baseVals);
  const rivals = shuffle(rng, [0, 1, 2].filter(i => i !== winIdx));
  const [r1, r2] = rivals;
  const trueVal = [];
  trueVal[r1] = sorted[0];
  trueVal[winIdx] = sorted[1];
  trueVal[r2] = sorted[2];
  const shownVal = trueVal.slice();
  const delta = pick(rng, corruptShift);
  shownVal[winIdx] = Math.round((trueVal[winIdx] + delta) * 10) / 10;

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

export function buildFeasiblePair(rng, winIdx, { cap, needTriplet, prioTriplet, auxTriplet, unit, prioName }) {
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

export function buildRivalGame(rng, winIdx, { rivalTakesMin, colA, colB, colC, rivalName, colALabel, colBLabel, diffScore = false }) {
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

export function buildDiscrepancyDrop(rng, winIdx, { r2Row, wRow, r1Row, gapLabel, scoreLabel }) {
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

// HAM-Nat / TMS Causal Pathway Cascade: A ->/⊣ B ->/⊣ C.
// Two bays share the same net cascade sign (++ and --, or +- and -+);
// only the winner produces the opposite net sign, with ZERO single-column leakage.
export function buildPathwayCascade(rng, winIdx, { effectName, vitalBase, vitalStep }) {
  const oddNeg = rng() < 0.5;
  const s = pick(rng, [-2, -1, 0, 1, 2, 3]);
  const v = [vitalBase + s * vitalStep, vitalBase + (s + 1) * vitalStep, vitalBase + (s + 2) * vitalStep];
  const [vW, v1, v2] = shuffle(rng, v);
  const pairW = oddNeg ? pick(rng, [['+', '−'], ['−', '+']]) : pick(rng, [['+', '+'], ['−', '−']]);
  const [pair1, pair2] = oddNeg ? [['+', '+'], ['−', '−']] : [['+', '−'], ['−', '+']];
  const wRow = [pairW[0], pairW[1], vW];
  const r1Row = [pair1[0], pair1[1], v1];
  const r2Row = [pair2[0], pair2[1], v2];
  const { rows } = assignSlots(winIdx, wRow, r1Row, r2Row, rng);
  const signOf = ([a, b]) => (a === b ? '+' : '−');
  return {
    rows,
    reasons: rows.map((vals, i) => {
      const net = signOf(vals);
      if (i === winIdx) {
        return `Cascade (${vals[0]} then ${vals[1]}) yields unique net ${net} ${effectName}, opposing both peers (${net === '+' ? '−' : '+'}).`;
      }
      return `Cascade (${vals[0]} then ${vals[1]}) yields net ${net} ${effectName}, matching the other non-target peer.`;
    }),
  };
}

// TMS / EMS Confounder-Shift Table (Simpson-style reversal):
// One bay looks worst on Raw only because of a large confounder; after subtracting
// Confounder (Adjusted = Raw − Conf), winner strictly leads both peers.
export function buildConfounderShift(rng, winIdx, { rawBase, step, unit, rawLabel, adjLabel }) {
  const s = pick(rng, [0, 1, 2, 3, 4]);
  const base = rawBase + s * step;
  const cBig = pick(rng, [4, 5, 6]) * step;
  const cMed = pick(rng, [1, 2]) * step;
  const cLow = 0;
  // Decoy r2: highest Raw, huge confounder -> lowest Adjusted
  const r2Adj = base;
  const r2Row = [r2Adj + cBig, cBig, base + 2 * step];
  // Winner w: moderate Raw, small confounder -> highest Adjusted
  const wAdj = base + 3 * step;
  const wRow = [wAdj + cLow, cLow, base + step];
  // Rival r1: intermediate Adjusted
  const r1Adj = base + step;
  const r1Row = [r1Adj + cMed, cMed, base + 3 * step];
  const { rows, r1, r2 } = assignSlots(winIdx, wRow, r1Row, r2Row, rng);
  return {
    rows,
    reasons: rows.map((vals, i) => {
      const adj = vals[0] - vals[1];
      if (i === winIdx) {
        return `${adjLabel} = ${vals[0]}−${vals[1]} = ${adj}${unit}: highest true burden once confounder is removed.`;
      }
      if (i === r2) {
        return `Highest ${rawLabel} (${vals[0]}${unit}), but ${vals[1]}${unit} confounder drops ${adjLabel} to ${adj}${unit}.`;
      }
      return `${adjLabel} = ${vals[0]}−${vals[1]} = ${adj}${unit}: below winner's ${rows[winIdx][0] - rows[winIdx][1]}${unit}.`;
    }),
  };
}

// HAM-Nat Proportional / Inverse Scaling Invariant (A × B = K conservation):
// Two bays obey the same physiological product K; only the winner breaks K.
export function buildScalingInvariant(rng, winIdx, { lawName, unit = '' }) {
  const templates = [
    { pairs: [[2, 6], [3, 4]], k: 12, breaks: [[2, 4], [3, 6], [4, 4]] },
    { pairs: [[2, 9], [3, 6]], k: 18, breaks: [[2, 6], [3, 8], [4, 6]] },
    { pairs: [[3, 8], [4, 6]], k: 24, breaks: [[3, 6], [4, 8], [2, 8]] },
    { pairs: [[2, 10], [4, 5]], k: 20, breaks: [[2, 8], [4, 6], [5, 5]] },
    { pairs: [[3, 10], [5, 6]], k: 30, breaks: [[3, 8], [5, 8], [4, 6]] },
  ];
  const tpl = pick(rng, templates);
  const brk = pick(rng, tpl.breaks);
  const scale = pick(rng, [1, 2]);
  const aux = shuffle(rng, [pick(rng, [72, 78, 84]), pick(rng, [88, 92, 96]), pick(rng, [102, 108, 114])]);
  const [p1, p2] = shuffle(rng, tpl.pairs);
  const flip = rng() < 0.5;
  const fmt = ([a, b], c) => flip ? [b * scale, a, c] : [a * scale, b, c];
  const wRow = fmt(brk, aux[0]);
  const r1Row = fmt(p1, aux[1]);
  const r2Row = fmt(p2, aux[2]);
  const kScaled = tpl.k * scale;
  const { rows } = assignSlots(winIdx, wRow, r1Row, r2Row, rng);
  return {
    rows,
    reasons: rows.map((vals, i) => {
      const prod = vals[0] * vals[1];
      if (i === winIdx) {
        return `Product ${vals[0]}×${vals[1]} = ${prod}${unit} breaks the ${lawName} constant (${kScaled}${unit}) held by both peers.`;
      }
      return `Product ${vals[0]}×${vals[1]} = ${prod}${unit} obeys the shared ${lawName} constant (${kScaled}${unit}).`;
    }),
  };
}

// Joint Above-Peer-Mean Intersection (zero single-column maximum heuristic!):
// R1 leads col A but fails col B; R2 leads col B but fails col A;
// ONLY Winner beats the 3-patient peer mean on BOTH A and B simultaneously.
export function buildMeanIntersection(rng, winIdx, { baseA, baseB, stepA, stepB, labelA, labelB, auxVals }) {
  const sA = pick(rng, [-1, 0, 1, 2, 3]);
  const sB = pick(rng, [-1, 0, 1, 2, 3]);
  const a0 = baseA + sA * stepA;
  const b0 = baseB + sB * stepB;
  const [cW, c1, c2] = shuffle(rng, auxVals);
  // Values on axis: [low=0, midHigh=+7, max=+8] -> mean = +5 -> ONLY midHigh and max > mean!
  const wRow = [a0 + 7 * stepA, b0 + 7 * stepB, cW];
  const r1Row = [a0 + 8 * stepA, b0, c1];
  const r2Row = [a0, b0 + 8 * stepB, c2];
  const { rows } = assignSlots(winIdx, wRow, r1Row, r2Row, rng);
  const meanA = Math.round(((wRow[0] + r1Row[0] + r2Row[0]) / 3) * 10) / 10;
  const meanB = Math.round(((wRow[1] + r1Row[1] + r2Row[1]) / 3) * 10) / 10;
  return {
    rows,
    reasons: rows.map((vals, i) => {
      const okA = vals[0] > meanA;
      const okB = vals[1] > meanB;
      if (i === winIdx) {
        return `Beats peer mean on BOTH ${labelA} (${vals[0]}>${meanA}) and ${labelB} (${vals[1]}>${meanB})—neither axis max alone wins.`;
      }
      return `${labelA} ${vals[0]} (${okA ? '>' : '<'}${meanA}), ${labelB} ${vals[1]} (${okB ? '>' : '<'}${meanB}): fails joint above-mean criterion.`;
    }),
  };
}

