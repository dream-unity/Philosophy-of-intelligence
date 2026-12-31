'use strict';

// Run with node --test tests/pentagon.test.cjs.
const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../emergent-imagination/pentagon.js');

// Independent oracle: vectors of arbitrary positive length, in eight open
// octants anticlockwise from east. Strict constraints give an open feasible
// set, so no feasible assignment or violated sign can hide on a boundary.
const oracle = (() => {
  const check = require('node:assert/strict');
  const octants = ['ENE', 'NNE', 'NNW', 'WNW', 'WSW', 'SSW', 'SSE', 'ESE'];
  const fields = { E: 0xc3, N: 0x0f, W: 0x3c, S: 0xf0, NE: 3, NW: 12, SW: 48, SE: 192 };
  octants.forEach((name, i) => { fields[name] = 1 << i; });
  const reverse = mask => (mask >> 4) | ((mask << 4) & 255);

  // The sum of two open octants covers the shorter arc between them.
  // Opposite octants allow cancellation and span the entire plane.
  const pair = Array.from({length: 8}, (_, i) => Array.from({length: 8}, (_, j) => {
    const delta = (j - i + 8) % 8;
    if (delta === 4) return 255;
    let arc = 0;
    for (let k = 0; k <= Math.min(delta, 8 - delta); k++) {
      arc |= 1 << (((delta < 4 ? i : j) + k) % 8);
    }
    return arc;
  }));
  const sums = new Uint8Array(256 * 256);
  function add(a, b) {
    const index = a * 256 + b;
    if (sums[index]) return sums[index];
    let m = 0;
    for (let i = 0; i < 8; i++) if (a & (1 << i)) {
      for (let j = 0; j < 8; j++) if (b & (1 << j)) m |= pair[i][j];
    }
    return sums[index] = m;
  }
  function coarse(mask) {
    check.ok(mask, 'Inconsistent constraints');
    return ((mask & ~fields.N) === 0 ? 'N' : (mask & ~fields.S) === 0 ? 'S' : '') +
      ((mask & ~fields.E) === 0 ? 'E' : (mask & ~fields.W) === 0 ? 'W' : '');
  }
  function precise(mask) {
    return octants.find(code => fields[code] === mask) || coarse(mask);
  }
  const proves = (a, b) => coarse(add(a, reverse(b))).length === 2;

  // From each world to the shared world, the two paths must agree.
  function relative(edges, start, pivot) {
    function path(i, end) {
      let result = edges[i];
      for (i = (i + 1) % 5; i !== end; i = (i + 1) % 5) result = add(result, edges[i]);
      return result;
    }
    const feasible = path(start, pivot) & reverse(path(pivot, start));
    check.ok(feasible, 'Contradictory ring');
    return feasible;
  }
  const cache = new Map();
  function read(t, pivot) {
    const codes = t.premises.map(({subject, object, relation}, i) => {
      check.equal(subject, t.letters[i]);
      check.equal(object, t.letters[(i + 1) % 5]);
      check.ok(Object.hasOwn(fields, relation), 'Unknown direction');
      return relation;
    });
    check.equal(codes.length, 5);
    const key = pivot + ':' + codes.join('/');
    if (cache.has(key)) return cache.get(key);
    const edges = codes.map(code => fields[code]);
    const ranks = edges.map((_, i) => i === pivot ? 0 : relative(edges, i, pivot));
    const deleted = [], weakened = [];
    for (const [i, code] of codes.entries()) {
      const changed = edges.slice();
      changed[i] = 255; // The omitted link imposes no constraint.
      deleted.push(relative(changed, 0, pivot));
      if (code.length === 3) {
        changed[i] = fields[code.slice(1)]; // e.g. NNE and ENE both become NE.
        weakened.push(relative(changed, 0, pivot));
      }
    }
    const result = { lead: ranks[0], ranks: ranks.filter(Boolean), deleted, weakened };
    cache.set(key, result);
    return result;
  }

  return function oracle(before, now) {
    for (const t of [before, now]) {
      check.equal(t.letters.length, 5);
      check.equal(new Set(t.letters).size, 5);
    }
    const common = before.letters.filter(x => now.letters.includes(x));
    check.equal(common.length, 1);
    const bridge = common[0], from = before.letters[0], to = now.letters[0];
    check.notEqual(bridge, from);
    check.notEqual(bridge, to);
    const a = read(before, before.letters.indexOf(bridge));
    const b = read(now, now.letters.indexOf(bridge));
    const mask = add(a.lead, reverse(b.lead));
    const direction = coarse(mask), match = direction.length === 2;
    const indispensable = field => !a[field].some(x => proves(x, b.lead)) &&
      !b[field].some(y => proves(a.lead, y));
    return {
      match, direction, precise: precise(mask), bridge, from, to,
      incidental: !match && a.ranks.some(x => b.ranks.some(y => proves(x, y))),
      essential: match && indispensable('deleted'),
      precisionEssential: match && indispensable('weakened')
    };
  };
})();

