// Five rehearsals per shape, each with three independent readings.
(function(root) {
  const lessons = {
    "circle": {
      focus: "Recognise one felt quality",
      setup: "Let love come forward in the heart area. Notice one quality you can recognise within it, even if it feels faint.",
      beginner: ["Choose one word that fits the feeling. Follow that quality through an easy breath.","I notice gentleness. I recognise it by a softness that lasts through my breath.","What detail helped you choose that word?"],
      intermediate: ["Find the same quality at the turn of the breath. Check whether it feels the same on the way out.","Gentleness feels faint on the inhale and clearer on the exhale. I recognise the same soft edge in both.","How can you tell that you followed one quality through the change?"],
      advanced: ["Give the quality one sign. Compare its clarity across the two phases, then see if your comparison holds again.","G is how clearly I sense gentleness. G(out) > G(in) on breath one, but G(out) ≈ G(in) on breath two. The first comparison has a limit.","Would you keep the same sign if the quality changed from gentleness to excitement?"],
      transfer: ["Settle on the warmth within affection, if you can feel it. Follow it as you breathe.","I notice a familiar warmth.","I feel warmth on both halves of the breath, equally clearly.","W means clarity of warmth. W(in) ≈ W(out) describes this breath. I would check the next breath before calling it steady over time."],
      skill: "Give one quality of love a place on Circle. Choose a clue you can sense again, even after you have let go of the word for it.",
      walk: [
        "Permission to rest",
        "Let a feeling of care for yourself settle. You may sense a little relief in being allowed to pause.",
        ["Notice one sign of relief if it comes.","Give place 1 that detail. Return there quietly.","My shoulders drop a little. That release is how I recognise relief."],
        ["Check relief when you first pause.","Revisit place 1 after an easy breath. Compare the feeling.","I feel a sudden release at first. Later I recognise relief by how loosely my arms hang."],
        ["Call the release R. Test whether you need the word “relief” to feel it.","Revisit place 1 without silently repeating the word.","I find R again in my shoulders. On this visit the single position helped me recover the quality without the label."]
      ],
      diagnose: ["A familiar name","You call place 1 “tenderness” because that word comes easily. You are unsure what you felt. What did you recover?","Naming tenderness proves I felt it.","The word is clear. Pause and notice whether any softness comes with it.","Remembering a name and recognising the feeling can happen separately. Revisit the position and compare.","N means name and T felt tenderness. I have N with T uncertain. I check for T again without rehearsing N."],
      apply: ["A quiet lift","A moment of love brings a lightness around your eyes. How could place 1 help you find that delight again?","I return to the little lift around my eyes.","The lift grows fainter but I still recognise a quiet delight.","D means delight and L the lift. I check D when L subsides to test whether I have another way to recognise it."]
    },
    "half-circle": {
      focus: "Distinguish two qualities",
      setup: "As you stay with a feeling of love, give yourself time to notice two qualities within it.",
      beginner: ["Give each half of the shape a quality. Notice one, then the other.","One half reminds me of warmth. The other reminds me of the patience I feel as I wait.","What makes the second quality recognisable? If only one is clear, stay with it."],
      intermediate: ["As the breath turns, check which quality changes and which remains easy to recognise.","The warmth grows faint on the exhale. I can still sense the same willingness to wait.","Could you identify patience even when warmth was hard to find?"],
      advanced: ["Write the two qualities as a pair in a fixed order. Test the idea that they always rise or fall together.","W is warmth and P is patience. I get (W ↓, P steady). On this breath one changes while the other stays steady.","What would you mark if you lost track of patience partway through?"],
      transfer: ["As affection brightens, see if you can tell delight and ease apart.","I feel a little delight alongside ease.","The delight grows brighter as I settle. The ease deepens too.","D is delight and E is ease. (D ↑, E ↑) fits this moment. If E settles while D grows, the pattern changes."],
      skill: "Assign one quality to each half. Find a sign that lets you tell them apart, then check whether one can remain when the other changes.",
      walk: [
        "A smile and an ache",
        "In a tender moment, sweetness and a faint ache may arise together. Allow either position to remain empty.",
        ["Give the sweetness of a half-smile place 1.","Try place 2 for the ache. Revisit each in turn.","I recognise a smile near my mouth and a quieter tug in my chest."],
        ["Stay with the smile for a moment. Check both qualities.","Let attention rest on the ache and revisit both places.","My smile eases while the tug grows clearer. The two parts of tenderness change differently."],
        ["Use S for sweetness and A for ache. Predict what would follow if they always rose together.","Move attention from the smile to the tug.","S falls while A rises. This challenges the idea they must move together. I check both again as attention widens."]
      ],
      diagnose: ["Two names for ease","You label the same loose feeling “ease” and “relaxation”. No second detail stands out. How many qualities can you distinguish?","Two words guarantee two different qualities.","Return to the loose feeling. One place can stay empty.","Try to locate a moment when ease changes while relaxation stays. Until then they may be two names for one experience.","E and R name the same clue so far. A case with E present and R absent would give a reason to separate them."],
      apply: ["The first spark","An unexpected spark of joy appears in a settled feeling of love. Give surprise place 1 and fondness place 2. Can you tell them apart?","Surprise is a quick jolt. Fondness feels more settled.","The jolt passes as the feeling becomes familiar. Fondness stays.","S means surprise and F fondness. {S, F} becomes {F}. I return to position 2 to check for F without S."]
    },
    "triangle": {
      focus: "Follow three qualities together",
      setup: "Within love, give warmth, excitement and ease a corner each, or use qualities of your own.",
      beginner: ["Visit each corner in turn. Allow any quality you cannot yet feel to remain open.","I find warmth first, then excitement. Ease is only a trace.","Which corner is clearest when you return to it?"],
      intermediate: ["As one quality changes, check the other two without losing the first.","As the excitement settles, ease becomes clearer. Warmth stays much the same.","Did both other qualities respond in the same way?"],
      advanced: ["Keep the corners in a fixed order. Mark each change and use the record to predict what might happen next.","W is warmth, X excitement and E ease. I get (W steady, X ↓, E ↑). If X rises again, I will check whether E falls while W holds.","Which result would make you revise the proposed link between X and E?"],
      transfer: ["As you sit with fondness and contentment, notice any playful quality that joins them.","I feel fondness and contentment. A playful feeling joins them.","Playfulness rises and fondness seems stronger. Contentment stays quiet.","F, C and P stand for fondness, contentment and playfulness. (F ↑, C steady, P ↑) makes F and P the pair I would recheck at the next joke."],
      skill: "Keep the meanings of three corners fixed. Follow one quality closely and revisit both remaining qualities before deciding how the whole group changed.",
      walk: [
        "Room for play",
        "Within loving kindness towards yourself, try corners 1, 2 and 3 for playfulness, trust and a wish to be gentle.",
        ["Find a playful spark and a sense of trust where you can.","Check the wish to be gentle. Revisit all three corners.","I smile, feel safe enough to soften and want to take my time."],
        ["Notice all three qualities as you settle.","Follow playfulness for a breath. Recheck trust and gentleness.","Playfulness builds. Trust feels steady. My wish to slow down becomes less clear."],
        ["Let P, T and G mark playfulness, trust and gentleness. Predict that a rise in P leaves both remaining qualities steady.","Check each as playfulness brightens.","P ↑, T steady, G ↓. Only trust fits the prediction. I check for gentleness as the smile subsides."]
      ],
      diagnose: ["The third corner","At first you find eagerness, affection and relief. You then attend only to relief. What happened to the other two?","The moment I focused on relief, the other two feelings disappeared.","Look again for eagerness and affection. You last checked only relief.","A change in focus can hide a quality. Compare the whole group before and after focusing.","With eagerness, affection and relief in order, use 1 for present and ? for unchecked. (?,?,1) leaves the first two open."],
      apply: ["A moment of acceptance","As you accept a feeling of love, explore wonder, gratitude and fondness at three corners.","I sense a widening of attention, a thankful lift and a soft glow.","Wonder eases as the feeling grows familiar. Gratitude and fondness remain.","W, G and F mean wonder, gratitude and fondness. {W, G, F} becomes {G, F}. I return to corner 1 to check whether W has faded."]
    },
    "square": {
      focus: "Complete a circuit of attention",
      setup: "Within the feeling of love, let the four sides stand for warmth, softness, ease and quiet in that order.",
      beginner: ["Start with warmth. Visit each side slowly, taking another breath if needed, then revisit warmth.","I notice warmth, softness, ease and a little quiet. I come back to warmth.","Which quality tells you that you have arrived back at the start?"],
      intermediate: ["Compare the warmth on your first and last visits. Notice which part of the circuit preceded any change.","Warmth is faint at first. After the quiet side, I return to a much clearer warmth.","Did the feeling change, or could your attention have settled during the circuit?"],
      advanced: ["Make a sign for each side. Compare two routes with the same start, reversing the middle order on your second visit.","W, S, E and Q mean warmth, softness, ease and quiet. After W → S → E → Q → W, warmth is clearer. After W → Q → E → S → W, it stays steady.","Repeat the routes in the opposite order. Could the first circuit feel different simply because it came first?"],
      transfer: ["Try a different circuit through the feeling of love. Follow joy, calm, trust and warmth back to joy.","I find the first flicker of joy again at the end.","Joy feels quieter after warmth, even though I still recognise it.","J is joy and the arrows show visits. J → calm → trust → warmth → J gives J(end) < J(start) in strength. I can test whether that holds in reverse."],
      skill: "Make a circuit through four qualities and deliberately revisit the first one. This return lets you compare like with like after shifting attention.",
      walk: [
        "An unexpected swell",
        "Love suddenly feels fuller. Try places 1 to 4 for surprise, delight, gratitude and contentment.",
        ["Find the surprise at the change. Visit delight, gratitude and contentment in order.","Look for surprise again. Leave any unclear places open.","I reach a quiet satisfaction. Back at 1, I can barely find the first jolt."],
        ["Notice what surprise feels like as the feeling swells.","Visit the other three places. Compare surprise at the end with surprise at the beginning.","My eyebrows lifted at first. Now delight remains but the sudden jolt has passed."],
        ["Mark surprise S. Use the route 1 → 2 → 3 → 4 → 1 to test whether returning restores S.","Compare the first and last readings at 1.","S ends lower than it began. The circuit restores my focus on surprise without restoring its original strength."]
      ],
      diagnose: ["A missing return","You check closeness, amusement, calm and gratitude once each. Have you tested whether closeness lasted?","Gratitude was strong at the end, so closeness stayed strong.","Visit closeness again. Gratitude was the last quality you checked.","The first and fourth visits measure different feelings. Compare the first visit with a new visit to the same place.","C means closeness. I have C at the start and C unknown at the end. A final check of place 1 completes the test."],
      apply: ["An inward smile","Visit delight, affection, pride and stillness within a moment of self-appreciation. Return to delight.","I find a quiet smile when I get back to delight.","The initial excitement settles into a gentler pleasure. I recognise delight in both.","D means recognisable delight. D is present on both visits. I would need checks along the way to know whether it lasted throughout."]
    },
    "pentagon": {
      focus: "Change the starting quality",
      setup: "Explore the same affection twice, once through warmth and once through ease.",
      beginner: ["Choose a quality as an entrance to the feeling. Begin again from a different one.","I start with warmth and notice a smile forming. Starting with ease, I notice my hands relaxing.","What came forward on the second visit?"],
      intermediate: ["Stay with the same affection. Compare what becomes vivid from each starting point and how each detail colours the feeling.","Starting with warmth brings out the smile and deepens my fondness. Starting with ease brings out relaxed hands and a sense of stillness.","Which detail was available both times, and which did you notice only on one visit?"],
      advanced: ["Record each starting quality, the detail it brings forward and the feeling that follows. Change only the starting point.","W means warmth and E means ease. I get W → smile → fondness and E → relaxed hands → stillness. I try E first next time to check whether the order matters.","If the smile now appears from either start, which link would you revise?"],
      transfer: ["Begin once through delight and once through patience. Notice how each draws your attention to the body.","Delight brings up a lightness in my chest. Patience brings my attention to my resting hands.","The lightness makes my delight stronger. My resting hands bring a quiet sense of calm.","D is delight and P is patience. D → lightness → D returns to its start, while P → resting hands → calm ends in a different quality."],
      skill: "Keep the numbered meanings fixed and change only where you begin. Observe which other part of the feeling comes forward from each starting place.",
      walk: [
        "Two ways into closeness",
        "As you rest in love, give places 1 to 5 to trust, excitement, ease, playfulness and closeness to your own feelings where these fit.",
        ["Start at trust and notice what else you feel.","Return to the same affection through excitement. Let a second quality come forward.","With trust I find ease. Starting from excitement I notice a playful lift."],
        ["Begin with trust and notice how willing you feel to stay close to your feelings.","Revisit closeness through excitement. What differs?","With trust I welcome even a faint ache. With excitement I focus on the bright feeling and lose track of the ache."],
        ["Use T for trust, E excitement and C closeness. Check C starting from T, then E.","Repeat in reverse order to see if the second visit is always quieter.","C is clearer from T in both orders. That weakens my guess that the second visit alone dims it."]
      ],
      diagnose: ["A shifted position","You begin at 1 with pride, then at 2 with relief. You also change place 5 from patience to delight. Can you compare patience yet?","Any difference at 5 must come from the starting point.","Place 5 changed meaning. Give patience the same position both times.","You changed both the entrance and the quality you checked. Repeat with patience at 5.","P is patience and D delight. P after 1 and D after 2 cannot tell me how P compares across both starts."],
      apply: ["A gentler approach","Enter affection through quiet acceptance, then through curiosity. What happens to fondness?","Through acceptance I notice a soft fondness.","Curiosity draws me to the unfamiliar parts of the feeling. Fondness feels quieter there.","F means fondness. I find F stronger after acceptance. I try curiosity first next time to test whether order matters."]
    },
    "hexagon": {
      focus: "Find the change in between",
      setup: "Trace how a feeling of affection changes as you breathe out. Begin with the first quality that comes into focus.",
      beginner: ["Notice the first quality, then slow your attention around the moment the next one appears.","I feel warmth. There is a brief softening before I notice a wider sense of ease.","Is there a middle moment you can recognise, even if you have no word for it?"],
      intermediate: ["Follow the transition again. Check whether the middle change comes before, during or after the last one.","Softening starts while the warmth is still there. Ease becomes clear only after that.","Would saying “warmth became ease” leave out something you actually felt?"],
      advanced: ["Record a sequence, then test whether the middle step appears on a second visit. Mark gaps honestly.","W means warmth, S softening and E ease. I get W → S → E, then W → ? → E. The second passage does not tell me whether S occurred.","What would you need to observe before treating S as a necessary step?"],
      transfer: ["If you sense a passage from excitement to calm, check for a change in between.","I notice relief between the excitement and the calm.","Relief begins before the excitement has fully faded. Calm comes later.","X, R and C mean excitement, relief and calm. X → X + R → C shows an overlap that a simple list would miss."],
      skill: "Look inside the interval between two qualities. Use a spare place for a distinct middle step if you find one. Leave a gap when the transition escapes you.",
      walk: [
        "When eagerness softens",
        "You feel eager to recover an affectionate state. Later you feel reassured that a faint trace is enough.",
        ["At place 1 find the eager pull towards love.","Before settling on reassurance, look for a smaller change in the effort.","I find a little release between eagerness and reassurance."],
        ["Notice when striving first eases.","Compare the quality of care at that point with how it feels as you settle.","At first I ease my effort but still wonder if I feel enough. Later even the doubt softens."],
        ["Use E for eagerness, R for release and S for reassurance.","Test whether R alone brings full reassurance. Check for any doubt at the middle place.","I find E → R → S. At R some doubt remains. The release precedes full reassurance here."]
      ],
      diagnose: ["A missing moment","Loving concern turns to relief. You missed the change itself. What came between?","There was definitely a moment of joy in the middle.","Joy is possible. Leave the middle open until it feels clear.","You have two clear endpoints. If concern returns, follow the transition without filling it in beforehand.","C means concern and R relief. C → ? → R leaves the middle unknown. A new passage may differ from the first."],
      apply: ["An inward pause","As a feeling of care deepens, what lies between eager affection and quiet acceptance?","I notice a moment of hesitation before settling.","I am still eager when I hesitate. Only later does the urge to deepen the feeling quieten.","E is eagerness, H hesitation and Q quiet. I notice E → {E,H} → Q. A middle step can overlap the first."]
    },
    "heptagon": {
      focus: "Keep a quality in context",
      setup: "Begin with tenderness in the chest, then include the weight of your hands and feet.",
      beginner: ["Let your attention widen slowly. Keep one felt quality available as more of the body comes into view.","I feel tenderness in my chest. I can also feel the weight of my hands in my lap.","Can you still find the tenderness with your feet in awareness too?"],
      intermediate: ["Compare tenderness in a narrow focus, in the wider body and once more in a narrow focus.","Tenderness is less obvious while I notice my feet. It is clear again as I come back to my chest.","Did you lose the feeling, or did other sensations become more prominent?"],
      advanced: ["Use one sign for clarity of the quality. Compare that sign under each width of attention, including the return.","T means clarity of tenderness. T(chest first) ≈ T(chest again) > T(whole body). I can describe the contrast even though the underlying strength is uncertain.","Include just your hands next time. Does the difference appear before you include your feet?"],
      transfer: ["Follow affection while taking in the sensations of warmth and coolness on your skin.","I notice affection and warmth on my face.","The warmth is vivid, but affection stays easy to recognise with either focus.","A means clarity of affection. A(close) ≈ A(wide) ≈ A(return) suggests this wider view left A intact."],
      skill: "Hold one quality as a reference while widening to include other qualities of love. Revisit the reference to check how it fits within that wider feeling.",
      walk: [
        "Patience inside joy",
        "Within a quiet feeling of affection you recognise patience. As your attention widens, joy becomes more vivid.",
        ["Give the willingness to wait place 1.","Include the lift of joy at 2. Can you still find patience?","I feel a bright lift and still have room to take my time."],
        ["Check patience alone, then alongside joy.","Return to patience. Compare willingness to wait with the speed of the feeling.","Joy feels quick. Beneath it I am still content to wait, just as I was before."],
        ["P means patience and J joy. Predict whether vivid J will remove P.","Find a moment when you can sense both together.","I find {P, J} together. That rules out complete exclusion, although I may lose track of P when J grows stronger."]
      ],
      diagnose: ["Wider attention","You notice gratitude within affection. As you widen to include trust and ease, you check only trust. Did gratitude fade?","My gratitude faded as trust came forward.","You found trust. Turn back to gratitude and check it too.","Trust now stands out. You still need a second reading of gratitude to say whether it faded.","G means gratitude and T trust. T is clear while the later G is unknown. A fall in G remains untested."],
      apply: ["A bright edge","Find calm in a feeling of love. Include excitement and delight, then revisit calm.","I notice a calm centre and a little excitement.","As excitement settles, I notice calm more clearly. I could still find it during the lift.","C means calm and E excitement. C is present at both high and low E. I check clarity separately from presence."]
    },
    "octagon": {
      focus: "Track two rhythms side by side",
      setup: "When love has a playful quality, follow playfulness and fondness across three easy breaths.",
      beginner: ["Notice both qualities once per breath. Take one extra breath to find your place again if needed.","Playfulness comes in little bursts. Fondness seems to stay in the background.","Which quality is easier to follow between bursts?"],
      intermediate: ["Check the pair at the same point on each breath. Look for a moment when they move together or apart.","Playfulness swells on the second breath and settles on the third. Fondness stays just as clear on all three.","Did the quieter quality rise with the brighter one?"],
      advanced: ["Use one short row per quality and align the observations by breath. Check whether their peaks coincide.","P means playfulness and F means fondness. P = low, high, low while F = steady, steady, steady. Only P peaks on breath two.","If F rose on breath three, how would you show a possible delay?"],
      transfer: ["If you sense pride and relief alongside love, track the two through three breaths.","Pride comes forward, then I notice relief.","Pride is strongest on breath two and relief on breath three.","P and R mean pride and relief. Peak(R) − peak(P) = 3 − 2 = 1 breath in this example. I would check a second sequence before expecting the same delay."],
      skill: "Follow two qualities at the same moments across several breaths. Compare the two sequences for shared rises, delays or changes that go in opposite directions.",
      walk: [
        "Three paired checks",
        "As you feel love for yourself, notice any wonder at the feeling and any closeness to it. They may have different rhythms.",
        ["Give wonder place 1 and closeness place 2. Check both as you breathe out.","Repeat twice, noticing which quality you can still find.","Wonder comes and goes in little waves. I can find closeness on all three visits."],
        ["Check both qualities at the end of three exhales.","Find the quietest moment of wonder. What happened to closeness then?","Wonder is vivid, faint, vivid. Closeness remains easy to recognise even in the middle."],
        ["Use W for wonder and C for closeness. Give each 2 for vivid or 1 for faint at each check.","Test whether both dip on the same breath.","W gives 2,1,2 and C gives 2,2,2. Only W dips on breath two. I need more breaths to test for a repeating rhythm."]
      ],
      diagnose: ["Mismatched checks","You check amusement only on the first breath and tenderness only on the second. Did they peak together?","Both felt strong, so they peaked at the same moment.","Check both on one breath. You noticed their strength at different times.","The two observations tell you neither how strong tenderness was first nor how strong amusement was second.","A means amusement and T tenderness. I have (A,?) then (?,T). I need paired observations across several moments to compare peaks."],
      apply: ["A slower answer","Within a growing affection, follow anticipation and wonder across three breaths. Which becomes vivid first?","Anticipation stands out first. Wonder comes forward later.","Anticipation is strongest on breath one. Wonder is strongest on breath two. Both quieten on three.","A and W mark the strongest moments of anticipation and wonder. A at 1, W at 2 suggests a one-breath delay. I check for the same order next time."]
    },
    "prism": {
      focus: "Recognise a quality across phases",
      setup: "Choose a quality of care you recognise as you breathe in. See if you can find it as you breathe out.",
      beginner: ["Notice the quality on the inhale and look for it again as you exhale.","I feel a gentle warmth near the centre of my chest. On the way out I notice warmth across my shoulders too.","What tells you it is still warmth?"],
      intermediate: ["Compare the quality, its reach and its strength across the two phases. Use extra breaths to check each feature.","The warmth keeps the same gentle tone and seems just as strong. It covers a wider area on the exhale.","Which feature changed while the other two stayed recognisable?"],
      advanced: ["Give each phase the same three slots. Test which feature lets you recognise the quality despite a change elsewhere.","I use (tone, reach, strength). In = (gentle, chest, faint) and out = (gentle, chest + shoulders, faint). Reach changes while tone and strength match.","Could you still recognise the quality if its strength changed too? Check your next breath."],
      transfer: ["In a quieter moment of affection, compare ease on the inhale and exhale.","I feel ease around my face on both halves.","The ease is stronger on the exhale but stays in the same place.","I track (quality, place, strength). (ease, face, faint) → (ease, face, clear) preserves the first two features while the third changes."],
      skill: "Choose one quality and find a recognisable feature on both halves of the breath. The feature can stay familiar while its location or strength varies.",
      walk: [
        "A quiet thank you",
        "While resting in love, you feel grateful for a little space to care for yourself. Give the gratitude a position you can revisit.",
        ["On an inhale, find one clue to gratitude, perhaps an inward “thank you”.","Look for that same clue as you breathe out.","The words come back more quietly. I still recognise the grateful feeling."],
        ["Notice the form the wish takes on the inhale.","Follow it onto the exhale. What changes and what stays recognisable?","First I hear the words inwardly. Then I feel a small smile. Both carry appreciation for this moment of care."],
        ["Let G mean the grateful feeling and W the words themselves.","Test whether G needs W on both halves of the breath.","I find {G,W} on the inhale and G with a smile on the exhale. The words can fade while the wish remains."]
      ],
      diagnose: ["A faint return","Kindness feels vivid as you breathe in and faint but recognisable as you breathe out. Did it disappear?","A quieter quality is an absent one.","You can still recognise kindness on the exhale. Describe it as faint.","Its strength changed across the breath. The feature by which you recognise it survived.","Use 2 for vivid, 1 for faint and 0 for absent. Kindness changed from 2 to 1. Calling that 0 would lose the second observation."],
      apply: ["A trace of fondness","As you rest in affection for yourself, follow fondness from inhale to exhale.","I find a soft smile on both parts of the breath.","The smile fades a little. I still feel fond of the parts of myself I usually criticise.","F is fondness and S a smile. I check for F again after S has gone to test whether the smile is my only clue."]
    },
    "cube": {
      focus: "Check which qualities stay together",
      setup: "As you stay with love, notice which qualities belong together on one breath, then revisit the group on the next.",
      beginner: ["Find a small group of qualities now. Check again on the next breath, leaving room for a newcomer.","I notice warmth, ease and delight. Then I notice warmth, ease and a trace of longing.","What is the first quality you can find on both breaths?"],
      intermediate: ["Compare the two groups. Name what stayed together, what faded from view and what joined.","Warmth and ease stayed together. Delight faded from view and longing came forward.","Could you recover both groups from that description?"],
      advanced: ["Use one letter per quality and write each group. Find the shared part, then reconstruct both breaths.","W, E, D and L mean warmth, ease, delight and longing. {W,E,D} and {W,E,L} share {W,E}. Adding D or L back gives me the two readings.","Check a third breath. Does the same pair still belong together?"],
      transfer: ["Begin with tenderness, leaving room for any other qualities that may arise. Compare two breaths.","I notice pride and tenderness. Then relief joins them.","The original pair remains together as relief arrives.","P means pride, T tenderness and R relief. {P,T} → {P,T,R} adds R while keeping the first group intact."],
      skill: "Check a group of qualities on one breath and revisit the same group on the next. A pair stays together only if you can find both at each check.",
      walk: [
        "A lasting pair",
        "A moment of self-acceptance brings relief, delight and appreciation. Check for each within your own feeling of love.",
        ["Give the three qualities a place each. See which you recognise on your first visit.","Revisit the same places on the next breath.","I feel all three at first. Delight and appreciation are still easy to find."],
        ["Look for relief alongside delight, then appreciation alongside delight.","Repeat both checks as your breathing settles. Which pair lasts?","Relief subsides. Delight and appreciation still come together when I return to the feeling."],
        ["Use R for relief, D delight and A appreciation. List the qualities you can recognise on each breath.","Find the pair present in both lists. Check whether it still comes together on a third breath.","I get {R,D,A} then {D,A}. On the third I find A alone. The pair held for two visits."]
      ],
      diagnose: ["A changing pair","On one breath you find affection and excitement. On the next you find affection and calm. Excitement has faded. Which pair persisted?","Affection and excitement stayed together because affection was there twice.","Only affection was there twice. Check which quality joined it on each breath.","Affection kept its place. Excitement gave way to calm.","A means affection, E excitement and C calm. {A,E} and {A,C} share A alone. A shared pair would need two repeated letters."],
      apply: ["Curiosity joins","Within a gentle feeling of love, check trust, comfort and curiosity twice. Which qualities still appear together?","I find trust and comfort on both visits.","Curiosity joins trust and comfort as I wonder what makes me feel safe. The earlier pair remains.","T means trust, C comfort and Q curiosity. {T, C} becomes {T, C, Q}. I check for T and C again as curiosity fades."]
    },
    "dodecahedron": {
      focus: "Test a shared description",
      setup: "Notice how you describe your affection and your breathing. You might use the word gentle for both.",
      beginner: ["Find one word that fits two parts of the moment. Feel each part in turn.","I call the warmth in my chest gentle. My breathing feels gentle too.","What does the word describe in each place?"],
      intermediate: ["Describe each use of the word more precisely. Check whether the same feature is present in both.","The warmth feels gentle because it builds slowly. My breathing feels gentle because it takes little effort.","Can you sense slow change and low effort separately?"],
      advanced: ["Replace the shared word with a testable feature. Apply that same test to both experiences.","G means builds slowly. G(warmth) fits, but G(breath) is uncertain because I checked only effort. The shared word alone gives me a partial match.","Try the feature “little effort” in both places. Does the match become stronger?"],
      transfer: ["You describe both fondness and a wish to help as steady. What is shared?","I notice steady fondness and a steady wish to help.","Both stay easy to find through two breaths, even as my attention moves.","S means present on both breaths. S(fondness) and S(wish) both hold. This test leaves their relative strength open."],
      skill: "Two faces can share one edge. Choose a description that seems to fit two qualities of love and specify exactly which observable feature they share.",
      walk: [
        "Two kinds of lightness",
        "You describe both a sense of closeness to yourself and the pleasure of that closeness as “light”. What does the word describe in each?",
        ["Attend to closeness and say what makes it feel light.","Try the same word for pleasure. Find one clue for each.","Closeness feels undemanding. Pleasure feels like a small upward lift."],
        ["Compare “light” as a lack of effort with “light” as an upward feeling.","Check whether the upward feeling belongs to both.","I can be close without a lift. The pleasure has a bounce that the closeness lacks. The shared word covers two experiences."],
        ["Use E for low effort and U for upward lift. Test each quality for both features.","Look for a feature you can honestly record twice.","Closeness gives E and pleasure gives {E,U}. I keep E as the shared feature. U belongs only to pleasure this time."]
      ],
      diagnose: ["The many meanings of quiet","You call gratitude and trust “quiet”. You mean faint gratitude and trust without any doubt. What do the descriptions share?","The same word proves I sensed exactly the same quality twice.","The gratitude is faint. The trust is certain. Those words tell you more.","One description concerns strength and the other certainty. Try asking how strong each feels.","I use S for strength and C for certainty. Low S in gratitude and high C in trust leave the strength of trust open. Test S for both."],
      apply: ["What holds steady","When you settle into love, you call both trust and comfort “steady”. Can you give one test for that word?","I can find both at the start and end.","Trust stays even. Comfort dips when a little doubt arises and returns later.","I test “steady” at three checks. With 2 for strong and 1 for faint, trust gives 2,2,2 and comfort 2,1,2. Only trust passes all three."]
    },
    "icosahedron": {
      focus: "Move between part and whole",
      setup: "Begin with a sense of tenderness in the heart area. Let one detail of the larger feeling stand out.",
      beginner: ["Sense the whole feeling, turn towards one quality within it, then widen back to the whole.","I feel tenderness, notice a softness within it and return to the tenderness.","Which detail was easiest to find on the return?"],
      intermediate: ["Check what else becomes available when you return through the chosen detail. Compare the whole before and after.","The softness brings back warmth and the wish to be gentle. The slight tension in my hands has eased.","Which parts of the feeling returned even though your hands felt different?"],
      advanced: ["Use a sign for the whole and a sign for one detail. Check how much of your original description you can reconstruct.","T is tenderness with softness, warmth and care. T → softness → T again restores all three qualities. The tension in my hands was outside my definition of T.","Try the same return through warmth. Would you still use T if care were missing?"],
      transfer: ["If you feel delight alongside affection, focus on the lightness within it, then return.","I notice lightness inside my delight.","Lightness brings back excitement, but the pride I noticed at first is harder to find.","D means delight with lightness, excitement and pride. D → lightness → {lightness, excitement, pride?} gives me a partial return."],
      skill: "Move between the whole feeling, a quality within it and a detail within that quality. Then climb back out. Check what the detail helps explain and what lies beyond it.",
      walk: [
        "Inside acceptance",
        "Within loving acceptance of yourself you notice trust. Within trust you notice a willingness to feel uncertain.",
        ["Sense acceptance as a whole. Move to the place you gave trust.","Find a small clue to trust and include the whole feeling again.","I let a question stay open. When I widen, I also find a soft affection for myself."],
        ["Notice the ease of allowing uncertainty.","Return to the whole feeling. Which part would that ease leave out?","It helps me recognise trust. It leaves out my pleasure in giving myself time."],
        ["Mark ease with uncertainty E, trust T and the whole acceptance A. Follow E back through T to A.","Test whether E alone can reconstruct A.","E brings T to mind. I need the sense of patience to recover pleasure too. E restores only part of A for me."]
      ],
      diagnose: ["A partial account","Your affection for yourself includes pride and a sense of belonging. You study pride alone and describe it in detail. What is missing?","An exact account of pride covers the entire feeling.","Return to the whole feeling and check for belonging.","You know how pride feels. Feeling at home in yourself adds another part you have yet to describe.","P means pride and B belonging. The original group {P,B} contains B as well as P. Test what you can reconstruct from P alone."],
      apply: ["A smaller clue","Within love, find gratitude. Inside gratitude, notice the smallest detail that tells you it is there. Return to the whole.","I notice a little lift as I silently say thanks.","The lift helps me recognise gratitude. When I widen I also feel a deep stillness.","L is the lift, G gratitude and S stillness. L brings back G. I check whether I need another clue to recover S as well."]
    },
    "geodesic": {
      focus: "Resolve a finer difference",
      setup: "Within affection, choose one quality such as warmth and explore small differences within it.",
      beginner: ["Find a clear spot and a nearby spot. Notice one detail of the same quality in each.","The warmth feels smooth in the middle of my chest. Near the edge it flickers.","Which spot can you describe more easily?"],
      intermediate: ["Check a point between the two. Compare it with the centre and edge before describing the whole patch.","The middle point feels smooth like the centre. Only the edge seems to flicker.","Did the extra observation change where you would place the difference?"],
      advanced: ["Use a sign for each texture. Sample a point inside the interval where the texture changed and narrow your description.","S means smooth and F means flickering. Centre → middle → edge reads S, S, F. I check halfway from middle to edge and get F, narrowing the change to the first half of that interval.","If the texture changes while you look, what can you still say about its location?"],
      transfer: ["A feeling of ease seems steady at first and uneven by the end of a breath. Check the middle.","I notice a little unevenness halfway through.","The middle resembles the end more than the beginning.","S is steady and U uneven. S, U, U places the first observed difference between the start and midpoint. The exact moment remains open."],
      skill: "Choose a small interval that seemed uniform at first. Sample inside it before subdividing further. Stop when you can no longer distinguish the differences reliably.",
      walk: [
        "The afterglow",
        "You notice a quick flash of delight within love. It seems to vanish all at once as you breathe out.",
        ["Notice delight as you begin to breathe out.","Check for any trace halfway through the exhale.","I notice a little afterglow before the delight disappears."],
        ["Compare delight near the start and end of the exhale.","Add a check halfway through. Which end does it resemble?","At the start I feel a burst. Halfway through a weaker version remains. By the end I have lost it."],
        ["Mark vivid delight 2, faint delight 1 and no detectable delight 0. Compare the ends.","Insert a check halfway through to test the idea of one abrupt drop.","The readings 2,0 become 2,1,0. A fainter trace sits between the two. I still cannot tell whether every change was gradual."]
      ],
      diagnose: ["A passing smile","At the start and end of a smile, affection feels equally clear. You miss the middle. Was it even throughout?","Matching endpoints prove it never dipped.","Check the middle too. The two ends tell you only about those moments.","A steady feeling and one that dips and recovers can both finish where they started.","With 2 for clear and 1 for faint, both 2,2,2 and 2,1,2 fit the endpoints. A middle reading distinguishes them."],
      apply: ["A hidden crest","At three visits to the same position, fondness seems equal. Look within one visit as your attention settles. What do you find?","I notice a little swell just before I settle.","The start and end feel alike. In between, fondness grows briefly stronger.","I rate fondness 1,2,1 from faint to stronger and back. On the next visit I check for the rise before assuming it repeats."]
    },
    "sphere": {
      focus: "Reach the whole by different routes",
      setup: "Explore the whole feeling of care through warmth on one visit and through patience on the next.",
      beginner: ["Begin with one available quality and let the whole feeling come into view. Begin again through another quality.","Warmth brings me to a feeling of care. Starting from patience, I recognise that care again.","What detail tells you that the two visits belong together?"],
      intermediate: ["Compare the two routes. Check what each brings to mind and whether those thoughts alter the feeling in turn.","Warmth brings a smile and deepens fondness. Patience brings a quiet thought, “I can stay.” I recognise care in both.","What is shared by the whole experience, and what belongs to just one route?"],
      advanced: ["Choose a feature that would count as a return to the whole. Trace two routes, then try a third that could challenge your rule.","I use C for care that includes willingness to stay. Warmth → smile → C and patience → thought → C both fit. With joy, I find fondness but no clear wish to stay, so I write C?.","Does the third route reveal a limit of your rule, or would another feature capture care better?"],
      transfer: ["Try a second pair of entrances into love through lightness and quiet concentration. Look for a shared quality on both visits.","I recognise a sense of openness from both places.","Lightness brings a smile and concentration settles my hands. Both bring back the sense of openness.","O means openness. Lightness → smile → O and focus → settled hands → O preserve the same result through different middle steps."],
      skill: "Enter one whole feeling by two different routes. Check what each route restores, what it misses and whether the same feature remains available from both.",
      walk: [
        "Two entrances into love",
        "Reach the whole feeling of love through pride in your own growth, then through a sense of belonging within yourself.",
        ["Begin with pride. Open to the whole feeling.","Begin again through belonging. Find a familiar detail within the whole.","Both times I can feel a quiet joy in being myself."],
        ["Notice which parts of love become clear when you begin with pride.","Return through belonging. What survives both routes and what comes forward only once?","Pride brings admiration for my effort. Belonging brings gratitude for being at ease with myself. Joy is clear both times."],
        ["Use J for joy, A admiration and G gratitude. List what each entry brings back.","Test whether the two lists are identical. Reverse the order on another visit.","Pride gives {J,A} and belonging {J,G}. J survives the reversal too. I can reach one common feature without recovering identical wholes."]
      ],
      diagnose: ["The same centre","Starting with curiosity and starting with fondness both bring back trust. Only curiosity brings excitement. What is the overlap?","Both routes brought back exactly the same experience.","Trust came back twice. Excitement came back once.","The shared part is trust. The extra excitement shows how the two returns differ.","T means trust and E excitement. {T,E} and {T} overlap at T but differ at E. Test E again from fondness."],
      apply: ["A third entrance","Reach your affection for yourself through playfulness and through quiet acceptance. What belongs to both?","I recognise a sense of being welcome either way.","Playfulness brings energy. Acceptance brings ease. I feel welcome in both.","W means welcome. I find W from both routes and try a third through patience. If W is missing, I limit my claim to the first two."]
    }
  };
  if (typeof module === "object" && module.exports) module.exports = lessons;
  else (root.FormShapeLessons ||= Object.create(null)).frequency = lessons;
})(globalThis);
