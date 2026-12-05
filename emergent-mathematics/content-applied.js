(function(root,factory){
  'use strict';
  const pack=factory(typeof module==='object'&&module.exports?require('./content-kit.js'):root.EMKit);
  if(typeof module==='object'&&module.exports)module.exports=pack;
  else root.EMContent.register(pack);
})(typeof globalThis!=='undefined'?globalThis:this,function(K){
  'use strict';
  const {section,family,step,ans,gap,distractor,curve,graph,distribution,fmt,int,pick,sum,factorial,choose,normalCDF,inverseNormal}=K;
  const sections=[],families=[];
  const obj=(id,text)=>({id,text});
  const declare=(code,label,component,items,prerequisites=[])=>sections.push(section('9709-'+code,label,component,items.map(([key,text])=>obj('9709-'+code+'-'+key,text)),prerequisites));
  declare('4.1','Forces and equilibrium','M1',[
    ['resolve','Resolve forces and find a resultant.'],['equilibrium','Construct and solve a force balance.'],
    ['contact','Distinguish normal reaction, friction and smooth contact.'],['limiting','Distinguish actual friction from its limiting value.'],
    ['third-law','Identify an action–reaction pair on different bodies.']
  ],['9709-1.5']);
  declare('4.2','Straight-line kinematics','M1',[
    ['signed','Distinguish speed/distance from velocity/displacement.'],['graphs','Relate motion graphs to gradients and signed areas.'],
    ['calculus','Connect displacement, velocity and acceleration using calculus.'],['constant','Solve constant-acceleration motion, including interacting journeys.']
  ],['9709-1.7','9709-1.8']);
  declare('4.3','Momentum','M1',[
    ['signed','Calculate momentum with a stated positive direction.'],['impact','Conserve momentum in direct impacts, with or without joining.']
  ],['9709-4.2']);
  declare('4.4','Newton’s laws and connected particles','M1',[
    ['newton','Apply force equals mass times acceleration.'],['weight','Distinguish mass from weight.'],
    ['incline','Resolve motion on an incline, including friction reversal.'],['connected','Model connected particles, tension and thrust.'],
    ['vertical','Analyse vertical acceleration and contact forces.']
  ],['9709-4.1','9709-4.2']);
  declare('4.5','Energy, work and power','M1',[
    ['work','Calculate work when force and displacement differ in direction.'],['energy','Use kinetic/potential energy and work–energy balance.'],
    ['power','Distinguish average power from instantaneous force times speed.'],['hill','Connect power, resistance and acceleration on a slope.']
  ],['9709-4.4']);
  declare('5.1','Representing and summarising data','S1',[
    ['represent','Select, construct and interpret suitable data representations.'],['location','Compare location and spread with stated conventions.'],
    ['cumulative','Read and interpolate cumulative frequencies and percentiles.'],['moments','Calculate means and standard deviations from raw, grouped or coded data.'],
    ['combine','Combine the summaries of two datasets.']
  ]);
  declare('5.2','Permutations and combinations','S1',[
    ['selection','Count selections with and without restrictions.'],['arrangements','Count ordered arrangements, including repeated objects.'],
    ['restrictions','Handle adjacency, separation and labelled-row constraints.']
  ]);
  declare('5.3','Probability and conditioning','S1',[
    ['enumerate','Build probabilities from equally likely outcomes or selections.'],['rules','Combine alternatives and successive events correctly.'],
    ['independence','Distinguish independence from mutual exclusion.'],['conditional','Update a probability after information is supplied.']
  ],['9709-5.2']);
  declare('5.4','Discrete probability models','S1',[
    ['table','Construct and normalise a finite probability distribution.'],['moments','Calculate expectation and variance.'],
    ['binomial','Recognise and calculate binomial probabilities and moments.'],['geometric','Model the trial of first success and its expectation.']
  ],['9709-5.3']);
  declare('5.5','Normal distributions','S1',[
    ['standardise','Standardise and calculate normal areas using a reference table.'],['inverse','Recover quantiles or distribution parameters from areas.'],
    ['approximation','Approximate binomial counts with appropriate continuity correction.']
  ],['9709-5.4']);
  declare('6.1','Poisson models and approximations','S2',[
    ['model','Connect event rates and interval lengths to a Poisson model.'],['probabilities','Calculate Poisson point and cumulative probabilities.'],
    ['moments','Use the mean and variance of a Poisson count.'],['binomial-approx','Approximate rare binomial counts by Poisson.'],
    ['normal-approx','Approximate sufficiently large Poisson counts by normal.']
  ],['9709-5.4','9709-5.5']);
  declare('6.2','Linear combinations of random variables','S2',[
    ['linear','Transform expectation and variance correctly.'],['independent','Use variance addition only with the required independence.'],
    ['normal','Find distributions and areas for independent normal combinations.'],['poisson','Combine independent Poisson counts.']
  ],['9709-6.1']);
  declare('6.3','Continuous random variables','S2',[
    ['density','Check and normalise a probability density.'],['probabilities','Calculate interval probabilities by integration.'],
    ['moments','Calculate a continuous mean and variance.'],['percentiles','Locate a median or percentile using accumulated area.']
  ],['9709-3.5']);
  declare('6.4','Sampling and estimation','S2',[
    ['sampling','Explain random sampling and identify selection bias.'],['mean-distribution','Model a sample mean, including appropriate CLT use.'],
    ['unbiased','Estimate a population mean and variance without bias.'],['mean-ci','Construct and interpret a confidence interval for a mean.'],
    ['proportion-ci','Construct an approximate large-sample proportion interval.']
  ],['9709-5.5','9709-6.2']);
  declare('6.5','Hypothesis tests and decision errors','S2',[
    ['logic','Specify hypotheses, tails, significance and a contextual conclusion.'],['exact','Test binomial and Poisson claims using exact probabilities.'],
    ['approximation','Test count claims using justified normal approximations.'],['mean','Test a population mean under stated variance/sample conditions.'],
    ['errors','Distinguish and calculate Type I and Type II error probabilities.']
  ],['9709-6.4']);
  const objectives=(code,ids)=>ids.map(id=>'9709-'+code+'-'+id);
  const add=(id,label,code,ids,variants)=>{
    const reviewed=Object.fromEntries(Object.entries(variants).map(([variant,generate])=>[variant,(r,level)=>{
      const p=generate(r,level);
      if(Array.isArray(p.rubric)&&p.rubric.length)p.assessment='written';
      return p;
    }]));
    families.push(family({id,label,section:'9709-'+code,objectives:objectives(code,ids)},reviewed));
  };
  const wrong=(math,text)=>distractor('misconception',math,text);
  const statAns=(label,value)=>ans(label,value,'',4);
  const motion=(fn,T,label='Displacement (m)')=>graph([curve(label,fn)],0,T,{xLabel:'Time (s)',yLabel:label});
  const densityScene=(fn,a,b,label='Density')=>graph([curve(label,fn)],a,b,{kind:'distribution',xLabel:'Value',yLabel:label,yMin:0,params:{discrete:false,probability:fn}});
  const countScene=(fn,a,b)=>{
    let maximum=0;for(let k=Math.ceil(a);k<=Math.floor(b);k++)maximum=Math.max(maximum,fn(k));
    return distribution(x=>Number.isInteger(x)?fn(x):0,a,b,{yMax:Math.max(.05,maximum*1.2)});
  };
  const normalDensity=(m,s)=>x=>Math.exp(-.5*((x-m)/s)**2)/(s*Math.sqrt(2*Math.PI));
  const normalScene=(m,s)=>densityScene(normalDensity(m,s),m-4*s,m+4*s);
  const normalTable=()=>{
    const values=[-3,-2.575829304,-2.5,-2.326347874,-2,-1.959963985,-1.644853627,-1.5,-1.281551566,-1,-.674489750,-.5,0,.5,.674489750,1,1.281551566,1.5,1.644853627,1.959963985,2,2.326347874,2.5,2.575829304,3];
    return 'Reference: Φ(z) = P(Z ≤ z) for Z ~ N(0,1). '+values.map(z=>fmt(z,6)+': '+normalCDF(z).toFixed(6)).join('; ')+'. Scores and cumulative probabilities are rounded to six decimal places. For other values, use Standard normal reference below the model.';
  };
  const criticalTable='Normal reference: Φ(1.281552)=0.900000; Φ(1.644854)=0.950000; Φ(1.959964)=0.975000; Φ(2.326348)=0.990000; Φ(2.575829)=0.995000. Use symmetry for negative quantiles.';
  const conclusionRubric=['State the null and alternative hypotheses about the population parameter.','Use the tail specified before examining the observation.','Reject H₀ only when the statistic is in the stated critical region or the p-value does not exceed the significance level.','Describe evidence for the alternative in context; failure to reject does not prove H₀ true.'];
  const bP=(n,p,k)=>k<0||k>n||!Number.isInteger(k)?0:choose(n,k)*p**k*(1-p)**(n-k);
  const bCDF=(n,p,k)=>sum(Array.from({length:Math.min(n,Math.floor(k))+1},(_,j)=>bP(n,p,j)));
  const pP=(lambda,k)=>{if(k<0||!Number.isInteger(k))return 0;let q=Math.exp(-lambda);for(let j=1;j<=k;j++)q*=lambda/j;return q;};
  const pCDF=(lambda,k)=>{if(k<0)return 0;let q=Math.exp(-lambda),v=q;for(let j=1;j<=Math.floor(k);j++){q*=lambda/j;v+=q;}return Math.min(1,v);};
  const median=a=>a.length%2?a[(a.length-1)/2]:(a[a.length/2-1]+a[a.length/2])/2;
  const stats=a=>{const mean=sum(a)/a.length;return {mean,variance:sum(a.map(x=>(x-mean)**2))/a.length};};
  const g=10;

  add('m-forces-equilibrium','Force diagrams, components and equilibrium','4.1',['resolve','equilibrium','contact','limiting','third-law'],{
    resultant(r){
      const F=int(r,8,20),H=int(r,3,10),theta=pick(r,[30,45,60]),t=theta*Math.PI/180;
      const x=F*Math.cos(t)-H,y=F*Math.sin(t),R=Math.hypot(x,y),angle=Math.atan2(y,x)*180/Math.PI;
      return {title:'The changing pull',story:'A force display traces the horizontal and vertical components as the direction of one pull rotates.',question:'At the stated angle, find the resultant magnitude and its direction anticlockwise from the positive horizontal. Draw the force diagram.',
        givens:['One force is '+F+' N at '+theta+'° above the positive horizontal.','A second force is '+H+' N horizontally to the left.'],
        assumptions:'Treat the body as a particle. Angles are in degrees; resolve into perpendicular horizontal and vertical components.',
        objectives:objectives('4.1',['resolve']),steps:[
          step('x','Rₓ = '+F+' cos('+theta+'°) − '+H,'Add the signed horizontal components.'),
          step('y','Rᵧ = '+F+' sin('+theta+'°)','The leftward force has no vertical component.'),
          step('magnitude','R = √(Rₓ² + Rᵧ²) = '+fmt(R),'Use the perpendicular components to find the magnitude.',['x','y']),
          step('direction','Direction = '+fmt(angle)+'°','Select the quadrant using the signs of both components.',['x','y'])
        ],distractors:[wrong('R = F + H','Force magnitudes add directly only when they act in the same direction.')],
        answers:[ans('Resultant magnitude',R,'N'),ans('Direction',angle,'degrees')],rubric:['Show both forces, their directions and a consistent pair of axes.','The resultant points into the quadrant implied by its signed components.'],
        scene:graph([curve('Horizontal resultant',a=>F*Math.cos(a*Math.PI/180)-H),curve('Vertical resultant',a=>F*Math.sin(a*Math.PI/180),'gold')],0,90,{xLabel:'Pull angle (degrees)',yLabel:'Force component (N)'}),verification:{kind:'resultant',F,H,theta}};
    },
    supportingCables(r){
      const W=int(r,3,10)*10,a=pick(r,[30,40,50]),b=pick(r,[35,45,60]),ar=a*Math.PI/180,br=b*Math.PI/180;
      const T1=W*Math.cos(br)/Math.sin(ar+br),T2=W*Math.cos(ar)/Math.sin(ar+br);
      return {title:'Two cables, one balanced load',story:'The component display follows each cable as its tension increases toward a balanced support.',
        question:'Find both cable tensions. Sketch and label all forces on the load.',givens:['Weight = '+W+' N.','Left cable rises at '+a+'° to the horizontal; right cable rises at '+b+'°.'],
        assumptions:'The cables are light and taut. The load is a particle in static equilibrium; there are no other forces.',
        objectives:objectives('4.1',['resolve','equilibrium']),steps:[
          step('horizontal','T₁ cos('+a+'°) = T₂ cos('+b+'°)','Zero horizontal resultant gives one equation.'),
          step('vertical','T₁ sin('+a+'°) + T₂ sin('+b+'°) = '+W,'Upward components balance the weight.'),
          step('substitute','T₂ = T₁ cos('+a+'°)/cos('+b+'°)','Express one tension using the horizontal balance.',['horizontal']),
          step('solve','T₁ = '+fmt(T1)+' N; T₂ = '+fmt(T2)+' N','Substitute into the vertical equation and solve.',['vertical','substitute'])
        ],distractors:[wrong('T₁ + T₂ = W','The tensions are inclined, so only their vertical components support the weight.')],
        answers:[ans('Left-cable tension',T1,'N'),ans('Right-cable tension',T2,'N')],rubric:['The diagram contains two outward tensions and a downward weight.','Resolve horizontally and vertically; do not equate the sum of tension magnitudes with the weight.'],
        scene:graph([curve('Upward support',s=>s*(T1*Math.sin(ar)+T2*Math.sin(br))),curve('Weight',()=>W,'gold')],0,1.3,{xLabel:'Fraction of equilibrium tensions',yLabel:'Vertical force (N)'}),verification:{kind:'cables',W,a,b}};
    },
    limitingIncline(r){
      const m=int(r,2,12),theta=pick(r,[20,25,30,35]),t=theta*Math.PI/180,R=m*g*Math.cos(t),F=m*g*Math.sin(t),mu=Math.tan(t);
      return {title:'At the edge of sliding',story:'As the incline tilts, the required uphill friction rises and the normal contact force falls.',
        question:'The particle is just about to slip down the plane. Find the normal reaction and the coefficient of friction. Identify the friction direction.',
        givens:['Mass = '+m+' kg. Incline angle = '+theta+'°.','Take g = 10 m/s².'],
        assumptions:'Static limiting equilibrium on a rough plane; no force except weight and the contact force acts.',
        objectives:objectives('4.1',['contact','limiting','equilibrium']),steps:[
          step('normal','R = mg cos('+theta+'°)','Resolve perpendicular to the plane.'),
          step('friction','F = mg sin('+theta+'°)','Uphill friction balances the component tending to pull the particle down.'),
          step('limit','F = μR','Equality applies because slipping is imminent.'),
          step('ratio','μ = F/R = tan('+theta+'°) = '+fmt(mu),'Divide the force balance by the normal reaction.',['normal','friction','limit'])
        ],distractors:[wrong('R = mg','The normal is perpendicular to the inclined plane, not vertically upward.')],
        answers:[ans('Normal reaction',R,'N'),ans('Coefficient of friction',mu)],rubric:['Friction acts up the plane.','State that F = μR is used at limiting equilibrium; away from the limit, static friction can be smaller.'],
        scene:graph([curve('Required friction',a=>m*g*Math.sin(a*Math.PI/180)),curve('Normal force',a=>m*g*Math.cos(a*Math.PI/180),'gold')],0,45,{xLabel:'Incline angle (degrees)',yLabel:'Force (N)'}),verification:{kind:'limitingIncline',m,theta}};
    },
    actualFriction(r){
      const m=int(r,3,10),mu=pick(r,[.2,.3,.4,.5]),P=Math.floor(mu*m*g*.6),limit=mu*m*g;
      return {title:'Friction adjusts before slipping',story:'A horizontal push grows slowly while the object remains at rest. The required friction follows the push until its maximum is reached.',
        question:'Find the actual friction and its limiting value for the stated push. Also find the magnitude of the downward normal force the object exerts on the floor.',
        givens:['Mass = '+m+' kg; coefficient of friction = '+mu+'.','Horizontal push = '+P+' N; g = 10 m/s².'],
        assumptions:'The particle remains at rest on a horizontal floor. There are no vertical forces other than weight and normal reaction.',
        objectives:objectives('4.1',['contact','limiting','third-law','equilibrium']),steps:[
          step('normal','R = mg = '+m*g+' N','Vertical equilibrium determines the upward normal force.'),
          step('capacity','Fmax = μR = '+fmt(limit)+' N','Calculate the maximum available static friction.',['normal']),
          step('actual','F = P = '+P+' N','The actual friction balances the push while below its limit.',['capacity']),
          step('pair','Floor force from object = '+m*g+' N downward','Newton’s third-law partner acts on the floor, not on the object.',['normal'])
        ],distractors:[wrong('F = μR for every stationary object','Static friction supplies what equilibrium needs, up to the limiting value.')],
        answers:[ans('Actual friction',P,'N'),ans('Limiting friction',limit,'N'),ans('Downward normal force on floor',m*g,'N')],
        rubric:['Draw weight and upward normal on the object; friction opposes the push.','Identify the equal-and-opposite normal forces as acting on different bodies.','A smooth-contact idealisation would set friction to zero and could not maintain this horizontal balance.'],
        scene:graph([curve('Required friction',x=>x),curve('Available limit',()=>limit,'gold')],0,limit*1.2,{xLabel:'Applied horizontal push (N)',yLabel:'Friction (N)'}),verification:{kind:'actualFriction',m,mu,P}};
    },
    angledLimitingPull(r){
      const m=int(r,3,9),mu=pick(r,[.2,.3,.4]),theta=pick(r,[20,30,40]),t=theta*Math.PI/180;
      const P=mu*m*g/(Math.cos(t)+mu*Math.sin(t)),R=m*g-P*Math.sin(t);
      return {title:'A lifting pull changes the grip',story:'Increasing an angled pull both drives the load forward and unloads its contact with the floor.',
        question:'Find the pull that just starts forward sliding and the normal reaction at that instant.',givens:['Mass = '+m+' kg; μ = '+mu+'; g = 10 m/s².','The pull acts '+theta+'° above the horizontal.'],
        assumptions:'The body remains in contact with the horizontal floor and is in limiting equilibrium immediately before sliding.',
        objectives:objectives('4.1',['resolve','contact','limiting']),steps:[
          step('vertical','R = '+m*g+' − P sin('+theta+'°)','The upward pull component reduces the normal contact force.'),
          step('horizontal','P cos('+theta+'°) = μR','At the threshold, the horizontal pull equals limiting friction.'),
          step('substitute','P[cos('+theta+'°) + μ sin('+theta+'°)] = μmg','Substitute the normal balance into the horizontal balance.',['vertical','horizontal']),
          step('solve','P = '+fmt(P)+' N; R = '+fmt(R)+' N','Solve and check that the contact reaction is positive.',['substitute'])
        ],distractors:[wrong('P cos θ = μmg','The angled pull changes the normal force, so it cannot be replaced by mg.')],
        answers:[ans('Limiting pull',P,'N'),ans('Normal reaction',R,'N')],rubric:['Show upward and horizontal pull components and opposing friction.','Check R > 0 so the assumed contact remains possible.'],
        scene:graph([curve('Forward pull',x=>x*Math.cos(t)),curve('Friction limit',x=>mu*(m*g-x*Math.sin(t)),'gold')],0,P*1.4,{xLabel:'Pull magnitude (N)',yLabel:'Horizontal force (N)'}),verification:{kind:'angledPull',m,mu,theta}};
    }
  });

  add('m-kinematics','Motion graphs, reversals and calculus','4.2',['signed','graphs','calculus','constant'],{
    constantAcceleration(r){
      const u=int(r,2,9),a=int(r,1,4),T=int(r,3,8),v=u+a*T,s=u*T+.5*a*T*T;
      return {title:'A uniformly accelerating shuttle',story:'The shuttle’s velocity rises along a straight line; the area beneath it accumulates displacement.',
        question:'Find the speed and displacement after the given time.',givens:['Initial velocity = '+u+' m/s; constant acceleration = '+a+' m/s².','Time = '+T+' s.'],
        assumptions:'One-dimensional motion with constant acceleration and no reversal on this interval.',objectives:objectives('4.2',['graphs','constant']),
        steps:[step('velocity','v = u + at','The velocity graph has constant gradient a.'),step('substitute','v = '+u+' + '+a+' × '+T+' = '+v+' m/s','Evaluate the final velocity.',['velocity']),step('area','s = ½(u + v)t','The area of the velocity–time trapezium gives displacement.',['velocity']),step('distance','s = '+fmt(s)+' m','Evaluate the trapezium area.',['area','substitute'])],
        distractors:[wrong('s = vt','Final speed is not the average speed during acceleration.')],answers:[ans('Final speed',v,'m/s'),ans('Displacement',s,'m')],
        scene:graph([curve('Velocity',t=>u+a*t)],0,T,{xLabel:'Time (s)',yLabel:'Velocity (m/s)'}),verification:{kind:'constantAcceleration',u,a,T}};
    },
    reversalDistance(r){
      const u=int(r,4,10),a=int(r,2,4),stop=u/a,T=stop+int(r,2,5),disp=u*T-.5*a*T*T,distance=u*u/(2*a)+.5*a*(T-stop)**2;
      return {title:'Forward, then backward',story:'The velocity crosses zero. Signed area continues to track displacement, while distance counts both parts positively.',
        question:'Find the reversal time, displacement and total distance travelled by time T.',givens:['v(t) = '+u+' − '+a+'t m/s for 0 ≤ t ≤ '+fmt(T)+' s.','Initial position is 0.'],
        assumptions:'The stated velocity model applies throughout; positive and negative velocities indicate opposite directions.',
        objectives:objectives('4.2',['signed','graphs','constant']),steps:[
          step('zero','v = 0 gives t = '+u+'/'+a+' = '+fmt(stop)+' s','Find where the direction changes.'),
          step('signed','Displacement = ∫₀^T ('+u+' − '+a+'t) dt = '+fmt(disp)+' m','Use the signed area over the whole interval.'),
          step('positive','Forward distance = '+fmt(u*u/(2*a))+' m','Integrate velocity up to the reversal.',['zero']),
          step('negative','Backward distance = '+fmt(.5*a*(T-stop)**2)+' m','Negate the signed area after reversal.',['zero']),
          step('total','Distance = '+fmt(distance)+' m','Add the positive lengths of both parts.',['positive','negative'])
        ],distractors:[wrong('Distance = |total displacement|','Taking one final absolute value loses travel that occurred before a reversal.')],
        answers:[ans('Reversal time',stop,'s'),ans('Displacement',disp,'m'),ans('Total distance',distance,'m')],
        scene:graph([curve('Velocity',t=>u-a*t)],0,T,{xLabel:'Time (s)',yLabel:'Signed velocity (m/s)'}),verification:{kind:'reversal',u,a,T}};
    },
    piecewiseGraph(r){
      const V=int(r,5,12),aT=int(r,2,5),cT=int(r,2,6),bT=int(r,2,5),T=aT+cT+bT,s=V*(aT/2+cT+bT/2),v=t=>t<aT?V*t/aT:t<aT+cT?V:Math.max(0,V*(T-t)/bT);
      return {title:'Three phases of one journey',story:'A velocity display rises, holds steady and falls to zero as a shuttle completes its trip.',
        question:'Find the first acceleration, the braking acceleration and the total distance.',givens:['Velocity rises uniformly from 0 to '+V+' m/s in '+aT+' s.','It stays at '+V+' m/s for '+cT+' s, then falls uniformly to 0 in '+bT+' s.'],
        assumptions:'Velocity remains nonnegative. Acceleration changes instantly at the two modelled phase boundaries.',objectives:objectives('4.2',['graphs','signed','constant']),
        steps:[step('rise','a₁ = '+V+'/'+aT+' = '+fmt(V/aT)+' m/s²','Acceleration is the gradient of each velocity segment.'),step('fall','a₃ = (0 − '+V+')/'+bT+' = '+fmt(-V/bT)+' m/s²','The falling segment has negative acceleration.'),step('areas','s = ½×'+aT+'×'+V+' + '+cT+'×'+V+' + ½×'+bT+'×'+V,'Partition the velocity graph into two triangles and one rectangle.'),step('total','s = '+fmt(s)+' m','Add the areas; velocity has not reversed.',['areas'])],
        distractors:[wrong('Total distance = height of the velocity graph','Distance comes from area under a velocity graph, not its height.')],
        answers:[ans('First acceleration',V/aT,'m/s²'),ans('Braking acceleration',-V/bT,'m/s²'),ans('Total distance',s,'m')],
        scene:graph([curve('Velocity',v)],0,T,{xLabel:'Time (s)',yLabel:'Velocity (m/s)'}),verification:{kind:'piecewiseMotion',V,aT,cT,bT}};
    },
    variableAcceleration(r){
      const k=int(r,1,3),u=int(r,1,5),x0=int(r,-4,4),T=int(r,2,5),v=u+k*T*T,x=x0+u*T+k*T**3/3;
      return {title:'Acceleration that grows with time',story:'The velocity curve bends because the acceleration itself changes as the clock advances.',
        question:'Find velocity and position at time T, showing how both integration constants are determined.',givens:['a(t) = '+2*k+'t m/s².','v(0) = '+u+' m/s; x(0) = '+x0+' m; T = '+T+' s.'],
        assumptions:'The polynomial acceleration model holds on the stated interval. Constant-acceleration formulas do not apply.',objectives:objectives('4.2',['calculus','graphs']),
        steps:[step('integrateA','v(t) = '+k+'t² + C','Integrate acceleration with respect to time.'),step('initialV','C = '+u,'Use the initial velocity.',['integrateA']),step('integrateV','x(t) = '+u+'t + '+k+'t³/3 + D','Integrate the resulting velocity.',['initialV']),step('initialX','D = '+x0,'Use the initial position.',['integrateV']),step('evaluate','v(T) = '+fmt(v)+'; x(T) = '+fmt(x),'Evaluate the two functions at the requested time.',['initialX'])],
        distractors:[wrong('x = x₀ + ut + ½a(T)t²','Substituting final acceleration into a constant-acceleration formula is invalid.')],
        answers:[ans('Velocity at T',v,'m/s'),ans('Position at T',x,'m')],rubric:['Show both integrations and use each initial condition separately.'],
        scene:motion(t=>x0+u*t+k*t**3/3,T),verification:{kind:'variableAcceleration',k,u,x0,T}};
    },
    displacementDerivatives(r){
      const a=int(r,2,5),T=3*a,k=int(r,1,3),s=t=>k*(t**3/3-a*t*t),v=t=>k*(t*t-2*a*t),tTurn=2*a,distance=-s(tTurn)+(s(T)-s(tTurn));
      return {title:'Read motion from a position curve',story:'A position trace falls to a minimum and then rises. Its gradient changes sign at the turning point.',
        question:'Find the nonzero turning time, acceleration at that time and total distance by time T.',givens:['s(t) = '+k+'(t³/3 − '+a+'t²) m.','0 ≤ t ≤ '+T+' s.'],
        assumptions:'Positive position and positive velocity are distinct concepts. Total distance requires splitting at a velocity sign change.',objectives:objectives('4.2',['calculus','signed','graphs']),
        steps:[step('velocity','v(t) = '+k+'(t² − '+2*a+'t)','Differentiate displacement.'),step('turn','v(t)=0 gives t=0 or t='+2*a,'The nonzero root marks the reversal.',['velocity']),step('acceleration','a(t) = '+k+'(2t − '+2*a+')','Differentiate velocity.',['velocity']),step('atTurn','Acceleration at reversal = '+2*k*a+' m/s²','Evaluate the acceleration, which need not vanish when velocity does.',['turn','acceleration']),step('distance','Distance = |s('+2*a+')−s(0)| + |s('+T+')−s('+2*a+')| = '+fmt(distance)+' m','Add the lengths of the monotone position segments.',['turn'])],
        distractors:[wrong('Turning point means acceleration = 0','A reversal occurs when velocity changes sign; acceleration can be nonzero.')],
        answers:[ans('Nonzero turning time',tTurn,'s'),ans('Acceleration at reversal',2*k*a,'m/s²'),ans('Total distance',distance,'m')],
        scene:motion(s,T),verification:{kind:'displacementDerivatives',a,k,T}};
    },
    meetingParticles(r){
      const u=int(r,2,7),a=int(r,1,3),T=int(r,3,7),v=u+a*T/2,position=v*T;
      return {title:'Two journeys from one starting point',story:'One shuttle moves at constant velocity while another accelerates from the same starting location.',
        question:'Find the first meeting time after departure and its position.',givens:['Shuttle A starts with velocity '+u+' m/s and constant acceleration '+a+' m/s².','Shuttle B moves at '+fmt(v)+' m/s from the same point at t=0.'],
        assumptions:'Both depart simultaneously along the same straight line. Exclude the initial coincidence at t=0.',objectives:objectives('4.2',['constant','graphs']),
        steps:[step('positions','sA = '+u+'t + '+fmt(a/2)+'t²; sB = '+fmt(v)+'t','Write both positions using the same time origin.'),step('meeting',fmt(a/2)+'t² + ('+u+' − '+fmt(v)+')t = 0','At a meeting, positions—not velocities—are equal.',['positions']),step('nonzero','t = '+fmt(T)+' s','Factor out the initial root t=0 and retain the positive later root.',['meeting']),step('location','s = '+fmt(position)+' m','Substitute the meeting time into either position function.',['nonzero'])],
        distractors:[wrong('u + at = v','Equal velocities identify equal slopes, not necessarily equal positions.')],answers:[ans('Later meeting time',T,'s'),ans('Meeting position',position,'m')],
        scene:graph([curve('Accelerating shuttle position',t=>u*t+.5*a*t*t),curve('Constant-speed shuttle position',t=>v*t,'gold')],0,T*1.3,{xLabel:'Time (s)',yLabel:'Position (m)'}),verification:{kind:'meeting',u,a,v}};
    }
  });

  add('m-direct-impact','Signed momentum and direct impact','4.3',['signed','impact'],{
    separateAfterImpact(r){
      const m1=int(r,2,6),m2=int(r,2,7),u1=int(r,4,10),u2=-int(r,1,4),separation=pick(r,[.25,.5,.75])*(u1-u2),v1=(m1*u1+m2*u2-m2*separation)/(m1+m2),v2=v1+separation,change=m1*(v1-u1);
      return {title:'A direct impact with separate motion',story:'A signed-momentum display balances the two particles’ contributions before and after their brief collision.',
        question:'Find particle B’s velocity after impact and the change in particle A’s momentum.',givens:['Positive direction is to the right. Masses: A='+m1+' kg, B='+m2+' kg.','Before impact: uA='+u1+' m/s, uB='+u2+' m/s. After impact: vA='+fmt(v1,9)+' m/s.'],
        assumptions:'The impact is one-dimensional and external impulse is negligible over the collision. No kinetic-energy conservation is assumed.',objectives:objectives('4.3',['signed','impact']),
        steps:[step('before','p_before = '+m1+'×'+u1+' + '+m2+'×('+u2+')','Use signed velocities.'),step('after','p_after = '+m1+'×('+fmt(v1,9)+') + '+m2+'vB','Represent the unknown final momentum.'),step('balance','p_before = p_after ⇒ vB = '+fmt(v2)+' m/s','Conserve total momentum.',['before','after']),step('change','ΔpA = '+m1+'('+fmt(v1,9)+'−'+u1+') = '+fmt(change)+' kg m/s','Momentum change is final minus initial momentum.')],
        distractors:[wrong('mA|uA| + mB|uB| = mA|vA| + mB|vB|','Momentum is signed; replacing velocities by speeds destroys the conservation equation.')],
        answers:[ans('Final velocity of B',v2,'m/s'),ans('Change in A momentum',change,'kg m/s')],
        scene:graph([curve('Total final momentum',x=>m1*v1+m2*x),curve('Initial momentum',()=>m1*u1+m2*u2,'gold')],Math.min(v2-3,-3),Math.max(v2+3,3),{xLabel:'Candidate velocity of B (m/s)',yLabel:'Momentum (kg m/s)'}),verification:{kind:'separateImpact',m1,m2,u1,u2,v1}};
    },
    coalescingUnknownSpeed(r){
      const m1=int(r,2,6),m2=int(r,2,7),v=int(r,1,4),u2=-int(r,1,3),u1=((m1+m2)*v-m2*u2)/m1;
      return {title:'Reconstruct the motion before joining',story:'Two carts latch together, so their final momentum uses the combined mass and a single velocity.',
        question:'Find cart A’s initial velocity and the loss of kinetic energy in the impact.',givens:['Masses: A='+m1+' kg, B='+m2+' kg.','B initially moves at '+u2+' m/s. The joined carts move at '+v+' m/s. Positive is right.'],
        assumptions:'No significant external impulse acts during impact. The latching impact is inelastic.',
        objectives:objectives('4.3',['signed','impact']),steps:[step('after','p_after = ('+m1+'+'+m2+')×'+v,'Joined carts share the total mass and final velocity.'),step('balance',m1+'uA + '+m2+'×('+u2+') = '+(m1+m2)*v,'Conserve signed momentum.',['after']),step('speed','uA = '+fmt(u1)+' m/s','Solve for the unknown initial velocity.',['balance']),step('energy','Energy loss = ½mAuA² + ½mBuB² − ½(mA+mB)v²','Compare kinetic energies after finding the velocity; do not assume equality.',['speed'])],
        distractors:[wrong('Initial kinetic energy = final kinetic energy','Joining bodies generally lose kinetic energy even when momentum is conserved.')],
        answers:[ans('Initial velocity of A',u1,'m/s'),ans('Kinetic energy lost',.5*m1*u1*u1+.5*m2*u2*u2-.5*(m1+m2)*v*v,'J')],
        scene:graph([curve('Initial momentum',x=>m1*x+m2*u2),curve('Joined momentum',()=> (m1+m2)*v,'gold')],0,u1*1.4,{xLabel:'Candidate initial velocity of A (m/s)',yLabel:'Momentum (kg m/s)'}),verification:{kind:'joining',m1,m2,u2,v}};
    }
  });

  add('m-newton-systems','Inclines, pulleys and connecting forces','4.4',['newton','weight','incline','connected','vertical'],{
    inclineUpDown(r){
      const m=int(r,2,10),theta=pick(r,[25,30,35,40]),mu=pick(r,[.1,.15,.2]),t=theta*Math.PI/180,up=-g*(Math.sin(t)+mu*Math.cos(t)),down=g*(Math.sin(t)-mu*Math.cos(t)),R=m*g*Math.cos(t);
      return {title:'One slope, two directions of motion',story:'The weight component keeps its direction, but friction reverses when motion reverses.',
        question:'Find acceleration while moving up (positive uphill), and acceleration while moving down (positive downhill). Find the normal reaction.',
        givens:['Mass = '+m+' kg; incline = '+theta+'°; μ = '+mu+'; g = 10 m/s².'],
        assumptions:'The particle slides on the plane. Both accelerations are constant within their respective phases; the stated downhill phase can occur because tan θ > μ.',
        objectives:objectives('4.4',['newton','incline','weight']),steps:[step('normal','R = mg cos θ = '+fmt(R)+' N','Resolve perpendicular to the plane.'),step('friction','F = μR','Sliding friction opposes the current motion.',['normal']),step('up','ma_up = −mg sin θ − μR','Both forces act downhill during uphill travel.',['friction']),step('down','ma_down = mg sin θ − μR','Downhill friction acts uphill during downhill travel.',['friction']),step('values','a_up = '+fmt(up)+'; a_down = '+fmt(down),'Divide each signed resultant by mass.',['up','down'])],
        distractors:[wrong('Friction points downhill throughout','Friction opposes relative sliding, so its direction changes between the two phases.')],
        answers:[ans('Acceleration during uphill motion',up,'m/s²'),ans('Acceleration during downhill motion',down,'m/s²'),ans('Normal reaction',R,'N')],
        scene:graph([curve('Speed during uphill phase',x=>Math.max(0,12+up*x)),curve('Speed during downhill phase from rest',x=>down*x,'gold')],0,12/Math.abs(up),{xLabel:'Elapsed phase time (s)',yLabel:'Speed (m/s)'}),verification:{kind:'inclineMotion',m,theta,mu}};
    },
    roughPulley(r){
      const A=int(r,3,8),B=int(r,3,7),mu=pick(r,[.1,.2]),a=(B*g-mu*A*g)/(A+B),T=A*a+mu*A*g;
      return {title:'One string links two accelerations',story:'A hanging mass drives a second mass across a rough table through a taut string.',
        question:'Find the common acceleration and the string tension.',givens:['Table mass A='+A+' kg; hanging mass B='+B+' kg; μ='+mu+'.','Take g=10 m/s².'],
        assumptions:'The string is light and inextensible and the pulley is smooth. B moves downward; the string remains taut. Treat both bodies as particles.',
        objectives:objectives('4.4',['newton','connected','weight']),steps:[step('friction','F = μAg = '+fmt(mu*A*g)+' N','The table reaction equals A times g.'),step('table','T − F = Aa','Resolve along the table in A’s direction of motion.',['friction']),step('hanging','Bg − T = Ba','Resolve downward for B.'),step('system','a = (Bg − F)/(A+B) = '+fmt(a),'Add the equations; the internal tension cancels.',['table','hanging']),step('tension','T = Aa + F = '+fmt(T)+' N','Use one particle’s equation after finding acceleration.',['system'])],
        distractors:[wrong('T = Bg','The hanging particle accelerates, so its tension does not equal its weight.')],
        answers:[ans('Common acceleration',a,'m/s²'),ans('String tension',T,'N')],rubric:['Draw a separate force diagram for each mass.','Explain equal acceleration magnitudes and equal string tension using the idealised connection.'],
        scene:motion(t=>.5*a*t*t,3),verification:{kind:'pulley',A,B,mu}};
    },
    brakingTowbar(r){
      const car=int(r,7,12)*100,trailer=int(r,2,5)*100,B=int(r,25,45)*100,rc=int(r,1,3)*100,rt=int(r,1,3)*50,a=-(B+rc+rt)/(car+trailer),C=-trailer*a-rt;
      return {title:'A towbar changes from pull to compression',story:'During braking, the unbraked trailer pushes against the car through a rigid towbar.',
        question:'Find the system’s signed acceleration (forward positive) and the compressive force in the towbar.',givens:['Car mass='+car+' kg; trailer mass='+trailer+' kg.','Braking force on car='+B+' N. Resistances: car='+rc+' N, trailer='+rt+' N.'],
        assumptions:'The pair is moving forward on a horizontal road. The light rigid towbar maintains their separation; resistance and braking forces are constant over this instant.',
        objectives:objectives('4.4',['newton','connected']),steps:[step('system','(mC+mT)a = −B − RC − RT','Apply Newton’s second law to the whole system.'),step('accel','a = '+fmt(a)+' m/s²','Divide by the combined mass.',['system']),step('trailer','−C − RT = mT a','The compressed bar pushes the trailer backward.'),step('force','C = −mT a − RT = '+fmt(C)+' N','Use the trailer equation and check that C is positive.',['accel','trailer'])],
        distractors:[wrong('The towbar force is always tension','A rigid bar can transmit thrust as well as tension; the direction follows the acceleration equations.')],
        answers:[ans('Signed acceleration',a,'m/s²'),ans('Compressive towbar force',C,'N')],
        scene:graph([curve('Total braking force',x=>(car+trailer)*x),curve('Applied opposing force',()=>B+rc+rt,'gold')],0,Math.abs(a)*1.5,{xLabel:'Deceleration magnitude (m/s²)',yLabel:'Force (N)'}),verification:{kind:'towbar',car,trailer,B,rc,rt}};
    },
    elevatorContact(r){
      const m=int(r,4,10)*10,a=pick(r,[-3,-2,1,2,3]),R=m*(g+a);
      return {title:'A changing scale reading',story:'A lift’s acceleration changes the contact force shown by a scale, while the passenger’s mass stays the same.',
        question:'Find the scale’s upward contact force and the passenger’s downward force on the scale.',givens:['Passenger mass='+m+' kg. Lift acceleration='+a+' m/s² (upward positive).','Take g=10 m/s².'],
        assumptions:'The passenger remains in contact with the scale and shares the lift’s acceleration.',
        objectives:objectives('4.4',['newton','weight','vertical']),steps:[step('weight','W = mg = '+m*g+' N','Mass is measured in kilograms; weight is a force.'),step('equation','R − mg = ma','Resolve upward for the passenger.',['weight']),step('reaction','R = m(g+a) = '+R+' N','The scale measures contact force, not mass.',['equation']),step('pair','Passenger force on scale = '+R+' N downward','The contact-force pair acts on different bodies.',['reaction'])],
        distractors:[wrong('R = mg whenever the passenger is not moving relative to the lift','No relative motion does not imply zero acceleration in the ground frame.')],
        answers:[ans('Scale force on passenger',R,'N'),ans('Passenger force on scale',R,'N')],rubric:['The two contact forces form a third-law pair; weight is not the partner of the scale’s normal force.'],
        scene:graph([curve('Scale reading',x=>m*(g+x)),curve('Weight',()=>m*g,'gold')],-4,4,{xLabel:'Upward lift acceleration (m/s²)',yLabel:'Force (N)'}),verification:{kind:'elevator',m,a}};
    }
  });

  add('m-work-power','Work–energy reasoning and power','4.5',['work','energy','power','hill'],{
    angledWork(r){
      const F=int(r,15,40),theta=pick(r,[20,30,45,60]),s=int(r,4,10),R=int(r,2,7),m=int(r,2,6),u=int(r,2,5),W=F*s*Math.cos(theta*Math.PI/180),net=W-R*s,v=Math.sqrt(u*u+2*net/m);
      return {title:'Only the forward component does work',story:'A load moves horizontally while an inclined force pulls it and a constant resistance opposes it.',
        question:'Find work done by the pull and the final speed.',givens:['Pull='+F+' N at '+theta+'° above horizontal; displacement='+s+' m.','Resistance='+R+' N; mass='+m+' kg; initial speed='+u+' m/s.'],
        assumptions:'The load stays on a horizontal surface. The stated resistance is constant; normal force and weight do no work on the horizontal displacement.',
        objectives:objectives('4.5',['work','energy']),steps:[step('pull','W_pull = Fs cos θ = '+fmt(W)+' J','Use the component parallel to displacement.'),step('resistance','W_resistance = −Rs = '+(-R*s)+' J','Resistance does negative work.'),step('balance','½mv² − ½mu² = W_pull + W_resistance','Net work equals the kinetic-energy change.',['pull','resistance']),step('speed','v = '+fmt(v)+' m/s','Solve for the nonnegative speed.',['balance'])],
        distractors:[wrong('W_pull = Fs sin θ','The horizontal displacement uses the horizontal component of the pull.')],
        answers:[ans('Work done by pull',W,'J'),ans('Final speed',v,'m/s')],
        scene:graph([curve('Kinetic energy',x=>.5*m*u*u+(F*Math.cos(theta*Math.PI/180)-R)*x)],0,s,{xLabel:'Horizontal displacement (m)',yLabel:'Kinetic energy (J)'}),verification:{kind:'angledWork',F,theta,s,R,m,u}};
    },
    smoothSlide(r){
      const m=int(r,2,8)*5,h=int(r,2,8),u=int(r,0,5),v=Math.sqrt(u*u+2*g*h);
      return {title:'A curved descent with the same energy drop',story:'The display tracks potential energy becoming kinetic energy as height is lost along a smooth curved slide.',
        question:'Find the final speed after the stated vertical descent and the increase in kinetic energy.',givens:['Mass='+m+' kg; initial speed='+u+' m/s; vertical height lost='+h+' m.','Take g=10 m/s².'],
        assumptions:'The slide is smooth; air resistance is neglected. Its normal reaction is perpendicular to motion and does no work.',
        objectives:objectives('4.5',['energy']),steps:[step('loss','Potential energy lost = mgh = '+m*g*h+' J','Only the vertical height change enters gravitational energy.'),step('balance','½mv² = ½mu² + mgh','Mechanical energy is conserved under the stated assumptions.',['loss']),step('speed','v = √(u² + 2gh) = '+fmt(v)+' m/s','Cancel mass and solve for speed.',['balance'])],
        distractors:[wrong('Use the curved path length in mgh','Gravitational potential energy depends on height, not total path length.')],
        answers:[ans('Final speed',v,'m/s'),ans('Kinetic-energy increase',m*g*h,'J')],
        scene:graph([curve('Kinetic energy',x=>.5*m*u*u+m*g*x),curve('Remaining potential energy',x=>m*g*(h-x),'gold')],0,h,{xLabel:'Vertical descent (m)',yLabel:'Energy (J)'}),verification:{kind:'smoothSlide',m,h,u}};
    },
    stoppingDistance(r){
      const m=int(r,2,8),u=int(r,4,12),mu=pick(r,[.1,.2,.25,.4]),d=u*u/(2*mu*g);
      return {title:'Motion spent against friction',story:'A sliding particle loses kinetic energy at a constant rate per metre until it stops.',
        question:'Find the stopping distance and the work done by friction.',givens:['Mass='+m+' kg; initial speed='+u+' m/s; μ='+mu+'.','Horizontal rough plane; g=10 m/s².'],
        assumptions:'Kinetic friction is μmg throughout the slide; no other horizontal force acts.',
        objectives:objectives('4.5',['energy','work']),steps:[step('force','F = μmg = '+fmt(mu*m*g)+' N','Find the constant friction magnitude.'),step('energy','0 − ½mu² = −Fd','Friction accounts for the kinetic-energy decrease.',['force']),step('distance','d = u²/(2μg) = '+fmt(d)+' m','Solve for a positive distance.',['energy']),step('work','W_friction = −½mu² = '+fmt(-.5*m*u*u)+' J','The work is negative because force opposes displacement.',['energy'])],
        distractors:[wrong('Friction does positive work because it stops the particle','A loss of kinetic energy corresponds to negative net work.')],
        answers:[ans('Stopping distance',d,'m'),ans('Work done by friction',-.5*m*u*u,'J')],
        scene:graph([curve('Kinetic energy',x=>Math.max(0,.5*m*u*u-mu*m*g*x))],0,d,{xLabel:'Distance travelled (m)',yLabel:'Kinetic energy (J)'}),verification:{kind:'stopping',m,u,mu}};
    },
    hillPower(r){
      const m=int(r,8,14)*100,v=int(r,10,20),theta=pick(r,[3,5,8]),R=int(r,2,5)*100,a=pick(r,[.5,1,1.5]),F=m*a+R+m*g*Math.sin(theta*Math.PI/180),P=F*v;
      return {title:'Constant power on a rising road',story:'At fixed power, driving force changes with speed. Resistance and the downhill weight component determine the remaining acceleration.',
        question:'At the stated speed, find the driving force and instantaneous acceleration.',givens:['Mass='+m+' kg; speed='+v+' m/s; incline='+theta+'°.','Engine power='+fmt(P,8)+' W; resistance='+R+' N; g=10 m/s².'],
        assumptions:'Power is delivered usefully along the direction of travel. The road angle and resistance are constant; the question concerns the stated instant.',
        objectives:objectives('4.5',['power','hill']),steps:[step('drive','F_drive = P/v = '+fmt(F)+' N','Instantaneous power is driving force times speed.'),step('gravity','Downhill weight component = mg sin θ','Resolve gravity along the road.'),step('net','ma = P/v − R − mg sin θ','Subtract both opposing forces.',['drive','gravity']),step('acceleration','a = '+fmt(a)+' m/s²','Divide the resultant force by the mass.',['net'])],
        distractors:[wrong('a = P/(mv)','Power determines driving force; resistance and gravity must still be subtracted.')],
        answers:[ans('Driving force',F,'N'),ans('Instantaneous acceleration',a,'m/s²')],
        scene:graph([curve('Driving force',s=>P/s),curve('Total resistance',()=>R+m*g*Math.sin(theta*Math.PI/180),'gold')],Math.max(2,v/2),v*2,{xLabel:'Speed (m/s)',yLabel:'Force (N)'}),verification:{kind:'hillPower',m,v,theta,R,P}};
    },
    averagePower(r){
      const m=int(r,2,8)*20,h=int(r,3,9),u=int(r,0,3),v=int(r,4,7),T=int(r,8,16),W=m*g*h+.5*m*(v*v-u*u),P=W/T;
      return {title:'One lift, two energy changes',story:'The energy ledger accumulates both height gain and kinetic-energy gain during a lift.',
        question:'Find the useful work supplied and the average useful power.',givens:['Mass='+m+' kg; height gain='+h+' m; speed changes from '+u+' to '+v+' m/s.','Elapsed time='+T+' s; g=10 m/s².'],
        assumptions:'The supplied values describe endpoints of a feasible controlled lift. No constant acceleration is asserted. Dissipative losses are neglected.',
        objectives:objectives('4.5',['energy','power']),steps:[step('potential','ΔPE = mgh = '+m*g*h+' J','Account for height gain.'),step('kinetic','ΔKE = ½m(v²−u²) = '+fmt(.5*m*(v*v-u*u))+' J','Account for the speed change.'),step('work','W = ΔPE + ΔKE = '+fmt(W)+' J','Add both energy increases.',['potential','kinetic']),step('average','P_average = W/T = '+fmt(P)+' W','Average power uses the work over the entire interval.',['work'])],
        distractors:[wrong('Average power = mgv_final','Weight times final speed is not the average rate of all energy transfers.')],
        answers:[ans('Useful work',W,'J'),ans('Average power',P,'W')],
        scene:graph([curve('Energy ledger',f=>f*W)],0,1,{xLabel:'Fraction of total energy transfer',yLabel:'Transferred energy (J)'}),verification:{kind:'averagePower',m,h,u,v,T}};
    }
  });

  add('s1-data','Data displays, location and spread','5.1',['represent','location','cumulative','moments','combine'],{
    boxplotFromRaw(r){
      const a=[int(r,5,12)];for(let i=1;i<9;i++)a.push(a[i-1]+int(r,1,5));
      const med=a[4],q1=(a[1]+a[2])/2,q3=(a[6]+a[7])/2;
      return {title:'Build a distribution from its ordered values',story:'The scanner moves through the sorted observations, locating the middle and the two half-sample middles.',
        question:'Find the median, lower quartile, upper quartile and range. Draw and label a box-and-whisker plot on paper.',
        givens:['Observed values: '+[...a.slice(4),...a.slice(0,4)].join(', ')+'.','Quartile convention: exclude the overall median, then take the median of each four-value half. Whiskers end at the minimum and maximum.'],
        assumptions:'These are the complete recorded data, not grouped intervals. Use the explicitly stated quartile convention.',
        objectives:objectives('5.1',['represent','location']),steps:[
          step('sort','Ordered values: '+a.join(', '),'Sorting gives each observation its rank.'),
          step('median','Median = fifth value = '+med,'There are nine observations.',['sort']),
          step('halves','Q₁ = ('+a[1]+'+'+a[2]+')/2; Q₃ = ('+a[6]+'+'+a[7]+')/2','Use the stipulated half-sample medians.',['sort']),
          step('spread','Range = '+a[8]+' − '+a[0]+' = '+(a[8]-a[0]),'The range uses the extremes, while IQR uses the quartiles.',['sort']),
          step('draw','Box endpoints '+fmt(q1)+' and '+fmt(q3)+'; median '+med+'; whiskers '+a[0]+' and '+a[8],'These five values define the requested box plot.',['median','halves','spread'])
        ],distractors:[wrong('The median is the mean of all observations','The median is an order statistic; it is not generally the arithmetic mean.')],
        answers:[ans('Median',med),ans('Lower quartile',q1),ans('Upper quartile',q3),ans('Range',a[8]-a[0])],
        rubric:['Draw a scale with the correct minimum, Q₁, median, Q₃ and maximum.','Discuss what a box plot shows about spread and what it hides about individual observations.'],
        scene:graph([curve('Ordered observation',x=>a[Math.max(0,Math.min(8,Math.floor(x)-1))])],1,9,{xLabel:'Rank in sorted sample',yLabel:'Observed value'}),verification:{kind:'rawBoxplot',data:a}};
    },
    groupedHistogram(r){
      const w=int(r,3,7),bounds=[0,w,3*w,6*w],f=[int(r,3,9),int(r,8,15),int(r,5,12)],N=sum(f),mid=[w/2,2*w,4.5*w],mean=sum(f.map((n,i)=>n*mid[i]))/N,variance=sum(f.map((n,i)=>n*mid[i]**2))/N-mean*mean;
      const density=x=>x<bounds[0]||x>bounds[3]?0:x<bounds[1]?f[0]/w:x<bounds[2]?f[1]/(2*w):f[2]/(3*w);
      return {title:'Unequal classes need unequal widths',story:'A histogram scanner crosses three classes. Each rectangle’s area, rather than height alone, represents its frequency.',
        question:'Find the second class’s frequency density and estimates of the mean and standard deviation. Sketch the histogram.',
        givens:bounds.slice(0,-1).map((b,i)=>'Class ['+b+', '+bounds[i+1]+'): frequency '+f[i]+'.'),
        assumptions:'Estimate values within each class by its midpoint for mean/SD. Use divisor N, not N−1. The last class includes its upper endpoint if necessary.',
        objectives:objectives('5.1',['represent','moments','location']),steps:[
          step('width','Class widths = '+w+', '+2*w+', '+3*w,'Read widths from the class boundaries.'),
          step('density','Frequency densities = '+f.map((n,i)=>fmt(n/(bounds[i+1]-bounds[i]))).join(', '),'Divide frequency by class width.',['width']),
          step('midpoints','Class midpoints = '+mid.map(x=>fmt(x)).join(', '),'Represent each class by its midpoint for estimation.'),
          step('mean','Estimated mean = Σfm/Σf = '+fmt(mean),'Weight each midpoint by its class frequency.',['midpoints']),
          step('variance','Estimated variance = Σfm²/Σf − mean² = '+fmt(variance),'Use the second moment and the estimated mean.',['midpoints','mean']),
          step('sd','Estimated SD = √variance = '+fmt(Math.sqrt(variance)),'Standard deviation returns to the original units.',['variance'])
        ],distractors:[wrong('Histogram height = frequency for every class','With unequal widths, using frequency as height misrepresents the frequencies through the bar areas.')],
        answers:[ans('Second-class frequency density',f[1]/(2*w)),ans('Estimated mean',mean),ans('Estimated standard deviation',Math.sqrt(variance))],
        rubric:['Draw contiguous bars at the correct boundaries with frequency-density heights.','Explain why grouped mean and SD are estimates, not exact raw-data summaries.'],
        scene:graph([curve('Frequency density',density)],0,6*w,{xLabel:'Observed value',yLabel:'Frequency density',breaks:[w,3*w]}),verification:{kind:'groupedHistogram',bounds,frequencies:f}};
    },
    cumulativeInterpolation(r){
      const f=[int(r,2,5)*4,int(r,4,7)*4,int(r,5,9)*4],N=sum(f),bounds=[0,10,20,40],cum=[0,f[0],f[0]+f[1],N];
      const quantile=q=>{const rank=q*N,i=[0,1,2].find(i=>rank<=cum[i+1]);return bounds[i]+(rank-cum[i])*(bounds[i+1]-bounds[i])/f[i];};
      const F=x=>x<=0?0:x>=40?N:x<10?f[0]*x/10:x<20?f[0]+f[1]*(x-10)/10:f[0]+f[1]+f[2]*(x-20)/20;
      const med=quantile(.5),q1=quantile(.25),prop=(F(30)-F(10))/N;
      return {title:'Read areas of a cumulative record',story:'The cumulative count increases as a moving threshold includes more observations.',
        question:'Estimate the median, lower quartile and proportion between 10 and 30.',givens:['Cumulative-frequency points: '+bounds.map((x,i)=>'('+x+', '+cum[i]+')').join('; ')+'.','Join successive points by straight lines.'],
        assumptions:'Use linear interpolation within each class; these are estimates under a uniform-within-class assumption.',
        objectives:objectives('5.1',['cumulative','represent','location']),steps:[
          step('ranks','Median rank = N/2 = '+N/2+'; lower-quartile rank = N/4 = '+N/4,'Locate the required cumulative counts.'),
          step('interpolate','x = L + [(target count − cumulative before)/class frequency] × width','Use the fraction of the class needed to reach the target.',['ranks']),
          step('quantiles','Median ≈ '+fmt(med)+'; Q₁ ≈ '+fmt(q1),'Apply interpolation in the appropriate class for each rank.',['interpolate']),
          step('counts','Count from 10 to 30 = F(30) − F(10) = '+fmt(F(30)-F(10)),'Subtract cumulative counts at the two boundaries.'),
          step('proportion','Proportion ≈ '+fmt(prop,4),'Divide the interval count by the total N.',['counts'])
        ],distractors:[wrong('The value at cumulative count 50 is always the median','The median is at N/2, which equals 50 only when the total is 100.')],
        answers:[ans('Estimated median',med),ans('Estimated lower quartile',q1),statAns('Estimated proportion',prop)],
        rubric:['Draw the cumulative graph with cumulative count vertically and the observed quantity horizontally.','Show horizontal/vertical reading lines for the requested quantiles.'],
        scene:graph([curve('Cumulative frequency',F)],0,40,{xLabel:'Value threshold',yLabel:'Cumulative frequency'}),verification:{kind:'cumulative',f,bounds}};
    },
    codedTotals(r){
      const A=int(r,30,80),b=pick(r,[2,5,10]),codes=Array.from({length:8},()=>int(r,-3,4)),N=codes.length,S=sum(codes),Q=sum(codes.map(x=>x*x)),mean=A+b*S/N,sd=b*Math.sqrt(Q/N-(S/N)**2);
      return {title:'Undo the coding without rebuilding the data',story:'The location and spread change predictably as a coding scale is undone.',
        question:'Find the mean and standard deviation of the original observations x.',givens:['The code is y=(x−'+A+')/'+b+'.','n='+N+', Σy='+S+', Σy²='+Q+'.'],
        assumptions:'Use the descriptive standard deviation with divisor n. The summaries refer to all n recorded values.',
        objectives:objectives('5.1',['moments']),steps:[
          step('codedMean','Mean(y) = Σy/n = '+fmt(S/N),'Find the mean on the coded scale.'),
          step('codedVar','Var(y) = Σy²/n − Mean(y)² = '+fmt(Q/N-(S/N)**2),'Use the coded second moment.',['codedMean']),
          step('mean','Mean(x) = '+A+' + '+b+'Mean(y) = '+fmt(mean),'Shift and scale the mean.',['codedMean']),
          step('spread','SD(x) = '+b+'SD(y) = '+fmt(sd),'Adding a constant does not change spread.',['codedVar'])
        ],distractors:[wrong('SD(x) = A + b SD(y)','A location shift changes the mean, not the standard deviation.')],
        answers:[ans('Original mean',mean),ans('Original standard deviation',sd)],
        scene:graph([curve('Transformed mean',c=>A+c*S/N),curve('Transformed SD',c=>c*Math.sqrt(Q/N-(S/N)**2),'gold')],0,b*1.5,{xLabel:'Scale factor',yLabel:'Summary value'}),verification:{kind:'coded',A,b,codes}};
    },
    combineData(r){
      const A=Array.from({length:int(r,4,7)},()=>int(r,8,20)),B=Array.from({length:int(r,5,8)},()=>int(r,15,35)),sA=stats(A),sB=stats(B),all=stats([...A,...B]);
      return {title:'Two batches become one dataset',story:'The combined mean moves as observations from the second batch are incorporated; the spread also reflects the separation of the batch means.',
        question:'Find the combined mean and standard deviation.',givens:['Batch A: n='+A.length+', mean='+fmt(sA.mean,9)+', variance='+fmt(sA.variance,9)+'.','Batch B: n='+B.length+', mean='+fmt(sB.mean,9)+', variance='+fmt(sB.variance,9)+'.'],
        assumptions:'Each supplied variance uses its batch size as divisor. Treat the printed summaries as accurate to the displayed precision.',
        objectives:objectives('5.1',['combine','moments']),steps:[
          step('totals','Σx = nA meanA + nB meanB','Recover each batch total before combining.'),
          step('squares','Σx² = nA(varianceA + meanA²) + nB(varianceB + meanB²)','Recover the second-moment totals.'),
          step('mean','Combined mean = Σx/(nA+nB) = '+fmt(all.mean),'Use the total number of observations.',['totals']),
          step('variance','Combined variance = Σx²/(nA+nB) − combined mean²','The between-batch mean difference affects the combined spread.',['squares','mean']),
          step('sd','Combined SD = '+fmt(Math.sqrt(all.variance)),'Take the square root after combining variances correctly.',['variance'])
        ],distractors:[wrong('Combined SD = (SDA + SDB)/2','Standard deviations cannot be averaged to recover a combined variance.')],
        answers:[ans('Combined mean',all.mean),ans('Combined standard deviation',Math.sqrt(all.variance))],
        scene:graph([curve('Weighted mean',f=>(A.length*sA.mean+f*B.length*sB.mean)/(A.length+f*B.length))],0,1,{xLabel:'Fractional weight of batch B',yLabel:'Combined mean'}),verification:{kind:'combinedData',A,B}};
    },
    stemLeafComparison(r){
      const shift=int(r,0,8),A=[12,15,15,18,22,26,29,33,37].map(x=>x+shift),B=A.map(x=>2*x-5);
      const q1=a=>(a[1]+a[2])/2,q3=a=>(a[6]+a[7])/2,iqrA=q3(A)-q1(A),iqrB=q3(B)-q1(B);
      const leaves=a=>[...new Set(a.map(x=>Math.floor(x/10)))].map(s=>'stem '+s+': '+a.filter(x=>Math.floor(x/10)===s).map(x=>x%10).join(', ')).join('; ');
      return {title:'Two samples, one shared stem scale',story:'Two ranked traces reveal a difference in centre and spread that can also be displayed with back-to-back stems and leaves.',
        question:'Construct a back-to-back stem-and-leaf display and compare the samples. Enter each median, each IQR and sample A’s mode.',
        givens:['Sample A: '+A.join(', ')+'.','Sample B: '+B.join(', ')+'.','Use tens as stems and units as leaves. Exclude the median when taking half-sample quartiles.'],
        assumptions:'Both samples measure the same quantity in the same units. Duplicated values remain duplicated leaves.',
        objectives:objectives('5.1',['represent','location']),steps:[
          step('stems','A: '+leaves(A)+'; B: '+leaves(B),'Separate tens and units while preserving every observation.'),
          step('centre','Medians: A='+A[4]+', B='+B[4]+'; mode of A='+A[1],'The median uses rank; the mode uses frequency.',['stems']),
          step('spread','IQR(A)='+fmt(iqrA)+'; IQR(B)='+fmt(iqrB),'Subtract the lower quartile from the upper quartile.',['stems']),
          step('compare','B has the higher median and larger IQR','Compare centre and spread using the same units.',['centre','spread'])
        ],distractors:[wrong('Delete repeated leaves before drawing the display','Repeated observations must remain, or the sample distribution changes.')],
        answers:[ans('Median A',A[4]),ans('Median B',B[4]),ans('IQR A',iqrA),ans('IQR B',iqrB),ans('Mode A',A[1])],
        rubric:['Use a shared ordered stem column, with leaves for A and B on opposite sides and a clear key.','Retain both copies of the repeated observation.','Discuss the advantage of retaining individual values and the limitation when the dataset becomes very large.'],
        scene:graph([curve('Sample A ranked values',x=>A[Math.min(8,Math.max(0,Math.floor(x)-1))]),curve('Sample B ranked values',x=>B[Math.min(8,Math.max(0,Math.floor(x)-1))],'gold')],1,9,{xLabel:'Rank',yLabel:'Observed value'}),verification:{kind:'stemLeaf',A,B}};
    }
  });

  add('s1-counting','Selections and constrained arrangements','5.2',['selection','arrangements','restrictions'],{
    orderedRoles(r){
      const n=int(r,5,9),k=pick(r,[2,3]),value=factorial(n)/factorial(n-k);
      return {title:'Different roles make order matter',story:'A branching count grows as each distinct role is filled from the remaining candidates.',
        question:'How many assignments of the distinct roles are possible?',givens:[n+' distinct candidates are available for '+k+' distinct roles.','One person can occupy at most one role.'],
        assumptions:'All candidates are eligible for every role; an exchange of role holders creates a different assignment.',
        objectives:objectives('5.2',['selection','arrangements']),steps:[step('choices','Available choices: '+Array.from({length:k},(_,i)=>n-i).join(', '),'Each filled role removes one candidate.'),step('multiply','Count = '+Array.from({length:k},(_,i)=>n-i).join(' × ')+' = '+value,'Multiply the successive numbers of choices.',['choices'])],
        distractors:[wrong('Count = n choose k','A combination chooses the people but does not assign their distinct roles.')],answers:[ans('Number of assignments',value,'',0)],
        scene:graph([curve('Partial assignments',x=>{let v=1;for(let j=0;j<Math.floor(x);j++)v*=n-j;return v;})],0,k,{xLabel:'Roles assigned',yLabel:'Number of assignments'}),verification:{kind:'orderedRoles',n,k}};
    },
    restrictedCommittee(r){
      const A=int(r,4,7),B=int(r,3,6),k=pick(r,[3,4]),count=sum(Array.from({length:k-1},(_,i)=>{const j=i+2;return choose(A,j)*choose(B,k-j);}));
      return {title:'Choose a team with a membership rule',story:'The total count accumulates over disjoint cases with different numbers of experienced members.',
        question:'How many unordered teams satisfy the rule?',givens:[A+' experienced and '+B+' new members are available.','Choose a team of '+k+' with at least 2 experienced members.'],
        assumptions:'People are distinct, team order is irrelevant, and each person is selected at most once.',
        objectives:objectives('5.2',['selection','restrictions']),steps:[step('cases','Experienced count j can be '+Array.from({length:k-1},(_,i)=>i+2).join(', '),'Partition teams into disjoint cases.'),step('caseCount','For each j: C('+A+',j) C('+B+','+k+'−j)','Choose independently from the two groups within a fixed case.',['cases']),step('sum','Total = '+count,'Add the counts of the disjoint cases.',['caseCount'])],
        distractors:[wrong('Count only teams with exactly 2 experienced members','At least 2 also includes teams with more experienced members.')],
        answers:[ans('Number of teams',count,'',0)],scene:graph([curve('Teams with j experienced',x=>{const j=Math.round(x);return choose(A,j)*choose(B,k-j);})],0,k,{xLabel:'Experienced members',yLabel:'Number of teams'}),verification:{kind:'committee',A,B,k}};
    },
    repeatedObjects(r){
      const a=pick(r,[2,3]),b=pick(r,[2,3]),n=a+b+2,count=factorial(n)/(factorial(a)*factorial(b));
      return {title:'Repeated symbols share an arrangement',story:'The count distinguishes labelled positions while removing swaps of indistinguishable copies.',
        question:'How many distinct linear arrangements can be made?',givens:['The symbols are '+a+' copies of A, '+b+' copies of B, one C and one D.'],
        assumptions:'Copies of the same letter are indistinguishable. The arrangements are in a line, not around a circle.',
        objectives:objectives('5.2',['arrangements']),steps:[step('label','Temporarily labelled copies give '+n+'! arrangements','Start with all copies treated as distinct.'),step('duplicates','Each visible arrangement is counted '+a+'!×'+b+'! times','Permuting copies of A or B does not produce a different visible arrangement.'),step('divide','Distinct arrangements = '+n+'!/('+a+'!'+b+'!) = '+count,'Divide out the repeated labellings.',['label','duplicates'])],
        distractors:[wrong('Distinct arrangements = n!','This would count swaps between identical letters as different arrangements.')],
        answers:[ans('Distinct arrangements',count,'',0)],scene:graph([curve('Raw labelled arrangements',x=>factorial(Math.floor(x)))],0,n,{xLabel:'Labelled positions filled',yLabel:'Arrangements before removing duplicates'}),verification:{kind:'repeated',a,b,n}};
    },
    adjacentPair(r){
      const n=int(r,5,8),count=2*factorial(n-1);
      return {title:'Keep two people together',story:'Two named people form one movable block, while their order inside the block can still change.',
        question:'How many line-ups place the two named people next to each other?',givens:[n+' distinct people stand in a line. A and B must be adjacent.'],
        assumptions:'Every position is distinct; A–B and B–A are different orders.',
        objectives:objectives('5.2',['arrangements','restrictions']),steps:[step('block','Treat A and B as one block: '+(n-1)+' objects','Collapse the required adjacent pair.'),step('outside','Arrange the objects in '+(n-1)+'! ways','The remaining people and the block are distinct.',['block']),step('inside','The pair has 2 possible internal orders','Do not lose the A–B/B–A distinction.'),step('total','Count = 2×'+(n-1)+'! = '+count,'Multiply internal and external choices.',['outside','inside'])],
        distractors:[wrong('Count = (n−1)!','The pair can appear in two internal orders.')],answers:[ans('Allowed line-ups',count,'',0)],
        scene:graph([curve('Adjacent line-ups for n people',x=>2*factorial(Math.max(1,Math.floor(x)-1)))],2,n,{xLabel:'Number of people',yLabel:'Allowed arrangements'}),verification:{kind:'adjacent',n}};
    },
    separatedPair(r){
      const n=int(r,5,8),count=factorial(n)-2*factorial(n-1);
      return {title:'Exclude the neighbouring pair',story:'The allowed arrangement count is what remains after the adjacent-pair cases are removed.',
        question:'How many line-ups keep A and B apart?',givens:[n+' distinct people stand in a line. A and B must not be adjacent.'],
        assumptions:'All positions are distinct and there are no other restrictions.',
        objectives:objectives('5.2',['arrangements','restrictions']),steps:[step('all','All line-ups = '+n+'!','Count the unrestricted sample space.'),step('forbidden','Adjacent line-ups = 2×'+(n-1)+'!','Use one pair-block with two internal orders.'),step('subtract','Allowed = '+n+'! − 2×'+(n-1)+'! = '+count,'Subtract the forbidden subset once.',['all','forbidden'])],
        distractors:[wrong('Subtract only (n−1)!','Both orders of the adjacent pair are forbidden.')],answers:[ans('Allowed line-ups',count,'',0)],
        scene:graph([curve('Allowed line-ups',x=>{const j=Math.max(3,Math.floor(x));return factorial(j)-2*factorial(j-1);})],3,n,{xLabel:'Number of people',yLabel:'Separated-pair arrangements'}),verification:{kind:'separated',n}};
    },
    labelledRows(r){
      const m=pick(r,[3,4]),special=3,total=2*m,k=2,count=choose(special,k)*choose(total-special,m-k)*factorial(m)**2;
      return {title:'Choose the front row, then seat everyone',story:'Membership selection and seat ordering happen at different stages of a two-row arrangement.',
        question:'How many seating arrangements place exactly two of the three named people in the front row?',givens:[total+' distinct people occupy two labelled rows of '+m+' labelled seats.','Three people are designated as the named group.'],
        assumptions:'Front/back and each left-to-right seat position are distinguished. Every seat is filled.',
        objectives:objectives('5.2',['selection','arrangements','restrictions']),steps:[step('named','Choose the 2 named front-row people in C(3,2) ways','The requirement is exactly two.'),step('others','Choose the other '+(m-2)+' front-row people in C('+(total-3)+','+(m-2)+') ways','Fill the rest of the front row from outside the named group.'),step('order','Arrange each selected row in '+m+'! ways','The remaining people automatically form the back row.'),step('total','Count = C(3,2) C('+(total-3)+','+(m-2)+') ('+m+'!)² = '+count,'Multiply the independent selection and ordering stages.',['named','others','order'])],
        distractors:[wrong('Choose the back-row membership again independently','Once the front row is selected, the remaining people are fixed; choosing again would overcount.')],
        answers:[ans('Seating arrangements',count,'',0)],scene:graph([curve('Cumulative front-row group cases',x=>{let v=0;for(let j=0;j<=Math.floor(x);j++)v+=choose(3,j)*choose(total-3,m-j);return v;})],0,3,{xLabel:'Named front-row members included through',yLabel:'Front-row selections'}),verification:{kind:'rows',m,special,k}};
    }
  });

  add('s1-probability','Sample spaces, dependence and information','5.3',['enumerate','rules','independence','conditional'],{
    diceEnumeration(r){
      const threshold=int(r,6,10),counts=Array(13).fill(0);for(let a=1;a<=6;a++)for(let b=1;b<=6;b++)counts[a+b]++;
      const favourable=sum(counts.slice(threshold)),value=favourable/36;
      return {title:'Equal dice outcomes, unequal totals',story:'As the total threshold moves, a changing number of equally likely ordered dice pairs qualifies.',
        question:'Find the probability that the total is at least '+threshold+'. Explain why totals cannot all be treated as equally likely.',
        givens:['Two independent fair six-sided dice are rolled.','Each ordered pair of faces has probability 1/36.'],
        assumptions:'The dice are independent and fair; an ordered pair distinguishes the first and second die.',
        objectives:objectives('5.3',['enumerate','rules']),steps:[step('space','There are 6×6 = 36 equally likely ordered pairs','The elementary outcomes are pairs, not totals.'),step('count','Favourable pairs = '+favourable,'Count every ordered pair whose sum reaches the threshold.'),step('probability','P(total ≥ '+threshold+') = '+favourable+'/36 = '+fmt(value,4),'Divide favourable outcomes by all equally likely outcomes.',['space','count'])],
        distractors:[wrong('There are 11 equally likely totals from 2 to 12','Some totals have more ordered pairs than others.')],
        answers:[statAns('Probability',value)],rubric:['Provide an enumeration or a table that counts ordered pairs exactly once.'],
        scene:countScene(x=>counts[x]/36,2,12),verification:{kind:'dice',threshold}};
    },
    eventRelationships(r){
      const independent=r()<.5;let cells;
      if(independent){const a=int(r,2,5),b=int(r,2,5),c=int(r,1,4),d=int(r,1,4);cells=[a*c,a*d,b*c,b*d];}
      else cells=[r()<.3?0:int(r,1,5),int(r,3,8),int(r,3,8),int(r,1,7)];
      const [both,aOnly,bOnly,neither]=cells,N=sum(cells),pA=(both+aOnly)/N,pB=(both+bOnly)/N,pAB=both/N,union=(N-neither)/N,conditional=both/(both+bOnly),isIndependent=both*N===(both+aOnly)*(both+bOnly);
      return {title:'Overlap is not independence',story:'A probability display tracks the overlap alongside the product of the two event probabilities.',
        question:'Find P(A∪B), P(A|B), and whether A and B are independent. Enter 1 for independent and 0 otherwise; explain the comparison.',
        givens:['Equally likely records: both='+both+', A only='+aOnly+', B only='+bOnly+', neither='+neither+'.'],
        assumptions:'Select one record uniformly at random. Event B has positive probability.',
        objectives:objectives('5.3',['rules','conditional','independence']),steps:[
          step('marginals','P(A)='+fmt(pA,4)+'; P(B)='+fmt(pB,4)+'; P(A∩B)='+fmt(pAB,4),'Use the four disjoint parts to form the event totals.'),
          step('union','P(A∪B) = 1 − P(neither) = '+fmt(union,4),'Count either event without duplicating the overlap.'),
          step('conditional','P(A|B) = P(A∩B)/P(B) = '+fmt(conditional,4),'Restrict the sample space to B.',['marginals']),
          step('independence','Compare P(A∩B) with P(A)P(B): '+(isIndependent?'equal':'not equal'),'Independence is a product condition, not a no-overlap condition.',['marginals'])
        ],distractors:[wrong('Mutually exclusive events are always independent','Two nonzero-probability events with no overlap cannot satisfy the independence product condition.')],
        answers:[statAns('P(A or B)',union),statAns('P(A given B)',conditional),ans('Independent? 1 yes, 0 no',Number(isIndependent),'',0)],
        rubric:['Compare exact counts or unrounded probabilities for independence.','State whether the events are mutually exclusive separately from whether they are independent.'],
        scene:graph([curve('Observed overlap',()=>pAB),curve('Product at candidate P(A)',x=>x*pB,'gold')],0,1,{xLabel:'Candidate P(A)',yLabel:'Joint probability'}),verification:{kind:'events',cells}};
    },
    conditionalTree(r){
      const p=pick(r,[.3,.4,.6,.7]),a=pick(r,[.1,.2,.3]),b=pick(r,[.02,.05,.08]),total=p*a+(1-p)*b,posterior=p*a/total;
      return {title:'Trace a flagged item back to its route',story:'Two routes contribute different numbers of flagged items. Observing a flag changes how plausible each route becomes.',
        question:'Find the probability an item is flagged, and the probability it used route A given that it is flagged.',
        givens:['P(route A)='+p+'; P(route B)='+(1-p).toFixed(1)+'.','P(flag|A)='+a+'; P(flag|B)='+b+'.'],
        assumptions:'Routes A and B partition all items. The conditional flag probabilities apply within each route.',
        objectives:objectives('5.3',['rules','conditional']),steps:[step('A','P(A and flag) = '+p+'×'+a,'Multiply along the A branch.'),step('B','P(B and flag) = '+fmt(1-p)+'×'+b,'Multiply along the B branch.'),step('total','P(flag) = '+fmt(total,4),'Add the disjoint routes leading to a flag.',['A','B']),step('reverse','P(A|flag) = P(A and flag)/P(flag) = '+fmt(posterior,4),'Condition on the observed flag.',['A','total'])],
        distractors:[wrong('P(A|flag) = P(flag|A)','Reversing the condition changes the denominator and generally changes the probability.')],
        answers:[statAns('Probability of a flag',total),statAns('Probability of A given a flag',posterior)],
        scene:graph([curve('Overall flag probability',x=>x*a+(1-x)*b)],0,1,{xLabel:'Proportion using A',yLabel:'Flag probability'}),verification:{kind:'conditionalTree',p,a,b}};
    },
    withoutReplacement(r){
      const R=int(r,4,8),B=int(r,3,7),n=3,k=pick(r,[1,2]),value=choose(R,k)*choose(B,n-k)/choose(R+B,n);
      return {title:'A sample changes what remains',story:'A three-item sample is classified by its number of red items; removing an item changes later probabilities.',
        question:'Find the probability that exactly '+k+' of the three selected items are red.',
        givens:[R+' red and '+B+' blue items are mixed. Three are selected uniformly without replacement.'],
        assumptions:'Items are distinct although colours may match. Every unordered three-item sample is equally likely.',
        objectives:objectives('5.3',['enumerate','rules','conditional']),steps:[step('all','All samples = C('+(R+B)+',3)','Count unordered samples of three.'),step('favourable','Favourable = C('+R+','+k+') C('+B+','+(n-k)+')','Choose the requested red and blue counts separately.'),step('ratio','Probability = '+fmt(value,4),'Divide the favourable selections by the full sample space.',['all','favourable'])],
        distractors:[wrong('Use a binomial model with p = R/(R+B)','Without replacement, later draws have changed success probabilities and are dependent.')],
        answers:[statAns('Probability',value)],
        scene:countScene(x=>choose(R,x)*choose(B,n-x)/choose(R+B,n),0,n),verification:{kind:'withoutReplacement',R,B,n,k}};
    }
  });

  add('s1-discrete','General discrete models, binomial and geometric','5.4',['table','moments','binomial','geometric'],{
    unknownNormaliser(r){
      const xs=[-2,0,3,5],weights=[1,int(r,2,5),int(r,2,4),int(r,1,3)],W=sum(weights),mean=sum(xs.map((x,i)=>x*weights[i]))/W,variance=sum(xs.map((x,i)=>x*x*weights[i]))/W-mean*mean;
      return {title:'Complete a finite probability model',story:'Four outcome probabilities must share a total area of one before the model can predict its mean and spread.',
        question:'Find k, E(X) and Var(X).',givens:['X takes values '+xs.join(', ')+'.','Corresponding probabilities are '+weights.map(w=>w+'k').join(', ')+'.'],
        assumptions:'These are all possible outcomes. Variance is a property of the probability distribution, not a sample-variance estimate.',
        objectives:objectives('5.4',['table','moments']),steps:[step('normalise','('+weights.join('+')+')k = 1','The probabilities must sum to one.'),step('constant','k = 1/'+W,'Determine the probability scale.',['normalise']),step('mean','E(X) = Σxp = '+fmt(mean),'Weight each outcome by its probability.',['constant']),step('second','E(X²) = Σx²p','Square outcomes before averaging.',['constant']),step('variance','Var(X) = E(X²) − E(X)² = '+fmt(variance),'Subtract the squared mean from the second moment.',['mean','second'])],
        distractors:[wrong('E(X²) = E(X)²','Averaging the squares and squaring the average are different operations.')],
        answers:[statAns('Normalising constant k',1/W),ans('Expectation',mean),ans('Variance',variance)],
        scene:countScene(x=>{const i=xs.indexOf(x);return i<0?0:weights[i]/W;},-2,5),verification:{kind:'finitePMF',xs,weights}};
    },
    maximumOfDice(r){
      const faces=pick(r,[4,6,8]),xs=Array.from({length:faces},(_,i)=>i+1),weights=xs.map(k=>2*k-1),total=faces*faces,mean=sum(xs.map((x,i)=>x*weights[i]))/total,variance=sum(xs.map((x,i)=>x*x*weights[i]))/total-mean*mean;
      return {title:'The larger of two rolls',story:'The maximum can stay below k only when both dice stay below k; successive squares produce the probability masses.',
        question:'Construct the distribution of X, the larger die value, then find E(X) and Var(X).',
        givens:['Two independent fair '+faces+'-sided dice, numbered 1 to '+faces+', are rolled. X is their maximum.'],
        assumptions:'All '+total+' ordered dice pairs are equally likely.',
        objectives:objectives('5.4',['table','moments']),steps:[step('cumulative','P(X ≤ k) = k²/'+total+' for k=1,…,'+faces,'Both dice must lie among the first k faces.'),step('mass','P(X=k) = [k²−(k−1)²]/'+total+' = (2k−1)/'+total,'Subtract successive cumulative probabilities.',['cumulative']),step('mean','E(X) = Σk(2k−1)/'+total+' = '+fmt(mean),'Calculate the first moment.',['mass']),step('second','E(X²) = Σk²(2k−1)/'+total,'Calculate the second moment.',['mass']),step('variance','Var(X) = '+fmt(variance),'Subtract the squared mean.',['mean','second'])],
        distractors:[wrong('P(X=k)=1/'+faces,'A maximum of two dice is not uniformly distributed.')],
        answers:[ans('Expectation',mean),ans('Variance',variance)],rubric:['List every possible maximum with the number of ordered pairs producing it.','Check that the masses sum to one.'],
        scene:countScene(k=>(2*k-1)/total,1,faces),verification:{kind:'maximumDice',faces}};
    },
    binomialRange(r){
      const n=int(r,8,15),p=pick(r,[.2,.3,.4,.6]),lo=int(r,1,3),hi=Math.min(n,lo+int(r,2,4)),value=bCDF(n,p,hi)-bCDF(n,p,lo-1);
      return {title:'A range of success counts',story:'The event includes several neighbouring bars of a binomial probability distribution.',
        question:'Find P('+lo+' ≤ X ≤ '+hi+'), E(X) and Var(X).',givens:[n+' independent trials each have success probability '+p+'. X counts successes.'],
        assumptions:'The number of trials is fixed, each outcome is success/failure, and the success probability is common to all independent trials.',
        objectives:objectives('5.4',['binomial','moments']),steps:[step('model','X ~ B('+n+','+p+')','Check the binomial conditions.'),step('mass','P(X=k)=C('+n+',k)'+p+'^k('+fmt(1-p)+')^('+n+'−k)','A count combines arrangements and the probability of each arrangement.',['model']),step('range','Sum the masses for k='+lo+' to '+hi+': '+fmt(value,4),'The requested range contains multiple disjoint counts.',['mass']),step('moments','E(X)=np='+fmt(n*p)+'; Var(X)=np(1−p)='+fmt(n*p*(1-p)),'Use the binomial moment formulas.',['model'])],
        distractors:[wrong('P(lo ≤ X ≤ hi) = P(X=hi)−P(X=lo)','Subtracting endpoint masses does not sum an interval.')],
        answers:[statAns('Range probability',value),ans('Expectation',n*p),ans('Variance',n*p*(1-p))],
        scene:countScene(k=>bP(n,p,k),0,n),verification:{kind:'binomialRange',n,p,lo,hi}};
    },
    binomialParameters(r){
      const n=pick(r,[10,15,20,25]),p=pick(r,[.2,.4,.6,.8]),mean=n*p,variance=n*p*(1-p);
      return {title:'Recover a binomial model from its moments',story:'The variance-to-mean ratio changes with success probability, revealing a model parameter without knowing the number of trials first.',
        question:'Find n and p.',givens:['X is binomial, with E(X)='+fmt(mean)+' and Var(X)='+fmt(variance)+'.'],
        assumptions:'The summaries are exact and come from a binomial model.',
        objectives:objectives('5.4',['binomial','moments']),steps:[step('equations','np = '+fmt(mean)+'; np(1−p) = '+fmt(variance),'Write both moment relations.'),step('ratio','1−p = Var(X)/E(X)','Divide to eliminate n.',['equations']),step('probability','p = '+p,'Recover the success probability.',['ratio']),step('trials','n = E(X)/p = '+n,'Check that the recovered trial count is a positive integer.',['probability'])],
        distractors:[wrong('p = Var(X)/E(X)','For a binomial variable, that ratio equals 1−p.')],
        answers:[ans('Number of trials n',n,'',0),ans('Success probability p',p)],
        scene:graph([curve('Variance/mean',x=>1-x)],0,1,{xLabel:'Success probability',yLabel:'Variance-to-mean ratio'}),verification:{kind:'binomialParameters',mean,variance}};
    },
    geometricFirstSuccess(r){
      const p=pick(r,[.2,.25,.4,.5]),k=int(r,2,7),exact=(1-p)**(k-1)*p,tail=(1-p)**k;
      return {title:'Waiting for the first success',story:'Each failed trial leaves the same chance of success on the next independent trial; the waiting-time masses decay.',
        question:'Find P(X='+k+'), P(X>'+k+') and E(X), where X is the trial number of the first success.',
        givens:['Independent trials have common success probability '+p+'.','X=1 means success on the very first trial.'],
        assumptions:'Trials continue until the first success. The displayed PMF shows only an initial portion of the infinite support.',
        objectives:objectives('5.4',['geometric']),steps:[step('exact','P(X='+k+') = ('+fmt(1-p)+')^'+(k-1)+'×'+p,'The first k−1 trials fail and trial k succeeds.'),step('tail','P(X>'+k+') = ('+fmt(1-p)+')^'+k,'All first k trials must fail.'),step('mean','E(X) = 1/p = '+fmt(1/p),'The geometric mean counts the successful trial as well.')],
        distractors:[wrong('P(X=k)=(1−p)^k p','This counts one failure too many under the trial-number convention.')],
        answers:[statAns('Probability of first success at k',exact),statAns('Probability of waiting beyond k',tail),ans('Expected trial number',1/p)],
        scene:countScene(x=>(1-p)**(x-1)*p,1,Math.max(12,k+3)),verification:{kind:'geometric',p,k}};
    },
    geometricMemoryless(r){
      const p=pick(r,[.2,.25,.4]),m=int(r,2,6),k=int(r,2,5),value=(1-p)**k;
      return {title:'What changes after several failures?',story:'Conditioning on past failures removes their shared probability factor, leaving the same future waiting mechanism.',
        question:'Given no success in the first '+m+' trials, find the probability of no success in the next '+k+' trials and the expected number of additional trials until success.',
        givens:['Trials are independent with success probability '+p+' each.'],
        assumptions:'Future success probabilities are unchanged by the recorded failures; the geometric model uses trial counts starting at one.',
        objectives:objectives('5.4',['geometric']),steps:[step('conditional','P(X>'+(m+k)+' | X>'+m+') = P(X>'+(m+k)+')/P(X>'+m+')','The longer waiting event is a subset of the conditioning event.'),step('cancel','[(1−p)^('+(m+k)+')]/[(1−p)^'+m+'] = (1−p)^'+k,'Cancel the probability of the known failures.',['conditional']),step('future','Future waiting mean = 1/p = '+fmt(1/p),'Independence leaves the future waiting-time distribution unchanged.',['cancel'])],
        distractors:[wrong('Success is now more likely because many trials have failed','Independent trials do not acquire a higher success probability after failures.')],
        answers:[statAns('Probability of k further failures',value),ans('Expected additional trials',1/p)],
        scene:countScene(x=>(1-p)**(x-1)*p,1,12),verification:{kind:'geometricMemoryless',p,m,k}};
    }
  });

  add('s1-normal','Normal areas, inverse problems and count approximation','5.5',['standardise','inverse','approximation'],{
    intervalArea(r){
      const mu=int(r,40,80),sigma=int(r,3,9),z1=pick(r,[-2,-1.5,-1,-.5]),z2=pick(r,[.5,1,1.5,2]),lo=mu+sigma*z1,hi=mu+sigma*z2,value=normalCDF(z2)-normalCDF(z1);
      return {title:'Two thresholds enclose a normal area',story:'Moving lower and upper thresholds carve an interval from a continuous bell-shaped model.',
        question:'Find P('+fmt(lo)+' < X < '+fmt(hi)+'). Sketch the region used.',
        givens:['X ~ N('+mu+','+sigma*sigma+'), with second parameter the variance.',normalTable()],
        assumptions:'The normal model is stipulated. Endpoints have probability zero; use standard deviation σ when standardising.',
        objectives:objectives('5.5',['standardise']),steps:[step('sd','σ = √'+sigma*sigma+' = '+sigma,'Take the square root of the variance.'),step('bounds','z₁ = ('+fmt(lo)+'−'+mu+')/'+sigma+'; z₂ = ('+fmt(hi)+'−'+mu+')/'+sigma,'Standardise both thresholds.',['sd']),step('area','Probability = Φ(z₂) − Φ(z₁) = '+fmt(value,4),'Subtract cumulative areas, not densities.',['bounds'])],
        distractors:[wrong('Standardise by dividing by σ²','A z-score is measured in standard deviations, not variances.')],
        answers:[statAns('Interval probability',value)],rubric:['Sketch a bell curve centred at the mean with the correct interval shaded.'],
        scene:normalScene(mu,sigma),verification:{kind:'normalInterval',mu,sigma,lo,hi}};
    },
    inversePercentile(r){
      const mu=int(r,30,90),sigma=int(r,3,12),p=pick(r,[.9,.95,.975,.99]),z=inverseNormal(p),x=mu+sigma*z;
      return {title:'Find the boundary for a target proportion',story:'A threshold moves until the cumulative normal area reaches the requested fraction.',
        question:'Find the value c such that P(X ≤ c) = '+p+'.',
        givens:['X has normal mean '+mu+' and standard deviation '+sigma+'.',criticalTable],
        assumptions:'Use the stated normal model and the supplied standard-normal quantiles.',
        objectives:objectives('5.5',['inverse']),steps:[step('quantile','Φ(z) = '+p+' gives z ≈ '+fmt(z,6),'Use an inverse area lookup.'),step('standardise','(c−μ)/σ = z','Link the raw threshold to its standard score.'),step('recover','c = μ + σz = '+fmt(x),'Undo the standardisation.',['quantile','standardise'])],
        distractors:[wrong('c = (z−μ)/σ','This standardises again instead of returning to the original units.')],
        answers:[ans('Threshold c',x)],
        scene:graph([curve('Cumulative normal area',v=>normalCDF((v-mu)/sigma))],mu-3*sigma,mu+3*sigma,{xLabel:'Threshold c',yLabel:'Cumulative probability'}),verification:{kind:'normalQuantile',mu,sigma,p}};
    },
    recoverParameters(r){
      const mu=int(r,30,70),sigma=int(r,3,10),z=.6744897501960817,x1=mu-z*sigma,x2=mu+z*sigma;
      return {title:'Recover the centre and spread from two percentiles',story:'Two marked percentile positions fix both the location and scale of a normal curve.',
        question:'Find the mean and standard deviation.',givens:['For normal X, P(X ≤ '+fmt(x1,9)+')=0.25 and P(X ≤ '+fmt(x2,9)+')=0.75.','Reference: Φ(−0.674489750)=0.25; Φ(0.674489750)=0.75; Φ(0)=0.5.'],
        assumptions:'Treat the displayed thresholds as exact to the supplied precision. The two percentiles are distinct.',
        objectives:objectives('5.5',['inverse']),steps:[step('lower',fmt(x1,9)+' = μ − 0.674489750σ','Write the lower-quantile equation.'),step('upper',fmt(x2,9)+' = μ + 0.674489750σ','Write the upper-quantile equation.'),step('mean','Add the equations: μ = '+mu,'Symmetric percentile positions share their midpoint.',['lower','upper']),step('scale','Subtract the equations: σ = '+sigma,'The percentile separation determines the scale.',['lower','upper'])],
        distractors:[wrong('σ = upper percentile − lower percentile','A percentile gap must be divided by its standard-normal gap.')],
        answers:[ans('Mean',mu),ans('Standard deviation',sigma)],
        scene:normalScene(mu,sigma),verification:{kind:'normalParameters',x1,x2,p1:.25,p2:.75}};
    },
    binomialNormalApprox(r){
      const n=pick(r,[80,100,120]),p=pick(r,[.3,.4,.5,.6]),mu=n*p,sigma=Math.sqrt(n*p*(1-p)),lo=Math.floor(mu-sigma),hi=Math.ceil(mu+sigma),z1=(lo-.5-mu)/sigma,z2=(hi+.5-mu)/sigma,value=normalCDF(z2)-normalCDF(z1);
      return {title:'A discrete count becomes a continuous band',story:'A normal curve approximates a run of neighbouring binomial bars; half-unit boundaries preserve the discrete endpoints.',
        question:'Use a normal approximation to estimate P('+lo+' ≤ X ≤ '+hi+'). State why the approximation is reasonable.',
        givens:['X ~ B('+n+','+p+').',normalTable()],
        assumptions:'Trials are independent with a constant success probability. Both np and n(1−p) are large; the answer requested is the normal approximation.',
        objectives:objectives('5.5',['approximation','standardise']),steps:[step('moments','μ=np='+fmt(mu)+'; σ²=np(1−p)='+fmt(sigma*sigma),'Match the approximating normal mean and variance.'),step('continuity','Use '+(lo-.5)+' < Y < '+(hi+.5),'Include the full bars for both endpoints.'),step('z','z_lower='+fmt(z1,6)+'; z_upper='+fmt(z2,6),'Standardise the corrected boundaries.',['moments','continuity']),step('area','Approximate probability = '+fmt(value,4),'Subtract the two normal cumulative areas.',['z'])],
        distractors:[wrong('Use bounds lo+0.5 and hi−0.5','That would remove half of each endpoint bar from an inclusive interval.')],
        answers:[statAns('Approximate interval probability',value)],rubric:['State the binomial model conditions and why the normal approximation is suitable.','Show both continuity corrections in the correct directions.'],
        scene:normalScene(mu,sigma),verification:{kind:'binomialApprox',n,p,lo,hi}};
    }
  });

  add('s2-poisson','Poisson rates, probabilities and approximations','6.1',['model','probabilities','moments','binomial-approx','normal-approx'],{
    rateAndWindow(r){
      const rate=pick(r,[1,2,3,4]),time=pick(r,[.5,1,1.5,2]),lambda=rate*time,k=int(r,1,5),exact=pP(lambda,k),atLeast=1-pCDF(lambda,k-1);
      return {title:'Changing the observation window',story:'A constant event rate produces larger count distributions as the observation interval grows.',
        question:'Find P(X='+k+'), P(X≥'+k+'), E(X) and Var(X) for the specified interval.',
        givens:['Events follow a Poisson process at '+rate+' events per minute.','Observe for '+time+' minutes; X counts events in that interval.'],
        assumptions:'Events occur independently at a constant average rate, with negligible chance of multiple events in a sufficiently short interval.',
        objectives:objectives('6.1',['model','probabilities','moments']),steps:[
          step('window','λ = rate × time = '+fmt(lambda),'Match the model parameter to the chosen interval.'),
          step('point','P(X='+k+') = e^(−λ)λ^'+k+'/'+k+'! = '+fmt(exact,4),'Use the Poisson probability mass.',['window']),
          step('tail','P(X≥'+k+') = 1 − Σ[j=0 to '+(k-1)+'] e^(−λ)λ^j/j! = '+fmt(atLeast,4),'The complement stops one count below the inclusive threshold.',['window']),
          step('moments','E(X) = Var(X) = λ = '+fmt(lambda),'Both Poisson moments equal the interval parameter.',['window'])
        ],distractors:[wrong('Use the per-minute rate unchanged for every interval','The Poisson parameter is the expected count in the actual observation interval.')],
        answers:[statAns('Exact-count probability',exact),statAns('At-least probability',atLeast),ans('Expectation',lambda),ans('Variance',lambda)],
        rubric:['Explain whether a constant rate and independent occurrences are reasonable in the stated setting.'],
        scene:countScene(x=>pP(lambda,x),0,Math.ceil(lambda+4*Math.sqrt(lambda)+3)),verification:{kind:'poissonWindow',rate,time,k}};
    },
    conditionalPositive(r){
      const lambda=int(r,2,6),value=(1-pCDF(lambda,1))/(1-pP(lambda,0));
      return {title:'An interval known to be nonempty',story:'Once an interval is known to contain an event, the zero-event outcome is removed and the remaining probabilities are renormalised.',
        question:'Given that at least one event occurred, find the probability that at least two occurred.',
        givens:['The count in each interval has distribution Po('+lambda+').'],
        assumptions:'The conditioning information concerns the same interval as the event of interest.',
        objectives:objectives('6.1',['probabilities']),steps:[step('nonempty','P(X≥1)=1−e^(−'+lambda+')','Remove only the zero-count event.'),step('two','P(X≥2)=1−e^(−'+lambda+')(1+'+lambda+')','Remove the zero- and one-count events.'),step('condition','P(X≥2|X≥1)=P(X≥2)/P(X≥1) = '+fmt(value,4),'The numerator event is contained within the conditioning event.',['nonempty','two'])],
        distractors:[wrong('P(X≥2|X≥1)=P(X≥2)','Knowing that the interval is nonempty changes the relevant sample space.')],
        answers:[statAns('Conditional probability',value)],
        scene:countScene(x=>x===0?0:pP(lambda,x)/(1-pP(lambda,0)),0,Math.ceil(lambda+4*Math.sqrt(lambda)+3)),verification:{kind:'poissonConditional',lambda}};
    },
    rareBinomial(r){
      const n=pick(r,[100,150,200]),lambda=pick(r,[1,2,3,4]),p=lambda/n,k=int(r,0,4),value=pCDF(lambda,k);
      return {title:'Many rare opportunities',story:'A large collection of rare independent successes produces a count that can be approximated by a Poisson distribution.',
        question:'Use a Poisson approximation to estimate P(X≤'+k+'). Explain the approximation conditions.',
        givens:['X ~ B('+n+','+fmt(p,8)+').'],
        assumptions:'Use the stipulated exact p=λ/n as displayed to sufficient precision. The requested answer is an approximation, not the exact binomial probability.',
        objectives:objectives('6.1',['binomial-approx','probabilities']),steps:[step('conditions','n is large and p is small','The individual trials must still satisfy the binomial assumptions.'),step('match','λ = np = '+lambda,'Match the mean of the count.',['conditions']),step('sum','P(X≤'+k+') ≈ Σ[j=0 to '+k+'] e^(−'+lambda+')'+lambda+'^j/j! = '+fmt(value,4),'Sum the approximating Poisson masses.',['match'])],
        distractors:[wrong('Use λ=p','The expected number of successes is np, not the probability of one success.')],
        answers:[statAns('Poisson approximation',value)],rubric:['State that n is large, p small and np modest, and identify the independent-trial assumption.'],
        scene:countScene(x=>pP(lambda,x),0,12),verification:{kind:'binomialPoisson',n,p,lambda,k}};
    },
    normalApproximation(r){
      const lambda=pick(r,[20,30,40,50]),upper=r()<.5,k=Math.round(lambda+(upper?1:-1)*Math.sqrt(lambda)),boundary=k+(upper?-.5:.5),z=(boundary-lambda)/Math.sqrt(lambda),value=upper?1-normalCDF(z):normalCDF(z);
      return {title:'A large Poisson count viewed continuously',story:'The count threshold is moved to a half-unit boundary before a normal area is used.',
        question:'Use a normal approximation to find P(X'+(upper?'≥':'≤')+k+').',
        givens:['X ~ Po('+lambda+').',normalTable()],
        assumptions:'The Poisson mean is sufficiently large for the requested normal approximation; use continuity correction.',
        objectives:objectives('6.1',['normal-approx','moments']),steps:[step('normal','Y ~ N('+lambda+','+lambda+')','Poisson mean and variance are both λ.'),step('boundary','Use Y '+(upper?'> ':'< ')+boundary,'Shift the inclusive count boundary by half a unit in the correct direction.'),step('score','z = ('+boundary+'−'+lambda+')/√'+lambda+' = '+fmt(z,6),'Standardise with standard deviation √λ.',['normal','boundary']),step('area','Approximation = '+(upper?'1−Φ(z)':'Φ(z)')+' = '+fmt(value,4),'Choose the requested tail.',['score'])],
        distractors:[wrong('Use standard deviation λ','For Poisson counts the variance is λ, so the standard deviation is √λ.')],
        answers:[statAns('Normal approximation',value)],
        scene:normalScene(lambda,Math.sqrt(lambda)),verification:{kind:'poissonNormal',lambda,k,upper}};
    }
  });

  add('s2-combinations','Transformations, sums and dependence','6.2',['linear','independent','normal','poisson'],{
    affineTransformation(r){
      const mu=int(r,2,8),variance=int(r,2,9),a=pick(r,[-3,-2,2,3]),b=int(r,-5,8);
      return {title:'A change of scale and origin',story:'A shift moves the centre while the square of a scale factor controls the variance, even for a negative scale.',
        question:'For Y='+a+'X'+(b>=0?'+':'')+b+', find E(Y) and Var(Y).',givens:['E(X)='+mu+'; Var(X)='+variance+'.'],
        assumptions:'X has finite variance. Its distribution need not be normal for these two moment identities.',
        objectives:objectives('6.2',['linear']),steps:[step('mean','E(aX+b)=aE(X)+b','Expectation responds linearly to scale and shift.'),step('variance','Var(aX+b)=a²Var(X)','Translation does not change spread; scale enters squared.'),step('values','E(Y)='+fmt(a*mu+b)+'; Var(Y)='+fmt(a*a*variance),'Substitute the supplied constants.',['mean','variance'])],
        distractors:[wrong('Var(aX+b)=aVar(X)+b','Variance does not transform like a mean and cannot become negative because a is negative.')],
        answers:[ans('Expectation of Y',a*mu+b),ans('Variance of Y',a*a*variance)],
        scene:graph([curve('Variance after scaling',x=>x*x*variance)],-4,4,{xLabel:'Scale factor',yLabel:'Transformed variance'}),verification:{kind:'affine',mu,variance,a,b}};
    },
    independentNormals(r){
      const mx=int(r,20,40),my=int(r,8,18),sx=int(r,2,5),sy=int(r,2,5),a=pick(r,[1,2]),b=pick(r,[-2,-1,1]),mu=a*mx+b*my,variance=a*a*sx*sx+b*b*sy*sy,z=pick(r,[-1,-.5,.5,1,1.5]),c=mu+z*Math.sqrt(variance),value=1-normalCDF(z);
      return {title:'Combining independent normal measurements',story:'A new normal curve forms when independent measurements are scaled and added or subtracted.',
        question:'For W='+a+'X'+(b>0?'+':'')+b+'Y, find its mean, variance and P(W>'+fmt(c,8)+').',
        givens:['X ~ N('+mx+','+sx*sx+'); Y ~ N('+my+','+sy*sy+'). X and Y are independent.',normalTable()],
        assumptions:'The second normal parameter is variance. Independence justifies adding the scaled variances even when a coefficient is negative.',
        objectives:objectives('6.2',['linear','independent','normal']),steps:[step('mean','E(W)='+a+'×'+mx+'+'+b+'×'+my+' = '+mu,'Keep the signs of the coefficients in the mean.'),step('variance','Var(W)='+a+'²×'+sx*sx+'+'+b+'²×'+sy*sy+' = '+variance,'Square both coefficients and add independent variances.'),step('normal','W ~ N('+mu+','+variance+')','Independent normal linear combinations are normal.',['mean','variance']),step('tail','P(W>c)=1−Φ((c−μW)/σW) = '+fmt(value,4),'Standardise using the new mean and standard deviation.',['normal'])],
        distractors:[wrong('Subtract variances when subtracting measurements','For independent variables, even a difference has the sum of the appropriately scaled variances.')],
        answers:[ans('Mean of W',mu),ans('Variance of W',variance),statAns('Upper-tail probability',value)],
        scene:normalScene(mu,Math.sqrt(variance)),verification:{kind:'independentNormals',mx,my,sx,sy,a,b,c}};
    },
    repeatedVersusIndependent(r){
      const n=int(r,3,7),mu=int(r,2,9),variance=int(r,2,10);
      return {title:'Many draws versus many copies of one draw',story:'Independent observations accumulate uncertainty differently from multiplying a single random observation.',
        question:'Find the common expectation, Var(X₁+…+Xn), and Var(nX), where the Xi are independent copies of X.',
        givens:['n='+n+'; E(X)='+mu+'; Var(X)='+variance+'.','S=X₁+…+Xn uses n independent observations. T=nX repeats the same observation n times.'],
        assumptions:'All Xi have the same distribution as X; the n terms in T are perfectly dependent because they are the same variable.',
        objectives:objectives('6.2',['linear','independent']),steps:[step('means','E(S)=E(T)=nμ = '+n*mu,'Linearity of expectation does not require independence.'),step('independent','Var(S)=nVar(X) = '+n*variance,'Independent variance contributions add.'),step('same','Var(T)=n²Var(X) = '+n*n*variance,'Scaling one observation multiplies its variance by the square of the scale.')],
        distractors:[wrong('Var(nX)=nVar(X)','That rule applies to a sum of independent copies, not repeated use of one variable.')],
        answers:[ans('Common expectation',n*mu),ans('Variance of independent sum',n*variance),ans('Variance of nX',n*n*variance)],
        scene:graph([curve('Independent-sum variance',x=>x*variance),curve('One-draw scaled variance',x=>x*x*variance,'gold')],1,n,{xLabel:'Number of observations or scale',yLabel:'Variance'}),verification:{kind:'replicas',n,mu,variance}};
    },
    poissonSum(r){
      const a=int(r,1,5),b=int(r,1,5),k=int(r,2,8),lambda=a+b,value=pP(lambda,k);
      return {title:'Two independent event streams',story:'Counts from independent streams contribute to the same total observation window.',
        question:'Identify the total-count distribution and find P(X+Y='+k+'). Enter its Poisson parameter and the probability.',
        givens:['X ~ Po('+a+'), Y ~ Po('+b+'), independently.'],
        assumptions:'The two counts refer to the specified common observation period and are independent.',
        objectives:objectives('6.2',['poisson','independent']),steps:[step('sum','X+Y ~ Po('+a+'+'+b+')','The sum of independent Poisson variables is Poisson.'),step('parameter','λ = '+lambda,'Add the component parameters.',['sum']),step('probability','P(X+Y='+k+') = e^(−'+lambda+')'+lambda+'^'+k+'/'+k+'! = '+fmt(value,4),'Use the total distribution.',['parameter'])],
        distractors:[wrong('X−Y is also Poisson with parameter λX−λY','A difference can be negative and is not generally Poisson.')],
        answers:[ans('Poisson parameter of the total',lambda),statAns('Probability',value)],
        scene:countScene(x=>pP(lambda,x),0,lambda+10),verification:{kind:'poissonSum',a,b,k}};
    },
    dependentCancellation(r){
      const mu=int(r,2,8),variance=int(r,2,9),a=int(r,2,4),b=int(r,3,9);
      return {title:'A dependency changes the variance rule',story:'Two expressions share exactly the same random input. Subtracting the shared part removes all randomness.',
        question:'Y='+a+'X+'+b+'. Find E(Y−'+a+'X) and Var(Y−'+a+'X). Explain why independent variance addition cannot be used.',
        givens:['E(X)='+mu+'; Var(X)='+variance+'; Y is defined from the same X.'],
        assumptions:'The relation Y=aX+b holds for every outcome. X and Y are therefore not independent.',
        objectives:objectives('6.2',['linear','independent']),steps:[step('substitute','Y−'+a+'X = ('+a+'X+'+b+')−'+a+'X','Use the actual relationship before applying moment rules.'),step('cancel','Y−'+a+'X = '+b,'The random contributions cancel for every outcome.',['substitute']),step('moments','Expectation = '+b+'; variance = 0','A constant random variable has no spread.',['cancel'])],
        distractors:[wrong('Var(Y−aX)=Var(Y)+a²Var(X)','The simple addition formula requires independence, which fails here.')],
        answers:[ans('Expectation of Y−aX',b),ans('Variance of Y−aX',0)],
        rubric:['Explain the dependence by referring to the shared input X, not merely a numerical correlation.'],
        scene:graph([curve('Y−aX',x=>(a*x+b)-a*x)],mu-5,mu+5,{xLabel:'Possible value of X',yLabel:'Difference'}),verification:{kind:'dependentCancellation',mu,variance,a,b}};
    }
  });

  add('s2-continuous','Density, area, moments and percentiles','6.3',['density','probabilities','moments','percentiles'],{
    polynomialDensity(r){
      const b=int(r,2,6),power=pick(r,[1,2,3]),k=(power+1)/b**(power+1),mean=b*(power+1)/(power+2),second=b*b*(power+1)/(power+3),variance=second-mean*mean,fn=x=>x>=0&&x<=b?k*x**power:0;
      return {title:'Make a density carry unit area',story:'The area under a rising density fixes its scale; weighting the same area by x and x² gives its moments.',
        question:'Find k, E(X) and Var(X).',givens:['f(x)=kx^'+power+' for 0≤x≤'+b+', and zero elsewhere.'],
        assumptions:'A valid density must be nonnegative and integrate to one. A density height is not a point probability.',
        objectives:objectives('6.3',['density','moments']),steps:[step('normalise','∫₀^'+b+' kx^'+power+' dx = 1','The total probability area is one.'),step('constant','k = '+(power+1)+'/'+b+'^'+(power+1)+' = '+fmt(k,6),'Integrate and solve for the positive scale.',['normalise']),step('mean','E(X)=∫₀^'+b+' x f(x) dx = '+fmt(mean),'Weight the density by the variable.',['constant']),step('second','E(X²)=∫₀^'+b+' x² f(x) dx = '+fmt(second),'Weight by the square before integrating.',['constant']),step('variance','Var(X)=E(X²)−E(X)² = '+fmt(variance),'The difference is nonnegative.',['mean','second'])],
        distractors:[wrong('E(X)=∫f(x)dx','The unweighted density integral is one; expectation needs the factor x.')],
        answers:[ans('Density constant k',k,'',6),ans('Expectation',mean),ans('Variance',variance)],
        scene:densityScene(fn,0,b),verification:{kind:'polynomialDensity',b,power}};
    },
    intervalDensity(r){
      const b=pick(r,[.5,1,2,4]),lo=b*pick(r,[.1,.2,.25]),hi=b*pick(r,[.6,.75,.9]),F=x=>2*x/b-(x/b)**2,value=F(hi)-F(lo),fn=x=>x>=0&&x<=b?2*(b-x)/(b*b):0;
      return {title:'Area can be a probability when height is not',story:'A decreasing triangular density may exceed height one, while any interval’s probability remains an area between zero and one.',
        question:'Find P('+fmt(lo)+'<X<'+fmt(hi)+') and P(X='+fmt((lo+hi)/2)+').',
        givens:['f(x)=2('+b+'−x)/'+fmt(b*b)+' for 0≤x≤'+b+', zero elsewhere.'],
        assumptions:'X is continuous. Distinguish a density height from the probability area assigned to an event.',
        objectives:objectives('6.3',['density','probabilities']),steps:[step('area','P(lo<X<hi)=∫[lo to hi] 2('+b+'−x)/'+fmt(b*b)+' dx','Integrate over the requested interval.'),step('primitive','An antiderivative is 2x/'+b+'−x²/'+fmt(b*b),'Integrate each term.'),step('evaluate','Interval probability = '+fmt(value,4),'Subtract endpoint values of the antiderivative.',['area','primitive']),step('point','P(X=c)=0','A continuous point event has zero area regardless of the density height.')],
        distractors:[wrong('P(X=c)=f(c)','Density measures probability per unit of x, not probability at an exact point.')],
        answers:[statAns('Interval probability',value),ans('Point probability',0)],
        scene:densityScene(fn,0,b),verification:{kind:'triangularDensity',b,lo,hi}};
    },
    percentileByArea(r){
      const b=int(r,2,7),p=pick(r,[.25,.5,.75,.9]),q=b*Math.cbrt(p);
      return {title:'Locate a percentile by accumulated area',story:'The shaded probability area grows as its right boundary moves through a quadratic density.',
        question:'Find c such that P(X≤c)='+p+'.',givens:['f(x)=3x²/'+b+'³ for 0≤x≤'+b+', zero elsewhere.'],
        assumptions:'Find the percentile directly from an integral of the density; no separate cumulative-distribution formula is assumed known.',
        objectives:objectives('6.3',['percentiles','probabilities']),steps:[step('area','∫₀^c 3x²/'+b+'³ dx = '+p,'The area to the left must equal the target probability.'),step('equation','c³/'+b+'³ = '+p,'Evaluate the integral.',['area']),step('root','c = '+b+' ∛('+p+') = '+fmt(q),'Use the nonnegative root in the support.',['equation'])],
        distractors:[wrong('Set f(c)=p','A percentile is determined by cumulative area, not the density height.')],
        answers:[ans('Percentile c',q)],
        scene:graph([curve('Accumulated probability',x=>(x/b)**3)],0,b,{xLabel:'Upper integration boundary',yLabel:'Probability area'}),verification:{kind:'densityQuantile',b,p}};
    },
    infiniteSupport(r){
      const a=int(r,1,4),multiple=pick(r,[2,3,4]),cut=a*multiple,mean=1.5*a,variance=.75*a*a,tail=(a/cut)**3,fn=x=>x>=a?3*a**3/x**4:0;
      return {title:'An infinite tail can have finite moments',story:'The density continues beyond the visible window, and its remaining probability shrinks with the threshold.',
        question:'Verify that the density has total area one, then find E(X), Var(X) and P(X>'+cut+').',
        givens:['f(x)=3×'+a+'³/x⁴ for x≥'+a+', and zero below '+a+'.'],
        assumptions:'The support extends to infinity; the graph shows only part of it. Evaluate the improper integrals using limits.',
        objectives:objectives('6.3',['density','probabilities','moments']),steps:[step('normalise','∫[a to ∞]3a³x⁻⁴ dx = 1','Take the limit at infinity; the remaining term vanishes.'),step('mean','E(X)=∫[a to ∞]3a³x⁻³ dx = 3a/2','Include one factor of x.'),step('second','E(X²)=∫[a to ∞]3a³x⁻² dx = 3a²','Include two factors of x.'),step('variance','Var(X)=3a²−(3a/2)² = 3a²/4','Subtract the squared mean.',['mean','second']),step('tail','P(X>'+cut+') = ('+a+'/'+cut+')³ = '+fmt(tail,4),'Integrate from the threshold to infinity.',['normalise'])],
        distractors:[wrong('The visible graph endpoint is the largest possible value','The plotted window is finite, but the specified support is unbounded.')],
        answers:[ans('Expectation',mean),ans('Variance',variance),statAns('Tail probability',tail)],rubric:['Show the limiting antiderivative at infinity and check nonnegativity on the support.'],
        scene:densityScene(fn,a,5*a),verification:{kind:'infiniteDensity',a,cut}};
    }
  });

  function sampleMeanProblem(r,large){
    const mu=int(r,10,30),sigma=large?mu:int(r,3,8),n=large?pick(r,[64,100,144]):pick(r,[4,9,16]),z=pick(r,[.5,1,1.5]),se=sigma/Math.sqrt(n),threshold=mu+z*se,value=1-normalCDF(z);
    return {title:large?'A skewed population, a steadier sample mean':'A normal population gives an exact normal mean',story:'A sample mean varies less than an individual observation as independent sample size increases.',
      question:'Find the standard error and '+(large?'an approximate':'the')+' probability that the sample mean exceeds '+fmt(threshold)+'.',
      givens:[large?'Individual waiting times are exponentially distributed with mean '+mu+' and standard deviation '+sigma+'.':'Individual observations are normal with mean '+mu+' and standard deviation '+sigma+'.','A random independent sample has size '+n+'.',normalTable()],
      assumptions:large?'Use the CLT normal approximation for this large independent sample. The original population remains skewed.':'The sample observations are independent and the population is normal, so the sample mean is exactly normal.',
      objectives:objectives('6.4',['mean-distribution']),steps:[step('mean','E(X̄)=μ = '+mu,'Averaging does not change the expectation.'),step('variance','Var(X̄)=σ²/n; SE=σ/√n='+fmt(se),'Independence makes variances add before division by n².'),step('model','X̄ '+(large?'approximately':'exactly')+' follows N(μ,σ²/n)','State why the normal model applies.',['mean','variance']),step('tail','P(X̄>c) '+(large?'≈':'=')+' 1−Φ((c−μ)/SE) = '+fmt(value,4),'Standardise by standard error, not individual standard deviation.',['model'])],
      distractors:[wrong('Standard error = σ/n','Variance divides by n; standard deviation divides by √n.')],
      answers:[ans('Standard error',se),statAns('Sample-mean tail probability',value)],
      rubric:[large?'Explain that the CLT approximates the distribution of the sample mean, not the shape of the individual population.':'Explain why normality of the population gives an exact normal sampling distribution.'],
      scene:normalScene(mu,se),verification:{kind:'sampleMean',mu,sigma,n,threshold,large}};
  }
  function meanCIProblem(r,estimated){
    const n=estimated?pick(r,[80,100,120]):pick(r,[9,16,25]),mean=int(r,30,80),sd=int(r,3,12),confidence=pick(r,[.9,.95,.99]),z=inverseNormal((1+confidence)/2),margin=z*sd/Math.sqrt(n),S=n*mean,Q=(n-1)*sd*sd+n*mean*mean;
    const givens=estimated?['Independent random sample: n='+n+', Σx='+S+', Σx²='+Q+'.']:['Random sample size='+n+', sample mean='+mean+'.','Population is normal with known standard deviation '+sd+'.'];
    givens.push('Confidence level = '+confidence*100+'%.',criticalTable);
    const initial=estimated?[step('mean','x̄=Σx/n = '+mean,'Estimate the unknown population mean.'),step('variance','s²=[Σx²−(Σx)²/n]/(n−1) = '+sd*sd,'Use the unbiased population-variance estimate.',['mean'])]:[step('mean','x̄ = '+mean+'; known σ = '+sd,'Use the sample mean as centre and the known population spread.')];
    return {title:estimated?'Estimate uncertainty from a large sample':'A confidence interval with known spread',story:'The interval expands symmetrically around the estimate according to the confidence level and standard error.',
      question:'Calculate the lower and upper limits of the '+confidence*100+'% '+(estimated?'approximate ':'')+'confidence interval for the population mean. Explain its repeated-sampling meaning.',
      givens,assumptions:estimated?'Use a large-sample normal interval with s estimating σ. The observations are independent, representative and have finite variance.':'The population variance is known and the random sample comes from the stated normal population.',
      objectives:objectives('6.4',estimated?['unbiased','mean-ci']:['mean-ci']),
      steps:[...initial,step('critical','z*='+fmt(z,6),'Allocate equal probability (1−confidence)/2 to each normal tail.'),step('margin','Margin = z* × '+sd+'/√'+n+' = '+fmt(margin),'Use the standard error of the sample mean.',[estimated?'variance':'mean','critical']),step('bounds','Interval = ['+fmt(mean-margin)+', '+fmt(mean+margin)+']','Add and subtract the margin from the sample mean.',['margin'])],
      distractors:[wrong('The interval contains this fraction of individual observations','A mean confidence interval concerns the unknown population mean, not the spread of individual data.')],
      answers:[ans('Lower confidence limit',mean-margin),ans('Upper confidence limit',mean+margin)],
      rubric:['In repeated use of the method, approximately the stated percentage of intervals would cover the fixed population mean.','Do not say the already-computed fixed interval contains that percentage of individual measurements.'],
      scene:graph([curve('Upper interval endpoint',c=>mean+c*sd/Math.sqrt(n)),curve('Lower interval endpoint',c=>mean-c*sd/Math.sqrt(n),'gold')],0,3,{xLabel:'Critical standard-normal value',yLabel:'Confidence limit'}),verification:{kind:'meanCI',n,mean,sd,confidence,estimated,S,Q}};
  }
  add('s2-sampling','Random samples, estimation and confidence','6.4',['sampling','mean-distribution','unbiased','mean-ci','proportion-ci'],{
    randomNumberSample(r){
      const N=pick(r,[20,30,40]),ids=[];while(ids.length<4){const j=int(r,1,N);if(!ids.includes(j))ids.push(j);}
      const stream=[0,N+7,ids[0],ids[0],ids[1],N+2,ids[2],ids[3]],mean=sum(ids.map(j=>2*j+5))/4;
      return {title:'Turn random digits into a valid sample',story:'A sampling scanner accepts valid, previously unused labels and rejects out-of-range or duplicate labels.',
        question:'Select four distinct population labels using the stream, then calculate their sample mean. Explain each rejection.',
        givens:['Population labels run from 01 to '+String(N).padStart(2,'0')+'. The value for label j is x=2j+5.','Random two-digit stream: '+stream.map(x=>String(x).padStart(2,'0')).join(', ')+'.','Read left to right; reject 00, labels above '+N+', and already accepted labels.'],
        assumptions:'The two-digit stream is sampled uniformly with independent digits. The target is a simple random sample without replacement from the labelled population.',
        objectives:objectives('6.4',['sampling']),steps:[step('rule','Accept only unused labels in 01…'+N,'Rejection prevents invalid labels and repeat selections.'),step('accepted','Accepted labels: '+ids.join(', '),'Continue until four distinct valid labels are obtained.',['rule']),step('values','Selected values: '+ids.map(j=>2*j+5).join(', '),'Apply the known measurement mapping.',['accepted']),step('mean','Sample mean = '+fmt(mean),'Average the four selected measurements.',['values'])],
        distractors:[wrong('Replace out-of-range labels with the nearest valid label','Such a rule gives boundary labels extra probability and biases selection.')],
        answers:[ans('Selected sample mean',mean)],
        rubric:['Identify each accepted label and explain rejection of 00, the out-of-range labels and the duplicate.','Explain why uniform random labels give equal selection opportunity, unlike choosing convenient observations.'],
        scene:graph([curve('Accepted count by stream position',x=>{const seen=new Set();for(const j of stream.slice(0,Math.floor(x)))if(j>=1&&j<=N)seen.add(j);return seen.size;})],0,stream.length,{xLabel:'Random entries read',yLabel:'Distinct accepted labels'}),verification:{kind:'randomSample',N,ids,stream}};
    },
    samplingBias(r){
      const N=500,V=pick(r,[80,100,125]),n=20,p=n/V;
      return {title:'Random within volunteers is still selective',story:'A sample can be random inside a restricted group while excluding much of its intended population.',
        question:'Find the inclusion probability for a volunteer and for a non-volunteer. Explain whether the sample is a simple random sample of all 500 people.',
        givens:['The target population has '+N+' people. Only '+V+' volunteer.','Choose '+n+' people uniformly without replacement from the volunteers.'],
        assumptions:'Volunteering may relate to the characteristic being studied. No claim of representativeness follows from random selection within volunteers.',
        objectives:objectives('6.4',['sampling']),steps:[step('volunteer','P(selected | volunteer) = '+n+'/'+V,'Every volunteer has the same opportunity within the volunteer pool.'),step('excluded','P(selected | non-volunteer) = 0','The procedure never selects a non-volunteer.'),step('comparison','Selection opportunity differs across the target population','Randomness within the restricted pool does not remove its selection bias.',['volunteer','excluded'])],
        distractors:[wrong('Every target-population person has probability n/N','Non-volunteers are excluded entirely from this procedure.')],
        answers:[statAns('Volunteer inclusion probability',p),ans('Non-volunteer inclusion probability',0)],
        rubric:['Distinguish the target population from the available volunteer pool.','Explain a plausible link between volunteering and the measured characteristic, without asserting bias in a particular numerical direction.'],
        scene:graph([curve('Volunteer inclusion chance',x=>x/V),curve('Non-volunteer inclusion chance',()=>0,'gold')],0,V,{xLabel:'Number selected',yLabel:'Inclusion probability'}),verification:{kind:'samplingBias',N,V,n}};
    },
    unbiasedEstimates(r){
      const data=Array.from({length:int(r,6,10)},()=>int(r,8,25)),n=data.length,S=sum(data),Q=sum(data.map(x=>x*x)),mean=S/n,variance=(Q-S*S/n)/(n-1);
      return {title:'Estimate a population from a finite sample',story:'The sample mean uses the observed centre, while the population-variance estimate compensates for estimating that centre from the same data.',
        question:'Find unbiased estimates of the population mean and variance.',givens:['Random independent sample: '+data.join(', ')+'.'],
        assumptions:'The observations come from the same population with finite variance. The requested variance is an unbiased population-variance estimate, not descriptive variance with divisor n.',
        objectives:objectives('6.4',['unbiased']),steps:[step('summaries','n='+n+'; Σx='+S+'; Σx²='+Q,'Collect the raw-data totals.'),step('mean','x̄=Σx/n = '+fmt(mean),'The sample mean is unbiased for the population mean.',['summaries']),step('deviations','Σ(x−x̄)² = Σx²−(Σx)²/n','Remove the squared estimated-centre contribution.',['summaries','mean']),step('variance','s² = Σ(x−x̄)²/(n−1) = '+fmt(variance),'Use n−1 for an unbiased population-variance estimate.',['deviations'])],
        distractors:[wrong('Use n as the divisor for the requested unbiased estimate','Dividing by n describes sample spread but underestimates population variance on average.')],
        answers:[ans('Estimated population mean',mean),ans('Unbiased variance estimate',variance)],
        rubric:['Explain unbiased as correct on average over repeated random samples, not exact for every individual sample.'],
        scene:graph([curve('Squared deviation from candidate centre',x=>sum(data.map(y=>(y-x)**2)))],Math.min(...data)-1,Math.max(...data)+1,{xLabel:'Candidate centre',yLabel:'Sum of squared deviations'}),verification:{kind:'unbiased',data}};
    },
    exactNormalMean:r=>sampleMeanProblem(r,false),
    centralLimitMean:r=>sampleMeanProblem(r,true),
    knownVarianceInterval:r=>meanCIProblem(r,false),
    largeSampleInterval:r=>meanCIProblem(r,true),
    proportionInterval(r){
      const n=pick(r,[200,300,400]),p=pick(r,[.3,.4,.6,.7]),count=Math.round(n*p),confidence=pick(r,[.9,.95,.99]),z=inverseNormal((1+confidence)/2),se=Math.sqrt(p*(1-p)/n),margin=z*se;
      return {title:'Estimate an unknown population proportion',story:'A sample proportion supplies both the centre and an estimated standard error for an approximate interval.',
        question:'Find the lower and upper '+confidence*100+'% confidence limits for the population proportion.',
        givens:['A random sample of '+n+' independent items contains '+count+' successes.',criticalTable],
        assumptions:'Use the large-sample normal interval. The estimated success and failure counts are both sufficiently large; the requested interval is approximate.',
        objectives:objectives('6.4',['proportion-ci']),steps:[step('estimate','p̂ = '+count+'/'+n+' = '+p,'Estimate the population success proportion.'),step('se','Estimated SE = √[p̂(1−p̂)/n] = '+fmt(se,6),'Use the sampling variation of a proportion.',['estimate']),step('critical','z* = '+fmt(z,6),'Use the two-sided confidence level.'),step('bounds','Interval = p̂ ± z*SE = ['+fmt(p-margin,4)+', '+fmt(p+margin,4)+']','Compute the endpoints without premature rounding.',['se','critical'])],
        distractors:[wrong('SE = √[p̂(1−p̂)]','The sample-proportion variance includes division by the sample size.')],
        answers:[statAns('Lower proportion limit',p-margin),statAns('Upper proportion limit',p+margin)],
        rubric:['Check that estimated success/failure counts support the approximation.','Interpret coverage of the population proportion in repeated sampling, not a fraction of individual binary outcomes.'],
        scene:graph([curve('Upper limit',x=>p+x*se),curve('Lower limit',x=>p-x*se,'gold')],0,3,{xLabel:'Critical standard-normal value',yLabel:'Population-proportion limit'}),verification:{kind:'proportionCI',n,count,confidence}};
    },
    requiredSampleSize(r){
      const sd=int(r,4,12),margin=pick(r,[.5,1,1.5]),confidence=pick(r,[.9,.95,.99]),z=inverseNormal((1+confidence)/2),bound=(z*sd/margin)**2,n=Math.ceil(bound);
      return {title:'Choose a sample size for a precision target',story:'The confidence margin falls with the square root of sample size, so halving it requires substantially more observations.',
        question:'Find the smallest integer sample size giving a confidence margin no greater than '+margin+'.',
        givens:['Known population standard deviation='+sd+'. Confidence level='+confidence*100+'%.',criticalTable],
        assumptions:'Use the normal-mean interval with known population variance. The population is normal and observations are sampled independently.',
        objectives:objectives('6.4',['mean-ci']),steps:[step('margin','z*σ/√n ≤ '+margin,'Express the requested maximum half-width.'),step('square','n ≥ (z*σ/'+margin+')² = '+fmt(bound,6),'Rearrange the positive quantities and square.',['margin']),step('integer','Minimum n = '+n,'Round upward so the required precision is achieved.',['square'])],
        distractors:[wrong('Round the computed bound to the nearest integer','Rounding down can produce a margin larger than the stated maximum.')],
        answers:[ans('Minimum sample size',n,'',0)],
        scene:graph([curve('Confidence margin',x=>z*sd/Math.sqrt(x))],Math.max(1,n/4),n*2,{xLabel:'Sample size',yLabel:'Confidence half-width'}),verification:{kind:'sampleSize',sd,margin,confidence}};
    }
  });

  const tailValue=(lower,upper,side)=>side==='lower'?lower:side==='upper'?upper:Math.min(1,2*Math.min(lower,upper));
  const alternative=(parameter,nullValue,side)=>parameter+(side==='lower'?' < ':side==='upper'?' > ':' ≠ ')+nullValue;
  function countTest(r,dist,approx){
    const side=pick(r,['lower','upper','two']),alpha=.05,n=approx?pick(r,[100,150,200]):pick(r,[15,20,25]),p0=pick(r,[.3,.4,.5]);
    const lambda=approx?pick(r,[25,35,50]):pick(r,[3,5,7]),mu=dist==='binomial'?n*p0:lambda,variance=dist==='binomial'?n*p0*(1-p0):lambda,sd=Math.sqrt(variance);
    const shift=pick(r,[-2.8,-2,-1,.5,1,2,2.8]),x=Math.max(0,Math.min(dist==='binomial'?n:1e9,Math.round(mu+shift*sd)));
    const zl=(x+.5-mu)/sd,zu=(x-.5-mu)/sd;
    const lower=approx?normalCDF(zl):dist==='binomial'?bCDF(n,p0,x):pCDF(lambda,x);
    const upper=approx?1-normalCDF(zu):dist==='binomial'?1-bCDF(n,p0,x-1):1-pCDF(lambda,x-1);
    const pv=tailValue(lower,upper,side),reject=pv<=alpha,parameter=dist==='binomial'?'p':'λ',nullValue=dist==='binomial'?p0:lambda;
    const model=dist==='binomial'?'X ~ B('+n+','+p0+') under H₀.':'X ~ Po('+lambda+') under H₀.';
    const givens=[model,'Observed count x='+x+'. Use significance level 5% and a '+(side==='two'?'two-sided':side+'-tailed')+' test.'];
    if(side==='two')givens.push('Use the equal-tailed convention p-value = min(1, 2×the smaller inclusive tail probability).');
    if(approx)givens.push(normalTable());
    const steps=[step('hypotheses','H₀: '+parameter+' = '+nullValue+'; H₁: '+alternative(parameter,nullValue,side),'Choose the hypotheses and tail before using the observed count.')];
    if(approx){
      steps.push(step('normal','Approximate null count by N('+fmt(mu)+','+fmt(variance)+')','Match the null mean and variance; check the approximation conditions.'));
      steps.push(step('continuity','P(X≤x)≈Φ((x+0.5−μ)/σ); P(X≥x)≈1−Φ((x−0.5−μ)/σ)','Each inclusive count tail includes its full endpoint bar.',['normal']));
    }else steps.push(step('nullModel',model,'Evaluate tail probabilities using the null parameter.'));
    steps.push(step('tail','p-value = '+fmt(pv,6),side==='two'?'Double the smaller inclusive tail and cap at one.':'Use the inclusive tail in the alternative’s direction.',[approx?'continuity':'nullModel','hypotheses']));
    steps.push(step('decision',reject?'Reject H₀: the p-value is at most 0.05.':'Do not reject H₀: the p-value exceeds 0.05.','Compare with the significance level and express the evidence in context.',['tail']));
    return {title:(approx?'Approximate':'Exact')+' '+dist+' test, '+(side==='two'?'two tails':side+' tail'),
      story:'The null distribution shows how unusual the observed count is in the direction specified by the alternative.',
      question:'State the hypotheses, calculate '+(approx?'the approximate ':'the ')+'p-value and make a 5% decision. Enter 1 to reject H₀, or 0 not to reject; explain your conclusion in words.',
      givens,assumptions:(dist==='binomial'?'Trials are independent with common probability. ':'The Poisson rate model and independent occurrences apply. ')+(approx?'Use a justified normal approximation and continuity correction; the computed p-value is approximate.':'Use exact probabilities under the null. '),
      objectives:objectives('6.5',['logic',approx?'approximation':'exact']),steps,
      distractors:[wrong('Choose the alternative after seeing which tail looks smaller','The direction of the test must follow the research question, not be selected to make the result significant.')],
      answers:[statAns('P-value',pv),ans('Decision: 1 reject, 0 do not reject',Number(reject),'',0)],
      rubric:conclusionRubric,
      scene:approx?normalScene(mu,sd):countScene(k=>dist==='binomial'?bP(n,p0,k):pP(lambda,k),0,dist==='binomial'?n:Math.ceil(lambda+5*Math.sqrt(lambda)+3)),
      verification:{kind:'countTest',dist,approx,side,alpha,n,p0,lambda,x}};
  }
  function meanTest(r,estimated){
    const n=estimated?pick(r,[64,100,144]):pick(r,[9,16,25]),sigma=int(r,3,10),mu0=int(r,30,70),z=pick(r,[-2.8,-2,-1,-.5,.5,1,2,2.8]),xbar=mu0+z*sigma/Math.sqrt(n),side=pick(r,['lower','upper','two']),alpha=.05;
    const pv=tailValue(normalCDF(z),1-normalCDF(z),side),reject=pv<=alpha;
    return {title:estimated?'A large-sample mean test':'A mean test with known population variance',
      story:'The sample mean is located on its null sampling distribution, using standard error to measure its distance from the claimed mean.',
      question:'Calculate the test statistic, p-value and 5% test decision. Enter 1 to reject H₀ or 0 not to reject; explain the evidence about the mean.',
      givens:['H₀ claims population mean μ='+mu0+'. Use a '+(side==='two'?'two-sided':side+'-tailed')+' alternative.','n='+n+'; sample mean='+fmt(xbar,9)+'.',estimated?'The unbiased sample variance is s²='+sigma*sigma+'.':'The population is normal with known variance σ²='+sigma*sigma+'.',normalTable()],
      assumptions:estimated?'Use a large independent random sample from a population with finite variance; the normal test with estimated standard error is approximate.':'Independent observations come from the stated normal population, with variance known independently of the sample.',
      objectives:objectives('6.5',['logic','mean']),steps:[
        step('hypotheses','H₀: μ='+mu0+'; H₁: '+alternative('μ',mu0,side),'The alternative determines which tail or tails count against the null.'),
        step('error','SE = '+sigma+'/√'+n+' = '+fmt(sigma/Math.sqrt(n)),'Use population standard deviation, or its stated large-sample estimate, divided by √n.'),
        step('statistic','z = (x̄−μ₀)/SE = '+fmt(z),'Measure the sample-mean displacement in standard-error units.',['error']),
        step('tail','p-value = '+fmt(pv,6),'Use the null normal area in the preselected alternative direction.',['statistic','hypotheses']),
        step('decision',reject?'Reject H₀ at 5%.':'Do not reject H₀ at 5%.','A decision concerns evidence, not proof that either hypothesis is true.',['tail'])
      ],distractors:[wrong('Use the sample mean in place of μ₀ when standardising','The null hypothesis supplies the reference mean being tested.')],
      answers:[ans('Test statistic z',z),statAns('P-value',pv),ans('Decision: 1 reject, 0 do not reject',Number(reject),'',0)],
      rubric:conclusionRubric,scene:normalScene(mu0,sigma/Math.sqrt(n)),verification:{kind:'meanTest',estimated,n,sigma,mu0,xbar,side,alpha}};
  }
  function countErrors(r,dist){
    const side=pick(r,['lower','upper']),alpha=.05,n=pick(r,[15,20,25]),p0=pick(r,[.3,.4,.5]),p1=p0+(side==='upper'?.15:-.15),lambda0=pick(r,[3,5,7]),lambda1=lambda0+(side==='upper'?2:-1.5);
    const cdf0=k=>dist==='binomial'?bCDF(n,p0,k):pCDF(lambda0,k),cdf1=k=>dist==='binomial'?bCDF(n,p1,k):pCDF(lambda1,k);
    let c;
    if(side==='upper'){c=0;while(1-cdf0(c-1)>alpha)c++;}
    else{c=-1;while(cdf0(c+1)<=alpha)c++;}
    const typeI=side==='upper'?1-cdf0(c-1):cdf0(c),typeII=side==='upper'?cdf1(c-1):1-cdf1(c),parameter=dist==='binomial'?'p':'λ',nullValue=dist==='binomial'?p0:lambda0,altValue=dist==='binomial'?p1:lambda1;
    return {title:'The two ways a count test can be wrong',story:'The same critical region has one probability under the null and another under a particular alternative.',
      question:'Find the critical count c, actual Type I error probability, and Type II error probability at the stated alternative.',
      givens:[dist==='binomial'?'X~B('+n+',p).':'X~Po(λ).','H₀: '+parameter+'='+nullValue+'; H₁: '+alternative(parameter,nullValue,side)+'.','Use the largest rejection region of the form X'+(side==='upper'?'≥':'≤')+'c having null probability at most 0.05.','For Type II error use '+parameter+'='+fmt(altValue)+'.'],
      assumptions:'Use exact count probabilities and the stated one-sided region. Discreteness can make the actual significance smaller than 5%.',
      objectives:objectives('6.5',['errors','exact','logic']),steps:[
        step('critical','Choose c='+c+' for rejection when X'+(side==='upper'?'≥':'≤')+'c','Choose the boundary with null rejection probability at most the nominal level, and verify that extending by one count would exceed it.'),
        step('typeI','P(Type I) = P_null(reject) = '+fmt(typeI,6),'A Type I error rejects a true null.',['critical']),
        step('alternative','Evaluate the acceptance region under '+parameter+'='+fmt(altValue),'A Type II calculation needs a particular false-null parameter.',['critical']),
        step('typeII','P(Type II) = P_alternative(do not reject) = '+fmt(typeII,6),'Use the complementary region under the alternative distribution.',['alternative'])
      ],distractors:[wrong('Type II error probability = 1 − significance level','The two errors use different parameter distributions; they are not complements of one another.')],
      answers:[ans('Critical count c',c,'',0),statAns('Actual Type I error probability',typeI),statAns('Type II error probability',typeII)],
      rubric:['Identify a Type I error and a Type II error in the context of the claim.','Explain why nominal significance and actual discrete test size need not be identical.'],
      scene:graph([curve('Null probability mass',x=>{const k=Math.round(x);return dist==='binomial'?bP(n,p0,k):pP(lambda0,k);}),curve('Alternative probability mass',x=>{const k=Math.round(x);return dist==='binomial'?bP(n,p1,k):pP(lambda1,k);},'gold')],0,dist==='binomial'?n:Math.ceil(lambda0+5*Math.sqrt(lambda0)+5),{xLabel:'Observed count',yLabel:'Probability mass'}),
      verification:{kind:'countErrors',dist,side,alpha,n,p0,p1,lambda0,lambda1}};
  }
  function normalErrors(r){
    const mu0=int(r,30,70),sigma=int(r,4,10),n=pick(r,[16,25,36]),se=sigma/Math.sqrt(n),side=pick(r,['lower','upper','two']),alpha=.05,zcrit=inverseNormal(side==='two'?.975:.95),delta=pick(r,[1,2,3]),mu1=mu0+(side==='lower'?-1:1)*delta*se;
    const lo=side==='upper'?-Infinity:mu0-zcrit*se,hi=side==='lower'?Infinity:mu0+zcrit*se,zlo=(lo-mu1)/se,zhi=(hi-mu1)/se;
    const Phi=z=>z===-Infinity?0:z===Infinity?1:normalCDF(z),typeII=Phi(zhi)-Phi(zlo);
    const bounds=side==='upper'?'X̄ > '+fmt(hi,9):side==='lower'?'X̄ < '+fmt(lo,9):'X̄ < '+fmt(lo,9)+' or X̄ > '+fmt(hi,9);
    return {title:'Power changes with the true mean',story:'The null acceptance interval stays fixed while a shifted sampling distribution changes the chance of missing a real effect.',
      question:'Find the Type I error probability, Type II error probability at μ='+fmt(mu1,9)+', and power at that alternative.',
      givens:['Independent normal observations have known σ='+sigma+'; n='+n+'.','H₀: μ='+mu0+'; H₁: '+alternative('μ',mu0,side)+'.','Reject when '+bounds+'.',normalTable()],
      assumptions:'Use the specified critical region and the particular alternative mean. Type II error and power depend on that alternative.',
      objectives:objectives('6.5',['errors','logic','mean']),steps:[
        step('size','P(Type I) = 0.05','This is the rejection-region probability when the null is true.'),
        step('alternative','Under μ₁, X̄ ~ N(μ₁,σ²/n)','Move the sampling-distribution mean, keeping the same test boundaries.'),
        step('accept','P(Type II) = P_μ₁(acceptance interval) = '+fmt(typeII,6),'Standardise the original acceptance boundaries using μ₁.',['alternative']),
        step('power','Power = 1 − P(Type II) = '+fmt(1-typeII,6),'Power is the chance of rejecting under this alternative.',['accept'])
      ],distractors:[wrong('Move the test boundaries along with the alternative mean','The test was defined against the fixed null; only the distribution changes in the power calculation.')],
      answers:[statAns('Type I error probability',alpha),statAns('Type II error probability',typeII),statAns('Power',1-typeII)],
      rubric:['Distinguish the fixed decision rule from the changing true parameter.','Explain both error types in context and identify which distribution each probability uses.'],
      scene:graph([curve('Null sampling density',normalDensity(mu0,se)),curve('Alternative sampling density',normalDensity(mu1,se),'gold')],Math.min(mu0,mu1)-4*se,Math.max(mu0,mu1)+4*se,{xLabel:'Sample mean',yLabel:'Density'}),
      verification:{kind:'normalErrors',mu0,mu1,sigma,n,side,alpha,lo,hi}};
  }
  add('s2-tests','Hypothesis tests, significance and errors','6.5',['logic','exact','approximation','mean','errors'],{
    exactBinomial:r=>countTest(r,'binomial',false),
    exactPoisson:r=>countTest(r,'poisson',false),
    approximateBinomial:r=>countTest(r,'binomial',true),
    approximatePoisson:r=>countTest(r,'poisson',true),
    knownVarianceMean:r=>meanTest(r,false),
    largeSampleMean:r=>meanTest(r,true),
    binomialErrors:r=>countErrors(r,'binomial'),
    poissonErrors:r=>countErrors(r,'poisson'),
    normalMeanErrors:normalErrors
  });
  return {sections,families};
});
