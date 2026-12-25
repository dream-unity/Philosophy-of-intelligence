'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {webcrypto} = require('node:crypto');

// A reproducible stream for the trial generator, independent of spoken digits.
function loadGame(seed = 1701) {
  const math = Object.create(Math);
  math.random = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32);
  const scope = vm.createContext({crypto:webcrypto, Math:math});
  scope.window = scope;
  for (const name of ['relations.js','davinci.js']) {
    const file = path.join(__dirname, '../emergent-imagination', name);
    vm.runInContext(fs.readFileSync(file, 'utf8'), scope, {filename:name});
  }
  return scope.DaVinci;
}
const game = loadGame();
const compass = 'N NNE NE ENE E ESE SE SSE S SSW SW WSW W WNW NW NNW'.split(' ');
const opposite = code => compass[(compass.indexOf(code) + 8) % 16];
const names = ['Left','Centre','Right'];
const orders = {1:[[0]], 2:[[0,1],[1,0]],
  3:[[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]]};

function equivalent(a,b,map) {
  return (map[a.subject] === b.subject && map[a.object] === b.object && a.relation === b.relation) ||
    (map[a.object] === b.subject && map[a.subject] === b.object && opposite(a.relation) === b.relation);
}
// Independent exhaustive check. Disjoint alphabets let us maximise each ear's
// mapping separately only AFTER fixing a single order for the entire trial.
function optimum(target,current) {
  const score = order => names.reduce((total,_,lane) => {
    const a = target.tracks[lane], b = current.tracks[lane];
    const counts = orders[a.letters.length].map(indices => {
      const map = Object.fromEntries(Array.from(a.letters,(letter,k) => [letter,b.letters[indices[k]]]));
      return order.filter((old,k) => equivalent(a.premises[old],b.premises[k],map)).length;
    });
    return total + Math.max(...counts);
  },0);
  return Math.max(...orders[current.premiseCount].map(score));
}

function check(target,current,expected = optimum(target,current)) {
  const result = game.evaluateTracks(target,current);
  const {letterMapping:map, matchedCount, wholeTrialMatch} = result;
  const n = current.premiseCount;
  assert.equal(matchedCount,expected);
  assert.equal(wholeTrialMatch,expected === 3*n);
  assert.deepEqual(Object.keys(map).sort(),[...target.letters].sort());
  assert.deepEqual(Object.values(map).sort(),[...current.letters].sort());
  assert.deepEqual([...result.groupOrder].sort(),Array.from({length:n},(_,i) => i));
  // Reconstruct the verdict from the returned witness, including the exact
  // channel and group the player is shown in the review.
  const cells = Array.from(result.groupOrder,(old,i) => names.map((_,lane) =>
    equivalent(target.tracks[lane].premises[old],current.tracks[lane].premises[i],map)));
  assert.deepEqual(Array.from(result.laneMatches,row => [...row]),cells);
  assert.deepEqual([...result.statementMatches],cells.map(row => row.every(Boolean)));
  assert.equal(cells.flat().filter(Boolean).length,matchedCount);
  const first = cells.flat().indexOf(false);
  if (first !== -1) assert.equal(result.position,names[first % 3]);
  return result;
}

function trial(rows) {
  const tracks = names.map((_,lane) => {
    const premises = rows.map(row => {
      const s = row[lane];
      return {subject:s[0],relation:s.slice(1,-1),object:s.at(-1)};
    });
    const letters = [...new Set(premises.flatMap(p => [p.subject,p.object]))];
    return {letters,premises,premiseCount:rows.length,directionResolution:16};
  });
  return {tracks,letters:tracks.flatMap(t => t.letters),directionResolution:16,premiseCount:rows.length,
    premises:rows.flatMap((_,i) => tracks.map(t => t.premises[i]))};
}

test('All 16 compass directions use their exact opposite and keep the three positions fixed',() => {
  for (const d of compass) {
    const target = trial([['A'+d+'B','CNEE','FNNEG']]);
    const same = ['L'+opposite(d)+'K','QSWP','TSSWS'];
    check(target,trial([same]),3);
    const different = [...same];
    different[0] = 'L'+compass[(compass.indexOf(d)+1)%16]+'K';
    check(target,trial([different]),2);
  }
  check(trial([['ANB','CED','FNWG']]),trial([['CED','ANB','FNWG']]),1);
});

