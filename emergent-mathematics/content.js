(function (root, factory) {
  'use strict';
  var api = factory();
  if (typeof module === 'object' && module.exports) {
    module.exports = api;
    for (const name of ['content-pure','content-applied','content-further']) {
      const path = './' + name + '.js';
      try { require.resolve(path); } catch (_) { continue; }
      api.register(require(path));
    }
  }
  root.EMContent = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  const SOURCES = [{ title: 'Cambridge International Mathematics 9709, 2026–2027 syllabus', url: 'https://www.cambridgeinternational.org/Images/697427-2026-2027-syllabus.pdf' },{ title: 'Cambridge International Further Mathematics 9231, 2026–2027 syllabus', url: 'https://www.cambridgeinternational.org/Images/697357-2026-2027-syllabus.pdf' }];
  const TOPICS = [
    ['quadratic','Quadratic maxima','Pure','AS','1.1 · 1.7','Connect a turning point to a changing rate.'],
    ['intersections','Graphs & intersections','Pure','AS','1.1 · 1.3','Find where two mathematical descriptions agree.'],
    ['functions','Composite functions','Pure','AS','1.2','Follow an input through two transformations.'],
    ['radians','Radians & sectors','Pure','AS','1.4','Connect angle, radius and swept area.'],
    ['trigonometry','Trigonometric equations','Pure','AS','1.5','Find both crossings during an oscillation.'],
    ['arithmetic','Arithmetic series','Pure','AS','1.6','Accumulate quantities that increase by a fixed amount.'],
    ['geometric','Geometric series','Pure','AS','1.6','Explore an infinite sum of shrinking quantities.'],
    ['rates','Related rates','Pure','AS','1.7','Connect the rates of linked changing quantities.'],
    ['integration','Integration & accumulation','Pure','AS','1.8','Recover an accumulated quantity from its rate.'],
    ['exponential','Exponential decay','Pure','A2','3.2','Use logarithms to find a threshold time.'],
    ['iteration','Numerical iteration','Pure','A2','3.6','Refine approximations to a nonlinear equation.'],
    ['vectors','Vector intersections','Pure','A2','3.7','Find where two independently parameterised paths cross.'],
    ['differential','Differential equations','Pure','A2','3.8','Reconstruct a model from its rate of change.'],
    ['complex','Complex multiplication','Pure','A2','3.9','Connect algebra to a complex-plane transformation.'],
    ['forces','Forces & acceleration','Mechanics','AS','4.1 · 4.4','Find acceleration from the resultant force.'],
    ['momentum','Conservation of momentum','Mechanics','AS','4.3','Predict the motion of joining carts.'],
    ['energy','Work, energy & power','Mechanics','AS','4.5','Account for potential and kinetic energy.'],
    ['probability','Conditional probability','Statistics','AS','5.3','Update probabilities after a draw without replacement.'],
    ['binomial','Binomial distribution','Statistics','AS','5.4','Combine chance with the number of possible arrangements.'],
    ['normal','Normal distribution','Statistics','AS','5.5','Translate a threshold into a standard normal probability.']
  ].map(([id,label,group,stage,syllabus,summary]) => ({id,label,group,stage,syllabus,summary}));
  function hashSeed(seed) {
    if (typeof seed === 'number' && Number.isFinite(seed)) return seed >>> 0;
    let h = 2166136261;
    for (const c of String(seed)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
    return h >>> 0;
  }
  function seededRng(seed) {
    let a = hashSeed(seed);
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  const fmt = (n, p = 4) => String(Number(n.toFixed(p))).replace(/-/g, '−');
  const int = (r,a,b) => a + Math.floor(r() * (b-a+1));
  const pick = (r,a) => a[Math.floor(r()*a.length)];
  const step = (id,math,explanation,requires=[],gap) => ({id,math,explanation,requires,...(gap?{gap}: {})});
  const distractor = (id,math,explanation) => ({id,math,explanation,requires:[]});
  const answer = (label,value,unit='',precision=2) => ({label,value,unit,precision,tolerance:0.50001*Math.pow(10,-precision)});
  const gap = (before,value,after='',precision=2) => ({before,after,value,precision,tolerance:0.50001*Math.pow(10,-precision)});
  const curve = (label,fn,color='mint') => ({label,fn,color});
  function scene(kind,tMax,yMax,curves,params={},extra={}) {
    return {kind,tMin:0,tMax,xLabel:'Time (s)',yLabel:'Value',xMin:0,xMax:tMax,yMin:0,yMax,curves,params,...extra};
  }
  function base(topicId,title,story,question,givens,assumptions,steps,distractors,answers,hint,insight,transfer,scene,variation) {
    return {topicId,title,story,question,givens,assumptions,steps,distractors,answers,hint,insight,transfer,scene,...(variation?{variation}:{})};
  }
  const generators = {};

  generators.quadratic = (r,level) => {
    const h0=int(r,1,level===1?4:8), b=int(r,1,level), peak=int(r,2,level+3), u=2*b*peak;
    const h=t=>h0+u*t-b*t*t, max=h(peak), end=(u+Math.sqrt(u*u+4*b*h0))/(2*b);
    return base('quadratic',pick(r,['The rising light pod','A controlled ascent','The observation capsule']),
      'A guided pod rises, slows, and returns to the ground. Its controller follows the stated height model.',
      'When does the pod reach its maximum height, and how high is it?',
      [`h(t) = ${h0} + ${u}t − ${b}t²`,`t is time in seconds; h is height in metres.`],
      'The model applies from t = 0 until the pod reaches the ground. This is controlled motion, not free fall under Earth gravity.',[
        step('differentiate',`h′(t) = ${u} − ${2*b}t`,'Differentiate height to obtain vertical velocity.'),
        step('stationary',`${u} − ${2*b}t = 0`,'At an interior maximum, the vertical velocity is zero.',['differentiate']),
        step('time',`t = ${peak} s`,'Solve the stationary-point equation.',['stationary'],gap('t = ',peak,' s')),
        step('concavity',`h″(t) = −${2*b} < 0`,'The height graph is concave down throughout the domain, so its stationary point is the maximum.',['differentiate']),
        step('height',`h(${peak}) = ${max} m`,'Substitute the stationary time into the original height function.',['time'])
      ],[
        distractor('wrong-zero',`${h0} + ${u}t − ${b}t² = 0`,'Setting height to zero finds when the pod reaches the ground, not when it is highest.'),
        distractor('wrong-rate',`h′(t) = ${u} − ${b}t`,'Differentiating t² produces 2t; the factor 2 is missing.')
      ],[answer('Time of maximum height',peak,'s'),answer('Maximum height',max,'m')],
      'Find the rate of change of height. What happens to that rate at the highest point?',
      'Height can be positive while velocity is zero. The derivative measures change, not the amount itself.',
      'Imagine a new ascent with twice the initial upward velocity. Predict how the peak time changes, then check algebraically.',
      scene('arc',end,max*1.12,[curve('Height h(t)',h)],{height:h,maxHeight:max,ground:0,unit:'m',peakTime:peak},{yLabel:'Height (m)'}),
      {
        title:'Double the initial upward velocity u',
        prompt:`Keep h₀ = ${h0} m and deceleration coefficient b = ${b} fixed, and double the initial upward velocity from u = ${u} to ${2*u} m/s. Before testing, predict what happens to peak time and maximum height.`,
        parameter:{label:'Initial velocity u',unit:'m/s',min:Math.max(2,Math.round(u*0.5)),max:u*2,step:Math.max(1,Math.round(u*0.1)),base:u,test:u*2},
        predictionOptions:[
          {id:'quad-rise',label:'Peak time doubles, and the rise above h₀ quadruples — so total height is less than 4× the original.'},
          {id:'double-both',label:'Both peak time and total maximum height simply double.'},
          {id:'quad-total',label:'Peak time doubles and the entire maximum height (including h₀) quadruples.'}
        ],
        correctPrediction:'quad-rise',
        explain:val=>{const tp=val/(2*b),rise=val*val/(4*b),hm=h0+rise;return `Since t_max = u/(2b), scaling u to ${fmt(val,1)} m/s shifts peak time linearly to ${fmt(tp,2)} s. The climb above launch is u²/(4b) = ${fmt(rise,2)} m (quadratic in u), while h₀ = ${h0} m stays unchanged, giving total height ${fmt(hm,2)} m.`;},
        evaluate:val=>{const tp=val/(2*b),hm=h0+val*val/(4*b),fn=t=>h0+val*t-b*t*t,tEnd=(val+Math.sqrt(val*val+4*b*h0))/(2*b);return {curves:[curve(`Perturbed h(t) (u = ${fmt(val,1)})`,fn,'gold')],xMax:Math.max(end,tEnd),yMax:Math.max(max,hm)*1.12,highlights:[{x:tp,y:hm,label:`Peak (${fmt(tp,2)}, ${fmt(hm,1)})`}],metrics:[{label:'Peak time',base:`${fmt(peak,2)} s`,perturbed:`${fmt(tp,2)} s`},{label:'Climb above h₀',base:`${fmt(max-h0,2)} m`,perturbed:`${fmt(hm-h0,2)} m`},{label:'Maximum height',base:`${fmt(max,2)} m`,perturbed:`${fmt(hm,2)} m`}]};}
      });
  };

  generators.intersections = (r,level) => {
    const a=int(r,1,level+2), b=int(r,a+1,a+level+3), c=int(r,1,5), m=a+b, d=-a*b-c;
    const f=x=>x*x-c, g=x=>m*x+d, xMax=b+1, low=Math.min(-c,d)-2, high=f(xMax)+3;
    const tangentShift=-(m*m/4+c)-d;
    return base('intersections','The curved boundary','A scanning point follows a straight guide across a curved boundary on a coordinate display.',
      `Find the two x-coordinates where the guide meets the boundary, for 0 ≤ x ≤ ${xMax}.`,
      [`Boundary: y = x² − ${c}`,`Guide: y = ${m}x − ${-d}`,'Coordinates are dimensionless.'],
      'The highlighted points move along their stated curves. A meeting means equal y-values at the same x.',[
        step('equate',`x² − ${c} = ${m}x − ${-d}`,'At an intersection, both descriptions give the same y-value.'),
        step('rearrange',`x² − ${m}x + ${a*b} = 0`,'Bring all terms to one side.',['equate']),
        step('factor',`(x − ${a})(x − ${b}) = 0`,'Factor the quadratic.',['rearrange']),
        step('roots',`x = ${a} or x = ${b}`,'A product is zero when at least one factor is zero.',['factor'],gap(`Smaller root x = `,a)),
        step('domain',`Both ${a} and ${b} lie in [0, ${xMax}].`,'Keep all roots within the stated interval.',['roots'])
      ],[distractor('multiply','(x² − c)(mx + d) = 0','Multiplying the two y-values does not express their equality.'),distractor('one-root','Keep only the smaller root.','Both factors can be zero; the second root is also in the domain.')],
      [answer('Smaller x-coordinate',a),answer('Larger x-coordinate',b)],'At a meeting, the two y-values must be equal.',
      'Graph intersections turn two descriptions of the same point into a simultaneous equation.',
      'Mentally shift the straight guide upward. Could the number of intersections change?',
      scene('graph',xMax,high,[curve('Boundary',f),curve('Guide',g,'gold')],{intersections:[[a,f(a)],[b,f(b)]]},{xLabel:'x',yLabel:'y',yMin:low}),
      {
        title:'Slide the straight guide vertically',
        prompt:`Shift the guide y = ${m}x − ${-d} + Δ downward by Δ = ${fmt(tangentShift-1,1)} while keeping the parabola y = x² − ${c} fixed. Predict how the discriminant and crossing count respond.`,
        parameter:{label:'Guide vertical shift Δ',unit:'',min:Math.floor(tangentShift-3),max:Math.ceil(Math.abs(tangentShift)+4),step:0.25,base:0,test:Number((tangentShift-1).toFixed(2))},
        predictionOptions:[
          {id:'count-drops',label:'Sliding the guide downward brings the two crossings closer until they merge at tangency and then vanish (0 intersections).'},
          {id:'always-two',label:'A straight line and an upward parabola always intersect twice regardless of vertical shift.'},
          {id:'shift-up-drops',label:'Sliding the guide upward reduces the number of intersections.'}
        ],
        correctPrediction:'count-drops',
        explain:val=>{const disc=m*m+4*(c+d+val),count=disc>1e-6?2:Math.abs(disc)<=1e-6?1:0;return `Equating x² − ${c} = ${m}x + (${fmt(d+val,2)}) gives discriminant Δ_disc = ${fmt(disc,2)}. At Δ = ${fmt(tangentShift,2)} the line is tangent (1 repeated root); below that the guide misses the parabola completely (${count} real crossing${count===1?'':'s'} now).`;},
        evaluate:val=>{const disc=m*m+4*(c+d+val),count=disc>1e-6?2:Math.abs(disc)<=1e-6?1:0,gNew=x=>m*x+d+val;const pts=disc>=0?[(m-Math.sqrt(Math.max(0,disc)))/2,(m+Math.sqrt(Math.max(0,disc)))/2]:[];return {curves:[curve('Boundary',f,'mint'),curve(`Shifted guide (Δ = ${fmt(val,2)})`,gNew,'gold')],highlights:pts.map(px=>({x:px,y:f(px),label:`x = ${fmt(px,2)}`})),metrics:[{label:'Discriminant',base:`${fmt(m*m+4*(c+d),2)}`,perturbed:`${fmt(disc,2)}`},{label:'Intersections',base:'2',perturbed:String(count)}]};}
      });
  };

  generators.functions = (r,level) => {
    const a=int(r,2,level+3), b=int(r,1,level+3), x0=int(r,1,level+2), inner=a*x0+b;
    const c=pick(r,[1,2,3,4,5,6].filter(candidate=>a*(x0*x0+candidate)+b!==inner*inner+candidate)),value=inner*inner+c;
    const f=x=>a*x+b,g=x=>x*x+c,composite=x=>g(f(x)),reversed=x=>f(g(x)),end=x0+1;
    return base('functions','The two transformation chambers','A signal passes through chamber f first, then chamber g. Each chamber transforms the number it receives.',
      `Find g(f(${x0})).`,[`f(x) = ${a}x + ${b}`,`g(x) = x² + ${c}`,`Initial input: ${x0}`],
      'Both functions have domain ℝ. The notation g(f(x)) means apply f before g.',[
        step('inner',`f(${x0}) = ${a} × ${x0} + ${b}`,'Evaluate the inside function first.'),
        step('intermediate',`f(${x0}) = ${inner}`,'This output becomes the next chamber’s input.',['inner'],gap(`f(${x0}) = `,inner)),
        step('outer',`g(f(${x0})) = ${inner}² + ${c}`,'Substitute the first output into g.',['intermediate']),
        step('result',`g(f(${x0})) = ${value}`,'Complete the second transformation.',['outer'])
      ],[distractor('reverse',`f(g(${x0})) = ${a}(${x0}² + ${c}) + ${b}`,'This applies the chambers in the reverse order.'),distractor('sum',`g(f(${x0})) = g(${x0}) + f(${x0})`,'Composition means substituting one output into the next function, not adding two separate outputs.')],
      [answer('Final output',value)],'Read nested functions from the inside outward.',
      'The order of transformations usually matters: g(f(x)) and f(g(x)) can produce different results.',
      'Choose a new mental input, send it through both chambers, then try reversing their order.',
      scene('graph',end,composite(end)*1.1,[curve('f(x)',f,'gold'),curve('g(f(x))',composite)],{transformInput:t=>t,transformOutput:composite,initialInput:x0,point:t=>[t,composite(t)]},{xLabel:'Input x',yLabel:'Output'}),
      {
        title:'Reverse the chamber order: f(g(x)) vs g(f(x))',
        prompt:`Compare g(f(x)) = (${a}x + ${b})² + ${c} against the reversed order f(g(x)) = ${a}(x² + ${c}) + ${b} as you vary the input x. For x = ${x0}, predict which order produces the larger output.`,
        parameter:{label:'Input x',unit:'',min:0,max:x0+2,step:0.5,base:x0,test:x0+1},
        predictionOptions:[
          {id:'gf-larger',label:`g(f(x)) grows faster (leading term ${a*a}x² vs ${a}x²), so g(f(${x0})) is larger than f(g(${x0})).`},
          {id:'equal',label:'Composition is commutative, so g(f(x)) and f(g(x)) always produce the same output.'},
          {id:'fg-larger',label:`f(g(x)) is larger because multiplying by ${a} happens after squaring.`}
        ],
        correctPrediction:composite(x0)>reversed(x0)?'gf-larger':'fg-larger',
        explain:val=>`At x = ${fmt(val,2)}, g(f(x)) = (${fmt(f(val),2)})² + ${c} = ${fmt(composite(val),2)}, whereas reversing the chambers gives f(g(x)) = ${a}(${fmt(g(val),2)}) + ${b} = ${fmt(reversed(val),2)}. Because squaring amplifies ${a} into ${a*a} in g(f(x)), the order of operations changes the leading quadratic coefficient.`,
        evaluate:val=>({curves:[curve('g(f(x))',composite,'mint'),curve('Reversed f(g(x))',reversed,'gold')],xMax:Math.max(end,val+0.5),yMax:Math.max(composite(Math.max(end,val)),reversed(Math.max(end,val)))*1.1,highlights:[{x:val,y:composite(val),label:`g(f) = ${fmt(composite(val),1)}`},{x:val,y:reversed(val),label:`f(g) = ${fmt(reversed(val),1)}`}],metrics:[{label:`g(f(${fmt(val,1)}))`,base:fmt(value,2),perturbed:fmt(composite(val),2)},{label:`f(g(${fmt(val,1)}))`,base:fmt(reversed(x0),2),perturbed:fmt(reversed(val),2)}]})
      });
  };

  generators.radians = (r,level) => {
    const radius=int(r,2,level+5), degrees=pick(r,[45,60,90,120,135,150,180]), theta=degrees*Math.PI/180, area=radius*radius*theta/2;
    const angle=t=>theta*t/6, areaAt=t=>radius*radius*angle(t)/2;
    return base('radians','The sweeping searchlight','A searchlight rotates at a constant angular speed, sweeping a circular sector on a flat display.',
      'What is the area swept out when the rotation finishes? Give your answer to 2 decimal places.',
      [`Radius r = ${radius} m`,`Total rotation = ${degrees}°`],
      'The illuminated radius stays constant. The sector formula requires the angle in radians.',[
        step('convert',`θ = ${degrees} × π / 180`,'Convert degrees to radians.'),
        step('radians',`θ ≈ ${fmt(theta)} rad`,'Keep the unrounded radian value for the following calculation.',['convert']),
        step('formula','A = ½r²θ','The sector area is proportional to its angle in radians.'),
        step('substitute',`A = ½ × ${radius}² × (${degrees}π / 180)`,'Substitute the radius and the exact angle.',['radians','formula']),
        step('result',`A ≈ ${fmt(area,2)} m²`,'Round only the final area.',['substitute'],gap('A ≈ ',area,' m²'))
      ],[distractor('degrees',`A = ½ × ${radius}² × ${degrees}`,'Degrees cannot be substituted directly into the radian sector formula.'),distractor('length','A = rθ','rθ gives arc length, not sector area; its units are length, not length squared.')],
      [answer('Swept area',area,'m²')],'Convert the angle before using the sector-area formula.',
      'One full turn is 2π radians, so the sector occupies θ/(2π) of a full circle.',
      'Imagine doubling the radius while keeping the angle fixed. Predict the area factor before calculating.',
      scene('orbit',6,area*1.12,[curve('Swept area',areaAt)],{radius,angle,sector:true,unit:'m'},{yLabel:'Area (m²)'}),
      {
        title:'Scale the searchlight radius r',
        prompt:`Keep the rotation fixed at ${degrees}° (${fmt(theta,3)} rad), and double the radius from r = ${radius} m to ${radius*2} m. Predict how the final swept area and arc length scale.`,
        parameter:{label:'Radius r',unit:'m',min:1,max:radius*2,step:0.5,base:radius,test:radius*2},
        predictionOptions:[
          {id:'quad-area',label:'Arc length doubles (linear in r), while swept area quadruples (proportional to r²).'},
          {id:'double-both',label:'Both arc length and swept area double.'},
          {id:'cubic-area',label:'Swept area increases by a factor of 8.'}
        ],
        correctPrediction:'quad-area',
        explain:val=>{const factor=val/radius,newArea=val*val*theta/2;return `Arc length s = rθ scales by ${fmt(factor,2)}× to ${fmt(val*theta,2)} m, whereas sector area A = ½r²θ scales by (${fmt(factor,2)})² = ${fmt(factor*factor,2)}× to ${fmt(newArea,2)} m².`;},
        evaluate:val=>{const newArea=val*val*theta/2,fn=t=>val*val*angle(t)/2;return {curves:[curve(`Area (r = ${fmt(val,1)} m)`,fn,'gold')],yMax:Math.max(area,newArea)*1.12,metrics:[{label:'Arc length rθ',base:`${fmt(radius*theta,2)} m`,perturbed:`${fmt(val*theta,2)} m`},{label:'Swept area ½r²θ',base:`${fmt(area,2)} m²`,perturbed:`${fmt(newArea,2)} m²`}]};}
      });
  };

  generators.trigonometry = (r,level) => {
    const A=int(r,2,level+4), d=A+int(r,2,5), period=pick(r,[8,12,16,24]), omega=2*Math.PI/period, fraction=pick(r,[0.5,Math.sqrt(2)/2,Math.sqrt(3)/2]);
    const theta=Math.asin(fraction), target=d+A*fraction, t1=theta/omega,t2=(Math.PI-theta)/omega,h=t=>d+A*Math.sin(omega*t);
    const fracText=fraction===0.5?'1/2':Math.abs(fraction-Math.sqrt(2)/2)<1e-8?'√2/2':'√3/2';
    return base('trigonometry','The tidal crossing','A tide gauge rises and falls periodically. Find every upward or downward crossing of the stated marker during one cycle.',
      `At what two times does H(t) = ${d} + ${A}(${fracText}) m for 0 ≤ t < ${period} h? Give times to 2 decimal places.`,
      [`H(t) = ${d} + ${A} sin(2πt / ${period})`,`t is measured in hours; angles inside sin are in radians.`,`Marker height = ${d} + ${A}(${fracText}) m`],
      'The stated sinusoidal model applies for one complete period. Both crossings are required.',[
        step('isolate',`sin(2πt / ${period}) = ${fracText}`,'Subtract the midline height and divide by the amplitude.'),
        step('first',`α = sin⁻¹(${fracText}) ≈ ${fmt(theta)} rad`,'Find the principal reference angle.',['isolate']),
        step('angles',`2πt / ${period} = α or π − α`,'Sine is positive in the first and second quadrants.',['first']),
        step('times',`t ≈ ${fmt(t1,2)} h or ${fmt(t2,2)} h`,'Divide both angles by the angular frequency.',['angles'],gap('First crossing t ≈ ',t1,' h')),
        step('interval',`Both times lie in 0 ≤ t < ${period}.`,'Check that all answers belong to the requested cycle.',['times'])
      ],[distractor('principal','Keep only the crossing obtained from the principal inverse-sine value.','The principal inverse-sine value gives only one crossing.'),distractor('amplitude',`sin(2πt / ${period}) = ${fmt(target)}`,'The midline and amplitude must be removed before applying inverse sine.')],
      [answer('First crossing',t1,'h'),answer('Second crossing',t2,'h')],'A positive sine value normally appears twice during one complete cycle.',
      'A single height can correspond to different times: one on the rise and one on the fall.',
      'Picture moving the marker toward the highest tide. What happens to the gap between the two crossing times?',
      scene('orbit',period,(d+A)*1.12,[curve('Tide height',h)],{radius:A,angle:t=>omega*t,height:h,centreHeight:d,targetHeight:target,sector:false,unit:'m'},{xLabel:'Time (h)',yLabel:'Height (m)'}),
      {
        title:'Raise the tide marker toward high tide',
        prompt:`Raise the marker height from ${fmt(target,2)} m toward the crest ${d+A} m. Predict what happens to the time gap (t₂ − t₁) between the rising and falling crossings.`,
        parameter:{label:'Marker height',unit:'m',min:d-A+0.2,max:d+A,step:0.2,base:Number(target.toFixed(2)),test:Number((d+A*0.95).toFixed(2))},
        predictionOptions:[
          {id:'shrinks',label:'The two crossings move closer together around t = T/4 and merge into one touching point at the crest.'},
          {id:'constant-gap',label:'The gap between the two crossing times stays fixed at half a period.'},
          {id:'widens',label:'The gap widens as the marker approaches the highest tide.'}
        ],
        correctPrediction:'shrinks',
        explain:val=>{const ratio=Math.max(-1,Math.min(1,(val-d)/A)),a1=Math.asin(ratio);const c1=(a1>=0?a1:2*Math.PI+a1)/omega,c2=(a1>=0?Math.PI-a1:Math.PI-a1)/omega,gapTime=Math.abs(c2-c1);return `At marker height ${fmt(val,2)} m, sin(ωt) = ${fmt(ratio,3)}. As this approaches +1, the symmetric angles α and π − α close in on π/2 (t = ${fmt(period/4,2)} h), shrinking the gap to ${fmt(gapTime,2)} h.`;},
        evaluate:val=>{const ratio=(val-d)/A;const pts=Math.abs(ratio)<=1?(ratio>=0?[Math.asin(ratio)/omega,(Math.PI-Math.asin(ratio))/omega]:[(Math.PI-Math.asin(ratio))/omega,(2*Math.PI+Math.asin(ratio))/omega]):[];const gapTime=pts.length===2?Math.abs(pts[1]-pts[0]):0;return {curves:[curve('Tide height',h,'mint'),curve(`Marker (${fmt(val,2)} m)`,()=>val,'gold')],highlights:pts.map(tx=>({x:tx,y:val,label:`t = ${fmt(tx,2)} h`})),metrics:[{label:'Crossing gap |t₂ − t₁|',base:`${fmt(t2-t1,2)} h`,perturbed:`${fmt(gapTime,2)} h`},{label:'Crossings in 1 cycle',base:'2',perturbed:Math.abs(Math.abs(ratio)-1)<1e-3?'1 (tangent)':pts.length===2?'2':'0'}]};}
      });
  };

  generators.arithmetic = (r,level) => {
    const a=int(r,2,level+5), d=int(r,1,level+2), n=int(r,4,level*3+5), last=a+(n-1)*d,total=n*(a+last)/2;
    const term=k=>a+(k-1)*d, sum=k=>{k=Math.max(0,Math.floor(k));return k*(2*a+(k-1)*d)/2;};
    return base('arithmetic','The growing deliveries','A reservoir receives one delivery per minute. Every delivery is larger than the one before by the same fixed amount.',
      `How many litres have arrived after ${n} deliveries?`,
      [`First delivery: ${a} L`,`Each next delivery adds ${d} L more than the previous delivery.`,`Number of deliveries: ${n}`],
      'Deliveries are discrete; the reservoir begins empty and no liquid leaves.',[
        step('nth','uₙ = a + (n − 1)d','The first term already counts as delivery 1.'),
        step('last',`u${n} = ${a} + ${n-1} × ${d} = ${last} L`,'Calculate the final delivery size.',['nth'],gap(`u${n} = `,last,' L')),
        step('sum','Sₙ = n(a + uₙ) / 2','The average of the first and last terms is the mean delivery size.'),
        step('total',`S${n} = ${n}(${a} + ${last}) / 2 = ${total} L`,'Multiply the average delivery by the number of deliveries.',['last','sum'])
      ],[distractor('offbyone',`u${n} = ${a} + ${n} × ${d}`,'There are n − 1 increases between the first and nth deliveries.'),distractor('last-times-n','Sₙ = n × uₙ','The earlier deliveries are smaller than the final one.')],
      [answer('Total delivered',total,'L')],'Find the final delivery, then use the average of the first and last.',
      'Pairing the first and last terms reveals the same pair total all the way through an arithmetic series.',
      'Imagine a sequence whose deliveries decrease. Which part of the formula would change?',
      scene('sequence',n,total*1.12,[curve('Accumulated litres',sum)],{term,sum,count:n,unit:'L'},{xLabel:'Delivery number',yLabel:'Total (L)'}),
      {
        title:'Change the step increase d between deliveries',
        prompt:`Keep a = ${a} L and n = ${n} deliveries fixed, and double the common difference from d = ${d} to ${2*d} L. Predict whether the total S_${n} doubles.`,
        parameter:{label:'Common difference d',unit:'L',min:0,max:d*3,step:1,base:d,test:d*2},
        predictionOptions:[
          {id:'less-than-double',label:'The total increases, but by LESS than a factor of 2 because the base amount n·a does not change.'},
          {id:'exact-double',label:'Doubling d doubles the entire cumulative sum S_n.'},
          {id:'quadruple',label:'Doubling d quadruples the cumulative sum S_n.'}
        ],
        correctPrediction:'less-than-double',
        explain:val=>{const newTotal=n*(2*a+(n-1)*val)/2;return `Since S_${n} = ${n}a + ½·${n}(${n-1})d = ${n*a} + ${n*(n-1)/2}d, changing d to ${val} L scales only the growth part, giving S_${n} = ${fmt(newTotal,1)} L (compare to 2× original = ${2*total} L).`;},
        evaluate:val=>{const fn=k=>{k=Math.max(0,Math.floor(k));return k*(2*a+(k-1)*val)/2;};const newLast=a+(n-1)*val,newTotal=fn(n);return {curves:[curve(`Total (d = ${val} L)`,fn,'gold')],yMax:Math.max(total,newTotal)*1.12,metrics:[{label:`Final term u_${n}`,base:`${last} L`,perturbed:`${fmt(newLast,1)} L`},{label:`Total S_${n}`,base:`${total} L`,perturbed:`${fmt(newTotal,1)} L`}]};}
      });
  };

  generators.geometric = (r,level) => {
    const a=int(r,3,level*4+5), ratio=pick(r,level===1?[0.5,0.25]:[0.2,0.25,0.4,0.5,0.6,0.75]), total=a/(1-ratio),count=10;
    const term=n=>a*Math.pow(ratio,n-1),sum=n=>a*(1-Math.pow(ratio,Math.max(0,Math.floor(n))))/(1-ratio);
    const testR=Math.min(0.9,Number((ratio+(1-ratio)*0.5).toFixed(2)));
    return base('geometric','The shrinking light trail','Each new segment of a light trail is a fixed fraction of the preceding segment. The trail continues indefinitely.',
      'What limiting total length does the entire trail approach? Give your answer to 2 decimal places.',
      [`First segment: ${a} m`,`Every next segment is ${fmt(ratio)} times the previous length.`],
      'The same ratio continues forever. The animation shows only the first ten segments of this infinite model.',[
        step('identify',`a = ${a}, r = ${fmt(ratio)}`,'Identify the first term and common ratio.'),
        step('converges',`|${fmt(ratio)}| < 1`,'The infinite geometric sum converges because the magnitude of the ratio is below 1.',['identify']),
        step('formula','S∞ = a / (1 − r)','Use the convergent geometric-series formula.',['converges']),
        step('result',`S∞ = ${a} / (1 − ${fmt(ratio)}) ≈ ${fmt(total,2)} m`,'The limiting sum includes the first segment.',['formula'],gap('S∞ ≈ ',total,' m'))
      ],[distractor('plus',`S∞ = ${a} / (1 + ${fmt(ratio)})`,'The denominator is 1 − r for a geometric series.'),distractor('ten-only',`S∞ = 10 × ${a} = ${10*a} m`,'The segments do not all have the initial length, and ten segments do not constitute the infinite series.')],
      [answer('Limiting total length',total,'m')],'First decide whether the common ratio makes an infinite sum possible.',
      'Infinitely many positive lengths can have a finite total when each term shrinks quickly enough.',
      'Picture increasing the ratio toward 1. Predict what happens to the limiting length.',
      scene('sequence',count,total*1.12,[curve('Partial sum',sum)],{term,sum,count,ratio,unit:'m'},{xLabel:'Segment number',yLabel:'Accumulated length (m)'}),
      {
        title:'Push the common ratio r toward 1',
        prompt:`Keep a = ${a} m fixed and increase the ratio from r = ${fmt(ratio)} to r = ${fmt(testR)} (halving the distance to 1). Predict how S∞ changes.`,
        parameter:{label:'Common ratio r',unit:'',min:0.1,max:0.9,step:0.05,base:ratio,test:testR},
        predictionOptions:[
          {id:'doubles-steep',label:'Halving (1 − r) doubles the limiting sum S∞, and convergence takes noticeably more terms.'},
          {id:'linear-small',label:'S∞ grows only slightly, proportional to r itself.'},
          {id:'shrinks',label:'S∞ gets smaller as r approaches 1.'}
        ],
        correctPrediction:'doubles-steep',
        explain:val=>{const sInf=a/(1-val);return `Because S∞ = a/(1 − r), the limiting total depends on the gap (1 − r). At r = ${fmt(val,2)}, S∞ = ${fmt(sInf,2)} m; as r → 1⁻, (1 − r) → 0⁺ so the limiting length grows without bound.`;},
        evaluate:val=>{const sInf=a/(1-val),fn=n=>a*(1-Math.pow(val,Math.max(0,Math.floor(n))))/(1-val);return {curves:[curve(`Partial sum (r = ${fmt(val,2)})`,fn,'gold')],yMax:Math.max(total,sInf)*1.12,metrics:[{label:'Limiting sum S∞',base:`${fmt(total,2)} m`,perturbed:`${fmt(sInf,2)} m`},{label:'After 10 terms',base:`${fmt(sum(10),2)} m`,perturbed:`${fmt(fn(10),2)} m`}]};}
      });
  };

  generators.rates = (r,level) => {
    const radius=int(r,2,level+4), rate=pick(r,[0.1,0.2,0.25,0.5]), value=4*Math.PI*radius*radius*rate, initial=radius/2,end=(radius*1.5-initial)/rate;
    const radiusAt=t=>initial+rate*t, volume=t=>4*Math.PI*Math.pow(radiusAt(t),3)/3;
    return base('rates','The expanding sphere','A spherical envelope expands while its radius increases at a constant rate.',
      `How quickly is its volume increasing when the radius is ${radius} cm? Give your answer to 2 decimal places.`,
      [`V = (4/3)πr³`,`dr/dt = ${fmt(rate)} cm/s`,`At the requested instant, r = ${radius} cm.`],
      'The shape remains spherical. The radius rate is specified by the model.',[
        step('radius-derivative','dV/dr = 4πr²','Differentiate volume with respect to radius.'),
        step('chain','dV/dt = (dV/dr)(dr/dt)','Connect the two rates by the chain rule.'),
        step('substitute',`dV/dt = 4π × ${radius}² × ${fmt(rate)}`,'Substitute both the radius and the rate at which it changes.',['radius-derivative','chain']),
        step('result',`dV/dt ≈ ${fmt(value,2)} cm³/s`,'The result is a volume rate, not a volume.',['substitute'],gap('dV/dt ≈ ',value,' cm³/s'))
      ],[distractor('no-chain',`dV/dt = 4π × ${radius}²`,'This is dV/dr. Multiply by dr/dt to obtain the time rate.'),distractor('volume-rate',`dV/dt = (4/3)π × ${radius}³`,'That expression is the volume at the instant, not its rate of change.')],
      [answer('Rate of volume increase',value,'cm³/s')],'The volume depends on radius, and radius depends on time: connect both changes.',
      'The same radial speed adds volume faster to a larger sphere because its surface area is larger.',
      'Imagine two spheres with radii in the ratio 1:2 and equal radial speeds. Compare their volume rates.',
      scene('flow',end,volume(end)*1.12,[curve('Sphere volume',volume)],{amount:volume,capacity:volume(end),rate:t=>4*Math.PI*radiusAt(t)**2*rate,radius:radiusAt,requestedRadius:radius,unit:'cm³'},{yLabel:'Volume (cm³)'}),
      {
        title:'Change the radial expansion speed dr/dt',
        prompt:`Double the constant radial speed from dr/dt = ${fmt(rate)} to ${fmt(rate*2)} cm/s. At the same instant r = ${radius} cm, predict how dV/dt changes.`,
        parameter:{label:'Radial rate dr/dt',unit:'cm/s',min:Number((rate*0.5).toFixed(2)),max:Number((rate*2.5).toFixed(2)),step:Number((rate*0.25).toFixed(2)),base:rate,test:Number((rate*2).toFixed(2))},
        predictionOptions:[
          {id:'linear-rate',label:'At fixed radius r, dV/dt is proportional to dr/dt — so doubling dr/dt doubles dV/dt.'},
          {id:'cube-rate',label:'Because V involves r³, doubling dr/dt multiplies dV/dt by 8.'},
          {id:'unchanged',label:'dV/dt depends only on the current radius, not on dr/dt.'}
        ],
        correctPrediction:'linear-rate',
        explain:val=>{const dv=4*Math.PI*radius*radius*val;return `By the chain rule, dV/dt = 4πr²(dr/dt). At a fixed instant r = ${radius} cm, surface area 4πr² is fixed, so dV/dt scales linearly with dr/dt to ${fmt(dv,2)} cm³/s. (By contrast, doubling r at fixed dr/dt would quadruple dV/dt.)`;},
        evaluate:val=>{const rFn=t=>initial+val*t,vFn=t=>4*Math.PI*Math.pow(rFn(t),3)/3,dv=4*Math.PI*radius*radius*val;return {curves:[curve(`Volume (dr/dt = ${fmt(val,2)})`,vFn,'gold')],yMax:Math.max(volume(end),vFn(end))*1.12,metrics:[{label:`dV/dt at r = ${radius}`,base:`${fmt(value,2)} cm³/s`,perturbed:`${fmt(dv,2)} cm³/s`},{label:`Volume at t = ${fmt(end,1)} s`,base:`${fmt(volume(end),1)} cm³`,perturbed:`${fmt(vFn(end),1)} cm³`}]};}
      });
  };

  generators.integration = (r,level) => {
    const a=int(r,1,level+2), b=int(r,1,level+4), T=int(r,3,level+5), volume=t=>a*t*t/2+b*t, rate=t=>a*t+b,total=volume(T);
    return base('integration','The changing inlet','A reservoir receives liquid at a steadily increasing rate. The flow meter and tank describe different quantities.',
      `How much liquid enters between t = 0 and t = ${T} seconds?`,
      [`Q(t) = ${a}t + ${b} litres per second`,`Initially the reservoir is empty.`],
      'There is no outflow. Q(t) is nonnegative throughout the stated time interval.',[
        step('integral',`V = ∫₀^${T} (${a}t + ${b}) dt`,'Accumulated volume is the integral of the flow rate.'),
        step('antiderivative',`V = [${fmt(a/2)}t² + ${b}t]₀^${T}`,'Integrate each power of t.',['integral']),
        step('bounds',`V = (${fmt(a/2)} × ${T}² + ${b} × ${T}) − 0`,'Evaluate at the upper limit and subtract the lower-limit value.',['antiderivative']),
        step('result',`V = ${fmt(total)} L`,'Litres per second integrated over seconds gives litres.',['bounds'],gap('V = ',total,' L'))
      ],[distractor('rectangle',`V = (${a} × ${T} + ${b}) × ${T}`,'This assumes the final flow rate applied for the whole interval.'),distractor('differentiate',`V = ${a}`,'Differentiating flow gives its rate of change, not accumulated volume.')],
      [answer('Volume added',total,'L')],'Area under a rate-time graph represents an accumulated quantity.',
      'A rising flow rate makes the tank volume grow faster and faster; the volume curve bends upward.',
      'Mentally replace the increasing flow with a constant flow. What changes about the volume graph?',
      scene('flow',T,total*1.12,[curve('Accumulated volume',volume)],{amount:volume,capacity:total,rate,unit:'L',shaded:true},{yLabel:'Volume (L)'}),
      {
        title:'Flatten the ramp slope a to zero (constant flow)',
        prompt:`Reduce the flow acceleration a from ${a} down to 0 L/s² so Q(t) = ${b} L/s is constant. Predict the new shape of the accumulated volume curve V(t).`,
        parameter:{label:'Rate slope a',unit:'L/s²',min:0,max:a*2,step:0.5,base:a,test:0},
        predictionOptions:[
          {id:'straight-line',label:'The volume curve loses its upward bend and becomes a straight line V(t) = bt.'},
          {id:'flat-zero',label:'The volume curve becomes horizontal because Q(t) is constant.'},
          {id:'same-curve',label:'The curve stays curved upward with a lower final volume.'}
        ],
        correctPrediction:'straight-line',
        explain:val=>{const vT=val*T*T/2+b*T;return `Integrating Q(t) = ${fmt(val,1)}t + ${b} gives V(t) = ${fmt(val/2,2)}t² + ${b}t. When a = 0, the t² curvature term vanishes and volume grows linearly at ${b} L/s (total ${fmt(vT,1)} L at t = ${T} s).`;},
        evaluate:val=>{const fn=t=>val*t*t/2+b*t,vT=fn(T);return {curves:[curve(`Volume (a = ${fmt(val,1)})`,fn,'gold')],yMax:Math.max(total,vT)*1.12,metrics:[{label:`Total at t = ${T} s`,base:`${fmt(total,1)} L`,perturbed:`${fmt(vT,1)} L`},{label:'Curvature V″(t)',base:`${a} L/s²`,perturbed:`${fmt(val,1)} L/s²`}]};}
      });
  };

  generators.exponential = (r,level) => {
    const initial=int(r,4,level+8)*20,k=pick(r,[0.1,0.15,0.2,0.25,0.4]),fraction=pick(r,[0.25,0.4,0.5,0.6]),target=initial*fraction,time=-Math.log(fraction)/k,end=time*1.7;
    const value=t=>initial*Math.exp(-k*t);
    return base('exponential','The fading beacon','A beacon’s measured signal fades by a constant proportion per unit time.',
      `When does the signal first reach ${fmt(target)} units? Give the time to 2 decimal places.`,
      [`N(t) = ${initial}e^(−${fmt(k)}t)`,`t is time in seconds.`],
      'This is the exact exponential model for the scenario; no constant absolute loss is assumed.',[
        step('target',`${fmt(target)} = ${initial}e^(−${fmt(k)}t)`,'Set the model equal to the target signal.'),
        step('divide',`${fmt(fraction)} = e^(−${fmt(k)}t)`,'Isolate the exponential factor.',['target']),
        step('log',`ln(${fmt(fraction)}) = −${fmt(k)}t`,'Use the natural logarithm to undo the exponential.',['divide']),
        step('solve',`t = −ln(${fmt(fraction)}) / ${fmt(k)} ≈ ${fmt(time,2)} s`,'The logarithm is negative, so the resulting time is positive.',['log'],gap('t ≈ ',time,' s'))
      ],[distractor('linear',`t = (${initial} − ${fmt(target)}) / ${fmt(k)}`,'The decay constant is a proportional rate, not a fixed loss in signal units per second.'),distractor('sign',`t = ln(${fmt(fraction)}) / ${fmt(k)}`,'The negative sign from the exponent is missing; this would give a negative time.')],
      [answer('Threshold time',time,'s')],'Divide by the initial signal before taking logarithms.',
      'Equal time intervals remove equal proportions, so the absolute amount lost becomes smaller.',
      'Imagine the initial signal doubling while the target remains the same fraction. Does the required time change?',
      scene('decay',end,initial*1.12,[curve('Signal N(t)',value)],{value,initial,target,unit:'units'},{yLabel:'Signal (units)'}),
      {
        title:'Double the initial signal N₀ (fixed target fraction)',
        prompt:`Double the initial signal from N₀ = ${initial} to ${initial*2} units while keeping the target at the same fraction (${Math.round(fraction*100)}% of N₀). Predict what happens to the threshold time.`,
        parameter:{label:'Initial signal N₀',unit:'units',min:Math.round(initial*0.5),max:initial*2,step:20,base:initial,test:initial*2},
        predictionOptions:[
          {id:'unchanged',label:'The threshold time is completely unchanged — exponential decay depends on the ratio N/N₀, not on N₀.'},
          {id:'doubles',label:'The threshold time doubles because twice as much signal must fade.'},
          {id:'halves',label:'The threshold time halves because the initial rate of decay is faster.'}
        ],
        correctPrediction:'unchanged',
        explain:val=>`Dividing ${fmt(val*fraction,1)} = ${fmt(val,0)}e^(−${fmt(k)}t) by N₀ cancels N₀ completely, leaving ${fmt(fraction)} = e^(−${fmt(k)}t) and the exact same time t = ${fmt(time,2)} s — a signature invariance of exponential models.`,
        evaluate:val=>{const fn=t=>val*Math.exp(-k*t);return {curves:[curve(`Signal (N₀ = ${fmt(val,0)})`,fn,'gold')],yMax:Math.max(initial,val)*1.12,highlights:[{x:time,y:val*fraction,label:`t = ${fmt(time,2)} s`}],metrics:[{label:`${Math.round(fraction*100)}% target level`,base:`${fmt(target,1)} units`,perturbed:`${fmt(val*fraction,1)} units`},{label:'Time to reach fraction',base:`${fmt(time,2)} s`,perturbed:`${fmt(time,2)} s`}]};}
      });
  };

  generators.iteration = (r,level) => {
    const c=pick(r,Array.from({length:level*5+4},(_,i)=>i+4).filter(n=>n!==10)), f=x=>x*x*x+x-c, F=x=>Math.cbrt(c-x);
    let lo=0,hi=1;while(f(hi)<0)hi++;lo=hi-1;
    const bracket=[lo,hi],iterations=[hi];for(let i=0;i<18;i++)iterations.push(F(iterations[i]));
    let left=lo,right=hi;for(let i=0;i<60;i++){const mid=(left+right)/2;if(f(mid)>0)right=mid;else left=mid;}
    const rootValue=(left+right)/2, first=iterations[1];
    const solveRoot=targetC=>{let l=0,rHi=1;while(rHi*rHi*rHi+rHi-targetC<0)rHi++;l=rHi-1;for(let i=0;i<50;i++){const m=(l+rHi)/2;if(m*m*m+m-targetC>0)rHi=m;else l=m;}return (l+rHi)/2;};
    return base('iteration','The nonlinear calibration','A dial must satisfy a nonlinear calibration equation. Repeated substitution brings its estimate toward a consistent setting.',
      'Use the given iteration to find the positive root to 2 decimal places.',
      [`x³ + x − ${c} = 0`,`xₙ₊₁ = ∛(${c} − xₙ)`,`Starting value x₀ = ${hi}`],
      'Use the stated iteration, retain extra digits between steps, and check the root lies in the bracket. The graph shows the equation, not a physical path.',[
        step('bracket',`f(${lo}) = ${fmt(f(lo))}, f(${hi}) = ${fmt(f(hi))}`,'The continuous function changes sign across these bounds, or is zero at an endpoint.'),
        step('rearrange',`x³ = ${c} − x ⇒ x = ∛(${c} − x)`,'Rearrange the equation into the form used by the given iteration.'),
        step('first',`x₁ = ∛(${c} − ${hi}) ≈ ${fmt(first)}`,'Use the stated initial estimate once.',['rearrange'],gap('x₁ ≈ ',first,'',4)),
        step('repeat',`x₂ ≈ ${fmt(iterations[2])}, x₃ ≈ ${fmt(iterations[3])}; continue iterating.`,'Each new estimate replaces the previous one.',['first']),
        step('result',`x ≈ ${fmt(rootValue,2)}`,'Continue until the rounded result is stable; this is the positive root within the bracket.',['bracket','repeat'])
      ],[distractor('repeat-start',`x₂ = ∛(${c} − ${hi})`,'The second iteration must use x₁, not the starting value again.'),distractor('square-root',`xₙ₊₁ = √(${c} − xₙ)`,'The equation contains x³, so its rearrangement needs a cube root.')],
      [answer('Positive root',rootValue)],'Keep replacing the old estimate with the new one; do not restart from x₀.',
      'An iteration seeks a value that is unchanged when the transformation is applied again.',
      'Imagine a different starting estimate. Do successive values still approach the same setting?',
      scene('root',iterations.length-1,f(hi+0.5),[curve('f(x)',f)],{iterations,equation:f,bracket},{xLabel:'Dial setting x',yLabel:'f(x)',xMin:lo-0.25,xMax:hi+0.5,yMin:f(lo-0.25)}),
      {
        title:'Shift the calibration constant c in x³ + x = c',
        prompt:`Increase the target constant from c = ${c} to c = ${c+4}. Predict how the curve f(x) = x³ + x − c moves and how the positive root responds.`,
        parameter:{label:'Constant c',unit:'',min:Math.max(2,c-3),max:c+6,step:1,base:c,test:c+4},
        predictionOptions:[
          {id:'shifts-down-root-right',label:'Increasing c shifts f(x) downward, pushing the positive root to the right (but slower than linearly because of x³).'},
          {id:'root-left',label:'Increasing c moves the positive root to the left.'},
          {id:'linear-root',label:'Doubling c doubles the positive root x.'}
        ],
        correctPrediction:'shifts-down-root-right',
        explain:val=>{const rt=solveRoot(val);return `Because x³ + x is strictly increasing, raising c to ${val} shifts f(x) = x³ + x − c downward and moves the root rightward to x ≈ ${fmt(rt,3)}. Since x³ dominates for larger x, the root grows roughly like ∛c.`;},
        evaluate:val=>{const rt=solveRoot(val),fn=x=>x*x*x+x-val;return {curves:[curve(`f(x) (c = ${val})`,fn,'gold')],xMax:Math.max(hi+0.5,rt+0.6),highlights:[{x:rt,y:0,label:`root ≈ ${fmt(rt,2)}`}],metrics:[{label:'Positive root x',base:fmt(rootValue,3),perturbed:fmt(rt,3)},{label:'Shift Δx',base:'0',perturbed:`${rt>=rootValue?'+':'−'}${fmt(Math.abs(rt-rootValue),3)}`}]};}
      });
  };

  generators.vectors = (r,level) => {
    const a=int(r,0,level+3),lambda=int(r,2,level+4),mu=pick(r,Array.from({length:level+3},(_,i)=>i+1).filter(n=>n!==lambda)),u=[2,1],v=[-1,2],A=[0,a],P=[2*lambda,a+lambda],B=[P[0]+mu,P[1]-2*mu],end=Math.max(lambda,mu)+1;
    const position=t=>[A[0]+u[0]*t,A[1]+u[1]*t],secondPosition=t=>[B[0]+v[0]*t,B[1]+v[1]*t];
    const f=x=>a+x/2,g=x=>B[1]-2*(x-B[0]),xMax=Math.max(position(end)[0],B[0])+1,yMin=Math.min(a,B[1],g(xMax))-1,yMax=Math.max(position(end)[1],secondPosition(end)[1],g(0))+1;
    return base('vectors','The crossing survey paths','Two survey paths are defined by vector equations. Their parameters describe position along each path independently.',
      'Find the coordinates of the intersection of the two lines.',
      [`Path A: r = (0, ${a}) + λ(2, 1)`,`Path B: r = (${B[0]}, ${B[1]}) + μ(−1, 2)`],
      'Coordinates are dimensionless. λ and μ are independent parameters, not a shared physical time; crossing paths do not imply a collision.',[
        step('x',`2λ = ${B[0]} − μ`,'Equate the x-components of the two vector descriptions.'),
        step('y',`${a} + λ = ${B[1]} + 2μ`,'Equate the y-components.'),
        step('solve',`λ = ${lambda}, μ = ${mu}`,'Solve both component equations simultaneously.',['x','y'],gap('λ = ',lambda)),
        step('point',`r = (0, ${a}) + ${lambda}(2, 1) = (${P[0]}, ${P[1]})`,'Substitute into the first line.',['solve']),
        step('verify',`(${B[0]}, ${B[1]}) + ${mu}(−1, 2) = (${P[0]}, ${P[1]})`,'The second line gives the same point, confirming the intersection.',['solve'])
      ],[distractor('same-parameter','λ = μ','The lines have independent parameters; imposing equality changes the problem.'),distractor('one-component',`2λ = ${B[0]} − μ is sufficient.`,'Matching one coordinate alone does not establish a common point.')],
      [answer('Intersection x-coordinate',P[0]),answer('Intersection y-coordinate',P[1])],'Match x with x and y with y, keeping the two parameters distinct.',
      'A shared location is different from arriving at that location at a shared time.',
      'Picture rotating one direction vector until the paths become parallel. What would happen to the simultaneous equations?',
      scene('vectors',end,yMax,[curve('Path A',f),curve('Path B',g,'gold')],{origin:A,direction:u,secondOrigin:B,secondDirection:v,position,secondPosition,intersections:[P]},{xLabel:'x-coordinate',yLabel:'y-coordinate',xMin:0,xMax,yMin}),
      {
        title:'Rotate Path B’s slope toward parallel with Path A',
        prompt:`Path A has gradient +0.5 and Path B has gradient −2. If you swing Path B’s gradient from −2 toward +0.5, predict what happens to the intersection point.`,
        parameter:{label:'Path B gradient m_B',unit:'',min:-3,max:0.5,step:0.25,base:-2,test:0.5},
        predictionOptions:[
          {id:'parallel-none',label:'As m_B approaches 0.5, the intersection races further away; at m_B = 0.5 the lines are parallel and never meet.'},
          {id:'stays-same',label:'The intersection stays at the same point because Path B still passes through B.'},
          {id:'always-meets',label:'Two distinct lines in a plane always intersect at some finite point.'}
        ],
        correctPrediction:'parallel-none',
        explain:val=>{if(Math.abs(val-0.5)<1e-6)return 'At m_B = 0.5, Path B shares Path A’s direction vector (2, 1). Eliminating λ and μ produces an inconsistent equation — parallel distinct paths have no intersection.';const ix=(B[1]-val*B[0]-a)/(0.5-val),iy=f(ix);return `Solving 0.5x + ${a} = ${fmt(val,2)}(x − ${B[0]}) + ${B[1]} divides by (0.5 − m_B) = ${fmt(0.5-val,2)}, placing the crossing at (${fmt(ix,2)}, ${fmt(iy,2)}). As the denominator approaches 0, the crossing recedes toward infinity.`;},
        evaluate:val=>{const gNew=x=>B[1]+val*(x-B[0]),parallel=Math.abs(val-0.5)<1e-6,ix=parallel?NaN:(B[1]-val*B[0]-a)/(0.5-val),iy=parallel?NaN:f(ix);return {curves:[curve('Path A',f,'mint'),curve(`Path B (m = ${fmt(val,2)})`,gNew,'gold')],highlights:!parallel&&ix>=0&&ix<=xMax?[{x:ix,y:iy,label:`(${fmt(ix,1)}, ${fmt(iy,1)})`}]:[],metrics:[{label:'Gradient gap 0.5 − m_B',base:'2.50',perturbed:fmt(0.5-val,2)},{label:'Intersection',base:`(${P[0]}, ${P[1]})`,perturbed:parallel?'None (parallel)':`(${fmt(ix,2)}, ${fmt(iy,2)})`}]};}
      });
  };

  generators.differential = (r,level) => {
    const L=int(r,6,level+10)*10,Q0=int(r,1,3)*10,k=pick(r,[0.1,0.2,0.25]),T=int(r,3,level+5),C=L-Q0,amount=t=>L-C*Math.exp(-k*t),result=amount(T);
    return base('differential','The balancing reservoir','An inlet slows as a reservoir approaches its equilibrium amount. Its rate is proportional to the gap from that amount.',
      `Solve the model and find Q(${T}), to 2 decimal places.`,
      [`dQ/dt = ${fmt(k)}(${L} − Q)`,`Q(0) = ${Q0} L`,`t is measured in seconds.`],
      `The model holds for t ≥ 0 with Q < ${L} L. The equilibrium amount is ${L} L.`,[
        step('separate',`dQ / (${L} − Q) = ${fmt(k)} dt`,'Separate the variables while the amount is below equilibrium.'),
        step('integrate',`−ln(${L} − Q) = ${fmt(k)}t + c`,'The minus sign comes from differentiating the inner expression L − Q.',['separate']),
        step('exponential',`${L} − Q = Ce^(−${fmt(k)}t)`,'Exponentiate and absorb the integration constant into C.',['integrate']),
        step('constant',`C = ${L} − ${Q0} = ${C}`,'Use the initial condition at t = 0.',['exponential'],gap('C = ',C)),
        step('solution',`Q(t) = ${L} − ${C}e^(−${fmt(k)}t)`,'Rearrange to make the required amount explicit.',['constant']),
        step('value',`Q(${T}) ≈ ${fmt(result,2)} L`,'Evaluate the solution at the requested time.',['solution'])
      ],[distractor('log-sign',`ln(${L} − Q) = ${fmt(k)}t + c`,'Integrating 1/(L − Q) with respect to Q introduces a negative sign.'),distractor('constant-zero',`Q(t) = ${L} − e^(−${fmt(k)}t)`,'The multiplicative constant must be determined from the initial condition.')],
      [answer(`Amount at t = ${T}`,result,'L')],'Separate Q and t, then use the initial amount to determine the constant.',
      'The exponential describes the remaining gap from equilibrium, while the reservoir amount itself rises.',
      'Imagine an initial amount closer to equilibrium. How would the initial filling rate compare?',
      scene('flow',T*1.5,L*1.1,[curve('Amount Q(t)',amount)],{amount,capacity:L,rate:t=>k*(L-amount(t)),unit:'L',asymptote:L},{yLabel:'Amount (L)'}),
      {
        title:'Start closer to the equilibrium amount L',
        prompt:`Raise the initial amount Q(0) from ${Q0} L closer to the equilibrium ${L} L (to ${Math.round((Q0+L)/2)} L). Predict what happens to the initial filling rate dQ/dt at t = 0 and the long-term limit.`,
        parameter:{label:'Initial amount Q(0)',unit:'L',min:0,max:L-5,step:5,base:Q0,test:Math.round((Q0+L)/2)},
        predictionOptions:[
          {id:'slower-same-limit',label:'The initial filling rate is smaller because (L − Q) is smaller, while the long-term equilibrium stays at L.'},
          {id:'faster-same-limit',label:'Starting fuller makes the initial filling rate faster.'},
          {id:'higher-limit',label:'Raising Q(0) raises the long-term equilibrium above L.'}
        ],
        correctPrediction:'slower-same-limit',
        explain:val=>{const cNew=L-val,r0=k*cNew,qT=L-cNew*Math.exp(-k*T);return `Since dQ/dt = ${fmt(k)}(${L} − Q), starting at Q(0) = ${val} L cuts the initial gap to C = ${fmt(cNew,1)} L and the initial rate to ${fmt(r0,2)} L/s. As t → ∞, e^(−kt) → 0, so every curve still approaches the same equilibrium ${L} L (Q(${T}) ≈ ${fmt(qT,2)} L).`;},
        evaluate:val=>{const cNew=L-val,fn=t=>L-cNew*Math.exp(-k*t);return {curves:[curve(`Q(t) (Q₀ = ${val} L)`,fn,'gold')],metrics:[{label:'Initial rate dQ/dt(0)',base:`${fmt(k*C,2)} L/s`,perturbed:`${fmt(k*cNew,2)} L/s`},{label:`Amount Q(${T})`,base:`${fmt(result,2)} L`,perturbed:`${fmt(fn(T),2)} L`}]};}
      });
  };

  generators.complex = (r,level) => {
    const a=int(r,1,level+3),b=int(r,1,level+2),c=int(r,1,level+2),d=int(r,1,level+3),real=a*c-b*d,imag=a*d+b*c,mod=Math.hypot(real,imag),scale=Math.hypot(c,d),rotation=Math.atan2(d,c);
    const position=t=>{const ang=rotation*t,s=Math.pow(scale,t);return [s*(a*Math.cos(ang)-b*Math.sin(ang)),s*(a*Math.sin(ang)+b*Math.cos(ang))];};
    const points=Array.from({length:81},(_,i)=>position(i/80)),xmin=Math.min(0,...points.map(p=>p[0]))-1,xmax=Math.max(0,...points.map(p=>p[0]))+1,ymax=Math.max(...points.map(p=>p[1]))+1;
    return base('complex','The complex-plane turn','A point in the complex plane is transformed by multiplication. The picture interpolates the associated rotation and scaling.',
      'Find the real and imaginary parts of zw.',
      [`z = ${a} + ${b}i`,`w = ${c} + ${d}i`,`i² = −1`],
      'The endpoint is the product zw. The intermediate animation illustrates a continuous rotation and scale, not a new algebraic assumption.',[
        step('expand',`zw = ${a*c} + ${a*d}i + ${b*c}i + ${b*d}i²`,'Expand the two brackets using distributivity.'),
        step('i-squared',`zw = ${a*c} + ${a*d}i + ${b*c}i − ${b*d}`,'Replace i² with −1.',['expand']),
        step('real',`Re(zw) = ${a*c} − ${b*d} = ${fmt(real)}`,'Collect the real terms.',['i-squared'],gap('Re(zw) = ',real)),
        step('imaginary',`Im(zw) = ${a*d} + ${b*c} = ${imag}`,'Collect the coefficients of i.',['i-squared'])
      ],[distractor('positive-square',`i² = +1`,'By definition i² = −1.'),distractor('componentwise',`zw = ${a*c} + ${b*d}i`,'Complex multiplication requires all four products, not componentwise multiplication.')],
      [answer('Real part',real),answer('Imaginary part',imag)],'Expand every pair of terms, then replace i² before collecting terms.',
      'Multiplication by a complex number combines a rotation with a scaling of distance from the origin.',
      'Picture multiplication by i alone. Follow one point through four successive multiplications.',
      scene('vectors',1,Math.max(xmax,ymax),[curve('Real part during transformation',t=>position(t)[0],'gold'),curve('Imaginary part during transformation',t=>position(t)[1])],{origin:[0,0],direction:[a,b],multiplier:[c,d],position,complex:true,real,imaginary:imag,modulus:mod},{xLabel:'Transformation fraction',yLabel:'Component',xMin:0,xMax:1,yMin:xmin,planeBounds:{xMin:xmin,xMax:xmax,yMin:0,yMax:ymax}}),
      {
        title:'Change the imaginary component d of multiplier w = c + di',
        prompt:`Set d = 0 so w = ${c} is purely real (instead of ${c} + ${d}i). Predict what happens to the rotation angle and distance |zw|.`,
        parameter:{label:'Imaginary part d of w',unit:'',min:-d,max:d*2,step:1,base:d,test:0},
        predictionOptions:[
          {id:'pure-scale',label:'With d = 0, w is purely real: the rotation vanishes and zw simply scales z along its original ray.'},
          {id:'rotates-90',label:'Setting d = 0 rotates z by 90° counterclockwise.'},
          {id:'real-zero',label:'Setting d = 0 forces the real part of zw to become zero.'}
        ],
        correctPrediction:'pure-scale',
        explain:val=>{const re=a*c-b*val,im=a*val+b*c,ang=Math.atan2(val,c)*180/Math.PI;return `Multiplying by w = ${c} + (${val})i rotates z by arg(w) = ${fmt(ang,1)}° and scales its modulus by |w| = ${fmt(Math.hypot(c,val),2)}, giving zw = ${fmt(re,1)} + (${fmt(im,1)})i. When d = 0, arg(w) = 0° so only pure scaling remains.`;},
        evaluate:val=>{const sc=Math.hypot(c,val),rot=Math.atan2(val,c),pos=t=>{const ang=rot*t,s=Math.pow(Math.max(1e-6,sc),t);return [s*(a*Math.cos(ang)-b*Math.sin(ang)),s*(a*Math.sin(ang)+b*Math.cos(ang))];};const re=a*c-b*val,im=a*val+b*c;return {curves:[curve(`Re(zw) (d = ${val})`,t=>pos(t)[0],'gold'),curve(`Im(zw) (d = ${val})`,t=>pos(t)[1],'blue')],metrics:[{label:'Product zw',base:`${fmt(real)} + ${imag}i`,perturbed:`${fmt(re,1)} + (${fmt(im,1)})i`},{label:'Rotation arg(w)',base:`${fmt(rotation*180/Math.PI,1)}°`,perturbed:`${fmt(rot*180/Math.PI,1)}°`}]};}
      });
  };

  generators.forces = (r,level) => {
    const mass=int(r,2,level+5),mu=pick(r,[0.1,0.2,0.25]),g=10,normal=mass*g,friction=mu*normal,a=int(r,1,level+3),F=mass*a+friction,u=int(r,1,3),T=4,position=t=>u*t+a*t*t/2;
    const testMass=mass*2;
    return base('forces','The cargo sled','A sled is already sliding to the right across a horizontal surface. A constant horizontal pull acts against friction.',
      'Find the sled’s acceleration.',
      [`Mass m = ${mass} kg`,`Pull F = ${fmt(F)} N to the right`,`Coefficient of friction μ = ${fmt(mu)}`,`Use g = 10 m/s².`],
      'The sled remains in contact with the horizontal surface. There is no vertical acceleration, and the sliding friction is μR.',[
        step('normal',`R = mg = ${normal} N`,'Balance the vertical forces; the pull is horizontal.'),
        step('friction',`Friction = μR = ${fmt(friction)} N`,'Sliding friction opposes the rightward motion.',['normal'],gap('Friction = ',friction,' N')),
        step('net',`Fnet = ${fmt(F)} − ${fmt(friction)} = ${mass*a} N`,'Subtract the opposing friction from the applied pull.',['friction']),
        step('newton',`a = Fnet / m = ${mass*a} / ${mass} = ${a} m/s²`,'Use Newton’s second law with the resultant force.',['net'])
      ],[distractor('ignore-friction',`a = ${fmt(F)} / ${mass}`,'The applied pull is not the resultant force when friction acts.'),distractor('add-friction','Fnet = F + μR','The friction acts in the opposite direction to the pull.')],
      [answer('Acceleration',a,'m/s²')],'Find the normal reaction first, then friction, then the horizontal resultant.',
      'Acceleration responds to the combined force, so forces must be resolved before dividing by mass.',
      'Imagine increasing the sled’s mass while keeping the same pull and surface. How do both friction and acceleration change?',
      scene('force',T,position(T)*1.12,[curve('Position',position)],{position,velocity:t=>u+a*t,mass,force:F,friction,unit:'m'},{yLabel:'Position (m)'}),
      {
        title:'Increase the sled’s mass m under the same pull F',
        prompt:`Keep pull F = ${fmt(F)} N and μ = ${fmt(mu)} unchanged, and double the mass from ${mass} kg to ${testMass} kg. Predict how acceleration responds compared to halving.`,
        parameter:{label:'Mass m',unit:'kg',min:Math.max(1,Math.floor(mass*0.5)),max:mass*3,step:1,base:mass,test:testMass},
        predictionOptions:[
          {id:'drops-more-than-half',label:'Acceleration drops by MORE than half — doubling mass both doubles inertia and doubles friction μmg.'},
          {id:'exact-half',label:'Doubling mass simply halves the acceleration.'},
          {id:'unchanged',label:'Mass cancels out, so acceleration does not change.'}
        ],
        correctPrediction:'drops-more-than-half',
        explain:val=>{const fr=mu*val*g,net=F-fr,acc=net/val;return `Since a = F/m − μg, doubling m from ${mass} to ${val} kg increases sliding friction to ${fmt(fr,1)} N, reducing the net force to ${fmt(net,1)} N and dropping acceleration to ${fmt(acc,2)} m/s² (which is less than half of ${a} m/s²).`;},
        evaluate:val=>{const fr=mu*val*g,acc=(F-fr)/val,fn=t=>Math.max(0,u*t+0.5*acc*t*t);return {curves:[curve(`Position (m = ${val} kg)`,fn,'gold')],yMax:Math.max(position(T),fn(T),1)*1.12,metrics:[{label:'Friction μmg',base:`${fmt(friction,1)} N`,perturbed:`${fmt(fr,1)} N`},{label:'Acceleration a',base:`${fmt(a,2)} m/s²`,perturbed:`${fmt(acc,2)} m/s²`}]};}
      });
  };

  generators.momentum = (r,level) => {
    const m1=int(r,2,level+4),m2=pick(r,Array.from({length:level+4},(_,i)=>i+2).filter(m=>m!==m1)),u1=int(r,3,level+5),u2=level===1?0:-int(r,1,3),v=(m1*u1+m2*u2)/(m1+m2),collisionTime=3,meeting=2+u1*collisionTime,x20=meeting-u2*collisionTime,T=6;
    const position=t=>t<=collisionTime?2+u1*t:meeting+v*(t-collisionTime),secondPosition=t=>t<=collisionTime?x20+u2*t:meeting+v*(t-collisionTime),endpoints=[2,x20,meeting,position(T)];
    return base('momentum','The joining carts','Two carts move along one straight track. They lock together on impact and continue with a shared velocity.',
      'Find the common velocity after the collision. Use a positive sign for rightward motion.',
      [`Cart A: mass ${m1} kg; velocity ${u1} m/s`,`Cart B: mass ${m2} kg; velocity ${fmt(u2)} m/s`],
      'Right is positive. External impulse during the short collision is negligible. The carts coalesce, so kinetic energy need not be conserved.',[
        step('initial',`pinitial = ${m1} × ${u1} + ${m2} × (${fmt(u2)})`,'Momentum uses signed velocities, not unsigned speeds.'),
        step('momentum',`pinitial = ${m1*u1+m2*u2} kg m/s`,'Add the two signed momenta.',['initial'],gap('Initial momentum = ',m1*u1+m2*u2,' kg m/s')),
        step('conserve',`(${m1} + ${m2})v = ${m1*u1+m2*u2}`,'Conserve momentum and use the combined mass after the carts join.',['momentum']),
        step('velocity',`v = ${m1*u1+m2*u2} / ${m1+m2} ≈ ${fmt(v,2)} m/s`,'The sign of the result gives the direction of the shared motion.',['conserve'])
      ],[distractor('average',`v = (${u1} + ${fmt(u2)}) / 2`,'An unweighted average is not generally correct when masses differ.'),distractor('energy','½m₁u₁² + ½m₂u₂² = ½(m₁ + m₂)v²','Kinetic energy is generally not conserved when objects lock together.')],
      [answer('Common velocity',v,'m/s')],'Write the total momentum before and after the carts join, keeping velocity signs.',
      'Momentum is conserved through the joining collision even though some kinetic energy changes into other forms.',
      'Imagine increasing the mass of cart B while keeping both initial velocities fixed. How would the common velocity change?',
      scene('force',T,Math.max(...endpoints)+3,[curve('Cart A position',position),curve('Cart B position',secondPosition,'gold')],{position,secondPosition,velocity:t=>t<collisionTime?u1:v,secondVelocity:t=>t<collisionTime?u2:v,mass:m1,mass1:m1,mass2:m2,secondMass:m2,collisionTime,unit:'m'},{yLabel:'Position (m)',yMin:Math.min(0,...endpoints)-1}),
      {
        title:'Make Cart B heavier while velocities stay fixed',
        prompt:`Keep u₁ = ${u1} m/s, u₂ = ${fmt(u2)} m/s, and m₁ = ${m1} kg fixed, and triple Cart B’s mass from ${m2} kg to ${m2*3} kg. Predict which way the post-collision shared velocity v shifts.`,
        parameter:{label:'Cart B mass m₂',unit:'kg',min:1,max:m2*4,step:1,base:m2,test:m2*3},
        predictionOptions:[
          {id:'toward-u2',label:`The shared velocity shifts toward Cart B’s velocity (${fmt(u2)} m/s) because v is the mass-weighted average of u₁ and u₂.`},
          {id:'toward-u1',label:`Making Cart B heavier pushes the shared velocity closer to Cart A’s velocity (${u1} m/s).`},
          {id:'unchanged',label:'The shared velocity stays fixed at (u₁ + u₂)/2 regardless of mass.'}
        ],
        correctPrediction:'toward-u2',
        explain:val=>{const vNew=(m1*u1+val*u2)/(m1+val);return `Since v = (m₁u₁ + m₂u₂)/(m₁ + m₂), increasing m₂ to ${val} kg gives Cart B greater weight, pulling the shared velocity from ${fmt(v,2)} m/s to ${fmt(vNew,2)} m/s (closer to u₂ = ${fmt(u2)} m/s).`;},
        evaluate:val=>{const vNew=(m1*u1+val*u2)/(m1+val),pNew=t=>t<=collisionTime?2+u1*t:meeting+vNew*(t-collisionTime);return {curves:[curve('Original joined path',position,'mint'),curve(`Joined path (m₂ = ${val} kg)`,pNew,'gold')],metrics:[{label:'Shared velocity v',base:`${fmt(v,2)} m/s`,perturbed:`${fmt(vNew,2)} m/s`},{label:'Total momentum',base:`${fmt(m1*u1+m2*u2,1)} kg m/s`,perturbed:`${fmt(m1*u1+val*u2,1)} kg m/s`}]};}
      });
  };

  generators.energy = (r,level) => {
    const mass=int(r,2,level+5)*5,u=int(r,1,level+1),v=u+int(r,1,level+2),T=int(r,3,6),a=(v-u)/T,h=(u+v)*T/2,g=10,pe=mass*g*h,ke=mass*(v*v-u*u)/2,work=pe+ke,power=work/T,position=t=>u*t+a*t*t/2;
    return base('energy','The accelerating lift','A powered lift raises a load while increasing its speed. Energy goes into both height and motion.',
      'What is the average useful power delivered to the load over the lift?',
      [`Mass: ${mass} kg; rise: ${fmt(h)} m`,`Initial speed: ${u} m/s; final speed: ${v} m/s`,`Elapsed time: ${T} s; use g = 10 m/s².`],
      'Ignore losses and use the load’s increase in mechanical energy. The animation uses a constant acceleration consistent with the given height, speeds and time.',[
        step('pe',`ΔPE = mgh = ${pe} J`,'Calculate the increase in gravitational potential energy.'),
        step('ke',`ΔKE = ½m(v² − u²) = ${fmt(ke)} J`,'Calculate the increase in kinetic energy.'),
        step('work',`W = ${pe} + ${fmt(ke)} = ${fmt(work)} J`,'Useful work equals the total increase in mechanical energy.',['pe','ke'],gap('W = ',work,' J')),
        step('power',`Paverage = W / t = ${fmt(work)} / ${T} ≈ ${fmt(power,2)} W`,'Average power is the transferred energy divided by elapsed time.',['work'])
      ],[distractor('height-only',`Paverage = ${pe} / ${T}`,'This accounts for the rise but omits the increase in kinetic energy.'),distractor('time-multiply','Paverage = W × t','Power is energy per unit time, so divide by the time.')],
      [answer('Average useful power',power,'W')],'Find both energy changes before dividing their sum by time.',
      'Average power measures how quickly energy is transferred; it is different from the total work.',
      'Imagine the same height and speed change achieved in twice the time. How would the average power compare?',
      scene('force',T,h*1.12,[curve('Height',position)],{position,velocity:t=>u+a*t,mass,force:mass*(g+a),vertical:true,unit:'m'},{yLabel:'Height (m)'}),
      {
        title:'Achieve the same rise and speed change in a different time',
        prompt:`Keep mass (${mass} kg), rise (${fmt(h)} m), and speeds (${u} → ${v} m/s) fixed, and double the elapsed time from ${T} s to ${2*T} s. Predict how total work W and average power P change.`,
        parameter:{label:'Elapsed time T',unit:'s',min:Math.max(1,Math.floor(T*0.5)),max:T*2,step:0.5,base:T,test:T*2},
        predictionOptions:[
          {id:'work-same-power-half',label:'Total mechanical work W stays identical, while average power P is cut in half.'},
          {id:'both-double',label:'Taking twice as long doubles both the work done and the average power.'},
          {id:'both-half',label:'Both the total work done and the average power are halved.'}
        ],
        correctPrediction:'work-same-power-half',
        explain:val=>{const pNew=work/val;return `Since ΔPE + ΔKE depends only on the height gained and the initial/final speeds, total work remains W = ${fmt(work,1)} J. Spreading that same energy over T = ${fmt(val,1)} s changes average power to P = W/T = ${fmt(pNew,2)} W.`;},
        evaluate:val=>{const pNew=work/val,fn=t=>t<=val?h*(t/val)*(0.5+0.5*(t/val)):h;return {curves:[curve(`Height (T = ${fmt(val,1)} s)`,fn,'gold')],xMax:Math.max(T,val),metrics:[{label:'Total work W',base:`${fmt(work,1)} J`,perturbed:`${fmt(work,1)} J`},{label:'Average power P',base:`${fmt(power,2)} W`,perturbed:`${fmt(pNew,2)} W`}]};}
      });
  };

  generators.probability = (r,level) => {
    const marked=int(r,2,level+4),unmarked=int(r,2,level+5),N=marked+unmarked,first=marked/N,second=(marked-1)/(N-1),p=first*second;
    const probabilities=[unmarked*(unmarked-1)/(N*(N-1)),2*marked*unmarked/(N*(N-1)),p],pmf=x=>Number.isInteger(x)&&x>=0&&x<=2?probabilities[x]:0;
    return base('probability','The two selections','A mixer contains marked and unmarked tokens. Two tokens are selected uniformly at random without returning the first token.',
      'What is the probability that both selected tokens are marked? Give a probability between 0 and 1 to 4 decimal places.',
      [`Marked tokens: ${marked}`,`Unmarked tokens: ${unmarked}`,`Two draws without replacement.`],
      'Each remaining token is equally likely on each draw. The chart shows theoretical probabilities, not evidence from a simulated sample.',[
        step('first',`P(first marked) = ${marked}/${N}`,'Count marked tokens over all tokens for the first draw.'),
        step('update',`After a marked first draw: ${marked-1} marked remain out of ${N-1}.`,'The first selected token is not replaced.'),
        step('conditional',`P(second marked | first marked) = ${marked-1}/${N-1}`,'Use the updated population.',['update']),
        step('multiply',`P(both marked) = (${marked}/${N})(${marked-1}/${N-1})`,'Multiply the first probability by the conditional second probability.',['first','conditional']),
        step('result',`P(both marked) ≈ ${fmt(p,4)}`,'The probability is dimensionless and lies between zero and one.',['multiply'],gap('P(both marked) ≈ ',p,'',4))
      ],[distractor('replace',`P(both marked) = (${marked}/${N})²`,'This treats the draws as independent with replacement; the population changes here.'),distractor('add',`P(both marked) = ${marked}/${N} + ${marked-1}/${N-1}`,'For this ordered “both” event, multiply by the conditional probability rather than adding.')],
      [answer('Probability of two marked tokens',p,'',4)],'After the first marked token is taken, both the marked count and the total count decrease.',
      'The second draw depends on the first because removing a token changes the remaining population.',
      'Mentally return the first token before the second draw. Which fraction would change?',
      scene('distribution',2,Math.max(...probabilities)*1.18,[curve('P(X = x)',pmf)],{discrete:true,probability:pmf,population:N,marked,draws:2,mean:2*marked/N,unit:'probability'},{xLabel:'Marked tokens in two draws',yLabel:'Probability',xMin:0,xMax:2}),
      {
        title:'Scale the population size while keeping the marked share fixed',
        prompt:`Multiply both marked (${marked}) and unmarked (${unmarked}) counts by 5× (keeping the initial marked fraction ${marked}/${N} identical). Predict how P(both marked) without replacement changes.`,
        parameter:{label:'Population scale factor k',unit:'×',min:1,max:10,step:1,base:1,test:5},
        predictionOptions:[
          {id:'rises-toward-indep',label:`P(both marked) increases toward (${marked}/${N})² = ${fmt(first*first,4)} because removing one token barely alters a large population.`},
          {id:'stays-exact',label:'Because the initial ratio is unchanged, P(both marked) stays exactly the same.'},
          {id:'drops-zero',label:'Adding more tokens makes it harder to draw two marked tokens, so P(both marked) decreases.'}
        ],
        correctPrediction:'rises-toward-indep',
        explain:val=>{const mk=marked*val,nk=N*val,pNew=(mk/nk)*((mk-1)/(nk-1));return `At scale ${val}× (${mk} marked out of ${nk}), the second fraction (${mk-1})/(${nk-1}) approaches ${marked}/${N}, raising P(both marked) from ${fmt(p,4)} to ${fmt(pNew,4)} (with-replacement limit: ${fmt(first*first,4)}).`;},
        evaluate:val=>{const mk=marked*val,uk=unmarked*val,nk=N*val,probs=[uk*(uk-1)/(nk*(nk-1)),2*mk*uk/(nk*(nk-1)),mk*(mk-1)/(nk*(nk-1))];const fn=x=>Number.isInteger(x)&&x>=0&&x<=2?probs[x]:0;return {curves:[curve(`P(X=x) (${val}× pool)`,fn,'gold')],metrics:[{label:'P(both marked)',base:fmt(p,4),perturbed:fmt(probs[2],4)},{label:'With-replacement limit',base:fmt(first*first,4),perturbed:fmt(first*first,4)}]};}
      });
  };

  function choose(n,k) {let result=1;for(let i=1;i<=Math.min(k,n-k);i++)result=result*(n-i+1)/i;return Math.round(result);}
  generators.binomial = (r,level) => {
    const n=int(r,4,level*3+5),p=pick(r,[0.2,0.25,0.4,0.5,0.6,0.75,0.8]),k=Math.max(1,Math.min(n-1,Math.round(n*p)+int(r,-1,1))),ways=choose(n,k),pattern=p**k*(1-p)**(n-k),value=ways*pattern;
    const pmf=x=>Number.isInteger(x)&&x>=0&&x<=n?choose(n,x)*p**x*(1-p)**(n-x):0,max=Math.max(...Array.from({length:n+1},(_,i)=>pmf(i)));
    const testP=p>=0.5?Math.max(0.15,Number((p-0.25).toFixed(2))):Math.min(0.85,Number((p+0.25).toFixed(2)));
    return base('binomial','The independent gates','A signal is sent through a series of independent test gates. Each gate has the same probability of registering success.',
      `What is the probability of exactly ${k} successes in ${n} tests? Give a probability between 0 and 1 to 4 decimal places.`,
      [`Number of tests n = ${n}`,`Success probability for each test p = ${fmt(p)}`,`Required successes k = ${k}`],
      'Tests are independent, with two outcomes and the same success probability each time. The distribution chart is theoretical.',[
        step('model',`X ~ Bin(${n}, ${fmt(p)})`,'There is a fixed number of independent tests with a common success probability.'),
        step('arrangements',`Number of arrangements = ${n}C${k} = ${ways}`,'Choose which test positions contain the successes.',['model'],gap(`Number of arrangements = `,ways)),
        step('pattern',`Probability of one arrangement = ${fmt(p)}^${k} × ${fmt(1-p)}^${n-k}`,'Multiply the required success and failure probabilities.',['model']),
        step('combine',`P(X = ${k}) = ${ways} × ${fmt(p)}^${k} × ${fmt(1-p)}^${n-k}`,'The disjoint arrangements have equal probability.',['arrangements','pattern']),
        step('result',`P(X = ${k}) ≈ ${fmt(value,4)}`,'Round the final probability after evaluating all factors.',['combine'])
      ],[distractor('no-combinations',`P(X = ${k}) = ${fmt(p)}^${k} × ${fmt(1-p)}^${n-k}`,'That is the probability of one specified arrangement, not all arrangements.'),distractor('multiply-count',`P(X = ${k}) = ${k} × ${fmt(p)}`,'Multiplying the requested success count by p is not a binomial probability.')],
      [answer(`Probability of exactly ${k} successes`,value,'',4)],'Find the probability of one arrangement, then count how many such arrangements are possible.',
      'A single outcome pattern and a count of successes are different events. Combinations connect them.',
      'Imagine changing “exactly k” to “at least k”. Which bars of the probability chart would you add?',
      scene('distribution',n,max*1.2,[curve('P(X = x)',pmf)],{discrete:true,probability:pmf,trials:n,p,successes:k,mean:n*p,unit:'probability'},{xLabel:'Number of successes',yLabel:'Probability',xMin:0,xMax:n}),
      {
        title:'Shift the single-gate success probability p',
        prompt:`Keep n = ${n} fixed and shift the per-gate probability from p = ${fmt(p)} to p = ${fmt(testP)}. Predict how the mean E[X] = np and the peak of the distribution move.`,
        parameter:{label:'Success probability p',unit:'',min:0.05,max:0.95,step:0.05,base:p,test:testP},
        predictionOptions:[
          {id:'mean-tracks',label:`The distribution’s peak shifts ${testP>p?'rightward':'leftward'} with E[X] = np, while the combination count ${n}C${k} stays unchanged.`},
          {id:'comb-changes',label:`Changing p changes the number of arrangements ${n}C${k}.`},
          {id:'peak-fixed',label:'The peak stays at the same x-value while every bar simply scales up or down.'}
        ],
        correctPrediction:'mean-tracks',
        explain:val=>{const pK=ways*(val**k)*((1-val)**(n-k));return `The binomial coefficient ${n}C${k} = ${ways} depends only on n and k, not on p. Changing p to ${fmt(val,2)} moves the centre E[X] = np to ${fmt(n*val,2)} and updates P(X = ${k}) to ${fmt(pK,4)}.`;},
        evaluate:val=>{const fn=x=>Number.isInteger(x)&&x>=0&&x<=n?choose(n,x)*(val**x)*((1-val)**(n-x)):0;const m=Math.max(...Array.from({length:n+1},(_,i)=>fn(i)));return {curves:[curve(`Bin(${n}, ${fmt(val,2)})`,fn,'gold')],yMax:Math.max(max,m)*1.2,metrics:[{label:'Mean E[X] = np',base:fmt(n*p,2),perturbed:fmt(n*val,2)},{label:`P(X = ${k})`,base:fmt(value,4),perturbed:fmt(fn(k),4)}]};}
      });
  };

  function normalCDF(z) {
    // Abramowitz–Stegun erf approximation; absolute error below 1.5e-7,
    // sufficient for the requested four-decimal probability answers.
    const sign=z<0?-1:1,x=Math.abs(z)/Math.SQRT2,t=1/(1+0.3275911*x);
    const erf=1-(((((1.061405429*t-1.453152027)*t)+1.421413741)*t-0.284496736)*t+0.254829592)*t*Math.exp(-x*x);
    return (1+sign*erf)/2;
  }
  const NORMAL_TABLE_Z = [-1.5,-1,-0.5,0.5,1,1.5,2];
  const normalTable = 'Left-tail reference table: ' + NORMAL_TABLE_Z.map(z=>`Φ(${fmt(z)}) ≈ ${fmt(normalCDF(z),4)}`).join('; ') + '.';
  generators.normal = (r,level) => {
    const mean=int(r,4,9)*10,sd=int(r,2,level+5),z=pick(r,NORMAL_TABLE_Z),threshold=mean+z*sd,cdf=normalCDF(z),value=1-cdf;
    const density=x=>Math.exp(-0.5*((x-mean)/sd)**2)/(sd*Math.sqrt(2*Math.PI)),xmin=mean-3.5*sd,xmax=mean+3.5*sd;
    return base('normal','The sensor threshold','A sensor’s readings follow a stated normal model. A threshold divides the distribution into readings below and above it.',
      `Find P(X > ${fmt(threshold)}). Give a probability between 0 and 1 to 4 decimal places.`,
      [`X ~ N(${mean}, ${sd*sd})`,`Mean μ = ${mean}; standard deviation σ = ${sd}.`,normalTable],
      'N(μ, σ²) uses variance as its second parameter. Φ(z) is the standard normal probability to the left of z. The displayed curve is a probability density, not a sample histogram.',[
        step('standardise',`z = (${fmt(threshold)} − ${mean}) / ${sd}`,'Subtract the mean, then divide by the standard deviation.'),
        step('z',`z = ${fmt(z)}`,'Express the threshold as a number of standard deviations from the mean.',['standardise'],gap('z = ',z)),
        step('left',`P(X ≤ ${fmt(threshold)}) = Φ(${fmt(z)}) ≈ ${fmt(cdf,4)}`,'The normal table gives the area to the left of the threshold.',['z']),
        step('right',`P(X > ${fmt(threshold)}) = 1 − Φ(${fmt(z)}) ≈ ${fmt(value,4)}`,'Take the complement to obtain the requested upper tail.',['left'])
      ],[distractor('variance',`z = (${fmt(threshold)} − ${mean}) / ${sd*sd}`,'Standardisation divides by the standard deviation, not the variance.'),distractor('wrong-tail',`P(X > ${fmt(threshold)}) = Φ(z)`,'Φ is the left-tail probability; this question asks for the right tail.')],
      [answer('Upper-tail probability',value,'',4)],'Convert the threshold to z, then ask whether you need the left area or its complement.',
      'Probability is area under the density curve. The height of the curve at the threshold is not the tail probability.',
      'Picture keeping the threshold fixed while increasing the mean. Which side gains probability?',
      scene('distribution',xmax-xmin,density(mean)*1.2,[curve('Normal density',density)],{discrete:false,probability:density,mean,sd,threshold,upperTail:true,unit:'density'},{xLabel:'Sensor reading X',yLabel:'Probability density',xMin:xmin,xMax:xmax}),
      {
        title:'Shift the sensor mean μ while keeping the threshold fixed',
        prompt:`Keep the threshold fixed at ${fmt(threshold)} and σ = ${sd}, and raise the mean μ from ${mean} to ${mean+sd}. Predict how the standardised z-score and upper-tail probability P(X > ${fmt(threshold)}) respond.`,
        parameter:{label:'Mean μ',unit:'',min:mean-2*sd,max:mean+2*sd,step:Math.max(0.5,Number((sd/4).toFixed(2))),base:mean,test:mean+sd},
        predictionOptions:[
          {id:'z-drops-tail-grows',label:'Raising μ pushes more of the bell curve past the fixed threshold, so z decreases and P(X > threshold) increases.'},
          {id:'tail-shrinks',label:'Raising μ makes the upper-tail probability P(X > threshold) smaller.'},
          {id:'tail-unchanged',label:'Shifting μ does not affect P(X > threshold) because σ is unchanged.'}
        ],
        correctPrediction:'z-drops-tail-grows',
        explain:val=>{const zNew=(threshold-val)/sd,pNew=1-normalCDF(zNew);return `Shifting the mean rightward to μ = ${fmt(val,2)} lowers the threshold’s z-score to (${fmt(threshold)} − ${fmt(val,2)})/${sd} = ${fmt(zNew,2)}, moving more density above ${fmt(threshold)} so P(X > ${fmt(threshold)}) becomes ${fmt(pNew,4)}.`;},
        evaluate:val=>{const zNew=(threshold-val)/sd,pNew=1-normalCDF(zNew),fn=x=>Math.exp(-0.5*((x-val)/sd)**2)/(sd*Math.sqrt(2*Math.PI));return {curves:[curve(`Normal (μ = ${fmt(val,1)})`,fn,'gold')],metrics:[{label:'Standardised z',base:fmt(z,2),perturbed:fmt(zNew,2)},{label:`P(X > ${fmt(threshold)})`,base:fmt(value,4),perturbed:fmt(pNew,4)}]};}
      });
  };

  const SECTIONS = [];
  const FAMILIES = new Map();
  const legacySections = {quadratic:'1.1',intersections:'1.3',functions:'1.2',radians:'1.4',trigonometry:'1.5',arithmetic:'1.6',geometric:'1.6',rates:'1.7',integration:'1.8',exponential:'3.2',iteration:'3.6',vectors:'3.7',differential:'3.8',complex:'3.9',forces:'4.4',momentum:'4.3',energy:'4.5',probability:'5.3',binomial:'5.4',normal:'5.5'};
  const componentFor=id=>id.startsWith('9231-')?({1:'FP1',2:'FP2',3:'FM',4:'FS'}[id.split('-')[1][0]]):({1:'P1',2:'P2',3:'P3',4:'M1',5:'S1',6:'S2'}[id.split('-')[1][0]]);
  const legacyObjectives={
    quadratic:['1.7-stationary'],intersections:['1.1-simultaneous','1.1-solve'],functions:['1.2-composition'],
    radians:['1.4-radians','1.4-area'],trigonometry:['1.5-inverse','1.5-solutions'],arithmetic:['1.6-progressions','1.6-finite'],geometric:['1.6-infinite'],
    rates:['1.7-rules','1.7-tangents'],integration:['1.8-powers','1.8-definite'],exponential:['3.2-laws','3.2-solve'],iteration:['3.6-bracket','3.6-iterate'],
    vectors:['3.7-line','3.7-relations'],differential:['3.8-separate','3.8-initial'],complex:['3.9-cartesian'],
    forces:['4.4-newton'],momentum:['4.3-signed','4.3-impact'],energy:['4.5-energy','4.5-power'],probability:['5.3-rules','5.3-conditional'],binomial:['5.4-binomial'],normal:['5.5-standardise']
  };
  for(const t of TOPICS){
    t.course='mathematics';t.section='9709-'+legacySections[t.id];t.component=componentFor(t.section);t.variants=['original'];
    t.objectives=legacyObjectives[t.id].map(id=>'9709-'+id);t.variantObjectives={original:t.objectives};
    if(t.id==='quadratic')t.alsoSections=['9709-1.7'];
    if(t.id==='intersections')t.alsoSections=['9709-1.1'];
  }
  function register(pack){
    if(!pack||!Array.isArray(pack.sections)||!Array.isArray(pack.families))throw new TypeError('Invalid curriculum pack.');
    for(const section of pack.sections){
      if(SECTIONS.some(s=>s.id===section.id))throw new Error('Duplicate curriculum section: '+section.id);
      SECTIONS.push({...section,component:section.component||componentFor(section.id)});
    }
    for(const family of pack.families){
      if(TOPICS.some(t=>t.id===family.id)||typeof family.generate!=='function')throw new Error('Invalid or duplicate exercise family: '+family.id);
      const section=SECTIONS.find(s=>s.id===family.section);
      if(!section)throw new Error('Missing section: '+family.section);
      const course=section.course,component=section.component;
      const group=/M/.test(component)&&!component.startsWith('FP')?'Mechanics':/S/.test(component)?'Statistics':'Pure';
      const variantObjectives=Object.fromEntries(family.variants.map(variant=>[variant,[...new Set(family.generate(seededRng('coverage:'+family.id+':'+variant),2,variant).objectives||[])]]));
      TOPICS.push({...family,variantObjectives,course,component,group,stage:course==='further'?'Further':component==='P3'||component==='S2'?'A level':'AS',syllabus:family.section.replace('-', ' · '),summary:family.summary||section.label});
      FAMILIES.set(family.id,family);
      generators[family.id]=family.generate;
    }
  }
  function generate(topicId='quadratic',level=2,seed=1,variant) {
    if (!generators[topicId]) throw new RangeError('Unknown mathematics topic: '+topicId);
    level=Math.max(1,Math.min(3,Math.round(Number(level)||2)));
    const p=generators[topicId](seededRng(String(seed)+':'+topicId+ (variant?':'+variant:'')),level,variant);
    p.id=topicId+'-'+level+'-'+String(seed); p.level=level; p.seed=seed;
    const meta=TOPICS.find(t=>t.id===topicId);
    p.variantId=p.variantId||'original';p.sectionId=p.sectionId||meta.section;p.course=p.course||meta.course;p.objectives=p.objectives||meta.objectives||[];
    return p;
  }
  return {TOPICS,SECTIONS,SOURCES,FAMILIES,generate,register,seededRng,fmt};
});
