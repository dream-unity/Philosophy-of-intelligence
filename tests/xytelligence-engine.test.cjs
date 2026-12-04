const test=require('node:test');
const assert=require('node:assert/strict');
let E;
test.before(async()=>{E=await import('../xyintelligence/engine.mjs');});
const card=(kind='transfer',extra={})=>({id:'test',kind,from:0,to:3,via:1,amount:1,gate:{node:2,threshold:2},...extra});
const slot=(c,modifier='normal',revealAt=0)=>({cards:Array.isArray(c)?c:[c],modifier:{type:modifier},revealAt});
const objective=(node,value)=>({conditions:[{node,op:'eq',value}],horizon:2});
const sum=world=>world.reduce((a,b)=>a+b,0);
function forecast(seed,index,n,horizon,level){
 return Array.from({length:horizon},(_,j)=>{
  const liveIndex=index+j,sourceIndex=liveIndex-n;
  return {liveCards:j===0?[E.cardAt(seed,liveIndex,level)]:E.forecastCards(seed,liveIndex,level),liveId:liveIndex,
   cards:sourceIndex<=index?[E.cardAt(seed,sourceIndex,level)]:E.forecastCards(seed,sourceIndex,level),echoId:sourceIndex,
   modifier:E.modifierAt(seed,liveIndex,level),revealAt:Math.max(0,sourceIndex-index)};
 });
}
const programme=stages=>({kind:'programme',stages});
const transfer=(from,to,amount=1)=>card('transfer',{from,to,amount});


test('a pulse applies one clockwise intervention before the remembered automatic flow',()=>{
 const result=E.stepWorld([2,1,1,2],0,card());
 assert.deepEqual(result.afterIntervention,[1,2,1,2]);
 assert.deepEqual(result.world,[0,2,1,3]);
 assert.deepEqual(result.flows.map(f=>f.kind),['action','relation']);
 assert.equal(result.valid,true);
 const held=E.stepWorld([2,1,1,2],E.HOLD,card());
 assert.deepEqual(held.world,[1,1,1,3]);
 assert.equal(held.moved,0);
 assert.equal(held.valid,true);
});

test('empty and full sends remain invalid, while Hold is an explicit valid action',()=>{
 const world=[0,4,1,1],c=card('transfer',{from:1,to:2});
 assert.equal(E.legalAction(world,0),false);
 assert.equal(E.legalAction(world,3),true);
 assert.equal(E.legalAction(world,E.HOLD),true);
 const bad=E.stepWorld(world,0,c);
 assert.equal(bad.valid,false);
 assert.deepEqual(bad.afterIntervention,world);
 assert.deepEqual(bad.world,[0,3,2,1]);
 const analysis=E.evaluateChoices(world,[slot(c)],objective(2,2));
 assert.equal(analysis.choices.find(c=>c.action===0).cost,Infinity);
 assert.ok(!analysis.bestActions.includes(0));
});

test('transfers respect capacity without destroying charge or changing their input',()=>{
 const world=[3,0,0,3],c=card('transfer',{amount:2});
 const snapshot=JSON.stringify([world,c]);
 const result=E.stepWorld(world,E.HOLD,c,{type:'double'});
 assert.deepEqual(result.world,[2,0,0,4]);
 assert.equal(result.flows[0].amount,1);
 assert.equal(sum(result.world),6);
 assert.equal(JSON.stringify([world,c]),snapshot);
 assert.throws(()=>E.stepWorld([4,4,4,4],0,c),/six units/);
});

test('gates and higher-order switches are evaluated after the chosen intervention',()=>{
 const world=[2,1,1,2];
 assert.deepEqual(E.stepWorld(world,E.HOLD,card('gate')).world,world);
 assert.deepEqual(E.stepWorld(world,1,card('gate')).world,[1,0,2,3]);
 assert.deepEqual(E.stepWorld(world,1,card('switch')).world,[3,0,2,1]);
 assert.deepEqual(E.stepWorld(world,1,card('switch'),{type:'reverse'}).world,[1,0,2,3]);
});

test('relays, splits and feedback execute in the stated order and conserve resources',()=>{
 const world=[2,0,2,2];
 assert.deepEqual(E.stepWorld(world,E.HOLD,card('relay',{to:2})).world,[1,0,3,2]);
 assert.deepEqual(E.stepWorld(world,E.HOLD,card('relay',{to:2}),{type:'reverse'}).world,[3,0,1,2]);
 assert.deepEqual(E.stepWorld(world,E.HOLD,card('split',{to:1,via:2})).world,[0,1,3,2]);
 const feedback=E.stepWorld(world,E.HOLD,card('feedback'));
 assert.deepEqual(feedback.world,world);
 assert.deepEqual(feedback.flows.map(f=>f.kind),['relation','feedback']);
});

