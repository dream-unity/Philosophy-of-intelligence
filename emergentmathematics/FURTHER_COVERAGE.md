# Further Mathematics implementation and verification audit

Reference: [Cambridge International Further Mathematics 9231, 2026–2027 syllabus](https://www.cambridgeinternational.org/Images/697357-2026-2027-syllabus.pdf), subject-content sections 1.1–4.5 (printed pages 16–28). This file audits the implemented exercises, rather than reproducing syllabus text.

## Implemented scope

There are **24 sections, 85 declared objective groups and 148 named reasoning variants**: FP1 39, FP2 52, Further Mechanics 24, Further Probability & Statistics 33. Every variant declares its actual objective subset; the four method-selection variants each retain a fixed subset matching their sampling design. All sections declare prerequisites.

Every variant includes worked dependency steps, a mathematically specific misconception, finite numeric checkpoints and a mathematical model. Independent steps may be ordered either way; downstream cards declare what they need. Abstract graph scans represent the named coordinate or parameter, not fabricated physical time.

**82 variants require written/self-reviewed work.** This includes proofs, graph/domain explanations, convergence arguments, statistical conclusions, method selection and PGF construction. Numeric checkpoints verify values; they do not certify a proof, derivation or interpretation.

| Section | Variants | Implemented reasoning coverage |
| --- | ---: | --- |
| 9231-1.1 Polynomial roots and coefficients | 6 | Nonmonic quadratic, cubic and quartic symmetric sums; missing coefficients; affine, reciprocal and squared-root equations. |
| 9231-1.2 Rational functions and graph transformations | 5 | Oblique and horizontal asymptotes, turning points and ranges; squared ordinates, two modulus operations and reciprocal inequalities. |
| 9231-1.3 Finite and infinite summation | 3 | Power sums through cubes; adjacent and shifted telescoping; finite remainder and convergence arguments. |
| 9231-1.4 Matrices and geometric transformations | 8 | Rectangular arithmetic; 3×3 inversion and singularity; rotation, reflection, enlargement, stretch and shear; three-map inverse order; area and invariant lines/points. |
| 9231-1.5 Polar curves and areas | 4 | Conversions in both directions; nonnegative-radius domains; circle, cardioid and rose sketches; bounded sector and petal areas. |
| 9231-1.6 Planes, products and spatial geometry | 7 | Component and geometric cross products; plane forms; all line–plane classifications; perpendicular feet; two-plane intersection; skew distance and common perpendicular. |
| 9231-1.7 Induction and conjecture | 6 | Induction for sums, divisibility, recurrences, matrix powers, factorial sums and nth derivatives; conjecture is requested before revealing the worked formula. |
| 9231-2.1 Hyperbolic functions and their inverses | 5 | All six definitions and graphs; identities; real inverse branches/logarithms; equations and uniqueness. |
| 9231-2.2 Systems, eigenvalues and matrix powers | 9 | Unique, common-line, common-plane and inconsistent systems; distinct real eigenpairs in dimensions 2 and 3; diagonal powers; 2×2 and 3×3 Cayley–Hamilton; eigenvalue power proof. |
| 9231-2.3 Further differentiation and local series | 6 | All six hyperbolic rates and specified inverse functions; implicit/parametric second derivatives; exponential–cosine and implicit tangent Maclaurin coefficients. |
| 9231-2.4 Further integration and geometric measures | 13 | Completed-square and inverse-root integrals; trigonometric/hyperbolic substitutions; two reduction recurrences; rectangle bounds; all required arc-length and surface forms; repeated parts and half-angle substitution. |
| 9231-2.5 De Moivre, roots and trigonometric sums | 8 | Positive/negative integer powers; positive and negative fractional root branches; multiple-angle and power-reduction identities; unity-root and binomial sums; de Moivre proof. |
| 9231-2.6 Linear differential equations | 11 | Integrating factors; first-order input/loss model; all three second-order auxiliary-root cases; polynomial, exponential and trigonometric forcing including resonance; supplied substitutions; initial conditions and interpretation. |
| 9231-3.1 Projectile motion | 4 | Level and horizontal launches; both height crossings and signed velocity direction; two inverse launch angles; explicit model limitations. |
| 9231-3.2 Rigid-body equilibrium | 5 | Force and moment equilibrium; rectangle cutout and triangle composite centroids; ladder friction; sliding versus toppling. |
| 9231-3.3 Circular motion | 3 | Conical pendulum, angular speed and radial force; vertical-circle energy/tension and full-circle threshold; loss of contact. |
| 9231-3.4 Elastic strings and springs | 5 | Hooke force, modulus and stored energy; incline equilibrium; slack-to-taut vertical drop; two springs; elastic conical motion and compression release. |
| 9231-3.5 Linear motion under variable forces | 4 | Time, linear-velocity, position and quadratic-velocity forces; integrated displacement; terminal speed; turning position and asymptotic interpretation. |
| 9231-3.6 Momentum and restitution | 3 | Direct and oblique sphere impacts; fixed smooth wall; normal/tangent resolution; restitution endpoints, signed impulse and kinetic-energy loss. |
| 9231-4.1 Continuous distributions and transformations | 4 | Piecewise density normalisation and moments; general function expectation; CDF quantiles; monotonic cube and two-branch square transforms. |
| 9231-4.2 Inference with normal and t distributions | 10 | One-sample, pooled and paired t tests/intervals; raw and summary pooling; known-variance and large-sample normal comparisons; explicit unlabelled procedure selection from design and assumptions. |
| 9231-4.3 Chi-squared comparisons | 5 | Specified multinomial fit, fitted Poisson, pooled binomial tails, independence and pooled contingency columns; estimated-parameter/margin degrees of freedom and expected-count checks. |
| 9231-4.4 Non-parametric procedures | 8 | Single and paired signs; single and paired signed ranks; independent rank sums; exact small references and continuity-corrected normal approximations; no ties/zeros and method-specific assumptions. |
| 9231-4.5 Probability generating functions | 6 | Finite, discrete-uniform, binomial, geometric and Poisson PGFs; derivative moments; independent-sum products and coefficient probabilities. |

## Mathematical and statistical safeguards

- All relevant singularities and real-domain restrictions are explicit. Exact thirds/sixths and exact projectile target fractions are displayed where premature rounding could change a correct answer. Auxiliary-root ordering and basis conventions define ODE coefficient fields without revealing their numerical values.
- Polar radii are nonnegative on the stated angle intervals. Complex roots specify every branch and the selected branch index. Geometric distributions explicitly count the trial of first success, beginning at one.
- Statistical tasks distinguish independent samples from pairs, known from estimated variances, exact normal models from large-sample approximations, one-sided from two-sided tests, and unbiased variance divisors. t and chi-squared critical values are fixed reference entries. The four selection exercises supply a reference menu without identifying the correct procedure in advance. Their stable IDs describe the sampling design, not the required procedure.
- Goodness-of-fit calculations pool according to expected counts, retain complete tails, subtract fitted parameters from degrees of freedom, and require every final expected count to be at least five. Contingency-table degrees of freedom use the final pooled table. No Yates correction is applied.
- Wilcoxon exercises state the symmetry assumption used in this syllabus and the same-shape/spread condition for a location interpretation. Sign tests do not require symmetry. Exact ranks contain no ties or zero differences. Continuity corrections match the selected normal tail.
- No answer-derived normal-probability reference rows are placed in the givens. Fixed references and the independent standard-normal lookup supply the required tools.

## Independent validation

Run: `node --test tests/emergent-further.test.cjs`. The suite contains **151 tests**: one for each named variant plus curriculum mapping, special-distribution density/reference and exact-input regression tests. Each variant is checked at three demand levels using eight seeded streams and both lower/upper generator endpoints: **4440 generated instances** in the mathematical-invariant tests.

The checks reconstruct the mathematical constraints from parameters, using helpers independent of the production implementations:

- Polynomial evaluation at every transformed root; symmetric sums; matrix multiplication, determinant expansion, elimination ranks, eigenpairs, characteristic identities and repeated powers.
- Plane membership and normal products, common-perpendicular orthogonality, area/angle identities, exact finite summation and induction checkpoints.
- Independent quadrature for integrals, lengths, surfaces, PDF masses/moments and PGF probability expansions; finite-difference rates and differential-equation residuals plus initial conditions.
- Projectile equations, force and moment balances, gravitational/elastic energy, momentum, restitution, unchanged tangential components and signed impulse.
- Recomputed unbiased/pooled sample variances, standard errors, confidence intervals, rejection tails, expected counts and degrees of freedom. Small sign and rank references are enumerated independently; the model densities are checked against integer/half-integer gamma formulas and their supplied critical-tail areas.

A separate peer audit checked Further Pure 2 reductions, inverse branches, geometric integral factors and ODE formulas. Independent RK4 integration of 198 generated initial-value problems across the eleven ODE variants agreed with the closed solutions to a maximum relative discrepancy of approximately 1.5×10⁻¹². The audit prompted the exact-input and coefficient-convention repairs above.

## Coverage limits and evidence

No official section or declared objective group is absent from practice. The families cover the objective types through bounded, parameterised exercises; they are not an exhaustive bank of every possible exam question or cross-topic combination. A player must practise multiple variants to encounter a section’s full breadth.

Proof validity, complete symbolic solutions, freehand sketches and contextual explanations remain written review. Their numeric checks establish supporting values, not the validity of an argument. Syllabus-wide exposure, a successful exercise and independent competence are distinct records; this pack does not certify a qualification or guarantee examination readiness.

The rank-test boundary restrictions intentionally match the stated syllabus scope; tied-rank corrections and zero-difference conventions are not practised. Models implement the stated idealisations. The general renderer is a mathematical exploration display, not a 3D rigid-body simulator.
