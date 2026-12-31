'use strict';

// Run with node --test tests/pentagon.test.cjs. This oracle knows only the spoken
// comparisons. It never reads the generator's tables, paths or answer key.
const assert = require('node:assert/strict');
const { warmup, generate, evaluate, render } = require('../emergent-imagination/pentagon.js');
const names = { NE: 'northeast', NW: 'northwest', SE: 'southeast', SW: 'southwest' };

function permutations(xs) {
  if (!xs.length) return [[]];
  return xs.flatMap(x => permutations(xs.filter(y => x !== y)).map(rest => [x, ...rest]));
}

const rankings = permutations([0, 1, 2, 3, 4]);
const cache = new Map();

// Enumerate all 5! strict orders per axis, keeping only deductions common
// to every satisfying order. Dropping a link frees *both* of its constraints.
function axis(pattern, pivot) {
  const key = pattern + pivot;
  if (cache.has(key)) return cache.get(key);
  const orders = rankings.filter(rank => [...pattern].every((d, i) =>
    d === '-' || (rank[i] > rank[(i + 1) % 5]) === 'NE'.includes(d)));
  if (!orders.length) return null;
  const result = orders[0].map((_, i) => {
    const sign = rank => Math.sign(rank[i] - rank[pivot]);
    const first = sign(orders[0]);
    return orders.every(rank => sign(rank) === first) ? first : 0;
  });
  cache.set(key, result);
  return result;
}

function relativeToBridge(trial, pivot, drop = -1) {
  const ranks = [0, 1].map(coord => axis(trial.premises.map((p, i) =>
    i === drop ? '-' : p.relation[coord]).join(''), pivot));
  assert(ranks.every(Boolean), 'Contradictory ring');
  return ranks[0].map((north, i) => [north, ranks[1][i]]);
}

// Can changing one component of one spoken diagonal force the missing axis?
function repairable(trial, pivot, coord, other) {
  if (!other) return false;
  const signs = trial.premises.map(p => p.relation[coord]);
  return signs.some((d, i) => {
    const change = signs.slice();
    change[i] = { N: 'S', S: 'N', E: 'W', W: 'E' }[d];
    return axis(change.join(''), pivot)?.[0] === -other;
  });
}

// With exactly one shared vertex, two rankings can always be merged there.
// A strict cross-ring order follows only on opposite sides of that vertex.
function compare(a, b) {
  return (a[0] * b[0] < 0 ? (a[0] > 0 ? 'N' : 'S') : '') +
    (a[1] * b[1] < 0 ? (a[1] > 0 ? 'E' : 'W') : '');
}

function checkRing(trial) {
  const { letters, premises } = trial;
  assert.equal(trial.pentagon, true);
  assert.equal(letters.length, 5);
  assert.equal(new Set(letters).size, 5);
  assert.equal(premises.length, 5);
  const spoken = premises.map(({ subject, relation, object }, i) => {
    assert.match(subject, /^[A-HJ-NP-Z]$/);
    assert.equal(subject, letters[i]);
    assert.equal(object, letters[(i + 1) % 5]);
    assert(Object.hasOwn(names, relation));
    return subject + ' ' + names[relation];
  });
  assert.equal(render(trial), spoken.join(' ') + '.');
}

function checkPair(previous, current, match) {
  const shared = previous.letters.filter(letter => current.letters.includes(letter));
  assert.equal(shared.length, 1);
  const bridge = shared[0];
  const i = previous.letters.indexOf(bridge), j = current.letters.indexOf(bridge);
  assert([2, 3].includes(i) && [2, 3].includes(j));
  const a = relativeToBridge(previous, i), b = relativeToBridge(current, j);
  const direction = compare(a[0], b[0]);
  assert.equal(direction.length, match ? 2 : 1);
  const result = evaluate(previous, current);
  assert.equal(result.bridge, bridge);
  assert.equal(result.direction, direction);
  assert.equal(result.match, match);
  let oneChange = false;
  if (match) {
    for (let k = 0; k < 5; k++) {
      assert(compare(relativeToBridge(previous, i, k)[0], b[0]).length < 2);
      assert(compare(a[0], relativeToBridge(current, j, k)[0]).length < 2);
    }
  } else {
    // No complete incidental diagonal between any two non-shared letters.
    for (const u of a) for (const v of b) assert(compare(u, v).length < 2);
    const coord = 'NS'.includes(direction) ? 1 : 0;
    oneChange = repairable(previous, i, coord, b[0][coord]) ||
      repairable(current, j, coord, a[0][coord]);
  }
  return { direction, slots: [i, j].join(), oneChange, determined: a[0].every(Boolean) && b[0].every(Boolean) };
}

// Regression: the direction stream and the set of letters are identical.
// Exchanging N and H takes away just the vertical deduction for K versus P.
function fixture(letters, words) {
  return { pentagon: true, letters: [...letters], premises: words.split(' ').map((relation, i) =>
    ({ subject: letters[i], relation, object: letters[(i + 1) % 5] })) };
}
const previous = fixture('KYNFL', 'NE SE NW NE NW');
const example = fixture('PRNHV', 'NE NW SE NE NE');
const swapped = fixture('PRHNV', 'NE NW SE NE NE');
assert.equal(checkPair(previous, example, true).direction, 'SE');
assert.equal(checkPair(example, previous, true).direction, 'NW');
assert.equal(checkPair(previous, swapped, false).direction, 'E');
assert.equal(checkPair(swapped, previous, false).direction, 'W');