test('thousands of dynamic pulses preserve the finite world through arbitrary choices',()=>{
 for(let level=1;level<=4;level++)for(let seed=1;seed<=20;seed++){
  let world=E.initialWorld(seed);
  for(let t=0;t<35;t++){
   const c=E.cardAt(seed,t,level),m=E.modifierAt(seed,t,level),action=E.ACTIONS[(seed+t)%5];
   const result=E.stepWorld(world,action,c,m);
   assert.ok(E.isValidWorld(result.world));
   assert.equal(sum(result.world),6);
   world=result.world;
  }
 }
});

test('announced cards are deterministic, vary structurally, and belong to their public forecast envelope',()=>{
 const kinds=new Set(),structures=new Set(),worlds=new Set();
 for(let level=1;level<=4;level++)for(let seed=1;seed<=12;seed++){
  let previous=null;
  worlds.add(JSON.stringify(E.initialWorld(seed)));
  for(let index=0;index<30;index++){
   const c=E.cardAt(seed,index,level),signature=E.cardFingerprint(c);
   assert.deepEqual(c,E.cardAt(seed,index,level));
   assert.ok(E.forecastCards(seed,index,level).some(p=>E.cardFingerprint(p)===signature));
   assert.notEqual(signature,previous);
   assert.notEqual(E.describeCard(c),index?E.describeCard(E.cardAt(seed,index-1,level)):null);
   previous=signature;c.stages.forEach(stage=>kinds.add(stage.kind));structures.add(signature);
   assert.equal(c.stages.length,3);
   const pair=E.forecastCards(seed,index,level);
   assert.deepEqual(pair[0].stages[2],pair[1].stages[2]);
   assert.deepEqual(pair[0].stages[0],pair[1].stages[1]);
   assert.deepEqual(pair[0].stages[1],pair[1].stages[0]);
  }
 }
 assert.equal(kinds.size,6);
 assert.ok(structures.size>160);
 assert.ok(worlds.size>6);
});

test('known-future planning matches exhaustive two-pulse search and accepts all tied best actions',()=>{
 for(let seed=1;seed<=35;seed++){
  const world=E.initialWorld(seed),cards=[E.cardAt(seed,1,3),E.cardAt(seed,2,3)];
  const f=cards.map(c=>slot(c)),goal=objective(seed%4,seed%5);
  const result=E.evaluateChoices(world,f,goal),costs=[];
  for(const first of E.ACTIONS){
   if(!E.legalAction(world,first)){costs.push(Infinity);continue;}
   const middle=E.stepWorld(world,first,cards[0]).world;
   let best=Infinity;
   for(const second of E.ACTIONS){
    if(!E.legalAction(middle,second))continue;
    const final=E.stepWorld(middle,second,cards[1]).world;
    const finalDistance=E.scoreGoal(final,goal).cost;
    const score=finalDistance*1000+E.scoreGoal(middle,goal).cost+finalDistance;
    best=Math.min(best,score);
   }
   costs.push(best);
  }
  assert.deepEqual(result.choices.map(c=>c.cost),costs);
  const best=Math.min(...costs);
  assert.deepEqual(result.bestActions,E.ACTIONS.filter((a,i)=>costs[i]===best));
  assert.equal(result.reachable,Math.floor(best/1000)===0);
 }
});

test('temporal order has consequences even when the last visible relationship is identical',()=>{
 const stages=[transfer(0,1,2),transfer(1,2,2),transfer(3,0)];
 const first=programme(stages),second=programme([stages[1],stages[0],stages[2]]),world=[2,0,1,3];
 const observed=E.applyProgramme(world,first);
 assert.deepEqual(observed.stages.map(stage=>stage.after),[[0,2,1,3],[0,0,3,3],[1,0,3,2]]);
 assert.deepEqual(E.applyProgramme(world,second).world,[1,2,1,2]);
 assert.deepEqual(first.stages.at(-1),second.stages.at(-1));
 const goal=objective(2,2);
 assert.deepEqual(E.evaluateChoices(world,[slot(first)],goal).bestActions,[2]);
 assert.deepEqual(E.evaluateChoices(world,[slot(second)],goal).bestActions,[0]);
});

