'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const Curriculum=require('../emergent-mathematics/curriculum.js');
const Engine=require('../emergent-mathematics/engine.js');
const K=require('../emergent-mathematics/content-kit.js');
const content=()=>require('../emergent-mathematics/content.js');

test('formal course routes keep qualifications and AS-only content separate',()=>{
  assert.deepEqual(Curriculum.route('math-mechanics').components,['P1','P3','M1','S1']);
  assert.deepEqual(Curriculum.route('math-statistics').components,['P1','P3','S1','S2']);
  assert.deepEqual(Curriculum.route('math-as-pure').components,['P1','P2']);
  assert.deepEqual(Curriculum.route('further-all').components,['FP1','FP2','FM','FS']);
  for(const route of Curriculum.ROUTES){
    if(route.course==='mathematics')assert.ok(route.components.every(c=>!c.startsWith('F')));
    else assert.ok(route.components.every(c=>c.startsWith('F')));
  }
  assert.equal(Curriculum.EXPECTED_SECTIONS.length,62);
});

function record(variant,seed,extra={}){return {variant,seed,level:2,mode:'arrange',outcome:'clean',date:'2026-12-05T10:00:00Z',objectives:['objective'],...extra};}
test('evidence needs distinct cases and question structures before reducing support',()=>{
  const topic={variants:['direct','inverse']},stats=Curriculum.emptyEvidence();
  stats.cleanByMode.arrange=100;
  assert.equal(Curriculum.supportFor(topic,stats,2),'arrange','Old aggregate totals are not fabricated variety evidence.');
  stats.records=[record('direct',1),record('direct',2),record('direct',3)];
  assert.equal(Curriculum.supportFor(topic,stats,2),'arrange');
  stats.records.push(record('inverse',4,{outcome:'assisted'}));
  assert.equal(Curriculum.supportFor(topic,stats,2),'arrange');
  stats.records.push(record('inverse',5));
  assert.equal(Curriculum.supportFor(topic,stats,2),'select');
  assert.equal(Curriculum.supportFor(topic,stats,3),'arrange','Easier numerical work must not silently promote a higher selected level.');
  stats.records=[record('direct',1),record('direct',1),record('inverse',1)];
  assert.equal(Curriculum.supportFor(topic,stats,2),'arrange','Repeated copies of the same case do not satisfy three cases.');
});
test('evidence separates written self-review from automatic numerical success',()=>{
  const stats={family:{records:[record('proof',1,{mode:'solve',outcome:'written',methodReview:'checked'})]}};
  const actual=Curriculum.objectiveEvidence(stats,'objective');
  assert.equal(actual.independent,0);assert.equal(actual.selfReviewed,1);assert.equal(actual.status,'Written work self-reviewed');
  stats.family.records=[record('direct',1,{mode:'solve'}),record('inverse',2,{mode:'solve'}),record('direct',3,{mode:'solve'})];
  assert.equal(Curriculum.objectiveEvidence(stats,'objective').status,'Independent answer checked');
  stats.family.records.push(record('inverse',4,{mode:'solve',date:'2026-12-06T09:00:00Z'}));
  assert.equal(Curriculum.objectiveEvidence(stats,'objective').status,'Independent answer checked','Varied guided topic selection alone is not mixed review.');
  stats.family.records.push(record('inverse',5,{mode:'solve',date:'2026-12-06T09:10:00Z',mixedReview:true}));
  assert.equal(Curriculum.objectiveEvidence(stats,'objective').status,'Repeated independent checks');
});
test('independent evidence uses distinct cases and the learner calendar day',()=>{
  const sameDay={family:{records:[
    record('direct',1,{mode:'solve',date:'2026-12-05T23:58:00Z',day:'2026-12-06'}),
    record('inverse',2,{mode:'solve',date:'2026-12-05T23:59:00Z',day:'2026-12-06'}),
    record('direct',3,{mode:'solve',date:'2026-12-06T00:01:00Z',day:'2026-12-06',mixedReview:true})
  ]}};
  assert.equal(Curriculum.objectiveEvidence(sameDay,'objective').days,1);
  assert.equal(Curriculum.objectiveEvidence(sameDay,'objective').status,'Independent answer checked');
  sameDay.family.records.push({...sameDay.family.records[0],date:'2026-12-07T00:00:00Z',day:'2026-12-07'});
  assert.equal(Curriculum.objectiveEvidence(sameDay,'objective').independent,3,'Revisiting the identical case cannot create new independent-case evidence.');
  assert.equal(Curriculum.safeRecord(sameDay.family.records[0]).day,'2026-12-06');
});
test('question selection balances real variants independently of changing numbers',()=>{
  const topic={variants:['direct','inverse','interpret']};
  const stats={records:[record('direct',1),record('direct',2),record('inverse',3)]};
  assert.equal(Curriculum.nextVariant(topic,stats,()=>0,'arrange',2),'interpret');
  assert.equal(Curriculum.nextVariant(topic,stats,()=>1,'arrange',2),'interpret');
  assert.ok(topic.variants.includes(Curriculum.nextVariant(topic,stats,()=>.99,'solve',2)));
});
test('bounded history retains genuine completed support-stage evidence',()=>{
  const topic={section:'9709-1.1',variants:['direct','inverse']},stats=Curriculum.emptyEvidence();
  for(const mode of ['arrange','select','complete'])for(let i=0;i<3;i++)stats.records.push(record(i%2?'inverse':'direct',i,{mode}));
  assert.equal(Curriculum.supportFor(topic,stats,2),'solve');
  for(let i=0;i<600;i++){
    stats.records.push(record(i%2?'inverse':'direct',100+i,{mode:'solve'}));
    stats.records=Curriculum.trimRecords(topic,stats.records);
  }
  assert.equal(stats.records.length,300);
  assert.equal(Curriculum.supportFor(topic,stats,2),'solve');
  assert.equal(Curriculum.supportFor(topic,stats,3),'arrange','Preserving evidence cannot invent a higher numerical setting.');
});
test('saved evidence is bounded and invalid assessment claims are rejected',()=>{
  assert.equal(Curriculum.safeRecord({mode:'solved',outcome:'mastered'}),null);
  const safe=Curriculum.safeRecord(record('x'.repeat(500),1,{methodReview:'teacher-certified',mixedReview:'true',objectives:['a',7,null]}));
  assert.equal(safe.variant.length,100);assert.equal(safe.methodReview,null);assert.equal(safe.mixedReview,false);assert.deepEqual(safe.objectives,['a']);
});
test('additional expression functions preserve strict parsing and domains',()=>{
  assert.equal(Engine.parseNumber('fact(6)/(fact(2)*fact(4))'),15);
  assert.ok(Math.abs(Engine.parseNumber('cosh(2)^2-sinh(2)^2')-1)<1e-12);
  assert.ok(Math.abs(Engine.parseNumber('asinh(sinh(1.2))')-1.2)<1e-12);
  for(const bad of ['fact(-1)','fact(2.5)','fact(171)','acosh(0)','atanh(1)','sinh.constructor(1)','2;alert(1)'])assert.equal(Engine.parseNumber(bad),null,bad);
});
test('normal numerical helper agrees with standard quantiles and complements',()=>{
  for(const [z,p] of [[0,.5],[1,.841344746068543],[-1,.158655253931457],[1.95996398454005,.975],[2.5758293035489,.995]])assert.ok(Math.abs(K.normalCDF(z)-p)<1e-14);
  for(const [z,p] of [[-5,2.866515718791933e-7],[-8,6.220960574271784e-16],[-12,1.776482112077653e-33]])assert.ok(Math.abs(K.normalCDF(z)/p-1)<1e-12,'Tail cancellation at '+z);
  for(const p of [.001,.01,.1,.5,.9,.99,.999])assert.ok(Math.abs(K.normalCDF(K.inverseNormal(p))-p)<1e-12);
  assert.throws(()=>K.inverseNormal(0));assert.throws(()=>K.inverseNormal(1));
});
test('missing-value feedback does not quote calculations concealed by the expanded exercise',()=>{
  const p={concealWorkedValues:true,steps:[K.step('calc','The result is 123.456','Calculate from the model.'),K.step('blank','Answer=123.456','State the answer.',['calc'],K.gap('Answer=',123.456))],distractors:[]};
  const check=Engine.validateOrder(p,['blank','calc'],{}, {gapStepId:'blank'});
  assert.equal(check.kind,'dependency');assert.doesNotMatch(check.message,/123\.456/);assert.match(check.message,/Answer=\?/);
});

