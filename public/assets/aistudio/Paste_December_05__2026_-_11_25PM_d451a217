Worked for 11m 36s

Emergent Mathematics

Designing a game that develops mathematical understanding, intuition and independent thought

We are designing Emergent Mathematics to help a learner observe a changing relationship, understand how mathematics describes it, reconstruct a valid explanation, and gradually become able to produce that explanation independently.

Its central experience remains simple:

Observe → Construct → Understand.

Its long-term purpose is more ambitious: mathematical relationships should become increasingly available to the learner as things they can recognise, generate, transform, question and explain—in a problem, on paper, and within their own thinking.

That brings together your original moving-scenario idea, the jumbled mathematical operations, rigorous A-level preparation, the optional Further Mathematics expansion, your interest in mathematical streaming or Wave Psiduction, and the lessons from your other games.

The complete document also includes an appendix enumerating all 247 implemented practice objectives and their mapped question types:




---

1. What we are designing the training to accomplish

Mathematical knowledge with meaning

We want the learner to understand what a quantity represents before manipulating its symbol.

Height, velocity and acceleration describe different aspects of one motion. Probability, probability density and observed frequency also describe different things. A mathematically fluent learner must keep those meanings distinct while understanding their connections.

Accordingly, each scenario should establish:

- What the quantities represent.
- Their units and permitted values.
- Which relationships connect them.
- Which assumptions make the model applicable.
- What the learner is trying to determine.

The mathematical operations then explain something identifiable within the scenario.

Relational understanding

We train attention to what depends on what.

If a radius changes, circumference and area change differently. If a force changes, acceleration may change; position depends on how that acceleration acts over time. If new information changes the relevant sample space, a conditional probability can change.

The player should learn to follow a relationship through several connected quantities, including connections that are indirect.

This carries forward your wider interest in relational reasoning. Within Emergent Mathematics, the relationships determine the mathematical task: which quantities belong together, which constraints apply, and how changing one element affects others.

Procedural fluency and accuracy

Understanding needs reliable execution.

The learner must manipulate expressions, calculate accurately, use notation, preserve exact values where appropriate, and round at the requested stage. Repeated practice matters because a method that makes sense once must become usable across varied cases.

The game must also explain why the procedure is valid. An accurate calculation performed under an invalid assumption remains an invalid solution.

Planning and strategic method selection

Before solving, the learner should identify the target and the intermediate information needed to reach it.

Finding a maximum, finding a threshold time and finding an accumulated total can involve the same model while requiring different plans.

Strategic understanding also includes choosing between valid methods. Completing the square and differentiation can both expose a quadratic maximum. A force equation and an energy balance can sometimes describe the same motion efficiently in different ways.

The learner should increasingly be able to explain:

> “This is what I need to find; these are the relationships available; this method connects them; these conditions allow me to use it.”



That is a concrete mathematical form of planning.

Translation between representations

We connect words, diagrams, moving displays, tables, graphs, equations and algorithms.

The learner should recover the same relationship across these forms and recognise what each representation reveals or conceals.

A graph can suggest a root; an equation determines it more precisely. A two-dimensional projection can suggest that spatial paths meet; their full coordinates determine whether they actually intersect.

The ability to move between representations becomes one of the game’s central training objectives.

Proof, explanation and communication

The learner should be able to state what a step establishes, why it follows, and what remains to be shown.

A proof needs an argument. A statistical conclusion needs assumptions and interpretation. A sketch needs the features that define its mathematical behaviour.

We therefore design for complete explanations as well as numerical answers. The player needs opportunities to write, draw and compare their reasoning with explicit criteria.

Retention and use in unfamiliar mathematics

Knowledge should remain available after the example disappears. It should also work when the wording, representation or arrangement of information changes.

The training therefore needs delayed revisits, mixed problems and independent work beyond the supplied cards.

Mathematical streaming and independence

Your earlier ambition was to make mathematics increasingly available as an internal activity: noticing relationships, forming a model, mentally changing it, anticipating consequences and checking the result.

