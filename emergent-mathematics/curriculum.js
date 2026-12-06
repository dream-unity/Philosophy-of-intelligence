(function(root,factory){
  'use strict';const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;root.EMCurriculum=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const COURSES={mathematics:{name:'A-level Mathematics',code:'9709'},further:{name:'Further Mathematics',code:'9231'}};
  const EXPECTED_SECTIONS=Object.entries({9709:[8,6,9,5,5,5],9231:[7,6,6,5]}).flatMap(([code,chapters])=>chapters.flatMap((count,index)=>Array.from({length:count},(_,j)=>`${code}-${index+1}.${j+1}`)));
  const COMPONENTS={P1:'Pure Mathematics 1',P2:'Pure Mathematics 2 · AS only',P3:'Pure Mathematics 3',M1:'Mechanics',S1:'Probability & Statistics 1',S2:'Probability & Statistics 2',FP1:'Further Pure Mathematics 1',FP2:'Further Pure Mathematics 2',FM:'Further Mechanics',FS:'Further Probability & Statistics'};
  const ROUTES=[
    {id:'math-mechanics',course:'mathematics',label:'A level · Mechanics + Statistics 1',components:['P1','P3','M1','S1'],note:'The full Mathematics route with Mechanics and Statistics 1.'},
    {id:'math-statistics',course:'mathematics',label:'A level · Statistics 1 + 2',components:['P1','P3','S1','S2'],note:'The full Mathematics route with both Statistics papers.'},
    {id:'math-all',course:'mathematics',label:'Explore every Mathematics component',components:['P1','P2','P3','M1','S1','S2'],note:'Explore all Mathematics material. This collection is broader than one examination route.'},
    {id:'math-as-pure',course:'mathematics',label:'AS only · Pure Mathematics 1 + 2',components:['P1','P2'],note:'The pure-only AS route cannot be carried forward to the full Cambridge A level.'},
    {id:'math-as-mechanics',course:'mathematics',label:'AS · Pure Mathematics 1 + Mechanics',components:['P1','M1'],note:'The AS route with Mechanics.'},
    {id:'math-as-statistics',course:'mathematics',label:'AS · Pure Mathematics 1 + Statistics 1',components:['P1','S1'],note:'The AS route with Statistics 1.'},
    {id:'further-all',course:'further',label:'Full Further Mathematics · all four papers',components:['FP1','FP2','FM','FS'],note:'An optional separate qualification. Your Mathematics progress remains separate.'},
    {id:'further-as-mechanics',course:'further',label:'AS Further · Pure 1 + Further Mechanics',components:['FP1','FM'],note:'An optional AS Further Mathematics route.'},
    {id:'further-as-statistics',course:'further',label:'AS Further · Pure 1 + Further Statistics',components:['FP1','FS'],note:'An optional AS Further Mathematics route.'}
  ];
  const route=id=>ROUTES.find(r=>r.id===id);
  const sectionIds=topic=>[topic.section,...(topic.alsoSections||[])];
  function sectionsFor(content,course,routeId){const r=route(routeId);return content.SECTIONS.filter(s=>s.course===course&&(!r||r.course!==course||r.components.includes(s.component))).sort((a,b)=>{const order=r?.components||Object.keys(COMPONENTS);return order.indexOf(a.component)-order.indexOf(b.component)||a.id.localeCompare(b.id,undefined,{numeric:true});});}
  function topicsFor(content,course,routeId,sectionId='all'){
    const ids=new Set(sectionsFor(content,course,routeId).map(s=>s.id));
    return content.TOPICS.filter(t=>t.course===course&&sectionIds(t).some(id=>ids.has(id)&&(sectionId==='all'||id===sectionId))&&variantsFor(content,t,course,routeId,sectionId).length);
  }
  function variantsFor(content,topic,course,routeId,sectionId='all'){
    const ids=new Set(sectionsFor(content,course,routeId).filter(s=>sectionId==='all'||s.id===sectionId).map(s=>s.id));
    return (topic.variants||['original']).filter(v=>(topic.variantSections?.[v]||sectionIds(topic)).some(id=>ids.has(id)));
  }
  function routeForSection(content,currentRoute,sectionId){
    const section=content.SECTIONS.find(s=>s.id===sectionId);if(!section)return currentRoute;
    const current=route(currentRoute);
    return current?.course===section.course&&current.components.includes(section.component)?currentRoute:section.course==='further'?'further-all':'math-all';
  }
  function calendarDay(value){
    const date=new Date(value===undefined?Date.now():value);
    if(!Number.isFinite(date.getTime()))return '';
    return date.getFullYear()+'-'+String(date.getMonth()+1).padStart(2,'0')+'-'+String(date.getDate()).padStart(2,'0');
  }
  function emptyEvidence(){return {attempted:0,clean:0,assisted:0,reviewed:0,skipped:0,written:0,cleanByMode:{arrange:0,select:0,complete:0,solve:0},records:[]};}
  function safeRecord(record){
    if(!record||typeof record!=='object'||!['arrange','select','complete','critique','counterexample','synthesize','proof','synoptic','mindseye','solve'].includes(record.mode)||!['clean','assisted','reviewed','skipped','written'].includes(record.outcome))return null;
    const date=typeof record.date==='string'?record.date.slice(0,40):'';
    return {variant:String(record.variant||'original').slice(0,100),seed:Number.isFinite(record.seed)?record.seed:0,level:[1,2,3].includes(record.level)?record.level:2,mode:record.mode,outcome:record.outcome,date,day:typeof record.day==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(record.day)?record.day:calendarDay(date),objectives:Array.isArray(record.objectives)?record.objectives.filter(x=>typeof x==='string').slice(0,30):[],methodReview:['checked','revisit'].includes(record.methodReview)?record.methodReview:null,mixedReview:record.mixedReview===true};
  }
  function supportFor(topic,stats,level=2){
    const records=Array.isArray(stats?.records)?stats.records:[];
    for(const mode of ['arrange','select','complete']){
      const passed=records.filter(r=>r.mode===mode&&r.outcome==='clean'&&r.level>=level&&(!topic.variants||topic.variants.includes(r.variant)));
      const cases=new Set(passed.map(r=>r.variant+':'+r.seed));
      const variety=new Set(passed.map(r=>r.variant));
      if(cases.size<3||variety.size<Math.min(2,topic.variants?.length||1))return mode;
    }
    return 'solve';
  }
  function trimRecords(topic,records,limit=300){
    if(records.length<=limit)return records;
    // Retain actual examples of completed support stages when the recent
    // history fills up. Aggregate counters cannot prove case/variant variety.
    const retained=new Set(),all=topic.variants||['original'];
    const scopes=[all,...sectionIds(topic).map(id=>all.filter(v=>(topic.variantSections?.[v]||sectionIds(topic)).includes(id)))];
    const uniqueScopes=[...new Map(scopes.filter(s=>s.length).map(s=>[s.join('|'),s])).values()];
    for(const variants of uniqueScopes)for(const mode of ['arrange','select','complete'])for(const level of [1,2,3]){
      const eligible=records.map((r,i)=>({r,i})).filter(({r})=>r.mode===mode&&r.outcome==='clean'&&r.level>=level&&variants.includes(r.variant)).reverse();
      const cases=new Set(),types=new Set(),chosen=[];
      for(const {r,i} of eligible){
        const key=r.variant+':'+r.seed;
        if(cases.has(key)||types.has(r.variant))continue;
        chosen.push(i);cases.add(key);types.add(r.variant);
        if(chosen.length>=Math.min(2,variants.length))break;
      }
      for(const {r,i} of eligible){
        if(chosen.length>=3)break;
        const key=r.variant+':'+r.seed;if(cases.has(key))continue;
        chosen.push(i);cases.add(key);
      }
      for(const i of chosen)retained.add(i);
    }
    for(let i=records.length-1;i>=0&&retained.size<limit;i--)retained.add(i);
    return records.filter((_,i)=>retained.has(i)).slice(-limit);
  }
  function nextVariant(topic,stats,random=Math.random,mode=null,level=2){
    const variants=topic.variants||['original'];
    const records=Array.isArray(stats?.records)?stats.records:[];
    const counts=variants.map(v=>({v,n:records.filter(r=>r.variant===v&&(!mode||r.mode===mode)&&r.level>=level).length}));
    const min=Math.min(...counts.map(x=>x.n)),pool=counts.filter(x=>x.n===min);
    return pool[Math.min(pool.length-1,Math.floor(Math.max(0,random())*pool.length))].v;
  }
  function objectiveEvidence(statsByTopic,objective){
    const records=Object.entries(statsByTopic||{}).flatMap(([topic,s])=>Array.isArray(s.records)?s.records.map(r=>({...r,topic})):[]).filter(r=>r.objectives?.includes(objective));
    const seen=new Set();
    const independent=records.filter(r=>{
      if(r.mode!=='solve'||r.outcome!=='clean')return false;
      const key=r.topic+':'+r.variant+':'+r.seed+':'+r.level;
      if(seen.has(key))return false;seen.add(key);return true;
    });
    const variety=new Set(independent.map(r=>r.topic+':'+r.variant)),days=new Set(independent.map(r=>r.day||calendarDay(r.date)).filter(Boolean));
    const selfReviewed=records.filter(r=>r.mode==='solve'&&r.methodReview==='checked').length,mixed=independent.filter(r=>r.mixedReview).length;
    return {attempts:records.length,independent:independent.length,variants:variety.size,days:days.size,selfReviewed,mixed,status:independent.length>=3&&variety.size>=2&&days.size>=2&&mixed?'Repeated independent checks':independent.length?'Independent answer checked':selfReviewed?'Written work self-reviewed':records.length?'Practised':'Not practised'};
  }
  function coverage(content,section){
    const families=content.TOPICS.filter(t=>sectionIds(t).includes(section.id));
    const mapped=new Set(families.flatMap(t=>variantsFor(content,t,section.course,section.course==='further'?'further-all':'math-all',section.id).flatMap(v=>t.variantObjectives?.[v]||t.objectives||[])));
    return {families,objectives:section.objectives||[],mapped:(section.objectives||[]).filter(o=>mapped.has(o.id)).length,variants:families.reduce((n,t)=>n+variantsFor(content,t,section.course,section.course==='further'?'further-all':'math-all',section.id).length,0)};
  }

  // Honest calendar-day spaced-review scheduler: expands intervals only across
  // separate calendar days with clean/self-checked practice; resets to 1 day
  // when a scenario needed hints, review, or was marked for revisit.
  const REVIEW_INTERVALS=[1,3,7,14,30];
  function parseDayStamp(day){
    if(typeof day!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(day))return NaN;
    const [y,m,d]=day.split('-').map(Number);
    return Date.UTC(y,m-1,d)/86400000;
  }
  function addDays(day,days){
    const stamp=parseDayStamp(day);
    if(!Number.isFinite(stamp))return '';
    const dt=new Date((stamp+days)*86400000);
    return dt.getUTCFullYear()+'-'+String(dt.getUTCMonth()+1).padStart(2,'0')+'-'+String(dt.getUTCDate()).padStart(2,'0');
  }
  function reviewStatusFor(topic,stats,today=calendarDay()){
    const records=Array.isArray(stats?.records)?stats.records.filter(r=>r.outcome!=='skipped'):[];
    if(!records.length)return null;
    // Collapse per-day outcomes to evaluate honest separate-day retention
    const byDay=new Map();
    for(const r of records){
      const day=r.day||calendarDay(r.date);
      if(!day)continue;
      const strong=(r.outcome==='clean'&&r.methodReview!=='revisit')||(r.outcome==='written'&&r.methodReview==='checked');
      const struggled=r.outcome==='reviewed'||r.outcome==='assisted'||r.methodReview==='revisit';
      const prev=byDay.get(day)||{strong:false,struggled:false,lastVariant:r.variant,lastMode:r.mode};
      byDay.set(day,{strong:prev.strong||strong,struggled:prev.struggled||struggled,lastVariant:r.variant,lastMode:r.mode});
    }
    const days=[...byDay.keys()].sort();
    if(!days.length)return null;
    let stage=0;
    for(const day of days){
      const entry=byDay.get(day);
      if(entry.struggled)stage=0;
      else if(entry.strong)stage=Math.min(REVIEW_INTERVALS.length-1,stage+1);
    }
    const lastDay=days[days.length-1];
    const lastEntry=byDay.get(lastDay);
    const intervalDays=lastEntry.struggled?1:REVIEW_INTERVALS[Math.max(0,stage-1)];
    const dueDay=addDays(lastDay,intervalDays);
    const todayStamp=parseDayStamp(today),dueStamp=parseDayStamp(dueDay),lastStamp=parseDayStamp(lastDay);
    const daysOverdue=Number.isFinite(todayStamp)&&Number.isFinite(dueStamp)?todayStamp-dueStamp:0;
    const reason=lastEntry.struggled?'Needs another independent look':daysOverdue>0?`Delayed revisit (${intervalDays}-day spacing)`:`Scheduled in ${Math.max(0,-daysOverdue)} day${-daysOverdue===1?'':'s'}`;
    return {topicId:topic.id,label:topic.label,section:topic.section,course:topic.course,lastDay,dueDay,intervalDays,daysSince:Number.isFinite(todayStamp)&&Number.isFinite(lastStamp)?Math.max(0,todayStamp-lastStamp):0,daysOverdue,due:Number.isFinite(todayStamp)&&Number.isFinite(dueStamp)&&todayStamp>=dueStamp,needsRevisit:lastEntry.struggled,lastVariant:lastEntry.lastVariant,reason};
  }
  const DIAGNOSTIC_META={
    sign:{label:'Sign reversal',guidance:'Track direction conventions and negative brackets explicitly before simplifying.'},
    complement:{label:'Probability complement (1 − p)',guidance:'Sketch the target tail or event region before reading Φ(z) or summing discrete probabilities.'},
    'angle-units':{label:'Degrees vs radians',guidance:'Confirm whether a calculus or arc/sector formula requires radians before substituting.'},
    'factor-two':{label:'Factor of 2 or ½',guidance:'Check power-rule coefficients, ½r²θ / ½mv² factors, and double-angle identities.'},
    magnitude:{label:'Power-of-10 / unit scaling',guidance:'Verify units and decimal placement by estimating the order of magnitude first.'},
    reciprocal:{label:'Inverted ratio (1 / x)',guidance:'Label numerator and denominator with units before dividing or inverting gradients.'},
    rounding:{label:'Premature rounding',guidance:'Keep at least 2 extra guard digits (or exact expressions) until the final line.'},
    dependency:{label:'Step dependency order',guidance:'Ask which earlier equation produces each quantity before placing the next step.'},
    distractor:{label:'Misconception step chosen',guidance:'Test candidate identities on a small numerical case to spot invalid shortcuts.'},
    'flaw-missed':{label:'Proof flaw diagnosis',guidance:'Check each line’s sign, domain condition, and governing theorem independently.'},
    'lost-root':{label:'Lost root by variable division',guidance:'Never divide both sides by a variable expression that could equal zero — factor instead.'},
    'extraneous-root':{label:'Extraneous root caution',guidance:'Whenever you square both sides or clear variable denominators, substitute roots back into the original equation.'},
    'counterexample-coincidence':{label:'Boundary coincidence',guidance:'Avoid zero or identity special cases when testing whether a universal mathematical claim holds.'},
    'counterexample-domain':{label:'Premise domain condition',guidance:'A valid counterexample must satisfy every precondition of the conjecture while breaking its conclusion.'},
    'constraint-miss':{label:'Inverse model constraint mismatch',guidance:'Hold one parameter fixed while adjusting the other to separate intercept, slope, and symmetry effects.'},
    'circular-proof':{label:'Circular proof assumption',guidance:'Never assume the statement for k + 1 (or the conclusion itself) inside the step that is supposed to prove it.'},
    'base-case-skip':{label:'Invalid or missing base case',guidance:'Mathematical induction requires explicitly verifying the smallest starting value n₀ before the inductive step.'},
    'logic-gap':{label:'Unjustified proof transition',guidance:'Each deductive line must invoke either an explicit hypothesis, a definition, or a previously established step.'},
    'ecf-cascade':{label:'Carried-forward dependency slip',guidance:'In multi-part questions, verify Part (a) before substituting it forward — an early slip cascades into every downstream part.'},
    'mental-model-gap':{label:'Mental visualisation mismatch',guidance:'Before peeking at the graph, test f(0), end behaviour as x grows, and the sign of f′(x) in your head to anchor the shape.'},
    calculation:{label:'Numerical evaluation slip',guidance:'Substitute your final value back into the original model equation as a sanity check.'}
  };
  function safeDiagnosticEntry(entry){
    if(!entry||typeof entry!=='object'||typeof entry.code!=='string'||!DIAGNOSTIC_META[entry.code])return null;
    if(typeof entry.topicId!=='string'||!entry.topicId)return null;
    const date=typeof entry.date==='string'?entry.date.slice(0,40):new Date().toISOString();
    const day=typeof entry.day==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(entry.day)?entry.day:calendarDay(date);
    return {
      code:entry.code,
      topicId:entry.topicId.slice(0,80),
      sectionId:typeof entry.sectionId==='string'?entry.sectionId.slice(0,40):'',
      course:entry.course==='further'?'further':'mathematics',
      mode:['arrange','select','complete','critique','counterexample','synthesize','proof','synoptic','mindseye','solve'].includes(entry.mode)?entry.mode:'solve',
      date,day
    };
  }
  function summarizeDiagnostics(entries,content,course=null){
    const list=(Array.isArray(entries)?entries:[]).filter(e=>e&&DIAGNOSTIC_META[e.code]&&(!course||e.course===course));
    const grouped=new Map();
    for(const e of list){
      const bucket=grouped.get(e.code)||{code:e.code,...DIAGNOSTIC_META[e.code],count:0,recentDay:e.day||'',topicCounts:new Map()};
      bucket.count+=1;
      if((e.day||'')>bucket.recentDay)bucket.recentDay=e.day||'';
      bucket.topicCounts.set(e.topicId,(bucket.topicCounts.get(e.topicId)||0)+1);
      grouped.set(e.code,bucket);
    }
    return [...grouped.values()].map(b=>({
      code:b.code,
      label:b.label,
      guidance:b.guidance,
      count:b.count,
      recentDay:b.recentDay,
      topics:[...b.topicCounts.entries()].sort((a,c)=>c[1]-a[1]).slice(0,4).map(([id,count])=>{
        const meta=content?.TOPICS?.find(t=>t.id===id);
        return {id,topicId:id,label:meta?.label||id,section:meta?.section||'',count};
      })
    })).sort((a,b)=>b.count-a.count||b.recentDay.localeCompare(a.recentDay));
  }
  function dueReviewsFor(content,statsByTopic,course,routeId,today=calendarDay(),diagnostics=[]){
    const topics=topicsFor(content,course,routeId,'all');
    const diagByTopic=new Map();
    for(const d of (Array.isArray(diagnostics)?diagnostics:[])){
      if(!d||!DIAGNOSTIC_META[d.code])continue;
      const arr=diagByTopic.get(d.topicId)||[];
      arr.push(d);
      diagByTopic.set(d.topicId,arr);
    }
    return topics.map(t=>{
      const status=reviewStatusFor(t,statsByTopic?.[t.id],today);
      const tDiags=diagByTopic.get(t.id)||[];
      const topCode=tDiags.length?Object.entries(tDiags.reduce((m,d)=>{m[d.code]=(m[d.code]||0)+1;return m;},{})).sort((a,b)=>b[1]-a[1])[0]:null;
      const diagNote=topCode&&topCode[1]>=2?`Recurring pattern: ${DIAGNOSTIC_META[topCode[0]].label} (${topCode[1]}×)`:null;
      if(status){
        const boosted=status.due||Boolean(diagNote);
        return {...status,due:boosted,hasPattern:Boolean(diagNote),patternCode:topCode?topCode[0]:null,reason:diagNote?`${status.reason} · ${diagNote}`:status.reason};
      }
      if(diagNote){
        const lastDay=tDiags[tDiags.length-1]?.day||today;
        return {topicId:t.id,label:t.label,section:t.section,course:t.course,lastDay,dueDay:today,intervalDays:1,daysSince:0,daysOverdue:0,due:true,needsRevisit:true,hasPattern:true,patternCode:topCode[0],lastVariant:null,reason:diagNote};
      }
      return null;
    }).filter(item=>item&&item.due).sort((a,b)=>Number(b.hasPattern)-Number(a.hasPattern)||Number(b.needsRevisit)-Number(a.needsRevisit)||b.daysOverdue-a.daysOverdue);
  }
  function buildConceptGraph(content,statsByTopic={},diagnostics=[],course='mathematics'){
    const sections=sectionsFor(content,course,course==='further'?'further-all':'math-all');
    const secSet=new Set(sections.map(s=>s.id));
    const secMap=new Map(sections.map(s=>[s.id,s]));
    const diagList=(Array.isArray(diagnostics)?diagnostics:[]).filter(d=>d&&DIAGNOSTIC_META[d.code]);
    const diagBySection=new Map();
    for(const d of diagList){
      const secId=d.sectionId||content?.TOPICS?.find(t=>t.id===d.topicId)?.section||'';
      if(!secId)continue;
      const arr=diagBySection.get(secId)||[];
      arr.push(d);
      diagBySection.set(secId,arr);
    }
    const depthCache=new Map();
    const resolveLayer=(id,visiting=new Set())=>{
      if(depthCache.has(id))return depthCache.get(id);
      if(visiting.has(id))return 0;
      visiting.add(id);
      const s=secMap.get(id);
      const inCoursePrereqs=(s?.prerequisites||[]).filter(pid=>secSet.has(pid));
      const layer=inCoursePrereqs.length?1+Math.max(...inCoursePrereqs.map(pid=>resolveLayer(pid,visiting))):0;
      visiting.delete(id);
      depthCache.set(id,layer);
      return layer;
    };
    const nodes=sections.map(s=>{
      const fam=content.TOPICS.filter(t=>sectionIds(t).includes(s.id));
      const attempted=fam.reduce((sum,t)=>sum+(statsByTopic?.[t.id]?.attempted||0),0);
      const independent=fam.reduce((sum,t)=>sum+(statsByTopic?.[t.id]?.cleanByMode?.solve||0),0);
      const localDiags=diagBySection.get(s.id)||[];
      const inCoursePrereqs=(s.prerequisites||[]).filter(pid=>secSet.has(pid));
      const crossCoursePrereqs=(s.prerequisites||[]).filter(pid=>!secSet.has(pid));
      return {
        id:s.id,
        shortCode:s.id.split('-')[1]||s.id,
        label:s.label,
        component:s.component,
        group:fam[0]?.group||'Pure',
        primaryTopicId:fam[0]?.id||null,
        prerequisites:inCoursePrereqs,
        crossCoursePrereqs,
        dependents:[],
        layer:resolveLayer(s.id),
        attempted,
        independent,
        diagnosticCount:localDiags.length,
        bridgeFor:[],
        status:localDiags.length>=2?'bridge':independent>0?'strong':attempted>0?'practised':'unexplored'
      };
    });
    const nodeMap=new Map(nodes.map(n=>[n.id,n]));
    const edges=[];
    for(const n of nodes){
      for(const pid of n.prerequisites){
        const parent=nodeMap.get(pid);
        if(parent){
          parent.dependents.push(n.id);
          edges.push({from:pid,to:n.id});
          if(n.diagnosticCount>=2){
            parent.bridgeFor.push(n.id);
            if(parent.status!=='strong')parent.status='bridge';
          }
        }
      }
    }
    const maxLayer=nodes.reduce((m,n)=>Math.max(m,n.layer),0);
    const layers=Array.from({length:maxLayer+1},(_,l)=>nodes.filter(n=>n.layer===l));
    return {course,nodes,edges,layers};
  }
  function findFoundationBridge(content,topicId,diagnostics=[]){
    const meta=content?.TOPICS?.find(t=>t.id===topicId);
    if(!meta)return null;
    const sec=content?.SECTIONS?.find(s=>s.id===meta.section);
    if(!sec||!Array.isArray(sec.prerequisites)||!sec.prerequisites.length)return null;
    const prereqId=sec.prerequisites[0];
    const prereqSec=content?.SECTIONS?.find(s=>s.id===prereqId);
    if(!prereqSec)return null;
    const prereqTopic=content?.TOPICS?.find(t=>sectionIds(t).includes(prereqId));
    return {
      fromTopicId:topicId,
      fromSection:sec.id,
      bridgeSection:prereqSec.id,
      bridgeLabel:prereqSec.label,
      bridgeTopicId:prereqTopic?.id||null,
      bridgeCourse:prereqSec.course
    };
  }
  function safeNotebookEntry(entry){
    if(!entry||typeof entry!=='object'||typeof entry.topicId!=='string'||!entry.topicId)return null;
    const date=typeof entry.date==='string'?entry.date.slice(0,40):new Date().toISOString();
    const day=typeof entry.day==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(entry.day)?entry.day:calendarDay(date);
    return {
      id:typeof entry.id==='string'&&entry.id?entry.id.slice(0,64):`${entry.topicId}-${Date.now()}`,
      topicId:entry.topicId.slice(0,80),
      sectionId:typeof entry.sectionId==='string'?entry.sectionId.slice(0,40):'',
      course:entry.course==='further'?'further':'mathematics',
      title:String(entry.title||'Mathematical note').slice(0,140),
      question:String(entry.question||'').slice(0,400),
      givens:Array.isArray(entry.givens)?entry.givens.filter(x=>typeof x==='string').slice(0,8).map(x=>x.slice(0,220)):[],
      working:String(entry.working||'').slice(0,4000),
      reflection:String(entry.reflection||'').slice(0,1200),
      insight:String(entry.insight||'').slice(0,500),
      mode:['arrange','select','complete','critique','counterexample','synthesize','proof','synoptic','mindseye','solve'].includes(entry.mode)?entry.mode:'solve',
      outcome:['clean','assisted','reviewed','skipped','written'].includes(entry.outcome)?entry.outcome:'reviewed',
      methodReview:['checked','revisit'].includes(entry.methodReview)?entry.methodReview:null,
      date,day
    };
  }
  function formatNotebookMarkdown(entries){
    const header='# Emergent Mathematics — Written Portfolio & Insights\n\nExported '+calendarDay()+'\n\n';
    if(!Array.isArray(entries)||!entries.length)return header+'_No notebook entries saved yet._\n';
    return header+entries.map(e=>[
      `## ${e.title} (${e.day})`,
      e.sectionId?`- **Syllabus section:** ${e.sectionId}`:'',
      `- **Mode & outcome:** ${e.mode} · ${e.outcome}${e.methodReview?' · written work '+e.methodReview:''}`,
      e.question?`\n**Question:** ${e.question}`:'',
      e.givens.length?`\n**Model givens:**\n${e.givens.map(g=>'- '+g).join('\n')}`:'',
      e.working?`\n**My working:**\n\n${e.working}`:'',
      e.reflection?`\n**What-if & personal takeaway:**\n\n${e.reflection}`:'',
      e.insight?`\n**Key connection:** ${e.insight}`:'',
      '\n---\n'
    ].filter(Boolean).join('\n')).join('\n');
  }

  return {COURSES,COMPONENTS,ROUTES,EXPECTED_SECTIONS,REVIEW_INTERVALS,DIAGNOSTIC_META,route,sectionIds,sectionsFor,topicsFor,variantsFor,routeForSection,calendarDay,emptyEvidence,safeRecord,supportFor,trimRecords,nextVariant,objectiveEvidence,coverage,reviewStatusFor,dueReviewsFor,safeDiagnosticEntry,summarizeDiagnostics,buildConceptGraph,findFoundationBridge,safeNotebookEntry,formatNotebookMarkdown};
});
