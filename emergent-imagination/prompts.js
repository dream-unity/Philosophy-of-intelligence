(function(root){
'use strict';
// Each row is a story domain. The columns are causes, turning points,
// consequences, responses and wider effects. Each can vary independently.
const themes = [
'Character Inventor Stranger Family Explorer|Environment Habitat Settlement Workshop Refuge|Purpose Ambition Duty Curiosity Hope|Journey Experiment Escape Search Invention|Discovery Community Migration Legacy Change',
'Memory Childhood Reunion Farewell Photograph|Emotion Regret Longing Gratitude Grief|Decision Promise Apology Silence Confession|Return Forgiveness Sacrifice Departure Letter|Healing Estrangement Freedom Reconciliation Trust',
'Rumour Secret Warning Clue Disguise|Suspicion Doubt Fear Mistrust Confusion|Conflict Inquiry Rivalry Accusation Betrayal|Trial Investigation Revelation Denial Exile|Justice Revenge Division Alliance Peace',
'Drought Winter Scarcity Flood Isolation|Hunger Necessity Hardship Danger Loss|Cooperation Competition Adaptation Ingenuity Desperation|Trade Rationing Bargain Theft Expedition|Survival Prosperity Inequality Dependence Revolution',
'Belief Legend Vision Dream Prophecy|Tradition Ritual Custom Festival Ceremony|Identity Loyalty Pride Unity Belonging|Oath Rebellion Pilgrimage Tribute Resistance|Culture Reform Faith Prejudice Renewal',
'Friendship Love Admiration Kinship Affection|Devotion Jealousy Trust Envy Responsibility|Sacrifice Choice Courage Deception Promise|Rescue Confrontation Betrayal Challenge Reunion|Loyalty Regret Gratitude Honour Loss',
'Curiosity Accident Mistake Question Puzzle|Discovery Insight Knowledge Evidence Invention|Obsession Wonder Doubt Ambition Alarm|Experiment Secrecy Publication Debate Ban|Progress Disaster Transformation Power Controversy',
'Injustice Poverty Privilege Oppression Corruption|Anger Resentment Outrage Fear Solidarity|Protest Resistance Defiance Escape Conspiracy|Punishment Negotiation Revolt Compromise Strike|Freedom Equality Order Tyranny Independence',
'Landscape Island Ocean Forest Mountain|Village City Kingdom Port Sanctuary|Trade Isolation Wealth Scarcity Competition|Expansion Treaty Journey Invasion Exchange|Empire Prosperity Conflict Decline Alliance',
'Failure Victory Talent Injury Defeat|Shame Confidence Discipline Determination Humility|Training Rivalry Risk Retreat Revenge|Contest Comeback Partnership Escape Triumph|Reputation Legacy Respect Pride Redemption'
].map(row=>row.split('|').map(s=>s.split(' ')));
const LEVELS=[
 ['Cause and effect','A → B → C','Let the first concept create or shape the second, and the second shape the third.'],
 ['Extended chain','A → B → C → D','Carry one cause through three successive changes.'],
 ['Joint causes','A + B → C → D','Make the first two causes work together to produce the third concept, which leads to the last.'],
 ['Converging paths','A → B → C ← D','The last concept also causes the third. Show why both paths matter.'],
 ['Mutual influence','A ↔ B → C','Show how the first two change each other and how the second produces the third.'],
 ['Feedback','A → B → C → A','Let the third concept change the original cause and start the cycle again.'],
 ['Competing viewpoints','A → B ↔ C ← D','Give two characters different reasons for their responses. Show how those responses reshape each other.'],
 ['Indirect convergence','A → B → C ← D ← E','Let two independent chains of events meet in one unintended outcome.'],
 ['Recurring problem','A → B → C → D → A','A response to a problem eventually recreates that problem.'],
 ['Personal and collective change','A ↔ B → C ↔ D','Connect a personal exchange to a wider social one. Both pairs must influence each other.'],
 ['Emergent order','A + B → C → D → A','Two independent actions create a pattern that changes how the first action happens again.'],
 ['Linked systems','A ↔ B ↔ C ↔ D','Two groups each sustain a relationship. Make the middle link change both groups.'],
 ['Shared principle','A → B → C ← D ← E ; C → A','Use one hidden rule to explain both paths to the same result and how it changes the first cause.'],
 ['Alternate histories','A → B → C ← D ← E ; C → A + E','Tell two versions. Alter one cause and trace how the shared outcome changes both starting conditions.'],
 ['Changing rules','A ↔ B → C ← D ↔ E ; C → A + E','Let two interacting pairs produce a shared result that rewrites the rules of both relationships. Show the next cycle.']
].map(([name,pattern,rule],i)=>({level:90+i*5,name,pattern,rule}));
const cache=new Map();
function deck(L){
 if(cache.has(L.level))return cache.get(L.level);
 const used=new Set(),items=[];
 let seed=L.level;
 const random=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed/4294967296*n)};
 const count=new Set(L.pattern.match(/[A-E]/g)).size;
 for(const [t,columns] of themes.entries()){
  const pool=columns.slice(0,count).reduce((rows,col)=>rows.flatMap(r=>col.filter(x=>!r.includes(x)).map(x=>r.concat(x))),[[]]);
  for(let i=pool.length-1;i>0;i--){
   const j=random(i+1);[pool[i],pool[j]]=[pool[j],pool[i]];
  }
  if(!t&&L.level===90){
   const trio=['Character','Environment','Purpose'];
   pool.unshift(...['012','021','102','120','201','210'].map(order=>[...order].map(i=>trio[i])));
  }
  let n=0;
  for(const row of pool){
   const text=L.pattern.replace(/[A-E]/g,k=>row[k.charCodeAt(0)-65]);
   if(used.has(text))continue;
   used.add(text);items[n++*10+t]=text;
   if(n===100)break;
  }
  if(n!==100)throw Error('Insufficient combinations');
 }
 cache.set(L.level,items);return items;
}
function make(level,index){
 const L=LEVELS.find(l=>l.level===+level);
 if(!L||!Number.isInteger(index)||index<0||index>=1000)throw RangeError('Invalid challenge');
 const text=deck(L)[index],words=text.match(/[A-Za-z]+/g);
 return {id:'EI3-'+level+'-'+(index+1),level,index,text,words,spoken:words.join(', '),rule:L.rule};
}
function order(seed,n){
 const strides=[37,73,113,137,173,197,237,273,313,337,373,397,437,473,513,537,573,597,637,673,713,737,773,797,837,873,913,937,973,997];
 const s=seed>>>0;return ((s%1000)+strides[(s>>>10)%strides.length]*n)%1000;
}
const api={LEVELS,make,order,COUNT:1000};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ImaginationPrompts=api;
})(globalThis);