test('programme modifiers reverse both order and directions and never repeat the intervention',()=>{
 const world=[2,0,1,3],p=programme([transfer(0,1,2),card('gate',{from:1,to:3,gate:{node:2,threshold:1}}),transfer(3,2)]);
 let expected=E.stepWorld(world,0,null).world;
 for(const stage of [...p.stages].reverse())expected=E.applyProgramme(expected,stage,{type:'reverse'}).world;
 const actual=E.stepWorld(world,0,p,{type:'reverse'});
 assert.deepEqual(actual.world,expected);
 assert.equal(actual.flows.filter(flow=>flow.kind==='action').length,1);
 assert.equal(E.isValidWorld(actual.world),true);
 assert.deepEqual(E.applyProgramme(world,programme([])).world,world);
});

test('remaining live changes occur before action legality and exact future planning',()=>{
 const world=[0,2,1,3],live=programme([transfer(3,0)]),echo=programme([transfer(2,3)]);
 const goal=objective(1,3),f=[{liveCards:[live],liveId:4,cards:[echo],echoId:3}];
 const result=E.evaluateChoices(world,f,goal);
 assert.equal(E.legalAction(world,0),false);
 assert.deepEqual(result.decisionWorld,[1,2,1,2]);
 assert.equal(result.choices.find(choice=>choice.action===0).valid,true);
 assert.deepEqual(result.bestActions,[0]);
 for(const choice of result.choices){
  if(!choice.valid)continue;
  const after=E.stepWorld(result.decisionWorld,choice.action,echo).world;
  assert.equal(choice.cost,E.scoreGoal(after,goal).cost*1001);
 }
});

test('one unknown programme uses the same order when it acts live and when it echoes',()=>{
 for(let seed=1;seed<=12;seed++){
  const world=E.initialWorld(seed),first=E.cardAt(seed,0,2),second=E.cardAt(seed,1,2);
  const alternatives=E.forecastCards(seed,2,3),lastLive=E.cardAt(seed,3,2);
  const f=[slot(first),{liveCards:alternatives,liveId:2,cards:[second]},
   {liveCards:[lastLive],liveId:3,cards:alternatives,echoId:2,revealAt:1}];
  const goal={conditions:[{node:seed%4,op:'eq',value:seed%5},{node:(seed+1)%4,op:'max',value:2}],horizon:3};
  const actual=E.evaluateChoices(world,f,goal);
  const costs=E.ACTIONS.map(firstAction=>{
   if(!E.legalAction(world,firstAction))return Infinity;
   const middle=E.stepWorld(world,firstAction,first).world;
   let worst=-Infinity;
   for(const observed of alternatives){
    const afterLive=E.applyProgramme(middle,observed).world;
    let bestSecond=Infinity;
    for(const secondAction of E.ACTIONS){
     if(!E.legalAction(afterLive,secondAction))continue;
     const secondWorld=E.stepWorld(afterLive,secondAction,second).world;
     const beforeThird=E.applyProgramme(secondWorld,lastLive).world;
     let bestThird=Infinity;
     for(const thirdAction of E.ACTIONS){
      if(!E.legalAction(beforeThird,thirdAction))continue;
      const final=E.stepWorld(beforeThird,thirdAction,observed).world;
      const distance=E.scoreGoal(final,goal).cost;
      bestThird=Math.min(bestThird,distance*1001);
     }
     bestSecond=Math.min(bestSecond,E.scoreGoal(secondWorld,goal).cost+bestThird);
    }
    worst=Math.max(worst,bestSecond);
   }
   return E.scoreGoal(middle,goal).cost+worst;
  });
  assert.deepEqual(actual.choices.map(choice=>choice.cost),costs);
  const reordered=[f[0],{...f[1],liveCards:[...alternatives].reverse()},f[2]];
  assert.deepEqual(E.evaluateChoices(world,reordered,goal).choices,actual.choices);
 }
});

test('shared identities reject incompatible public alternatives',()=>{
 const known=E.cardAt(1,0,2),one=E.forecastCards(1,1,2),other=E.forecastCards(1,2,2);
 assert.throws(()=>E.evaluateChoices(E.initialWorld(1),[slot(known),{liveCards:one,liveId:5,cards:[known]},
  {liveCards:[known],cards:other,echoId:5,revealAt:1}],objective(0,2)),/shared programme identity/);
});

