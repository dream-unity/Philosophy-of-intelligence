/**
 * Xytelligence: a continuous, conserved-flow planning world.
 * One action and one remembered relation execute per pulse. The result is the
 * next pulse's starting world; there are no separate study or solution boards.
 */
export const ENGINE_VERSION = 2;
export const CAPACITY = 4;
export const TOTAL_CHARGE = 6;
export const HOLD = -1;
export const ACTIONS = Object.freeze([0, 1, 2, 3, HOLD]);
export const NODE_STYLES = Object.freeze([
  { id: 0, name: 'Sun', color: '#b48a45', symbol: '☼' },
  { id: 1, name: 'Moon', color: '#8585ac', symbol: '☾' },
  { id: 2, name: 'Leaf', color: '#698b73', symbol: '❧' },
  { id: 3, name: 'Wave', color: '#618b9b', symbol: '≈' },
].map(Object.freeze));
export const LEVELS = Object.freeze([
  { id: 1, name: 'Flow', description: 'One remembered flow and a changing direction.' },
  { id: 2, name: 'Chains', description: 'Two-step relays and larger transfers.' },
  { id: 3, name: 'Conditions', description: 'Gates and states that reverse relationships.' },
  { id: 4, name: 'Feedback', description: 'Feedback, competing transfers, and conditional chains.' },
].map(Object.freeze));
const name = node => NODE_STYLES[node]?.name ?? '?';
const clamp = (n, low, high) => Math.max(low, Math.min(high, n));
const copy = value => JSON.parse(JSON.stringify(value));

