'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const pack = require('../emergent-mathematics/content-further.js');

// These checks reconstruct constraints from the generated parameters. They do
// not call the production matrix, quadrature, probability or solving helpers.
const total = xs => xs.reduce((a,b)=>a+b,0);
const inner = (a,b) => total(a.map((x,i)=>x*b[i]));
const length = a => Math.hypot(...a);
const sub = (a,b) => a.map((x,i)=>x-b[i]);
const apply = (a,x) => a.map(row=>inner(row,x));
const identity = n => Array.from({length:n},(_,i)=>Array.from({length:n},(_,j)=>+(i===j)));
const product = (a,b) => a.map(row=>b[0].map((_,j)=>inner(row,b.map(v=>v[j]))));
const repeat = (a,n) => { let out=identity(a.length); while(n--)out=product(a,out);return out; };
const polynomial = (a,x) => a.reduce((y,c)=>y*x+c,0);
const fact = n => n<2?1:n*fact(n-1);
const binomial = (n,k) => k<0||k>n?0:fact(n)/(fact(k)*fact(n-k));
function near(a,b,tol=2e-8,message='') {assert.ok(Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<=tol*Math.max(1,Math.abs(b)),`${message}: ${a} versus ${b}`);}
function values(p,expected,tol) {assert.equal(p.answers.length,expected.length);p.answers.forEach((a,i)=>near(a.value,expected[i],tol,a.label));}
function vector(a,b,tol) {assert.equal(a.length,b.length);a.forEach((x,i)=>near(x,b[i],tol));}
function matrixNear(a,b,tol) {a.forEach((row,i)=>vector(row,b[i],tol));}
function determinant(a) {if(a.length===1)return a[0][0];return total(a[0].map((v,j)=>v*(-1)**j*determinant(a.slice(1).map(row=>row.filter((_,k)=>j!==k)))));}
function rank(a) {const b=a.map(row=>row.slice());let row=0;for(let col=0;col<b[0].length&&row<b.length;col++){let pivot=row;for(let j=row;j<b.length;j++)if(Math.abs(b[j][col])>Math.abs(b[pivot][col]))pivot=j;if(Math.abs(b[pivot][col])<1e-8)continue;[b[row],b[pivot]]=[b[pivot],b[row]];for(let j=row+1;j<b.length;j++){const f=b[j][col]/b[row][col];for(let k=col;k<b[0].length;k++)b[j][k]-=f*b[row][k];}row++;}return row;}
function quadrature(f,a,b,n=640) {const h=(b-a)/n;let s=0;for(let i=0;i<n;i++){const x=a+(i+.5)*h,d=h/(2*Math.sqrt(3));s+=f(x-d)+f(x+d);}return s*h/2;}
const derivative = (f,x) => {const h=1e-4;return (f(x-2*h)-8*f(x-h)+8*f(x+h)-f(x+2*h))/(12*h);};
const second = (f,x) => {const h=2e-4;return (-f(x+2*h)+16*f(x+h)-30*f(x)+16*f(x-h)-f(x-2*h))/(12*h*h);};
const normal = z => .5+quadrature(x=>Math.exp(-x*x/2)/Math.sqrt(2*Math.PI),0,z,320);
function random(seed) {return ()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};}
const complexProduct = (z,w) => [z[0]*w[0]-z[1]*w[1],z[0]*w[1]+z[1]*w[0]];
function complexPower(z,n) {if(n<0){const d=inner(z,z);z=[z[0]/d,-z[1]/d];n=-n;}let out=[1,0];while(n--)out=complexProduct(out,z);return out;}
function sample(a) {const mean=total(a)/a.length;return {n:a.length,mean,variance:total(a.map(x=>(x-mean)**2))/(a.length-1)};}

function validate(p) {
  assert.equal(p.course,'further');assert.ok(p.objectives.length>0);
  assert.ok(p.distractors.length>0,'Choose needs a real misconception');
  for(const d of p.distractors)assert.ok(d.math&&d.explanation);
  for(const a of p.answers){assert.ok(Number.isFinite(a.value));assert.ok(a.tolerance>0);}
  if(p.assessment==='written')assert.ok(p.rubric.length>=2,'Written tasks need explicit review criteria');
  const steps=new Map(p.steps.map(s=>[s.id,s]));assert.equal(steps.size,p.steps.length);
  const done=new Set();function visit(id,path=new Set()){assert.ok(steps.has(id),`Missing prerequisite ${id}`);assert.ok(!path.has(id),'Dependency cycle');if(done.has(id))return;const next=new Set([...path,id]);for(const dep of steps.get(id).requires)visit(dep,next);done.add(id);}
  for(const s of p.steps)visit(s.id);assert.ok(p.steps.some(s=>s.requires.length));
  const scene=p.scene;assert.ok(scene.tMax>scene.tMin);assert.ok(scene.yMax>scene.yMin);
  for(const c of scene.curves){let finite=0;for(let i=0;i<37;i++){const x=scene.xMin+(scene.xMax-scene.xMin)*(i+.37)/37;const y=c.fn(x);assert.ok(!Number.isFinite(y)||typeof y==='number');if(Number.isFinite(y))finite++;}assert.ok(finite>0,'Each plotted relation needs finite values in its domain');}
}

