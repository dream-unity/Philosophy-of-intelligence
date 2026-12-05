'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {TOPICS:ALL_TOPICS, generate} = require('../emergent-mathematics/content.js');
// Retain the original mathematical regression checks. Expanded packs have
// separate objective and invariant tests, including discontinuous domains.
const TOPICS=ALL_TOPICS.filter(t=>t.variants.length===1&&t.variants[0]==='original');

function close(actual, expected, tolerance=1e-8) {
  assert.ok(Number.isFinite(actual) && Number.isFinite(expected), 'Nonfinite numerical result');
  assert.ok(Math.abs(actual-expected) <= tolerance*Math.max(1,Math.abs(expected)), `${actual} is not close to ${expected}`);
}
function cases(topic,check) {
  for(let level=1;level<=3;level++)for(let seed=1;seed<=60;seed++) {
    const p=generate(topic,level,seed);
    try {check(p,p.scene.params,p.answers.map(a=>a.value));}
    catch(error){error.message=`${topic}, level ${level}, seed ${seed}: ${error.message}`;throw error;}
  }
}
function derivative(f,t,h=1e-4){return (f(t+h)-f(t-h))/(2*h);}
function simpson(f,a,b,n=600){let sum=f(a)+f(b);for(let i=1;i<n;i++)sum+=(i%2?4:2)*f(a+(b-a)*i/n);return sum*(b-a)/(3*n);}

test('all seeded problems have finite mathematics, complete dependencies, and actionable numeric gaps',()=>{
  assert.equal(TOPICS.length,20);
  for(const topic of TOPICS)cases(topic.id,p=>{
    const seen=new Set();
    for(const s of p.steps){assert.ok(!seen.has(s.id));for(const dep of s.requires)assert.ok(seen.has(dep),`Unmet prerequisite ${dep}`);seen.add(s.id);}
    assert.ok(p.steps.some(s=>s.gap));
    for(const s of p.steps.filter(s=>s.gap)){assert.ok(Number.isFinite(s.gap.value));assert.ok(s.gap.precision>=0);assert.ok(s.gap.before.trim());assert.ok(s.gap.tolerance>0);}
    for(const a of p.answers){assert.ok(Number.isFinite(a.value));assert.ok(a.tolerance>0);const rounded=Number(a.value.toFixed(a.precision));assert.ok(Math.abs(a.value-rounded)<=a.tolerance);}
    assert.ok(p.scene.xMax>p.scene.xMin);assert.ok(p.scene.yMax>p.scene.yMin);assert.ok(p.scene.tMax>p.scene.tMin);
    for(const c of p.scene.curves)for(let i=0;i<=24;i++)assert.ok(Number.isFinite(c.fn(p.scene.xMin+i*(p.scene.xMax-p.scene.xMin)/24)));
    assert.equal(new Set([...p.steps,...p.distractors].map(s=>s.id)).size,p.steps.length+p.distractors.length);
    assert.deepEqual(generate(p.topicId,p.level,p.seed).answers,p.answers,'Seed must reproduce answers');
  });
});

