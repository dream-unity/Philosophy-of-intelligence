// Each round uses three different clinical profiles. With any finding masked, a
// rival must still be able to win. Reassigning a printed finding between names
// must also be able to change the call without introducing a new reading.
import { createRng, pick, shuffle } from './case-layout.js';
import { clinicalProfiles } from './clinical-evidence.js';

const cache = new WeakMap();
const PERMUTATIONS = [[1,0,2], [2,1,0], [0,2,1], [1,2,0], [2,0,1]];
const BANK_LIMIT = 1536;

function uniqueWinner(a, b, c) {
  if (a > b && a > c) return 0;
  if (b > a && b > c) return 1;
  if (c > a && c > b) return 2;
  return -1;
}

function indexedFindings(c) {
  const widths = c.values.map(options => options.length);
  const strides = [widths[1] * widths[2], widths[2], 1];
  const scores = new Float64Array(widths[0] * strides[0]).fill(NaN);
  const ranges = [new Map(), new Map(), new Map()];
  const rows = clinicalProfiles(c).map(profile => {
    const offsets = profile.coordinates.map((coordinate, f) => coordinate * strides[f]);
    const id = profile.id;
    scores[id] = profile.score;
    const masked = offsets.map((offset, f) => {
      const key = id - offset;
      if (!ranges[f].has(key)) ranges[f].set(key, { low:Infinity, high:-Infinity });
      const interval = ranges[f].get(key);
      interval.low = Math.min(interval.low, profile.score);
      interval.high = Math.max(interval.high, profile.score);
      return interval;
    });
    return {profile, id, offsets, masked};
  });
  return {rows, scores};
}

function inspect(rows, scores) {
  const [a,b,c] = rows;
  const winner = uniqueWinner(a.profile.score, b.profile.score, c.profile.score);
  if (winner < 0) return null;

  let exchanges = 0;
  const roles = [0, 0, 0];
  for (let f = 0; f < 3; f++) {
    const x = a.offsets[f], y = b.offsets[f], z = c.offsets[f];
    if (x === y && y === z) return null;
    const aRange = a.masked[f], bRange = b.masked[f], cRange = c.masked[f];
    const rivalCanWin = (winner !== 0 && aRange.high > bRange.low && aRange.high > cRange.low)
      || (winner !== 1 && bRange.high > aRange.low && bRange.high > cRange.low)
      || (winner !== 2 && cRange.high > aRange.low && cRange.high > bRange.low);
    if (!rivalCanWin) return null;

    const baseA = a.id-x, baseB = b.id-y, baseC = c.id-z;
    const values = [x,y,z];
    for (const [i,j,k] of PERMUTATIONS) {
      const next = uniqueWinner(scores[baseA+values[i]], scores[baseB+values[j]], scores[baseC+values[k]]);
      if (next >= 0 && next !== winner) { exchanges++; break; }
    }

    // Exactly one patient differs when the other two readings match here.
    if (y === z) roles[0] |= 1 << f;
    else if (x === z) roles[1] |= 1 << f;
    else if (x === y) roles[2] |= 1 << f;
  }
  return exchanges ? {winner, roles, exchanges} : null;
}

// Consider what a player could learn by memorizing earlier rounds. For each
// column multiset, and separately for the complete equality pattern, store
// the roles that really win in this deck. Remove any panel solvable from one
// observation alone. Repeating the pass accounts for removed counterexamples.
function closeUnderAlternatives(panels) {
  const registries = [new Map(), new Map(), new Map(), new Map()];
  for (const panel of panels) {
    panel.visible = registries.map((registry, f) => {
      const roles = f === 3 ? panel.roles : panel.rows.map(row => row.profile.coordinates[f]);
      const sorted = roles.slice().sort((a,b) => a-b);
      const key = sorted.join('/');
      if (!registry.has(key)) registry.set(key, {roles:sorted, winners:new Set()});
      return {view:registry.get(key), role:roles[panel.winner]};
    });
  }
  const views = registries.flatMap(registry => Array.from(registry.values()));
  let retained = panels;
  for (;;) {
    for (const view of views) view.winners.clear();
    for (const panel of retained) {
      for (const {view, role} of panel.visible) view.winners.add(role);
    }
    for (const view of views) {
      view.ambiguous = view.roles.filter(role => view.winners.has(role)).length >= 2;
    }
    const next = retained.filter(panel => panel.visible.every(({view}) => view.ambiguous));
    if (next.length === retained.length) return next;
    retained = next;
  }
}