function verify(p) {
  const v=p.verification, a=p.answers.map(x=>x.value), pi=Math.PI;
  switch(v.kind){
    case 'root_sum': values(p,[total(v.roots.map(x=>x**v.power))]);break;
    case 'root_coefficients': {let pairs=0;for(let i=0;i<v.roots.length;i++)for(let j=i+1;j<v.roots.length;j++)pairs+=v.roots[i]*v.roots[j];values(p,[pairs]);break;}
    case 'quadratic_transform': case 'root_transform':case 'root_reciprocal':case 'root_square': {
      const transformed=v.roots.map(x=>v.kind==='quadratic_transform'?x+1/x:v.kind==='root_transform'?v.k*x+v.b:v.kind==='root_reciprocal'?1/x:x*x);
      const coeff=[1,...a];for(const x of transformed)near(polynomial(coeff,x),0,2e-6);near(-coeff[1],total(transformed));near((-1)**transformed.length*coeff.at(-1),transformed.reduce((x,y)=>x*y,1));break;
    }
    case 'rational_range': {const f=x=>x+v.a+v.k*v.k/(x-v.c);near(derivative(f,a[0]),0);near(derivative(f,a[1]),0);near(f(a[0]),a[2]);near(f(a[1]),a[3]);assert.ok(a[0]<v.c&&a[1]>v.c);for(let i=1;i<25;i++){assert.ok(f(v.c-i/7)<=a[2]+1e-9);assert.ok(f(v.c+i/7)>=a[3]-1e-9);}break;}
    case 'ratio_range': values(p,[v.a/v.b,1]);assert.ok(v.b>v.a);break;
    case 'squared_ordinate': near(a[0]*a[0],v.x-v.a);near(a[1]*a[1],v.x-v.a);assert.ok(a[0]<0&&a[1]>0);break;
    case 'modulus_pair': values(p,[Math.abs(v.x-v.a),Math.abs(v.x)-v.a]);break;
    case 'reciprocal_inequality': near(1/(a[0]-v.a),v.k);assert.ok(1/((a[0]+v.a)/2-v.a)>v.k);assert.ok(1/(a[0]+1-v.a)<v.k);break;
    case 'finite_sum': values(p,[total(v.terms)]);break;
    case 'telescoping': values(p,[total(Array.from({length:v.n},(_,i)=>v.a/((i+1)*(i+2)))),v.a]);break;
    case 'shifted_sum': values(p,[total(Array.from({length:v.n},(_,i)=>1/((i+1)*(i+1+v.m)))),total(Array.from({length:v.m},(_,i)=>1/(i+1)))/v.m]);break;
    case 'matrix_expression': {const res=product(v.a,v.b).map((row,i)=>row.map((x,j)=>x+v.c[i][j]-(i===j?1:0)));values(p,res.flat());break;}
    case 'enlargement_chain': {const out=apply(v.rotate,apply(v.shear,apply(v.enlarge,v.v)));values(p,[...out,Math.abs(determinant(v.m)),v.inverse[0][1]]);matrixNear(product(v.m,v.inverse),identity(2));near(a[2],v.k*v.k);break;}
    case 'inverse_matrix': matrixNear(product(v.a,v.inverse),identity(3));matrixNear(product(v.inverse,v.a),identity(3));values(p,[determinant(v.a),...v.inverse[0]]);break;
    case 'singular_parameter': near(determinant([[1,v.a,0],[0,1,v.b],[a[0],0,1]]),0);break;
    case 'matrix_transform': values(p,[...apply(v.a,apply(v.b,v.v)),v.inverse[0][1]]);matrixNear(product(v.m,v.inverse),identity(2));break;
    case 'matrix_scale': values(p,[...apply(v.m,v.v),determinant(v.m),Math.abs(determinant(v.m))]);break;
    case 'invariant_lines': for(const slope of a){const out=apply(v.m,[1,slope]);near(out[1],slope*out[0]);}assert.notEqual(a[0],a[1]);break;
    case 'shear_invariant': values(p,[v.s*v.c]);break;
    case 'polar_circle': values(p,[v.a,v.a,quadrature(t=>.5*(2*v.a*Math.cos(t))**2,-pi/2,pi/2)]);break;
    case 'cartesian_polar_line': near(a[0]*Math.cos(pi/4),v.a);near(a[1],quadrature(t=>.5*(v.a/Math.cos(t))**2,-pi/4,pi/4));break;
    case 'polar_area': if(v.type==='cardioid')values(p,[2*v.a,quadrature(t=>.5*(v.a*(1+Math.cos(t)))**2,-pi,pi)]);else values(p,[quadrature(t=>.5*(v.a*Math.cos(2*t))**2,-pi/4,pi/4),v.a]);break;
    case 'plane_parameters': {const n=a.slice(0,3);near(inner(n,v.u),0);near(inner(n,v.v),0);near(inner(n,v.a),a[3]);assert.ok(length(n)>0);break;}
    case 'cross_product_area': {const n=a.slice(0,3);near(inner(n,v.u),0);near(inner(n,v.v),0);for(let j=0;j<3;j++)near(n[j],determinant([v.u,v.v,identity(3)[j]]));near(inner(n,n),inner(v.u,v.u)*inner(v.v,v.v)-inner(v.u,v.v)**2);near(a[3],length(n)/2);near(a[4]**2,1-inner(v.u,v.v)**2/(inner(v.u,v.u)*inner(v.v,v.v)));break;}
    case 'line_plane': {const point=a.slice(1,4);vector(point,v.a.map((x,i)=>x+a[0]*v.u[i]));near(inner(point,v.n),v.d);near(Math.sin(a[4]*pi/180),Math.abs(inner(v.n,v.u))/(length(v.n)*length(v.u)));break;}
    case 'parallel_plane': near(inner(v.n,v.u),0);values(p,[Math.abs(inner(v.n,v.a)-v.d)/length(v.n)]);break;
    case 'plane_foot': {const foot=a.slice(0,3),delta=sub(v.p,foot);near(inner(v.n,foot),v.d);near(length(delta),a[3]);for(let i=0;i<3;i++)near(delta[i]*v.n[0],delta[0]*v.n[i]);break;}
    case 'two_planes': {const point=[a[0],0,a[1]],direction=a.slice(2,5);near(inner(v.n1,point),v.d1);near(inner(v.n2,point),v.d2);near(inner(v.n1,direction),0);near(inner(v.n2,direction),0);near(Math.cos(a[5]*pi/180),Math.abs(inner(v.n1,v.n2))/(length(v.n1)*length(v.n2)));break;}
    case 'skew_lines': {const p1=v.a.map((x,i)=>x+a[0]*v.u[i]),p2=v.b.map((x,i)=>x+a[1]*v.v[i]),delta=sub(p2,p1);near(inner(delta,v.u),0);near(inner(delta,v.v),0);near(length(delta),a[2]);assert.ok(a[2]>0);break;}
    case 'induction_cubes': values(p,[total(Array.from({length:v.n},(_,i)=>(i+1)**3))]);break;
    case 'induction_factorial': values(p,[total(Array.from({length:v.n},(_,i)=>(i+1)*fact(i+1)))]);break;
    case 'induction_divisibility': values(p,[total(Array.from({length:v.n},(_,i)=>v.a**i))]);assert.ok(Number.isInteger(a[0]));break;
    case 'induction_recurrence': {let x=0;for(let i=0;i<v.n;i++)x=v.a*x+v.b;values(p,[x]);break;}
    case 'induction_matrix': values(p,[repeat(v.m,v.n)[0][1]]);break;
    case 'induction_derivative': {let constant=0;for(let k=0;k<v.n;k++)constant++;values(p,[(v.x+constant)*Math.exp(v.x)]);break;}
    case 'hyper_definitions': values(p,[Math.sinh(v.x),Math.cosh(v.x),Math.tanh(v.x),1/Math.cosh(v.x),1/Math.sinh(v.x),1/Math.tanh(v.x)]);near(a[1]**2-a[0]**2,1);break;
    case 'hyper_graphs': values(p,[Math.tanh(v.x),1/Math.cosh(v.x),1/Math.sinh(v.x),1/Math.tanh(v.x)]);near(a[0]*a[3],1);break;
    case 'hyper_identity': values(p,[(Math.exp(2*v.x)-Math.exp(-2*v.x))/2]);break;
    case 'hyper_inverse': near(Math.sinh(a[0]),v.a);near(Math.cosh(a[1]),v.a);assert.ok(a[1]>=0);near(Math.tanh(a[2]),v.v);break;
    case 'hyper_equation': near(Math.sinh(2*a[0]),v.q);break;
    case 'cayley_three': matrixNear(product(v.m,v.inverse),identity(3));values(p,v.inverse[0]);{const power2=repeat(v.m,2),power3=repeat(v.m,3);for(let i=0;i<3;i++)for(let j=0;j<3;j++)near(power3[i][j]+v.coefficients[1]*power2[i][j]+v.coefficients[2]*v.m[i][j]+(i===j?v.coefficients[3]:0),0);}break;
    case 'linear_system': vector(apply(v.a,a.slice(0,3)),v.b);near(a[3],determinant(v.a));break;
    case 'singular_system': near(rank(v.a),v.rank);near(rank(v.a.map((row,i)=>[...row,v.b[i]])),v.augmentedRank);if(v.x){vector(apply(v.a,v.x),v.b);if(v.u){vector(apply(v.a,v.u),[0,0,0]);values(p,[v.x[0],v.x[1],3-v.rank]);}else values(p,[v.rank,3-v.rank,v.x[0]]);}else values(p,[v.rank,v.augmentedRank]);break;
    case 'eigen_two': vector(apply(v.m,[1,-1]),[a[0],-a[0]]);vector(apply(v.m,[1,1]),[a[1],a[1]]);near(repeat(v.m,v.n)[0][0],a[2]);break;
    case 'eigen_three': for(let j=0;j<3;j++){const eigenvector=v.q.map(row=>row[j]);vector(apply(v.m,eigenvector),eigenvector.map(x=>a[j]*x));}near(repeat(v.m,v.n)[0][2],a[3]);break;
    case 'cayley_two': matrixNear(product(v.m,[a.slice(0,2),a.slice(2)]),identity(2));break;
    case 'eigen_proof': {let scale=1;for(let i=0;i<v.n;i++)scale*=v.lambda;values(p,[scale]);break;}
    case 'hyper_derivatives': values(p,[Math.sinh,Math.cosh,Math.tanh,x=>1/Math.cosh(x),x=>1/Math.sinh(x),x=>1/Math.tanh(x)].map(f=>derivative(f,v.x)),2e-6);break;
    case 'inverse_derivatives': values(p,[derivative(Math.asin,v.x),derivative(Math.acos,v.x),derivative(Math.asinh,v.x),derivative(Math.acosh,v.a),derivative(Math.atanh,v.x)],2e-6);break;
    case 'implicit_second': {const f=x=>Math.sqrt(v.a*v.a-x*x);near(f(v.x),v.y);values(p,[derivative(f,v.x),second(f,v.x)],2e-5);break;}
    case 'parametric_second': {const f=x=>x**1.5+v.c*Math.sqrt(x);values(p,[derivative(f,v.t*v.t),second(f,v.t*v.t)],2e-5);break;}
    case 'maclaurin_exp_cos': {const coefficients=Array.from({length:5},(_,n)=>total(Array.from({length:Math.floor(n/2)+1},(_,j)=>(-1)**j*v.b**(2*j)*v.a**(n-2*j)/(fact(2*j)*fact(n-2*j)))));values(p,coefficients.slice(2));break;}
    case 'maclaurin_tan': {const c=[0,a[0],0,a[1],0,a[2]];for(const power of [0,2,4]){const coefficient=total(Array.from({length:power+1},(_,j)=>(c[j]||0)*(c[power-j]||0)));near((power+1)*c[power+1],v.a*((power===0?1:0)+coefficient));}break;}
    case 'integral': {let f,lo=0,hi=v.T;
      switch(v.integrand){
        case 'completed_square': f=x=>1/Math.sqrt(x*x+2*v.b*x+v.b*v.b+v.a*v.a);break;
        case 'arcsine': f=x=>1/Math.sqrt(v.a*v.a-x*x);hi=v.b;break;
        case 'acosh': f=x=>1/Math.sqrt(x*x-v.a*v.a);lo=v.lo;hi=v.hi;break;
        case 'hyperbolic': f=x=>1/Math.cosh(v.a*x)**2+v.c*Math.sinh(v.a*x);break;
        case 'sine_power': f=x=>Math.sin(x)**v.n;hi=pi/2;break;
        case 'exp_power': f=x=>x**v.n*Math.exp(-x);hi=1;break;
        case 'exp_sine': f=x=>Math.exp(v.a*x)*Math.sin(v.b*x);break;
        case 'half_angle': f=x=>1/(v.a+v.b*Math.cos(x));hi=pi/2;break;
        default: assert.fail('Untested integral '+v.integrand);
      }values(p,[quadrature(f,lo,hi)],2e-7);break;
    }
    case 'rectangle_bounds': {const h=1/v.n,left=total(Array.from({length:v.n},(_,i)=>h/(1+i*h))),right=total(Array.from({length:v.n},(_,i)=>h/(1+(i+1)*h)));values(p,[right,left,quadrature(x=>1/x,1,2)]);assert.ok(right<Math.log(2)&&Math.log(2)<left);near(left-right,1/(2*v.n));break;}
    case 'arc_cartesian': values(p,[quadrature(x=>Math.hypot(1,Math.sinh(x)),0,v.T)]);break;
    case 'parametric_surface': values(p,[quadrature(t=>Math.hypot(-v.a*Math.sin(t),v.a*Math.cos(t)),0,v.T),quadrature(t=>2*pi*v.a*Math.sin(t)*Math.hypot(-v.a*Math.sin(t),v.a*Math.cos(t)),0,v.T)]);break;
    case 'polar_length': values(p,[quadrature(t=>Math.hypot(v.a*Math.exp(v.b*t),v.a*v.b*Math.exp(v.b*t)),0,v.T)]);break;
    case 'cartesian_surface': values(p,[quadrature(x=>2*pi*Math.sqrt(v.a*v.a-x*x)*Math.hypot(1,-x/Math.sqrt(v.a*v.a-x*x)),0,v.b)]);break;
    case 'complex_power': values(p,complexPower([v.radius*Math.cos(v.theta),v.radius*Math.sin(v.theta)],v.n));break;
    case 'complex_roots': vector(complexPower(a,v.n),[v.radius*Math.cos(v.theta),v.radius*Math.sin(v.theta)]);near(Math.atan2(a[1],a[0]),Math.atan2(Math.sin((v.theta+2*pi*v.k)/v.n),Math.cos((v.theta+2*pi*v.k)/v.n)));break;
    case 'complex_negative_fraction': vector(complexProduct(complexPower(a,v.n),[v.radius*Math.cos(v.theta),v.radius*Math.sin(v.theta)]),[1,0]);break;
    case 'complex_triple': values(p,[Math.cos(3*v.theta),Math.tan(3*v.theta)]);break;
    case 'complex_power_reduction': values(p,[Math.sin(v.theta)**4]);break;
    case 'unity_sum': values(p,[total(Array.from({length:v.n},(_,k)=>Math.cos(2*pi*v.m*k/v.n))),total(Array.from({length:v.n},(_,k)=>Math.sin(2*pi*v.m*k/v.n)))]);break;
    case 'complex_binomial': values(p,[total(Array.from({length:v.n+1},(_,k)=>binomial(v.n,k)*Math.cos(k*v.theta))),total(Array.from({length:v.n+1},(_,k)=>binomial(v.n,k)*Math.sin(k*v.theta)))]);break;
    case 'de_moivre_proof': values(p,[complexPower([Math.cos(v.theta),Math.sin(v.theta)],v.n)[0]]);break;
    case 'ode_first': near(v.y(1),v.c);for(const x of [1.3,1.8])near(derivative(v.y,x)+v.k/x*v.y(x),x**v.m,2e-6);values(p,[v.c-1/(v.k+v.m+1),v.y(2)]);break;
    case 'ode_first_model': assert.notEqual(v.initial,v.limit,'A half-gap time requires an initially nonzero gap');near(v.y(0),v.initial);for(const x of [.2,.8,1.7])near(derivative(v.y,x)+v.k*v.y(x),v.inflow);near(v.k*a[1],v.inflow);near(v.y(a[2])-a[1],(v.initial-a[1])/2);near(a[0],v.y(1));break;
    case 'ode_distinct': case 'ode_repeated':case 'ode_complex':case 'ode_poly':case 'ode_exp':case 'ode_trig':case 'ode_resonance':case 'ode_euler':case 'ode_homogeneous': verifyODE(p);break;
    case 'projectile_level': near(v.uy*a[0]-v.g*a[0]**2/2,0);near(v.ux*a[0],a[1]);near(v.uy**2-2*v.g*a[2],0);assert.ok(a[0]>0);break;
    case 'projectile_crossing': for(const t of a.slice(0,2))near(v.uy*t-v.g*t*t/2,v.h);assert.ok(v.uy-v.g*a[0]>0&&v.uy-v.g*a[1]<0);near(a[2],Math.hypot(v.ux,v.uy-v.g*a[1]));near(a[3],Math.atan2(v.uy-v.g*a[1],v.ux)*180/pi);break;
    case 'projectile_inverse': for(const degrees of a){const angle=degrees*pi/180,t=v.x/(v.u*Math.cos(angle));near(v.u*Math.sin(angle)*t-v.g*t*t/2,v.y);}assert.ok(a[0]<a[1]);break;
    case 'projectile_horizontal': near(5*a[0]**2,v.h);near(a[1],v.u*a[0]);near(a[2]**2,v.u*v.u+(10*a[0])**2);break;
    case 'beam': near(total(a),(v.m+v.load)*10);near(a[1]*v.L,v.m*10*v.L/2+v.load*10*v.x);break;
    case 'lamina_cutout': {const area=v.B*v.H-v.w*v.h;near(a[0]*area,v.B*v.H*v.B/2-v.w*v.h*(v.B-v.w/2));near(a[1]*area,v.B*v.H*v.H/2-v.w*v.h*(v.H-v.h/2));break;}
    case 'lamina_triangle': {const area=v.B*v.h+v.B*v.T/2;near(a[0]*area,v.B*v.h*v.B/2+(v.B*v.T/2)*v.B/3);near(a[1]*area,v.B*v.h*v.h/2+(v.B*v.T/2)*(v.h+v.T/3));break;}
    case 'ladder': near(a[0]*Math.sin(v.theta),v.m*10*Math.cos(v.theta)/2);near(a[1]*v.m*10,a[0]);break;
    case 'topple_slide': near(a[0],v.mu*v.m*10);near(a[1]*v.H,v.m*10*v.b/2);break;
    case 'conical': near(a[0],v.L*Math.sin(v.theta));near(a[1]*Math.cos(v.theta),v.m*10);near(a[1]*Math.sin(v.theta),v.m*a[2]**2/a[0]);near(a[3]*a[0],a[2]);break;
    case 'vertical_circle': near(a[0]**2,5*10*v.R);near(a[1]**2,v.v0**2-20*v.R*(1-Math.cos(v.theta)));near(a[2]-v.m*10*Math.cos(v.theta),v.m*a[1]**2/v.R);assert.ok(a[2]>=0);break;
    case 'loss_contact': near(a[1]**2,20*v.R*(1-Math.cos(a[0]*pi/180)));near(10*Math.cos(a[0]*pi/180),a[1]**2/v.R);break;
    case 'hooke_incline': near(v.modulus*a[0]/v.natural,v.m*10*Math.sin(v.theta));near(a[1],quadrature(x=>v.modulus*x/v.natural,0,a[0]));break;
    case 'hooke_drop': near(v.m*10*(v.natural+a[0]),.5*v.k*a[0]**2);assert.ok(a[0]>0);break;
    case 'two_springs': near(v.k1*(v.a+a[0]),v.k2*(v.b-a[0]));near(a[1],.5*v.k1*(v.a+a[0])**2+.5*v.k2*(v.b-a[0])**2);break;
    case 'elastic_conical': {const tension=v.modulus*a[0]/v.natural;near(tension*Math.cos(v.theta),v.m*10);near(a[1],(v.natural+a[0])*Math.sin(v.theta));near(tension*Math.sin(v.theta),v.m*a[2]**2/a[1]);break;}
    case 'spring_compression': near(a[0],.5*v.k*v.a*v.a);near(.5*v.m*a[1]**2,a[0]);break;
    case 'variable_time': values(p,[v.u+quadrature(t=>v.k*t/v.m,0,v.T),quadrature(t=>v.u+v.k*t*t/(2*v.m),0,v.T)]);break;
    case 'linear_drag': {const vel=t=>a[0]*(1-Math.exp(-v.k*t/v.m));near(v.k*a[0],v.m*10);near(a[1],vel(v.T));near(a[2],quadrature(vel,0,v.T));for(const t of [.2,.7])near(v.m*derivative(vel,t),v.m*10-v.k*vel(t));break;}
    case 'position_force': near(.5*v.k*a[0]**2,.5*v.m*v.u*v.u);near(.5*v.m*a[1]**2+.5*v.k*(a[0]/2)**2,.5*v.m*v.u*v.u);break;
    case 'quadratic_drag': {const vel=t=>v.u/(1+v.k*v.u*t/v.m);near(a[0],vel(v.T));near(a[1],quadrature(vel,0,v.T));for(const t of [.2,.7])near(v.m*derivative(vel,t),-v.k*vel(t)**2);break;}
    case 'impact_direct': near(v.m1*a[0]+v.m2*a[1],v.m1*v.u1+v.m2*v.u2);near(a[1]-a[0],v.e*(v.u1-v.u2));near(a[2],.5*(v.m1*v.u1*v.u1+v.m2*v.u2*v.u2-v.m1*a[0]**2-v.m2*a[1]**2));near(a[3],v.m1*(a[0]-v.u1));near(a[3],-v.m2*(a[1]-v.u2));assert.ok(a[2]>=-1e-9);break;
    case 'impact_wall': near(a[0]*Math.sin(a[1]*pi/180),v.u*Math.sin(v.theta));near(a[0]*Math.cos(a[1]*pi/180),v.e*v.u*Math.cos(v.theta));break;
    case 'impact_oblique': near(v.m1*a[0]+v.m2*a[1],v.m1*v.u1+v.m2*v.u2);near(a[1]-a[0],v.e*(v.u1-v.u2));near(a[2],Math.hypot(a[0],v.t1));near(a[3],Math.hypot(a[1],v.t2));break;
    case 'pdf_triangle': {near(quadrature(v.pdf,0,v.a)+quadrature(v.pdf,v.a,2*v.a),1);const mean=quadrature(x=>x*v.pdf(x),0,2*v.a),moment=quadrature(x=>x*x*v.pdf(x),0,2*v.a);near(a[0],1/(v.a*v.a));near(a[1],mean);near(a[2],moment-mean*mean);const q=a[3]<=v.a?quadrature(v.pdf,0,a[3]):quadrature(v.pdf,0,v.a)+quadrature(v.pdf,v.a,a[3]);near(q,v.q);break;}
    case 'pdf_function': near(quadrature(v.pdf,0,v.a),1);values(p,[quadrature(x=>(x*x+v.c*x)*v.pdf(x),0,v.a)]);break;
    case 'pdf_cube': near(a[0],quadrature(x=>2*x,0,Math.cbrt(v.y0)));near(quadrature(x=>2*x,0,Math.cbrt(a[1])),v.q);near(a[2],quadrature(x=>2*x*x*x*x,0,1));for(const y of [.08,.4,.8])near(v.pdfY(y),derivative(t=>Math.cbrt(t)**2,y),2e-6);break;
    case 'pdf_square': near(a[0],quadrature(x=>1/(2*v.a),-Math.sqrt(v.y0),Math.sqrt(v.y0)));near(a[1],quadrature(x=>x*x/(2*v.a),-v.a,v.a));for(const y of [v.a*v.a*.1,v.a*v.a*.8])near(v.pdfY(y),derivative(t=>Math.sqrt(t)/v.a,y),2e-6);break;
    case 'inference': verifyInference(p);break;
    case 'inference_selection': {
      const data=v.parameters;let estimate,se,df;
      if(v.model==='one_t'){estimate=data.mean;se=data.s/Math.sqrt(data.n);df=data.n-1;}
      else if(v.model==='paired_t'){const s=sample(data.data);estimate=s.mean;se=Math.sqrt(s.variance/s.n);df=s.n-1;}
      else if(v.model==='pooled_t'){estimate=data.mean1-data.mean2;const ss=(data.n1-1)*data.s1**2+(data.n2-1)*data.s2**2;df=data.n1+data.n2-2;se=Math.sqrt(ss/df*(1/data.n1+1/data.n2));}
      else{estimate=data.mean1-data.mean2;se=Math.sqrt(data.v1/data.n1+data.v2/data.n2);df=null;}
      const c=df===null?1.959963984540054:df===9?2.2621571628540993:2.1199052992210112;
      // The exercise deliberately supplies a six-decimal reference menu.
      // Reconstruct those stated values from independent high-precision fixtures.
      const suppliedCritical=Math.round(c*1e6)/1e6;values(p,[estimate,se,estimate-suppliedCritical*se,estimate+suppliedCritical*se]);assert.equal(v.df,df);assert.equal(p.assessment,'written');assert.equal(p.objectives.length,2);break;
    }
    case 'chi_test': verifyChi(p);break;
    case 'sign_test': case 'signed_rank': case 'rank_sum': verifyRanks(p);break;
    case 'pgf_finite': case 'pgf_uniform':case 'pgf_binomial':case 'pgf_geometric':case 'pgf_poisson':case 'pgf_sum': verifyPGF(p);break;
    default: assert.fail('No independent invariant for '+v.kind);
  }
}

