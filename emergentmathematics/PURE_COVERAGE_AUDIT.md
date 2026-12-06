# Ordinary Pure Mathematics coverage audit

## Reference and scope

[Cambridge International Mathematics 9709, 2026–2027 syllabus](https://www.cambridgeinternational.org/Images/697427-2026-2027-syllabus.pdf), printed pages 19–30. The pack implements Pure Mathematics 1 (sections 1.1–1.8), Pure Mathematics 3 (3.1–3.9), and the distinct AS-only Pure Mathematics 2 route (2.1–2.6). P2 reuses only methods that its syllabus includes. It has its own trapezium-rule variants; arctangent calculus, partial fractions, integration by parts, general substitution, spatial vectors, differential equations and complex numbers are not silently added to P2.

## Implemented practice

- 23 explicit sections and 100 practice objectives, independently mapped to live named variants below.
- 28 new families and 135 distinct reasoning variants, in addition to the original game content.
- P1 has 50 new variants. P3 has 83. P2 has 42, comprising 40 shared variants and two P2-only trapezium variants. Shared variants are counted once in the total of 135.
- Every variant supplies a changing mathematical model, worked reasoning with dependencies, a symbolic misconception card, numerical checkpoints and reproducible parameters.
- 48 variants require written review of a proof, exact symbolic work, domain, classification, interpretation or method. Their numerical checkpoints do not certify the written work.

## Validation and practical limits

`node --test tests/emergent-pure.test.cjs` passes 142 tests. The 135 variant tests each exercise 24 deterministic seeds plus both generator boundaries, giving 3,510 generated tasks. Verification uses original-equation residuals, polynomial reconstruction, independent quadrature, finite-difference derivatives, independently enumerated trigonometric crossings, spatial constraints, complex multiplication and differential-equation substitution. Additional regressions cover P2 routing, objective mappings, deterministic generation, restricted inverse domains/scales, labelled spatial projections and an iteration that must actually fail to converge.

Each row below identifies an implemented practice demand, not evidence that a learner has mastered it. The objective wording groups and paraphrases the official requirements; it is not a replacement syllabus. No audited ordinary Pure section is absent. Full written proofs, exact symbolic derivations and independently drawn sketches remain work for review; a numerical answer cannot establish those skills. The bank is not an exhaustive set of possible examination questions or a claim about a different examination board. Coefficient ranges currently remain the same across the three numeric-demand settings in this extension; the variants themselves supply the differences in mathematical reasoning.

Three-dimensional line tasks use explicitly labelled xy projections and test the full three-coordinate descriptions. They do not claim a crossing in the projected picture proves a spatial intersection. Graphs with excluded inputs preserve those exclusions. Inverse-reflection illustrations use matching axis extents.

## Objective-to-practice map

### 1.1 Quadratics (P1)

Reference: printed pages 19–22.

| Practice objective | Named variants that exercise it | Assessment |
| --- | --- | --- |
| 9709-1.1-square: Rebuild a quadratic around its turning point. | `m-quadratic-reconstruction/complete_square` | numerical checkpoint plus written review |
| 9709-1.1-discriminant: Connect root count with the discriminant. | `m-quadratic-reconstruction/discriminant`; `m-quadratic-reconstruction/tangency_parameter` | numerical/operation checks |
| 9709-1.1-solve: Find roots and intervals satisfying a quadratic condition. | `m-quadratic-reconstruction/quadratic_formula`; `m-quadratic-reconstruction/quadratic_inequality`; `m-quadratic-reconstruction/hidden_quadratic` | numerical/operation checks; numerical checkpoint plus written review |
| 9709-1.1-simultaneous: Intersect a linear and a quadratic constraint. | `m-quadratic-reconstruction/line_quadratic_system`; `m-quadratic-reconstruction/tangency_parameter` | numerical/operation checks |
| 9709-1.1-substitute: Recognise a quadratic hidden inside another expression. | `m-quadratic-reconstruction/hidden_quadratic` | numerical/operation checks |

### 1.2 Functions (P1)

Reference: printed pages 19–22.

| Practice objective | Named variants that exercise it | Assessment |
| --- | --- | --- |
| 9709-1.2-domain: Track admissible inputs and resulting outputs. | `m-function-maps/restricted_inverse`; `m-function-maps/composition_domain`; `m-function-maps/interval_range` | numerical checkpoint plus written review; numerical/operation checks |
| 9709-1.2-composition: Check and evaluate a composition. | `m-function-maps/composition_domain` | numerical/operation checks |
| 9709-1.2-inverse: Restrict a function and reverse its action. | `m-function-maps/restricted_inverse`; `m-function-maps/linear_inverse`; `m-function-maps/interval_range` | numerical checkpoint plus written review; numerical/operation checks |
| 9709-1.2-reflection: Connect an inverse graph with reflection in y = x. | `m-function-maps/restricted_inverse`; `m-function-maps/linear_inverse` | numerical checkpoint plus written review; numerical/operation checks |
| 9709-1.2-transform: Translate, reflect and stretch a graph. | `m-function-maps/transformed_point` | numerical checkpoint plus written review |

### 1.3 Coordinate geometry (P1)

Reference: printed pages 19–22.

| Practice objective | Named variants that exercise it | Assessment |
| --- | --- | --- |
| 9709-1.3-line: Construct and interpret line equations. | `m-coordinate-models/two_point_line`; `m-coordinate-models/perpendicular_bisector`; `m-coordinate-models/circle_tangent` | numerical/operation checks |
| 9709-1.3-distance: Use gradients, distances and midpoints. | `m-coordinate-models/two_point_line`; `m-coordinate-models/perpendicular_bisector` | numerical/operation checks |
| 9709-1.3-circle: Recover the centre and radius of a circle. | `m-coordinate-models/circle_reconstruction`; `m-coordinate-models/circle_tangent`; `m-coordinate-models/line_circle`; `m-coordinate-models/diameter_circle` | numerical/operation checks; numerical checkpoint plus written review |
| 9709-1.3-intersection: Solve line–circle intersections and tangency conditions. | `m-coordinate-models/circle_tangent`; `m-coordinate-models/line_circle` | numerical/operation checks |
| 9709-1.3-geometry: Use a radius, tangent or diameter in a geometric argument. | `m-coordinate-models/perpendicular_bisector`; `m-coordinate-models/circle_tangent`; `m-coordinate-models/diameter_circle` | numerical/operation checks; numerical checkpoint plus written review |

### 1.4 Circular measure (P1)

Reference: printed pages 19–22.

| Practice objective | Named variants that exercise it | Assessment |
| --- | --- | --- |
| 9709-1.4-radians: Move between degrees, radians and rotations. | `m-circular-connections/arc_and_angle` | numerical/operation checks |
| 9709-1.4-arc: Relate radius, angle and arc length. | `m-circular-connections/arc_and_angle`; `m-circular-connections/segment_area`; `m-circular-connections/sector_inverse` | numerical/operation checks |
| 9709-1.4-area: Combine sector and triangle areas. | `m-circular-connections/segment_area`; `m-circular-connections/sector_inverse` | numerical/operation checks |

### 1.5 Trigonometry (P1)

Reference: printed pages 19–22.

| Practice objective | Named variants that exercise it | Assessment |
| --- | --- | --- |
| 9709-1.5-graphs: Read amplitude, period and asymptotes from a trig graph. | `m-trig-foundations/cosine_solutions`; `m-trig-foundations/tangent_solutions`; `m-trig-foundations/wave_features` | numerical/operation checks |
| 9709-1.5-exact: Use exact ratios and quadrant signs. | `m-trig-foundations/exact_quadrants`; `m-trig-foundations/principal_inverse` | numerical checkpoint plus written review; numerical/operation checks |
| 9709-1.5-inverse: Interpret principal inverse-trig values. | `m-trig-foundations/tangent_solutions`; `m-trig-foundations/principal_inverse` | numerical/operation checks |
| 9709-1.5-identities: Use the basic sine, cosine and tangent identities. | `m-trig-foundations/exact_quadrants`; `m-trig-foundations/quadratic_trig`; `m-trig-foundations/identity_argument` | numerical checkpoint plus written review; numerical/operation checks |
| 9709-1.5-solutions: Find every solution in a specified interval. | `m-trig-foundations/cosine_solutions`; `m-trig-foundations/tangent_solutions`; `m-trig-foundations/quadratic_trig` | numerical/operation checks |

### 1.6 Series (P1)

Reference: printed pages 19–22.

| Practice objective | Named variants that exercise it | Assessment |
| --- | --- | --- |
| 9709-1.6-binomial: Extract terms from a finite binomial expansion. | `m-series-reconstruction/binomial_coefficient` | numerical/operation checks |
| 9709-1.6-progressions: Recognise and reconstruct arithmetic or geometric sequences. | `m-series-reconstruction/arithmetic_triple`; `m-series-reconstruction/geometric_triple`; `m-series-reconstruction/recover_arithmetic`; `m-series-reconstruction/geometric_finite`; `m-series-reconstruction/geometric_recovery` | numerical/operation checks |
| 9709-1.6-finite: Find a specified term or finite sum. | `m-series-reconstruction/recover_arithmetic`; `m-series-reconstruction/geometric_finite`; `m-series-reconstruction/geometric_recovery`; `m-series-reconstruction/infinite_condition` | numerical/operation checks |
| 9709-1.6-infinite: Check convergence before using an infinite sum. | `m-series-reconstruction/infinite_condition` | numerical/operation checks |

### 1.7 Differentiation (P1)

Reference: printed pages 19–22.

| Practice objective | Named variants that exercise it | Assessment |
| --- | --- | --- |
| 9709-1.7-limit: Follow chord slopes towards a tangent slope. | `m-derivative-foundations/chord_limit` | numerical/operation checks |
| 9709-1.7-rules: Differentiate rational powers and compositions. | `m-derivative-foundations/rational_power`; `m-derivative-foundations/composed_rate`; `m-derivative-foundations/tangent_normal`; `m-derivative-foundations/stationary_cubic` | numerical/operation checks; numerical checkpoint plus written review |
| 9709-1.7-tangents: Use derivatives for tangents, normals and changing rates. | `m-derivative-foundations/chord_limit`; `m-derivative-foundations/composed_rate`; `m-derivative-foundations/tangent_normal` | numerical/operation checks |
| 9709-1.7-stationary: Classify stationary points and monotonic intervals. | `m-derivative-foundations/stationary_cubic`; `m-derivative-foundations/open_box_optimisation` | numerical checkpoint plus written review |
| 9709-1.7-optimise: Optimise a quantity within its model domain. | `m-derivative-foundations/open_box_optimisation` | numerical checkpoint plus written review |

### 1.8 Integration (P1)

Reference: printed pages 19–22.

| Practice objective | Named variants that exercise it | Assessment |
| --- | --- | --- |
| 9709-1.8-powers: Integrate rational powers and linear substitutions. | `m-integral-foundations/recover_curve`; `m-integral-foundations/linear_power_integral`; `m-integral-foundations/improper_endpoint`; `m-integral-foundations/improper_infinity` | numerical/operation checks; numerical checkpoint plus written review |
| 9709-1.8-constant: Recover a curve from its gradient and a point. | `m-integral-foundations/recover_curve` | numerical/operation checks |
| 9709-1.8-definite: Evaluate definite integrals, including finite improper cases. | `m-integral-foundations/two_curved_boundaries`; `m-integral-foundations/linear_power_integral`; `m-integral-foundations/improper_endpoint`; `m-integral-foundations/improper_infinity`; `m-integral-foundations/between_curves`; `m-integral-foundations/signed_area`; `m-integral-foundations/washer_x`; `m-integral-foundations/revolution_y` | numerical checkpoint plus written review; numerical/operation checks |
| 9709-1.8-area: Measure a region using signed integrals. | `m-integral-foundations/two_curved_boundaries`; `m-integral-foundations/between_curves`; `m-integral-foundations/signed_area` | numerical checkpoint plus written review; numerical/operation checks |
| 9709-1.8-volume: Build a solid of revolution about either axis. | `m-integral-foundations/washer_x`; `m-integral-foundations/revolution_y` | numerical/operation checks |

### 2.1 Algebra (P2)

Reference: printed pages 23–25.

| Practice objective | Named variants that exercise it | Assessment |
| --- | --- | --- |
| 9709-2.1-modulus: Solve absolute-value conditions with their sign cases. | `m-modulus-conditions/equal_moduli`; `m-modulus-conditions/bounded_modulus`; `m-modulus-conditions/linear_vs_modulus` | numerical/operation checks; numerical checkpoint plus written review |
| 9709-2.1-division: Reconstruct polynomial quotients and remainders. | `m-polynomial-structure/nonmonic_division`; `m-polynomial-structure/quadratic_division`; `m-polynomial-structure/cubic_factor_roots` | numerical/operation checks |
| 9709-2.1-factor: Use roots and remainders to determine coefficients. | `m-polynomial-structure/nonmonic_division`; `m-polynomial-structure/coefficient_from_factor`; `m-polynomial-structure/cubic_factor_roots` | numerical/operation checks |

### 2.2 Logarithmic and exponential functions (P2)

Reference: printed pages 23–25.

| Practice objective | Named variants that exercise it | Assessment |
| --- | --- | --- |
| 9709-2.2-laws: Translate between indices and logarithms. | `m-logarithmic-models/logarithmic_equation`; `m-logarithmic-models/exponential_equation`; `m-logarithmic-models/power_linearisation`; `m-logarithmic-models/inverse_exponential` | numerical checkpoint plus written review; numerical/operation checks |
| 9709-2.2-inverse: Relate exponential and logarithmic inverse graphs. | `m-logarithmic-models/inverse_exponential` | numerical checkpoint plus written review |
| 9709-2.2-solve: Solve exponential equations and inequalities. | `m-logarithmic-models/logarithmic_equation`; `m-logarithmic-models/exponential_equation`; `m-logarithmic-models/exponential_inequality` | numerical checkpoint plus written review; numerical/operation checks |
| 9709-2.2-linearise: Extract parameters from a logarithmic straight line. | `m-logarithmic-models/power_linearisation`; `m-logarithmic-models/exponential_linearisation` | numerical/operation checks |

### 2.3 Trigonometry (P2)

Reference: printed pages 23–25.

| Practice objective | Named variants that exercise it | Assessment |
| --- | --- | --- |
| 9709-2.3-reciprocal: Use reciprocal trig functions and their domains. | `m-advanced-trigonometry/reciprocal_ratios`; `m-advanced-trigonometry/reciprocal_identity` | numerical checkpoint plus written review |
| 9709-2.3-compound: Use compound-angle and double-angle formulae. | `m-advanced-trigonometry/double_angle_ratios`; `m-advanced-trigonometry/compound_exact`; `m-advanced-trigonometry/double_angle_condition`; `m-advanced-trigonometry/phase_amplitude` | numerical checkpoint plus written review; numerical/operation checks |
| 9709-2.3-phase: Combine sine and cosine into a phase-shifted wave. | `m-advanced-trigonometry/phase_amplitude`; `m-advanced-trigonometry/phase_equation` | numerical/operation checks |
| 9709-2.3-identities: Choose identities to prove or simplify a relation. | `m-advanced-trigonometry/double_angle_ratios`; `m-advanced-trigonometry/compound_exact`; `m-advanced-trigonometry/reciprocal_identity` | numerical checkpoint plus written review |
| 9709-2.3-solutions: Solve trig conditions with all interval branches. | `m-advanced-trigonometry/double_angle_condition`; `m-advanced-trigonometry/phase_equation` | numerical/operation checks |

### 2.4 Differentiation (P2)

Reference: printed pages 23–25.

| Practice objective | Named variants that exercise it | Assessment |
| --- | --- | --- |
| 9709-2.4-elementary: Differentiate exponential, logarithmic and trig functions. | `m-elementary-derivatives/exponential`; `m-elementary-derivatives/logarithm`; `m-elementary-derivatives/sine`; `m-elementary-derivatives/cosine`; `m-elementary-derivatives/tangent`; `m-calculus-rules/nested_product`; `m-calculus-rules/product_rule` | numerical checkpoint plus written review; numerical/operation checks |
| 9709-2.4-product: Combine the product, quotient and chain rules. | `m-calculus-rules/nested_product`; `m-calculus-rules/product_rule`; `m-calculus-rules/quotient_rule`; `m-calculus-rules/implicit_curve` | numerical checkpoint plus written review; numerical/operation checks |
| 9709-2.4-implicit: Find a slope from an implicit relation. | `m-calculus-rules/implicit_curve` | numerical/operation checks |
| 9709-2.4-parametric: Find tangents and normals from a parameterised path. | `m-calculus-rules/parametric_path` | numerical/operation checks |

### 2.5 Integration (P2)

Reference: printed pages 23–25.

| Practice objective | Named variants that exercise it | Assessment |
| --- | --- | --- |
| 9709-2.5-elementary: Reverse exponential, logarithmic and trigonometric derivatives with linear arguments. | `m-elementary-integrals/exponential`; `m-elementary-integrals/logarithmic`; `m-elementary-integrals/sine`; `m-elementary-integrals/cosine`; `m-elementary-integrals/secant_squared` | numerical checkpoint plus written review |
| 9709-2.5-trig: Rewrite powers using trigonometric identities. | `m-trig-integrals/sine_squared`; `m-trig-integrals/cosine_squared` | numerical/operation checks |
| 9709-2.5-trapezium: Estimate an integral with trapezia and interpret the error direction. | `m-trapezium-estimates/convex_estimate`; `m-trapezium-estimates/concave_estimate` | numerical checkpoint plus written review |

### 2.6 Numerical solution of equations (P2)

Reference: printed pages 23–25.

| Practice objective | Named variants that exercise it | Assessment |
| --- | --- | --- |
| 9709-2.6-bracket: Locate a root using a graph and a sign change. | `m-numerical-reasoning/sign_bracket`; `m-numerical-reasoning/convergent_rearrangement` | numerical/operation checks |
| 9709-2.6-iterate: Connect a recurrence to its equation and control accuracy. | `m-numerical-reasoning/sign_bracket`; `m-numerical-reasoning/convergent_rearrangement`; `m-numerical-reasoning/divergent_rearrangement` | numerical/operation checks; numerical checkpoint plus written review |
| 9709-2.6-failure: Recognise an iteration that does not converge. | `m-numerical-reasoning/divergent_rearrangement` | numerical checkpoint plus written review |

### 3.1 Algebra (P3)

Reference: printed pages 26–30.

| Practice objective | Named variants that exercise it | Assessment |
| --- | --- | --- |
| 9709-3.1-modulus: Solve absolute-value conditions with their sign cases. | `m-modulus-conditions/equal_moduli`; `m-modulus-conditions/bounded_modulus`; `m-modulus-conditions/linear_vs_modulus` | numerical/operation checks; numerical checkpoint plus written review |
| 9709-3.1-division: Reconstruct polynomial quotients and remainders. | `m-polynomial-structure/nonmonic_division`; `m-polynomial-structure/quadratic_division`; `m-polynomial-structure/cubic_factor_roots` | numerical/operation checks |
| 9709-3.1-factor: Use roots and remainders to determine coefficients. | `m-polynomial-structure/nonmonic_division`; `m-polynomial-structure/coefficient_from_factor`; `m-polynomial-structure/cubic_factor_roots` | numerical/operation checks |
| 9709-3.1-partial: Resolve distinct, repeated and quadratic denominator factors. | `m-partial-fractions/three_distinct`; `m-partial-fractions/repeated_factor`; `m-partial-fractions/irreducible_quadratic`; `m-partial-fractions/equal_degrees` | numerical/operation checks |
| 9709-3.1-binomial: Expand a rational power and specify its validity interval. | `m-rational-binomial/expansion_coefficients`; `m-rational-binomial/scaled_reciprocal` | numerical checkpoint plus written review; numerical/operation checks |

### 3.2 Logarithmic and exponential functions (P3)

Reference: printed pages 26–30.

| Practice objective | Named variants that exercise it | Assessment |
| --- | --- | --- |
| 9709-3.2-laws: Translate between indices and logarithms. | `m-logarithmic-models/logarithmic_equation`; `m-logarithmic-models/exponential_equation`; `m-logarithmic-models/power_linearisation`; `m-logarithmic-models/inverse_exponential` | numerical checkpoint plus written review; numerical/operation checks |
| 9709-3.2-inverse: Relate exponential and logarithmic inverse graphs. | `m-logarithmic-models/inverse_exponential` | numerical checkpoint plus written review |
| 9709-3.2-solve: Solve exponential equations and inequalities. | `m-logarithmic-models/logarithmic_equation`; `m-logarithmic-models/exponential_equation`; `m-logarithmic-models/exponential_inequality` | numerical checkpoint plus written review; numerical/operation checks |
| 9709-3.2-linearise: Extract parameters from a logarithmic straight line. | `m-logarithmic-models/power_linearisation`; `m-logarithmic-models/exponential_linearisation` | numerical/operation checks |

### 3.3 Trigonometry (P3)

Reference: printed pages 26–30.

| Practice objective | Named variants that exercise it | Assessment |
| --- | --- | --- |
| 9709-3.3-reciprocal: Use reciprocal trig functions and their domains. | `m-advanced-trigonometry/reciprocal_ratios`; `m-advanced-trigonometry/reciprocal_identity` | numerical checkpoint plus written review |
| 9709-3.3-compound: Use compound-angle and double-angle formulae. | `m-advanced-trigonometry/double_angle_ratios`; `m-advanced-trigonometry/compound_exact`; `m-advanced-trigonometry/double_angle_condition`; `m-advanced-trigonometry/phase_amplitude` | numerical checkpoint plus written review; numerical/operation checks |
| 9709-3.3-phase: Combine sine and cosine into a phase-shifted wave. | `m-advanced-trigonometry/phase_amplitude`; `m-advanced-trigonometry/phase_equation` | numerical/operation checks |
| 9709-3.3-identities: Choose identities to prove or simplify a relation. | `m-advanced-trigonometry/double_angle_ratios`; `m-advanced-trigonometry/compound_exact`; `m-advanced-trigonometry/reciprocal_identity` | numerical checkpoint plus written review |
| 9709-3.3-solutions: Solve trig conditions with all interval branches. | `m-advanced-trigonometry/double_angle_condition`; `m-advanced-trigonometry/phase_equation` | numerical/operation checks |

### 3.4 Differentiation (P3)

Reference: printed pages 26–30.

| Practice objective | Named variants that exercise it | Assessment |
| --- | --- | --- |
| 9709-3.4-elementary: Differentiate exponential, logarithmic and trig functions. | `m-elementary-derivatives/exponential`; `m-elementary-derivatives/logarithm`; `m-elementary-derivatives/sine`; `m-elementary-derivatives/cosine`; `m-elementary-derivatives/tangent`; `m-calculus-rules/nested_product`; `m-calculus-rules/product_rule` | numerical checkpoint plus written review; numerical/operation checks |
| 9709-3.4-arctan: Differentiate inverse tangent and its compositions. | `m-inverse-tangent-derivative/arctangent_composite` | numerical/operation checks |
| 9709-3.4-product: Combine the product, quotient and chain rules. | `m-calculus-rules/nested_product`; `m-calculus-rules/product_rule`; `m-calculus-rules/quotient_rule`; `m-calculus-rules/implicit_curve` | numerical checkpoint plus written review; numerical/operation checks |
| 9709-3.4-implicit: Find a slope from an implicit relation. | `m-calculus-rules/implicit_curve` | numerical/operation checks |
| 9709-3.4-parametric: Find tangents and normals from a parameterised path. | `m-calculus-rules/parametric_path` | numerical/operation checks |

### 3.5 Integration (P3)

Reference: printed pages 26–30.

| Practice objective | Named variants that exercise it | Assessment |
| --- | --- | --- |
| 9709-3.5-elementary: Reverse exponential, logarithmic, trig and arctangent derivatives. | `m-elementary-integrals/exponential`; `m-elementary-integrals/logarithmic`; `m-elementary-integrals/sine`; `m-elementary-integrals/cosine`; `m-elementary-integrals/secant_squared`; `m-arctangent-integrals/inverse_tangent` | numerical checkpoint plus written review; numerical/operation checks |
| 9709-3.5-trig: Rewrite powers using trigonometric identities. | `m-trig-integrals/sine_squared`; `m-trig-integrals/cosine_squared` | numerical/operation checks |
| 9709-3.5-partial: Integrate after resolving partial fractions. | `m-partial-fraction-integrals/distinct_linear`; `m-partial-fraction-integrals/repeated_linear`; `m-partial-fraction-integrals/quadratic_factor` | numerical/operation checks |
| 9709-3.5-logderivative: Recognise a logarithmic derivative. | `m-integration-techniques/log_derivative`; `m-integration-techniques/tangent_log` | numerical/operation checks |
| 9709-3.5-parts: Choose and repeat integration by parts when useful. | `m-integration-techniques/parts_exponential`; `m-integration-techniques/parts_logarithm`; `m-integration-techniques/repeated_parts` | numerical/operation checks |
| 9709-3.5-substitution: Transform the integrand, differential and limits together. | `m-integration-techniques/substitution_trig`; `m-integration-techniques/substitution_root` | numerical/operation checks |

### 3.6 Numerical solution of equations (P3)

Reference: printed pages 26–30.

| Practice objective | Named variants that exercise it | Assessment |
| --- | --- | --- |
| 9709-3.6-bracket: Locate a root using a graph and a sign change. | `m-numerical-reasoning/sign_bracket`; `m-numerical-reasoning/convergent_rearrangement` | numerical/operation checks |
| 9709-3.6-iterate: Connect a recurrence to its equation and control accuracy. | `m-numerical-reasoning/sign_bracket`; `m-numerical-reasoning/convergent_rearrangement`; `m-numerical-reasoning/divergent_rearrangement` | numerical/operation checks; numerical checkpoint plus written review |
| 9709-3.6-failure: Recognise an iteration that does not converge. | `m-numerical-reasoning/divergent_rearrangement` | numerical checkpoint plus written review |

### 3.7 Vectors (P3)

Reference: printed pages 26–30.

| Practice objective | Named variants that exercise it | Assessment |
| --- | --- | --- |
| 9709-3.7-operations: Combine position, displacement, midpoint and unit vectors. | `m-spatial-vectors/parallelogram_notation`; `m-spatial-vectors/midpoint_and_displacement`; `m-spatial-vectors/unit_direction`; `m-spatial-vectors/line_from_points` | numerical/operation checks; numerical checkpoint plus written review |
| 9709-3.7-line: Construct a line in three-dimensional space. | `m-spatial-vectors/angle_between_lines`; `m-spatial-vectors/line_from_points`; `m-spatial-vectors/spatial_intersection`; `m-spatial-vectors/perpendicular_foot` | numerical/operation checks; numerical checkpoint plus written review |
| 9709-3.7-relations: Distinguish parallel, intersecting and skew lines. | `m-spatial-vectors/spatial_intersection`; `m-spatial-vectors/skew_lines`; `m-spatial-vectors/distinct_parallel` | numerical/operation checks; numerical checkpoint plus written review |
| 9709-3.7-scalar: Use a scalar product for angles and perpendicularity. | `m-spatial-vectors/angle_between_lines`; `m-spatial-vectors/scalar_product_angle`; `m-spatial-vectors/perpendicular_foot` | numerical/operation checks |

### 3.8 Differential equations (P3)

Reference: printed pages 26–30.

| Practice objective | Named variants that exercise it | Assessment |
| --- | --- | --- |
| 9709-3.8-model: Translate a proportional rate and calibrate its constant. | `m-separable-models/proportional_growth`; `m-separable-models/logistic_model` | numerical checkpoint plus written review |
| 9709-3.8-separate: Separate variables and integrate a first-order equation. | `m-separable-models/proportional_growth`; `m-separable-models/separable_power`; `m-separable-models/logistic_model`; `m-separable-models/trigonometric_rate` | numerical checkpoint plus written review |
| 9709-3.8-initial: Apply an initial condition to select a solution. | `m-separable-models/proportional_growth`; `m-separable-models/separable_power`; `m-separable-models/logistic_model`; `m-separable-models/trigonometric_rate` | numerical checkpoint plus written review |
| 9709-3.8-interpret: Interpret the solution and its permitted domain. | `m-separable-models/proportional_growth`; `m-separable-models/separable_power`; `m-separable-models/logistic_model`; `m-separable-models/trigonometric_rate` | numerical checkpoint plus written review |

### 3.9 Complex numbers (P3)

Reference: printed pages 26–30.

| Practice objective | Named variants that exercise it | Assessment |
| --- | --- | --- |
| 9709-3.9-cartesian: Calculate with real and imaginary components and conjugates. | `m-complex-calculations/cartesian_equations`; `m-complex-calculations/conjugate_division`; `m-complex-calculations/modulus_argument`; `m-complex-calculations/square_roots` | numerical/operation checks |
| 9709-3.9-polar: Translate between Cartesian and polar descriptions. | `m-complex-calculations/modulus_argument`; `m-complex-calculations/polar_product`; `m-complex-calculations/polar_quotient` | numerical/operation checks |
| 9709-3.9-roots: Find square roots and use conjugate pairs in real polynomials. | `m-complex-calculations/square_roots`; `m-complex-calculations/conjugate_polynomial` | numerical/operation checks |
| 9709-3.9-geometry: Interpret complex arithmetic on the Argand plane. | `m-complex-calculations/modulus_argument`; `m-complex-calculations/polar_product`; `m-complex-calculations/polar_quotient`; `m-complex-loci/circle_region`; `m-complex-loci/equal_distance`; `m-complex-loci/argument_ray`; `m-complex-loci/conjugate_translation` | numerical/operation checks; numerical checkpoint plus written review |
| 9709-3.9-loci: Describe distance and argument loci, including exclusions. | `m-complex-loci/circle_region`; `m-complex-loci/equal_distance`; `m-complex-loci/argument_ray` | numerical checkpoint plus written review |