// For deeper memory rounds, favour charts with an actual companion trial that
// looks identical with one column covered and has a different bedside call.
function rateForDepth(panels) {
  const views = [new Map(), new Map(), new Map()];
  for (const panel of panels) {
    panel.pairs = views.map((registry, f) => {
      const roles = panel.rows.map(row => row.id - row.offsets[f]);
      const key = roles.slice().sort((a,b) => a-b).join('/');
      if (!registry.has(key)) registry.set(key, {roles, winners:new Set()});
      const view = registry.get(key);
      view.winners.add(roles[panel.winner]);
      return view;
    });
  }
  for (const panel of panels) {
    const covered = panel.pairs.filter(view => view.roles.filter(role => view.winners.has(role)).length >= 2).length;
    const winScore = panel.rows[panel.winner].profile.score;
    const rivalScores = panel.rows
      .filter((_, i) => i !== panel.winner)
      .map(r => r.profile.score);
    let lureBonus = 0;
    if (winScore > 0) {
      const activeRivals = rivalScores.filter(s => s > 0).length;
      const runnerUp = Math.max(...rivalScores);
      if (activeRivals > 0) lureBonus += 1;
      if (runnerUp > 0 && (winScore - runnerUp) / winScore <= 0.25) lureBonus += 2;
      else if (activeRivals === 2) lureBonus += 1;
    }
    panel.depthRank = 4 * covered + panel.exchanges + lureBonus;
  }
}

// A deeper problem should not get easier to guess from a single finding.
// For each field and each visible column, count the probability of each
// winning reading. A player who knows the entire deck can pick the most
// likely reading; identical readings still leave equally likely patients.
function depthFraction(deck, evidence) {
  const views = [new Map(), new Map(), new Map()];
  for (const group of deck) {
    for (const role of group.roles) {
      const pools = [group.choices.get(role), group.advanced.get(role).panels];
      pools.forEach((pool, mode) => {
        const probability = 1 / (deck.length * group.roles.length * pool.length);
        for (const panel of pool) {
          evidence.get(panel).columns.forEach(({view, role:reading}, f) => {
            if (!views[f].has(view)) views[f].set(view, new Map());
            const answers = views[f].get(view);
            if (!answers.has(reading)) answers.set(reading, [0,0]);
            const identical = view.roles.filter(value => value === reading).length;
            answers.get(reading)[mode] += probability / identical;
          });
        }
      });
    }
  }
  let fraction = 5 / 6;
  for (const field of views) {
    const risks = [0,1].map(mode => [...field.values()].reduce((sum, answers) =>
      sum + Math.max(...[...answers.values()].map(pair => pair[mode])), 0));
    const [ordinary, advanced] = risks;
    // Convexity of the maximum makes the weighted average of these two
    // oracle accuracies a conservative bound for any mixture of the decks.
    if (advanced > ordinary + 1e-9) {
      const ceiling = Math.max(2/3, ordinary);
      fraction = Math.min(fraction, (ceiling - ordinary) / (advanced - ordinary));
    }
  }
  return fraction;
}

// Fit one source distribution. Contiguous numeric arrays keep the repeated
// column, shape and display-length counts inexpensive on a mobile CPU.
function fitPanelWeights(rows, cells, views, shapes, buckets, mode) {
  const size = rows.length;
  const feature = new Uint16Array(size * 3);
  const shape = new Uint16Array(size), bucket = new Uint16Array(size);
  const weight = new Float64Array(size);
  const shapeTarget = new Float64Array(shapes.length), shapeSum = new Float64Array(shapes.length);
  const bucketSum = new Float64Array(buckets.length);
  const cellMass = new Float64Array(cells.length), cellFactor = new Float64Array(cells.length);
  const viewMass = new Float64Array(views.length);
  for (let i = 0; i < size; i++) {
    const row = rows[i];
    shape[i] = row.shape.index;
    bucket[i] = row.bucket.index;
    shapeTarget[shape[i]] += row.source[mode];
    for (let f = 0; f < 3; f++) feature[3*i+f] = row.features[f].index;
    // Start with a broad sample at the requested level's clinical difficulty.
    // Include its original weights so scarce but legitimate roles have support.
    weight[i] = .9 * row.source[0] * row.bucket.mass[mode] / row.bucket.mass[0] + .1 * row.source[mode];
  }
  // Alternate clinical reweighting with the two constraints. The final
  // twelve passes refine their margins after the last clinical adjustment.
  // Fixed passes bound the preparation cost on a first visit to a case.
  for (let step = 0; step < 36; step++) {
    if (step < 24) {
      cellMass.fill(0);
      viewMass.fill(0);
      for (let i = 0; i < size; i++) {
        const offset = 3*i;
        cellMass[feature[offset]] += weight[i];
        cellMass[feature[offset+1]] += weight[i];
        cellMass[feature[offset+2]] += weight[i];
      }
      for (const cell of cells) viewMass[cell.view.index] += cellMass[cell.index];
      for (const cell of cells) {
        const mass = cellMass[cell.index];
        const fair = viewMass[cell.view.index] * cell.copies / 3;
        cellFactor[cell.index] = mass > 0 ? Math.pow(fair/mass,.3) : 1;
      }
      for (let i = 0; i < size; i++) {
        const offset = 3*i;
        weight[i] *= cellFactor[feature[offset]] * cellFactor[feature[offset+1]] * cellFactor[feature[offset+2]];
      }
    }
    shapeSum.fill(0);
    for (let i = 0; i < size; i++) shapeSum[shape[i]] += weight[i];
    for (let j = 0; j < shapeSum.length; j++) shapeSum[j] = shapeSum[j] ? shapeTarget[j] / shapeSum[j] : 0;
    bucketSum.fill(0);
    for (let i = 0; i < size; i++) {
      weight[i] *= shapeSum[shape[i]];
      bucketSum[bucket[i]] += weight[i];
    }
    for (let j = 0; j < bucketSum.length; j++) bucketSum[j] = bucketSum[j] ? buckets[j].mass[mode] / bucketSum[j] : 0;
    for (let i = 0; i < size; i++) weight[i] *= bucketSum[bucket[i]];
  }
  return weight;
}