function verifyODE(p) {
  const v=p.verification,a=p.answers.map(x=>x.value),y=v.y;
  for(const x of [.37,.83,1.21]){
    const dy=derivative(y,x),ddy=second(y,x);let actual,expected=0;
    switch(v.kind){
      case 'ode_distinct': actual=ddy-(v.a+v.b)*dy+v.a*v.b*y(x);break;
      case 'ode_repeated': actual=ddy-2*v.a*dy+v.a*v.a*y(x);break;
      case 'ode_complex': actual=ddy+2*v.a*dy+(v.a*v.a+v.b*v.b)*y(x);break;
      case 'ode_poly': actual=ddy+v.w*v.w*y(x);expected=v.p*x+v.q;break;
      case 'ode_exp': actual=ddy-v.a*v.a*y(x);expected=v.f*Math.exp(v.a*x);break;
      case 'ode_trig': actual=ddy+v.w*v.w*y(x);expected=v.f*Math.cos(v.v*x);break;
      case 'ode_resonance': actual=ddy+v.w*v.w*y(x);expected=v.f*Math.sin(v.w*x);break;
      case 'ode_euler': actual=x*x*ddy+v.p*x*dy+v.q*y(x);break;
      case 'ode_homogeneous': actual=dy-y(x)/x;expected=1;break;
    }near(actual,expected,3e-5,'Differential equation residual');
  }
  if(['ode_distinct','ode_repeated','ode_complex','ode_euler'].includes(v.kind)){values(p,[v.A,v.B,y(v.kind==='ode_euler'?2:1)]);}
  else if(v.kind==='ode_poly'){values(p,[v.p/(v.w*v.w),v.q/(v.w*v.w),y(1)]);}
  else if(v.kind==='ode_homogeneous'){values(p,[y(1),y(2)]);}
  else values(p,[v.k,y(1)]);
  if(['ode_poly','ode_exp','ode_trig','ode_resonance'].includes(v.kind)){near(y(0),0);near(derivative(y,0),0,2e-6);}
  if(v.kind==='ode_distinct'){near(y(0),v.A+v.B);near(derivative(y,0),v.a*v.A+v.b*v.B);}
  if(v.kind==='ode_repeated'){near(y(0),v.A);near(derivative(y,0),v.a*v.A+v.B);}
  if(v.kind==='ode_complex'){near(y(0),v.A);near(derivative(y,0),-v.a*v.A+v.b*v.B);}
}

