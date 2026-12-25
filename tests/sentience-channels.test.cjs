'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const test=require('node:test');
const page=fs.readFileSync(path.join(__dirname,'../emergent-imagination/sentience.html'),'utf8');
const runtime=page.split('<script data-bundled-file="extra-training-runtime.js">')[1].split('</script>')[0];
const scope={module:{exports:{}},atob};
vm.runInNewContext(runtime,scope);
const game=scope.module.exports;
function generator(seed){
  return ()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
}
const rules=['any','all','individual'];

test('Each simultaneous trio occupies one slot, and only same-ear, same-slot matches qualify',()=>{
  const random=generator(400179),target=[7,3,9,1,5,8],history=[{values:target}];
  for(const rule of rules){
    const settings={n:1,count:2,prob:0,interference:100,stereo:true,rule};
    let lures=0,partial=0;
    for(let k=0;k<150;k++){
      const trial=game.makeTrial(history,settings,random);
      assert.equal(trial.match,false);
      if(trial.positions.length)partial++;
      if(trial.values.some((v,i)=>target.includes(v)&&v!==target[i]))lures++;
    }
    assert.ok(lures>100);
    if(rule==='all')assert.ok(partial>0);
    else assert.equal(partial,0);
  }
});

test('Interleaved Sentience maintains 1–6 trios per trial, hard repetition limits and exact N-back targets',()=>{
  const random=generator(3459921);
  for(let n=1;n<=20;n++)for(let count=1;count<=6;count++)for(const rule of rules){
    const history=[],stream=[[],[],[]];
    for(let k=0;k<45;k++){
      const prob=[0,.35,.6,1][k%4];
      const settings={stereo:true,n,count,rule,prob,interference:k%5*25};
      const trial=game.makeTrial(history,settings,random);
      const target=history.at(-n)?.values;
      assert.equal(trial.scored,!!target);
      assert.equal(trial.rule,rule);
      assert.equal(trial.values.length,count*3);
      if(target)assert.deepEqual(trial.target,target);
      else assert.equal(trial.target,null);
      const same=[],matches=[false,false,false],seen=[{}, {}, {}];
      trial.values.forEach((d,i)=>{
        const lane=i%3;
        assert.ok(Number.isInteger(d)&&d>=1&&d<=9);
        if(lane===0)assert.equal(new Set(trial.values.slice(i,i+3)).size,3);
        assert.ok((seen[lane][d]=(seen[lane][d]||0)+1)<=2);
        assert.ok(d!==stream[lane].at(-1)||d!==stream[lane].at(-2));
        assert.ok(d!==history.at(-1)?.values[i]||d!==history.at(-2)?.values[i]);
        stream[lane].push(d);
        if(d===target?.[i]){same.push(i);matches[lane]=true}
      });
      assert.deepEqual([...trial.laneMatches],matches);
      assert.deepEqual([...trial.positions],same);
      assert.equal(trial.match,rule==='all'?matches.every(Boolean):matches.some(Boolean));
      if(target&&prob===1&&!trial.repetitionLimitedMatch)
        assert.ok(rule==='any'?trial.match:matches.every(Boolean));
      if(!prob||!target)assert.equal(trial.match,false);
      history.push(trial);
      if(history.length>Math.max(n,8))history.shift();
    }
  }
});

test('Whole-trial probability stays separate from independent lane probabilities',()=>{
  const random=generator(7323);
  for(const rule of rules){
    const settings={n:11,count:6,stereo:true,rule,prob:.35,interference:75};
    const history=[],counts=[0,0,0];
    let hits=0;
    for(let k=0;k<2511;k++){
      const trial=game.makeTrial(history,settings,random);
      if(trial.scored){
        if(trial.match)hits++;
        trial.laneMatches.forEach((v,i)=>counts[i]+=Number(v));
      }
      history.push(trial);
      if(history.length>11)history.shift();
    }
    for(const h of rule==='individual'?counts:[hits])assert.ok(Math.abs(h/2500-.35)<.045);
  }
});

test('Independent lane responses score hits, rejections, omissions and partially hidden answers',()=>{
  const trial={scored:true,rule:'individual',laneMatches:[true,false,true]},s=game.emptyScore();
  assert.equal(game.spatialScore(s,{...trial,scored:false},[true,false,true]),false);
  assert.equal(s.scored,0);
  assert.equal(game.spatialScore(s,trial,[true,false,true]),true);
  assert.equal(game.spatialScore(s,trial,[false,true,null]),false);
  assert.equal(game.spatialScore(s,trial,[true,null,false],true),false);
  assert.equal(s.scored,8);
  assert.equal(s.correct,4);
  assert.equal(s.hits,3);assert.equal(s.correctRejects,1);
  assert.equal(s.misses,2);assert.equal(s.falseAlarms,1);assert.equal(s.omissions,1);
  assert.deepEqual(Array.from(s.lanes,l=>l.scored),[3,2,3]);
  assert.deepEqual(Array.from(s.lanes,l=>l.correct),[2,1,1]);
  for(const rule of ['any','all']){
    const t={...trial,rule,match:rule==='any'},score=game.emptyScore();
    assert.equal(game.spatialScore(score,t,t.match),true);
    game.spatialScore(score,t,null,true);
    assert.equal(score.scored,1);
  }
});

test('One trio at 1-back respects the rate ceiling without starving all-channel matches',()=>{
  const random=generator(18753);
  for(const rule of rules)for(const prob of [.2,.35,.6]){
    const settings={stereo:true,rule,n:1,count:1,prob,interference:100};
    const expected=rule==='any'?prob:Math.min(prob,.5);
    let total=0;
    const history=[],counts=[0,0,0];
    for(let k=0;k<=4000;k++){
      const trial=game.makeTrial(history,settings,random);
      if(trial.scored){
        total+=Number(trial.match);
        trial.laneMatches.forEach((matched,lane)=>{
          if(matched){
            assert.ok(!history.at(-1).laneMatches[lane]);
            counts[lane]++;
          }
        });
      }
      history.push(trial);
      if(history.length>8)history.shift();
    }
    for(const value of rule==='individual'?counts:[total]){
      assert.ok(Math.abs(value/4000-expected)<.035);
      if(rule!=='any'&&prob===.6)assert.equal(value,2000);
    }
  }
});