export function seedNumber(seed) {
  if (typeof seed === 'number' && Number.isFinite(seed)) return seed >>> 0;
  let value = 2166136261;
  for (const c of String(seed ?? 0)) value = Math.imul(value ^ c.charCodeAt(0), 16777619);
  return value >>> 0;
}
function mix(seed, index, salt = 0) {
  let x = (seedNumber(seed) ^ Math.imul(index + 1009, 0x9e3779b9) ^ salt) >>> 0;
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b);
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35);
  return (x ^ (x >>> 16)) >>> 0;
}
function rng(seed) {
  let value = seedNumber(seed);
  return () => {
    value = (value + 0x6d2b79f5) >>> 0;
    let n = Math.imul(value ^ (value >>> 15), value | 1);
    n ^= n + Math.imul(n ^ (n >>> 7), n | 61);
    return ((n ^ (n >>> 14)) >>> 0) / 4294967296;
  };
}
function shuffled(values, random) {
  const result = [...values];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
const ALL_WORLDS = [];
for (let a=0;a<=CAPACITY;a++) for(let b=0;b<=CAPACITY;b++) for(let c=0;c<=CAPACITY;c++) {
  const d=TOTAL_CHARGE-a-b-c;
  if(d>=0&&d<=CAPACITY)ALL_WORLDS.push([a,b,c,d]);
}
export function isValidWorld(world) {
  return Array.isArray(world)&&world.length===4&&world.every(x=>Number.isInteger(x)&&x>=0&&x<=CAPACITY)&&world.reduce((a,b)=>a+b,0)===TOTAL_CHARGE;
}
export function initialWorld(seed=1) {
  const pool=ALL_WORLDS.filter(w=>w.filter(x=>x>0).length>=3);
  return [...pool[mix(seed,0,0x345b)%pool.length]];
}
export function cardFingerprint(card) {
  return JSON.stringify([card.kind,card.from,card.to,['relay','split'].includes(card.kind)?card.via:null,card.kind==='split'?1:card.amount,['gate','switch'].includes(card.kind)?card.gate?.node:null,['gate','switch'].includes(card.kind)?card.gate?.threshold:null]);
}
function rawForecastCards(seed,index,level=1) {
  level=clamp(Math.round(level)||1,1,4);
  const random=rng(mix(seed,index,0x13579));
  const [from,to,via,other]=shuffled([0,1,2,3],random);
  const kinds=level===1?['transfer']:level===2?['transfer','relay','transfer']:level===3?['transfer','relay','gate','switch']:['relay','gate','switch','feedback','split'];
  const kind=kinds[Math.floor(random()*kinds.length)];
  const amount=kind==='split'?1:level>=2&&random()<0.30?2:1;
  const gate={node:other,threshold:2};
  const first={id:`${index}:a`,index,kind,from,to,via,amount,gate};
  const second={...first,id:`${index}:b`,from:to,to:from,gate:{...gate}};
  return [first,second];
}
/** Public possibility envelope. It never exposes which branch is actual. */
export function forecastCards(seed,index,level=1) {
  return rawForecastCards(seed,index,level).map(copy);
}
/** Stable actual card; successive announced relations never repeat exactly. */
export function cardAt(seed,index,level=1) {
  index=Math.trunc(Number(index)||0);
  let previous=null,selected;
  const begin=index<0?index:0;
  for(let i=begin;i<=index;i++) {
    const pair=rawForecastCards(seed,i,level);
    let choice=mix(seed,i,0xab127)&1;
    if(previous&&cardFingerprint(pair[choice])===cardFingerprint(previous))choice=1-choice;
    selected=pair[choice];previous=selected;
  }
  return copy(selected);
}
export function modifierAt(seed,index,level=1) {
  const value=mix(seed,index,0x539a)%10;
  return {type:level>=2&&value<2?'double':value<5?'reverse':'normal'};
}
export function describeModifier(modifier={type:'normal'}) {
  const type=typeof modifier==='string'?modifier:modifier?.type;
  return type==='reverse'?'Reverse the remembered flow':type==='double'?'Double the remembered transfer':'Use the remembered flow';
}
export function describeCard(card) {
  const unit=`${card.amount} ${card.amount===1?'unit':'units'}`;
  const edge=`${name(card.from)} gives ${name(card.to)} ${unit}`;
  if(card.kind==='relay')return `${name(card.from)} gives ${name(card.via)} ${unit}; then ${name(card.via)} gives ${name(card.to)} ${unit}.`;
  if(card.kind==='gate')return `${edge}, only if ${name(card.gate.node)} has at least ${card.gate.threshold}.`;
  if(card.kind==='switch')return `${edge}. If ${name(card.gate.node)} has at least ${card.gate.threshold}, reverse it.`;
  if(card.kind==='feedback')return `${edge}; if ${name(card.to)} then has 3 or more, it gives 1 back.`;
  if(card.kind==='split')return `${name(card.from)} gives ${name(card.to)} 1, then gives ${name(card.via)} 1.`;
  return `${edge}.`;
}
export function shortCard(card) {
  const edge=`${name(card.from)} → ${name(card.to)}`;
  return card.kind==='relay'?`${name(card.from)} → ${name(card.via)} → ${name(card.to)}`:card.kind==='split'?`${name(card.from)} → ${name(card.to)} + ${name(card.via)}`:edge;
}
export function actionLabel(action) {
  return action===HOLD?'Hold':`Send ${name(action)} to ${name((action+1)%4)}`;
}
export function legalAction(world,action) {
  return action===HOLD || (Number.isInteger(action)&&action>=0&&action<4&&world[action]>0&&world[(action+1)%4]<CAPACITY);
}
/**
 * Transfers are limited by available charge and free capacity. Every amount
 * removed from a source is added to a destination. No charge is clamped away.
 */
export function stepWorld(world,action,card,modifier={type:'normal'}) {
  if(!isValidWorld(world))throw new Error('A world must contain six units across four reservoirs, each between zero and four.');
  const before=[...world],next=[...world],flows=[],events=[];
  const valid=legalAction(next,action);
  const transfer=(from,to,requested,kind)=>{
    const amount=Math.max(0,Math.min(Math.max(0,Math.trunc(requested)),next[from],CAPACITY-next[to]));
    if(amount){next[from]-=amount;next[to]+=amount;flows.push({from,to,amount,kind});}
    return amount;
  };
  let moved=0;
  if(action===HOLD)events.push('You held. The remembered flow still runs.');
  else if(!valid)events.push('That send could not move a unit: its source was empty or its neighbor was full.');
  else {moved=transfer(action,(action+1)%4,1,'action');events.push(`You sent 1 from ${name(action)} to ${name((action+1)%4)}.`);}
  const afterIntervention=[...next];
  if(card) {
    const type=typeof modifier==='string'?modifier:modifier?.type;
    const reverse=type==='reverse',factor=type==='double'?2:1;
    const quantity=(card.amount||1)*factor;
    let from=reverse?card.to:card.from,to=reverse?card.from:card.to;
    let enabled=true;
    if(card.kind==='gate')enabled=next[card.gate.node]>=card.gate.threshold;
    if(card.kind==='switch'&&next[card.gate.node]>=card.gate.threshold)[from,to]=[to,from];
    const oldCount=flows.length;
    if(!enabled)events.push(`${name(card.gate.node)} was below ${card.gate.threshold}; the remembered gate stayed closed.`);
    else if(card.kind==='relay'){
      transfer(from,card.via,quantity,'relation');
      transfer(card.via,to,quantity,'relay');
    }else if(card.kind==='split'){
      if(reverse){transfer(card.to,card.from,factor,'relation');transfer(card.via,card.from,factor,'split');}
      else{transfer(card.from,card.to,factor,'relation');transfer(card.from,card.via,factor,'split');}
    }else{
      transfer(from,to,quantity,'relation');
      if(card.kind==='feedback'&&next[to]>=3)transfer(to,from,factor,'feedback');
    }
    for(const flow of flows.slice(oldCount))events.push(`${name(flow.from)} moved ${flow.amount} to ${name(flow.to)}${flow.kind==='feedback'?' in feedback':''}.`);
    if(enabled&&flows.length===oldCount)events.push('The remembered flow moved no charge: its source was empty or its destination was full.');
  }
  return {world:next,before,afterIntervention,events,flows,action,moved,valid};
}

export function scoreGoal(world,goal) {
  let cost=0;
  for(const condition of goal?.conditions||[]) {
    const actual=world[condition.node],wanted=condition.value;
    cost+=condition.op==='min'?Math.max(0,wanted-actual):condition.op==='max'?Math.max(0,actual-wanted):Math.abs(wanted-actual);
  }
  return {met:cost===0,cost};
}
export function describeGoal(goal) {
  return (goal?.conditions||[]).map(c=>`${name(c.node)} ${c.op==='min'?'at least':c.op==='max'?'at most':'exactly'} ${c.value}`).join(' · ');
}
function validateForecast(forecast) {
  if(!Array.isArray(forecast)||!forecast.length||forecast.length>6)throw new Error('A forecast needs one to six pulses.');
  return forecast.map((slot,index)=>{
    if(!Array.isArray(slot.cards)||!slot.cards.length||slot.cards.length>2)throw new Error('A forecast slot needs one or two possible cards.');
    if(index===0&&slot.cards.length!==1)throw new Error('The current remembered relation must be definite.');
    const revealAt=slot.cards.length===1?0:Number(slot.revealAt??index);
    if(!Number.isInteger(revealAt)||revealAt<0||revealAt>index)throw new Error('A future relation must be revealed no later than its execution.');
    return {cards:slot.cards,modifier:slot.modifier||{type:'normal'},revealAt};
  });
}
/**
 * Exact worst-case contingent planning. A future card branches at its stated
 * ANNOUNCEMENT step, before that step's action, not at its later execution.
 * Thus the policy can use every piece of information the player will know,
 * and never the unannounced actual branch. The unknown envelope is the only
 * input: this solver does not call cardAt or inspect a session seed.
 * Objective is lexicographic: reach the future target first, then minimize
 * accumulated distance on the way. The1000 multiplier dominates every
 * possible running distance (at most48 over six pulses for generated goals).
 */
function planner(world,forecast,goal) {
  const slots=validateForecast(forecast);
  const initialChoices=slots.map(slot=>slot.cards.length===1?0:-1);
  const memo=new Map(),transitions=new Map();
  const transition=(state,action,index,choice)=>{
    const key=`${state.join('')}:${action}:${index}:${choice}`;
    if(!transitions.has(key))transitions.set(key,stepWorld(state,action,slots[index].cards[choice],slots[index].modifier).world);
    return transitions.get(key);
  };
  const solve=(state,index,choices)=>{
    if(index===slots.length)return scoreGoal(state,goal).cost*1000;
    const key=`${state.join('')}:${index}:${choices.join(',')}`;
    if(memo.has(key))return memo.get(key);
    const unknown=slots.findIndex((slot,j)=>choices[j]<0&&slot.revealAt<=index);
    let result;
    if(unknown>=0){
      result=-Infinity;
      for(let option=0;option<slots[unknown].cards.length;option++){
        const branch=[...choices];branch[unknown]=option;
        result=Math.max(result,solve(state,index,branch));
      }
    }else{
      if(choices[index]<0)throw new Error('The active relation has not been announced.');
      result=Infinity;
      for(const action of ACTIONS){
        if(!legalAction(state,action))continue;
        const after=transition(state,action,index,choices[index]);
        result=Math.min(result,scoreGoal(after,goal).cost+solve(after,index+1,choices));
      }
    }
    memo.set(key,result);return result;
  };
  // Normally all unknowns have revealAt>=1. revealAt0 means publicly known
  // alternatives but a branch announcement precedes this action: reject it
  // here because a single current-action grade could not reflect that info.
  if(slots.some(slot=>slot.cards.length>1&&slot.revealAt===0))throw new Error('Resolve relations announced now before grading the current action.');
  const choices=ACTIONS.map(action=>{
    const valid=legalAction(world,action);
    const after=valid?transition(world,action,0,0):world;
    const cost=valid?scoreGoal(after,goal).cost+solve(after,1,initialChoices):Infinity;
    const terminalCost=Number.isFinite(cost)?Math.floor(cost/1000):Infinity;
    const runningCost=Number.isFinite(cost)?cost%1000:Infinity;
    return {action,cost,terminalCost,runningCost,valid,reachable:terminalCost===0};
  });
  const bestCost=Math.min(...choices.map(choice=>choice.cost));
  const terminalCost=Math.floor(bestCost/1000),runningCost=bestCost%1000;
  return {bestCost,terminalCost,runningCost,bestActions:choices.filter(choice=>choice.valid&&choice.cost===bestCost).map(choice=>choice.action),choices,reachable:terminalCost===0,states:memo.size};
}
export function evaluateChoices(world,forecast,goal) {
  if(!isValidWorld(world))throw new Error('Invalid planning world.');
  return planner(world,forecast,goal);
}
export function counterfactualAudit(world,forecast,goal,alternativeCard) {
  const actual=evaluateChoices(world,forecast,goal);
  const altered=[{...forecast[0],cards:[alternativeCard]},...forecast.slice(1)];
  const alternative=evaluateChoices(world,altered,goal);
  const actualSet=new Set(actual.bestActions),otherSet=new Set(alternative.bestActions);
  const relevant=actual.bestActions.some(a=>!otherSet.has(a))||alternative.bestActions.some(a=>!actualSet.has(a));
  const strict=actual.bestActions.every(a=>!otherSet.has(a));
  return {relevant,strict,actualBest:actual.bestActions,alternativeBest:alternative.bestActions,actualCost:actual.bestCost,alternativeCost:alternative.bestCost};
}

/**
 * Generate a future objective from the ACTUAL carried state. Only objectives
 * achievable under every declared future scenario are accepted. Prefer goals
 * whose first move is constrained and changes under a wrong recalled card.
 */
export function chooseGoal(world,forecast,seed,{level=1,previousGoal=null,counterfactualCard=null}={}) {
  const random=rng(seedNumber(seed));
  const alternative=counterfactualCard||{...forecast[0].cards[0],from:forecast[0].cards[0].to,to:forecast[0].cards[0].from};
  const candidates=[];
  for(const target of shuffled(ALL_WORLDS,random)){
    const nodes=shuffled([0,1,2,3],random);
    const count=level>=3?2:1;
    const conditions=nodes.slice(0,count).map((node,i)=>({node,op:i&&random()<0.4?(target[node]>=2?'min':'max'):'eq',value:target[node]}));
    candidates.push({conditions,horizon:forecast.length});
  }
  // Include broad but still concrete fallback objectives. Holding or repairing
  // remains possible even after an earlier goal has been irretrievably missed.
  for(const node of shuffled([0,1,2,3],random))for(const op of ['min','max'])for(const value of shuffled([1,2,3],random))candidates.push({conditions:[{node,op,value}],horizon:forecast.length});
  const seen=new Set();let best=null,bestRank=-Infinity;
  for(const goal of candidates){
    const key=JSON.stringify(goal.conditions);
    if(seen.has(key))continue;seen.add(key);
    const analysis=evaluateChoices(world,forecast,goal);
    if(!analysis.reachable)continue;
    const audit=counterfactualAudit(world,forecast,goal,alternative);
    const already=scoreGoal(world,goal).met;
    const previous=previousGoal&&JSON.stringify(previousGoal.conditions)===key;
    const choices=analysis.bestActions.length;
    const rank=(audit.strict?100:audit.relevant?45:0)+(choices===1?30:choices===2?22:choices===3?8:0)+(already?0:12)+(goal.conditions.length>1?4:0)-(previous?20:0);
    if(rank>bestRank){bestRank=rank;best={goal,analysis,memoryRelevant:audit.relevant,strictMemoryRelevant:audit.strict,audit};}
    if(rank>=140)break;
  }
  if(!best&&forecast.length>1){
    const shorter=chooseGoal(world,forecast.slice(0,-1),seedNumber(seed)^0x791a,{level,previousGoal,counterfactualCard});
    return {...shorter,shortened:true,requestedHorizon:forecast.length};
  }
  if(!best){
    // At a one-pulse horizon the true current card is known. An exact future
    // state produced by a legal intervention is necessarily attainable.
    const action=ACTIONS.find(a=>legalAction(world,a)&&a!==HOLD)??HOLD;
    const reached=stepWorld(world,action,forecast[0].cards[0],forecast[0].modifier).world;
    const goal={conditions:reached.map((value,node)=>({node,op:'eq',value})),horizon:1};
    const analysis=evaluateChoices(world,forecast,goal);
    best={goal,analysis,memoryRelevant:false,strictMemoryRelevant:false,audit:null,recovery:true};
  }
  return best;
}