function verifyInference(p) {
  const v=p.verification;let estimate=v.estimate,se,df=null;
  switch(v.model){
    case 'one_t': se=v.s/Math.sqrt(v.n);df=v.n-1;break;
    case 'pooled_t': se=Math.sqrt(((v.n1-1)*v.s1**2+(v.n2-1)*v.s2**2)/(v.n1+v.n2-2)*(1/v.n1+1/v.n2));df=v.n1+v.n2-2;break;
    case 'paired_t': {const s=sample(v.data);se=Math.sqrt(s.variance/s.n);estimate=s.mean;df=s.n-1;break;}
    case 'raw_pooled': {const s1=sample(v.first),s2=sample(v.second);se=Math.sqrt(((s1.n-1)*s1.variance+(s2.n-1)*s2.variance)/(s1.n+s2.n-2)*(1/s1.n+1/s2.n));estimate=s1.mean-s2.mean;df=s1.n+s2.n-2;break;}
    case 'known_normal':case 'large_normal':se=Math.sqrt(v.v1/v.n1+v.v2/v.n2);break;
    default:assert.fail('Untested inference model');
  }
  assert.equal(df,v.df);near(se,v.se);near(estimate,v.estimate);
  const critical={8:2.306004135204166,9:2.2621571628540993,16:2.1199052992210112}[df]||1.959963984540054;
  values(p,[(estimate-v.nullValue)/se,estimate-critical*se,estimate+critical*se],8e-7);
  const stat=(estimate-v.nullValue)/se,cut=v.tail==='two'?v.critical.two:v.critical.one;
  assert.equal(v.reject,v.tail==='two'?Math.abs(stat)>cut:v.tail==='greater'?stat>cut:stat<-cut);
  assert.equal(p.assessment,'written');
}

