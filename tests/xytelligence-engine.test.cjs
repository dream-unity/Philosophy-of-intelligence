const test=require('node:test');
const assert=require('node:assert/strict');
let E;
test.before(async()=>{E=await import('../xyintelligence/engine.mjs');});
const near=(actual,expected,eps=1e-8)=>assert.ok(Math.abs(actual-expected)<=eps,`${actual} != ${expected}`);
const nearWorld=(a,b,eps=1e-8)=>a.forEach((x,i)=>near(x,b[i],eps));
const sum=w=>w.reduce((a,b)=>a+b,0);
const pairs=[[0,1],[0,2],[0,3],[1,2],[1,3],[2,3]];
function fixedField(rates=[1,0,0,0,0,0],controls={}) {
 return {kind:'field',id:'fixture',level:4,channels:pairs.map(([a,b],i)=>({id:`${a}-${b}`,a,b,kind:'flow',...controls[i]})),knots:[{at:0,rates},{at:.26,rates},{at:.74,rates},{at:1,rates}],families:['flow']};
}
const slot=(field,modifier='normal')=>({cards:[field],modifier:{type:modifier}});
const goal=(node,low,high=low+.5)=>({conditions:[{node,op:'band',low,high,value:(low+high)/2}],horizon:2,tolerance:.05});
function forecast(seed,index,n,horizon,level){
 return Array.from({length:horizon},(_,j)=>{
  const liveIndex=index+j,sourceIndex=liveIndex-n;
  return {liveCards:j===0?[E.cardAt(seed,liveIndex,level)]:E.forecastCards(seed,liveIndex,level),liveId:liveIndex,
   cards:sourceIndex<=index?[E.cardAt(seed,sourceIndex,level)]:E.forecastCards(seed,sourceIndex,level),echoId:sourceIndex,
   modifier:E.modifierAt(seed,liveIndex,level),revealAt:Math.max(0,sourceIndex-index)};
 });
}
const cmp=(a,b)=>a.terminal<b.terminal-1e-8?-1:a.terminal>b.terminal+1e-8?1:a.running<b.running-1e-8?-1:a.running>b.running+1e-8?1:0;
const infinity={terminal:Infinity,running:Infinity};


test('fractional worlds conserve six units and retain their capacity bounds',()=>{
 assert.equal(E.ENGINE_VERSION,4);assert.equal(E.FIELD_STEPS,120);
 assert.equal(E.isValidWorld([1.2,1.8,1.1,1.9]),true);
 for(const invalid of [[4,4,4,4],[-.1,2,2,2.1],[NaN,2,2,2],[4.1,.9,1,0]])assert.equal(E.isValidWorld(invalid),false);
 for(let seed=1;seed<=12;seed++)assert.ok(E.isValidWorld(E.initialWorld(seed)));
});

test('a chosen intervention sends up to one unit before the remembered field',()=>{
 const world=[.4,1.6,2,2],field=fixedField();
 const result=E.stepWorld(world,0,field);
 nearWorld(result.afterIntervention,[0,2,2,2]);near(result.moved,.4);assert.equal(result.valid,true);
 nearWorld(result.world,E.applyProgramme(result.afterIntervention,field).world);
 assert.equal(result.flows.filter(flow=>flow.kind==='action').length,1);
 assert.deepEqual(world,[.4,1.6,2,2]);
 assert.equal(E.legalAction([0,4,1,1],0),false);
 assert.equal(E.legalAction([1,4,0,1],0),false);
 assert.equal(E.legalAction(world,E.HOLD),true);
});

