'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const pack=require('../emergent-mathematics/content-pure.js');

function rng(seed){let s=seed>>>0;return()=>{s+=0x6D2B79F5;let t=s;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296;};}
const near=(actual,expected,tolerance=1e-8)=>assert.ok(Number.isFinite(actual)&&Number.isFinite(expected)&&Math.abs(actual-expected)<=tolerance*Math.max(1,Math.abs(expected)),`${actual} differs from ${expected}`);
const poly=(coefficients,x)=>coefficients.reduce((s,c)=>s*x+c,0);
const dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0);
const add=(a,b)=>a.map((x,i)=>x+b[i]);
const sub=(a,b)=>a.map((x,i)=>x-b[i]);
const scale=(a,k)=>a.map(x=>x*k);
const norm=a=>Math.hypot(...a);
function derivative(f,x,order=1){const h=order===1?2e-5*Math.max(1,Math.abs(x)):5e-4*Math.max(1,Math.abs(x));return order===1?(f(x-2*h)-8*f(x-h)+8*f(x+h)-f(x+2*h))/(12*h):(-f(x+2*h)+16*f(x+h)-30*f(x)+16*f(x-h)-f(x-2*h))/(12*h*h);}
// Composite Gauss-Legendre quadrature is independent of each generated primitive.
function integral(f,lo,hi){const nodes=[-.8611363115940526,-.3399810435848563,.3399810435848563,.8611363115940526],weights=[.3478548451374538,.6521451548625461,.6521451548625461,.3478548451374538];let result=0;const n=96,h=(hi-lo)/n;for(let i=0;i<n;i++){const mid=lo+(i+.5)*h;for(let j=0;j<4;j++)result+=h/2*weights[j]*f(mid+nodes[j]*h/2);}return result;}
function multiplyPoly(a,b){const result=Array(a.length+b.length-1).fill(0);for(let i=0;i<a.length;i++)for(let j=0;j<b.length;j++)result[i+j]+=a[i]*b[j];return result;}
const cmul=(a,b)=>[a[0]*b[0]-a[1]*b[1],a[0]*b[1]+a[1]*b[0]];
const cpoly=(coefficients,z)=>coefficients.reduce((a,c)=>add(cmul(a,z),[c,0]),[0,0]);
const objectives=new Set(pack.sections.flatMap(s=>s.objectives.map(o=>o.id)));
const sections=new Map(pack.sections.map(s=>[s.id,s]));