function verifyChi(p) {
  const v=p.verification;let e,df;
  switch(v.model){
    case 'fixed':e=v.probabilities.map(x=>v.N*x);df=e.length-1;break;
    case 'poisson_fit':{const rate=v.total/v.N,pmf=k=>Math.exp(-rate)*rate**k/fact(k);e=[pmf(0),pmf(1),pmf(2),1-pmf(0)-pmf(1)-pmf(2)].map(x=>x*v.N);df=2;assert.ok(v.total>=v.observed[1]+2*v.observed[2]+3*v.observed[3]);break;}
    case 'binomial_pool':{const raw=Array.from({length:5},(_,k)=>v.N*binomial(4,k)*.5**4);e=[raw[0]+raw[1],raw[2],raw[3]+raw[4]];vector(v.observed,[v.raw[0]+v.raw[1],v.raw[2],v.raw[3]+v.raw[4]]);df=2;break;}
    case 'independence':case 'independence_pool':{const table=v.table,rows=table.map(total),cols=table[0].map((_,j)=>total(table.map(row=>row[j]))),N=total(rows);e=table.flatMap((row,i)=>row.map((_,j)=>rows[i]*cols[j]/N));df=(table.length-1)*(table[0].length-1);if(v.raw)matrixNear(table,v.raw.map(row=>[row[0],row[1]+row[2]]));break;}
  }
  vector(v.expected,e);assert.ok(e.every(x=>x>=5));near(total(e),total(v.observed));
  const statistic=total(v.observed.map((o,i)=>(o-e[i])**2/e[i]));values(p,[statistic,df]);assert.equal(v.reject,statistic>v.critical);assert.equal(p.assessment,'written');
}

