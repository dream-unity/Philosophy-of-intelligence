/** A conserved, continuously coupled relational field. All physics uses normalized time. */
export const ENGINE_VERSION = 4;
export const FIELD_STEPS = 120;
export const CAPACITY = 4;
export const TOTAL_CHARGE = 6;
export const HOLD = -1;
export const GOAL_TOLERANCE = 0.05;
export const ACTION_TOLERANCE = 0.05;
export const ACTIONS = Object.freeze([0, 1, 2, 3, HOLD]);
export const NODE_STYLES = Object.freeze([
  { id: 0, name: 'Sun', color: '#b48a45', symbol: '☼' },
  { id: 1, name: 'Moon', color: '#8585ac', symbol: '☾' },
  { id: 2, name: 'Leaf', color: '#698b73', symbol: '❧' },
  { id: 3, name: 'Wave', color: '#618b9b', symbol: '≈' },
].map(Object.freeze));
export const LEVELS = Object.freeze([
  { id: 1, name: 'Flow', description: 'Three coupled routes continuously exchange influence.' },
  { id: 2, name: 'Chains', description: 'Overlapping routes strengthen, weaken, and reverse.' },
  { id: 3, name: 'Conditions', description: 'A changing reservoir continuously opens or reverses another route.' },
  { id: 4, name: 'Feedback', description: 'Conditional routes and feedback reshape the whole field.' },
].map(Object.freeze));
const EPS = 1e-8;
const PAIRS = Object.freeze([[0,1],[0,2],[0,3],[1,2],[1,3],[2,3]].map(Object.freeze));
const name = node => NODE_STYLES[node]?.name ?? '?';
const clamp = (n, low, high) => Math.max(low, Math.min(high, n));
const smooth = n => { const t=clamp(n,0,1); return t*t*(3-2*t); };
const copy = value => JSON.parse(JSON.stringify(value));
const numberLabel = n => Number(Number(n).toFixed(2)).toString();