const compass = {
  N: 'north', NNE: 'north-northeast', NE: 'northeast', ENE: 'east-northeast',
  E: 'east', ESE: 'east-southeast', SE: 'southeast', SSE: 'south-southeast',
  S: 'south', SSW: 'south-southwest', SW: 'southwest', WSW: 'west-southwest',
  W: 'west', WNW: 'west-northwest', NW: 'northwest', NNW: 'north-northwest'
};
const codes = t => t.premises.map(p => p.relation);
const layout = t => codes(t).map(s => s.length).join('');
const pattern = t => codes(t).join(' ');

function checkRing(trial) {
  const { letters, premises } = trial;
  assert.equal(trial.pentagon, true);
  assert.equal(trial.premiseCount, 1);
  assert.equal(trial.directionResolution, 16);
  assert.equal(new Set(letters).size, 5);
  assert.equal(letters.length, 5);
  assert.equal(premises.length, 5);
  const words = premises.flatMap(({subject, relation, object}, i) => {
    assert.match(subject, /^[A-HJ-NP-Z]$/);
    assert.equal(subject, letters[i]);
    assert.equal(object, letters[(i + 1) % 5]);
    assert.ok(Object.hasOwn(compass, relation));
    return [subject, compass[relation]];
  });
  assert.equal(P.render(trial), words.join(' ') + '.');
  assert.equal(P.render(trial).split(/\s+/).length, 10);
  assert.equal(new Set(layout(trial)).size, 3, 'Missing a direction type');
}

function checkPair(before, now, expected) {
  const proof = oracle(before, now);
  const review = P.evaluate(before, now);
  assert.equal(proof.match, expected);
  for (const field of ['match', 'direction', 'precise', 'bridge', 'from', 'to']) {
    assert.equal(review[field], proof[field], 'Review disagrees with independent proof on ' + field);
  }
  for (const [i, trial] of [before, now].entries()) {
    const slot = trial.letters.indexOf(proof.bridge);
    assert.ok(slot === 2 || slot === 3);
    const paths = review.deductions[i].paths;
    assert.deepEqual(paths[0].letters, trial.letters.slice(0, slot + 1));
    assert.deepEqual(paths[1].letters, [trial.letters[0], ...trial.letters.slice(slot).reverse()]);
  }
  if (expected) {
    assert.ok(proof.essential, 'A link can be deleted without losing the match');
    assert.ok(proof.precisionEssential, 'Intermediate precision is redundant');
  } else {
    assert.equal(proof.direction.length, 1);
    assert.equal(proof.incidental, false, 'An unrelated pair also forces a diagonal');
  }
  return proof;
}

test('The spoken examples need both the shared identity and the stronger intermediate comparison', () => {
  const [before, now, swapped] = [0, 1, 2].map(P.example);
  for (const t of [before, now, swapped]) checkRing(t);
  assert.equal(pattern(now), pattern(swapped));
  assert.equal(checkPair(before, now, true).precise, 'NNE');
  assert.equal(checkPair(now, before, true).precise, 'SSW');
  assert.equal(checkPair(before, swapped, false).direction, 'E');
  const changed = structuredClone(now);
  changed.premises[4].relation = 'ENE';
  assert.equal(checkPair(before, changed, false).direction, 'E');
  assert.throws(() => P.evaluate(before, before), /shared/);
  const broken = structuredClone(now);
  broken.premises[4].object = broken.letters[1];
  assert.throws(() => P.evaluate(before, broken), /link/);
});

function fixture(state, first, match) {
  const letters = [...(first ? 'ABXCD' : 'EFXGH')];
  const slot = match ? state.p : 5 - state.p;
  if (slot === 3) [letters[2], letters[3]] = [letters[3], letters[2]];
  return { pentagon: true, premiseCount: 1, directionResolution: 16, letters,
    premises: state.codes.map((relation, i) => ({
      subject: letters[i], relation, object: letters[(i + 1) % 5]
    })) };
}

// The best lookup answers each key with its majority verdict. Balance must
// hold within each exact ordered key, even if the global counts are equal.
function record(table, key, verdict) {
  if (!table.has(key)) table.set(key, [0, 0]);
  table.get(key)[Number(verdict)]++;
}
function assertChance(table) {
  let successes = 0, total = 0;
  for (const [key, [no, yes]] of table) {
    assert.equal(yes, no, 'Biased direction key ' + key);
    successes += Math.max(yes, no);
    total += yes + no;
  }
  assert.equal(successes / total, 0.5);
}

