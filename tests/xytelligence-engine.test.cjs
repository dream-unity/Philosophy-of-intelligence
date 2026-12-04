const test=require('node:test');
const assert=require('node:assert/strict');
let E;
test.before(async()=>{E=await import('../xyintelligence/engine.mjs');});
const card=(kind='transfer',extra={})=>({id:'test',kind,from:0,to:3,via:1,amount:1,gate:{node:2,threshold:2},...extra});
const slot=(c,modifier='normal',revealAt=0)=>({cards:Array.isArray(c)?c:[c],modifier:{type:modifier},revealAt});
const objective=(node,value)=>({conditions:[{node,op:'eq',value}],horizon:2});
const sum=world=>world.reduce((a,b)=>a+b,0);
function forecast(seed,index,n,horizon,level){
 return Array.from({length:horizon},(_,j)=>({cards:j<=n?[E.cardAt(seed,index+j-n,level)]:E.forecastCards(seed,index+j-n,level),modifier:E.modifierAt(seed,index+j,level),revealAt:Math.max(0,j-n)}));
}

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
   previous=signature;kinds.add(c.kind);structures.add(signature);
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

test('future information becomes usable at announcement, rather than unfairly waiting for execution',()=>{
 const seed=2,level=3,world=[2,0,1,3];
 const f=[slot(E.cardAt(seed,0,level)),slot(E.cardAt(seed,1,level)),slot(E.forecastCards(seed,2,level),'normal',1)];
 const goal=objective(2,2);
 const early=E.evaluateChoices(world,f,goal);
 const late=E.evaluateChoices(world,[...f.slice(0,2),{...f[2],revealAt:2}],goal);
 assert.equal(early.terminalCost,0,'the earlier announcement allows a successful contingent plan');
 assert.equal(late.terminalCost,1,'one lost step of preparation makes the robust goal impossible');
 assert.ok(early.bestCost<late.bestCost);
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
 for(let level=1;level<=4;level++)for(let seed=1;seed<=8;seed++)for(const n of [1,3]){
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
 assert.ok(memoryRelevant/goals>0.65,`expected a diverse useful memory demand; got ${memoryRelevant}/${goals}`);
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