test('all official section headings and declared learning objectives have executable practice',()=>{
  const C=content();
  assert.equal(new Set(C.SECTIONS.map(s=>s.id)).size,C.SECTIONS.length);
  for(const id of Curriculum.EXPECTED_SECTIONS)assert.ok(C.SECTIONS.some(s=>s.id===id),id);
  assert.equal(C.SECTIONS.filter(s=>s.course==='mathematics').length,38);
  assert.equal(C.SECTIONS.filter(s=>s.course==='further').length,24);
  const objectiveIds=new Set();
  for(const section of C.SECTIONS){
    assert.ok(section.objectives.length>0,section.id+' has objectives');
    const coverage=Curriculum.coverage(C,section);
    assert.ok(coverage.families.length,section.id+' has exercises');
    assert.equal(coverage.mapped,coverage.objectives.length,section.id+' has an unmapped objective');
    for(const objective of section.objectives){assert.ok(!objectiveIds.has(objective.id),'Duplicate objective '+objective.id);objectiveIds.add(objective.id);assert.ok(objective.text.length>10);}
    for(const prerequisite of section.prerequisites||[])assert.ok(C.SECTIONS.some(s=>s.id===prerequisite),section.id+' prerequisite '+prerequisite);
  }
  const practised=new Set();
  for(const topic of C.TOPICS)for(const variant of topic.variants){
    const p=C.generate(topic.id,2,452,variant);
    for(const id of p.objectives||[]){assert.ok(objectiveIds.has(id),topic.id+' undeclared objective '+id);practised.add(id);}
  }
  for(const id of objectiveIds)assert.ok(practised.has(id),'Metadata without an executable objective: '+id);
});