// A player can learn that a reading usually wins without ever learning what it
// means. Adjust the sampling probabilities against this shortcut. Keep the
// original pool's frequency of each display length and clinical difficulty,
// and of each role in the visible pattern of repeated values.
function balanceFindings(groups, evidence) {
  const views = new Set(), cells = [], shapes = new Map(), buckets = new Map();
  const items = new Map(), rowSizes = new Map();

  function rowSize(row) {
    if (!rowSizes.has(row)) {
      const text = row.values.join(' ').trim().replace(/\s+/gu, ' ');
      rowSizes.set(row, [text.split(' ').length, [...text].length]);
    }
    return rowSizes.get(row);
  }

  for (const [panel, {columns, shape, depthRank}] of evidence) {
    const features = columns.map(({view, role}) => {
      if (!view.cells) view.cells = new Map();
      if (!view.cells.has(role)) {
        const cell = {index:cells.length, view, copies:view.roles.filter(value => value === role).length};
        view.cells.set(role, cell);
        cells.push(cell);
      }
      views.add(view);
      return view.cells.get(role);
    });
    if (!shapes.has(shape.view)) shapes.set(shape.view,new Map());
    const roles = shapes.get(shape.view);
    if (!roles.has(shape.role)) roles.set(shape.role,{});
    let words = 0, characters = 0;
    for (const row of panel) {
      const size = rowSize(row);
      words += size[0];
      characters += size[1];
    }
    const key = [depthRank,words,characters].join('/');
    if (!buckets.has(key)) buckets.set(key,{ panels:[], cdf:[], mass:[0,0] });
    const bucket = buckets.get(key);
    bucket.panels.push(panel);
    items.set(panel,{index:items.size, panel, features, shape:roles.get(shape.role), bucket, source:[0,0]});
  }

  // Count the actual source probabilities, including repeated roles and the
  // panel weights for independent column exchanges.
  for (const group of groups) for (const role of group.roles) {
    const pools = [group.choices.get(role),group.advanced.get(role).panels];
    pools.forEach((pool, mode) => {
      const probability = 1 / (groups.length * group.roles.length * pool.length);
      for (const panel of pool) {
        const item = items.get(panel);
        item.source[mode] += probability;
        item.bucket.mass[mode] += probability;
      }
    });
  }
  const readings = [...views], roles = [...shapes.values()].flatMap(map => [...map.values()]);
  const strata = [...buckets.values()], rows = [...items.values()];
  for (const list of [readings, roles, strata]) list.forEach((entry,i) => { entry.index = i; });
  for (let mode = 0; mode < 2; mode++) {
    const weights = fitPanelWeights(rows,cells,readings,roles,strata,mode);
    for (const bucket of strata) {
      if (!bucket.mass[mode]) continue;
      let cumulative = 0;
      bucket.cdf[mode] = Float64Array.from(bucket.panels, panel => {
        const item = items.get(panel);
        // Keep original counterexamples reachable even when their one-field
        // pattern is frequent in this form.
        cumulative += (.95 * weights[item.index] + .05 * item.source[mode]) / bucket.mass[mode];
        return Math.min(1,cumulative);
      });
      bucket.cdf[mode][bucket.panels.length-1] = 1;
    }
  }
  return { stratumFor:new Map(rows.map(item => [item.panel,item.bucket])), strata };
}

