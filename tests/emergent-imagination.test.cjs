'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const vm = require('node:vm');
const {webcrypto} = require('node:crypto');
const root = path.resolve(__dirname, '../emergent-imagination');
const scope = vm.createContext({crypto:webcrypto});
scope.window = scope;
for(const file of ['relations.js','davinci.js']) {
  vm.runInContext(fs.readFileSync(path.join(root,file),'utf8'),scope,{filename:file});
}
const {DaVinci: game,__relationalPremiseCore: core} = scope;
test('All ten da Vinci examples agree with the selected compass and premise count',()=>{
  for(const count of [1,2,3])for(const resolution of [4,8,16]){
    const examples = new Set();
    for(let i=0;i<10;i++){
      const {trial,worlds,links}=game.example(i,count,resolution);
      const shape=core.validateTrial(trial);
      assert.equal(shape.premiseCount,count);
      assert.equal(shape.directionResolution,resolution);
      assert.equal(links.length,count);
      assert.equal(new Set(Object.values(worlds)).size,shape.letterCount);
      examples.add(links.join(' '));
    }
    assert.equal(examples.size,10);
  }
});
test('A single mapping must preserve every link, including inversions and reordering',()=>{
  const make=(pairs)=>({directionResolution:4,premises:pairs.map(([subject,relation,object])=>({subject,relation,object}))});
  const first=make(['BNC','JEC']);
  assert.equal(core.analyseAlignment(first,make(['TWV','TSR'])).wholeTrialMatch,true);
  assert.equal(core.analyseAlignment(first,make(['VET','RNV'])).matchedCount,1);
});
test('Ten trials per round, N-back continuity, independent digits and one-link lures',()=>{
  for(const count of [1,2,3])for(const directions of [4,8,16])for(let n=1;n<=8;n++){
    for(const probability of [0,100])for(const carry of [true,false]){
      const options={count,directions,n,probability,carry,prefix:true,suffix:true,mode:'shuffle',key:game.letterKey};
      const first=game.createRound(options);
      const second=game.createRound(options,first.map(e=>e.trial));
      assert.equal(first.length,10);
      assert.equal(second.length,10);
      first.concat(second).forEach((entry,i,all)=>{
        const {trial,target,worlds}=entry;
        assert.equal(target,carry||i%10>=n?all[i-n]?.trial:undefined);
        assert.equal(new Set(Object.values(worlds)).size,trial.letters.length);
        for(const digits of [trial.numberPrefixes,trial.numberSuffixes]){
          assert.equal(digits.length,count);
          assert.ok(digits.every(d=>d>=1&&d<=9));
        }
        if(!target)return;
        const result=core.analyseAlignment(target,trial);
        assert.equal(result.matchedCount,probability?count:count-1);
        const review=game.summary(entry,i+1,n);
        assert.equal(review.against,i+1-n);
        assert.equal(review.match,!!probability);
        assert.ok(review.Before&&review.After);
      });
    }
  }
});
test('On-demand voice packs contain all 8,832 complete Ogg sentences',()=>{
  let count=0;
  for(const {code} of core.DIRECTIONS)for(let part=0;part<3;part++){
    const bank=fs.readFileSync(path.join(root,'speech',code+'-'+part+'.bin'));
    const start=n=>740+bank.readUInt32LE(n*4);
    assert.equal(start(0),740);
    for(let i=0;i<184;i++){
      assert.ok(start(i+1)>start(i));
      assert.equal(bank.toString('ascii',start(i),start(i)+4),'OggS');
      count++;
    }
    assert.equal(start(184),bank.length);
  }
  assert.equal(count,8832);
});
