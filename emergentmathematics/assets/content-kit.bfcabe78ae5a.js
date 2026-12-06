(function(root,factory){
  'use strict';
  const api=factory();
  if(typeof module==='object'&&module.exports) module.exports=api;
  root.EMKit=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
  'use strict';
  const fmt=(n,p=4)=>String(Number(Number(n).toFixed(p))).replace(/-/g,'−');
  const int=(r,a,b)=>a+Math.floor(r()*(b-a+1));
  const pick=(r,a)=>a[Math.floor(r()*a.length)];
  const sum=a=>a.reduce((x,y)=>x+y,0);
  const factorial=n=>{let f=1;for(let i=2;i<=n;i++)f*=i;return f;};
  const choose=(n,k)=>{if(k<0||k>n)return 0;let v=1;for(let i=1;i<=Math.min(k,n-k);i++)v=v*(n-i+1)/i;return v;};
  // Integrate the smooth central density using 32-point Gauss–Legendre
  // quadrature. In the tails use the normal Mills-ratio continued fraction,
  // equivalent to https://dlmf.nist.gov/7.9.E2, to avoid cancellation.
  const gaussianNodes=[];
  for(let i=0;i<16;i++){
    let z=Math.cos(Math.PI*(i+.75)/32.5),derivative=0;
    for(let k=0;k<25;k++){
      let p0=1,p1=z;for(let n=2;n<=32;n++){const p=((2*n-1)*z*p1-(n-1)*p0)/n;p0=p1;p1=p;}
      derivative=32*(z*p1-p0)/(z*z-1);const next=z-p1/derivative;
      if(Math.abs(next-z)<2e-16){z=next;break;}z=next;
    }
    let p0=1,p1=z;for(let n=2;n<=32;n++){const p=((2*n-1)*z*p1-(n-1)*p0)/n;p0=p1;p1=p;}
    derivative=32*(z*p1-p0)/(z*z-1);
    gaussianNodes.push([z,2/((1-z*z)*derivative*derivative)]);
  }
  function normalCDF(z){
    if(z===0)return .5;if(z===Infinity)return 1;if(z===-Infinity)return 0;if(!Number.isFinite(z))return NaN;
    const x=Math.abs(z);
    if(x>=5){let denominator=x;for(let k=80;k>=1;k--)denominator=x+k/denominator;const tail=Math.exp(-x*x/2)/(Math.sqrt(2*Math.PI)*denominator);return z<0?tail:1-tail;}
    const mid=x/2;let area=0;for(const [node,weight] of gaussianNodes){const a=mid*(1-node),b=mid*(1+node);area+=weight*(Math.exp(-a*a/2)+Math.exp(-b*b/2));}
    area*=mid/Math.sqrt(2*Math.PI);return Math.max(0,Math.min(1,.5+(z<0?-area:area)));
  }
  const inverseNormal=p=>{if(p===.5)return 0;if(!(p>0&&p<1))throw new RangeError('Probability must be between zero and one.');if(p>.5)return -inverseNormal(1-p);let a=-39,b=0;for(let i=0;i<80;i++){const m=(a+b)/2;if(normalCDF(m)<p)a=m;else b=m;}return(a+b)/2;};
  function simpson(fn,a,b,n=600){if(n%2)n++;let v=fn(a)+fn(b);for(let i=1;i<n;i++)v+=(i%2?4:2)*fn(a+(b-a)*i/n);return v*(b-a)/(3*n);}
  function bisection(fn,a,b,iterations=70){if(fn(a)*fn(b)>0)throw new RangeError('Root is not bracketed.');for(let i=0;i<iterations;i++){const m=(a+b)/2;if(fn(m)===0)return m;if(fn(a)*fn(m)<=0)b=m;else a=m;}return(a+b)/2;}
  const ans=(label,value,unit='',precision=3)=>({label,value,unit,precision,tolerance:.50001*10**-precision});
  const gap=(before,value,after='',precision=3)=>({before,value,after,precision,tolerance:.50001*10**-precision});
  const step=(id,math,explanation,requires=[],blank)=>({id,math,explanation,requires,...(blank?{gap:blank}:{})});
  const distractor=(id,math,explanation)=>({id,math,explanation,requires:[]});
  const curve=(label,fn,color='mint')=>({label,fn,color});
  function graph(curves,xMin=0,xMax=5,options={}){
    if(typeof curves==='function')curves=[curve('Model',curves)];
    const vals=[];for(const c of curves)for(let i=0;i<=100;i++){const v=c.fn(xMin+(xMax-xMin)*i/100);if(Number.isFinite(v))vals.push(v);}
    let lo=vals.length?Math.min(0,...vals):0,hi=vals.length?Math.max(0,...vals):1;
    const pad=Math.max((hi-lo)*.12,.2);lo-=pad;hi+=pad;
    return {kind:'graph',tMin:xMin,tMax:xMax,xMin,xMax,yMin:lo,yMax:hi,xLabel:'x',yLabel:'Model value',curves,params:{},concealReadouts:true,fullPlot:true,...options};
  }
  function distribution(pmf,min,max,options={}){
    let peak=0;for(let x=Math.ceil(min);x<=Math.floor(max)&&x<Math.ceil(min)+10000;x++){const value=pmf(x);if(Number.isFinite(value))peak=Math.max(peak,value);}
    return graph([curve('Probability',pmf)],min,max,{kind:'distribution',xLabel:'Outcome',yLabel:'Probability',yMin:0,yMax:Math.max(.01,peak*1.15),params:{discrete:true,probability:pmf},...options});
  }
  function problem(config){
    const p={title:'Explore the relationship',story:'Observe how the mathematical model changes.',givens:[],assumptions:'Use the stated mathematical model and retain unrounded values until the final answer.',hint:'Identify the relationship that connects the givens to the requested quantity.',insight:'Explain why each operation applies before using it.',transfer:'Change one parameter. Predict what will change, then check your prediction using the model.',distractors:[],rubric:[],concealWorkedValues:true,...config};
    if(!p.steps||!p.steps.length||!p.answers||!p.answers.length)throw new Error('An exercise needs worked reasoning and answers.');
    if(!p.steps.some(s=>s.gap)){
      const a=p.answers.find(a=>Number.isFinite(a.value));
      if(a){const previous=p.steps.at(-1).id;p.steps.push(step('check-final',`${a.label} = ${fmt(a.value,a.precision)}${a.unit?' '+a.unit:''}`,'Evaluate the requested quantity and check the stated precision.',[previous],gap(`${a.label} = `,a.value,a.unit?' '+a.unit:'',a.precision)));}
    }
    if(!p.scene)throw new Error('An exercise needs a meaningful changing mathematical model.');
    return p;
  }
  function section(id,label,component,objectives,prerequisites=[]){
    return {id,label,component,course:id.startsWith('9231')?'further':'mathematics',objectives:objectives.map((x,i)=>typeof x==='string'?{id:`${id}-${i+1}`,text:x}:x),prerequisites};
  }
  function family(meta,variants){
    const list=Object.entries(variants);if(!list.length)throw new Error('A family needs variants.');
    return {...meta,variants:list.map(([id])=>id),generate(r,level,variant){
      const entry=typeof variant==='string'?list.find(([id])=>id===variant):list[Math.floor(r()*list.length)];
      if(!entry)throw new RangeError('Unknown exercise variant.');
      const p=problem(entry[1](r,level));p.variantId=entry[0];p.objectives=p.objectives||meta.objectives||[];p.sectionId=meta.section;p.course=meta.section.startsWith('9231')?'further':'mathematics';p.topicId=meta.id;
      return p;
    }};
  }
  return {fmt,int,pick,sum,factorial,choose,normalCDF,inverseNormal,simpson,bisection,ans,gap,step,distractor,curve,graph,distribution,problem,section,family};
});
