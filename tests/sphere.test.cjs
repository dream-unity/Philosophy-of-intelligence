'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const S=require('../emergent-imagination/sphere.js');

test('Sphere guide rounds keep the original bearings and compare the earlier opener with the current one',()=>{
  const known={A:'SE W E SW N SE W E NW',B:'SW N SE W E NE S S NW',C:'W NE W S NW N SE N SW'};
  for(const [key,expected] of Object.entries(known)){
    const round=S.round(key);
    assert.equal(round.slice(1).map((t,i)=>S.evaluate(round[i],t).direction).join(' '),expected);
  }
  assert.equal(S.render(S.round('A')[0]),'V west ascending O west-northwest level N north level F west steep ascending M north slight descending.');
  const bad=S.round('C')[0];
  bad.premises[4].object=bad.letters[1];
  assert.throws(()=>S.read(bad),/Broken Sphere/);
});

test('Sphere uses the last cue to decode the first including polar predecessors',()=>{
  for(const prev of [48,49,50,112,113])for(let current=0;current<114;current++){
    const raw=[current,48,48,48,prev], resolved=S.resolve(raw);
    const up=prev===49||prev===112;
    const preserve=current>=112||(current>=48&&current<64)||((current>=64)===up);
    assert.equal(resolved[0],preserve?current:current^8);
    assert.deepEqual(S.resolve(resolved),raw);
  }
});

test('Every Sphere layout and allowed reversal requires all ten links and grade information for each match',()=>{
  const all=new Set(),overlap=new Set();
  for(const [i,[,,forms]] of S.catalogue.entries())for(const mask of forms){
    const round=S.build(i,mask);
    assert.equal(round.length,10);
    assert.equal(new Set(round.flatMap(t=>t.letters)).size,26);
    assert.equal(new Set(round.map(t=>t.letters[0])).size,10);
    assert.ok(S.solve(round.flatMap(S.read)));
    for(const trial of round)assert.doesNotMatch(S.render(trial),/,/);
    const results=round.slice(1).map((t,j)=>S.evaluate(round[j],t));
    assert.equal(results.filter(d=>d.match).length,4);
    for(const r of results){
      assert.ok(r.shared.length>=1&&r.shared.length<=4);
      overlap.add(r.shared.length+'-'+r.match);
      assert.equal(r.direction.length,r.match?2:1);
      if(!r.match)continue;
      assert.equal(r.deletions.length,10);
      assert.ok(r.deletions.every(x=>x.length<2));
      assert.ok(r.withoutGrade.length<2);
    }
    for(let k=0;k<8;k++){
      const trials=S.build(i,mask,k%4,k>=4,k%2===1);
      const cues=trials.flatMap(t=>t.premises.map(p=>p.cue));
      const horizontal=cues.filter(c=>c<112);
      assert.equal(new Set(cues).size,50);
      assert.equal(new Set(horizontal.map(c=>c%16)).size,16);
      assert.equal(new Set(horizontal.map(c=>c>>4)).size,7);
      assert.ok(cues.includes(112)&&cues.includes(113));
      for(const c of cues)all.add(S.name(c));
    }
  }
  assert.equal(all.size,114);
  assert.equal(overlap.size,8);
});

test('Random practice balances all positions and never joins unverified pairs',()=>{
  const counts=Array(9).fill(0),pairs=new Map(),paths=new Set();
  let draws=0;
  for(const [i,path,weight] of S.orders){
    const rounds=S.build(i);
    assert.equal(new Set(path).size,10);
    assert.ok(Number.isInteger(weight)&&weight>0);
    for(const p of [path,[...path].reverse().join('')]){
      assert.ok(!paths.has(i+' '+p));
      paths.add(i+' '+p);
      const overlaps=new Set();
      let hits=0;
      for(let j=0;j<9;j++){
        const key=i+' '+p.slice(j,j+2);
        if(!pairs.has(key))pairs.set(key,S.evaluate(rounds[p[j]],rounds[p[j+1]]));
        const r=pairs.get(key);
        overlaps.add(r.shared.length);
        if(!r.match){assert.equal(r.direction.length,1);continue}
        assert.ok(r.withoutGrade.length<2 && r.deletions.every(d=>d.length<2));
        counts[j]+=weight;
        hits++;
      }
      assert.equal(hits,4);
      assert.equal(overlaps.size,4);
      draws+=weight;
    }
  }
  assert.equal(paths.size,466);
  assert.equal(draws,1800);
  assert.deepEqual(counts,Array(9).fill(800));
});
