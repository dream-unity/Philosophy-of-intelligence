'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const Pack=require('../emergent-mathematics/content-applied.js');
const Engine=require('../emergent-mathematics/engine.js');

const near=(actual,expected,tolerance=2e-8)=>{
  assert.ok(Number.isFinite(actual)&&Number.isFinite(expected),'Both compared quantities must be finite.');
  assert.ok(Math.abs(actual-expected)<=tolerance*Math.max(1,Math.abs(expected)),actual+' differs from '+expected);
};
const sum=a=>a.reduce((a,b)=>a+b,0);
const average=a=>sum(a)/a.length;
const variance=a=>{const m=average(a);return average(a.map(x=>(x-m)**2));};
const median=a=>{const b=a.slice().sort((x,y)=>x-y);return b.length%2?b[(b.length-1)/2]:(b[b.length/2-1]+b[b.length/2])/2;};
const rad=d=>d*Math.PI/180;
const integral=(fn,a,b,n=1200)=>{
  if(a===b)return 0;if(a>b)return -integral(fn,b,a,n);
  const h=(b-a)/n;let value=fn(a)+fn(b);
  for(let j=1;j<n;j++)value+=(j%2?4:2)*fn(a+j*h);
  return value*h/3;
};
const phiCache=new Map();
const Phi=z=>{
  if(z===-Infinity||z<=-12)return 0;if(z===Infinity||z>=12)return 1;
  const key=z.toFixed(12);if(phiCache.has(key))return phiCache.get(key);
  const value=.5+Math.sign(z)*integral(x=>Math.exp(-x*x/2)/Math.sqrt(2*Math.PI),0,Math.abs(z),1200);
  phiCache.set(key,value);return value;
};
const normalQuantile=p=>{
  let a=-9,b=9;for(let i=0;i<55;i++){const m=(a+b)/2;if(Phi(m)<p)a=m;else b=m;}return(a+b)/2;
};
const binomialCache=new Map();
function binomial(n,p){
  const key=n+':'+p;if(binomialCache.has(key))return binomialCache.get(key);
  let masses=[1];
  for(let trial=0;trial<n;trial++){
    const next=Array(masses.length+1).fill(0);
    for(let j=0;j<masses.length;j++){next[j]+=masses[j]*(1-p);next[j+1]+=masses[j]*p;}
    masses=next;
  }
  binomialCache.set(key,masses);return masses;
}
const poisson=(lambda,k)=>{
  if(k<0||!Number.isInteger(k))return 0;
  let logFactorial=0;for(let i=2;i<=k;i++)logFactorial+=Math.log(i);
  return Math.exp(-lambda+k*Math.log(lambda)-logFactorial);
};
const countCDF=(kind,n,p,lambda,k)=>kind==='binomial'?sum(binomial(n,p).slice(0,k+1)):sum(Array.from({length:Math.max(0,k+1)},(_,j)=>poisson(lambda,j)));
const tail=(lower,upper,side)=>side==='lower'?lower:side==='upper'?upper:Math.min(1,2*Math.min(lower,upper));
function subsets(n,k,callback){
  const chosen=[];
  function visit(start){if(chosen.length===k){callback(chosen);return;}for(let i=start;i<=n-(k-chosen.length);i++){chosen.push(i);visit(i+1);chosen.pop();}}
  visit(0);
}
function permutations(n,callback){
  const used=Array(n).fill(false),p=[];
  function visit(){if(p.length===n){callback(p);return;}for(let i=0;i<n;i++)if(!used[i]){used[i]=true;p.push(i);visit();p.pop();used[i]=false;}}
  visit();
}
const arrangementCache=new Map();
function adjacencyCount(n,adjacent){
  const key=n+':'+adjacent;if(arrangementCache.has(key))return arrangementCache.get(key);
  let count=0;permutations(n,p=>{if((Math.abs(p.indexOf(0)-p.indexOf(1))===1)===adjacent)count++;});
  arrangementCache.set(key,count);return count;
}
function roleCount(n,k){let count=0;const used=new Set();function visit(){if(used.size===k){count++;return;}for(let j=0;j<n;j++)if(!used.has(j)){used.add(j);visit();used.delete(j);}}visit();return count;}
function repeatedCount(a,b){
  const counts=[a,b,1,1];let total=0;
  function visit(left){if(left===0){total++;return;}for(let i=0;i<counts.length;i++)if(counts[i]){counts[i]--;visit(left-1);counts[i]++;}}
  visit(a+b+2);return total;
}
const rowCache=new Map();
function rowCount(m){if(rowCache.has(m))return rowCache.get(m);let count=0;permutations(2*m,p=>{if(p.slice(0,m).filter(x=>x<3).length===2)count++;});rowCache.set(m,count);return count;}
function percentileFromClasses(f,bounds,p){
  const target=sum(f)*p;let a=bounds[0],b=bounds.at(-1);
  const cumulative=x=>sum(f.map((freq,i)=>freq*Math.max(0,Math.min(1,(x-bounds[i])/(bounds[i+1]-bounds[i])))));
  for(let j=0;j<70;j++){const mid=(a+b)/2;if(cumulative(mid)<target)a=mid;else b=mid;}
  return(a+b)/2;
}