test('the simulation evolves between former discrete event times',()=>{
 const field=E.cardAt(72819,0,3),start=E.initialWorld(72819);
 const a=E.advanceField(start,field,0,9),b=E.advanceField(a.world,field,9,10),c=E.advanceField(b.world,field,10,11);
 assert.ok(a.world.some((value,i)=>Math.abs(value-start[i])>.005));
 assert.ok(b.world.some((value,i)=>Math.abs(value-a.world[i])>1e-5));
 assert.ok(c.world.some((value,i)=>Math.abs(value-b.world[i])>1e-5));
 const s1=E.sampleField(a.world,field,9/120),s2=E.sampleField(a.world,field,10/120);
 assert.ok(s1.links.some((link,i)=>Math.abs(link.signedStrength-s2.links[i].signedStrength)>1e-4));
});

test('fixed-step chunking and remaining-field replay are exactly deterministic',()=>{
 for(let level=1;level<=4;level++)for(const type of ['normal','reverse','double']){
  const start=E.initialWorld(51),field=E.cardAt(912,3,level),full=E.advanceField(start,field,0,120,{type});
  let current=start;
  for(let step=0;step<120;step++)current=E.advanceField(current,field,step,step+1,{type}).world;
  assert.deepEqual(current,full.world);
  const partial=E.advanceField(start,field,0,49,{type});
  assert.deepEqual(E.applyProgramme(partial.world,{...field,startStep:49},{type}).world,full.world);
  assert.ok(E.isValidWorld(full.world));near(sum(full.world),6);
 }
});

test('all channels act simultaneously using the same opening state',()=>{
 const field=fixedField([2,1,0,2,0,1]),world=[2,1.5,1.5,1];
 const sample=E.sampleField(world,field,.5/120),one=E.advanceField(world,field,0,1);
 nearWorld(one.world,world.map((value,i)=>value+sample.velocity[i]/120),1e-12);
 assert.ok(sample.links.filter(link=>Math.abs(link.flux)>.05).length>=3);
 const permuted={...field,channels:[...field.channels].reverse(),knots:field.knots.map(k=>({...k,rates:[...k.rates].reverse()}))};
 nearWorld(E.applyProgramme(world,field).world,E.applyProgramme(world,permuted).world,1e-12);
});

test('the world remains valid through repeated arbitrary field interventions',()=>{
 for(let level=1;level<=4;level++)for(let seed=1;seed<=8;seed++){
  let world=E.initialWorld(seed);
  for(let index=0;index<25;index++){
   const field=E.cardAt(seed,index,level),before=JSON.stringify([world,field]);
   const live=E.applyProgramme(world,field),result=E.stepWorld(live.world,E.ACTIONS[(seed+index)%5],field,E.modifierAt(seed,index,level));
   assert.ok(E.isValidWorld(result.world));near(sum(result.world),6);
   assert.equal(JSON.stringify([world,field]),before);world=result.world;
  }
 }
});

test('capacity limiting also protects extreme custom fields',()=>{
 const extreme=fixedField([900,900,-900,900,900,-900]);
 const result=E.advanceField([.01,3.99,1,1],extreme,0,120);
 assert.ok(E.isValidWorld(result.world));near(sum(result.world),6);
});

test('a controller continuously opens a route and reverses another through zero',()=>{
 const gate=fixedField([2,0,0,0,0,0],{0:{kind:'gate',controller:2,threshold:1.5,width:.5}});
 const low=[1.5,1.5,1,2],middle=[1.5,1.5,1.5,1.5],high=[1.5,1.5,2,1];
 const gains=[low,middle,high].map(w=>E.sampleField(w,gate,.5).links[0]);
 near(gains[0].gate,0);near(gains[1].gate,.5);near(gains[2].gate,1);
 assert.ok(gains[0].flux<gains[1].flux&&gains[1].flux<gains[2].flux);
 const reverse=fixedField([2,0,0,0,0,0],{0:{kind:'switch',controller:2,threshold:1.5,width:.5}});
 const signs=[low,middle,high].map(w=>E.sampleField(w,reverse,.5).links[0].signedStrength);
 assert.ok(signs[0]>0);near(signs[1],0);assert.ok(signs[2]<0);
});