let state = 0x4d7c5f19;
const rng = { next() {
  state ^= state << 13;
  state ^= state >>> 17;
  state ^= state << 5;
  return (state >>> 0) / 0x100000000;
} };

const vocabulary = trial => [...new Set(trial.premises.map(p => p.relation))].sort().join();
const directions = new Set(), slotsTable = new Map();
const decoys = [0, 0];
const sameVocabulary = [0, 0];
let oneChangeMisses = 0;
const rounds = 100, steps = 50;
for (let round = 0; round < rounds; round++) {
  let target = warmup(rng);
  checkRing(target);
  for (let step = 0; step < steps; step++) {
    // Both branches must be possible after every history, including long
    // runs of all matches or all misses. Sample the branches equally.
    const before = JSON.stringify(target);
    const next = [false, true].map(match => {
      const trial = generate(rng, target, match);
      checkRing(trial);
      const { direction, slots, determined, oneChange } = checkPair(target, trial, match);
      directions.add(direction);
      if (!slotsTable.has(slots)) slotsTable.set(slots, [0, 0]);
      slotsTable.get(slots)[+match]++;
      if (!match) decoys[+determined]++;
      if (oneChange) oneChangeMisses++;
      if (vocabulary(target) === vocabulary(trial)) sameVocabulary[+match]++;
      return trial;
    });
    assert.equal(JSON.stringify(target), before);
    target = next[round < 2 ? round : +(rng.next() < .5)];
  }
}
assert.deepEqual([...directions].sort(), ['E', 'N', 'NE', 'NW', 'S', 'SE', 'SW', 'W']);
assert.equal(slotsTable.size, 4);
for (const counts of slotsTable.values()) assert(counts.every(n => n > 0));
assert(decoys.every(n => n > 0), 'Need both incomplete and same-side decoys');
const pairs = rounds * steps;
assert(sameVocabulary.every(n => n > 0 && n < pairs));
const vocabularyAccuracy = .5 + Math.abs(sameVocabulary[1] - sameVocabulary[0]) / (2 * pairs);
const positionAccuracy = [...slotsTable.values()].reduce((total, counts) => total + Math.max(...counts), 0) / (2 * pairs);
assert(vocabularyAccuracy < .6, 'Direction-set equality predicts the verdict');
assert(positionAccuracy < .6, 'Bridge position predicts the verdict');
console.log('Pentagon validation passed', {
  comparisons: 2 * pairs, linksRemoved: 10 * pairs,
  incomplete: decoys[0], sameSide: decoys[1], oneChangeMisses, vocabularyAccuracy, positionAccuracy
});

// Sweep the structural choices independently of filler letter names. The
// first five warm-up draws name worlds, the sixth picks one of 144 starts.
// For each incoming slot try both ends of the generator's binary choices.
// A candidate pool uses at most 48 equal intervals, and the pool selection
// can occur at any of the next three draws. Other draws just name worlds.
function draws(...sequence) {
  let i=0;
  return {next:()=>sequence[i++]??0};
}
const pattern = t => t.premises.map(p=>p.relation).join('');
const allRings = new Map();
for(let i=0;i<144;i++){
  const trial=warmup(draws(0,0,0,0,0,(i+.5)/144));
  allRings.set(pattern(trial),trial);
}
const seen = new Set(), neighbors = new Map();
const adjacent = (t,i)=>t.premises[i-1].relation+t.premises[i].relation;
let hits=0;
function inspect(earlier,current,match) {
  const a=earlier.letters.findIndex(letter=>current.letters.includes(letter));
  const b=current.letters.indexOf(earlier.letters[a]);
  assert(allRings.has(pattern(current)));
  const key=[pattern(earlier),a,pattern(current),b].join('/');
  if(seen.has(key))return;
  seen.add(key);
  checkPair(earlier,current,match);
  if(match)hits++;
  const cue=adjacent(earlier,a)+adjacent(current,b);
  neighbors.set(cue,(neighbors.get(cue)||0)|(match?1:2));
}
for (const earlier of allRings.values()) for (const incoming of [undefined,2,3]) {
  const t={...earlier,incoming};
  for(const match of [true,false]) for(const kind of [0,.99]) for(const branch of [0,.99]){
    for(let i=0;i<48;i++){
      const choice=(i+.5)/48;
      const sequences=[[choice,branch],[branch,choice],[0,branch,choice],[.99,branch,choice]];
      for(const seq of sequences) inspect(t,generate(draws(0,kind,...seq),t,match),match);
    }
  }
}
assert.equal(allRings.size,136);
assert.equal(seen.size,9120);
assert.equal(hits,3488);
assert([...neighbors.values()].some(v=>v===3),'The four directions beside the shared letter must not determine every verdict');
console.log('Distinct structural comparisons', {hits,misses:seen.size-hits,linksRemoved:hits*10});
