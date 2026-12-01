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
  const trapHigh = rng() < 0.5;
  const wTie = trapHigh ? tieVals[1] : tieVals[2];
  const r1Tie = trapHigh ? tieVals[0] : tieVals[1];
  const r2Tie = trapHigh ? tieVals[2] : tieVals[0];
  const w = { values: [x + y, h1, wTie], culprit: x };
  const r1 = { values: [x + z, h2, r1Tie], culprit: x };
  const r2 = { values: [y + z, lowVal, r2Tie], culprit: x };
  const { rows } = assignSlots(winIdx, w, r1, r2, rng);
  return {
    rows: rows.map(r => r.values),
    reasons: rows.map((r, i) => {
      const [pair, m, t] = r.values;
      if (i === winIdx) return `Top-2 ${metricName} (${m}) isolate culprit ${x}; ${pair} carries ${x} with higher ${tieName} (${t}).`;
      if (pair.includes(x)) return `Carries shared culprit ${x} (${pair}, ${metricName} ${m}), but lower ${tieName} (${t}) than winner.`;
      return `Lowest ${metricName} (${m}) excludes ${pair} from culprit ${x} (${tieName} ${t}).`;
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
  const swapNeed = rng() < 0.5;
  const wNeed = swapNeed ? needTriplet[0] : needTriplet[1];
  const r1Need = swapNeed ? needTriplet[1] : needTriplet[0];
  const r2Need = needTriplet[2];
  const trapHigh = rng() < 0.5;
  const wPrio = trapHigh ? prioTriplet[1] : prioTriplet[2];
  const r1Prio = trapHigh ? prioTriplet[0] : prioTriplet[1];
  const r2Prio = trapHigh ? prioTriplet[2] : prioTriplet[0];
  const [wAux, r1Aux, r2Aux] = shuffle(rng, auxTriplet);
  const wRow = [wNeed, wPrio, wAux];
  const r1Row = [r1Need, r1Prio, r1Aux];
  const r2Row = [r2Need, r2Prio, r2Aux];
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
      return `Needs ${vals[0]}${unit}: exceeds ${cap}${unit} with either peer (${vals[0]}+${rows[r1][0]} and ${vals[0]}+${rows[winIdx][0]}), unpairable (${prioName} ${vals[1]}).`;
    }),
  };
}