test('quadratic maximum agrees with height, stationary velocity and ground endpoint',()=>cases('quadratic',(p,s,a)=>{
  close(s.height(a[0]),a[1]);close(derivative(s.height,a[0]),0,1e-7);close(s.height(p.scene.tMax),0,1e-7);
  assert.ok(s.height(a[0]-0.1)<a[1] && s.height(a[0]+0.1)<a[1]);
}));
test('both graph intersection answers satisfy both defining equations',()=>cases('intersections',(p,s,a)=>{
  assert.ok(a[0]<a[1]);for(const x of a)close(p.scene.curves[0].fn(x),p.scene.curves[1].fn(x));
}));
test('composite answer is the output of the depicted transformation',()=>cases('functions',(p,s,a)=>{
  close(s.transformOutput(s.initialInput),a[0]);close(p.scene.curves[1].fn(s.initialInput),a[0]);
}));
test('sector areas match radius and exact final angular displacement',()=>cases('radians',(p,s,a)=>{
  close(s.radius*s.radius*s.angle(p.scene.tMax)/2,a[0]);close(p.scene.curves[0].fn(p.scene.tMax),a[0]);
}));
test('trigonometric solutions are distinct crossings in the given interval',()=>cases('trigonometry',(p,s,a)=>{
  assert.ok(a[0]>=0 && a[0]<a[1] && a[1]<p.scene.tMax);
  for(const t of a)close(s.height(t),s.targetHeight);assert.ok(derivative(s.height,a[0])>0);assert.ok(derivative(s.height,a[1])<0);
}));
test('arithmetic accumulation equals the sum of the actual delivery terms',()=>cases('arithmetic',(p,s,a)=>{
  const sum=Array.from({length:s.count},(_,i)=>s.term(i+1)).reduce((x,y)=>x+y,0);
  close(sum,a[0]);close(s.sum(s.count),a[0]);
}));
test('geometric sum converges to the answer and every term uses the stated ratio',()=>cases('geometric',(p,s,a)=>{
  assert.ok(s.ratio>0&&s.ratio<1);close(s.term(2)/s.term(1),s.ratio);close(s.sum(100),a[0]);assert.ok(s.sum(10)<a[0]);
}));
test('sphere volume rate is both the numerical derivative and the requested answer',()=>cases('rates',(p,s,a)=>{
  const dr=(s.radius(p.scene.tMax)-s.radius(0))/p.scene.tMax,t=(s.requestedRadius-s.radius(0))/dr;
  close(s.rate(t),a[0]);close(derivative(s.amount,t),s.rate(t),1e-6);
}));
test('integration accumulation differentiates back to the inlet rate',()=>cases('integration',(p,s,a)=>{
  close(s.amount(0),0);close(s.amount(p.scene.tMax),a[0]);close(derivative(s.amount,p.scene.tMax/2),s.rate(p.scene.tMax/2),1e-7);
}));
test('exponential threshold time satisfies the original decay equation',()=>cases('exponential',(p,s,a)=>{
  close(s.value(0),s.initial);close(s.value(a[0]),s.target);assert.ok(a[0]>0&&s.value(p.scene.tMax)<s.target);
}));
test('fixed-point iteration converges to an actual root and starts away from it',()=>cases('iteration',(p,s,a)=>{
  close(s.equation(a[0]),0,1e-7);assert.ok(Math.abs(s.equation(s.iterations[0]))>1e-8);close(s.iterations.at(-1),a[0],1e-7);
}));
test('vector answer lies on both paths with distinct independent parameters',()=>cases('vectors',(p,s,a)=>{
  const lambda=(a[0]-s.origin[0])/s.direction[0],mu=(a[0]-s.secondOrigin[0])/s.secondDirection[0];
  close(s.position(lambda)[0],a[0]);close(s.position(lambda)[1],a[1]);close(s.secondPosition(mu)[0],a[0]);close(s.secondPosition(mu)[1],a[1]);assert.notEqual(lambda,mu);
}));
test('differential-equation solution differentiates to its stated inflow',()=>cases('differential',(p,s,a)=>{
  const t=p.scene.tMax/1.5;close(s.amount(t),a[0]);close(derivative(s.amount,t),s.rate(t),1e-6);assert.ok(s.amount(0)<s.amount(t)&&s.amount(t)<s.capacity);
}));
test('complex animation endpoints and magnitudes satisfy complex multiplication',()=>cases('complex',(p,s,a)=>{
  const [x,y]=s.direction,[u,v]=s.multiplier;
  close(a[0],x*u-y*v);close(a[1],x*v+y*u);close(s.position(0)[0],x);close(s.position(0)[1],y);close(s.position(1)[0],a[0]);close(s.position(1)[1],a[1]);close(Math.hypot(...a),Math.hypot(x,y)*Math.hypot(u,v));
}));
test('both complex components remain visible throughout the transformation',()=>cases('complex',p=>{
  const s=p.scene;
  for(const component of s.curves)for(let i=0;i<=100;i++){
    const value=component.fn(i/100);
    assert.ok(value>=s.yMin && value<=s.yMax,`${component.label} is clipped at transformation fraction ${i/100}`);
  }
}));
test('force and motion share the same acceleration',()=>cases('forces',(p,s,a)=>{
  close((s.force-s.friction)/s.mass,a[0]);close(derivative(s.velocity,2),a[0]);close(derivative(s.position,2),s.velocity(2),1e-7);
}));
test('collision animation is continuous and conserves signed momentum',()=>cases('momentum',(p,s,a)=>{
  const t=s.collisionTime;assert.notEqual(s.mass1,s.mass2);close(s.position(t),s.secondPosition(t));close(s.position(t+1),s.secondPosition(t+1));
  close(s.mass1*s.velocity(0)+s.mass2*s.secondVelocity(0),(s.mass1+s.mass2)*a[0]);close(s.velocity(p.scene.tMax),a[0]);close(derivative(s.position,t+1),a[0],1e-7);
}));
test('lift power accounts for height and changing kinetic energy',()=>cases('energy',(p,s,a)=>{
  const T=p.scene.tMax,h=s.position(T),u=s.velocity(0),v=s.velocity(T);
  close((s.mass*10*h+s.mass*(v*v-u*u)/2)/T,a[0]);close(s.force*h/T,a[0]);close(h,(u+v)*T/2);
}));
test('without-replacement probabilities form the exact two-draw distribution',()=>cases('probability',(p,s,a)=>{
  close([0,1,2].reduce((sum,x)=>sum+s.probability(x),0),1);close(s.marked/s.population*(s.marked-1)/(s.population-1),a[0]);close(s.probability(2),a[0]);
}));
test('binomial probabilities normalise and have the stated mean',()=>cases('binomial',(p,s,a)=>{
  let total=0,mean=0;for(let k=0;k<=s.trials;k++){total+=s.probability(k);mean+=k*s.probability(k);}
  close(total,1);close(mean,s.trials*s.p);close(s.probability(s.successes),a[0]);assert.ok(s.successes>0&&s.successes<s.trials);
}));
test('normal tail answer matches independent density quadrature',()=>cases('normal',(p,s,a)=>{
  const integral=simpson(s.probability,s.threshold,s.mean+8*s.sd);
  close(integral,a[0],2e-7);assert.ok(a[0]>0&&a[0]<1);
}));
test('distractors do not supply the solved values needed by missing-value exercises',()=>{
  for(const [topic,id] of [['intersections','one-root'],['trigonometry','principal'],['arithmetic','last-times-n'],['forces','add-friction'],['energy','time-multiply']]){
    cases(topic,p=>{
      const card=p.distractors.find(step=>step.id===id);
      assert.doesNotMatch(card.math,/\d/,'This misconception must remain symbolic rather than include the calculated missing value.');
    });
  }
  cases('normal',p=>assert.match(p.distractors.find(step=>step.id==='wrong-tail').math,/Φ\(z\)/,'A wrong-tail card must not identify the required standardised value.'));
});
test('normal reference table supports every generated threshold without identifying its standardised value',()=>{
  const references=new Set(),requiredZ=new Set();
  cases('normal',(p,s)=>{
    const reference=p.givens.find(line=>line.startsWith('Left-tail reference table:'));
    assert.ok(reference,'A self-contained normal table must be supplied.');
    references.add(reference);
    requiredZ.add((s.threshold-s.mean)/s.sd);
  });
  assert.equal(references.size,1,'The lookup reference must not vary with the required z answer.');
  assert.ok(requiredZ.size>1,'Exercise must require selecting between different table entries.');
  const entries=[...references.values()][0].matchAll(/Φ\(([^)]+)\) ≈ (\d+(?:\.\d+)?)/g);
  const table=new Map([...entries].map(([,z,cdf])=>[Number(z.replace('−','-')),Number(cdf)]));
  for(const z of requiredZ)assert.ok(table.has(z),`Missing lookup for z = ${z}`);
  for(const [z,cdf] of table){
    const density=x=>Math.exp(-x*x/2)/Math.sqrt(2*Math.PI);
    assert.ok(Math.abs(simpson(density,-8,z,1200)-cdf)<=0.000050001,'Table value must be correct to four decimal places.');
  }
});
