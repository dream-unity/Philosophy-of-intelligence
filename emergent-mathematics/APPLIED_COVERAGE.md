# Ordinary Applied Mathematics coverage audit

Checked against the [Cambridge International AS & A Level Mathematics 9709 syllabus for 2026–2027](https://www.cambridgeinternational.org/Images/697427-2026-2027-syllabus.pdf), sections 4–6. This pack adds 15 section families and 79 named reasoning variants alongside the original applied content. Each variant declares only the objectives that its question actually exercises.

## Practice supplied

| Section | Variants | Substantive practice |
| --- | ---: | --- |
| 4.1 Forces and equilibrium | 5 | Force diagrams, components and resultants; two-cable equilibrium; limiting versus actual friction; inclined contact; angled pulling and normal reaction; third-law pairs. |
| 4.2 Straight-line kinematics | 6 | Constant acceleration; reversal, distance and displacement; piecewise velocity graphs; variable-acceleration integration with initial conditions; displacement differentiation; interacting journeys. |
| 4.3 Momentum | 2 | Signed direct-impact momentum with separate motion; joined bodies and reverse reconstruction; kinetic-energy loss. Generated impacts conserve momentum and do not gain kinetic energy. |
| 4.4 Newton’s laws | 4 | Friction direction on inclines; connected rough-table and hanging particles; tension and rigid-bar compression; vertical acceleration, contact forces, mass and weight. |
| 4.5 Work, energy and power | 5 | Work at an angle; smooth curved descent; frictional stopping; instantaneous hill power and acceleration; average power with both potential- and kinetic-energy changes. |
| 5.1 Representation and summaries | 6 | Raw-data box plots; unequal-width histograms and grouped estimates; cumulative interpolation; coding; combined summaries; back-to-back stem-and-leaf comparison. |
| 5.2 Permutations and combinations | 6 | Ordered roles; restricted selections; repeated objects; adjacency and separation; labelled rows and seats. |
| 5.3 Probability | 4 | Equiprobable outcome enumeration; unions and event relationships; independence versus mutual exclusion; reverse tree conditioning; selection without replacement. |
| 5.4 Discrete random variables | 6 | Normalising a finite distribution; distribution of a maximum; expectation and variance; cumulative binomial and parameter recovery; geometric first success and conditional waiting. |
| 5.5 Normal distributions | 4 | Interval areas; inverse percentiles; recovering mean and standard deviation from quantiles; continuity-corrected binomial approximation. |
| 6.1 Poisson distribution | 4 | Rate and observation-window scaling; point and cumulative probabilities; conditional counts; moments; rare-binomial and large-Poisson approximations. |
| 6.2 Linear combinations | 5 | Affine moments; independent normal sums and differences; repeated copies versus independent observations; independent Poisson sums; explicit dependence invalidating variance addition. |
| 6.3 Continuous random variables | 4 | Density normalisation and moments; interval versus point probability; percentiles from area; unbounded support and improper integrals. |
| 6.4 Sampling and estimation | 9 | Random-number sampling; selection bias; unbiased mean and variance estimates; exact normal sample means and CLT; mean intervals with known or estimated variance; proportion intervals; required sample size. |
| 6.5 Hypothesis tests | 9 | Exact binomial/Poisson tests; normal approximations with correct continuity corrections; known-variance and large-sample mean tests; lower, upper and two-sided alternatives; critical regions, actual size, Type I/II errors and power. |

## Mathematical and assessment safeguards

Parameters, signs, model conditions and conventions are stated in the scenario. Probability answers use four decimal places; normal reference probabilities use six. The normal reference table is fixed across questions: it contains no rows inserted from a problem’s derived scores. Other normal areas and quantiles use the separate blank-input lookup control. Hypothesis-test conclusions distinguish evidence against the null from proof that a hypothesis is true. Exact discrete critical regions may have actual size below the nominal significance level.

Numeric answers and dependency order are automatically checked. All 38 variants with a substantive written rubric carry `assessment: 'written'`: 8 Mechanics, 9 Statistics 1 and 21 Statistics 2. In independent mode, successful numerical checks on these tasks produce a written-work outcome requiring review, rather than clean independent numerical evidence for their conceptual objectives. The remaining 41 purely computational variants keep numerical assessment. Force diagrams, statistical drawings, suitability of a model, written comparisons, sampling arguments, confidence-interval interpretations and contextual test conclusions require written work assessed against the supplied rubric. A numeric success does not certify those written skills. Graphs and probability scans represent mathematical relationships directly; abstract statistics is not presented as a fictitious physical mechanism.

The syllabus does not require impulse, coefficient of restitution, or explicit cumulative-distribution-function knowledge in these ordinary applied sections. This pack does not impose them as ordinary prerequisites. It uses accumulated probability area where required for integration and percentiles. Independence conditions are explicit; arbitrary covariance calculations are not claimed as ordinary syllabus coverage.

## Validation and limits

`tests/emergent-applied.test.cjs` checks every named variant over 18 deterministic seeds, cycling all three number levels: 1,422 independently checked problems. Its 84 tests include force and energy balances, enumeration of arrangements and outcomes, Bernoulli convolution, log-factorial Poisson probabilities, independent numerical normal/density integration, exact critical-region boundaries, objective mapping, both test decisions in all tail directions, written-versus-numerical assessment classifications, and a regression check that normal reference rows never depend on a generated question. Scene domains and probability-bar bounds are checked as well.

All objectives declared by the 15 mapped sections have explicit variant practice. Parameterised families do not exhaust every possible exam question, and gameplay cannot establish a predicted grade or replace timed written papers. The ordinary A-level route selection remains separate: a learner need not study both Mechanics and Statistics 2 for a single valid route. This audit concerns the applied pack; course navigation, progress recording, browser integration and publication are verified by the main release workflow.