test('feedback responds to its changing receiver during integration',()=>{
 const field=fixedField([3,0,0,0,0,0],{0:{kind:'feedback',controller:1,threshold:1.5,width:.7}});
 let world=[3,.8,1,1.2];
 const before=E.sampleField(world,field,.4).links[0].controlStrength;
 world=E.advanceField(world,field,0,60).world;
 const after=E.sampleField(world,field,.5).links[0].controlStrength;
 assert.ok(world[1]>.8);assert.ok(after<before);assert.ok(E.isValidWorld(world));
});

test('field generation has six stable channels and several substantial simultaneous relationships',()=>{
 const signatures=new Set(),families=new Set();let multiple=0,total=0;
 for(let level=1;level<=4;level++)for(let seed=1;seed<=10;seed++)for(let index=0;index<8;index++){
  const field=E.cardAt(seed,index,level),signature=E.cardFingerprint(field);
  assert.deepEqual(field,E.cardAt(seed,index,level));assert.equal(field.channels.length,6);
  assert.ok(E.forecastCards(seed,index,level).some(f=>E.cardFingerprint(f)===signature));
  signatures.add(signature);field.families.forEach(f=>families.add(f));
  for(const progress of [.15,.4,.6,.85]){const sample=E.sampleField([1.5,1.5,1.5,1.5],field,progress);multiple+=sample.links.filter(l=>Math.abs(l.signedStrength)>.3).length>=3?1:0;total++;}
 }
 assert.ok(signatures.size>200);assert.ok(multiple/total>.85,`${multiple}/${total}`);
 for(const family of ['flow','reversal','gate','switch','feedback'])assert.ok(families.has(family));
 const exposure=Array.from({length:30},(_,i)=>E.cardAt(11,i,4).families.includes('feedback'));
 assert.ok(exposure.some(Boolean)&&exposure.some(v=>!v));
});

test('adjacent trials join at the same physical channel rates with controller influence faded',()=>{
 const world=[.7,2.5,1.8,1];
 for(let level=1;level<=4;level++)for(let index=0;index<10;index++){
  const previous=E.sampleField(world,E.cardAt(72,index,level),1),next=E.sampleField(world,E.cardAt(72,index+1,level),0);
  assert.deepEqual(previous.links.map(l=>l.signedStrength),next.links.map(l=>l.signedStrength));
  nearWorld(previous.velocity,next.velocity);
  assert.ok(previous.links.every(l=>l.controlAmount===0));assert.ok(next.links.every(l=>l.controlAmount===0));
 }
});

test('same opening and closing configuration does not determine the trajectory',()=>{
 let different=0,maxDifference=0;
 for(let seed=1;seed<=20;seed++){
  const [a,b]=E.forecastCards(seed,2,3),world=E.initialWorld(seed);
  assert.deepEqual(a.knots[0],b.knots[0]);assert.deepEqual(a.knots.at(-1),b.knots.at(-1));
  assert.deepEqual(a.knots[1].rates,b.knots[2].rates);assert.deepEqual(a.knots[2].rates,b.knots[1].rates);
  const x=E.applyProgramme(world,a).world,y=E.applyProgramme(world,b).world;
  const difference=x.reduce((total,value,i)=>total+Math.abs(value-y[i]),0);
  different+=difference>.03?1:0;maxDifference=Math.max(maxDifference,difference);
 }
 assert.ok(different>=18,`only ${different} temporal differences`);assert.ok(maxDifference>.15);
});

test('reverse replays time backward and every signed rate backward; double scales strength',()=>{
 const field=E.cardAt(53,1,2),world=[2,1,1,2];
 for(const progress of [.1,.4,.8]){
  const forward=E.sampleField(world,field,1-progress),reverse=E.sampleField(world,field,progress,{type:'reverse'}),normal=E.sampleField(world,field,progress),double=E.sampleField(world,field,progress,{type:'double'});
  forward.links.forEach((link,i)=>near(reverse.links[i].signedStrength,-link.signedStrength,1e-12));
  normal.links.forEach((link,i)=>near(double.links[i].signedStrength,2*link.signedStrength,1e-12));
 }
});