function verify(problem){
  const p=problem.verification,a=problem.answers.map(a=>a.value);
  switch(p.kind){
    case 'resultant':{
      const x=p.F*Math.cos(rad(p.theta))-p.H,y=p.F*Math.sin(rad(p.theta));
      near(a[0]*Math.cos(rad(a[1])),x);near(a[0]*Math.sin(rad(a[1])),y);break;
    }
    case 'cables':
      near(a[0]*Math.cos(rad(p.a)),a[1]*Math.cos(rad(p.b)));
      near(a[0]*Math.sin(rad(p.a))+a[1]*Math.sin(rad(p.b)),p.W);break;
    case 'limitingIncline':
      near(a[0],p.m*10*Math.cos(rad(p.theta)));near(a[1]*a[0],p.m*10*Math.sin(rad(p.theta)));break;
    case 'actualFriction':
      near(a[0],p.P);near(a[1],p.mu*p.m*10);near(a[2],p.m*10);assert.ok(a[0]<a[1]);break;
    case 'angledPull':
      near(a[1]+a[0]*Math.sin(rad(p.theta)),p.m*10);near(a[0]*Math.cos(rad(p.theta)),p.mu*a[1]);assert.ok(a[1]>0);break;
    case 'constantAcceleration':
      near((a[0]-p.u)/p.T,p.a);near(a[1],integral(t=>p.u+p.a*t,0,p.T));break;
    case 'reversal':
      near(p.u-p.a*a[0],0);near(a[1],integral(t=>p.u-p.a*t,0,p.T));
      near(a[2],integral(t=>p.u-p.a*t,0,a[0])-integral(t=>p.u-p.a*t,a[0],p.T));assert.ok(a[2]>=Math.abs(a[1]));break;
    case 'piecewiseMotion':
      near(a[0]*p.aT,p.V);near(a[1]*p.bT,-p.V);
      near(a[2],integral(t=>p.V*t/p.aT,0,p.aT)+p.V*p.cT+integral(t=>p.V*(1-t/p.bT),0,p.bT));break;
    case 'variableAcceleration':
      near(a[0]-p.u,integral(t=>2*p.k*t,0,p.T));near(a[1]-p.x0,integral(t=>p.u+p.k*t*t,0,p.T));break;
    case 'displacementDerivatives':{
      const v=t=>p.k*(t*t-2*p.a*t);near(v(a[0]),0);near(a[1],p.k*(2*a[0]-2*p.a));near(a[2],-integral(v,0,a[0])+integral(v,a[0],p.T));break;
    }
    case 'meeting':
      assert.ok(a[0]>0);near(p.u*a[0]+.5*p.a*a[0]**2,p.v*a[0]);near(a[1],p.v*a[0]);break;
    case 'separateImpact':
      near(p.m1*p.u1+p.m2*p.u2,p.m1*p.v1+p.m2*a[0]);near(a[1],p.m1*p.v1-p.m1*p.u1);
      assert.ok(a[0]>p.v1,'The bodies must separate after this impact.');
      assert.ok(p.m1*p.v1**2+p.m2*a[0]**2<=p.m1*p.u1**2+p.m2*p.u2**2+1e-9,'A passive impact must not create kinetic energy.');break;
    case 'joining':
      near(p.m1*a[0]+p.m2*p.u2,(p.m1+p.m2)*p.v);
      near(a[1],.5*p.m1*a[0]**2+.5*p.m2*p.u2**2-.5*(p.m1+p.m2)*p.v**2);assert.ok(a[1]>=0);break;
    case 'inclineMotion':
      near(p.m*a[0],-p.m*10*Math.sin(rad(p.theta))-p.mu*a[2]);
      near(p.m*a[1],p.m*10*Math.sin(rad(p.theta))-p.mu*a[2]);near(a[2],p.m*10*Math.cos(rad(p.theta)));assert.ok(a[1]>0);break;
    case 'pulley':
      near(a[1]-p.mu*p.A*10,p.A*a[0]);near(p.B*10-a[1],p.B*a[0]);assert.ok(a[0]>0&&a[1]>0);break;
    case 'towbar':
      near(-p.B-p.rc+a[1],p.car*a[0]);near(-a[1]-p.rt,p.trailer*a[0]);assert.ok(a[1]>0&&a[0]<0);break;
    case 'elevator':
      near(a[0]-p.m*10,p.m*p.a);near(a[1],a[0]);assert.ok(a[0]>0);break;
    case 'angledWork':
      near(a[0],p.F*p.s*Math.cos(rad(p.theta)));near(.5*p.m*(a[1]**2-p.u**2),a[0]-p.R*p.s);break;
    case 'smoothSlide':
      near(.5*p.m*a[0]**2,.5*p.m*p.u**2+p.m*10*p.h);near(a[1],.5*p.m*(a[0]**2-p.u**2));break;
    case 'stopping':
      near(p.mu*p.m*10*a[0],.5*p.m*p.u**2);near(a[1],-.5*p.m*p.u**2);break;
    case 'hillPower':
      near(a[0]*p.v,p.P);near(p.m*a[1],a[0]-p.R-p.m*10*Math.sin(rad(p.theta)));break;
    case 'averagePower':
      near(a[0],p.m*10*p.h+.5*p.m*(p.v**2-p.u**2));near(a[1]*p.T,a[0]);break;
    case 'rawBoxplot':{
      const x=p.data.slice().sort((a,b)=>a-b);near(a[0],median(x));near(a[1],median(x.slice(0,4)));near(a[2],median(x.slice(5)));near(a[3],Math.max(...x)-Math.min(...x));break;
    }
    case 'groupedHistogram':{
      const sample=[];p.frequencies.forEach((f,i)=>{for(let j=0;j<f;j++)sample.push((p.bounds[i]+p.bounds[i+1])/2);});
      near(a[0],p.frequencies[1]/(p.bounds[2]-p.bounds[1]));near(a[1],average(sample));near(a[2],Math.sqrt(variance(sample)));
      for(let i=0;i<p.frequencies.length;i++){const mid=(p.bounds[i]+p.bounds[i+1])/2;near(problem.scene.curves[0].fn(mid)*(p.bounds[i+1]-p.bounds[i]),p.frequencies[i]);}break;
    }
    case 'cumulative':
      near(a[0],percentileFromClasses(p.f,p.bounds,.5));near(a[1],percentileFromClasses(p.f,p.bounds,.25));near(a[2],(p.f[1]+p.f[2]/2)/sum(p.f));break;
    case 'coded':{
      const data=p.codes.map(y=>p.A+p.b*y);near(a[0],average(data));near(a[1],Math.sqrt(variance(data)));break;
    }
    case 'combinedData':{
      const data=[...p.A,...p.B];near(a[0],average(data));near(a[1],Math.sqrt(variance(data)));break;
    }
    case 'stemLeaf':
      near(a[0],median(p.A));near(a[1],median(p.B));near(a[2],median(p.A.slice(5))-median(p.A.slice(0,4)));near(a[3],median(p.B.slice(5))-median(p.B.slice(0,4)));
      assert.equal(p.A.filter(x=>x===a[4]).length,2);break;
    case 'orderedRoles':near(a[0],roleCount(p.n,p.k));break;
    case 'committee':{
      let count=0;subsets(p.A+p.B,p.k,s=>{if(s.filter(i=>i<p.A).length>=2)count++;});near(a[0],count);break;
    }
    case 'repeated':near(a[0],repeatedCount(p.a,p.b));break;
    case 'adjacent':near(a[0],adjacencyCount(p.n,true));break;
    case 'separated':near(a[0],adjacencyCount(p.n,false));break;
    case 'rows':near(a[0],rowCount(p.m));break;
    case 'dice':{
      let count=0;for(let i=1;i<=6;i++)for(let j=1;j<=6;j++)if(i+j>=p.threshold)count++;
      near(a[0],count/36);break;
    }
    case 'events':{
      const [both,A,B,none]=p.cells,N=sum(p.cells);near(a[0],(both+A+B)/N);near(a[1],both/(both+B));near(a[2],Number(both*N===(both+A)*(both+B)));break;
    }
    case 'conditionalTree':
      near(a[0],p.p*p.a+(1-p.p)*p.b);near(a[1]*a[0],p.p*p.a);break;
    case 'withoutReplacement':{
      let all=0,yes=0;subsets(p.R+p.B,p.n,s=>{all++;if(s.filter(i=>i<p.R).length===p.k)yes++;});near(a[0],yes/all);break;
    }
    case 'finitePMF':{
      const population=[];p.weights.forEach((w,i)=>{for(let j=0;j<w;j++)population.push(p.xs[i]);});near(a[0]*population.length,1);near(a[1],average(population));near(a[2],variance(population));break;
    }
    case 'maximumDice':{
      const values=[];for(let i=1;i<=p.faces;i++)for(let j=1;j<=p.faces;j++)values.push(Math.max(i,j));near(a[0],average(values));near(a[1],variance(values));break;
    }
    case 'binomialRange':{
      const masses=binomial(p.n,p.p),mean=sum(masses.map((q,k)=>q*k));near(a[0],sum(masses.slice(p.lo,p.hi+1)));near(a[1],mean);near(a[2],sum(masses.map((q,k)=>q*(k-mean)**2)));break;
    }
    case 'binomialParameters':{
      assert.ok(Number.isInteger(a[0]));const masses=binomial(a[0],a[1]),mean=sum(masses.map((q,k)=>q*k));near(mean,p.mean);near(sum(masses.map((q,k)=>q*(k-mean)**2)),p.variance);break;
    }
    case 'geometric':{
      const masses=[];let survival=1;for(let k=1;k<220;k++){masses.push(survival*p.p);survival*=1-p.p;}
      near(a[0],masses[p.k-1]);near(a[1],sum(masses.slice(p.k)));near(a[2],sum(masses.map((q,i)=>q*(i+1))));break;
    }
    case 'geometricMemoryless':{
      const afterKnown=sum(Array.from({length:220-p.m},(_,i)=>p.p*(1-p.p)**(p.m+i))),afterMore=sum(Array.from({length:220-p.m-p.k},(_,i)=>p.p*(1-p.p)**(p.m+p.k+i)));
      near(a[0],afterMore/afterKnown);near(a[1],sum(Array.from({length:220},(_,i)=>(i+1)*p.p*(1-p.p)**i)));break;
    }
    case 'normalInterval':
      near(a[0],Phi((p.hi-p.mu)/p.sigma)-Phi((p.lo-p.mu)/p.sigma),3e-7);break;
    case 'normalQuantile':
      near(Phi((a[0]-p.mu)/p.sigma),p.p,2e-7);break;
    case 'normalParameters':
      near(Phi((p.x1-a[0])/a[1]),p.p1,2e-7);near(Phi((p.x2-a[0])/a[1]),p.p2,2e-7);break;
    case 'binomialApprox':{
      const mean=p.n*p.p,sd=Math.sqrt(p.n*p.p*(1-p.p));near(a[0],Phi((p.hi+.5-mean)/sd)-Phi((p.lo-.5-mean)/sd),3e-7);assert.ok(mean>10&&p.n*(1-p.p)>10);break;
    }
    case 'poissonWindow':{
      const l=p.rate*p.time;near(a[0],poisson(l,p.k));near(a[1],sum(Array.from({length:100-p.k},(_,i)=>poisson(l,p.k+i))));
      const masses=Array.from({length:100},(_,k)=>poisson(l,k)),mean=sum(masses.map((q,k)=>q*k));near(a[2],mean);near(a[3],sum(masses.map((q,k)=>q*(k-mean)**2)));break;
    }
    case 'poissonConditional':{
      const positive=sum(Array.from({length:100},(_,i)=>poisson(p.lambda,i+1))),two=sum(Array.from({length:99},(_,i)=>poisson(p.lambda,i+2)));near(a[0],two/positive);break;
    }
    case 'binomialPoisson':
      near(a[0],sum(Array.from({length:p.k+1},(_,k)=>poisson(p.n*p.p,k))));assert.ok(p.n>50&&p.n*p.p<5);break;
    case 'poissonNormal':{
      const bound=p.k+(p.upper?-.5:.5),q=Phi((bound-p.lambda)/Math.sqrt(p.lambda));near(a[0],p.upper?1-q:q,2e-7);assert.ok(p.lambda>=15);break;
    }
    case 'affine':
      near(a[0],p.a*p.mu+p.b);near(a[1],((p.a*(p.mu+Math.sqrt(p.variance))+p.b-a[0])**2+(p.a*(p.mu-Math.sqrt(p.variance))+p.b-a[0])**2)/2);break;
    case 'independentNormals':{
      const means=[p.mx-p.sx,p.mx+p.sx],ys=[p.my-p.sy,p.my+p.sy],outcomes=means.flatMap(x=>ys.map(y=>p.a*x+p.b*y));near(a[0],average(outcomes));near(a[1],variance(outcomes));near(a[2],1-Phi((p.c-a[0])/Math.sqrt(a[1])),2e-7);break;
    }
    case 'replicas':{
      const independent=[];for(let bits=0;bits<2**p.n;bits++){let value=0;for(let i=0;i<p.n;i++)value+=p.mu+((bits>>i)&1?1:-1)*Math.sqrt(p.variance);independent.push(value);}
      near(a[0],average(independent));near(a[1],variance(independent));near(a[2],variance([p.n*(p.mu-Math.sqrt(p.variance)),p.n*(p.mu+Math.sqrt(p.variance))]));break;
    }
    case 'poissonSum':{
      let q=0;for(let j=0;j<=p.k;j++)q+=poisson(p.a,j)*poisson(p.b,p.k-j);near(a[0],p.a+p.b);near(a[1],q);break;
    }
    case 'dependentCancellation':{
      const x=[p.mu-Math.sqrt(p.variance),p.mu+Math.sqrt(p.variance)],values=x.map(v=>(p.a*v+p.b)-p.a*v);near(a[0],average(values));near(a[1],variance(values));break;
    }
    case 'polynomialDensity':{
      const f=x=>a[0]*x**p.power;near(integral(f,0,p.b),1);near(a[1],integral(x=>x*f(x),0,p.b));near(a[2],integral(x=>(x-a[1])**2*f(x),0,p.b));break;
    }
    case 'triangularDensity':{
      const f=x=>2*(p.b-x)/(p.b*p.b);near(integral(f,0,p.b),1);near(a[0],integral(f,p.lo,p.hi));near(a[1],0);break;
    }
    case 'densityQuantile':
      near(integral(x=>3*x*x/p.b**3,0,a[0]),p.p);assert.ok(a[0]>0&&a[0]<p.b);break;
    case 'infiniteDensity':{
      // Use u=a/x to map the infinite support onto 0<u<=1.
      near(integral(u=>3*u*u,0,1),1);near(a[0],integral(u=>3*p.a*u,0,1));near(a[1],integral(u=>3*(p.a-a[0]*u)**2,0,1));near(a[2],integral(u=>3*u*u,0,p.a/p.cut));break;
    }
    case 'randomSample':{
      const ids=[];for(const j of p.stream)if(j>=1&&j<=p.N&&!ids.includes(j)&&ids.length<4)ids.push(j);
      assert.deepEqual(ids,p.ids);near(a[0],average(ids.map(j=>2*j+5)));break;
    }
    case 'samplingBias':
      near(a[0]*p.V,p.n);near(a[1],0);assert.ok(p.V<p.N);break;
    case 'unbiased':
      near(a[0],average(p.data));near(a[1],sum(p.data.map(x=>(x-a[0])**2))/(p.data.length-1));break;
    case 'sampleMean':
      near(a[0]**2*p.n,p.sigma**2);near(a[1],1-Phi((p.threshold-p.mu)/a[0]),2e-7);if(p.large)assert.ok(p.n>=60);break;
    case 'meanCI':{
      near((a[0]+a[1])/2,p.mean);const se=p.sd/Math.sqrt(p.n);
      near(Phi((a[1]-p.mean)/se)-Phi((a[0]-p.mean)/se),p.confidence,3e-7);
      if(p.estimated)near((p.Q-p.S*p.S/p.n)/(p.n-1),p.sd*p.sd);break;
    }
    case 'proportionCI':{
      const estimate=p.count/p.n,se=Math.sqrt(estimate*(1-estimate)/p.n);near((a[0]+a[1])/2,estimate);near(Phi((a[1]-estimate)/se)-Phi((a[0]-estimate)/se),p.confidence,3e-7);
      assert.ok(a[0]>0&&a[1]<1&&p.count>20&&p.n-p.count>20);break;
    }
    case 'sampleSize':{
      const z=normalQuantile((1+p.confidence)/2);assert.ok(Number.isInteger(a[0]));assert.ok(z*p.sd/Math.sqrt(a[0])<=p.margin+1e-6);assert.ok(z*p.sd/Math.sqrt(a[0]-1)>p.margin-1e-6);break;
    }
    case 'countTest':{
      let lower,upper;
      if(p.approx){const m=p.dist==='binomial'?p.n*p.p0:p.lambda,s=Math.sqrt(p.dist==='binomial'?p.n*p.p0*(1-p.p0):p.lambda);lower=Phi((p.x+.5-m)/s);upper=1-Phi((p.x-.5-m)/s);}
      else{lower=countCDF(p.dist,p.n,p.p0,p.lambda,p.x);upper=1-countCDF(p.dist,p.n,p.p0,p.lambda,p.x-1);}
      const pv=tail(lower,upper,p.side);near(a[0],pv,3e-7);near(a[1],Number(pv<=p.alpha));break;
    }
    case 'meanTest':{
      const z=(p.xbar-p.mu0)/(p.sigma/Math.sqrt(p.n)),pv=tail(Phi(z),1-Phi(z),p.side);near(a[0],z);near(a[1],pv,3e-7);near(a[2],Number(pv<=p.alpha));break;
    }
    case 'countErrors':{
      const c=a[0],nullCDF=k=>countCDF(p.dist,p.n,p.p0,p.lambda0,k),altCDF=k=>countCDF(p.dist,p.n,p.p1,p.lambda1,k);
      const typeI=p.side==='upper'?1-nullCDF(c-1):nullCDF(c),typeII=p.side==='upper'?altCDF(c-1):1-altCDF(c);
      near(a[1],typeI);near(a[2],typeII);assert.ok(typeI<=p.alpha+1e-12);
      const expanded=p.side==='upper'?1-nullCDF(c-2):nullCDF(c+1);assert.ok(expanded>p.alpha);break;
    }
    case 'normalErrors':{
      const se=p.sigma/Math.sqrt(p.n),alpha=Phi((p.lo-p.mu0)/se)+1-Phi((p.hi-p.mu0)/se),beta=Phi((p.hi-p.mu1)/se)-Phi((p.lo-p.mu1)/se);
      near(a[0],alpha,3e-7);near(a[1],beta,3e-7);near(a[2],1-beta,3e-7);break;
    }
    default:throw new Error('Missing independent verification for '+p.kind);
  }
}