Here, that is the practical meaning of mathematical streaming.

We design toward this capacity while retaining external checks. An internally vivid idea can still be mathematically wrong. The learner moves between imagination, written reasoning and evidence until the relationships become more dependable.

The eventual objective is to outgrow the support. The learner should be able to approach an unfamiliar mathematical situation when the animation, cards and hints are absent.


---

2. Why the game begins with changing scenarios

Your original proposal places mathematics inside a novel moving situation.

This gives the learner something to explain: a pod slows while continuing upward, a flow accumulates, two paths meet, a rotating beam sweeps an area, or a distribution describes the possible outcomes of repeated events.

The question should matter within that situation:

- When does the pod reach its highest point?
- When does the accumulated flow reach a threshold?
- Which paths actually intersect?
- How much area has the beam swept?
- How surprising is an observed count under the stated model?

Each authored scenario needs six connected elements:

Element	Purpose

A relationship to inspect	Make the relevant quantities and changes distinguishable.
A meaningful question	Give the mathematics a clear purpose within the situation.
A precise model	State givens, assumptions, units and domains.
An explanation to construct	Connect the available information to the requested result.
A check	Compare the result with the model, context and conditions.
A variation	Ask how a changed condition affects the reasoning or result.


The scene, givens, cards and accepted answer must agree. Otherwise, the display teaches one relationship while the checker rewards another.

Movement must have mathematical meaning

Physical time suits motion and flow. A graph cursor can instead scan an input variable. A transformation can reveal geometric structure. Probability may be best represented by a stable table or a density with a highlighted interval. Induction still needs a written argument.

The current release includes original physical scenes and abstract mathematical scans. We should give every display a clear purpose; we do not need to turn every subject into a fictional physical machine.

Pause, replay, speed and timeline controls let the learner inspect relationships at their own pace. Textual givens and readable diagrams preserve access when the animation is paused.

Research on learner-controlled multimedia presentation supports examining pacing carefully. It does not establish that adding movement automatically improves learning in this game. 


---

3. Why reconstructing jumbled operations is the starting mechanic

A mathematical solution has dependencies. A later result needs information established earlier.

Jumbled operations make that structure something the learner must reconstruct.

Consider a controlled pod whose height follows

\[
h(t)=2+12t-2t^2,
\]

where height is measured in metres and time in seconds, from release until the pod returns to the ground.

The question is:

> When is the pod highest, and how high does it reach?



This illustrates the existing quadratic scenario family. The stated model describes controlled motion; it is not an assertion that the pod is in free fall under Earth’s gravity.

The learner reconstructs the argument:

1. Differentiate height to obtain velocity:

\[
   h'(t)=12-4t.
\]

2. At an interior stationary point:

\[
   12-4t=0.
\]

3. Solve:

\[
   t=3.
\]

4. Check:

\[
   h''(t)=-4<0.
\]

The quadratic is concave downward, so its stationary point is a maximum.

5. Substitute into the original height model:

\[
   h(3)=20.
\]

6. Interpret the result and check the permitted domain.

The important conceptual lesson is that height can be positive while vertical velocity is zero. Setting height to zero answers a different question: when the pod reaches the ground.

Logical dependence allows flexibility

Some steps can be undertaken independently. Checking concavity need not wait until the numerical height is calculated.

flowchart TD
    A["Differentiate height"] --> B["Set velocity to zero"]
    B --> C["Find peak time"]
    C --> D["Find peak height"]
    A --> E["Check that it is a maximum"]
    D --> F["Interpret and check the result"]
    E --> F

The existing checker permits valid alternative orders within the supplied dependency structure.

That is important: the learner is reconstructing mathematical dependence. Independent steps can appear in either order.

This does not mean the checker recognises every possible solution method. Completing the square gives another valid argument:

\[
h(t)=20-2(t-3)^2.
\]