function verify(p){
  const A=p.answers.map(a=>a.value),v=p.verification;
  assert.ok(v?.kind,'Every variant supplies independent verification data.');
  switch(v.kind){
    case 'residuals': for(const residual of v.residuals)near(residual(A),0,2e-7);break;
    case 'polynomial-roots':
      for(const x of A)near(poly(v.coefficients,x),0);
      assert.equal(A.length,v.coefficients.length-1);
      assert.ok(A.every((x,i)=>i===0||x>A[i-1]));
      break;
    case 'trig-roots':{
      for(const x of A){assert.ok(x>=v.lo-1e-10&&x<v.hi+1e-10);near(v.fn(x),0);}
      assert.ok(A.every((x,i)=>i===0||x>A[i-1]+1e-9));
      // Count actual zero crossings, discarding asymptote sign flips.
      let roots=[];const n=8192,h=(v.hi-v.lo)/n;
      for(let i=0;i<n;i++){let lo=v.lo+i*h,hi=lo+h,fl=v.fn(lo),fh=v.fn(hi);if(Math.abs(fl)<1e-9)roots.push(lo);if(fl*fh<0){for(let k=0;k<45;k++){const mid=(lo+hi)/2,fm=v.fn(mid);if(fl*fm<=0){hi=mid;fh=fm;}else{lo=mid;fl=fm;}}const candidate=(lo+hi)/2;if(Math.abs(v.fn(candidate))<1e-7)roots.push(candidate);}}
      roots.sort((a,b)=>a-b);roots=roots.filter((x,i)=>i===0||x-roots[i-1]>1e-7);
      assert.equal(A.length,roots.length,'Every allowed trigonometric branch is returned.');
      A.forEach((x,i)=>near(x,roots[i]));break;
    }
    case 'binomial-coefficient':{
      let c=[1];for(let n=0;n<v.n;n++)c=multiplyPoly(c,[v.a,v.b]);near(A[0],c[v.k]);break;
    }
    case 'derivative':v.orders.forEach((order,i)=>near(A[i],derivative(v.fn,v.x,order),order===1?2e-7:1e-5));break;
    case 'linked-rate':{const d=derivative(v.fn,v.x);near(A[0],d,2e-7);near(A[1],d*v.dx,2e-7);break;}
    case 'integral':near(A[0],integral(v.fn,v.lo,v.hi),2e-8);break;
    case 'multi-integral':v.integrals.forEach((x,i)=>near(A[i],integral(x.fn,x.lo,x.hi),2e-8));break;
    case 'polynomial-division':{
      const Q=A.slice(0,v.quotientDegree+1),R=A.slice(v.quotientDegree+1);
      for(const x of [-3,-1.25,0,.3,2,4])near(poly(v.polynomial,x),poly(v.divisor,x)*poly(Q,x)+poly(R,x));break;
    }
    case 'partial':for(const x of [0,.125,.8,1.9,4])near(v.fn(x),dot(A,v.terms.map(f=>f(x))));break;
    case 'rational-binomial':{
      const C=[1,...A.slice(0,3)];for(let k=1;k<C.length;k++)near(k*C[k],v.a*(v.n-k+1)*C[k-1]);near(A[3]*v.a,1);break;
    }
    case 'scaled-binomial':{
      near(A[0],v.a**v.n);for(let k=1;k<3;k++)near(k*A[k],(-v.b/v.a)*(v.n-k+1)*A[k-1]);near(A[3]*v.b,v.a);break;
    }
    case 'trapezium':{
      const h=(v.hi-v.lo)/v.n;let t=0;for(let i=0;i<v.n;i++)t+=h*(v.fn(v.lo+i*h)+v.fn(v.lo+(i+1)*h))/2;
      near(A[0],t);const actual=integral(v.fn,v.lo,v.hi);assert.ok(v.direction==='over'?A[0]>actual:A[0]<actual);break;
    }
    case 'parallelogram-vectors':A.slice(0,2).forEach((x,i)=>near(x,v.A[i]+v.C[i]));A.slice(2).forEach((x,i)=>near(x,v.C[i]-v.A[i]));break;
    case 'line-angle':near(Math.cos(A[0])*norm(v.U)*norm(v.V),Math.abs(dot(v.U,v.V)));assert.ok(A[0]>=0&&A[0]<=Math.PI/2);break;
    case 'vector-segment':
      A.slice(0,3).forEach((x,i)=>near(v.A[i]+x,v.B[i]));A.slice(3).forEach((x,i)=>near(2*x,v.A[i]+v.B[i]));break;
    case 'unit-vector':{
      const U=A.slice(1);near(norm(U),1);U.forEach((x,i)=>near(x*A[0],v.D[i]));assert.ok(A[0]>0);break;
    }
    case 'vector-line':{
      const D=A.slice(0,3);D.forEach((x,i)=>near(v.A[i]+x,v.B[i]));A.slice(3).forEach((x,i)=>near(x,v.A[i]+v.t*D[i]));break;
    }
    case 'line-intersection':{
      const P=A.slice(2);P.forEach((x,i)=>{near(x,v.A[i]+A[0]*v.U[i]);near(x,v.B[i]+A[1]*v.V[i]);});break;
    }
    case 'line-skew':{
      const P=add(v.A,scale(v.U,A[0])),Q=add(v.B,scale(v.V,A[1]));near(P[0],Q[0]);near(P[1],Q[1]);near(A[2],Q[2]-P[2]);assert.notEqual(A[2],0);assert.notEqual(v.U[0]*v.V[1],v.U[1]*v.V[0]);break;
    }
    case 'parallel-lines':
      v.U.forEach((x,i)=>near(A[0]*x,v.V[i]));assert.notEqual((v.B[0]-v.A[0])*v.U[1],(v.B[1]-v.A[1])*v.U[0]);break;
    case 'vector-angle':near(A[0],dot(v.U,v.V));near(Math.cos(A[1])*norm(v.U)*norm(v.V),dot(v.U,v.V));assert.ok(A[1]>=0&&A[1]<=Math.PI);break;
    case 'perpendicular-foot':{
      const F=A.slice(0,3),t=(F[0]-v.A[0])/v.U[0];F.forEach((x,i)=>near(x,v.A[i]+t*v.U[i]));near(dot(sub(v.P,F),v.U),0);near(A[3],norm(sub(v.P,F)));for(const offset of [-1,.2,1])assert.ok(norm(sub(v.P,add(F,scale(v.U,offset))))>A[3]);break;
    }
    case 'growth-ode':{
      const f=t=>v.y0*Math.exp(A[0]*t);near(f(v.T),2*v.y0);near(A[1],f(v.t));near(derivative(f,1),A[0]*f(1),2e-7);break;
    }
    case 'power-ode':{
      const f=x=>Math.sqrt(v.a*x*x+A[0]);near(f(0),v.y0);near(f(v.x),A[1]);near(derivative(f,1),v.a/f(1),2e-7);break;
    }
    case 'logistic-ode':{
      const f=t=>v.L/(1+A[0]*Math.exp(-v.rho*t));near(f(0),v.y0);near(f(v.t),A[1]);near(derivative(f,1),v.rho/v.L*f(1)*(v.L-f(1)),2e-7);assert.ok(A[1]>v.y0&&A[1]<v.L);break;
    }
    case 'trig-ode':{
      const f=x=>1/(A[0]-v.a*Math.sin(x));near(f(0),v.y0);near(f(v.x),A[1]);near(derivative(f,v.x),v.a*f(v.x)**2*Math.cos(v.x),2e-7);near(A[0]-v.a*Math.sin(A[2]),0);assert.ok(A[2]>.2);break;
    }
    case 'complex-division':cmul(A,v.W).forEach((x,i)=>near(x,v.Z[i]));break;
    case 'complex-polar':near(A[0]*Math.cos(A[1]),v.Z[0]);near(A[0]*Math.sin(A[1]),v.Z[1]);near(A[2],-v.Z[1]);assert.ok(A[1]>-Math.PI&&A[1]<=Math.PI);break;
    case 'polar-operation':{
      const Z=[v.R*Math.cos(v.theta),v.R*Math.sin(v.theta)],W=[v.S*Math.cos(v.phi),v.S*Math.sin(v.phi)],Q=[A[0]*Math.cos(A[1]),A[0]*Math.sin(A[1])];
      const actual=v.operation==='product'?cmul(Z,W):cmul(Q,W),expected=v.operation==='product'?Q:Z;actual.forEach((x,i)=>near(x,expected[i]));assert.ok(A[0]>0&&A[1]>-Math.PI&&A[1]<=Math.PI);break;
    }
    case 'complex-square-roots':
      for(const Z of [A.slice(0,2),A.slice(2)])cmul(Z,Z).forEach((x,i)=>near(x,v.Z[i]));near(A[0],-A[2]);near(A[1],-A[3]);assert.ok(A[0]>0);break;
    case 'conjugate-polynomial':
      for(const Z of [v.known,A.slice(0,2),[A[2],0]])cpoly(v.coeff,Z).forEach(x=>near(x,0));near(A[0],v.known[0]);near(A[1],-v.known[1]);break;
    case 'complex-circle':
      near(A[0],v.h);near(A[1],v.k);near(A[2],v.R);for(const theta of [.2,1.1,2.4])near(norm(sub([A[0]+A[2]*Math.cos(theta),A[1]+A[2]*Math.sin(theta)],[v.h,v.k])),v.R);break;
    case 'complex-bisector':for(const x of [-2,-.3,0,2.5]){const P=[x,A[0]*x+A[1]];near(norm(sub(P,v.A)),norm(sub(P,v.B)));}break;
    case 'complex-ray':near(norm(A),1);near(Math.atan2(A[1],A[0]),v.theta);break;
    case 'complex-transform':near(A[0]-v.W[0],v.Z[0]);near(A[1]-v.W[1],-v.Z[1]);break;
    default:assert.fail('Untested verification kind: '+v.kind);
  }
}