test('A group may move intact, but no ear may borrow a statement from a different group',() => {
  const rows = [['ANB','DNE','GNH'],['BEC','EEF','HEJ'],['CNEA','FNED','JNEG']];
  for (const count of [2,3]) {
    const slice = rows.slice(0,count), target = trial(slice);
    for (const order of orders[count]) {
      const intact = trial(order.map(i => slice[i]));
      const result = check(target,intact,3*count);
      assert.deepEqual([...result.groupOrder],order);
      // All three tracks are valid matches in isolation, but only the right
      // track was rotated. There is no shared ordering for this composite.
      const split = trial(order.map(i => [slice[i][0],slice[i][1],slice[(i+1)%count][2]]));
      check(target,split,2*count);
    }
  }
});

test('A symmetric lane must allow the common order required by the other lanes',() => {
  // The two northern links on the left admit either row order. The distinct
  // compass axes in the other two positions force the swap.
  const target = trial([['ANB','DNE','GNH'],['CNB','EEF','HEJ']]);
  const moved = trial([['ANB','FWE','JWH'],['CNB','ESD','HSG']]);
  const result = check(target,moved,6);
  assert.deepEqual([...result.groupOrder],[1,0]);
  assert.equal(result.letterMapping.A,'C');
  assert.equal(result.letterMapping.C,'A');
});

test('Equally close mappings prefer the one that preserves an intact group',() => {
  const target = trial([['ANB','DNE','GNH'],['BNC','ENF','HEJ']]);
  // The left lane can keep either link, but not both. Only the second link
  // is available in the centre, so both surviving links belong together.
  const current = trial([['ANB','DEE','GNH'],['BSC','ENF','HEJ']]);
  const result = check(target,current,4);
  assert.equal(result.matchedGroups,1);
  assert.deepEqual([...result.statementMatches],[false,true]);
});

test('Incomplete, inconsistent or overlapping tracks cannot silently count as matches',() => {
  const target = trial([['ANB','DNE','GNH']]);
  const incomplete = trial([['ANB','DNE','GNH']]);
  incomplete.tracks.pop();
  const mixed = trial([['ANB','DNE','GNH']]);
  mixed.tracks[1].directionResolution = 4;
  for (const other of [incomplete,mixed,trial([['ANB','DNE','GNA']]),
    trial([['ANB','DNE','GNH'],['BSC','ENF','HEJ']])]) {
    assert.throws(() => game.evaluateTracks(target,other));
    assert.throws(() => game.evaluateTracks(other,target));
  }
});

test('Shared letters keep one identity throughout the trial and digit cues are independent',() => {
  const target = trial([['ANB','DNE','GNH'],['BEC','EEF','HEJ']]);
  // AB -> KL, BC -> LM, DE -> PQ, EF -> QR, GH -> ST, HJ -> TU.
  const same = trial([['MWL','RWQ','UWT'],['LSK','QSP','TSS']]);
  target.numberPrefixes = [1,2]; target.numberSuffixes = [3,4];
  same.numberPrefixes = [2,1]; same.numberSuffixes = [3,4];
  check(target,same,6);
  const summary = game.summary({trial:same,target,worlds:{},notes:{}},3,2);
  assert.equal(summary.match,true);
  assert.match(summary.Before,/1 different.*2 different/);
  assert.match(summary.After,/1 match.*2 match/);
  // L would have to map to both B and C in the left track.
  const conflict = trial([['LWM','RWQ','UWT'],['LSK','QSP','TSS']]);
  const result = check(target,conflict,5);
  assert.equal(result.position,'Left');
});

test('All 90 headphone examples group by listening position and reuse no letters across positions',() => {
  for (const count of [1,2,3]) for (const directions of [4,8,16]) for (let i=0;i<10;i++) {
    const {trial:t,links,worlds} = game.example(i,count,directions,true);
    assert.equal(t.tracks.length,3);
    assert.equal(t.premiseCount,count);
    assert.equal(links.length,3*count);
    assert.equal(new Set(t.letters).size,count===1 ? 6 : 9);
    assert.deepEqual(Object.keys(worlds).sort(),[...t.letters].sort());
    assert.equal(game.stereoRows(t).length,count);
    for (const p of t.premises) assert.equal(compass.indexOf(p.relation) % (16/directions),0);
    check(t,t,3*count);
  }
});