export function seedNumber(seed) {
  if (typeof seed === 'number' && Number.isFinite(seed)) return seed >>> 0;
  let value = 2166136261;
  for (const c of String(seed ?? 0)) value = Math.imul(value ^ c.charCodeAt(0), 16777619);
  return value >>> 0;
}
function mix(seed,index,salt=0) {
  let x=(seedNumber(seed)^Math.imul(index+1009,0x9e3779b9)^salt)>>>0;
  x=Math.imul(x^(x>>>16),0x85ebca6b);x=Math.imul(x^(x>>>13),0xc2b2ae35);
  return (x^(x>>>16))>>>0;
}
function rng(seed) {
  let value=seedNumber(seed);
  return ()=>{value=(value+0x6d2b79f5)>>>0;let n=Math.imul(value^(value>>>15),value|1);n^=n+Math.imul(n^(n>>>7),n|61);return ((n^(n>>>14))>>>0)/4294967296;};
}
function shuffled(values,random) {
  const result=[...values];for(let i=result.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[result[i],result[j]]=[result[j],result[i]];}return result;
}
const START_WORLDS=[];
for(let a=1;a<=3;a++)for(let b=1;b<=3;b++)for(let c=1;c<=3;c++){const d=TOTAL_CHARGE-a-b-c;if(d>=1&&d<=3)START_WORLDS.push([a,b,c,d]);}
export function isValidWorld(world) {
  return Array.isArray(world)&&world.length===4&&world.every(x=>Number.isFinite(x)&&x>=-EPS&&x<=CAPACITY+EPS)&&Math.abs(world.reduce((a,b)=>a+b,0)-TOTAL_CHARGE)<EPS;
}
export function initialWorld(seed=1) {return [...START_WORLDS[mix(seed,0,0x345b)%START_WORLDS.length]];}
export function cardFingerprint(card) {
  if(!card)return 'none';
  if(card.kind==='field')return JSON.stringify([card.channels,card.knots]);
  if(card.kind==='programme')return JSON.stringify(card.stages.map(cardFingerprint));
  return JSON.stringify([card.kind,card.from,card.to,card.via,card.amount,card.gate]);
}
const pairIndex=(a,b)=>PAIRS.findIndex(([x,y])=>x===Math.min(a,b)&&y===Math.max(a,b));
const direction=(a,b)=>a<b?1:-1;
const fieldPairsCache=new Map();
function boundaryRates(seed,index) {
  const random=rng(mix(seed,index,0x5f31a));
  return PAIRS.map(()=>Number(((random()<.5?-1:1)*(.42+random()*.32)).toFixed(1)));
}
const controlEnvelope=progress=>progress<=0||progress>=1?0:Math.sin(Math.PI*progress)**2;
function rawForecastCards(seed,index,level=1) {
  level=clamp(Math.round(level)||1,1,4);
  const key=`${seedNumber(seed)}:${index}:${level}`;
  if(fieldPairsCache.has(key))return fieldPairsCache.get(key);
  const random=rng(mix(seed,index,0x13579));
  const [a,b,c,d]=shuffled([0,1,2,3],random);
  const first=pairIndex(a,b),second=pairIndex(b,c),third=pairIndex(c,a);
  const order=[first,second,third,...shuffled([0,1,2,3,4,5].filter(i=>![first,second,third].includes(i)),random)];
  const active=new Set(order.slice(0,Math.min(6,level+2)));
  const channels=PAIRS.map(([x,y],i)=>({id:`${x}-${y}`,a:x,b:y,kind:'flow'}));
  const signs=PAIRS.map(()=>random()<0.5?-1:1);
  signs[first]=direction(a,b);signs[second]=direction(b,c);signs[third]=direction(c,a);
  const opening=boundaryRates(seed,index),closing=boundaryRates(seed,index+1);
  const interior=PAIRS.map((_,i)=>signs[i]*(active.has(i)?0.72+random()*.4:.12+random()*.12));
  const one=interior.map((r,i)=>r*(active.has(i)?0.65+random()*0.6:0.8));
  const two=interior.map((r,i)=>r*(active.has(i)?0.65+random()*0.6:0.8));
  one[first]=signs[first]*(3.4+random()*0.6);one[second]=signs[second]*0.45;
  two[first]=signs[first]*0.45;two[second]=signs[second]*(3.4+random()*0.6);
  one[third]=signs[third]*0.9;two[third]=signs[third]*1.5;
  if(level>=2){const changing=order[3];one[changing]=signs[changing]*1.7;two[changing]=-signs[changing]*1.7;channels[changing].kind='reversal';}
  if(level>=3){
    const gated=order[2],switched=order[4];
    const outside=i=>[0,1,2,3].filter(n=>n!==channels[i].a&&n!==channels[i].b);
    const primaryKind=random()<.5?'gate':'switch';
    Object.assign(channels[gated],{kind:primaryKind,controller:outside(gated)[0],threshold:1.5,width:0.55});
    if(random()<.55)Object.assign(channels[switched],{kind:primaryKind==='gate'?'switch':'gate',controller:outside(switched)[1],threshold:1.5,width:0.65});
    one[gated]*=1.5;two[gated]*=1.5;
  }
  if(level>=4&&random()<.7){
    const feedback=order[5];
    Object.assign(channels[feedback],{kind:'feedback',controller:channels[feedback].b,threshold:1.75,width:0.75});
    one[feedback]=1.9;two[feedback]=2.3;
  }
  const families=[...new Set(channels.map(channel=>channel.kind))];
  const make=(left,right,variant)=>({kind:'field',id:`${index}:${variant}`,index,level,channels:copy(channels),families:[...families],
    knots:[{at:0,rates:[...opening]},{at:.26,rates:left.map(r=>Number(r.toFixed(1)))},{at:.74,rates:right.map(r=>Number(r.toFixed(1)))},{at:1,rates:[...closing]}]});
  const pair=[make(one,two,'a'),make(two,one,'b')];
  if(fieldPairsCache.size>512)fieldPairsCache.delete(fieldPairsCache.keys().next().value);
  fieldPairsCache.set(key,pair);return pair;
}
export function forecastCards(seed,index,level=1) {return rawForecastCards(seed,Math.trunc(Number(index)||0),level).map(copy);}
export function cardAt(seed,index,level=1) {
  index=Math.trunc(Number(index)||0);
  return copy(rawForecastCards(seed,index,level)[mix(seed,index,0xab127)&1]);
}
export function modifierAt(seed,index,level=1) {
  const value=mix(seed,index,0x539a)%10;
  return {type:level>=2&&value<2?'double':value<5?'reverse':'normal'};
}
export function describeModifier(modifier={type:'normal'}) {
  const type=typeof modifier==='string'?modifier:modifier?.type;
  return type==='reverse'?'Replay backward and reverse every flow':type==='double'?'Replay at double strength':'Replay the remembered transformation';
}
function describeConfiguration(field,knot) {
  if(!field?.channels||!knot)return 'No field';
  return field.channels.map((channel,i)=>({channel,rate:knot.rates[i]})).sort((a,b)=>Math.abs(b.rate)-Math.abs(a.rate)).slice(0,3).map(({channel,rate})=>`${name(rate>=0?channel.a:channel.b)} to ${name(rate>=0?channel.b:channel.a)}`).join(', ');
}
export function describeStage(card) {
  if(card?.kind==='field')return describeCard(card);
  if(!card)return 'No flow.';
  const edge=`${name(card.from)} gives ${name(card.to)} ${card.amount||1} unit${card.amount===1?'':'s'}`;
  if(card.kind==='gate')return `${edge}, only if ${name(card.gate.node)} has at least ${card.gate.threshold}.`;
  if(card.kind==='switch')return `${edge}. If ${name(card.gate.node)} has at least ${card.gate.threshold}, reverse it.`;
  if(card.kind==='relay')return `${name(card.from)} gives ${name(card.via)} ${card.amount||1}; then ${name(card.via)} gives ${name(card.to)} ${card.amount||1}.`;
  if(card.kind==='feedback')return `${edge}; if its receiver has 3 or more, it gives 1 back.`;
  if(card.kind==='split')return `${name(card.from)} gives ${name(card.to)} 1, then gives ${name(card.via)} 1.`;
  return `${edge}.`;
}
export function describeCard(card) {
  if(card?.kind==='programme')return card.stages.map(describeStage).join(' Then ');
  if(card?.kind!=='field')return describeStage(card);
  const controls=card.channels.filter(c=>c.controller!==undefined).map(c=>`${name(c.controller)} ${c.kind==='gate'?'opens':c.kind==='feedback'?'regulates':'reverses'} ${name(c.a)}–${name(c.b)} around ${numberLabel(c.threshold)}.`).join(' ');
  return `First strongest: ${describeConfiguration(card,card.knots[1])}. Then strongest: ${describeConfiguration(card,card.knots[2])}. ${controls}`.trim();
}
/** The public alternatives are unordered here; the actual interior order is never disclosed. */
export function describeForecast(cards) {
  const field=Array.isArray(cards)?cards[0]:cards;
  if(field?.kind!=='field')return (Array.isArray(cards)?cards:[cards]).map(describeCard).join(' Or ');
  const alternatives=[describeConfiguration(field,field.knots[1]),describeConfiguration(field,field.knots[2])].sort();
  const controls=field.channels.filter(c=>c.controller!==undefined).map(c=>`${name(c.controller)} controls ${name(c.a)}–${name(c.b)}`).join('; ');
  return `Two possible orders: [${alternatives[0]}] and [${alternatives[1]}]. ${controls}`.trim();
}
/** Complete public numerical envelope; ordering labels are canonical, not actual. */
export function describeForecastDetails(cards,{ordered=false}={}) {
  const field=Array.isArray(cards)?cards[0]:cards;
  if(field?.kind!=='field')return [{label:'Relationship',text:describeForecast(cards)}];
  const format=knot=>field.channels.map((c,i)=>`${name(c.a)}–${name(c.b)} ${knot.rates[i]>=0?'+':''}${numberLabel(knot.rates[i])}`).join('; ');
  const interior=[field.knots[1],field.knots[2]].map(knot=>({rates:knot.rates,text:format(knot)}));
  if(!ordered)interior.sort((a,b)=>a.text.localeCompare(b.text));
  const rows=[
    {label:'How to read',text:'A positive strength flows from the first name to the second; a negative strength flows back. All six routes act together.'},
    {label:'Opening',text:format(field.knots[0])},
    {label:ordered?'Early pattern':'Interior A',text:interior[0].text},
    {label:ordered?'Late pattern':'Interior B',text:interior[1].text},
    {label:'Closing',text:format(field.knots.at(-1))},
    {label:'Timing',text:ordered?'The remembered early pattern occurs at 26% and the late pattern at 74%. Strengths blend smoothly between opening, early pattern, late pattern, and closing.': 'Either A then B, or B then A. The first interior configuration is reached 26% through the trial; the second at 74%. Strengths blend smoothly throughout. The opening and closing are shared by both possibilities.'},
  ];
  for(const c of field.channels){
    if(c.controller===undefined)continue;
    const low=numberLabel(c.threshold-c.width),high=numberLabel(c.threshold+c.width),route=`${name(c.a)}–${name(c.b)}`;
    rows.push({label:`${name(c.controller)} controls ${route}`,text:c.kind==='gate'?`The route opens smoothly as ${name(c.controller)} rises from ${low} to ${high}.`:`The route changes smoothly from its shown direction to the opposite as ${name(c.controller)} rises from ${low} to ${high}; it is neutral at ${numberLabel(c.threshold)}.${c.kind==='feedback'?' The receiver therefore regulates its own inflow.':''}`});
  }
  rows.push({label:'Flow rule',text:'At each instant, actual flow is signed strength × source charge × free destination space ÷ 12, in units per trial. Empty sources and full destinations slow their routes naturally. Controller influence follows sin²(π × trial progress): zero at both boundaries and full halfway through. Each rise or fall between listed strengths uses smoothstep, 3t² − 2t³.'});
  return rows;
}
export const forecastDescription=describeForecastDetails;
export function describeFieldSample(sample) {
  if(!sample?.links?.length)return 'The field is waiting.';
  return [...sample.links].sort((a,b)=>Math.abs(b.flux)-Math.abs(a.flux)).slice(0,2).map(link=>`${name(link.flux>=0?link.a:link.b)} feeds ${name(link.flux>=0?link.b:link.a)}`).join('; ')+'.';
}
export const fieldDescription=describeFieldSample;
export function shortCard(card) {return card?.kind==='field'?`Evolving ${LEVELS[(card.level||1)-1].name.toLowerCase()} field`:describeStage(card);}
export function actionLabel(action) {return action===HOLD?'Hold':`Send ${name(action)} to ${name((action+1)%4)}`;}
export function legalAction(world,action) {
  return action===HOLD||(Number.isInteger(action)&&action>=0&&action<4&&world[action]>EPS&&world[(action+1)%4]<CAPACITY-EPS);
}

