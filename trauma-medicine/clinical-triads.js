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
  const winner = uniqueWinner(rows[0].profile.score, rows[1].profile.score, rows[2].profile.score);
  if (winner < 0) return null;

  let exchanges = 0;
  const roles = [0, 0, 0];
  for (let f = 0; f < 3; f++) {
    const values = rows.map(row => row.offsets[f]);
    if (values[0] === values[1] && values[1] === values[2]) return null;
    const rivalCanWin = rows.some((row, i) => i !== winner && rows.every((other, j) =>
      i === j || row.masked[f].high > other.masked[f].low));
    if (!rivalCanWin) return null;

    const base = rows.map(row => row.id - row.offsets[f]);
    if (PERMUTATIONS.some(([i,j,k]) => {
      const next = uniqueWinner(scores[base[0] + values[i]], scores[base[1] + values[j]], scores[base[2] + values[k]]);
      return next >= 0 && next !== winner;
    })) exchanges++;

    // When exactly two patients share a value, record which patient is the
    // odd one out. This encodes every visible within-column equality pattern.
    for (let i = 0; i < 3; i++) {
      const a = values[(i + 1) % 3], b = values[(i + 2) % 3];
      if (a === b && values[i] !== a) roles[i] |= 1 << f;
    }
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
    panel.depthRank = 4 * covered + panel.exchanges;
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
          evidence.get(panel).forEach(({view, role:reading}, f) => {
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

export function triadDeck(c) {
  if (cache.has(c)) return cache.get(c);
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
    evidence.set(sorted, visible.slice(0,3));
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
  cache.set(c, deck);
  return deck;
}

export function drawTriad(c, rng, level = 1) {
  const group = pick(rng, triadDeck(c));
  // A displayed role with two indistinguishable patients gets two chances in
  // the draw. Otherwise common/rare readings would weight the clinical answer.
  const role = pick(rng, group.roles);
  const advanced = rng() < (level - 1) / 5 * group.maxDeepFraction;
  const choices = advanced ? group.advanced.get(role).panels : group.choices.get(role);
  const [winner, ...rivals] = pick(rng, choices);
  return [winner, ...shuffle(rng, rivals)];
}
