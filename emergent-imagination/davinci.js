// The letter worlds are a creative layer. Only compass relationships participate
// in matching. A letter has one identity everywhere inside a trial.
(() => {
'use strict';
const C=window.__relationalPremiseCore, D=window.__relationalNumberCore, P=window.Pentagon;
const defaults=['an astronomical observatory','a beehive','a courtroom','a dance studio',
  'an electrical grid','a flooded forest','a glassworks','a hospital ward','a jazz club',
  'a kite festival','a lighthouse','a monastery','a newsroom','a printing press',
  'a quarry','a railway station','a submarine','a theatre','an underwater reef',
  'a violin workshop','a weather station','an X-ray lab','a yacht race','a zero-gravity lab'];
const letterKey=Object.fromEntries(C.LETTERS.map((letter,i)=>[letter,defaults[i]]));
const suggestedTrials=n=>10*n;
function worlds(letters,config) {
  if(config.mode==='free')return {};
  const pool=Object.values(config.key);
  return Object.fromEntries(letters.map(l=>[l,config.mode==='key'?config.key[l]:pool.splice(Math.floor(Math.random()*pool.length),1)[0]]));
}
const positions=Object.freeze(['Left','Centre','Right']);
const orders=[null,...[1,2,3].map(n=>C.permutations(Array.from({length:n},(_,i)=>i)))];
function groupTracks(tracks) {
  const premises=tracks[0].premises.flatMap((_,i)=>tracks.map(t=>t.premises[i]));
  return {tracks,premises,letters:tracks.flatMap(t=>t.letters),
    premiseCount:tracks[0].premises.length,directionResolution:tracks[0].directionResolution};
}
function checkTracks(trial){
  if(trial?.tracks?.length!==3)throw Error('A headphone premise needs all three positions.');
  const shapes=trial.tracks.map(C.validateTrial);
  const {premiseCount:n,directionResolution:d}=shapes[0];
  if(shapes.some(s=>s.premiseCount!==n||s.directionResolution!==d)||
     (trial.premiseCount!=null&&trial.premiseCount!==n)||
     (trial.directionResolution!=null&&trial.directionResolution!==d))
    throw Error('All positions must use the same premise count and compass.');
  const letters=shapes.flatMap(s=>s.letters);
  if(new Set(letters).size!==letters.length)throw Error('Each world must belong to one headphone position.');
  return shapes;
}

// Each possible renaming gives a bit mask of the preserved statements for a
// FIXED order. Keep the best distinct masks on ties, so that a joint decision
// can prefer the greatest number of complete groups without losing any links.
function laneOptions(target,current,earlier,later,perms) {
  const direct=Object.fromEntries(later.map(x=>[x,x]));
  const now=current.premises.map(p=>C.canonicalStatement(p,direct));
  const choices=perms.map(()=>({score:-1,byMask:new Map()}));
  for(const names of C.permutations(later)){
    const map=Object.fromEntries(earlier.map((x,i)=>[x,names[i]]));
    const old=target.premises.map(p=>C.canonicalStatement(p,map));
    perms.forEach((order,k)=>{
      const best=choices[k];
      let mask=0,score=0;
      for(let i=0;i<order.length;i++)if(old[order[i]]===now[i]){mask|=1<<i;score++}
      if(score<best.score)return;
      if(score>best.score){best.score=score;best.byMask.clear()}
      if(!best.byMask.has(mask))best.byMask.set(mask,{mask,map});
    });
  }
  return choices;
}
function evaluateTracks(target,trial) {
  const a=checkTracks(target),b=checkTracks(trial),n=b[0].premiseCount;
  if(n!==a[0].premiseCount||a[0].directionResolution!==b[0].directionResolution)
    throw Error('Headphone trials must have the same premise count and compass.');
  // Since the three alphabets are disjoint within each trial, one bijection
  // per fixed position merges into exactly one injective trial-wide mapping.
  const perms=orders[n];
  const lanes=trial.tracks.map((t,i)=>laneOptions(target.tracks[i],t,a[i].letters,b[i].letters,perms));
  // A symmetric set of links can admit two equally close renamings with
  // different unmatched trios. Track all such rows for each fixed channel.
  const possible=[0,0,0],fullMask=(1<<n)-1;
  let best=null;
  for(let k=0;k<perms.length;k++){
    const [l,c,r]=lanes.map(x=>x[k]),score=l.score+c.score+r.score;
    if(best&&score<best.score)continue;
    const order=perms[k],fixed=order.filter((j,i)=>i===j).length;
    for(const left of l.byMask.values())for(const centre of c.byMask.values())for(const right of r.byMask.values()){
      const together=left.mask&centre.mask&right.mask;
      const groups=order.filter((_,i)=>together&(1<<i)).length;
      if(score===3*n-1){
        possible[0]|=fullMask^left.mask;
        possible[1]|=fullMask^centre.mask;
        possible[2]|=fullMask^right.mask;
      }
      if(!best||score>best.score||groups>best.groups||(groups===best.groups&&fixed>best.fixed))
        best={score,groups,fixed,order,parts:[left,centre,right]};
    }
    if(score===3*n&&fixed===n)break;
  }
  const laneMatches=best.order.map((_,i)=>best.parts.map(p=>Boolean(p.mask&(1<<i))));
  const statementMatches=laneMatches.map(row=>row.every(Boolean));
  const first=laneMatches.flat().indexOf(false);
  const result={wholeTrialMatch:first<0,statementMatches,laneMatches,groupOrder:best.order.slice(),
    letterMapping:Object.assign({},...best.parts.map(p=>p.map)),matchedCount:best.score,
    matchedGroups:best.groups,position:first<0?undefined:positions[first%3]};
  if(best.score===3*n-1){
    const candidates=perms[0].filter(i=>possible[first%3]&(1<<i));
    if(candidates.length>1)result.possibleDifferences=candidates;
  }
  return result;
}
function spatialTrial(rng,options,target,previous,probability) {
  const n=options.premiseCount;
  // One probability draw per scored trial, and ONE ordering for all speakers.
  // A lure is one non-equivalent link in one position of one group.
  const miss=target&&rng.next()*100>=probability?Math.floor(rng.next()*3):-1;
  const order=orders[n][Math.floor(rng.next()*orders[n].length)];
  const used=new Set(),tracks=[];
  for(let i=0;i<3;i++){
    const before=previous?.tracks[i];
    // Reserve the remaining target alphabets for their own identity draws.
    // This prevents duplicates without discarding the letter exposure history.
    const blocked=new Set(used);
    if(target)for(const later of target.tracks.slice(i+1))for(const l of later.letters)blocked.add(l);
    const t=target
      ?C.generateMaximalScoredTrial(rng,target.tracks[i],before,{...options,blocked,groupOrder:order,match:i!==miss})
      :C.generateMaximalWarmupTrial(rng,before,{...options,blocked});
    tracks.push(t);
    for(const letter of t.letters)used.add(letter);
  }
  const trial=groupTracks(tracks);
  if(target){
    // Recompute from actual spoken edges. No intent or generator flags enter
    // the scorer, even when two or more permutations are equally plausible.
    const result=evaluateTracks(target,trial);
    if(result.wholeTrialMatch!==(miss<0)||result.matchedCount!==3*n-Number(miss>=0))
      throw Error('Invalid three-position pattern.');
    if(miss>=0){
      // On ties the earlier single-channel generator can choose a different
      // witness. Keep the generated flags in sync with the joint review.
      if(result.position!==positions[miss])throw Error('Invalid headphone position.');
      const track=tracks[miss];
      track.statementMatchVector=result.laneMatches.map(row=>row[miss]);
      track.conflictResponseVector=track.statementMatchVector.slice();
      track.logicalInterference.changedStatement=track.statementMatchVector.indexOf(false);
    }
  }
  return trial;
}
function headphoneDemo(soloLane){
  const tracks=[['A','N','Y'],['M','E','D'],['Q','S','X']].map(([subject,relation,object])=>({
    letters:[subject,object],directionResolution:4,premises:[{subject,relation,object}]}));
  return {trial:{...groupTracks(tracks),soloLane},worlds:{}};
}
function stereoRows(trial) {
  return trial.tracks[0].premises.map((_,i)=>trial.tracks.map(t=>C.renderStatement(t.premises[i])));
}
// Keep one shuffled key across linked trials, including carried rounds.
// The association expires with the trials and never enters saved answers.
const pentagonKeys=new WeakMap();
function sphereRound(config){
  const S=window.Sphere;
  const trials=S.round(config.sphereRound);
  const source=config.key||S.worlds;
  const key=config.mode==='free'?{}:config.mode==='shuffle'?
    worlds([...S.alphabet],{...config,key:source}):{...source};
  const numbers=config.prefix||config.suffix?D.createGenerator():null;
  const entries=trials.map((trial,i)=>{
    if(config.prefix)trial.numberPrefixes=numbers.generate(1);
    if(config.suffix)trial.numberSuffixes=numbers.generate(1);
    // Edits made while playing persist across the rest of this round.
    const mapping={};
    for(const l of trial.letters)Object.defineProperty(mapping,l,{
      enumerable:true,get:()=>key[l]||'',set:value=>{key[l]=value}
    });
    return {trial,target:trials[i-1],worlds:mapping,notes:{}};
  });
  return {entries,ensure:i=>entries[i],size:10,history:()=>[]};
}
function planRound(config,history=[]) {
  if(config.sphere)return sphereRound(config);
  history=history.filter(t=>!t.sphere);
  const size=config.trialsPerRound??suggestedTrials(config.n);
  if(!Number.isSafeInteger(size)||size<1)throw new RangeError('Enter a positive whole number of trials.');
  const memory=config.carry&&history.every(t=>!!t.pentagon===!!config.pentagon)?history.slice(-config.n):[];
  const rng={next:()=>Math.random()};
  const sharedKey=config.pentagon&&config.mode==='shuffle'?
    pentagonKeys.get(memory[0])||worlds(C.LETTERS,config):null;
  const draw=config.pentagon?P.plan(rng,config.n,size,memory):null;
  const count=config.pentagon?1:config.count;
  const options={premiseCount:config.count,directionResolution:config.directions};
  const numbers=config.prefix||config.suffix?D.createGenerator():null;
  const entries=[];
  function ensure(index){
    if(index>=size)return;
    while(entries.length<=index) {
      const reset=draw&&P.restart(config.n,size,entries.length);
      const target=reset?undefined:memory.at(-config.n),previous=memory.at(-1);
      const trial=draw?draw(entries.length,target,!!target&&rng.next()*100<config.probability):
        config.stereo?spatialTrial(rng,options,target,previous,config.probability):target
        ? C.generateMaximalScoredTrial(rng,target,previous,{...options,match:Math.random()*100<config.probability})
        : C.generateMaximalWarmupTrial(rng,previous,options);
      if(config.prefix)trial.numberPrefixes=numbers.generate(count);
      if(config.suffix)trial.numberSuffixes=numbers.generate(count);
      if(sharedKey)pentagonKeys.set(trial,sharedKey);
      const mapping=sharedKey?Object.fromEntries(trial.letters.map(l=>[l,sharedKey[l]])):worlds(trial.letters,config);
      entries.push({trial,target,worlds:mapping,notes:{}});
      memory.push(trial);
      if(memory.length>config.n)memory.shift();
    }
    return entries[index];
  }
  // Keep the last N trials even when a single round is shorter than N.
  return {entries,ensure,size,history:()=>memory.slice()};
}
function createRound(config,history=[]){
  const plan=planRound(config,history);plan.ensure(plan.size-1);return plan.entries;
}
function audioSample(config) {
  const trial=config.sphere?window.Sphere.example(0):config.pentagon?P.example(0):example(0,config.count,config.directions,config.stereo).trial;
  const digits=config.prefix||config.suffix?D.createGenerator():null;
  if(config.prefix)trial.numberPrefixes=digits.generate(config.pentagon?1:config.count);
  if(config.suffix)trial.numberSuffixes=digits.generate(config.pentagon?1:config.count);
  return {trial,worlds:worlds(trial.letters,config)};
}
function lines(trial) {
  if(trial.pentagon)return [(trial.numberPrefixes?trial.numberPrefixes[0]+' · ':'')+
    (trial.sphere?window.Sphere:P).render(trial)+(trial.numberSuffixes?' · '+trial.numberSuffixes[0]:'')];
  if(trial.tracks)return stereoRows(trial).map((row,i)=>
    (trial.numberPrefixes?trial.numberPrefixes[i]+' · ':'')+
    row.map((text,lane)=>positions[lane]+' — '+text).join(' · ')+
    (trial.numberSuffixes?' · '+trial.numberSuffixes[i]:''));
  return trial.premises.map((p,i)=>(trial.numberPrefixes?trial.numberPrefixes[i]+' · ':'')+
    C.renderStatement(p)+(trial.numberSuffixes?' · '+trial.numberSuffixes[i]:''));
}
function summary(entry,position,n) {
  const {trial,target}=entry;
  const mapping=Object.entries(entry.worlds).filter(([,w])=>w.trim()).map(([letter,w])=>letter+' — '+w).join(' · ');
  const notes=Object.entries(entry.notes).filter(([,w])=>w.trim()).map(([pair,w])=>pair+' — '+w).join(' · ');
  const result={position,lines:lines(trial),mapping,notes};
  if(trial.tracks)result.stereo=true;
  if(trial.sphere)result.sphere=true;
  if(trial.pentagon){result.pentagon=true;if(trial.reseed)result.reseed=true;}
  if(target) {
    result.against=position-n;
    result.earlier=lines(target);
    for(const [label,key] of [['Before','numberPrefixes'],['After','numberSuffixes']]) {
      if(trial[key]) result[label]=D.evaluate(target[key],trial[key]).map((x,i)=>
        (i+1)+' '+(x?'match':'different')).join(', ');
    }
    if(trial.sphere)return Object.assign(result,window.Sphere.evaluate(target,trial));
    if(trial.pentagon)return Object.assign(result,P.evaluate(target,trial));
    const evaluation=trial.tracks?evaluateTracks(target,trial):C.analyseAlignment(target,trial);
    if(trial.tracks){
      result.groupOrder=evaluation.groupOrder;
      result.laneMatches=evaluation.laneMatches;
      result.matchedLinks=evaluation.matchedCount;
      if(evaluation.position){
        result.channel=evaluation.position;
        if(evaluation.possibleDifferences)result.possibleDifferences=evaluation.possibleDifferences;
        const i=evaluation.statementMatches.indexOf(false);
        const lane=evaluation.laneMatches[i].indexOf(false);
        const old=target.tracks[lane].premises[evaluation.groupOrder[i]];
        const rename=evaluation.letterMapping;
        const spoken=trial.tracks[lane].premises[i];
        let expected={subject:rename[old.subject],relation:old.relation,object:rename[old.object]};
        // Display the same subject first wherever possible.
        if(expected.object===spoken.subject)expected=C.invert(expected);
        result.difference={expected:C.renderStatement(expected),spoken:C.renderStatement(spoken)};
      }
    }
    result.match=evaluation.wholeTrialMatch;
    result.renaming=Object.entries(evaluation.letterMapping).map(([l,r])=>l+' becomes '+r).join(', ');
    result.changed=evaluation.statementMatches.indexOf(false);
  }
  return result;
}
// For the four-point compass, the third link reuses the first operation:
// Z lends a pattern to X, which in turn lends one to Y.
const stories=[
 ['BCJ','a beehive','a courtroom','a jazz club',
  'The jury borrows a swarm’s way of choosing a nest. Each juror gathers support for one verdict until there is a clear majority.',
  'A drummer limits the time each juror can argue by playing a short solo.',
  'The bees borrow the rhythm of that solo for their dances.'],
 ['LRV','a lighthouse','a railway station','a violin workshop',
  'A platform lamp copies a lighthouse flash. A late train can now recognise its station through thick fog.',
  'A violin maker tunes each platform to a different note so the driver can check the signal by ear.',
  'The lighthouse borrows the vibration of a string to space its flashes.'],
 ['FPE','a forest','a printing press','an electrical grid',
  'Branching veins in a leaf teach a printer to feed ink from a single reservoir to a thousand fine lines.',
  'When demand rises at night, the city cuts power to the press. Only the thickest lines receive ink.',
  'Saplings copy the grid’s backup circuits by growing a second root around every rock.'],
 ['DSW','a dance studio','a submarine','a weather station',
  'The captain borrows a dancer’s shift of weight. Water moves between tanks and the submarine turns like a pirouette.',
  'Each storm forecast sets a new depth for the dive.',
  'The dancers copy the spirals on a weather chart.'],
 ['ATQ','an observatory','a theatre','a quarry',
  'The director stages an eclipse. Two actors line up just long enough to hide a third from the audience.',
  'Heavy blocks from a quarry keep the actors on narrow paths across the stage.',
  'The astronomers borrow the quarry’s stepped terraces to give each telescope an unobstructed view.'],
 ['GNH','a glassworks','a newsroom','a hospital ward',
  'A reporter treats a rumour like hot glass. The story must cool slowly through several checks before anyone can use it.',
  'A ward nurse assigns each story a level of urgency, deciding which one gets checked first.',
  'The glassworkers triage cracked vessels the way the nurse sorts patients.'],
 ['KUM','a kite festival','a coral reef','a monastery',
  'Reef builders copy the tether of a kite. Small floating shelters lift with each swell but stay over the coral.',
  'A monastery bell warns divers to stop work before the tide changes.',
  'Kite flyers copy the monks’ call and response, lifting one row of kites after another.'],
 ['PYA','a printing press','a yacht race','an observatory',
  'The crew copies the way two printed colours align. Marks on overlapping sails reveal the correct trim.',
  'A navigator uses a star to set the course the boats must follow.',
  'The printer borrows the telescope’s crosshairs to bring the two plates into register.'],
 ['HEB','a hospital ward','an electrical grid','a beehive',
  'Grid operators borrow a nurse’s rounds. They visit weak substations regularly, before a fault becomes a blackout.',
  'The buzz of a hive rises with demand, warning operators to connect another generator.',
  'The nurses copy a swarm’s division of labour to cover the ward when a colleague is absent.'],
 ['VZF','a violin workshop','a zero-gravity lab','a flooded forest',
  'An astronaut copies a violin maker’s tension test. A plucked safety line reveals whether it is securely attached.',
  'The water level in a distant forest controls how much slack the astronaut may allow.',
  'The violin maker copies the arch of a root holding firm against the current.']
];
function example(index,count,resolution,stereo=false) {
  if(stereo){
    const used=new Set(),items=[];
    for(const jump of [0,3,6,1,2,4,5,7,8,9]){
      const item=example((index+jump)%10,count,resolution);
      if(item.trial.letters.some(l=>used.has(l)))continue;
      item.trial.letters.forEach(l=>used.add(l));
      items.push(item);
      if(items.length===3)break;
    }
    return {trial:groupTracks(items.map(x=>x.trial)),
      worlds:Object.assign({},...items.map(x=>x.worlds)),
      links:items.flatMap((x,lane)=>x.links.map(link=>positions[lane]+' · '+link))};
  }
  const [letters,a,b,c,...scenes]=stories[index];
  const [x,y,z]=letters;
  const pool=C.allowedCodes(resolution);
  const d=Math.floor(index*pool.length/10);
  const first=pool[d], second=pool[(d+pool.length/4)%pool.length];
  const third=pool[(d+(resolution===4?0:resolution===8?1:index%2?3:1))%pool.length];
  const premises=[{subject:x,relation:first,object:y},{subject:z,relation:second,object:y},{subject:z,relation:third,object:x}].slice(0,count);
  const trial={premises,directionResolution:resolution,letters:letters.slice(0,count===1?2:3).split('')};
  const mapping=Object.fromEntries(trial.letters.map((l,i)=>[l,[a,b,c][i]]));
  const meanings=['lends a pattern to','sets a condition for',third===first?'lends a pattern to':'gives a new model to'];
  const links=premises.map((p,i)=>p.subject+' '+meanings[i]+' '+p.object+'. '+scenes[i]);
  return {trial,worlds:mapping,links};
}
// A worked example with the same group size and compass as the real game.
function headphoneComparison(count,resolution){
  const pool=C.allowedCodes(resolution);
  const sets=['ABC','DEF','GHJ'];
  const before=groupTracks(sets.map(([x,y,z],lane)=>{
    const edge=(subject,offset,object)=>({subject,relation:pool[(offset+lane*pool.length/4)%pool.length],object});
    const premises=[edge(x,0,y),edge(y,pool.length/4,z),edge(z,1,x)].slice(0,count);
    return {letters:count===1?[x,y]:[x,y,z],premises,directionResolution:resolution};
  }));
  const rename=Object.fromEntries('ABCDEFGHJ'.split('').map((x,i)=>[x,'KLMNPQRST'[i]]));
  const same=groupTracks(before.tracks.map(t=>{
    const renamed=C.renameTrial(t,rename);
    renamed.premises=renamed.premises.reverse().map(C.invert);
    return renamed;
  }));
  const different=groupTracks(same.tracks.map(t=>C.renameTrial(t,{})));
  const p=different.tracks[1].premises[0];
  // The axis changes. A different letter assignment cannot repair it.
  p.relation=pool[(pool.indexOf(p.relation)+1)%pool.length];
  return {before,same,different};
}
function comparison(count,resolution){
  const {trial}=example(0,count,resolution);
  const same=C.renameTrial(trial,{B:'R',C:'T',J:'V'});
  same.premises=same.premises.map(C.invert).reverse();
  const different={...same,premises:same.premises.map(p=>({...p}))};
  for(const relation of C.allowedCodes(resolution)){
    different.premises[0].relation=relation;
    if(!C.analyseAlignment(trial,different).wholeTrialMatch)break;
  }
  return [trial,same,different].map(t=>lines(t).join('. ')+'.');
}
window.DaVinci={evaluateTracks,headphoneComparison,headphoneDemo,stereoRows,positions,letterKey,suggestedTrials,planRound,audioSample,createRound,lines,summary,example,comparison};
})();