The maximum is now visible directly. Independent solving and written review are where that broader freedom of method belongs.

What makes an action educationally active

We design around what the learner has to think.

Moving a card is useful when it requires identifying a relationship or principle. A learner can also arrange cards by matching repeated numbers or remembering a layout. Successful clicking alone is therefore insufficient evidence of understanding.

The ICAP framework distinguishes manipulating supplied material from generating additional explanations or inferences. That informs our design requirement: ask learners to explain a dependency, anticipate a consequence or generate a missing relationship. It does not validate this particular card mechanic. 

Useful teaching prompts include:

- What information does this step need?
- What does it establish?
- Which assumption permits it?
- What would make it invalid?
- Which step changes if the question changes?

The learner contributes mathematical reasoning that the display has not already supplied.


---

4. Why support has four stages

We distribute the demands of solving across stages, then return responsibility to the learner.

Stage	Player responsibility	Learning purpose

Order all the steps	Reconstruct dependencies among supplied operations.	Understand the structure of an explanation.
Choose the right steps	Reject plausible misconception cards and order the valid ones.	Decide which operations are justified here.
Fill a missing value	Perform a concealed calculation within the argument.	Connect reasoning to accurate execution.
Solve without cards	Select a method, produce working and enter the result.	Construct a solution independently.


Guidance must support understanding

The first mode can make an unfamiliar solution more approachable, but it cannot replace prerequisite teaching.

If a learner does not know what a derivative means, a jumble of derivative steps is not an adequate introduction by itself. Definitions, examples, hints and access to supporting material must be available.

Misconception cards should represent understandable errors, such as:

- Confusing height with velocity.
- Treating function composition as addition.
- Substituting degrees into a radian formula.
- Confusing mutually exclusive events with independent events.
- Adding variances without checking the relationship between the variables.

Feedback should explain the violated relationship.

The missing-value stage must conceal results that would reveal the answer indirectly. Independent mode must remove supplied operations and allow the learner to compare their own method with worked reasoning afterwards.

Research combining faded worked steps with prompts about underlying principles supports investigating this transition from examples to independent work. It did not test Emergent Mathematics’s exact four modes or advancement thresholds; those remain explicit design choices. 

The current automatic rule requires three distinct first-attempt, unassisted cases in each earlier stage, with at least two question types where available, at the chosen numerical setting or above. Players can select a support mode directly.

That is a practical progression rule, not a validated mastery cut-off. The implemented rules and their limits are recorded in the release audit.


---

5. Designing real mathematical variety and strategy

We vary the mathematical decision as well as the numbers.

A useful question family changes what is given, what must be found, the representation, the assumptions or the applicable method.

One quadratic can support:

- Finding roots.
- Finding a maximum.
- Determining a permitted interval.
- Identifying a tangency condition.
- Recovering an unknown parameter.
- Explaining the graph.

Those tasks require different decisions. Renaming the moving object contributes much less.

We also contrast similar-looking cases. Reversing two functions can change their output. Scaling one random variable and adding independent copies can produce different variances. A stationary point need not always be a maximum.

This is how your planning and strategy objective becomes mathematical. The learner plans backwards from the target, selects intermediate quantities, checks whether a method applies, and revises the plan when a condition changes.

A future investigation could change a model condition after an initial plan, requiring an explicit revision. That would extend the current fixed generated cases.

The current release provides named variants, generated numerical cases and selection favouring less-practised variants. Its three numerical settings are not calibrated grades, and some generators share coefficient ranges. Structural variety and external unseen problems remain necessary.

Mixed review trains method selection

Focused practice establishes a method. Mixed review asks the learner to recognise when it applies.

The existing independent mixed-review mode removes cards and conceals the topic and question-type labels until the problem is settled. The mathematical givens and story remain visible.

A classroom experiment on interleaved mathematics practice found advantages on immediate and delayed tests. It supports investigating practice that requires choosing a strategy from the problem itself. Its school-level findings are not a guarantee for every A-level topic or for this game. 

