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
    if(!record||typeof record!=='object'||!['arrange','select','complete','solve'].includes(record.mode)||!['clean','assisted','reviewed','skipped','written'].includes(record.outcome))return null;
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
  return {COURSES,COMPONENTS,ROUTES,EXPECTED_SECTIONS,route,sectionIds,sectionsFor,topicsFor,variantsFor,routeForSection,calendarDay,emptyEvidence,safeRecord,supportFor,trimRecords,nextVariant,objectiveEvidence,coverage};
});