test('every question variant has checkable answers, coherent dependencies and a reproducible model',()=>{
  const C=content();
  for(const topic of C.TOPICS)for(const variant of topic.variants)for(const level of [1,2,3])for(const seed of [7,103,2003]){
    const label=topic.id+'/'+variant+'/'+level+'/'+seed;
    const p=C.generate(topic.id,level,seed,variant),seen=new Set();
    assert.equal(p.topicId,topic.id,label);assert.equal(p.variantId,variant,label);
    assert.deepEqual(p.objectives,topic.variantObjectives[variant],label+' objective map varies unexpectedly with values');
    assert.ok(p.question&&p.givens.length&&p.steps.length>=2,label);
    assert.ok(p.distractors.length>=1,label+' needs a meaningful misconception');
    for(const step of p.steps){assert.ok(!seen.has(step.id),label+' duplicate step');for(const prior of step.requires||[])assert.ok(seen.has(prior),label+' unmet prerequisite '+prior);seen.add(step.id);}
    assert.ok(p.steps.some(s=>s.requires.length),label+' needs a real reasoning dependency');
    assert.equal(new Set([...p.steps,...p.distractors].map(s=>s.id)).size,p.steps.length+p.distractors.length,label+' duplicate card');
    assert.ok(Engine.validateOrder(p,p.steps.map(s=>s.id)).ok,label+' canonical reasoning invalid');
    const alternatives=[],remaining=p.steps.slice();
    while(remaining.length){const ready=remaining.filter(s=>s.requires.every(id=>alternatives.includes(id)));assert.ok(ready.length,label+' cyclic dependencies');const selected=ready.at(-1);alternatives.push(selected.id);remaining.splice(remaining.indexOf(selected),1);}
    assert.ok(Engine.validateOrder(p,alternatives).ok,label+' valid alternative rejected');
    assert.ok(Engine.checkAnswers(p,p.answers.map(a=>String(a.value))).ok,label+' exact answers rejected');
    assert.ok(Engine.checkAnswers(p,p.answers.map(a=>a.value.toFixed(a.precision))).ok,label+' rounded answers rejected');
    assert.ok(!Engine.checkAnswers(p,p.answers.map(a=>String(a.value+Math.max(1,a.tolerance*100)))).ok,label+' wrong answers accepted');
    const gaps=p.steps.filter(s=>s.gap);assert.ok(gaps.length,label+' missing-value exercise absent');
    for(const s of gaps){assert.ok(Number.isFinite(s.gap.value),label+' invalid gap');assert.ok(Engine.validateOrder(p,alternatives,{[s.id]:String(s.gap.value)},{gapStepId:s.id}).ok,label+' correct gap rejected');}
    if(p.assessment==='written')assert.ok(p.rubric?.length,label+' needs written review criteria');
    if(p.rubric?.length)assert.equal(p.assessment,'written',label+' has substantive written criteria and must not certify them with numerical checks');
    const scene=p.scene;assert.ok(scene.xMax>scene.xMin&&scene.yMax>scene.yMin&&scene.tMax>scene.tMin,label+' invalid plot bounds');
    assert.ok(scene.curves?.length,label+' missing model curves');
    // Restricted inverses and piecewise curves intentionally leave part of the
    // common coordinate window undefined. Check that each has a drawable part;
    // never extend a mathematical domain just to fill the plotting rectangle.
    for(const curve of scene.curves){let finite=0;for(let i=0;i<=100;i++){const v=curve.fn(scene.xMin+(scene.xMax-scene.xMin)*i/100);if(Number.isFinite(v))finite++;}assert.ok(finite>=2,label+' has no drawable model interval');}
    assert.deepEqual(C.generate(topic.id,level,seed,variant).answers,p.answers,label+' unreproducible answers');
  }
});

test('selected routes never silently include unrelated course material',()=>{
  const C=content();
  for(const route of Curriculum.ROUTES){
    const sections=Curriculum.sectionsFor(C,route.course,route.id);
    assert.ok(sections.length);assert.ok(sections.every(s=>route.components.includes(s.component)));
    const choices=Curriculum.topicsFor(C,route.course,route.id);
    assert.ok(choices.length);assert.ok(choices.every(t=>t.course===route.course));
    const allowed=new Set(sections.map(s=>s.id));
    for(const topic of choices)for(const variant of Curriculum.variantsFor(C,topic,route.course,route.id))assert.ok((topic.variantSections?.[variant]||Curriculum.sectionIds(topic)).some(id=>allowed.has(id)),topic.id+'/'+variant+' outside '+route.id);
  }
  assert.equal(Curriculum.routeForSection(C,'math-as-pure','9709-2.4'),'math-as-pure');
  assert.equal(Curriculum.routeForSection(C,'math-as-pure','9709-1.7'),'math-as-pure');
  assert.equal(Curriculum.routeForSection(C,'math-as-pure','9709-6.1'),'math-all');
  assert.equal(Curriculum.routeForSection(C,'further-as-mechanics','9231-3.2'),'further-as-mechanics');
  assert.equal(Curriculum.routeForSection(C,'further-as-mechanics','9709-4.1'),'math-all');
});