We therefore introduce mixing after enough focused teaching to make discrimination meaningful.


---

6. The complete curriculum and why each part belongs

The reference is Cambridge International Mathematics 9709 and Further Mathematics 9231, 2026–2027.

Ordinary Mathematics includes calculus. Further Mathematics is a separate, optional qualification. The examination board and entry route remain explicit choices. 

Course	Sections	Practice objectives	Exercise families	Named question types

Mathematics	38	162	63	234
Further Mathematics	24	85	24	148
Total	62	247	87	382


These are the current release’s practice groupings and executable mappings. They do not exhaust every possible examination question. The curriculum checklist and the attached design document provide the detailed objective inventory.

The default exploration mode includes every Mathematics component. Actual full Mathematics routes combine Pure 1, Pure 3 and Statistics 1 with either Mechanics or Statistics 2. Pure 2 belongs to an AS-only route; it is not a required bridge from Pure 1 to Pure 3. 

6.1 Pure Mathematics 1: establish the language of relationships

Subject	Content and reason for including it

Quadratics	Completing the square, discriminants, roots, inequalities, intersections and hidden quadratic forms teach the learner to choose between shape, turning-point, crossing and interval descriptions of one relationship.
Functions	Domains, ranges, composition, inverses, restrictions and transformations establish input/output thinking and the conditions under which a process can be reversed.
Coordinate geometry	Lines, gradients, distances, midpoints, circles and tangency connect spatial constraints to equations. The picture suggests a condition; algebra establishes it.
Circular measure	Radians, arcs, sectors and segments connect rotation to length and area. Units and scaling explain why similar-looking formulas describe different quantities.
Trigonometry	Graphs, exact values, quadrants, identities and complete interval solutions develop reasoning about cycles and repeated crossings. A principal inverse value is not automatically the whole solution.
Series	Binomial coefficients, arithmetic and geometric patterns, reconstruction, finite totals and convergence distinguish an individual term from an accumulated result, and a finite pattern from a justified infinite sum.
Differentiation	Gradients, powers, compositions, related rates, tangents, normals and optimisation connect instantaneous change to a function’s behaviour. The learner must interpret stationary points and domains.
Integration	Antiderivatives, constants, initial points, definite and finite improper integrals, signed areas, regions and volumes connect local rates to accumulation and geometry. Initial information selects a particular solution.


6.2 Pure Mathematics 2 and 3: extend structure and method selection

The six paired rows below cover separate P2 and P3 sections, with their differences retained. The final three belong to P3. Together with Pure 1, these account for all 23 ordinary Pure sections.

Subject	Content and reason for including it

P2/P3 algebra	Modulus cases, division and factor/remainder reasoning teach structural rewriting. P3 adds partial fractions and rational-power expansions, including validity intervals, to expose useful forms and their conditions.
P2/P3 logarithms and exponentials	Laws, inverse relationships, equations, inequalities and linearisation connect multiplicative change with threshold questions and parameter recovery.
P2/P3 trigonometry	Reciprocal functions, compound and double angles, phase/amplitude forms and identities connect alternative descriptions of oscillation while preserving domains and complete solutions.
P2/P3 differentiation	Chain, product and quotient rules, implicit and parametric derivatives extend rate reasoning to nested and coupled processes. P3 also includes inverse-tangent differentiation.
P2/P3 integration	Elementary reversals and trigonometric rewriting develop recognition. P2 includes trapezium estimates and error direction; P3 adds substitution, parts, logarithmic derivatives and partial fractions. Method selection becomes central.
P2/P3 numerical equations	Root brackets, recurrence rules, accuracy, convergence and divergence teach that an iterative algorithm needs justification and a stopping criterion.
P3 vectors	Positions, displacements, unit vectors, spatial lines, angles and intersection conditions preserve direction and dimension. Parallel, intersecting and skew relationships require different conclusions.
P3 differential equations	Rate models, separation, initial conditions and domains reconstruct a system from a rule governing its change. The learner connects the rate law to a family of behaviours.
P3 complex numbers	Arithmetic, conjugates, Cartesian/polar forms, roots, transformations and loci connect algebra with rotation, scaling and geometric restrictions.