function contract(p,f){
  for(const name of ['title','story','question','assumptions','hint','insight','transfer'])assert.ok(typeof p[name]==='string'&&p[name].length>0,name);
  assert.ok(p.givens.length&&p.answers.length&&p.steps.length>=3&&p.distractors.length>=1);
  assert.ok(p.objectives.length);for(const objective of p.objectives)assert.ok(objectives.has(objective),'Undeclared '+objective);
  if(p.assessment==='written')assert.ok(p.rubric.length>0);
  const ids=new Set(p.steps.map(s=>s.id));assert.equal(ids.size,p.steps.length);let dependency=false;
  for(const s of p.steps){for(const id of s.requires){assert.ok(ids.has(id));assert.notEqual(id,s.id);dependency=true;}if(s.gap)assert.ok(Number.isFinite(s.gap.value));}
  assert.ok(dependency);assert.ok(p.steps.some(s=>s.gap));
  for(const d of p.distractors){assert.ok(!ids.has(d.id));assert.ok(d.math&&d.explanation);assert.ok(!p.steps.some(s=>s.math===d.math));}
  for(const a of p.answers){assert.ok(Number.isFinite(a.value));assert.ok(a.precision>=0);assert.ok(a.tolerance>0);const rounded=Number(a.value.toFixed(a.precision));assert.ok(Math.abs(rounded-a.value)<=a.tolerance);}
  const s=p.scene;for(const key of ['xMin','xMax','yMin','yMax'])assert.ok(Number.isFinite(s[key]),key);assert.ok(s.xMin<s.xMax&&s.yMin<s.yMax);
  for(const c of s.curves){let finite=0;for(let i=0;i<=150;i++){const value=c.fn(s.xMin+(s.xMax-s.xMin)*i/150);assert.ok(Number.isFinite(value)||Number.isNaN(value));if(Number.isFinite(value))finite++;}assert.ok(finite>0);}
  for(const section of f.variantSections?.[p.variantId]||[f.section])assert.ok(sections.has(section));
}