function weightedPanel(stratum, mode, draw) {
  const bounds = stratum.cdf[mode];
  let first = 0, last = bounds.length-1;
  while (first < last) {
    const middle = (first + last) >>> 1;
    if (draw < bounds[middle]) last = middle;
    else first = middle+1;
  }
  return stratum.panels[first];
}

export function triadDeck(c) {
  if (cache.has(c)) return cache.get(c).deck;
  const {rows, scores} = indexedFindings(c);
  const rng = createRng(193931 + c.number * 83 + (c.formIndex || 0));
  const candidates = [];
  let seen = 0;
  const visit = panel => {
    const assessment = inspect(panel, scores);
    if (!assessment) return;
    seen++;
    // An indexed reservoir keeps large clinical vocabularies inexpensive.
    const slot = candidates.length < BANK_LIMIT ? candidates.length : Math.floor(rng() * seen);
    if (slot < BANK_LIMIT) candidates[slot] = {rows:panel, ...assessment};
  };
  if (rows.length <= 44) {
    for (let i = 2; i < rows.length; i++) {
      for (let j = 1; j < i; j++) {
        for (let k = 0; k < j; k++) visit([rows[i],rows[j],rows[k]]);
      }
    }
  } else {
    for (let i = 0; i < 20000; i++) {
      const a = pick(rng, rows), b = pick(rng, rows), d = pick(rng, rows);
      if (a !== b && b !== d && d !== a) visit([a,b,d]);
    }
  }
  const panels = closeUnderAlternatives(candidates);
  if (!panels.length) throw new Error('One column or its repeated values reveals the N-back answer: ' + c.title);
  rateForDepth(panels);
  const evidence = new Map();
  const groups = new Map();
  for (const {rows:panel, winner, exchanges, visible, depthRank} of panels) {
    const {view, role} = visible[3];
    if (!groups.has(view)) groups.set(view, {
      roles:view.roles.filter(value => view.winners.has(value)),
      choices:new Map(),
      advanced:new Map(),
    });
    const choices = groups.get(view).choices;
    if (!choices.has(role)) choices.set(role, []);
    const sorted = [panel[winner].profile, panel[(winner+1)%3].profile, panel[(winner+2)%3].profile];
    evidence.set(sorted, {columns:visible.slice(0,3), shape:visible[3], depthRank});
    // Every surviving counterexample stays reachable. Prefer cases where
    // more individual findings can reverse the answer at fixed column totals.
    for (let i = 0; i < exchanges; i++) choices.get(role).push(sorted);
    const advanced = groups.get(view).advanced;
    const best = advanced.get(role)?.rank ?? -1;
    if (depthRank > best) advanced.set(role, {rank:depthRank, panels:[sorted]});
    else if (depthRank === best) advanced.get(role).panels.push(sorted);
  }
  const deck = [...groups.values()];
  const maxDeepFraction = depthFraction(deck, evidence);
  for (const group of deck) group.maxDeepFraction = maxDeepFraction;
  cache.set(c, {deck, ...balanceFindings(deck,evidence)});
  return deck;
}

export function drawTriad(c, rng, level = 1) {
  const group = pick(rng, triadDeck(c));
  // A displayed role with two indistinguishable patients gets two chances in
  // the draw. Otherwise common/rare readings would weight the clinical answer.
  const role = pick(rng, group.roles);
  const advanced = rng() < (level - 1) / 5 * group.maxDeepFraction;
  const choices = advanced ? group.advanced.get(role).panels : group.choices.get(role);
  // The integer part preserves this draw's display length and difficulty.
  // The independent fractional remainder samples its balanced alternatives
  // without advancing the stream or shifting rosters, timers or handoffs.
  const value = rng() * choices.length;
  const index = Math.floor(value);
  const bucket = cache.get(c).stratumFor.get(choices[index]);
  const [winner, ...rivals] = weightedPanel(bucket, Number(advanced), value - index);
  return [winner, ...shuffle(rng, rivals)];
}

// Enumerate the same probability law used by the live sampler for calibration.
export function* triadDistribution(c, level = 1) {
  const [group] = triadDeck(c);
  const advanced = (level - 1) / 5 * group.maxDeepFraction;
  for (const bucket of cache.get(c).strata) {
    const [ordinary, deep] = bucket.cdf;
    for (let i = 0; i < bucket.panels.length; i++) {
      const base = ordinary[i] - (i === 0 ? 0 : ordinary[i-1]);
      const harder = deep ? deep[i] - (i === 0 ? 0 : deep[i-1]) : 0;
      yield {
        panel:bucket.panels[i], stratum:bucket.panels,
        probability:base * bucket.mass[0] * (1-advanced) + harder * bucket.mass[1] * advanced,
      };
    }
  }
}
