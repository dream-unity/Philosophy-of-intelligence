// The letter worlds are a creative layer. Only compass relationships participate
// in matching. A letter has one identity everywhere inside a trial.
(() => {
'use strict';
const C=window.__relationalPremiseCore, D=window.__relationalNumberCore;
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
function planRound(config,history=[]) {
  const size=config.trialsPerRound??suggestedTrials(config.n);
  if(!Number.isSafeInteger(size)||size<1)throw new RangeError('Enter a positive whole number of trials.');
  const memory=config.carry?history.slice(-config.n):[], rng={next:()=>Math.random()};
  const options={premiseCount:config.count,directionResolution:config.directions};
  const numbers=config.prefix||config.suffix?D.createGenerator():null;
  const entries=[];
  function ensure(index){
    if(index>=size)return;
    while(entries.length<=index) {
      const target=memory.at(-config.n),previous=memory.at(-1);
      const trial=target
        ? C.generateMaximalScoredTrial(rng,target,previous,{...options,match:Math.random()*100<config.probability})
        : C.generateMaximalWarmupTrial(rng,previous,options);
      if(config.prefix)trial.numberPrefixes=numbers.generate(config.count);
      if(config.suffix)trial.numberSuffixes=numbers.generate(config.count);
      entries.push({trial,target,worlds:worlds(trial.letters,config),notes:{}});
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
  const {trial}=example(0,config.count,config.directions);
  const digits=config.prefix||config.suffix?D.createGenerator():null;
  if(config.prefix)trial.numberPrefixes=digits.generate(config.count);
  if(config.suffix)trial.numberSuffixes=digits.generate(config.count);
  return {trial,worlds:worlds(trial.letters,config)};
}
function lines(trial) {
  return trial.premises.map((p,i)=>(trial.numberPrefixes?trial.numberPrefixes[i]+' · ':'')+
    C.renderStatement(p)+(trial.numberSuffixes?' · '+trial.numberSuffixes[i]:''));
}
function summary(entry,position,n) {
  const {trial,target}=entry;
  const mapping=Object.entries(entry.worlds).filter(([,w])=>w.trim()).map(([letter,w])=>letter+' — '+w).join(' · ');
  const notes=Object.entries(entry.notes).filter(([,w])=>w.trim()).map(([pair,w])=>pair+' — '+w).join(' · ');
  const result={position,lines:lines(trial),mapping,notes};
  if(target) {
    const evaluation=C.analyseAlignment(target,trial);
    result.against=position-n;
    result.earlier=lines(target);
    result.match=evaluation.wholeTrialMatch;
    result.renaming=Object.entries(evaluation.letterMapping).map(([l,r])=>l+' becomes '+r).join(', ');
    result.changed=evaluation.statementMatches.indexOf(false);
    for(const [label,key] of [['Before','numberPrefixes'],['After','numberSuffixes']]) {
      if(trial[key]) result[label]=D.evaluate(target[key],trial[key]).map((x,i)=>
        (i+1)+' '+(x?'match':'different')).join(', ');
    }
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
function example(index,count,resolution) {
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
window.DaVinci={letterKey,suggestedTrials,planRound,audioSample,createRound,lines,summary,example,comparison};
})();