for(const family of Pack.families){
  for(const variant of family.variants){
    test('applied '+family.id+' / '+variant+' has independently checked mathematics across seeds',()=>{
      for(let seed=0;seed<18;seed++){
        const problem=family.generate(Engine.rng(seed*7919+37),seed%3+1,variant);
        verify(problem);
        assert.equal(problem.assessment==='written',problem.rubric.length>0,'Substantive written rubrics require a written assessment outcome; purely computational tasks remain numeric.');
        assert.equal(Engine.validateOrder(problem,problem.steps.map(s=>s.id)).ok,true);
        assert.equal(Engine.checkAnswers(problem,problem.answers.map(a=>String(a.value))).ok,true);
        assert.ok(problem.scene.xMax>problem.scene.xMin);
        assert.ok(problem.scene.yMax>problem.scene.yMin);
        for(const a of problem.answers){assert.ok(Number.isFinite(a.value));if(/probability|p-value|^power$|proportion limit/i.test(a.label))assert.ok(a.value>=0&&a.value<=1);}
        for(const curve of problem.scene.curves)for(let j=0;j<=20;j++){
          const x=problem.scene.xMin+(problem.scene.xMax-problem.scene.xMin)*j/20;
          assert.ok(Number.isFinite(curve.fn(x)),family.id+' '+variant+' must have a finite scene on its stated domain.');
        }
        if(problem.scene.params.discrete){
          for(let k=Math.ceil(problem.scene.xMin);k<=Math.floor(problem.scene.xMax);k++){
            const mass=problem.scene.params.probability(k);assert.ok(mass>=0&&mass<=1);assert.ok(mass<problem.scene.yMax,'The distribution scale must contain every probability bar.');
          }
        }
      }
    });
  }
}

