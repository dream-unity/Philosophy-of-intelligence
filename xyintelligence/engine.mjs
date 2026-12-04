/**
 * Xytelligence: a continuous, conserved-flow planning world.
 * One action and one remembered relation execute per pulse. The result is the
 * next pulse's starting world; there are no separate study or solution boards.
 */
export const ENGINE_VERSION = 3;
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
  { id: 1, name: 'Flow', description: 'Observe three changing links and recall their order.' },
  { id: 2, name: 'Chains', description: 'Ordered routes, larger transfers, and competing stages.' },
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
  if(!card)return 'none';
  if(card.kind==='programme')return JSON.stringify(card.stages.map(cardFingerprint));
  return JSON.stringify([card.kind,card.from,card.to,['relay','split'].includes(card.kind)?card.via:null,card.kind==='split'?1:card.amount,['gate','switch'].includes(card.kind)?card.gate?.node:null,['gate','switch'].includes(card.kind)?card.gate?.threshold:null]);
}
function rawForecastCards(seed,index,level=1) {
  level=clamp(Math.round(level)||1,1,4);
  const random=rng(mix(seed,index,0x13579));
  const [a,b,c,d]=shuffled([0,1,2,3],random);
  const make=(kind,from,to,via,amount=1,controller=d)=>({kind,from,to,via,amount,gate:{node:controller,threshold:2}});
  // The first change alters a source or controller used by the second.
  // Their two public orders share a last frame, so that frame cannot identify
  // which temporal programme was observed.
  const first=make('transfer',a,b,c,level>=2&&random()<.55?2:1,d);
  let second;
  if(level>=3&&random()<.72)second=make(random()<.5?'gate':'switch',c,d,a,1,b);
  else second=make('transfer',b,c,d,level>=2?2:1,a);
  let last;
  if(level===4){
    const kinds=['relay','feedback','split'];
    last=make(kinds[Math.floor(random()*kinds.length)],c,a,d,1,b);
  }else if(level===3&&random()<.4)last=make('feedback',d,a,c,1,b);
  else if(level>=2&&random()<.35)last=make('relay',c,a,d,1,b);
  else last=make('transfer',c,d,a,1,b);
  const stages=[first,second,last].map((stage,j)=>({...stage,id:`${index}:stage:${j}`,index:j}));
  return [
    {kind:'programme',id:`${index}:a`,index,stages},
    {kind:'programme',id:`${index}:b`,index,stages:[stages[1],stages[0],stages[2]]},
  ];
}
/** Public set: the first two changes may occur in either order; the last is fixed. */
export function forecastCards(seed,index,level=1) {
  return rawForecastCards(seed,index,level).map(copy);
}
/** Stable actual programme; consecutive observed programmes differ. */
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
  return type==='reverse'?'Reverse the remembered order and every arrow':type==='double'?'Double each remembered transfer':'Use the remembered order and arrows';
}
export function describeStage(card) {
  if(!card)return 'No flow.';
  const unit=`${card.amount} ${card.amount===1?'unit':'units'}`;
  const edge=`${name(card.from)} gives ${name(card.to)} ${unit}`;
  if(card.kind==='relay')return `${name(card.from)} gives ${name(card.via)} ${unit}; then ${name(card.via)} gives ${name(card.to)} ${unit}.`;
  if(card.kind==='gate')return `${edge}, only if ${name(card.gate.node)} has at least ${card.gate.threshold}.`;
  if(card.kind==='switch')return `${edge}. If ${name(card.gate.node)} has at least ${card.gate.threshold}, reverse it.`;
  if(card.kind==='feedback')return `${edge}; if ${name(card.to)} then has 3 or more, it gives 1 back.`;
  if(card.kind==='split')return `${name(card.from)} gives ${name(card.to)} 1, then gives ${name(card.via)} 1.`;
  return `${edge}.`;
}
export function describeCard(card) {
  if(card?.kind==='programme')return card.stages.map((stage,index)=>`${index+1}. ${describeStage(stage)}`).join(' ');
  return describeStage(card);
}
export function shortCard(card) {
  if(!card)return 'No flow';
  if(card.kind==='programme')return card.stages.map(shortCard).join(' · then ');
  const edge=`${name(card.from)} → ${name(card.to)}`;
  return card.kind==='relay'?`${name(card.from)} → ${name(card.via)} → ${name(card.to)}`:card.kind==='split'?`${name(card.from)} → ${name(card.to)} + ${name(card.via)}`:edge;
}
export function actionLabel(action) {
  return action===HOLD?'Hold':`Send ${name(action)} to ${name((action+1)%4)}`;
}
export function legalAction(world,action) {
  return action===HOLD || (Number.isInteger(action)&&action>=0&&action<4&&world[action]>0&&world[(action+1)%4]<CAPACITY);
}
/** Resolve one visible stage. Structural links remain available when blocked. */
function resolveStage(world,card,modifier={type:'normal'}) {
  const next=[...world],flows=[],links=[],events=[];
  if(!card)return {world:next,flows,links,events};
  const type=typeof modifier==='string'?modifier:modifier?.type;
  const reverse=type==='reverse',factor=type==='double'?2:1;
  let from=reverse?card.to:card.from,to=reverse?card.from:card.to;
  const switched=card.kind==='switch'&&next[card.gate.node]>=card.gate.threshold;
  if(switched)[from,to]=[to,from];
  const enabled=card.kind!=='gate'||next[card.gate.node]>=card.gate.threshold;
  const controller=['gate','switch'].includes(card.kind)?card.gate.node:undefined;
  const quantity=(card.amount||1)*factor;
  const transfer=(source,target,requested,kind,condition=true,control=controller,threshold=card.gate?.threshold)=>{
    const allowed=enabled&&condition;
    const actual=allowed?Math.max(0,Math.min(requested,next[source],CAPACITY-next[target])):0;
    const blockedReason=!allowed?'condition':next[source]===0?'empty':next[target]===CAPACITY?'full':null;
    const link={from:source,to:target,amount:requested,actual,open:actual>0,enabled:allowed,kind,order:links.length+1,switched,blockedReason};
    if(control!==undefined){link.controller=control;link.threshold=threshold;link.condition=card.kind==='switch'?'reverses':'at least';}
    links.push(link);
    if(actual){next[source]-=actual;next[target]+=actual;flows.push({from:source,to:target,amount:actual,kind});}
  };
  if(card.kind==='relay'){
    transfer(from,card.via,quantity,'relation');transfer(card.via,to,quantity,'relay');
  }else if(card.kind==='split'){
    if(reverse){transfer(card.to,card.from,factor,'relation');transfer(card.via,card.from,factor,'split');}
    else{transfer(card.from,card.to,factor,'relation');transfer(card.from,card.via,factor,'split');}
  }else{
    transfer(from,to,quantity,'relation');
    if(card.kind==='feedback')transfer(to,from,factor,'feedback',next[to]>=3,to,3);
  }
  if(!enabled)events.push(`${name(card.gate.node)} was below ${card.gate.threshold}; the gate stayed closed.`);
  for(const flow of flows)events.push(`${name(flow.from)} moved ${flow.amount} to ${name(flow.to)}${flow.kind==='feedback'?' in feedback':''}.`);
  if(enabled&&!flows.length)events.push('No charge moved: the source was empty or its destination was full.');
  return {world:next,flows,links,events};
}
export function stageLinks(world,card,modifier={type:'normal'}) {
  if(!isValidWorld(world))throw new Error('Invalid stage world.');
  if(card?.kind==='programme')return applyProgramme(world,card,modifier).stages.flatMap(stage=>stage.links);
  return resolveStage(world,card,modifier).links;
}
/** Apply an ordered programme with no player intervention. */
export function applyProgramme(world,programme,modifier={type:'normal'}) {
  if(!isValidWorld(world))throw new Error('A world must contain six units across four reservoirs, each between zero and four.');
  const type=typeof modifier==='string'?modifier:modifier?.type;
  const ordered=programme?.kind==='programme'?[...programme.stages]:programme?[programme]:[];
  if(type==='reverse')ordered.reverse();
  let next=[...world];const flows=[],events=[],stages=[];
  for(const [index,card] of ordered.entries()){
    const before=[...next],result=resolveStage(next,card,modifier);next=result.world;
    const stage={index,card,before,after:[...next],flows:result.flows,links:result.links,events:result.events};
    stages.push(stage);flows.push(...result.flows);events.push(...result.events);
  }
  return {world:next,before:[...world],afterIntervention:[...world],events,flows,stages,action:HOLD,moved:0,valid:true};
}
/** One intervention, followed by the remembered ordered programme. */
export function stepWorld(world,action,programme,modifier={type:'normal'}) {
  if(!isValidWorld(world))throw new Error('A world must contain six units across four reservoirs, each between zero and four.');
  const before=[...world],next=[...world],flows=[],events=[];
  const valid=legalAction(next,action);let moved=0;
  if(action===HOLD)events.push('You held. The remembered programme still runs.');
  else if(!valid)events.push('That send was blocked at the pulse: its source was empty or its neighbor was full.');
  else {next[action]--;next[(action+1)%4]++;moved=1;flows.push({from:action,to:(action+1)%4,amount:1,kind:'action'});events.push(`You sent 1 from ${name(action)} to ${name((action+1)%4)}.`);}
  const afterIntervention=[...next],echo=applyProgramme(next,programme,modifier);
  return {world:echo.world,before,afterIntervention,events:[...events,...echo.events],flows:[...flows,...echo.flows],stages:echo.stages,action,moved,valid};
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
/** Normalize shared programme identities before exact contingent search. */
function validateForecast(forecast) {
  if(!Array.isArray(forecast)||!forecast.length||forecast.length>6)throw new Error('A forecast needs one to six pulses.');
  const identities=new Map(),occurrences=[];
  const make=(values,id,revealAt,index,role)=>{
    if(values===undefined&&role==='live')return null;
    if(!Array.isArray(values)||!values.length||values.length>2)throw new Error('A forecast occurrence needs one or two programmes.');
    if(index===0&&values.length!==1)throw new Error(role==='echo'?'The current remembered relation must be definite.':'Resolve the current live programme before grading.');
    if(!Number.isInteger(revealAt)||revealAt<0||revealAt>index)throw new Error('A future programme must be observed no later than its action.');
    const key=id===undefined?`${role}:${index}`:`programme:${id}`;
    const occurrence={cards:values,key,revealAt,index,role};occurrences.push(occurrence);
    if(values.length===2){
      const fingerprints=values.map(cardFingerprint);
      let identity=identities.get(key);
      if(!identity){identity={key,fingerprints,revealAt,fixed:-1};identities.set(key,identity);}
      else{
        if(!fingerprints.every(f=>identity.fingerprints.includes(f))||!identity.fingerprints.every(f=>fingerprints.includes(f)))throw new Error('A shared programme identity must use the same public alternatives.');
        identity.revealAt=Math.min(identity.revealAt,revealAt);
      }
      occurrence.identity=identity;
      occurrence.mapping=fingerprints.map(f=>identity.fingerprints.indexOf(f));
    }
    return occurrence;
  };
  const slots=forecast.map((slot,index)=>({
    live:make(slot.liveCards,slot.liveId,index,index,'live'),
    echo:make(slot.cards,slot.echoId??slot.sourceIndex,slot.cards?.length===2?Number(slot.revealAt??index):0,index,'echo'),
    modifier:slot.modifier||{type:'normal'},
  }));
  const groups=[...identities.values()];groups.forEach((group,index)=>group.position=index);
  for(const occurrence of occurrences){
    if(occurrence.cards.length!==1)continue;
    const identity=identities.get(occurrence.key);
    if(!identity)continue;
    const match=identity.fingerprints.indexOf(cardFingerprint(occurrence.cards[0]));
    // A current live singleton may be only the unexecuted suffix. It does not
    // redefine a full programme; known echo occurrences carry the full one.
    if(match>=0){
      if(identity.fixed>=0&&identity.fixed!==match)throw new Error('Conflicting known programme identities.');
      identity.fixed=match;
    }
  }
  if(groups.some(group=>group.fixed<0&&group.revealAt===0))throw new Error('Resolve relations announced now before grading the current action.');
  return {slots,groups};
}
/**
 * Each future step first applies its live programme, then permits the one
 * intervention, then applies the n-back echo. A shared programme identity has
 * one branch: it cannot take one order live and another order when echoed.
 * Unknown orders branch before the future action, after their live observation.
 */
const planningContexts=new WeakMap();
function planningContext(forecast) {
  let context=planningContexts.get(forecast);
  if(!context){context={...validateForecast(forecast),transitions:new Map(),liveTransitions:new Map()};planningContexts.set(forecast,context);}
  return context;
}
function planner(world,forecast,goal) {
  const {slots,groups,transitions,liveTransitions}=planningContext(forecast);
  const initialChoices=groups.map(group=>group.fixed);
  const memo=new Map();
  const resolve=(occurrence,choices)=>{
    if(!occurrence)return null;
    if(occurrence.cards.length===1)return occurrence.cards[0];
    const selected=choices[occurrence.identity.position];
    if(selected<0)throw new Error('An unobserved programme reached an action.');
    return occurrence.cards[occurrence.mapping.indexOf(selected)];
  };
  const beforeAction=(state,index,choices)=>{
    const live=resolve(slots[index].live,choices);
    if(!live)return state;
    const key=`${state.join('')}:${index}:${choices.join(',')}`;
    if(!liveTransitions.has(key))liveTransitions.set(key,applyProgramme(state,live).world);
    return liveTransitions.get(key);
  };
  const transition=(decisionWorld,action,index,choices)=>{
    const key=`${decisionWorld.join('')}:${action}:${index}:${choices.join(',')}`;
    if(!transitions.has(key))transitions.set(key,stepWorld(decisionWorld,action,resolve(slots[index].echo,choices),slots[index].modifier).world);
    return transitions.get(key);
  };
  const solve=(state,index,choices)=>{
    if(index===slots.length)return scoreGoal(state,goal).cost*1000;
    const key=`${state.join('')}:${index}:${choices.join(',')}`;
    if(memo.has(key))return memo.get(key);
    const unknown=groups.findIndex(group=>choices[group.position]<0&&group.revealAt<=index);
    let result;
    if(unknown>=0){
      result=-Infinity;
      for(let option=0;option<groups[unknown].fingerprints.length;option++){
        const branch=[...choices];branch[unknown]=option;
        result=Math.max(result,solve(state,index,branch));
      }
    }else{
      const decisionWorld=beforeAction(state,index,choices);
      result=Infinity;
      for(const action of ACTIONS){
        if(!legalAction(decisionWorld,action))continue;
        const after=transition(decisionWorld,action,index,choices);
        result=Math.min(result,scoreGoal(after,goal).cost+solve(after,index+1,choices));
      }
    }
    memo.set(key,result);return result;
  };
  const decisionWorld=beforeAction(world,0,initialChoices);
  const choices=ACTIONS.map(action=>{
    const valid=legalAction(decisionWorld,action);
    const after=valid?transition(decisionWorld,action,0,initialChoices):decisionWorld;
    const cost=valid?scoreGoal(after,goal).cost+solve(after,1,initialChoices):Infinity;
    const terminalCost=Number.isFinite(cost)?Math.floor(cost/1000):Infinity;
    const runningCost=Number.isFinite(cost)?cost%1000:Infinity;
    return {action,cost,terminalCost,runningCost,valid,reachable:terminalCost===0};
  });
  const bestCost=Math.min(...choices.map(choice=>choice.cost));
  const terminalCost=Math.floor(bestCost/1000),runningCost=bestCost%1000;
  return {bestCost,terminalCost,runningCost,bestActions:choices.filter(choice=>choice.valid&&choice.cost===bestCost).map(choice=>choice.action),choices,reachable:terminalCost===0,states:memo.size,decisionWorld:[...decisionWorld]};
}
export function evaluateChoices(world,forecast,goal) {
  if(!isValidWorld(world))throw new Error('Invalid planning world.');
  return planner(world,forecast,goal);
}
function compareAnalyses(actual,alternative) {
  const actualSet=new Set(actual.bestActions),otherSet=new Set(alternative.bestActions);
  const relevant=actual.bestActions.some(a=>!otherSet.has(a))||alternative.bestActions.some(a=>!actualSet.has(a));
  const strict=actual.bestActions.every(a=>!otherSet.has(a));
  return {relevant,strict,actualBest:actual.bestActions,alternativeBest:alternative.bestActions,actualCost:actual.bestCost,alternativeCost:alternative.bestCost};
}
export function counterfactualAudit(world,forecast,goal,alternativeCard) {
  const altered=[{...forecast[0],cards:[alternativeCard]},...forecast.slice(1)];
  return compareAnalyses(evaluateChoices(world,forecast,goal),evaluateChoices(world,altered,goal));
}

/**
 * Generate a future objective from the ACTUAL carried state. Only objectives
 * achievable under every declared future scenario are accepted. Prefer goals
 * whose first move is constrained and changes under a wrong recalled card.
 */
export function chooseGoal(world,forecast,seed,{level=1,previousGoal=null,counterfactualCard=null}={}) {
  const random=rng(seedNumber(seed));
  const remembered=forecast[0].cards[0];
  const alternative=counterfactualCard||(remembered.kind==='programme'?{...remembered,stages:[remembered.stages[1],remembered.stages[0],...remembered.stages.slice(2)]}:{...remembered,from:remembered.to,to:remembered.from});
  const orderedAlternative=remembered.kind==='programme'&&remembered.stages.length>=2?{...remembered,stages:[remembered.stages[1],remembered.stages[0],...remembered.stages.slice(2)]}:alternative;
  const ready=applyProgramme(world,forecast[0].liveCards?.[0]||null).world;
  const orderCanMatter=ACTIONS.some(action=>legalAction(ready,action)&&stepWorld(ready,action,remembered,forecast[0].modifier).world.join(',')!==stepWorld(ready,action,orderedAlternative,forecast[0].modifier).world.join(','));
  const sameAlternative=cardFingerprint(orderedAlternative)===cardFingerprint(alternative);
  const alternativeForecast=[{...forecast[0],cards:[alternative]},...forecast.slice(1)];
  const orderedForecast=sameAlternative?alternativeForecast:[{...forecast[0],cards:[orderedAlternative]},...forecast.slice(1)];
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
    const audit=compareAnalyses(analysis,evaluateChoices(world,alternativeForecast,goal));
    const orderAudit=!orderCanMatter?{relevant:false,strict:false}:sameAlternative?audit:compareAnalyses(analysis,evaluateChoices(world,orderedForecast,goal));
    const already=scoreGoal(world,goal).met;
    const previous=previousGoal&&JSON.stringify(previousGoal.conditions)===key;
    const choices=analysis.bestActions.length;
    const rank=(audit.strict?100:audit.relevant?45:0)+(orderAudit.strict?100:orderAudit.relevant?50:0)+(choices===1?30:choices===2?22:choices===3?8:0)+(already?0:12)+(goal.conditions.length>1?4:0)-(previous?20:0);
    if(rank>bestRank){bestRank=rank;best={goal,analysis,memoryRelevant:audit.relevant,strictMemoryRelevant:audit.strict,audit,orderRelevant:orderAudit.relevant,strictOrderRelevant:orderAudit.strict,orderAudit};}
    if(rank>=(orderCanMatter?240:140))break;
  }
  if(!best&&forecast.length>1){
    const shorter=chooseGoal(world,forecast.slice(0,-1),seedNumber(seed)^0x791a,{level,previousGoal,counterfactualCard});
    return {...shorter,shortened:true,requestedHorizon:forecast.length};
  }
  if(!best){
    // At a one-pulse horizon the true current card is known. An exact future
    // state produced by a legal intervention is necessarily attainable.
    const decisionWorld=applyProgramme(world,forecast[0].liveCards?.[0]||null).world;
    const action=ACTIONS.find(a=>legalAction(decisionWorld,a)&&a!==HOLD)??HOLD;
    const reached=stepWorld(decisionWorld,action,forecast[0].cards[0],forecast[0].modifier).world;
    const goal={conditions:reached.map((value,node)=>({node,op:'eq',value})),horizon:1};
    const analysis=evaluateChoices(world,forecast,goal);
    best={goal,analysis,memoryRelevant:false,strictMemoryRelevant:false,audit:null,recovery:true};
  }
  return best;
}