export function buildRivalGame(rng, winIdx, { rivalTakesMin, colA, colB, colC, rivalName, colALabel, colBLabel, diffScore = false }) {
  const swapA = rng() < 0.5;
  const wA = swapA ? colA[0] : colA[1];
  const r1A = swapA ? colA[1] : colA[0];
  const r2A = colA[2];
  const trapHigh = rng() < 0.5;

  let wRow, r1Row, r2Row;
  if (diffScore) {
    const dLow = colB[0] - colC[0];
    const dMid = colB[1] - colC[1];
    const dHigh = colB[2] - colC[2];
    const wD = trapHigh ? dMid : dHigh;
    const r1D = trapHigh ? dLow : dMid;
    const r2D = trapHigh ? dHigh : dLow;
    const [wC, r1C, r2C] = shuffle(rng, colC);
    wRow = [wA, wC + wD, wC];
    r1Row = [r1A, r1C + r1D, r1C];
    r2Row = [r2A, r2C + r2D, r2C];
  } else {
    const wB = trapHigh ? colB[1] : colB[2];
    const r1B = trapHigh ? colB[0] : colB[1];
    const r2B = trapHigh ? colB[2] : colB[0];
    const [wC, r1C, r2C] = shuffle(rng, colC);
    wRow = [wA, wB, wC];
    r1Row = [r1A, r1B, r1C];
    r2Row = [r2A, r2B, r2C];
  }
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
  const trapHigh = rng() < 0.5;
  const swapBaseline = rng() < 0.5;
  const flipR2Sign = rng() < 0.5;

  const wScore = trapHigh ? wRow[2] : r2Row[2];
  const r1Score = trapHigh ? r1Row[2] : wRow[2];
  const r2Score = trapHigh ? r2Row[2] : r1Row[2];

  let w0 = wRow[0], w1 = wRow[1], r10 = r1Row[0], r11 = r1Row[1];
  if (swapBaseline) {
    const shift = Math.round((r10 + r11 - w0 - w1) / 2);
    w0 += shift;
    w1 += shift;
    r10 -= shift;
    r11 -= shift;
  }
  const r20 = flipR2Sign ? r2Row[1] : r2Row[0];
  const r21 = flipR2Sign ? r2Row[0] : r2Row[1];

  const { rows, r1, r2 } = assignSlots(
    winIdx,
    [w0, w1, wScore],
    [r10, r11, r1Score],
    [r20, r21, r2Score],
    rng
  );
  const gap = v => Math.abs(v[0] - v[1]);
  return {
    rows,
    reasons: rows.map((vals, i) => {
      if (i === r2) {
        return `Dropped: largest ${gapLabel} gap (${gap(vals)} = |${vals[0]}−${vals[1]}|; ${scoreLabel} ${vals[2]}).`;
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
  const swapConf = rng() < 0.5;
  const cBig = (swapConf ? 4 : pick(rng, [5, 6])) * step;
  const cMed = pick(rng, [1, 2]) * step;
  const cLow = 0;
  const [auxW, aux1, aux2] = shuffle(rng, [base + step, base + 2 * step, base + 3 * step]);
  const r2Adj = base;
  const wAdj = base + 3 * step;
  const r1Adj = base + step;
  const wConf = swapConf ? cMed : cLow;
  const r1Conf = swapConf ? cLow : cMed;
  const r2Row = [r2Adj + cBig, cBig, aux2];
  const wRow = [wAdj + wConf, wConf, auxW];
  const r1Row = [r1Adj + r1Conf, r1Conf, aux1];
  const { rows, r2 } = assignSlots(winIdx, wRow, r1Row, r2Row, rng);
  return {
    rows,
    reasons: rows.map((vals, i) => {
      const adj = vals[0] - vals[1];
      if (i === winIdx) {
        return `${adjLabel} = ${vals[0]}−${vals[1]} = ${adj}${unit}: highest true burden once confounder is removed.`;
      }
      if (i === r2) {
        return `${rawLabel} ${vals[0]}${unit} minus ${vals[1]}${unit} confounder drops ${adjLabel} to ${adj}${unit}.`;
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

// Joint Above-Peer-Mean Intersection (zero single-column maximum or median heuristic!):
// Across 3 regimes (mid/mid, max/mid, mid/max), ONLY Winner beats the 3-patient
// peer mean on BOTH A and B simultaneously while neither column has a fixed rank.
export function buildMeanIntersection(rng, winIdx, { baseA, baseB, stepA, stepB, labelA, labelB, auxVals }) {
  const sA = pick(rng, [-1, 0, 1, 2, 3]);
  const sB = pick(rng, [-1, 0, 1, 2, 3]);
  const a0 = baseA + sA * stepA;
  const b0 = baseB + sB * stepB;
  const [cW, c1, c2] = shuffle(rng, auxVals);
  const regime = pick(rng, [0, 1, 2]);
  let wRow, r1Row, r2Row;
  if (regime === 0) {
    wRow = [a0 + 7 * stepA, b0 + 7 * stepB, cW];
    r1Row = [a0 + 8 * stepA, b0, c1];
    r2Row = [a0, b0 + 8 * stepB, c2];
  } else if (regime === 1) {
    wRow = [a0 + 8 * stepA, b0 + 7 * stepB, cW];
    r1Row = [a0 + 7 * stepA, b0, c1];
    r2Row = [a0, b0 + 8 * stepB, c2];
  } else {
    wRow = [a0 + 7 * stepA, b0 + 8 * stepB, cW];
    r1Row = [a0 + 8 * stepA, b0, c1];
    r2Row = [a0, b0 + 7 * stepB, c2];
  }
  const { rows } = assignSlots(winIdx, wRow, r1Row, r2Row, rng);
  const meanA = Math.round(((wRow[0] + r1Row[0] + r2Row[0]) / 3) * 10) / 10;
  const meanB = Math.round(((wRow[1] + r1Row[1] + r2Row[1]) / 3) * 10) / 10;
  return {
    rows,
    reasons: rows.map((vals, i) => {
      const okA = vals[0] > meanA;
      const okB = vals[1] > meanB;
      if (i === winIdx) {
        return `Beats peer mean on BOTH ${labelA} (${vals[0]}>${meanA}) and ${labelB} (${vals[1]}>${meanB})—neither axis alone wins.`;
      }
      return `${labelA} ${vals[0]} (${okA ? '>' : '<'}${meanA}), ${labelB} ${vals[1]} (${okB ? '>' : '<'}${meanB}): fails joint above-mean criterion.`;
    }),
  };
}