test('The probability applies to a whole trial, and each generated near miss changes exactly one spoken link',() => {
  const generator = loadGame(91283);
  let mixed = 0, matched = 0;
  const missed = new Set();
  for (const count of [1,2,3]) for (const directions of [4,8,16]) for (const probability of [0,100,65]) {
    const n=2;
    const config = {stereo:true,n,count,directions,probability,mode:'free',prefix:true,suffix:true,
      trialsPerRound:probability===65 ? 52 : 6};
    const entries = generator.createRound(config);
    for (const [i,entry] of entries.entries()) {
      const {trial:t,target} = entry;
      assert.equal(target,entries[i-n]?.trial);
      assert.equal(t.numberPrefixes.length,count);
      assert.equal(t.numberSuffixes.length,count);
      assert.equal(new Set(t.letters).size,count===1 ? 6 : 9);
      const review = generator.summary(entry,i+1,n);
      assert.equal(review.lines.length,count);
      if (!target) {assert.equal(review.against,undefined);continue;}
      const result = check(target,t);
      assert.equal(review.against,i+1-n);
      assert.equal(review.match,result.wholeTrialMatch);
      assert.equal(review.matchedLinks,result.matchedCount);
      assert.deepEqual([...review.groupOrder],[...result.groupOrder]);
      assert.deepEqual(Array.from(review.laneMatches,row => [...row]),Array.from(result.laneMatches,row => [...row]));
      if (probability===65) {mixed++;matched+=Number(review.match);}
      else assert.equal(review.match,probability===100);
      if (!review.match) {
        assert.equal(result.matchedCount,3*count-1);
        assert.equal(review.changed,result.statementMatches.indexOf(false));
        assert.equal(review.channel,result.position);
        missed.add(result.position);
      }
    }
  }
  assert.equal(missed.size,3);
  // Distinguish a single 65% draw from three independent 65% draws (~27%).
  assert.ok(matched/mixed > .54 && matched/mixed < .76);
});

test('11-back counts trials across short Imagi Loci rounds only when carry is enabled',() => {
  for (const carry of [true,false]) {
    const config = {stereo:true,n:11,count:3,directions:8,mode:'free',probability:65,carry,trialsPerRound:4};
    let history=[];
    const played=[];
    for (let round=0;round<5;round++) {
      const plan=game.planRound(config,history);
      for (let i=0;i<plan.size;i++) {
        const entry = plan.ensure(i);
        assert.equal(entry.target,carry ? played.at(-11) : undefined);
        played.push(entry.trial);
        if (entry.target) {
          check(entry.target,entry.trial);
          assert.equal(game.summary(entry,played.length,11).against,played.length-11);
        }
      }
      history=plan.history();
      assert.ok(history.length<=11);
    }
  }
});

test('Three voices and three groups still occupy one N-back slot in a full round',() => {
  const plan = game.planRound({stereo:true,n:11,count:3,directions:16,mode:'free',probability:65});
  assert.equal(plan.size,110);
  assert.equal(plan.ensure(10).target,undefined);
  assert.equal(plan.ensure(11).target,plan.ensure(0).trial);
  const last = plan.ensure(109);
  assert.equal(last.target,plan.ensure(98).trial);
  const review = game.summary(last,110,11);
  assert.equal(review.against,99);
  assert.equal(review.match,check(last.target,last.trial).wholeTrialMatch);
});

test('The comparison tutorial and the exact spoken difference always agree with the matcher',()=>{
  for(const count of [1,2,3])for(const resolution of [4,8,16]){
    const {before,same,different}=game.headphoneComparison(count,resolution);
    check(before,same,3*count);
    check(before,different,3*count-1);
    const r=game.summary({trial:different,target:before,worlds:{},notes:{}},12,11);
    assert.equal(r.channel,'Centre');
    assert.equal(r.changed,0);
    assert.equal(r.against,1);
    assert.notEqual(r.difference.spoken,r.difference.expected);
    assert.equal(r.difference.spoken,game.stereoRows(different)[0][1]);
    const match=game.summary({trial:same,target:before,worlds:{},notes:{}},12,11);
    assert.equal(match.difference,undefined);
    assert.equal(match.matchedLinks,3*count);
  }
});
