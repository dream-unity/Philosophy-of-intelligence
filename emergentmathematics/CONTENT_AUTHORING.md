# Curriculum exercise contract

The course reference is Cambridge International Mathematics 9709 and Further Mathematics 9231, 2026–2027. Keep the course and component explicit. The interface distinguishes implemented practice from evidence of learning and never certifies a qualification.

Each extension is a UMD file exporting `{sections, families}`. In browsers it calls `EMContent.register(pack)` after loading. In Node it requires `./content-kit.js` and exports the pack, without registering it itself.

Use this wrapper:

```js
(function(root,factory){
  const pack=factory(typeof module==='object'&&module.exports?require('./content-kit.js'):root.EMKit);
  if(typeof module==='object'&&module.exports)module.exports=pack;
  else root.EMContent.register(pack);
})(typeof globalThis!=='undefined'?globalThis:this,function(K){
  const {section,family,step,ans,gap,distractor,curve,graph,distribution,fmt,int,pick}=K;
  const sections=[];const families=[];
  return {sections,families};
});
```

`section('9709-1.1','Quadratics','P1',[{id:'9709-1.1-discriminant',text:'Use the discriminant to classify roots.'}], ['9709-1.2'])` declares objectives and optional prior sections. Use official section numbers. 9709 component codes P1/P2/P3/M1/S1/S2; 9231 component codes FP1/FP2/FM/FS.

`family({id:'m-discriminant',label:'Discriminant and root conditions',section:'9709-1.1',objectives:['9709-1.1-discriminant']},{variantName:(r,level)=>({...problem...}), anotherVariant:...})` defines distinct reasoning variants. Use descriptive unique IDs. Every variant is explicit, reproducible and selectable in tests. Variants should change mathematical reasoning or representation, not just numbers. The numerical setting `level` is 1–3; do not claim graded demand when a generator uses common ranges. The controller calls generate with a deterministic random source. `variantSections` limits a named variant to eligible syllabus sections; use it for shared components. Registration caches the objective subset for every variant, and tests check that it stays stable across seeds.

Problem fields: `title`, `story`, `question`, `givens` (string array), `assumptions`, `steps`, `distractors`, `answers`, `hint`, `insight`, `transfer`, `scene`. Optional `rubric` (array of strings), `assessment:'written'` for proofs or reasoning that cannot be verified by numerical answers; optional `verification` object for independently tested parameters. Provide an explicit `rubric` for conceptual interpretation and proofs. Written work is never automatically claimed correct.

Steps use `step(id, math, explanation, requires=[], gap?)`. Depend only on mathematically necessary earlier information; independent steps may be arranged in either order. Supply symbolic distractors explaining an actual misconception; do not leak the missing numeric value. A final numeric gap is added by the kit when no explicit gap exists. At least one genuine dependency is required.

Answers use `ans(label, value, unit='', precision=3)`. Values must be finite. To ask for symbolic solutions, ask for clearly defined coefficients/roots alongside written reasoning, and mark the written part for review. Do not claim numeric coefficient checks validate a proof. Problem data and correct expressions belong in worked steps; no answer hidden in the givens.

`graph(curves, xMin=0, xMax=5, options={})`: curves are `curve(label,fn,color='mint')`; a single function is accepted. Defaults compute y bounds; explicitly choose suitable bounds near asymptotes. Graph scanning is a mathematical exploration parameter, not necessarily physical time. Use domains without poles, or add `breaks:[...]` for discontinuities; return NaN at singularities, never a made-up finite value. `distribution(pmf,min,max,options={})` creates a discrete PMF. Override `kind:'distribution', params:{discrete:false,probability:density}` for densities. All scenarios need a meaningful changing mathematical model. Do not invent physical interpretations for abstract topics.

Statistical tasks must state population/sample model, independence assumptions, variance conventions, alternative hypothesis, tail and significance where relevant. Include a usable reference table or stated critical value when a special distribution requires it. Do not use the answer itself as a reference lookup.

The kit exports `fmt,int,pick,sum,factorial,choose,normalCDF,inverseNormal,simpson,bisection`. Add specialised numerical helpers inside the owning pack and independently validate them. `normalCDF` uses 32-point Gauss–Legendre quadrature centrally and a Mills-ratio continued fraction in the tails (NIST DLMF 7.9.E2). `inverseNormal` uses bisection and symmetry. A release comparison with SciPy at 3,001 points on [−15,15] had maximum absolute CDF discrepancy 6.014e-16; 17 sampled inverse probabilities from 1e-15 through 1−1e-12 had maximum absolute discrepancy 8.655e-11. These sampled checks are not a global error proof.

Each pack needs meaningful Node tests under its assigned test file, including algebraic/numerical invariants independent of the answer calculation, boundary cases, both branches/tails, and every named variant. Do not merely compare a function to itself or count metadata as educational coverage. Include a coverage audit listing any objectives that remain only illustrated, partially practised or absent.