test('uncertain planning uses only the disclosed alternatives, never their hidden actual branch',()=>{
 const world=E.initialWorld(29),f=forecast(29,2,1,4,4),goal=objective(2,2);
 const original=E.evaluateChoices(world,f,goal);
 const reversed=f.map(s=>({...s,cards:[...s.cards].reverse(),actualCard:s.cards[0],secretActual:999}));
 assert.deepEqual(E.evaluateChoices(world,reversed,goal),original);
 assert.throws(()=>E.evaluateChoices(world,[{cards:E.forecastCards(1,0,1)}],goal),/current remembered relation/);
 assert.throws(()=>E.evaluateChoices(world,[slot(card()),{cards:E.forecastCards(1,1,1),revealAt:0}],goal),/Resolve relations announced now/);
});

test('goal generation uses actual carried states and yields meaningful reachable objectives under declared uncertainty',()=>{
 let memoryRelevant=0,goals=0;
 for(let level=1;level<=4;level++)for(let seed=1;seed<=4;seed++)for(const n of [1,3]){
  const world=E.initialWorld(seed+9),f=forecast(seed+19,n,n,2+seed%3,level);
  const selected=E.chooseGoal(world,f,seed,{level});
  const actualForecast=f.slice(0,selected.goal.horizon);
  const result=E.evaluateChoices(world,actualForecast,selected.goal);
  assert.equal(result.reachable,true);
  assert.ok(selected.goal.conditions.length>0);
  assert.ok(selected.goal.conditions.every(c=>!(c.op==='min'&&c.value===0)&&!(c.op==='max'&&c.value===4)));
  assert.ok(selected.goal.horizon>=1&&selected.goal.horizon<=f.length);
  assert.equal(E.isValidWorld(world),true);
  memoryRelevant+=selected.memoryRelevant?1:0;goals++;
 }
 assert.ok(memoryRelevant/goals>0.4,`expected a meaningful order-sensitive memory demand; got ${memoryRelevant}/${goals}`);
});

test('a wrong earlier intervention is retained, while an unreachable old objective still has a graded best repair',()=>{
 const original=[2,1,1,2],c=card('transfer',{from:2,to:3});
 const wrong=E.stepWorld(original,0,c).world;
 assert.notDeepEqual(wrong,original);
 const impossible={conditions:[{node:0,op:'eq',value:4},{node:1,op:'eq',value:4}],horizon:2};
 const analysis=E.evaluateChoices(wrong,[slot(c),slot(c)],impossible);
 assert.equal(analysis.reachable,false);
 assert.ok(Number.isFinite(analysis.bestCost));
 assert.ok(analysis.bestActions.length>0);
 assert.deepEqual(wrong,E.stepWorld(original,0,c).world);
 const repair=E.chooseGoal(wrong,[slot(c),slot(c)],88,{level:4});
 assert.equal(repair.analysis.reachable,true);
});

test('rule descriptions state conditional and ordered effects rather than hiding them in animation',()=>{
 assert.match(E.describeCard(card('gate')),/only if Leaf has at least 2/);
 assert.match(E.describeCard(card('switch')),/reverse it/);
 assert.match(E.describeCard(card('relay')),/then/);
 assert.match(E.describeCard(card('feedback')),/gives 1 back/);
 assert.match(E.describeCard(card('split')),/then gives/);
 assert.equal(E.actionLabel(E.HOLD),'Hold');
 assert.match(E.describeModifier({type:'reverse'}),/Reverse/);
 assert.match(E.describeGoal(objective(2,3)),/Leaf exactly 3/);
});


test('rendered structural links agree with physical changes and retain blocked conditions',()=>{
 const world=[2,1,1,2],gated=card('gate');
 const closed=E.stageLinks(world,gated);
 assert.equal(closed.length,1);assert.equal(closed[0].enabled,false);assert.equal(closed[0].controller,2);
 assert.equal(closed[0].blockedReason,'condition');
 for(const kind of ['transfer','relay','gate','switch','feedback','split'])for(const type of ['normal','reverse','double']){
  const c=card(kind),links=E.stageLinks(world,c,{type}),result=E.applyProgramme(world,c,{type});
  assert.deepEqual(links.filter(link=>link.actual>0).map(link=>({from:link.from,to:link.to,amount:link.actual,kind:link.kind})),result.flows);
  assert.equal(E.isValidWorld(result.world),true);
 }
});