test('all applied objective claims have explicit variant practice and valid section references',()=>{
  assert.equal(Pack.sections.length,15);
  const declared=new Set(Pack.sections.flatMap(s=>s.objectives.map(o=>o.id))),seen=new Set();
  for(const family of Pack.families){
    assert.ok(Pack.sections.some(s=>s.id===family.section));
    for(const variant of family.variants){
      const p=family.generate(Engine.rng(123),2,variant);
      assert.ok(p.objectives.length>0);
      for(const objective of p.objectives){assert.ok(declared.has(objective),objective);seen.add(objective);}
    }
  }
  assert.deepEqual([...declared].sort(),[...seen].sort());
});

test('hypothesis-test variations cover both directions, two tails and both decisions',()=>{
  const family=Pack.families.find(f=>f.id==='s2-tests');
  for(const name of ['exactBinomial','exactPoisson','approximateBinomial','approximatePoisson','knownVarianceMean','largeSampleMean']){
    const tails=new Set(),decisions=new Set();
    for(let seed=0;seed<80;seed++){const p=family.generate(Engine.rng(seed),2,name);tails.add(p.verification.side);decisions.add(p.answers.at(-1).value);assert.ok(p.rubric.length>=4);}
    assert.deepEqual([...tails].sort(),['lower','two','upper']);assert.deepEqual([...decisions].sort(),[0,1]);
  }
});