for(const f of pack.families)for(const variant of f.variants)test(`${f.id}/${variant}: generated mathematical invariants`,()=>{
  for(let seed=1;seed<=24;seed++){const p=f.generate(rng(seed*1447),(seed%3)+1,variant);contract(p,f);verify(p);}
  for(const value of [0,.999999999]){const p=f.generate(()=>value,2,variant);contract(p,f);verify(p);}
});

test('Every Pure section objective is practised by an explicit live variant',()=>{
  const seen=new Set();for(const f of pack.families)for(const variant of f.variants){const p=f.generate(rng(55),2,variant);p.objectives.forEach(x=>seen.add(x));}
  assert.equal(pack.sections.length,23);for(const o of objectives)assert.ok(seen.has(o),'No live practice for '+o);
  for(const s of pack.sections)assert.match(s.source.url,/cambridgeinternational\.org.*2026-2027-syllabus\.pdf$/);
});

test('P2 aliases exclude P3-only methods and preserve its own trapezium practice',()=>{
  const forbidden=['m-partial-fractions','m-rational-binomial','m-inverse-tangent-derivative','m-arctangent-integrals','m-integration-techniques','m-partial-fraction-integrals','m-spatial-vectors','m-separable-models','m-complex-calculations','m-complex-loci'];
  for(const id of forbidden){const f=pack.families.find(f=>f.id===id);for(const variant of f.variants){const p=f.generate(rng(3),2,variant);assert.ok(p.objectives.every(x=>!x.startsWith('9709-2.')));assert.ok((f.variantSections[variant]||[]).every(x=>!x.startsWith('9709-2.')));}}
  const t=pack.families.find(f=>f.id==='m-trapezium-estimates');assert.equal(t.section,'9709-2.5');
});