function verifyRanks(p) {
  const v=p.verification;
  if(v.kind==='sign_test'){
    const k=v.data.filter(x=>x>0).length;assert.equal(k,v.k);assert.ok(v.data.every(x=>x!==0));
    if(v.approx){const z=(k-.5-v.n/2)/Math.sqrt(v.n/4);values(p,[k,z,1-normal(z)],2e-7);}
    else {let count=0;for(let mask=0;mask<2**v.n;mask++){let bits=0;for(let i=0;i<v.n;i++)bits+=(mask>>i)&1;if(Math.abs(bits-v.n/2)>=Math.abs(k-v.n/2))count++;}values(p,[k,count/2**v.n]);}
  }else if(v.kind==='signed_rank'){
    const sorted=v.data.slice().sort((x,y)=>Math.abs(x)-Math.abs(y));assert.equal(new Set(sorted.map(Math.abs)).size,v.n);let positive=0,negative=0;sorted.forEach((x,i)=>x>0?positive+=i+1:negative+=i+1);near(positive,v.W);near(negative+positive,v.total);
    if(v.approx){const z=Math.max(0,(Math.abs(positive-v.total/2)-.5)/Math.sqrt(v.n*(v.n+1)*(2*v.n+1)/24));values(p,[positive,negative,z]);near(v.pvalue,2*(1-normal(z)),2e-7);}
    else {let extreme=0;const observed=Math.min(positive,negative);for(let mask=0;mask<2**v.n;mask++){let w=0;for(let i=0;i<v.n;i++)if((mask>>i)&1)w+=i+1;if(Math.min(w,v.total-w)<=observed)extreme++;}values(p,[positive,negative,observed]);near(v.pvalue,extreme/2**v.n);}
  }else{
    const all=[...v.first,...v.second].sort((x,y)=>x-y),N=all.length,rank=x=>all.indexOf(x)+1,R=total(v.first.map(rank));assert.equal(new Set(all).size,N);near(R,v.R);
    if(v.approx){const mean=v.n1*(N+1)/2,sd=Math.sqrt(v.n1*v.n2*(N+1)/12);values(p,[R,Math.max(0,(Math.abs(R-mean)-.5)/sd)]);}
    else {let ways=0,extreme=0;for(let mask=0;mask<2**N;mask++){let count=0,s=0;for(let i=0;i<N;i++)if((mask>>i)&1){count++;s+=i+1;}if(count===v.n1){ways++;if(Math.abs(s-v.mean)>=Math.abs(R-v.mean)-1e-9)extreme++;}}values(p,[R,extreme/ways]);}
  }assert.equal(p.assessment,'written');
}