Calculus belongs at the centre of a game about changing dynamics. Differentiation describes local change; integration reconstructs accumulation; differential equations connect a rate law to an evolving state.

Each remains connected to algebra, functions, geometry and interpretation.

6.3 Mechanics: make models explain motion and balance

Subject	Content and reason for including it

Forces and equilibrium	Resolution, resultants, cable balance, reactions and friction require the learner to choose a body, identify its forces and justify the equilibrium conditions.
Kinematics	Distance/displacement, speed/velocity, graphs, reversal, differentiation and integration give change and accumulation a physical interpretation while preserving signs.
Momentum	Signed momentum, impacts, joined/separate motion and energy loss teach how system-level conservation constrains changing individual motions.
Newton’s laws	Mass and weight, resultant force, inclines, friction, connected particles, tension, thrust and contact forces require coordinated models of interacting bodies.
Work, energy and power	Directional work, energy balances, stopping, descents and power teach another way to account for motion and choose an efficient valid method.


Mechanics is particularly suited to visible dynamics, but its assumptions are part of the problem. A particle model, a rigid body, a taut string and a frictionless surface license different equations.

6.4 Probability and Statistics 1: reason about outcomes and data

Subject	Content and reason for including it

Data	Histograms, box plots, cumulative frequencies, stem-and-leaf displays, coding and combined summaries teach how representations reveal or obscure features of observations.
Counting	Restricted selections, ordered roles, repeated objects, adjacency and seating develop complete, non-overlapping case construction and guard against double counting.
Probability	Sample spaces, unions, trees, conditioning, replacement and event relationships teach how information changes which outcomes matter. Independence and mutual exclusion require different reasoning.
Discrete distributions	Constructing and normalising distributions, moments, maxima, binomial counts and geometric waiting connect trial assumptions to a distribution of possible outcomes.
Normal distributions	Standardisation, intervals, inverse quantiles, parameter recovery and approximation connect measurements on different scales to a common reference model.


6.5 Probability and Statistics 2: reason from samples to uncertain conclusions

Subject	Content and reason for including it

Poisson models	Rates, observation windows, counts, tails, conditioning and approximations connect an event-rate model to observations over a stated interval.
Combinations of random variables	Affine changes, sums, differences, independent copies and variance conditions distinguish changing a measurement scale from collecting additional information.
Continuous variables	Density normalisation, intervals, moments, percentiles and unbounded support connect probability to area. Density height is not a point probability.
Sampling and estimation	Selection, bias, estimators, sample means, the central limit theorem, confidence intervals and sample size explain the strength and limitations of population inference.
Hypothesis testing	Count and mean tests, tails, critical regions, actual size, Type I/II errors and power make decision rules and their possible errors explicit. Conclusions remain conditional on the model.


Statistics is essential to the design’s scientific purpose. The learner practises asking what was observed, how it was collected, what model is being used and what the result warrants.

6.6 Further Pure Mathematics 1: deepen structural reasoning

Subject	Content and reason for including it

Polynomial roots	Symmetric expressions and transformed-root equations reveal relationships among roots without requiring each root to be found separately.
Rational functions	Poles, asymptotes, ranges and transformations develop global graph reasoning, including points and intervals where an expression is undefined.
Summation	Power sums and telescoping expose cancellation and require a justified limiting argument before extending a finite result.
Matrices	Products, inverses, determinants, transformations and invariant points/lines represent compound operations and demonstrate why order can matter.
Polar coordinates	Conversion, symmetry, radial domains and polar area select a representation suited to rotational structure.
Spatial geometry	Cross products, planes, intersections, angles and shortest distances extend relational geometry to full three-dimensional constraints.
Induction	Sums, divisibility, recurrences, matrix powers and derivative patterns distinguish a convincing pattern of examples from a proof covering every permitted integer.