test('target bands and comparison limits use explicit observable tolerance',()=>{
 const target=goal(0,1.2,1.6);
 assert.equal(E.scoreGoal([1.65,1.35,1,2],target).met,true);
 assert.equal(E.scoreGoal([1.66,1.34,1,2],target).met,false);
 near(E.scoreGoal([1.8,1.2,1,2],target).cost,.15);
 assert.match(E.describeGoal(target),/Sun 1.2–1.6/);
 assert.equal(E.scoreGoal([2,1,1,2],{conditions:[{node:0,op:'min',value:2.04}]}).met,true);
});

test('known-future planning matches independent exhaustive fractional search',()=>{
 for(let seed=1;seed<=8;seed++){
  const world=E.initialWorld(seed),fields=[E.cardAt(seed,1,3),E.cardAt(seed,2,3)],f=fields.map(c=>slot(c)),target=goal(seed%4,.6+(seed%4)*.4);
  const result=E.evaluateChoices(world,f,target);
  const exact=E.ACTIONS.map(first=>{
   if(!E.legalAction(world,first))return infinity;
   const middle=E.stepWorld(world,first,fields[0]).world;let best=infinity;
   for(const second of E.ACTIONS){
    if(!E.legalAction(middle,second))continue;
    const final=E.stepWorld(middle,second,fields[1]).world,distance=E.scoreGoal(final,target).cost;
    const value={terminal:distance,running:E.scoreGoal(middle,target).cost+distance};
    if(cmp(value,best)<0)best=value;
   }
   return best;
  });
  result.choices.forEach((choice,i)=>{near(choice.terminalCost,exact[i].terminal);near(choice.runningCost,exact[i].running);});
  let best=infinity;for(const value of exact)if(cmp(value,best)<0)best=value;
  near(result.terminalCost,best.terminal);near(result.runningCost,best.running);
  assert.deepEqual(result.bestActions,E.ACTIONS.filter((_,i)=>exact[i].terminal<=(best.terminal<=1e-8?1e-8:best.terminal+E.ACTION_TOLERANCE)&&exact[i].running<=best.running+E.ACTION_TOLERANCE*2));
 }
});

test('one unknown trajectory has one identity across its live appearance and echo',()=>{
 const world=E.initialWorld(4),first=E.cardAt(17,0,3),second=E.cardAt(17,1,3),alternatives=E.forecastCards(17,2,3),last=E.cardAt(17,3,3);
 const f=[slot(first),{liveCards:alternatives,liveId:2,cards:[second]}, {liveCards:[last],cards:alternatives,echoId:2,revealAt:1}],target=goal(2,1.1,1.6);
 const actual=E.evaluateChoices(world,f,target);
 const costs=E.ACTIONS.map(action=>{
  const initial=E.stepWorld(world,action,first).world;let worst={terminal:-Infinity,running:-Infinity};
  for(const observed of alternatives){
   const ready=E.applyProgramme(initial,observed).world;let best=infinity;
   for(const a of E.ACTIONS){
    if(!E.legalAction(ready,a))continue;
    const middle=E.stepWorld(ready,a,second).world,beforeLast=E.applyProgramme(middle,last).world;let bestLast=infinity;
    for(const b of E.ACTIONS){
     if(!E.legalAction(beforeLast,b))continue;
     const final=E.stepWorld(beforeLast,b,observed).world,cost=E.scoreGoal(final,target).cost,value={terminal:cost,running:cost};if(cmp(value,bestLast)<0)bestLast=value;
    }
    const value={terminal:bestLast.terminal,running:E.scoreGoal(middle,target).cost+bestLast.running};if(cmp(value,best)<0)best=value;
   }
   if(cmp(best,worst)>0)worst=best;
  }
  return {terminal:worst.terminal,running:E.scoreGoal(initial,target).cost+worst.running};
 });
 actual.choices.forEach((choice,i)=>{near(choice.terminalCost,costs[i].terminal);near(choice.runningCost,costs[i].running);});
 const reordered=[f[0],{...f[1],liveCards:[...alternatives].reverse()},f[2]];
 assert.deepEqual(E.evaluateChoices(world,reordered,target).choices,actual.choices);
});