function verifyPGF(p) {
  const v=p.verification;let pmf,limit=100;
  switch(v.kind){
    case 'pgf_finite':pmf=k=>v.weights[k]/total(v.weights);limit=2;break;
    case 'pgf_uniform':pmf=()=>1/(v.m+1);limit=v.m;break;
    case 'pgf_binomial':pmf=k=>binomial(v.n,k)*v.p**k*(1-v.p)**(v.n-k);limit=v.n;break;
    case 'pgf_geometric':pmf=k=>k===0?0:v.p*(1-v.p)**(k-1);limit=200;break;
    case 'pgf_poisson':pmf=k=>Math.exp(-v.lambda)*v.lambda**k/fact(k);limit=60;break;
    case 'pgf_sum':pmf=k=>total(Array.from({length:Math.min(v.n,k)+1},(_,j)=>binomial(v.n,j)*v.p**j*(1-v.p)**(v.n-j)*Math.exp(-v.lambda)*v.lambda**(k-j)/fact(k-j)));limit=60;break;
  }
  const probabilities=Array.from({length:limit+1},(_,k)=>pmf(k));near(total(probabilities),1);
  const mean=total(probabilities.map((p,k)=>p*k)),variance=total(probabilities.map((p,k)=>p*(k-mean)**2));near(p.answers[0].value,mean);near(p.answers[1].value,variance);
  if(p.answers.length>2)near(p.answers[2].value,pmf(v.kind==='pgf_poisson'?0:2));
  for(const t of [0,.3,.8,1])near(v.G(t),total(probabilities.map((p,k)=>p*t**k)));
  assert.equal(p.assessment,'written','Numeric moments do not certify the PGF derivation');
}