6.7 Further Pure Mathematics 2: analyse more complex systems

Subject	Content and reason for including it

Hyperbolic functions	Exponential definitions, identities, graphs and inverse branches show how related functions form a coherent system with its own properties.
Systems and eigenvalues	Consistency, geometric intersections, eigenvectors, diagonalisation and matrix powers identify preserved directions and simplify repeated transformations.
Further differentiation and series	Hyperbolic/inverse derivatives, higher derivatives and Maclaurin expansions connect local information with an approximating model and its limitations.
Further integration	Substitutions, reduction formulas, bounds, arc lengths and surfaces reconstruct quantities from small elements and require suitable representations.
Complex powers	De Moivre’s theorem, root branches, trigonometric identities and sums connect rotation, powers, symmetry and proof.
Linear differential equations	Integrating factors, auxiliary-root cases, forcing, resonance, substitutions and initial conditions connect internal system behaviour with external input.


6.8 Further Mechanics: account for richer physical constraints

Subject	Content and reason for including it

Projectiles	Components, trajectories and inverse launch problems connect two dimensions through common time and can reveal more than one admissible solution.
Rigid bodies	Moments, centres of mass, ladders, sliding and toppling incorporate size and rotational consequences into equilibrium.
Circular motion	Radial force, energy, tension and loss of contact distinguish a proposed path from the physical conditions needed to maintain it.
Elasticity	Hooke’s law, elastic energy, springs and slack/taut transitions connect deformation with stored energy and changes in the applicable model.
Variable forces	Time-, velocity- and position-dependent laws, terminal speed and turning points connect mechanics to differential equations and limiting behaviour.
Restitution	Direct/oblique impacts, wall collisions, impulse and energy loss separate conserved quantities from additional collision relationships.


6.9 Further Statistics: make inference depend on design and assumptions

Subject	Content and reason for including it

Continuous transformations	Piecewise densities, cumulative distributions, expectations and transformed variables explain how changing a measurement changes its distribution, including multiple branches.
Normal/t inference	Single, paired and independent samples, pooled estimates and method-selection cases make the sampling design determine the appropriate analysis.
Chi-squared procedures	Goodness of fit and contingency tables connect observed counts with expected counts, including pooling and degrees of freedom.
Non-parametric methods	Signs, signed ranks and rank sums provide procedures with different assumptions, each of which still needs justification.
Probability generating functions	Distribution construction, derivatives for moments and products for independent sums express probability structure through algebra.


Further Mathematics gives room to explore deeper mathematical structure. Its availability should support curiosity and future scientific interests while allowing ordinary Mathematics preparation to remain the learner’s immediate priority.


---

7. Why the original scenarios still matter

The 20 original families remain the concrete foundation:

Quadratic maxima; graph intersections; composite functions; radians and sectors; trigonometric equations; arithmetic series; geometric series; related rates; integration and accumulation; exponential decay; numerical iteration; vector intersections; differential equations; complex multiplication; forces and acceleration; momentum; work, energy and power; conditional probability; binomial distributions; and normal distributions.

Their role is to make larger ideas approachable through inspectable relationships.

A sweeping light connects radius, angle and area. Transformation chambers give composition an order. A tide crossing requires all solutions within a cycle. Joining carts make signed momentum meaningful. A shrinking sequence raises the question of an infinite accumulated total.

The original content already includes insight and transfer prompts. These ask the learner to imagine changes such as doubling an initial upward velocity, shifting a guide, reversing two transformations or changing a sector’s radius.

The wider design can strengthen that experience by allowing predictions to be tested through direct changes to the model.


---

8. Designing the transition into mathematical streaming

We should treat internal mathematical fluency as a sequence of learnable actions:

1. Identify a relationship in an external example.
2. Describe it in ordinary language.
3. Represent it symbolically or geometrically.
4. Mentally vary one condition.
5. Predict a consequence.
6. Check the prediction through derivation, calculation or the model.
7. Reconstruct the relationship later without the original display.

Example: mentally changing the pod’s motion

For

\[
h(t)=h_0+ut-bt^2,
\qquad u>0,\quad b>0,
\]

the peak time is

\[
t_{\max}=\frac{u}{2b}.
\]

The learner imagines doubling the initial upward velocity while keeping the other coefficients fixed.

The peak time doubles. The rise above the initial height becomes four times as large.

But the total maximum height does not necessarily quadruple, because \(h_0\) remains unchanged.

This is the kind of precision we want intuition to acquire: the learner notices which quantity scales and which part remains fixed.

Example: mentally following transformations

Let

\[
f(x)=2x+1,
\qquad
g(x)=x^2+3.
\]

At \(x=2\),

\[
g(f(2))=28,
\]

whereas

\[
f(g(2))=15.
\]

Mentally tracking an input through the processes provides an intuitive reason to check their order.

Example: mentally distinguishing relationships in uncertainty

Compare \(2X\) with \(X_1+X_2\), where \(X_1\) and \(X_2\) are independent copies with variance \(\sigma^2\).

Then

\[
\operatorname{Var}(2X)=4\sigma^2,
\]

while

\[
\operatorname{Var}(X_1+X_2)=2\sigma^2.
\]

The difference comes from the relationship between the quantities.

This is the intended connection to Wave Psiduction: increasingly spontaneous, coherent chains of mathematical relationships. Each transition can still be explained and checked.

Connection to your longer-term purpose

For your preparation for science, medicine and a technology-focused psychiatry career, we design this fluency around change, modelling, uncertainty, data and formal reasoning.

These are educational aims. Toy scientific applications should preserve mathematical clarity and identify their simplifying assumptions.

The longer-term idea of adapting the method to other A-level subjects can retain the observe–construct–explain progression, while giving each subject its own evidence and reasoning standards. Chemistry and biology require their own content and methods of explanation.


---

9. The lessons carried forward from your other games

Earlier design concern	Consequence for Emergent Mathematics

Planning, strategy and relational reasoning must shape the actual task.	Questions require method selection, intermediate goals and revision when conditions change.
Friend or Foe questions need to matter within their scenario.	The mathematical question arises from the displayed system and has an interpretable result.
NumberVision becomes predictable when only superficial patterns vary.	Vary givens, representations, assumptions and requested results alongside numerical parameters.
MazeVision should reveal layered structure and remain readable.	Show relationships at a useful scale, explain terminology concretely and avoid visually obscure tasks.
Self of Loci depends on the method’s actual functional mechanics.	Preserve the mechanism supporting learning: coherent models, pacing, explanation and progression.


We preserve Emergent Mathematics’s simple purpose. It does not need compulsory n-back, elaborate characters, reward economies, lives or artificial time pressure.

The intrinsic challenge is to make sense of a relationship and establish a valid explanation.


---

10. Feedback, assessment and progress must remain honest

Feedback should identify what needs repair:

- A missing premise.
- An invalid operation.
- A result used too early.
- An arithmetic error.
- An excluded domain value.
- An unsupported interpretation.

Hints should offer a useful next thought and leave room for the learner to act.

The current release distinguishes first-attempt unassisted results, later corrections, hints, solution reviews, skips and written-review outcomes.

Its 168 written-review question types include proofs, symbolic arguments, sketches, modelling conditions and interpretation. A correct numerical checkpoint remains separate from the quality of the complete explanation.

Self-review can prompt reflection, but checking a box cannot establish that an argument is valid. Teacher, tutor or other competent review and unfamiliar written problems remain necessary for evaluating those outcomes.

Progress should represent evidence

The stronger recorded status of repeated independent checks requires distinct successful cases, more than one exercise/type combination, at least two local calendar days and a mixed-review success.

Availability of practice and evidence of learning remain separate quantities.

