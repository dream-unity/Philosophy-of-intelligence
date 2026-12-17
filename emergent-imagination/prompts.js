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
// Each trial has one to three spoken phrases. The spaces in a pattern
// are audible rests. Each letter contributes exactly one distinct word.
const LEVELS=[
 ["Cause and effect", "ABC", "Invent a story in which each word leads to the next."],
 ["Extended chain", "ABCD", "Let each word cause the next, all the way to the fourth."],
 ["Joint causes", "AB CD", "Bring the first two ideas together. Let their meeting cause the third, then the fourth."],
 ["Converging paths", "AB D C", "Let the first word spark the second. A new force enters. Both shape the ending."],
 ["Mutual influence", "AB C", "Let the first two change each other. The third is what grows out of that exchange."],
 ["Feedback", "ABC", "Follow the chain back to its beginning. Show how the last event changes the original cause."],
 ["Competing viewpoints", "AB DC", "Give each character a pair of words. Let each reaction change how the other sees the scene."],
 ["Indirect convergence", "AB ED C", "Follow two strangers, one pair of words each. Their choices cause an ending neither intended."],
 ["Recurring problem", "ABCD", "Start with a problem. Show how trying to solve it brings the same problem back."],
 ["Personal and collective change", "AB CD", "The first pair change each other in private. Their exchange sets off a similar one across a community."],
 ["Emergent order", "AB CD", "Two separate choices create a pattern. Let it become a custom that changes how the first choice is made."],
 ["Linked systems", "AB CD", "Give each pair its own community. Let the inner two ideas reshape each other, changing both communities."],
 ["Shared principle", "AB ED C", "Imagine two distant scenes, one pair each. One hidden rule brings both to the same ending, changing how the story began."],
 ["Alternate histories", "AB ED C", "Imagine two versions of a life, one pair each. Give them the same ending. Let it change both beginnings."],
 ["Changing rules", "AB ED C", "Imagine two worlds, one pair each. Within each pair, both forces change each other. Their shared ending rewrites the rules of both worlds."]
].map(([name,pattern,rule],i)=>({level:90+i*5,name,pattern,rule}));
// The second scene draws from another domain. Pair close personal moments
// with public events, and bring more distant worlds together at high levels.
const pairings={
 120:[1,5,7,8,2,9,0,4,3,6],
 125:[3,2,6,7,5,1,9,8,0,4],
 135:[8,4,7,8,6,7,4,3,4,8],
 140:[6,5,4,0,7,9,2,3,1,8],
 145:[4,8,3,6,0,2,7,5,9,1],
 150:[7,6,8,4,9,3,1,0,5,2],
 155:[9,0,5,2,3,6,4,1,7,8],
 160:[2,7,0,5,8,4,3,9,6,1]
};
function sceneColumns(level,t){
 const [start,turn,choice,action,outcome]=themes[t];
 switch(level){
  case 90:return [start,turn,choice];
  case 95:case 105:return [start,turn,choice,action];
  case 100:return [turn,start,choice,action];
  case 110:return [start,turn,action];
  case 115:return [start,choice,outcome];
  case 130:return [start,choice,action,outcome];
 }
 const [other,response,,reaction]=themes[pairings[level][t]];
 if(level===120)return [start,turn,response,other];
 if(level===135)return [turn,choice,other,reaction];
 if(level===140)return [action,reaction,turn,outcome];
 if(level===145)return [start,action,other,reaction];
 // The last concept is a shared outcome, spoken once after both scenes.
 return [start,action,outcome,reaction,other];
}
const cache=new Map();
function deck(L){
 if(cache.has(L.level))return cache.get(L.level);
 const used=new Set(),items=[];
 let seed=L.level;
 const random=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed/4294967296*n)};
 for(const t of themes.keys()){
  const pool=sceneColumns(L.level,t).reduce((rows,col)=>rows.flatMap(r=>col.filter(x=>!r.includes(x)).map(x=>r.concat(x))),[[]]);
  for(let i=pool.length-1;i>0;i--){
   const j=random(i+1);[pool[i],pool[j]]=[pool[j],pool[i]];
  }
  if(!t&&L.level===90){
   const trio=['Character','Environment','Purpose'];
   pool.unshift(...['012','021','102','120','201','210'].map(order=>[...order].map(i=>trio[i])));
  }
  let n=0;
  for(const row of pool){
   const text=row.join(" ");
   if(used.has(text))continue;
   used.add(text);items[n++*10+t]=row;
   if(n===100)break;
  }
  if(n!==100)throw Error('Insufficient combinations');
 }
 cache.set(L.level,items);return items;
}
function make(level,index){
 const L=LEVELS.find(l=>l.level===+level);
 if(!L||!Number.isInteger(index)||index<0||index>=1000)throw RangeError('Invalid challenge');
 const row=deck(L)[index];
 const paths=L.pattern.split(' ').map(path=>Array.from(path,k=>row[k.charCodeAt(0)-65]));
 const lines=paths.map(path=>path.join(', ')+'.');
 const text=lines.join(' ');
 return {id:'EI3-'+level+'-'+(index+1),level,index,paths,lines,text,words:paths.flat(),spoken:text,rule:L.rule};
}
function order(seed,n){
 const strides=[37,73,113,137,173,197,237,273,313,337,373,397,437,473,513,537,573,597,637,673,713,737,773,797,837,873,913,937,973,997];
 const s=seed>>>0;return ((s%1000)+strides[(s>>>10)%strides.length]*n)%1000;
}
const api={LEVELS,make,order,COUNT:1000};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ImaginationPrompts=api;
})(globalThis);