function ratesAt(field,progress,type='normal',out=new Float64Array(6)) {
  const p=clamp(type==='reverse'?1-progress:progress,0,1),knots=field.knots;
  const endpoint=p<=0?knots[0]:p>=1?knots.at(-1):null;
  if(endpoint){const scale=type==='reverse'?-1:type==='double'?2:1;for(let i=0;i<6;i++)out[i]=endpoint.rates[i]*scale;return out;}
  let j=0;while(j<knots.length-2&&p>knots[j+1].at)j++;
  const left=knots[j],right=knots[j+1],t=smooth((p-left.at)/(right.at-left.at));
  const scale=type==='reverse'?-1:type==='double'?2:1;
  for(let i=0;i<6;i++)out[i]=(left.rates[i]+(right.rates[i]-left.rates[i])*t)*scale;
  return out;
}
const compiledFields=new Map();
const compiledObjects=new WeakMap();
const CONTROL_ENVELOPES=Float64Array.from({length:FIELD_STEPS},(_,i)=>controlEnvelope((i+.5)/FIELD_STEPS));
function compiled(field,modifier={type:'normal'}) {
  const type=typeof modifier==='string'?modifier:modifier?.type||'normal';
  let variants=compiledObjects.get(field);
  if(variants?.has(type))return variants.get(type);
  if(!variants){variants=new Map();compiledObjects.set(field,variants);}
  const key=`${type}:${cardFingerprint(field)}`;
  let data=compiledFields.get(key);
  if(!data){
    const coefficients=new Float64Array(FIELD_STEPS*6);
    for(let i=0;i<FIELD_STEPS;i++)ratesAt(field,(i+.5)/FIELD_STEPS,type,coefficients.subarray(i*6,i*6+6));
    let bounded=true;
    for(let step=0;step<FIELD_STEPS;step++){
      const incident=[0,0,0,0];
      for(let i=0;i<6;i++){const c=field.channels[i],r=Math.abs(coefficients[step*6+i]);incident[c.a]+=r;incident[c.b]+=r;}
      if(incident.some(rate=>rate>FIELD_STEPS*1.5))bounded=false;
    }
    data={channels:field.channels,coefficients,type,bounded};
    if(compiledFields.size>768)compiledFields.delete(compiledFields.keys().next().value);
    compiledFields.set(key,data);
  }
  variants.set(type,data);return data;
}
function gainFor(world,channel) {
  if(channel.controller===undefined)return 1;
  const opening=smooth((world[channel.controller]-channel.threshold+(channel.width||.6))/(2*(channel.width||.6)));
  return channel.kind==='gate'?opening:1-2*opening;
}
/** Sample the same simultaneous fluxes used by the fixed-step integrator. */
function fluxes(world,channels,rates,offset,flux,strength,gains,velocity,controlAmount=1,outgoing=new Float64Array(4),incoming=new Float64Array(4)) {
  outgoing.fill(0);incoming.fill(0);
  for(let i=0;i<6;i++){
    const c=channels[i],gain=1+controlAmount*(gainFor(world,c)-1),s=rates[offset+i]*gain;
    gains[i]=gain;strength[i]=s;
    const source=s>=0?c.a:c.b,target=s>=0?c.b:c.a;
    // Availability changes the rate before a reservoir becomes empty or full.
    // Overlapping transfers therefore do not commute even away from saturation.
    const f=s*Math.max(0,world[source])*Math.max(0,CAPACITY-world[target])/12;
    flux[i]=f;outgoing[source]+=Math.abs(f);incoming[target]+=Math.abs(f);
  }
  velocity.fill(0);
  for(let i=0;i<6;i++){
    const c=channels[i],source=flux[i]>=0?c.a:c.b,target=flux[i]>=0?c.b:c.a;
    const scale=Math.min(1,outgoing[source]>0?Math.max(0,world[source])*FIELD_STEPS/outgoing[source]:1,incoming[target]>0?Math.max(0,CAPACITY-world[target])*FIELD_STEPS/incoming[target]:1);
    flux[i]*=scale;velocity[c.a]-=flux[i];velocity[c.b]+=flux[i];
  }
}
export function sampleField(world,programme,progress=0,modifier={type:'normal'}) {
  if(!isValidWorld(world))throw new Error('Invalid field world.');
  const p=clamp(Number(progress)||0,0,1);
  if(programme?.kind!=='field')return {progress:p,links:[],velocity:[0,0,0,0]};
  const type=typeof modifier==='string'?modifier:modifier?.type||'normal';
  const rates=ratesAt(programme,p,type),flux=new Float64Array(6),strength=new Float64Array(6),gains=new Float64Array(6),velocity=new Float64Array(4);
  const controlAmount=controlEnvelope(p);
  fluxes(world,programme.channels,rates,0,flux,strength,gains,velocity,controlAmount);
  return {progress:p,links:programme.channels.map((channel,i)=>({...channel,
    signedStrength:strength[i],baseStrength:rates[i],flux:flux[i],
    gate:channel.kind==='gate'?gains[i]:Math.abs(gains[i]),controlStrength:gains[i],controlAmount:channel.controller===undefined?0:controlAmount,
    from:strength[i]>=0?channel.a:channel.b,to:strength[i]>=0?channel.b:channel.a,
    open:Math.abs(flux[i])>EPS,enabled:Math.abs(gains[i])>EPS,
  })),velocity:Array.from(velocity)};
}
function integrateField(world,programme,fromStep,toStep,modifier,collect) {
  const next=[...world],first=clamp(Math.trunc(fromStep)||0,0,FIELD_STEPS),last=clamp(Math.trunc(toStep)||0,first,FIELD_STEPS);
  if(programme?.kind!=='field'||first===last)return {world:next,flows:[],events:[]};
  const data=compiled(programme,modifier),flux=new Float64Array(6),strength=new Float64Array(6),gains=new Float64Array(6),velocity=new Float64Array(4),outgoing=new Float64Array(4),incoming=new Float64Array(4),totals=collect?new Float64Array(12):null;
  for(let step=first;step<last;step++){
    if(data.bounded){
      velocity.fill(0);
      const envelope=CONTROL_ENVELOPES[step],offset=step*6;
      for(let i=0;i<6;i++){
        const c=data.channels[i],gain=1+envelope*(gainFor(next,c)-1),strengthNow=data.coefficients[offset+i]*gain;
        const source=strengthNow>=0?c.a:c.b,target=strengthNow>=0?c.b:c.a;
        const value=strengthNow*Math.max(0,next[source])*Math.max(0,CAPACITY-next[target])/12;
        velocity[c.a]-=value;velocity[c.b]+=value;
        if(totals)totals[i*2+(value<0?1:0)]+=Math.abs(value)/FIELD_STEPS;
      }
    }else{
      fluxes(next,data.channels,data.coefficients,step*6,flux,strength,gains,velocity,CONTROL_ENVELOPES[step],outgoing,incoming);
      if(totals)for(let i=0;i<6;i++)totals[i*2+(flux[i]<0?1:0)]+=Math.abs(flux[i])/FIELD_STEPS;
    }
    for(let node=0;node<4;node++)next[node]+=velocity[node]/FIELD_STEPS;
  }
  const flows=[];
  if(totals)for(let i=0;i<6;i++)for(let reverse=0;reverse<2;reverse++){
    const amount=totals[i*2+reverse];if(amount<=EPS)continue;
    const c=data.channels[i];flows.push({id:c.id,from:reverse?c.b:c.a,to:reverse?c.a:c.b,amount,kind:c.kind,continuous:true});
  }
  return {world:next,flows,events:[]};
}
export function advanceField(world,programme,fromStep=0,toStep=FIELD_STEPS,modifier={type:'normal'}) {
  if(!isValidWorld(world))throw new Error('A world must contain six units across four reservoirs, each between zero and four.');
  return integrateField(world,programme,fromStep,toStep,modifier,true);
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

/** Structural rendering compatibility; live rendering should use sampleField. */
export function stageLinks(world,card,modifier={type:'normal'}) {
  if(!isValidWorld(world))throw new Error('Invalid stage world.');
  if(card?.kind==='field')return sampleField(world,card,(card.startStep||0)/FIELD_STEPS,modifier).links.map(link=>({...link,amount:Math.abs(link.signedStrength),actual:Math.abs(link.flux),order:1}));
  if(card?.kind==='programme')return applyProgramme(world,card,modifier).stages.flatMap(stage=>stage.links);
  return resolveStage(world,card,modifier).links;
}
export function applyProgramme(world,programme,modifier={type:'normal'}) {
  if(!isValidWorld(world))throw new Error('A world must contain six units across four reservoirs, each between zero and four.');
  if(programme?.kind==='field'){
    const result=advanceField(world,programme,programme.startStep||0,FIELD_STEPS,modifier);
    return {...result,before:[...world],afterIntervention:[...world],stages:[],action:HOLD,moved:0,valid:true};
  }
  const type=typeof modifier==='string'?modifier:modifier?.type;
  const ordered=programme?.kind==='programme'?[...programme.stages]:programme?[programme]:[];
  if(type==='reverse')ordered.reverse();
  let next=[...world];const flows=[],events=[],stages=[];
  for(const [index,card] of ordered.entries()){
    const before=[...next],result=resolveStage(next,card,modifier);next=result.world;
    stages.push({index,card,before,after:[...next],flows:result.flows,links:result.links,events:result.events});flows.push(...result.flows);events.push(...result.events);
  }
  return {world:next,before:[...world],afterIntervention:[...world],events,flows,stages,action:HOLD,moved:0,valid:true};
}
function actionWorld(world,action) {
  const next=[...world],valid=legalAction(next,action);
  const moved=valid&&action!==HOLD?Math.min(1,next[action],CAPACITY-next[(action+1)%4]):0;
  if(moved){next[action]-=moved;next[(action+1)%4]+=moved;}
  return {world:next,valid,moved};
}
export function stepWorld(world,action,programme,modifier={type:'normal'}) {
  if(!isValidWorld(world))throw new Error('A world must contain six units across four reservoirs, each between zero and four.');
  const intervention=actionWorld(world,action),afterIntervention=[...intervention.world];
  const echo=applyProgramme(afterIntervention,programme,modifier),events=[];
  if(action===HOLD)events.push('You held. The remembered field still runs.');
  else if(!intervention.valid)events.push('That send was blocked: its source was empty or its neighbour was full.');
  else events.push(`You sent ${numberLabel(intervention.moved)} from ${name(action)} to ${name((action+1)%4)}.`);
  const actionFlow=intervention.moved?[{from:action,to:(action+1)%4,amount:intervention.moved,kind:'action'}]:[];
  return {world:echo.world,before:[...world],afterIntervention,events:[...events,...echo.events],flows:[...actionFlow,...echo.flows],stages:echo.stages,action,moved:intervention.moved,valid:intervention.valid};
}
function fieldWorld(world,field,modifier={type:'normal'}) {
  return field?.kind==='field'?integrateField(world,field,field.startStep||0,FIELD_STEPS,modifier,false).world:applyProgramme(world,field,modifier).world;
}
export function scoreGoal(world,goal) {
  const tolerance=Math.max(0,goal?.tolerance??GOAL_TOLERANCE);let cost=0;
  for(const condition of goal?.conditions||[]){
    const actual=world[condition.node],wanted=condition.value;
    const distance=condition.op==='band'?Math.max(0,condition.low-actual,actual-condition.high):condition.op==='min'?Math.max(0,wanted-actual):condition.op==='max'?Math.max(0,actual-wanted):Math.abs(wanted-actual);
    cost+=Math.max(0,distance-tolerance);
  }
  return {met:cost<=EPS,cost:cost<=EPS?0:cost};
}
export function describeGoal(goal) {
  return (goal?.conditions||[]).map(c=>c.op==='band'?`${name(c.node)} ${numberLabel(c.low)}–${numberLabel(c.high)}`:`${name(c.node)} ${c.op==='min'?'at least':c.op==='max'?'at most':'near'} ${numberLabel(c.value)}`).join(' · ');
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

// Build the physical contingent tree once, then score it against target bands.
// The tree branches only on public possibilities and never reads a hidden future.
const planningContexts=new WeakMap();
function planningContext(forecast) {
  let context=planningContexts.get(forecast);
  if(!context){context={...validateForecast(forecast),graphs:new Map(),leaves:new Map()};planningContexts.set(forecast,context);}
  return context;
}
const stateKey=world=>world.join(',');
const compareCost=(a,b)=>a.terminal<b.terminal-EPS?-1:a.terminal>b.terminal+EPS?1:a.running<b.running-EPS?-1:a.running>b.running+EPS?1:0;
const INF_COST=Object.freeze({terminal:Infinity,running:Infinity});
const NEG_COST=Object.freeze({terminal:-Infinity,running:-Infinity});
function physicalGraph(world,context) {
  const rootKey=stateKey(world);if(context.graphs.has(rootKey))return context.graphs.get(rootKey);
  const {slots,groups}=context,initialChoices=groups.map(group=>group.fixed),nodes=[],memo=new Map();
  const resolve=(occurrence,choices)=>{
    if(!occurrence)return null;
    if(occurrence.cards.length===1)return occurrence.cards[0];
    const selected=choices[occurrence.identity.position];
    if(selected<0)throw new Error('An unobserved programme reached an action.');
    return occurrence.cards[occurrence.mapping.indexOf(selected)];
  };
  const add=node=>{node.id=nodes.length;nodes.push(node);return node;};
  const build=(state,index,choices)=>{
    if(index===slots.length){context.leaves.set(stateKey(state),state);return add({kind:'terminal',state});}
    const key=`${stateKey(state)}:${index}:${choices.join(',')}`;
    if(memo.has(key))return memo.get(key);
    const unknown=groups.findIndex(group=>choices[group.position]<0&&group.revealAt<=index);
    let node;
    if(unknown>=0){
      const children=[];
      for(let option=0;option<groups[unknown].fingerprints.length;option++){
        const branch=[...choices];branch[unknown]=option;children.push(build(state,index,branch));
      }
      node=add({kind:'chance',children});
    }else{
      const ready=fieldWorld(state,resolve(slots[index].live,choices));
      const edges=[];
      for(const action of ACTIONS){
        if(!legalAction(ready,action))continue;
        const after=fieldWorld(actionWorld(ready,action).world,resolve(slots[index].echo,choices),slots[index].modifier);
        edges.push({action,after,child:build(after,index+1,choices)});
      }
      node=add({kind:'decision',ready,edges});
    }
    memo.set(key,node);return node;
  };
  const root=build(world,0,initialChoices),graph={root,nodes,states:memo.size};
  context.graphs.set(rootKey,graph);return graph;
}
function planner(world,forecast,goal) {
  const context=planningContext(forecast),graph=physicalGraph(world,context),values=new Array(graph.nodes.length);
  for(const node of graph.nodes){
    if(node.kind==='terminal')values[node.id]={terminal:scoreGoal(node.state,goal).cost,running:0};
    else if(node.kind==='chance'){
      let worst=NEG_COST;for(const child of node.children){const v=values[child.id];if(compareCost(v,worst)>0)worst=v;}values[node.id]=worst;
    }else{
      let best=INF_COST;
      for(const edge of node.edges){const future=values[edge.child.id],v={terminal:future.terminal,running:scoreGoal(edge.after,goal).cost+future.running};if(compareCost(v,best)<0)best=v;}
      values[node.id]=best;
    }
  }
  const root=graph.root;
  if(root.kind!=='decision')throw new Error('The current field must be observed before choosing.');
  const choices=ACTIONS.map(action=>{
    const edge=root.edges.find(e=>e.action===action);
    if(!edge)return {action,cost:Infinity,terminalCost:Infinity,runningCost:Infinity,valid:false,reachable:false};
    const future=values[edge.child.id],terminalCost=future.terminal,runningCost=scoreGoal(edge.after,goal).cost+future.running;
    return {action,cost:terminalCost*1000+runningCost,terminalCost,runningCost,valid:true,reachable:terminalCost<=EPS};
  });
  const best=values[root.id];
  const terminalLimit=best.terminal<=EPS?EPS:best.terminal+ACTION_TOLERANCE;
  const bestActions=choices.filter(choice=>choice.valid&&choice.terminalCost<=terminalLimit&&choice.runningCost<=best.running+ACTION_TOLERANCE*context.slots.length).map(choice=>choice.action);
  return {bestCost:best.terminal*1000+best.running,terminalCost:best.terminal,runningCost:best.running,bestActions,choices,reachable:best.terminal<=EPS,states:graph.states,decisionWorld:[...root.ready],tolerance:ACTION_TOLERANCE};
}
export function evaluateChoices(world,forecast,goal) {
  if(!isValidWorld(world))throw new Error('Invalid planning world.');return planner(world,forecast,goal);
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
function reversedInterior(field) {
  if(field?.kind==='field')return {...field,knots:[field.knots[0],{...field.knots[1],rates:field.knots[2].rates},{...field.knots[2],rates:field.knots[1].rates},field.knots[3]]};
  if(field?.kind==='programme')return {...field,stages:[...field.stages].reverse()};
  return field?{...field,from:field.to,to:field.from}:null;
}
const band=(node,centre,width=.5)=>{const low=Number(clamp(centre-width/2,0,CAPACITY).toFixed(1)),high=Number(clamp(centre+width/2,0,CAPACITY).toFixed(1));return {node,op:'band',low,high,value:(low+high)/2};};
/** Verified future targets, selected from the actual continuous planning tree. */
export function chooseGoal(world,forecast,seed,{level=1,previousGoal=null,counterfactualCard=null}={}) {
  const random=rng(seedNumber(seed)),context=planningContext(forecast),remembered=forecast[0].cards[0];
  // Construct physical trajectories once. Reusing them for candidate targets
  // avoids hundreds of repeated numerical integrations at a trial boundary.
  evaluateChoices(world,forecast,{conditions:[],tolerance:GOAL_TOLERANCE});
  const leaves=[...context.leaves.values()],sampled=shuffled(leaves,random).slice(0,12),candidates=[];
  const myopicForecast=forecast.slice(0,1);
  // Probe attainable limits to obtain targets where committing now can affect
  // eventual reachability, rather than relying only on coarse arbitrary bands.
  for(const node of shuffled([0,1,2,3],random)){
    const maximum=evaluateChoices(world,forecast,{conditions:[{node,op:'min',value:4}],tolerance:0});
    const minimum=evaluateChoices(world,forecast,{conditions:[{node,op:'max',value:0}],tolerance:0});
    const high=Math.floor((4-maximum.terminalCost+GOAL_TOLERANCE)*10+1e-8)/10;
    const low=Math.ceil((minimum.terminalCost-GOAL_TOLERANCE)*10-1e-8)/10;
    if(high>.1&&high<4)candidates.push({conditions:[{node,op:'min',value:high}],horizon:forecast.length,tolerance:GOAL_TOLERANCE});
    if(low>0&&low<3.9)candidates.push({conditions:[{node,op:'max',value:low}],horizon:forecast.length,tolerance:GOAL_TOLERANCE});
  }
  for(const reached of sampled){
    const nodes=shuffled([0,1,2,3],random),count=level>=3?2:1;
    candidates.push({conditions:nodes.slice(0,count).map(node=>band(node,Math.round(reached[node]*10)/10,.4)),horizon:forecast.length,tolerance:GOAL_TOLERANCE});
  }
  for(const node of shuffled([0,1,2,3],random))for(const centre of shuffled([.5,1,1.5,2,2.5,3,3.5],random))candidates.push({conditions:[band(node,centre,.5)],horizon:forecast.length,tolerance:GOAL_TOLERANCE});
  for(const node of shuffled([0,1,2,3],random))for(const op of ['min','max'])for(const value of [1,1.5,2,2.5,3])candidates.push({conditions:[{node,op,value}],horizon:forecast.length,tolerance:GOAL_TOLERANCE});
  const seen=new Set(),viable=[];
  for(const goal of candidates){
    const key=JSON.stringify(goal.conditions);if(seen.has(key))continue;seen.add(key);
    const analysis=evaluateChoices(world,forecast,goal);if(!analysis.reachable)continue;
    const already=scoreGoal(world,goal).met,previous=previousGoal&&JSON.stringify(previousGoal.conditions)===key;
    const restrictive=analysis.choices.filter(choice=>choice.valid&&!choice.reachable).length;
    const myopic=evaluateChoices(world,myopicForecast,goal),planningAudit=compareAnalyses(analysis,myopic);
    const exactMyopic=myopic.choices.filter(c=>c.valid&&Math.abs(c.terminalCost-myopic.terminalCost)<EPS&&Math.abs(c.runningCost-myopic.runningCost)<EPS).map(c=>c.action);
    const planningRequired=exactMyopic.every(action=>!analysis.bestActions.includes(action));
    const rank=(planningRequired?240:planningAudit.strict?100:0)+restrictive*8+(analysis.bestActions.length===1?35:analysis.bestActions.length===2?24:analysis.bestActions.length===3?8:0)+(already?0:18)+(goal.conditions.length>1?14:0)-(previous?20:0);
    viable.push({goal,analysis,rank,planningAudit,planningRequired});
    // A bounded candidate scan keeps the exact physical planner responsive.
    if(viable.length>=16&&viable.some(v=>v.planningRequired))break;
  }
  viable.sort((a,b)=>b.rank-a.rank);
  const orderedAlternative=reversedInterior(remembered),alternative=counterfactualCard||orderedAlternative;
  const alternativeForecast=[{...forecast[0],cards:[alternative]},...forecast.slice(1)];
  const orderedForecast=cardFingerprint(alternative)===cardFingerprint(orderedAlternative)?alternativeForecast:[{...forecast[0],cards:[orderedAlternative]},...forecast.slice(1)];
  let best=null,bestRank=-Infinity;
  for(const candidate of viable.slice(0,6)){
    const audit=compareAnalyses(candidate.analysis,evaluateChoices(world,alternativeForecast,candidate.goal));
    const orderAudit=orderedForecast===alternativeForecast?audit:compareAnalyses(candidate.analysis,evaluateChoices(world,orderedForecast,candidate.goal));
    const rank=candidate.rank+(audit.strict?80:audit.relevant?35:0)+(orderAudit.strict?80:orderAudit.relevant?35:0);
    if(rank>bestRank){bestRank=rank;best={goal:candidate.goal,analysis:candidate.analysis,memoryRelevant:audit.relevant,strictMemoryRelevant:audit.strict,audit,orderRelevant:orderAudit.relevant,strictOrderRelevant:orderAudit.strict,orderAudit,planningRelevant:candidate.planningRequired,planningAudit:candidate.planningAudit};}
  }
  if(best)return best;
  // Exact bounded fallback: expand a target band until the same public tree
  // verifies it, preserving the requested horizon rather than silently shortening it.
  const reached=sampled[0]||world;
  for(const width of [1,1.5,2,3,4])for(const node of shuffled([0,1,2,3],random)){
    const goal={conditions:[band(node,width===4?2:Math.round(reached[node]*4)/4,width)],horizon:forecast.length,tolerance:GOAL_TOLERANCE};
    const analysis=evaluateChoices(world,forecast,goal);if(analysis.reachable)return {goal,analysis,memoryRelevant:false,strictMemoryRelevant:false,audit:null,recovery:true};
  }
  throw new Error('Could not construct a reachable target for the conserved field.');
}
export const makeGoal=chooseGoal;