test('the planner rejects inconsistent identities and does not use hidden future data',()=>{
 const known=E.cardAt(1,0,2),one=E.forecastCards(1,1,2),other=E.forecastCards(1,2,2),target=goal(0,1,1.5);
 assert.throws(()=>E.evaluateChoices(E.initialWorld(1),[slot(known),{liveCards:one,liveId:5,cards:[known]},{liveCards:[known],cards:other,echoId:5,revealAt:1}],target),/shared programme identity/);
 const f=forecast(29,2,1,3,4),original=E.evaluateChoices(E.initialWorld(29),f,target);
 const changed=f.map(s=>({...s,cards:[...s.cards].reverse(),secretActual:1,actualCard:s.cards[0]}));
 assert.deepEqual(E.evaluateChoices(E.initialWorld(29),changed,target),original);
 assert.throws(()=>E.evaluateChoices(E.initialWorld(1),[{cards:one}],target),/current remembered relation/);
});

test('remaining live evolution reaches the same decision and grading at every sampled instant',()=>{
 const seed=18,world=E.initialWorld(seed),f=forecast(seed,2,1,3,3),target=goal(3,1.2,1.8),full=E.evaluateChoices(world,f,target),live=f[0].liveCards[0];
 for(const step of [1,37,70,110,120]){
  const partial=E.advanceField(world,live,0,step).world,remaining=[{...f[0],liveCards:[{...live,startStep:step}]},...f.slice(1)],actual=E.evaluateChoices(partial,remaining,target);
  assert.deepEqual(actual.decisionWorld,full.decisionWorld);assert.deepEqual(actual.bestActions,full.bestActions);near(actual.bestCost,full.bestCost);
 }
});

test('generated target bands are reachable and align with the one-decimal display',()=>{
 let memoryRelevant=0,restrictive=0,total=0;
 for(let level=1;level<=4;level++)for(let seed=1;seed<=4;seed++){
  const world=E.initialWorld(seed+9),f=forecast(seed+19,2,2,seed===4?4:2,level),selected=E.chooseGoal(world,f,seed,{level});
  const verified=E.evaluateChoices(world,f,selected.goal);
  assert.equal(verified.reachable,true);assert.equal(selected.goal.horizon,f.length);
  assert.equal(selected.goal.tolerance,.05);assert.ok(selected.goal.conditions.length>0);
  for(const c of selected.goal.conditions)if(c.op==='band'){near(c.low*10,Math.round(c.low*10));near(c.high*10,Math.round(c.high*10));assert.ok(c.high>c.low);}
  memoryRelevant+=selected.memoryRelevant?1:0;restrictive+=verified.choices.some(c=>c.valid&&!c.reachable)?1:0;total++;
 }
 assert.ok(memoryRelevant/total>=.4,`${memoryRelevant}/${total} memory-sensitive targets`);
 assert.ok(restrictive>0,'some targets must make a current mistake unrecoverable');
});

test('an unreachable objective grades the best repair without resetting the carried world',()=>{
 const field=E.cardAt(9,0,4),world=E.stepWorld([2,1,1,2],0,field).world,saved=[...world];
 const impossible={conditions:[{node:0,op:'min',value:3.5},{node:1,op:'min',value:3.5}],horizon:2,tolerance:.05};
 const analysis=E.evaluateChoices(world,[slot(field),slot(field)],impossible);
 assert.equal(analysis.reachable,false);assert.ok(Number.isFinite(analysis.bestCost));assert.ok(analysis.bestActions.length>0);assert.deepEqual(world,saved);
});

