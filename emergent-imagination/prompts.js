/* Each level has 25 core relational structures and 40 independent constraints.
   The product is a 1,000-prompt deck. No names, plot, setting or solution is supplied. */
(function(root){
const lines = s => s.trim().split('\n').map(x=>x.trim()).filter(Boolean);
const levels = [
[70,'Cause and change',lines(`
A choice changes what happens next.
A character loses something by gaining something else.
One action helps another person.
A character notices a change and responds to it.
A mistake produces a consequence.
A person receives something because of another person's action.
A character changes their plan after an event.
One person stops another from doing something.
A character tries something and gets a different result.
Two events happen in a meaningful order.
A character returns something they once received.
One action creates a new opportunity.
A character chooses between two incompatible options.
A person reacts to something another person says.
A repeated action gradually changes a situation.
A character discovers why something happened.
One character follows another's example.
A person's absence changes an event.
A character makes a promise and acts on it.
One character's help removes a difficulty.
A person changes their mind after seeing a result.
A small action makes a larger difference.
A character waits for something and then responds.
A character gives up one goal to pursue another.
A character notices a difference that matters.
`)],
[80,'Linked consequences',lines(`
Two characters want the same thing for different reasons.
One character's choice makes another change theirs.
Two people cooperate to overcome a shared obstacle.
Two decisions produce opposite results.
A character helps someone and is helped in return.
One event changes two characters in different ways.
A character's mistake interrupts another person's plan.
Two characters avoid a problem by working together.
A character discovers an earlier event shaped their situation.
A person must choose between helping themselves and another.
One person's success makes another's goal harder.
A character gains trust through a difficult decision.
Two similar actions have different consequences.
A character changes someone else's mind without intending to.
A failed attempt reveals a better possibility.
Two characters rely on different abilities to achieve one goal.
A character receives a consequence of someone else's promise.
An action solves a problem but changes a relationship.
One person discovers another's reason for making a choice.
Two opposing goals lead to an agreement.
An event gives one person something another has lost.
A character learns from a second person's mistake.
Someone's decision changes another person's opportunity.
Two people respond differently to the same change.
A solution depends on a choice made earlier.
`)],
[90,'Interacting causes',lines(`
Two independent plans create one shared opportunity.
A misunderstanding changes two people's decisions.
One person's solution becomes another's problem.
Two characters' conflicting goals require a shared decision.
An earlier promise changes an unrelated later choice.
Two people each have part of the information needed to act.
A character's success depends on someone who disagrees with them.
One action produces opposite effects on two relationships.
Two mistakes unexpectedly cancel each other's effects.
A character's attempt to help creates a second difficulty.
Two separate events reveal a common cause.
A person's reaction changes the meaning of an earlier event.
A shared problem reveals two incompatible priorities.
One person's loyalty conflicts with another's expectation.
Two competing choices become necessary at different times.
A character's discovery changes another's prediction.
A decision benefits someone who opposed it.
Two people pursue opposite outcomes using the same method.
A character changes a relationship by changing a routine.
One person accepts a cost that another person avoids.
Two characters each unintentionally enable the other's goal.
A mistaken belief produces a useful action.
A past decision prevents a present solution.
Two goals appear compatible until their consequences interact.
An event creates a choice that did not previously exist.
`)],
[100,'Relational construction',lines(`
Two strangers' independent decisions create a shared problem.
Three characters' different goals depend on the same person.
A misunderstanding between two people changes a third person's future.
A character solves one problem but unintentionally creates another.
Two friends' opposing beliefs lead them to the same decision.
Three characters interpret the same event differently and act accordingly.
A past decision affects someone the decision-maker has never met.
Two characters compete for something that cooperation would make available.
One person's secret changes the consequences of another's honest decision.
A character changes an outcome by changing someone else's expectation.
Two unrelated events become causally connected through a third action.
A character's attempt to prevent an outcome makes it more likely.
Two people each sacrifice something for a different shared benefit.
A choice made to protect one relationship threatens another.
A person's advice works for one character but fails for another.
Two characters depend on each other without recognising that dependence.
One character's success reveals a flaw in another's plan.
A character makes a decision whose benefit and cost reach different people.
Two people draw different lessons from the same mistake.
A third character benefits from a conflict without causing it.
A character learns a truth that changes the consequences of keeping a promise.
Two plans work separately but fail when combined.
A repeated pattern of choices causes a new relationship to emerge.
A shared obstacle forces two characters to reverse their priorities.
A character's attempt to correct a mistake reveals a second cause.
`)],
[110,'Indirect relationships',lines(`
Two characters' attempts to solve separate problems worsen each other's situations.
A third person's choice links two plans whose creators never meet.
A character's belief about another's intention changes that intention.
Three people have compatible goals but incompatible methods.
A solution succeeds only because a character misunderstands its purpose.
Two characters make sacrifices that make each other's sacrifices unnecessary.
A character learns that an apparent consequence is also a cause.
A decision changes the conditions under which an earlier promise can be kept.
An isolated mistake becomes useful through two later actions.
Two people independently adapt to each other's unspoken expectations.
A shared resource changes value as competing characters pursue it.
A character succeeds at a task but changes the reason it mattered.
A pattern of unequal knowledge creates a reversal of advantage.
Two characters cooperate for a result that threatens both original goals.
A character's loyalty to one person changes another person's incentives.
Three separate choices create a consequence none could produce alone.
A person prevents one conflict by moving it into another relationship.
Two people try to correct different symptoms of the same cause.
A character's explanation of an event changes a later event.
A decision is reasonable in one relationship and harmful in another.
A shared rule benefits two characters until their circumstances change.
One character's prediction becomes true through another's response to it.
An apparent compromise creates an indirect imbalance.
A hidden dependency makes an otherwise successful plan fail.
Two competing explanations each contain a fact the other needs.
`)],
[120,'Nested dynamics',lines(`
Three strangers' independent solutions create a repeating cycle of problems.
A group of characters creates an incentive that defeats its shared purpose.
Two people alter their behaviour in response to predictions about each other.
A decision resolves a conflict while preserving its underlying cause.
Several characters' attempts to avoid dependence make them more dependent.
Success by one character changes what success means for the others.
A shared belief persists because choices based on it conceal contrary evidence.
A chain of reasonable decisions creates an unreasonable collective outcome.
Two groups adapt to one another until their original strategies stop working.
A character changes a rule to fix one problem and creates a new rule-dependent problem.
A character discovers a solution that works only while others misunderstand it.
A shared resource is depleted by individually beneficial choices.
A recurring misunderstanding is sustained by attempts to correct it.
An earlier solution creates the conditions that later make it necessary.
Two opposing commitments create a third obligation no one anticipated.
Three characters exchange roles without changing the underlying conflict.
A character's reputation influences the evidence others use to judge them.
An action changes both a person's circumstances and their interpretation of them.
Several people respond to a threat in ways that strengthen the threat.
A group solves a local problem by creating a distant one.
A character's attempt to predict an outcome changes the system being predicted.
Two linked conflicts cannot be solved independently.
A silent agreement collapses when one person's incentives change.
A consequence becomes the reason others repeat the action that caused it.
A person must distinguish a shared goal from the mechanism that sustains it.
`)],
[130,'Emergent systems',lines(`
Three characters act rationally yet collectively create an outcome none wants.
Two groups' attempts to establish fairness create a persistent imbalance.
A social rule survives because breaking it is individually costly despite collective harm.
A group solves its visible problem while amplifying its hidden cause.
A feedback loop turns an initially minor difference into a major conflict.
Two systems depend on each other's failures to remain stable.
A prediction changes behaviour until the original evidence becomes misleading.
Characters optimise different measures and collectively undermine a shared goal.
A recurring conflict is sustained by benefits available only while it exists.
A solution spreads because its short-term effects hide its long-term costs.
Two competing networks produce the same pattern through different causal pathways.
A group's efforts to reduce uncertainty increase the uncertainty of another group.
A shared norm emerges from choices made for unrelated reasons.
A conflict changes form each time characters attempt to resolve it.
A character exploits a rule without breaking it, changing the rule's social meaning.
A system's apparent order depends on uncoordinated decisions made under unequal conditions.
Characters respond to a consequence in ways that change its rate of growth.
Two communities' solutions combine to create a problem neither can solve alone.
A change in who possesses information reverses an established power structure.
A group becomes dependent on a practice introduced to remove its dependence.
An outcome that looks intentional emerges without any coordinating actor.
Two independent feedback processes converge on an unstable equilibrium.
An institution rewards behaviour that undermines the purpose of its reward.
Several characters confuse a symptom shared across events with their actual cause.
A group preserves a pattern by replacing every actor who participates in it.
`)],
[140,'Interacting systems',lines(`
Two communities' locally beneficial adaptations generate a shared destructive cycle.
A system's stabilising rule becomes destabilising when a second system adapts to it.
Two groups interpret the same feedback differently, creating different future evidence.
A collective response changes both a social norm and the incentives that sustain it.
An intervention breaks one cycle but causes another that restores the original outcome.
Characters' predictions of one another produce a self-maintaining system of false beliefs.
A system's success changes the conditions that originally made success possible.
Two conflicting institutions appear independent but are sustained by the same hidden dependency.
A policy's measured improvement results from behaviour that worsens its true objective.
Different local rules generate the same global pattern until their interaction changes.
Several groups adapt to a common shock, making the shock's effects recur.
Two layers of decisions produce a structural conflict that no single actor can resolve.
A group eliminates the cause of a problem but inherits a mechanism that recreates it.
An institution's attempt to correct bias changes the information by which bias is judged.
A shared resource creates opposing incentives whose balance changes over time.
Two causal loops reinforce one another before one starts reversing the other.
An apparent equilibrium conceals opposing processes whose relative strengths change.
A group's rules change its members, whose changed behaviour then changes the rules.
Two organisations solve competing problems by transforming a shared environment.
A new rule shifts harmful behaviour into an unmeasured part of a system.
A social conflict is transformed when characters expose the assumptions both sides share.
A local solution becomes harmful when copied widely because it changes its own preconditions.
A network's effort to protect stability transfers instability between levels of organisation.
An observer's model becomes part of the causal system the observer is studying.
A group confuses a stable relationship with an unchanging cause.
`)],
[150,'Abstraction and emergence',lines(`
Two worlds obey different rules yet generate the same recurring relational pattern.
Characters invent a rule to explain a system that changes in response to explanations.
A group discovers that its categories create the differences they were meant to describe.
Two systems with opposite goals converge because they depend on the same higher-order constraint.
A society's attempt to remove a problem changes the definition of the problem itself.
Characters alter an underlying relation and thereby transform several apparently unrelated systems.
A system's stability depends on a contradiction between what individuals and institutions optimise.
Two competing models predict the same outcomes until an intervention separates their causes.
A community learns that changing a rule and changing the meaning of a rule are different interventions.
An emergent norm changes the process by which later norms emerge.
A system reorganises when its actors learn the relationship that made their choices predictable.
Two adaptive systems recursively alter the conditions of each other's adaptation.
A character discovers that the boundary between two systems determines their apparent conflict.
A society's attempt to measure a value alters the conditions that produce that value.
One underlying structure appears as different kinds of conflict at three scales.
Different causal histories generate indistinguishable outcomes but respond differently to change.
A system develops a rule that selectively changes how its other rules operate.
Characters distinguish an association from a mechanism by inventing a novel intervention.
A collective system transforms without changing its components, only their relationships.
A group preserves its identity by transforming the very structure that defined it.
Two incompatible theories become special cases of a more general relation.
A society's solution becomes harmful when applied to the process that selected it.
A pattern emerges from interactions among actors whose goals change as the pattern grows.
One process creates both a constraint and the means by which it can be overcome.
A character uncovers a hidden symmetry between conflicts previously treated as unrelated.
`)],
[160,'Generative principles',lines(`
Invent an underlying rule from which two apparently unrelated social systems emerge.
Two worlds evolve different structures from one constraint, then alter the constraint through those structures.
A system changes the mechanism that generates its own rules without losing its identity.
Characters discover that changing a relationship changes which entities can exist within their system.
Two levels of explanation are individually consistent yet conflict until a new principle connects them.
A society's institutions recursively shape the kinds of choices from which institutions arise.
Invent a constraint whose removal creates two opposing structures through the same mechanism.
A world produces different outcomes at different scales despite invariant underlying relations.
A group learns that its methods of prediction are creating the regularities it predicts.
A system generates its own categories, which then constrain the next generation of categories.
Two emerging systems share a structure but diverge because their paths alter the original rule.
A principle that explains several stable patterns also explains how those patterns transform.
Characters change the way causal information propagates, generating a new form of organisation.
An observer constructs rival models whose adoption changes the system's possible outcomes.
A society must transform an adaptive rule without destroying the mechanism of adaptation.
A hidden relational invariant persists while characters, rules and outcomes change.
Two conflicting systems become complementary when a higher-order constraint is redefined.
A process creates the conditions under which its own causal explanation stops applying.
Invent a minimal relational mechanism that can generate both cooperation and conflict.
A system's boundaries emerge from interactions that subsequently depend on those boundaries.
A group discovers that phenomena at one scale constrain the rules at another scale in both directions.
A world transforms when a single principle changes how two independent processes interact.
Two indistinguishable global patterns emerge from different mechanisms, revealing their difference through adaptation.
A new organising principle emerges when competing rules are forced to act on one another.
A system contains a process for revising its assumptions, including assumptions about that process.
`)]
];
// Additional constraints change the causal, temporal, epistemic, interpersonal,
// or systemic organisation of the player's story, not its theme or vocabulary.
// Each pair of adjacent levels uses the same 40 well-defined extensions;
// their core relations have different depth.
const extensions=[
lines(`
The consequence happens immediately.
The consequence arrives much later.
The result is noticed by someone else.
The result surprises the person who acted.
The choice is made freely.
The choice is made under pressure.
The same action happens again.
The result changes someone's next choice.
An obstacle must be overcome first.
The result can be undone.
The result cannot be undone.
The change is visible to everyone.
Only one person notices the change.
The reason is discovered afterwards.
The decision is made before the result is known.
The change happens gradually.
The change happens suddenly.
The result helps someone unexpectedly.
The result costs someone something.
The choice is between two good possibilities.
The choice is between two bad possibilities.
The outcome depends on timing.
A missed opportunity matters.
A chance discovery matters.
An earlier event matters.
A change of mind matters.
A promise matters.
A mistake matters.
A small difference matters.
A shared goal matters.
A difference in knowledge matters.
A difference in resources matters.
A misunderstanding matters.
A memory matters.
A new opportunity appears.
A plan changes midway.
Someone learns something from the outcome.
The result changes a relationship.
The consequence creates another choice.
The ending reveals the connection.
`),
lines(`
The decisive action is initially overlooked.
The benefit reaches someone other than its intended recipient.
The first explanation of the outcome is wrong.
An earlier decision limits the available solutions.
A later choice reverses part of the outcome.
The characters learn the cause at different times.
One consequence is immediate and another delayed.
A choice is reasonable from two different perspectives.
Someone changes plans after discovering a dependency.
The same outcome matters differently to two people.
Two possible solutions carry different costs.
A seemingly helpful action has a hidden cost.
The decisive difference is what someone does not know.
The problem cannot be solved by one person alone.
An initial assumption changes after an unexpected result.
Someone acts differently after anticipating another's choice.
A missed action matters as much as an action.
The result reveals a previously unnoticed relationship.
A choice affects someone who did not participate.
An unexpected ally becomes important.
A promise becomes harder to keep after another event.
Two motives lead to different interpretations of an action.
A solution works because of a choice made earlier.
Someone mistakes a consequence for its cause.
The order of decisions changes their consequences.
A repeated decision has a different result the second time.
A character's priorities change because of what another loses.
The eventual outcome depends on a hidden opportunity.
Something gained in one relationship is lost in another.
An apparently unrelated event changes the available choices.
A small difference between two choices becomes consequential.
Someone benefits without understanding why.
A character acts before learning the full situation.
The result creates a choice nobody originally faced.
A conflict is reduced without eliminating the disagreement.
The characters discover that they shared an incorrect assumption.
An outcome changes a relationship more than it changes circumstances.
A decision prevents one consequence but permits another.
The ending makes an earlier event meaningful in a new way.
The outcome only becomes possible when two decisions connect.
`),
lines(`
The connection becomes visible only after a second consequence.
A character's expectation must affect another's available choices.
A benefit in one relationship becomes a cost in another.
An attempt to reverse the outcome strengthens one of its causes.
The same information produces different choices under different incentives.
One action changes the likelihood of a later action.
An earlier solution must become a later constraint.
Two characters adapt to a consequence in incompatible ways.
A choice has different effects before and after a change in circumstances.
A third party changes what the original actors can achieve.
A prediction must influence a decision that influences the prediction.
The visible outcome must conceal a second relationship.
Two separate causes must be necessary for a later effect.
One character's response changes another's interpretation of the initial event.
An indirect effect outweighs the intended effect.
Knowledge that would solve the problem is distributed unevenly.
The consequences create a new incentive to repeat an action.
The apparent source of conflict changes as the facts emerge.
A decision changes the trade-off another character faces.
A local improvement causes an indirect loss elsewhere.
A later event reveals that the relationship worked in both directions.
A solution must account for a constraint created by a previous choice.
A shared objective gives rise to conflicting priorities.
The conditions making a choice rational change because of that choice.
A character must distinguish an intention from the mechanism producing its outcome.
The result changes what evidence is available for later decisions.
An established expectation is maintained by the actions it produces.
A later decision depends on a consequence that nobody originally considered.
A reversal occurs without changing the underlying motivations.
One character's gain alters the cost of another's opportunity.
A pattern repeats for a different immediate reason.
The same action has opposing effects at two points in the causal chain.
A dependency only becomes visible when something stops working.
Two plausible explanations lead to different interventions.
The consequences must cause someone to redefine their original objective.
An attempt to help must change another person's willingness to accept help.
An unexpected constraint emerges from the interaction itself.
A conflict changes the relationships that originally created it.
A decisive choice depends on another person's anticipated response.
The ending reveals a mechanism that could produce further outcomes.
`),
lines(`
The outcome must emerge without a central coordinator.
A feedback loop changes strength when its consequences become visible.
The same intervention must have opposite effects at different scales.
A hidden dependency must remain after the visible conflict ends.
The stability of the system must depend on actors with competing incentives.
A second mechanism must emerge from attempts to change the first.
The long-term outcome must contradict the short-term measure of success.
A change in information flow must alter the incentives.
Two causal pathways must produce a result that looks identical.
A recurring pattern must survive a change of participants.
The apparent solution must change the system's future response to solutions.
A consequence must alter how its own cause is perceived.
An initial asymmetry must grow through repeated interactions.
A local rule must produce an unplanned global consequence.
A change in the environment must reverse an established relationship.
The mechanism must explain both a stable phase and a transition.
A rule's effect must depend on how widely it is adopted.
One system's output must become another system's constraint.
A visible agreement must conceal a structural disagreement.
Two independent adaptations must constrain one another.
A measure of success must change the behaviour it is meant to measure.
A response to uncertainty must alter the production of uncertainty.
The same pattern must occur through different immediate motives.
A group must mistake a system property for an individual property.
One relationship must change because a different relationship is observed.
A solution must alter who bears the costs of the original problem.
Two processes must compete for a condition neither controls alone.
A hidden relationship must be revealed by changing one variable.
A new norm must alter the conditions under which it persists.
The outcome must require interaction between two levels of organisation.
An intervention must have different effects before and after a tipping point.
A self-reinforcing process must meet a limiting process.
A change of roles must leave the underlying mechanism intact.
A system must conceal evidence of its own malfunction.
The response to a problem must outlast the problem itself.
A shared assumption must constrain both sides of a conflict.
A change in incentives must create a different information environment.
An apparent contradiction must arise from comparing different levels of analysis.
A later event must distinguish two explanations of the earlier pattern.
The mechanism must generate a plausible counterfactual outcome.
`),
lines(`
The structure must remain identifiable after its components are replaced.
The principle must explain stability and transformation without separate rules.
The same rule must generate different outcomes under changed initial conditions.
Two models must agree on observations but diverge under a novel intervention.
A system-level property must constrain lower-level interactions in return.
An abstract relation must recur in a different domain without copying its details.
A change in the meaning of a measure must change the system it measures.
The mechanism must reveal a boundary where the principle stops applying.
A higher-order relation must determine how lower-order relations change.
The apparent conflict must disappear under a more general representation.
A rule must operate on the mechanism by which rules are selected.
The structure must explain why two apparently opposite outcomes are related.
Changing how information is represented must alter what actions are possible.
A stable invariant must persist through a reversal of roles and incentives.
The causal account must distinguish the emergence of a rule from its persistence.
A model must predict how adopting that model changes its predictions.
Different paths must converge on the same structure without a common destination.
A relation at one level must emerge from interactions at another level and constrain them back.
The mechanism must produce two distinct phases separated by an internally generated transition.
A novel intervention must separate a necessary relation from an incidental one.
An underlying constraint must create both a possibility and its limitation.
The conceptual categories used by the actors must become part of the mechanism.
A transformation must preserve one relationship while changing several appearances.
The principle must generate a consequence that no individual rule directly specifies.
A process must alter the conditions by which its own success is defined.
Two independent mechanisms must combine to create a new property absent from either alone.
A model must account for why a previously adequate explanation becomes inadequate.
A system's apparent contradiction must depend on the boundary chosen for analysis.
The same relations must produce different results when their order is changed.
The mechanism must explain how increasing one form of order produces another form of disorder.
A new organising rule must arise from a conflict between existing organising rules.
A causal explanation must survive a change in the observer's perspective.
The principle must account for an exception by identifying a missing condition.
Changing a constraint must change the relationships that make the constraint meaningful.
The story must distinguish a structural analogy from a shared causal mechanism.
The structure must generate both an intended outcome and an unexpected category of outcome.
An initially useful abstraction must become a constraint on further discovery.
A rule must generate a pattern that changes the conditions of the rule's operation.
The underlying relationship must explain what changes under intervention and what remains invariant.
The characters must discover a simpler generative principle that accounts for several distinct effects.
`)
];
const LEVELS=levels.map(([level,name,cores],i)=>({level,name,cores,extensions:extensions[Math.floor(i/2)]}));
function make(level,index){
 const L=LEVELS.find(x=>x.level===Number(level));
 if(!L||!Number.isInteger(index)||index<0||index>=1000) throw new RangeError('Invalid challenge');
 const core=Math.floor(index/40),extra=index%40;
 return {id:'IM-'+level+'-'+String(index+1).padStart(4,'0'),level,index,coreIndex:core,extraIndex:extra,core:L.cores[core],extra:L.extensions[extra],text:L.cores[core]+' '+L.extensions[extra]};
}
function order(seed,n){const strides=[37,73,113,137,173,197,237,273,313,337,373,397,437,473,513,537,573,597,637,673,713,737,773,797,837,873,913,937,973,997];let s=seed>>>0;return ((s%1000)+strides[(s>>>10)%strides.length]*n)%1000}
const api={LEVELS,make,order,COUNT:1000};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ImaginationPrompts=api;
})(typeof globalThis!=='undefined'?globalThis:this);