test('Generation is deterministic and does not consume global randomness',()=>{
  const old=Math.random;Math.random=()=>{throw new Error('Global RNG used');};
  try{for(const f of pack.families)for(const variant of f.variants){const first=f.generate(rng(990),3,variant),second=f.generate(rng(990),3,variant);assert.deepEqual(first.answers,second.answers);assert.deepEqual(first.givens,second.givens);assert.deepEqual(first.steps,second.steps);}}finally{Math.random=old;}
});

test('Written assertions carry review rubrics and cannot be inferred from numeric checkpoints alone',()=>{
  const required=[['m-trig-foundations','identity_argument'],['m-advanced-trigonometry','reciprocal_identity'],['m-modulus-conditions','linear_vs_modulus'],['m-numerical-reasoning','divergent_rearrangement'],['m-spatial-vectors','skew_lines'],['m-spatial-vectors','distinct_parallel'],['m-complex-loci','circle_region'],['m-complex-loci','argument_ray']];
  for(const [id,variant] of required){const p=pack.families.find(f=>f.id===id).generate(rng(8),2,variant);assert.equal(p.assessment,'written');assert.ok(p.rubric.length>=2);}
});

test('Restricted inverse scenes keep their domains and shared reflection scale',()=>{
  const f=pack.families.find(f=>f.id==='m-function-maps');
  for(let seed=1;seed<=30;seed++){
    const p=f.generate(rng(seed),2,'restricted_inverse'),s=p.scene;
    assert.equal(s.xMin,s.yMin);assert.equal(s.xMax,s.yMax);
    assert.ok(Number.isNaN(s.curves[0].fn(s.xMin)),'The left branch outside the stated original domain stays hidden.');
    assert.ok(Number.isNaN(s.curves[1].fn(s.xMin)),'The inverse stays hidden below its domain.');
    const x=p.answers[0].value,y=s.curves[0].fn(x);near(s.curves[1].fn(y),x);
  }
});

test('Spatial relationship scenes identify both lines and disclose projection limits',()=>{
  const f=pack.families.find(f=>f.id==='m-spatial-vectors');
  for(const variant of ['spatial_intersection','skew_lines','distinct_parallel']){
    const p=f.generate(rng(103),2,variant),s=p.scene,v=p.verification;
    assert.equal(s.curves.length,2);assert.match(s.xLabel,/projection/);assert.match(s.yLabel,/depth z omitted/);
    near(s.curves[0].fn(v.A[0]),v.A[1]);near(s.curves[1].fn(v.B[0]),v.B[1]);
  }
  assert.doesNotMatch(f.generate(rng(103),2,'distinct_parallel').title,/parallel|coincid/i);
});

test('A claimed divergent example never starts at its fixed root',()=>{
  const f=pack.families.find(f=>f.id==='m-numerical-reasoning');
  for(let seed=1;seed<=20;seed++){const p=f.generate(rng(seed),2,'divergent_rearrangement'),[x1,x2,x3]=p.answers.map(a=>a.value);assert.notEqual(x1,1);assert.ok(Math.abs(x3-x2)>=Math.abs(x2-x1));}
});