test('Student t and chi-squared model densities agree with integer/half-integer gamma formulas',()=>{
  const gamma=x=>{let value=x%1===0?1:Math.sqrt(Math.PI),start=x%1===0?1:.5;for(let k=start;k<x;k++)value*=k;return value;};
  const f=pack.families.find(f=>f.section==='9231-4.2');
  for(const variant of ['one_sample_t','pooled_t','raw_pooled']){const p=f.generate(random(43),2,variant),df=p.verification.df,density=p.scene.params.probability;for(const x of [-2,0,.7,2.4])near(density(x),gamma((df+1)/2)/(Math.sqrt(df*Math.PI)*gamma(df/2))*(1+x*x/df)**(-(df+1)/2));near(quadrature(density,0,p.verification.critical.two),.475,2e-7);near(quadrature(density,0,p.verification.critical.one),.45,2e-7);}
  const chi=pack.families.find(f=>f.section==='9231-4.3');
  for(const variant of chi.variants){const p=chi.generate(random(77),2,variant),df=p.verification.df,density=p.scene.params.probability;for(const x of [.2,1,4,8])near(density(x),x**(df/2-1)*Math.exp(-x/2)/(2**(df/2)*gamma(df/2)));near(quadrature(t=>density(t*t)*2*t,0,Math.sqrt(p.verification.critical)),.95,3e-7);}
});

test('Displayed hyperbolic inputs preserve exact thirds near reciprocal-function singularities',()=>{
  const f=pack.families.find(f=>f.section==='9231-2.3');
  for(const r of [()=>0,()=>.4,()=>.999999]){
    const p=f.generate(r,1,'hyperbolic_derivatives'),match=p.givens[0].match(/x = (\d+)\/(\d+)/);assert.ok(match,'An exact fraction is required');const x=Number(match[1])/Number(match[2]);near(x,p.verification.x);near(p.answers[4].value,-Math.cosh(x)/Math.sinh(x)**2);near(p.answers[5].value,-1/Math.sinh(x)**2);
  }
});

test('All official Further Mathematics sections have explicit variant-level objective mappings',()=>{
  assert.equal(pack.sections.length,24);assert.equal(pack.families.length,24);
  const expected=['1.1','1.2','1.3','1.4','1.5','1.6','1.7','2.1','2.2','2.3','2.4','2.5','2.6','3.1','3.2','3.3','3.4','3.5','3.6','4.1','4.2','4.3','4.4','4.5'];
  assert.deepEqual(pack.sections.map(s=>s.id),expected.map(s=>'9231-'+s));
  for(const section of pack.sections){const f=pack.families.find(f=>f.section===section.id),allowed=new Set(section.objectives.map(o=>o.id)),covered=new Set();assert.ok(f.variants.length>=3);assert.ok(section.prerequisites.length>0);for(const variant of f.variants){const p=f.generate(random(127),2,variant);for(const objective of p.objectives){assert.ok(allowed.has(objective));covered.add(objective);}}assert.deepEqual([...covered].sort(),[...allowed].sort());}
});

for(const family of pack.families)for(const variant of family.variants){
  test(`${family.section} ${variant}: independent constraints at all demand levels`,()=>{
    const objectives=family.generate(random(333),2,variant).objectives;
    for(const level of [1,2,3])for(const seed of [1,7,23,131,997,65537,19319,987654321,'lower','upper']){
      const r=seed==='lower'?()=>0:seed==='upper'?()=>.999999999999:random(seed+level*613),p=family.generate(r,level,variant);
      try{assert.deepEqual(p.objectives,objectives,'A named variant must retain its cached objective subset');validate(p);verify(p);}catch(error){error.message=`${family.id}/${variant}, level ${level}, seed ${seed}: ${error.message}`;throw error;}
    }
  });
}