test('public forecasts never disclose which of the two interior orders will occur',()=>{
 for(let seed=1;seed<=10;seed++){
  const pair=E.forecastCards(seed,2,4);
  assert.equal(E.describeForecast(pair),E.describeForecast([...pair].reverse()));
  assert.equal(E.describeForecast(pair[0]),E.describeForecast(pair[1]));
  assert.ok(E.describeCard(pair[0]).includes('First strongest'));
 }
 assert.match(E.describeModifier({type:'reverse'}),/backward/);
 assert.equal(E.actionLabel(E.HOLD),'Hold');
});


test('verified future planning rejects a greedy move on temporal field fixtures',()=>{
 let rejected=0,disjoint=0,total=0;
 for(let seed=1;seed<=12;seed++)for(const horizon of [2,3]){
  const world=E.initialWorld(seed),f=forecast(seed,1,1,horizon,3),chosen=E.chooseGoal(world,f,seed,{level:3}),myopic=E.evaluateChoices(world,f.slice(0,1),chosen.goal);
  const exactGreedy=myopic.choices.filter(c=>c.valid&&Math.abs(c.terminalCost-myopic.terminalCost)<1e-8&&Math.abs(c.runningCost-myopic.runningCost)<1e-8).map(c=>c.action);
  rejected+=exactGreedy.every(action=>!chosen.analysis.bestActions.includes(action));
  disjoint+=chosen.analysis.bestActions.every(action=>!myopic.bestActions.includes(action));total++;
 }
 assert.ok(rejected>=6,`${rejected}/${total} reject an exact greedy move`);
 assert.ok(disjoint>=4,`${disjoint}/${total} disjoint future and immediate choices`);
});

test('forecast details disclose every numerical possibility without leaking its order',()=>{
 const pair=E.forecastCards(18,2,4);
 assert.deepEqual(E.describeForecastDetails(pair[0]),E.describeForecastDetails(pair[1]));
 const unordered=E.describeForecastDetails(pair),ordered=E.describeForecastDetails(pair[0],{ordered:true});
 assert.ok(unordered.some(row=>row.label==='Interior A'));assert.ok(ordered.some(row=>row.label==='Early pattern'));
 assert.match(ordered.find(row=>row.label==='Timing').text,/remembered early pattern/);
 assert.ok(!ordered.find(row=>row.label==='Timing').text.includes('Either'));
 for(const row of unordered.filter(row=>['Opening','Interior A','Interior B','Closing'].includes(row.label)))assert.equal(row.text.split(';').length,6);
 assert.match(unordered.find(row=>row.label==='Flow rule').text,/÷ 12/);
 for(const field of pair)for(const knot of field.knots)for(const rate of knot.rates)near(rate*10,Math.round(rate*10));
});


test('an accepted action must reach an achievable band, while unreachable repairs retain tolerance',()=>{
 const world=[.08,1.92,2,2],target={conditions:[{node:0,op:'min',value:.1}],tolerance:.05};
 const result=E.evaluateChoices(world,[slot(null)],target);
 const missed=result.choices.find(choice=>choice.action===0);
 near(result.terminalCost,0);near(missed.terminalCost,.05);assert.equal(missed.reachable,false);
 assert.ok(!result.bestActions.includes(0),'a missed achievable target must not be marked strong');
 assert.ok(result.bestActions.every(action=>result.choices.find(choice=>choice.action===action).reachable));
 const repairWorld=[3.95,.02,2,.03],impossible={conditions:[{node:0,op:'min',value:4.2}],tolerance:.05};
 const repair=E.evaluateChoices(repairWorld,[slot(null)],impossible);
 assert.equal(repair.reachable,false);assert.ok(repair.bestActions.includes(E.HOLD));
 const held=repair.choices.find(choice=>choice.action===E.HOLD);
 assert.ok(held.terminalCost>repair.terminalCost);
 assert.ok(held.terminalCost<=repair.terminalCost+E.ACTION_TOLERANCE);
});
