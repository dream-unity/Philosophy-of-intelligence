'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const math=Object.create(Math);
let seed=246813579;
math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
const env=vm.createContext({Math:math});
env.window=env;
for(const name of ['relations.js','davinci.js']){
  vm.runInContext(fs.readFileSync(path.join(__dirname,'../emergent-imagination',name),'utf8'),env,{filename:name});
}
const game=env.DaVinci,core=env.__relationalPremiseCore;

test('Single-link lures cover exactly the eligible 4-direction classes, once each',()=>{
  // Every possible direction for each edge covers both orientations, including
  // path hub changes under renaming. Use the full matcher as a separate oracle.
  for(const count of [1,2,3]){
    const classes=[];
    const same=(target,current)=>core.analyseAlignment(target,current).wholeTrialMatch;
    for(let i=0;i<4**count;i++){
      const premises=['AB','BC','AC'].slice(0,count).map(([subject,object],j)=>
        ({subject,object,relation:'NESW'[(i>>(2*j))&3]}));
      const trial={premises,directionResolution:4};
      if(!classes.some(other=>same(other,trial)))classes.push(trial);
    }
    for(const target of classes){
      const eligible=classes.filter(c=>core.analyseAlignment(target,c).matchedCount===count-1);
      const actual=core.enumerateNonmatchClasses(target);
      assert.equal(actual.length,eligible.length);
      for(const candidate of eligible)assert.equal(actual.filter(c=>same(candidate,c)).length,1);
    }
  }
});

test('Equally close mappings identify every possible differing trio in the affected channel',()=>{
  function composite(rows){
    const tracks=[0,1,2].map(lane=>({
      directionResolution:4,premises:rows.map(row=>{
        const [subject,relation,object]=row[lane];
        return {subject,relation,object};
      })
    }));
    return {tracks};
  }
  const target=composite([['RWU','ZNB','MEG'],['USK','JSZ','GSA']]);
  const trial=composite([['VWK','YNZ','DWM'],['TNK','ZSB','UND']]);
  const review=game.summary({trial,target,worlds:{},notes:{}},12,11);
  assert.equal(review.match,false);
  assert.equal(review.matchedLinks,5);
  assert.equal(review.channel,'Centre');
  assert.deepEqual([...review.possibleDifferences],[0,1]);
  assert.equal(review.difference.spoken,game.stereoRows(trial)[review.changed][1]);
  // A unique differing axis leaves no alternative attribution.
  trial.tracks[1].premises[0].relation='E';
  const unique=game.summary({trial,target,worlds:{},notes:{}},12,11);
  assert.equal(unique.changed,0);
  assert.equal(unique.possibleDifferences,undefined);
});

test('Generated channel flags and joint review stay aligned through repeated short 11-back rounds',()=>{
  const cfg={n:11,count:2,directions:4,trialsPerRound:4,mode:'free',probability:25,stereo:true,carry:true};
  const played=[];
  const channels=new Set();
  let ties=0,history=[];
  for(let round=0;round<40;round++){
    const plan=game.planRound(cfg,history);
    for(let i=0;i<plan.size;i++){
      const entry=plan.ensure(i);
      assert.equal(entry.target,played.at(-cfg.n));
      played.push(entry.trial);
      if(!entry.target)continue;
      const review=game.summary(entry,played.length,cfg.n);
      assert.equal(review.against,played.length-cfg.n);
      assert.equal(review.matchedLinks,review.match?6:5);
      if(review.possibleDifferences){
        ties++;
        assert.ok(review.possibleDifferences.includes(review.changed));
      }
      entry.trial.tracks.forEach((track,lane)=>{
        const cells=Array.from(review.laneMatches,row=>row[lane]);
        assert.deepEqual([...track.statementMatchVector],cells);
        assert.deepEqual([...track.conflictResponseVector],cells);
        if(track.nBackMatch)assert.equal(track.logicalInterference.changedStatement,null);
        else{
          assert.equal(track.logicalInterference.changedStatement,review.changed);
          assert.equal(review.channel,game.positions[lane]);
          channels.add(review.channel);
        }
      });
    }
    history=plan.history();
  }
  assert.ok(ties>0);
  assert.equal(channels.size,3);
});
