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
  function base(topicId,title,story,question,givens,assumptions,steps,distractors,answers,hint,insight,transfer,scene) {
    return {topicId,title,story,question,givens,assumptions,steps,distractors,answers,hint,insight,transfer,scene};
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
      scene('arc',end,max*1.12,[curve('Height h(t)',h)],{height:h,maxHeight:max,ground:0,unit:'m'},{yLabel:'Height (m)'}));
  };

  generators.intersections = (r,level) => {
    const a=int(r,1,level+2), b=int(r,a+1,a+level+3), c=int(r,1,5), m=a+b, d=-a*b-c;
    const f=x=>x*x-c, g=x=>m*x+d, xMax=b+1, low=Math.min(-c,d)-2, high=f(xMax)+3;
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
      scene('graph',xMax,high,[curve('Boundary',f),curve('Guide',g,'gold')],{},{xLabel:'x',yLabel:'y',yMin:low}));
  };

  generators.functions = (r,level) => {
    const a=int(r,2,level+3), b=int(r,1,level+3), x0=int(r,1,level+2), inner=a*x0+b;
    const c=pick(r,[1,2,3,4,5,6].filter(candidate=>a*(x0*x0+candidate)+b!==inner*inner+candidate)),value=inner*inner+c;
    const f=x=>a*x+b,g=x=>x*x+c,composite=x=>g(f(x)), end=x0+1;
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
      scene('graph',end,composite(end)*1.1,[curve('f(x)',f,'gold'),curve('g(f(x))',composite)],{transformInput:t=>t,transformOutput:composite,initialInput:x0,point:t=>[t,composite(t)]},{xLabel:'Input x',yLabel:'Output'}));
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
      scene('orbit',6,area*1.12,[curve('Swept area',areaAt)],{radius,angle,sector:true,unit:'m'},{yLabel:'Area (m²)'}));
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
      scene('orbit',period,(d+A)*1.12,[curve('Tide height',h)],{radius:A,angle:t=>omega*t,height:h,centreHeight:d,targetHeight:target,sector:false,unit:'m'},{xLabel:'Time (h)',yLabel:'Height (m)'}));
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
      scene('sequence',n,total*1.12,[curve('Accumulated litres',sum)],{term,sum,count:n,unit:'L'},{xLabel:'Delivery number',yLabel:'Total (L)'}));
  };

  generators.geometric = (r,level) => {
    const a=int(r,3,level*4+5), ratio=pick(r,level===1?[0.5,0.25]:[0.2,0.25,0.4,0.5,0.6,0.75]), total=a/(1-ratio),count=10;
    const term=n=>a*Math.pow(ratio,n-1),sum=n=>a*(1-Math.pow(ratio,Math.max(0,Math.floor(n))))/(1-ratio);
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
      scene('sequence',count,total*1.12,[curve('Partial sum',sum)],{term,sum,count,ratio,unit:'m'},{xLabel:'Segment number',yLabel:'Accumulated length (m)'}));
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
      scene('flow',end,volume(end)*1.12,[curve('Sphere volume',volume)],{amount:volume,capacity:volume(end),rate:t=>4*Math.PI*radiusAt(t)**2*rate,radius:radiusAt,requestedRadius:radius,unit:'cm³'},{yLabel:'Volume (cm³)'}));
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
      scene('flow',T,total*1.12,[curve('Accumulated volume',volume)],{amount:volume,capacity:total,rate,unit:'L'},{yLabel:'Volume (L)'}));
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
      scene('decay',end,initial*1.12,[curve('Signal N(t)',value)],{value,initial,target,unit:'units'},{yLabel:'Signal (units)'}));
  };

  generators.iteration = (r,level) => {
    const c=pick(r,Array.from({length:level*5+4},(_,i)=>i+4).filter(n=>n!==10)), f=x=>x*x*x+x-c, F=x=>Math.cbrt(c-x);
    let lo=0,hi=1;while(f(hi)<0)hi++;lo=hi-1;
    const bracket=[lo,hi],iterations=[hi];for(let i=0;i<18;i++)iterations.push(F(iterations[i]));
    let left=lo,right=hi;for(let i=0;i<60;i++){const mid=(left+right)/2;if(f(mid)>0)right=mid;else left=mid;}
    const rootValue=(left+right)/2, first=iterations[1];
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
      scene('root',iterations.length-1,f(hi+0.5),[curve('f(x)',f)],{iterations,equation:f,bracket},{xLabel:'Dial setting x',yLabel:'f(x)',xMin:lo-0.25,xMax:hi+0.5,yMin:f(lo-0.25)}));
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
      scene('vectors',end,yMax,[curve('Path A',f),curve('Path B',g,'gold')],{origin:A,direction:u,secondOrigin:B,secondDirection:v,position,secondPosition},{xLabel:'x-coordinate',yLabel:'y-coordinate',xMin:0,xMax,yMin}));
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
      scene('flow',T*1.5,L*1.1,[curve('Amount Q(t)',amount)],{amount,capacity:L,rate:t=>k*(L-amount(t)),unit:'L'},{yLabel:'Amount (L)'}));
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
      scene('vectors',1,Math.max(xmax,ymax),[curve('Real part during transformation',t=>position(t)[0],'gold'),curve('Imaginary part during transformation',t=>position(t)[1])],{origin:[0,0],direction:[a,b],multiplier:[c,d],position,complex:true,real,imaginary:imag,modulus:mod},{xLabel:'Transformation fraction',yLabel:'Component',xMin:0,xMax:1,yMin:xmin,planeBounds:{xMin:xmin,xMax:xmax,yMin:0,yMax:ymax}}));
  };

  generators.forces = (r,level) => {
    const mass=int(r,2,level+5),mu=pick(r,[0.1,0.2,0.25]),g=10,normal=mass*g,friction=mu*normal,a=int(r,1,level+3),F=mass*a+friction,u=int(r,1,3),T=4,position=t=>u*t+a*t*t/2;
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
      scene('force',T,position(T)*1.12,[curve('Position',position)],{position,velocity:t=>u+a*t,mass,force:F,friction,unit:'m'},{yLabel:'Position (m)'}));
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
      scene('force',T,Math.max(...endpoints)+3,[curve('Cart A position',position),curve('Cart B position',secondPosition,'gold')],{position,secondPosition,velocity:t=>t<collisionTime?u1:v,secondVelocity:t=>t<collisionTime?u2:v,mass:m1,mass1:m1,mass2:m2,secondMass:m2,collisionTime,unit:'m'},{yLabel:'Position (m)',yMin:Math.min(0,...endpoints)-1}));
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
      scene('force',T,h*1.12,[curve('Height',position)],{position,velocity:t=>u+a*t,mass,force:mass*(g+a),vertical:true,unit:'m'},{yLabel:'Height (m)'}));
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
      scene('distribution',2,Math.max(...probabilities)*1.18,[curve('P(X = x)',pmf)],{discrete:true,probability:pmf,population:N,marked,draws:2,mean:2*marked/N,unit:'probability'},{xLabel:'Marked tokens in two draws',yLabel:'Probability',xMin:0,xMax:2}));
  };

  function choose(n,k) {let result=1;for(let i=1;i<=Math.min(k,n-k);i++)result=result*(n-i+1)/i;return Math.round(result);}
  generators.binomial = (r,level) => {
    const n=int(r,4,level*3+5),p=pick(r,[0.2,0.25,0.4,0.5,0.6,0.75,0.8]),k=Math.max(1,Math.min(n-1,Math.round(n*p)+int(r,-1,1))),ways=choose(n,k),pattern=p**k*(1-p)**(n-k),value=ways*pattern;
    const pmf=x=>Number.isInteger(x)&&x>=0&&x<=n?choose(n,x)*p**x*(1-p)**(n-x):0,max=Math.max(...Array.from({length:n+1},(_,i)=>pmf(i)));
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
      scene('distribution',n,max*1.2,[curve('P(X = x)',pmf)],{discrete:true,probability:pmf,trials:n,p,successes:k,mean:n*p,unit:'probability'},{xLabel:'Number of successes',yLabel:'Probability',xMin:0,xMax:n}));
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
      scene('distribution',xmax-xmin,density(mean)*1.2,[curve('Normal density',density)],{discrete:false,probability:density,mean,sd,threshold,upperTail:true,unit:'density'},{xLabel:'Sensor reading X',yLabel:'Probability density',xMin:xmin,xMax:xmax}));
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