test('normal numerical answers agree with independent high-accuracy distribution fixtures',()=>{
  const fixture=[[0,.5],[1,.841344746068543],[-1.96,.0249978951482204],[2.5758293035489,.995]];
  for(const [z,p] of fixture)near(Phi(z),p,1e-10);
  near(normalQuantile(.975),1.95996398454005,1e-10);
});

test('applied written assessment classifications cover all substantive rubrics without changing numeric-only tasks',()=>{
  const counts={M1:{written:0,numeric:0},S1:{written:0,numeric:0},S2:{written:0,numeric:0}};
  for(const family of Pack.families)for(const variant of family.variants){
    const p=family.generate(Engine.rng(23),2,variant);
    const component=Pack.sections.find(s=>s.id===family.section).component;
    counts[component][p.assessment==='written'?'written':'numeric']++;
    assert.equal(p.assessment==='written',p.rubric.length>0);
  }
  assert.deepEqual(counts,{M1:{written:8,numeric:14},S1:{written:9,numeric:17},S2:{written:21,numeric:10}});
});


test('normal reference givens remain fixed across questions and do not reveal solved scores',()=>{
  const references=new Set();
  for(const family of Pack.families)for(const variant of family.variants)for(let seed=0;seed<8;seed++){
    const p=family.generate(Engine.rng(seed*307+11),2,variant);
    for(const given of p.givens)if(given.startsWith('Reference: Φ(z)')){
      references.add(given);
      assert.ok(given.includes('Standard normal reference below the model'));
    }
  }
  assert.equal(references.size,1,'Normal table rows must not vary with a problem’s derived z-scores.');
  const reference=[...references][0].replace(/−/g,'-');
  for(const score of ['-2.5','-1.5','1.5','2.5'])assert.ok(reference.includes(score+': '));
});