Retrieval research gives us a reason to distinguish immediate fluency from performance after a delay. Its findings do not prescribe this game’s exact intervals or thresholds. The current software records separate-day evidence; it does not implement a calendar-based spaced-repetition scheduler. 

A suitable learning cycle is to study one relationship, reconstruct it with appropriate support, solve a fresh case independently, explain an error or change, and revisit it later among other methods.

The pace should follow understanding. Later examination practice can separately test performance under the relevant examination conditions.

Progress and settings are stored in the browser, with JSON export and a CSV curriculum checklist. Working notes belong to the current scenario; a permanent solution notebook would be a separate extension.


---

11. Mathematical integrity and accessibility are part of the teaching

A misleading diagram can teach a misconception even when the numerical answer is correct.

We therefore require valid domains, visible discontinuities, honest undefined values, appropriate scales, labelled projections and clear units. A graph scan must identify the variable being scanned.

The current release includes safeguards for these issues. Exact readouts in the new packs remain concealed until settlement, preserving the calculation demand. The normal lookup starts blank so the learner must decide what to look up. Numerical fields state precision and accept supported mathematical expressions.

The interface provides generous scene space, readable text, pause and replay controls, reduced-motion support and alternatives to dragging.

These choices keep attention on the mathematics and reduce incidental demands from operating the interface. They also carry forward your repeated insistence that the important information must be large enough, clear enough and straightforward enough to use.


---

12. The current foundation and the next design requirements

The distinction between the implemented game and the fuller teaching ambition should remain explicit.

Design element	Current position

Moving physical scenes and mathematical scans	Implemented; the expanded subjects do not all have bespoke physical simulations.
Four support modes and dependency-aware ordering	Implemented for supplied solution structures.
Misconception feedback, hints, worked solutions and transfer prompts	Implemented through authored content and the reasoning structure.
Mathematics/Further Mathematics mapping, routes and prerequisites	Implemented across the stated 62 sections and 247 objectives.
Independent mixed review and separate written review	Implemented, with the assessment limits explained above.
Committing to a prediction before seeing a result	A useful extension; it is not a general enforced workflow now.
Changing model parameters to test a prediction	A useful extension; current controls mainly inspect a fixed generated case.
Branching investigations across topics and changing constraints	A further design layer requiring new scenario logic.
Automatic assessment of unrestricted proofs and sketches	Competent written review remains necessary.
Scheduled delayed review and a permanent notebook	Further extensions beyond the current day-based evidence and scenario notes.


The next design priority should be the smallest addition that deepens the intended reasoning:

Commit to a prediction → test a meaningful change → explain the difference → solve a fresh related problem independently.

Any addition must earn its interface space through its contribution to learning.


---

13. How we would know the design is working

Software checks and educational evaluation answer different questions.

The release’s 445 relevant passing tests provide evidence about implementation and mathematical reliability. They do not demonstrate learning gains.

We should evaluate the game using unseen problems, delayed assessments, changed representations and independently reviewed explanations. Compare equally timed study conditions, record prior knowledge, and examine which mechanics help which learners.

For an individual learner, a portfolio of dated, independent written work would provide useful evidence alongside the game’s records.

The important outcomes are whether the learner can:

- Identify the quantities and assumptions.
- Recognise the mathematical structure.
- Choose an appropriate method.
- Carry it out accurately.
- Justify the steps.
- Interpret the result.
- Diagnose and correct an error.
- Reuse the relationship later in an unfamiliar problem.

Research on cognitive training illustrates why improvement on trained activities cannot simply be assumed to transfer to untrained abilities. That makes direct assessment of mathematical learning essential; it does not diminish the purpose of teaching mathematics. The evidence cited here does not establish an IQ, clinical or general professional benefit from Emergent Mathematics. 

The game fulfils its purpose when the learner encounters a new mathematical situation, recognises meaningful structure, constructs a defensible solution, checks its conditions and can explain why it works—even with the game closed.