test('Exhaust every paired transition and try every deletion and intermediate downgrade', t => {
  const states = P.catalogue();
  assert.equal(states.length, 208);
  assert.equal(new Set(states.map(a => a.codes.join(' '))).size, states.length);
  const lookup = new Map(), outcomes = new Set(), positions = new Set();
  let edges = 0, weakened = 0;
  for (const a of states) {
    assert.ok(a.next.length > 0, 'Dead end');
    assert.equal(new Set(a.next).size, a.next.length);
    for (const b of a.next) {
      assert.ok(states.includes(b));
      edges++;
      for (const verdict of [false, true]) {
        const x = fixture(a, true, verdict), y = fixture(b, false, verdict);
        checkRing(x);
        checkRing(y);
        const proof = checkPair(x, y, verdict);
        record(lookup, pattern(x) + '/' + pattern(y), proof.match);
        positions.add([x.letters.indexOf(proof.bridge), y.letters.indexOf(proof.bridge), verdict].join());
        outcomes.add(proof.precise);
        if (verdict) weakened += [...codes(x), ...codes(y)].filter(c => c.length === 3).length;
      }
    }
  }
  assert.equal(edges, 4480);
  assert.equal(lookup.size, edges);
  assert.equal(positions.size, 8);
  assert.deepEqual(outcomes, new Set(Object.keys(compass)));
  assertChance(lookup);
  t.diagnostic(JSON.stringify({edges, comparisons: edges * 2, deletions: edges * 10, weakened}));
});

function random(seed, mirror = false) {
  let state = seed, first = true;
  return { next() {
    state ^= state << 13;
    state ^= state >>> 17;
    state ^= state << 5;
    const value = (state >>> 0) / 0x100000000;
    // Complement the initial schedule choice, leaving every other draw alone.
    if (first && mirror) { first = false; return (value + 0.5) % 1; }
    return value;
  } };
}

function round(rng, n, size, answer, carried = []) {
  const history = carried.slice(-n);
  const next = P.plan(rng, n, size, history);
  const trials = [], results = [];
  for (let i = 0; i < size; i++) {
    const restart = n === 1 && size >= 10 && i === 5;
    assert.equal(P.restart(n, size, i), restart);
    const target = restart ? undefined : history.at(-n);
    const match = !!target && answer(i);
    const trial = next(i, target, match);
    checkRing(trial);
    assert.equal(!!trial.reseed, restart);
    if (target) results.push(checkPair(target, trial, match).match);
    history.push(trial);
    if (history.length > n) history.shift();
    trials.push(trial);
  }
  if (size >= 10) assert.equal(new Set(trials.slice(0, 10).flatMap(codes)).size, 16);
  return {trials, results, history, stream: trials.map(pattern).join('/')};
}

test('1,000 ten-trial plans hide every decision even from the complete direction stream', t => {
  const generator = random(0x9742b35c);
  const streams = new Map();
  let comparisons = 0;
  for (let i = 0; i < 1000; i++) {
    const seed = generator.next() * 0x100000000;
    const mask = Math.floor(generator.next() * 1024);
    const expected = j => !!(mask & (1 << j));
    const played = round(random(seed), 1, 10, expected);
    const reversed = round(random(seed), 1, 10, j => !expected(j));
    assert.equal(played.results.length, 8);
    assert.equal(played.stream, reversed.stream);
    assert.deepEqual(played.results, reversed.results.map(v => !v));
    // The paired schedule has the same direction types in each position.
    // Flipping the verdict too must leave the entire letter stream fixed.
    const other = round(random(seed, true), 1, 10, j => !expected(j));
    assert.deepEqual(other.trials.map(layout), played.trials.map(layout));
    assert.deepEqual(other.trials.map(trial => trial.letters), played.trials.map(trial => trial.letters));
    for (const run of [played, reversed]) {
      run.results.forEach((v, j) => record(streams, run.stream + ':' + j, v));
      comparisons += run.results.length;
    }
  }
  assertChance(streams);
  t.diagnostic(JSON.stringify({plans: 1000, pairedComparisons: comparisons, bestDirectionAccuracy: 0.5}));
});

test('Carry, long rounds, short histories and higher N do not feed answers into future directions', () => {
  for (const n of [1, 2, 3, 4, 5, 9, 10, 20]) {
    const a = random(0x92b7812a + n), b = random(0x92b7812a + n);
    let first = [], second = [];
    for (const size of [1, 10, 2, 5, 9, 11, 2 * n + 12, 51]) {
      const yes = round(a, n, size, () => true, first);
      const no = round(b, n, size, () => false, second);
      const count = Math.max(0, size - (n - first.length)) - Number(n === 1 && size >= 10);
      assert.equal(yes.results.length, count);
      assert.equal(no.results.length, count);
      assert.equal(yes.stream, no.stream);
      first = yes.history;
      second = no.history;
    }
  }
});

test('Coverage survives a constant random source and partially filled two-back history', () => {
  for (const value of [0, 0.5, 0.999999]) {
    const rng = {next: () => value};
    for (const n of [1, 2, 3, 5, 20]) {
      const warm = round(rng, n, 1, () => false);
      round(rng, n, 10, i => i % 2 === 0, warm.history);
    }
  }
});
