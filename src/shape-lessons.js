// Two situations for each shape. For the first, each level provides an
// action, a worked response and a self-check. The second is a fresh prompt
// followed by one possible response per level, in order of progression.
(function(root) {
  'use strict';
  const lessons = {

    body: {
      "circle": {
        focus: "Awareness across the body",
        setup: "You are sitting on a bus. Your shoes touch the floor and a bag rests on your lap.",
        beginner: ["Let the whole body come into view. Stay with whichever contacts you can feel through one easy breath.", "I feel the weight on my thighs and the soles of my shoes at once.", "Can you still feel the floor while the bag is in view? One clear contact is enough to begin."],
        intermediate: ["Notice which contacts stay together as the breath turns. Compare the end of the breath with the start.", "At first I feel the bag and the floor. By the end only the bag stands out, though my feet are still down.", "Which changed, the contact itself or how clearly you noticed it?"],
        advanced: ["Give each contact a letter. Group the ones you notice together, then find what both groups share.", "I use B for bag and F for floor. I go from {B, F} to {B}. B stays clear. I check for F again before saying my feet moved.", "Can you recover both moments from your signs and explain what a missing letter means?"],
        transfer: ["A breeze brushes your face while a cushion supports your back. What lasts?", "I feel cool air and support.", "I lose track of the cushion while the air stays clear.", "A means air, C means cushion. {A, C} becomes {A}. I still feel A when I check for C again."]
      },
      "half-circle": {
        focus: "Attention within awareness",
        setup: "Your hands rest around a bowl. A tiny ridge presses against one fingertip.",
        beginner: ["Begin with both hands in view. When Attention comes round, settle on one small spot for a breath.", "I notice the little ridge under my right index finger.", "Can you point to the spot you chose without describing the whole bowl?"],
        intermediate: ["Narrow your focus to the ridge, then widen it again. Notice what gains clarity and what recedes.", "The ridge feels sharper up close. When I widen my attention, the warmth in both palms returns to the foreground.", "Did the bowl move, or did you change what you attended to?"],
        advanced: ["Use the same detail to test whether narrowing and widening give opposite changes in clarity.", "R means how clear the ridge feels. R(narrow) > R(wide). I widen again and find R stays high this time, so the shift did not fully reverse.", "Which observation would make you revise the rule that a wider focus always softens the detail?"],
        transfer: ["A shoelace presses through the tongue of your shoe. Move your focus from both feet to the lace and back.", "I find one thin line of pressure.", "The line becomes clearer while the other foot fades from attention.", "L is lace clarity, F is clarity of the other foot. L ↑ as F ↓. I widen again to see if both recover together."]
      },
      "triangle": {
        focus: "Location and boundary",
        setup: "A warm patch from a mug lingers on your palm.",
        beginner: ["On the Location and boundary turn, find the clearest point. Trace the feeling towards your fingers.", "I feel warmth in the middle of my palm. It fades near the crease.", "Where is the last place you can clearly feel warmth? A fuzzy edge is a valid answer."],
        intermediate: ["Follow two paths out from the same centre. Compare where the warmth fades on each path.", "The warmth reaches the base of my thumb. Towards my little finger it fades much sooner.", "Can you describe the difference in reach separately from the strength at the centre?"],
        advanced: ["Mark the last clear point on each path. Compare their distances from the centre and flag any uncertain stretch.", "T and L are the clear reaches towards thumb and little finger. T > L. Beyond L I put ? and trace back inwards to check the boundary.", "If tracing back changes the apparent edge, which part of your inequality can you still support?"],
        transfer: ["A sock leaves a band of pressure around your ankle. Trace its upper and lower edges.", "I find a band just above my ankle.", "The top edge feels crisp. The lower edge blends into the rest of the sock.", "I let U and D stand for upper and lower edge clarity. U > D. I start below the band and test D again."]
      },
      "square": {
        focus: "Qualities of touch",
        setup: "A linen napkin lies across your hand. Its stitched hem rests against your thumb.",
        beginner: ["When Quality is highlighted, find a word that fits the feel of the hem.", "I feel little raised bumps under my thumb.", "Could someone recognise the feel from your word without knowing the object?"],
        intermediate: ["Compare the hem with the flat cloth. Keep the pressure as similar as you comfortably can.", "The hem feels ridged. The middle feels grainy but even. Both feel dry.", "Which quality do the two spots share and which sets them apart?"],
        advanced: ["Choose two features and make a pair of signs for each spot. Change one condition and check which feature still separates them.", "D means dry, R ridged and E even. I get hem (D, R) and cloth (D, E). With a lighter touch I still feel R at the hem alone.", "Can you tell the surfaces apart from your signs if you remove the shared feature?"],
        transfer: ["Compare a wooden pencil’s painted side with the exposed wood by its tip.", "I feel a smooth surface along the side.", "Both feel firm. The exposed wood feels rougher.", "F means firm, S smooth, G grainy. (F, S) and (F, G) differ in the second place. I try a different painted face to check."]
      },
      "pentagon": {
        focus: "Strength of a sensation",
        setup: "A folded coat rests across your knees. One side bears more of the weight.",
        beginner: ["On the Intensity turn, choose one knee and find a word for how strong the pressure feels.", "I feel a firm weight on my left knee.", "Could you describe the strength as faint, moderate or strong in your own terms?"],
        intermediate: ["Compare the pressure on the two knees. If the coat settles, compare the same two places again.", "At first the left feels heavier. As the fold slips across, the two sides feel almost equal.", "Did the difference shrink because one side changed or because both did?"],
        advanced: ["Let two letters stand for felt pressure. Track the order before and after the coat shifts, then check what the order leaves out.", "L and R mean left and right pressure. L > R becomes L ≈ R. Looking back, I can tell L eased, but I am unsure whether R rose.", "Could the same final comparison arise through a different change?"],
        transfer: ["Notice how strongly the arms of your glasses touch each side of your head as you settle.", "The right side feels faint.", "Both sides start faint. The right fades first.", "L and R are felt strengths. L ≈ R becomes L > R as R drops. I check whether L changed too."]
      },
      "hexagon": {
        focus: "Time and rhythm",
        setup: "You feel a train’s wheels through the seat. A pair of bumps returns after a gap.",
        beginner: ["When Time and rhythm comes round, feel one arrival, the pause and whatever follows.", "I feel two quick bumps, then a stretch of quiet.", "Can you tell the difference between a continuous vibration and a separate bump?"],
        intermediate: ["Listen through the seat for another pair. Compare the gap inside each pair with the gap between pairs.", "The two bumps sit close together. The pause before the next pair is longer, and that pattern repeats.", "Have you felt enough returns to call it a rhythm yet?"],
        advanced: ["Invent a short score for the timing. Use one repeat to predict the next and mark where the prediction fails.", "I mark each bump • and a long gap |. After •• | •• | I expect two more. I get •••, so I keep the extra bump in my score.", "Does your score preserve the unexpected event as well as the repeated one?"],
        transfer: ["A cat kneads your knee and stops for a moment. How do the touches return?", "I feel alternating paws and a pause.", "The taps alternate evenly until a much longer gap.", "L and R are paw touches. L R L R | L resumes with the left as predicted. I check if the next touch is R."]
      },
      "heptagon": {
        focus: "Travel or spread",
        setup: "Your palms rest against a warm bowl. Warmth begins near the base of one thumb.",
        beginner: ["On the Movement turn, notice where warmth began and whether it seems to move, widen or stay still.", "The warm patch seems to grow across my palm.", "Can you still feel the place where it started?"],
        intermediate: ["Track the first warm spot while a neighbouring spot comes into view. Compare their timing.", "The centre stays warm while the edge reaches my fingers. It feels like spreading because the start is still there.", "What would you have noticed if one small patch had simply travelled?"],
        advanced: ["Mark each region that feels warm. Use the overlap between successive groups to distinguish spreading from a shift.", "T marks thumb and P marks palm. {T} becomes {T, P}. T persists as P joins. A move from {T} to {P} would tell a different story.", "Could bringing a new area into attention explain the extra mark? Check the first area again."],
        transfer: ["A drop rolls along your wrist. What does the place behind it feel like?", "I feel a small cool spot moving.", "The first spot loses its coolness as the next one gains it.", "A and B are successive spots. {A} becomes {B}. If I still feel both, I revise the last group to {A, B}."]
      },
      "octagon": {
        focus: "Direction of movement",
        setup: "A loose cord slides over your palm as you let a blind down.",
        beginner: ["On the Direction turn, follow the contact from one familiar landmark to the next. If it rests, say so.", "I feel the cord slide from the heel of my palm towards my fingers.", "Where would the head of an arrow point?"],
        intermediate: ["Compare the path when the blind comes down with the path as it goes back up.", "First the contact runs towards my fingers. On the return it travels towards my wrist along the same strip of skin.", "Does the return retrace the same strip, or only head the other way?"],
        advanced: ["Give the start, middle and end short names. Reverse their order and test the proposed return against the sensation.", "H is heel, C centre and F fingers. H → C → F predicts F → C → H on reversal. I feel it skim my thumb on the way back, so only the ends match.", "Can you name a path with the same endpoints that would fail your reversal test?"],
        transfer: ["A breeze travels along your arm, then dies away. Trace only what you feel.", "The coolness seems to head towards my elbow.", "It moves from wrist to elbow, then fades there. I feel no return trip.", "W means wrist, E elbow. I get W → E and a fade at E. I leave E → W unmarked until I feel it."]
      },
      "prism": {
        focus: "Felt tone",
        setup: "A cool sheet touches your legs on a warm evening. A folded seam catches your ankle.",
        beginner: ["When Felt tone arrives, let your response be pleasant, unpleasant, mixed or neutral.", "I like the coolness. There is also a small irritation at my ankle.", "Can you allow both responses to be present without choosing a winner?"],
        intermediate: ["Follow the tone of the coolness and the tone of the seam separately as the sheet settles.", "The coolness still feels welcome. The seam eases and I stop minding it, though I can still feel it.", "Which changed first, the contact or your response to it?"],
        advanced: ["Use + for pleasant, − for unpleasant and 0 for neutral. Keep a fixed order for two contacts and revise one sign at a time.", "In the order coolness, seam, I go from (+, −) to (+, 0). I check that the seam is still present before assigning 0.", "What extra sign would separate a missing sensation from a neutral one?"],
        transfer: ["You hold a heavy, smooth stone. How do weight and texture feel together?", "I like the smoothness. I feel little about the weight.", "As my hand tires, the weight bothers me while the surface stays pleasant.", "In the order weight, texture, (0, +) becomes (−, +). I set the stone down and mark both absent."]
      },
      "cube": {
        focus: "Impulse and action",
        setup: "Your phone vibrates in a pocket while your hands rest on a table.",
        beginner: ["When Impulse comes round, catch the first hint of wanting to do something. You are free to act or stay still.", "I feel a little pull to reach for the phone.", "What did you want to do just before your hand moved, if it moved at all?"],
        intermediate: ["Separate the vibration, the urge and the action. Notice which parts of the sequence you actually experience.", "The buzz stops. I still want to reach for the phone for a moment, but my hands stay put.", "Could an urge last beyond its cue even if no action followed?"],
        advanced: ["Give urge and action separate signs. Test whether every urge predicts a movement in this example.", "U means I want to reach and M means I move. With 1 for present and 0 for absent, I get (U, M) = (1, 0). That one moment breaks my rule that an urge always leads straight to action.", "Can your notation show a later choice without erasing the moment when the urge stood alone?"],
        transfer: ["You hear a door open behind you. Trace any wish to turn.", "I feel like looking over my shoulder.", "The wish comes first. I turn only when I hear my name.", "W means wish and T means turn. W alone becomes W + T. I check what happened between the two states."]
      },
      "dodecahedron": {
        focus: "Coherence across responses",
        setup: "A friend offers to read your draft. You think you would welcome feedback, yet your grip tightens on the page.",
        beginner: ["At Coherence, notice one bodily response, one thought and one inclination. Let a missing part stay open.", "My fingers tighten. I think “yes” and feel like holding the page a moment longer.", "Which part was easiest to recognise directly?"],
        intermediate: ["Compare the direction of the thought with the action you feel drawn towards. Ask how the bodily feeling fits either one.", "My thought favours sharing. Holding on fits the tight grip. I seem ready for feedback and hesitant about handing over the draft.", "Can both responses make sense if you distinguish wanting feedback from wanting it right now?"],
        advanced: ["Set one question for all three signs, such as whether to hand it over now. Test a second reading against the same observations.", "T is thought, U urge and G grip. T = yes, U = wait, G = tight. If T meant “eventually”, the conflict with U disappears. G alone cannot tell me which reading fits.", "What would you have to ask yourself before deciding the responses disagree?"],
        transfer: ["A piece of music starts. Your foot taps and you consider joining the dance.", "I feel the beat, think “I like this” and want to get up.", "Enjoying the music and wanting to dance fit together. My foot is already moving.", "E means enjoyment and D desire to dance. E + D fits this moment. I recall enjoying a song while sitting still, so E alone cannot predict D."]
      },
      "icosahedron": {
        focus: "Meaning and alternative readings",
        setup: "A letter with familiar handwriting arrives. Your stomach flutters before you open it.",
        beginner: ["When Meaning is highlighted, start with the sensation and notice the first meaning you give it.", "My stomach flutters. The word “anticipation” comes to mind.", "Can you say which part you felt and which part you named?"],
        intermediate: ["Try two plausible readings of the same sensation. Find the detail in the scene that favours each.", "I recognise an old friend’s handwriting and feel excited. We lost touch after a row, so I also wonder if I am uneasy.", "Which observation would help you tell those readings apart? They might coexist."],
        advanced: ["Keep the sensation fixed. Give each reading a short sign and update its support as more context appears.", "F means flutter. E? means excitement and U? unease. F fits both. A friendly first line makes E more plausible to me, but I keep U? until I notice how I respond.", "Could you revise the interpretation while keeping the original sensation exactly as you felt it?"],
        transfer: ["At the starting line of a fun run, your legs feel restless. What could that mean?", "I feel restless and think “ready”.", "I might be eager to start or tired of waiting. Both fit the restlessness.", "R is restlessness, A eagerness and B boredom. R fits A? and B?. The urge to run when the line moves favours A for me."]
      },
      "geodesic": {
        focus: "Confidence and uncertainty",
        setup: "A faint vibration seems to pass through your desk. Your fingertips are resting on the edge.",
        beginner: ["On the Confidence and uncertainty turn, find one thing you can report clearly and one detail you are unsure of.", "I feel a faint buzz in my fingers. I cannot tell which finger felt it first.", "Can a feeling be faint and still be easy to recognise?"],
        intermediate: ["Compare your confidence in the sensation, its location and its source. Give a reason for each judgement.", "I am sure of the buzz and less sure of its first location. I suspect the fan because I can hear it, but I have only heard and felt them together once.", "Which claim rests on a guess about what produced the feeling?"],
        advanced: ["Give each claim a confidence mark. Change only the marks affected by a new observation.", "✓ means clear to me and ? means uncertain. Buzz ✓, first finger ?, fan as source ?. The fan stops and the buzz continues, so I lower my confidence in the fan explanation alone.", "If a source becomes less likely, must you also change your confidence that the buzz occurred?"],
        transfer: ["One sleeve feels damp after a walk. You recall both light rain and brushing a hedge.", "My wrist feels cool. I am unsure whether the cloth is wet.", "I feel more certain of coolness than of dampness, and least certain of the cause.", "C means cool and D damp. C✓, D? becomes C✓, D✓ when I feel a wet patch. Rain? and hedge? both remain open."]
      },
      "sphere": {
        focus: "Responsiveness to change",
        setup: "You set down a stack of books and rest your hands on a table.",
        beginner: ["When Responsiveness comes round, notice your hands and shoulders together. Find one thing that changed after the movement.", "My fingers are free of the weight. I can still feel the edge of a book across them.", "What remains just after the change?"],
        intermediate: ["Compare the timing of two responses and keep a third contact as a reference.", "Pressure at my fingers drops at once. My shoulders soften a little later. My feet feel much the same throughout.", "Which response would you have missed if you stopped at the first instant?"],
        advanced: ["Choose signs for several responses. Preserve their order and identify a detail that could test whether the pattern repeats.", "P is finger pressure, T shoulder tension and F foot contact. P ↓ first, T ↓ later, F steady. Next time I put a book down I check whether T ever falls before P.", "If the order reverses once, which claim about your response needs revising?"],
        transfer: ["You rest your elbows on chair arms after holding a sketchbook. What changes together and what lingers?", "The chair meets my elbows. My wrists still feel busy.", "Elbow contact grows immediately while the effort at my wrists eases gradually.", "C means elbow contact and E wrist effort. C ↑ before E ↓. I try the other arm and check whether the delay is shared."]
      }
    },
    open: {
      "circle": {
        focus: "One spontaneous connection",
        setup: "A teaspoon rings against a cup. A bicycle bell comes to mind.",
        beginner: ["If a sound catches your attention, let the next image arrive in its own time.", "I hear the bright little ring and picture my old bicycle.", "What came next, even if it was just a moment of quiet?"],
        intermediate: ["Notice what the sound and the image share. Let the stream continue while you recognise the link.", "The spoon and the bell both have a bright, short ring. It is the sound that connects them for me.", "Could you name the connection in a few words without adding a story?"],
        advanced: ["Give the connection a short sign. Check whether it describes the order, the resemblance or both.", "S means spoon, B means bell. S → B records the order. S ≈ B in sound still works when I reverse the comparison, though B came second.", "Which part of your shorthand can you reverse without changing what happened?"],
        transfer: ["A patch of sun on the floor brings a yellow kite to mind. What joins them?", "I see light and then a kite.", "The yellow carries over from the floor to the kite.", "P is patch and K kite. P → K is the sequence. P ≈ K in colour alone still fits when their shapes differ."]
      },
      "half-circle": {
        focus: "Image and feeling in return",
        setup: "You picture a reading lamp. A sense of calm arrives and the imagined room seems softer.",
        beginner: ["Let an image and the feeling beside it share your attention if they arise together.", "I see a lamp. I feel quiet as the room comes into view.", "Can you recognise the feeling even if the picture stays faint?"],
        intermediate: ["Notice how the image colours the feeling and how the feeling colours what you picture next.", "The pool of light feels restful. As I settle, the corners of the room seem less stark.", "What changed in the picture after the feeling arrived?"],
        advanced: ["Give the first and later images separate marks. Trace the return through the feeling and compare the two images.", "R₁ is the first room, C calm and R₂ the later room. R₁ → C → R₂. The lamp stays bright while the contrast in R₂ softens. The sequence leaves the cause open.", "Could the feeling have shifted while the picture stayed the same? How would that change the last mark?"],
        transfer: ["A steep trail comes to mind and you feel eager. Does the trail look any different next?", "I see a steep track and feel keen to climb.", "The climb stirs eagerness. Now I notice footholds where I first saw a wall.", "T is trail and E eagerness. T₁ → E → T₂. I add footholds to T₂ while keeping the slope unchanged."]
      },
      "triangle": {
        focus: "A memory completes the scene",
        setup: "The smell of orange peel brings a playful feeling and a memory of making paper boats at your aunt’s table.",
        beginner: ["If a memory follows a feeling, let the three moments come into view at their own pace.", "I smell orange, feel playful and see the table where we folded boats.", "Which part came as a surprise?"],
        intermediate: ["Notice whether the remembered place changes your sense of the first detail.", "The playfulness takes me to the table. I remember our boats floating in a bowl with curls of peel, and the smell now belongs to that afternoon.", "What joins the last moment back to the first? If nothing does, leave the sequence open."],
        advanced: ["Mark the sequence. Close it only if the memory supplies a specific link back to the original cue.", "O is orange, P playfulness and T the table. O → P → T. I add T → O because I recall the peel in the bowl. Without that detail I would leave the last link uncertain.", "Can you explain each arrow in ordinary words, including the one that completes the loop?"],
        transfer: ["A squeak brings nervousness and then an old school hall to mind. You remember the floorboards.", "I hear a squeak, feel nervous and picture the hall.", "Remembering the floorboards gives the first sound a familiar place.", "S means squeak, N nerves and H hall. S → N → H → S closes through the boards. I leave the source of today’s sound open."]
      },
      "square": {
        focus: "Two paths to one feeling",
        setup: "A striped towel recalls a swim. Later, a radio tune brings back the same unhurried holiday feeling.",
        beginner: ["Let each cue go by. If something familiar returns, notice it for a moment.", "I picture the swim. Later I hear the tune and feel that holiday ease again.", "What did you recognise the second time?"],
        intermediate: ["Follow each cue to the familiar feeling. Compare the detail that carried you there in each case.", "The towel reminds me of floating. The tune brings back a slow drive. Both lead to a sense of having plenty of time.", "Do the two routes recover the same feeling, the same place or both?"],
        advanced: ["Give each route its own middle step. Test whether they converge by choosing one feature of the destination.", "I call unhurried ease E. Towel → floating → E and tune → drive → E. Time seems plentiful in both, but only floating brings the feel of water.", "If you defined E as ease in water, would both paths still reach it?"],
        transfer: ["A bakery smell and a floury apron each bring back a sense of belonging. Which details carry it?", "I recognise the same warmth twice.", "The smell recalls sharing bread. The apron recalls being invited to help.", "B means belonging. Smell → sharing → B and apron → helping → B agree on inclusion. The actions differ."]
      },
      "pentagon": {
        focus: "A change of viewpoint",
        setup: "You picture a rehearsal, first from the piano bench and then from the doorway.",
        beginner: ["If the viewpoint shifts, notice one detail that now stands out.", "At the piano I see my hands. From the door I notice the whole group.", "Where do you seem to be looking from now?"],
        intermediate: ["Keep the rehearsal in mind. Compare how one brief silence feels from the two positions.", "At the bench I feel exposed during the pause. From the door it feels like the group is listening together.", "What stayed the same in the scene while its meaning changed?"],
        advanced: ["Hold one event fixed and mark its felt meaning from each position. Check which detail might account for the difference.", "P means the pause. P(bench) feels exposed and P(door) attentive. I notice listening faces only from the door. If they come into view at the bench too, I check the reading again.", "Could what you can see matter as much as where you stand?"],
        transfer: ["Imagine a dog bounding up a path, first beside its owner and then beside a passer-by.", "I see the dog from a different angle.", "The same run feels playful beside the owner and uncertain beside the stranger.", "R means the run. R(owner) ≠ R(stranger) in felt safety. I check whether seeing the wagging tail in both views narrows the difference."]
      },
      "hexagon": {
        focus: "The detail that carries you",
        setup: "A fan hums. An image of a ferry engine passes through your mind, followed by the harbour.",
        beginner: ["If a place comes to mind, notice any small image that passed just before it.", "I hear the hum. There is a flash of an engine before I see the harbour.", "What did you notice between the sound and the place? It may be unclear."],
        intermediate: ["Follow the middle image both ways. Ask what it takes from the sound and what it adds to the memory.", "The engine shares the low hum of the fan. It belongs to the ferry I used to catch at the harbour.", "Would the sound alone tell you which harbour it was?"],
        advanced: ["Mark the middle step and give each link its own meaning. Test what is lost when the middle step drops out.", "F is fan, E engine and H harbour. F → E uses a similar sound. E → H uses a remembered place. F → H alone hides the switch from resemblance to memory.", "Which step could change if the hum reminded you of a different machine?"],
        transfer: ["A flash of blue becomes a team scarf, then a stadium. What made the crossing possible?", "I glimpse the scarf before the crowd.", "Blue belongs to the scarf. The scarf reminds me where I wore it.", "B is blue, S scarf and G ground. B → S → G uses colour then place. Another blue object could lead elsewhere."]
      },
      "heptagon": {
        focus: "Context around one detail",
        setup: "You hear clapping in your imagination. The setting shifts from a concert hall to a quiet library.",
        beginner: ["Let the setting come into focus around the sound. Notice your immediate response.", "The clapping seems ordinary at the concert. In the library I feel startled.", "Which part of the setting did you notice first?"],
        intermediate: ["Keep the sound similar and compare what you expected in each setting.", "At a concert I expect applause. In a library I expect quiet, so the same sound makes me look up.", "Did the imagined sound grow louder or did it fit the setting less well?"],
        advanced: ["Mark the detail, the expectation and the response. Test your explanation against a small change of context.", "A means applause. A fits a concert and surprises me in a library. At a library book launch I expect A again. The occasion predicts my response better than the building alone.", "What other change could make the response switch while the sound stays fixed?"],
        transfer: ["A whistle sounds on a playing field and then in a cinema. What changes?", "I feel surprised in the cinema.", "On the field the whistle belongs to the game. In the cinema it interrupts my attention.", "W means whistle. W fits the field and jars in the cinema until it comes from a match on screen. I revise my rule to include the source."]
      },
      "octagon": {
        focus: "Two changes side by side",
        setup: "You picture a swing travelling back and forth while you feel your shoulders settle.",
        beginner: ["If a moving image and a bodily feeling coincide, let both stay in view for a moment.", "I see the swing return and feel my shoulders soften.", "Which change is easiest to follow?"],
        intermediate: ["Notice what each does at the same turning point. Allow the two movements to differ.", "The swing changes direction on its way back. My shoulders keep relaxing even as the swing reverses.", "When one movement turns, what happens to the other?"],
        advanced: ["Choose one feature of the image and one bodily feature. Compare their directions over two matching intervals.", "H is the seat’s height and T shoulder tension. On the climb H ↑, T ↓. On the descent H ↓, T ↓. The two move together only on the descent.", "Would seeing only the first interval give a misleading rule about the pair?"],
        transfer: ["A tune grows loud and soft while your fingers gradually unclench. Compare the two changes.", "I hear the tune and feel my hand loosen.", "The sound swells and fades. My hand loosens during both parts.", "V is volume, G grip. (V ↑, G ↓) becomes (V ↓, G ↓). I check whether G ever rises with V on the next swell."]
      },
      "prism": {
        focus: "A pattern in a new scene",
        setup: "You picture a gardener tying a sapling to a stake. A memory of a friend steadying your bicycle follows.",
        beginner: ["If a second scene appears, notice the familiar gesture in it.", "I see a hand on my bicycle seat and recognise the feeling of being steadied.", "What felt familiar before you put it into words?"],
        intermediate: ["Find who or what offers support in each picture. Notice what the support allows and where the comparison stops.", "The stake steadies a sapling as it grows. My friend steadied the bicycle while I learnt to balance. My friend could decide when to let go.", "Which part plays the same role, even though it looks different?"],
        advanced: ["Give the shared relationship a sign. Substitute the people or objects from the second scene, then test a limit.", "S(a, b) means a steadies b. S(stake, sapling) and S(friend, bicycle) both fit. Adding “chooses when to release” would rule out the stake.", "Can you preserve the useful resemblance without transferring a property that belongs to only one example?"],
        transfer: ["A stone holds a map down. You remember a hand keeping sheet music open in the wind.", "I recognise the same steadying gesture.", "The stone keeps the map readable and the hand keeps the music readable.", "H(a, b) means a holds b in place. H(stone, map) and H(hand, music) fit. Only the hand can turn a page deliberately."]
      },
      "cube": {
        focus: "Where the resemblance breaks",
        setup: "Two memories of crossing a stream surface. Both have stepping stones, but the last stone is underwater in one.",
        beginner: ["When a familiar scene returns differently, let the changed detail stand out.", "I recognise the line of stones. This time the last one has disappeared under water.", "Which detail first told you this was a different crossing?"],
        intermediate: ["Trace the shared path up to the difference. Notice what changes in your body or plans from there.", "Both crossings feel easy until the last step. In the second I tense and look for another route.", "How far can you follow both memories before the same plan stops working?"],
        advanced: ["Give the shared part a short name, then split the routes at the first difference. Check which outcome you really remember.", "P means the path to the penultimate stone. P → dry step → bank on one visit. P → submerged step → pause on the other. I mark the next step ? because I cannot recall it.", "Does your notation distinguish a remembered detour from one you could invent now?"],
        transfer: ["Two arrivals at a station come to mind. In one, the familiar footbridge is closed.", "I notice the barrier.", "Both routes lead to the stairs. The barrier makes me turn back on my second visit.", "S means arrival at the stairs. S → bridge → platform changes to S → barrier → return. I leave the later destination open."]
      },
      "dodecahedron": {
        focus: "One cue, two memories",
        setup: "A blue enamel mug appears in two memories, a noisy family breakfast and a quiet morning after moving house.",
        beginner: ["If the same object brings back another occasion, let each memory have its own place.", "I see the mug on a crowded table, then on a packing box.", "What belongs to just one of those mornings?"],
        intermediate: ["Notice how the same cue sits inside two different felt states. Find a detail that helps you tell the memories apart.", "The mug and clatter bring back company. The mug beside the packing tape brings back the stillness of an empty room.", "Can you revisit one morning without borrowing a detail from the other?"],
        advanced: ["Give the shared cue one sign. Add the smallest extra detail that lets you recover each occasion separately.", "M is mug, C clatter and T tape. M + C brings breakfast, M + T the move. M alone leaves two possibilities. I check that I did not put the tape at breakfast.", "What extra cue would still work if the room were silent in both memories?"],
        transfer: ["The same song played at a wedding and on a solo drive. What separates the two returns?", "I see dancers, then the road.", "The dancers bring back excitement. The road brings back quiet concentration.", "S is song. S + dancers recalls the wedding, S + lane markings the drive. S alone cannot choose between them."]
      },
      "icosahedron": {
        focus: "Moving between whole episodes",
        setup: "A childhood kite flight gives way to a memory of sailing. In both, a line pulls tight in your hand as the wind catches.",
        beginner: ["Let each episode gather into one impression. Notice the moment the first gives way to the second.", "I see the kite climbing. I feel a tug and suddenly I am on the boat.", "What was still present as the scene changed?"],
        intermediate: ["Follow the shared detail into the second episode. Notice how its role changes with the scene.", "The pull tells me the kite is climbing. On the boat a similar pull tells me the sail has filled. My hand recalls both, but the actions differ.", "Can you recover one detail unique to each episode as well as the link between them?"],
        advanced: ["Give each whole event a short name. Unpack the shared relationship inside both, then check if it can take you back.", "K is kite flight, S sailing and T the line pulling tight in wind. K → T → S. Returning through T, I recover the kite reel and keep the cleat with S.", "Would a different tug still connect these episodes if the wind were missing?"],
        transfer: ["Kneading bread brings back a pottery class. Both involve pressing material that yields beneath your palms.", "My hands move from dough to clay in memory.", "The pressure is familiar. In one scene I fold the dough and in the other I shape a bowl.", "B means baking, P pottery and Y the yielding feel. B → Y → P. Going back through Y, I recover the flour, keeping the kiln with P."]
      },
      "geodesic": {
        focus: "A finer turning point",
        setup: "You remember waiting for a train. A station announcement is followed by relief, with a brief image of the platform number in between.",
        beginner: ["As the feeling shifts, notice one small detail that comes into focus near the change.", "For an instant I see the number seven on a sign.", "Was that detail actually present or are you filling it in afterwards?"],
        intermediate: ["Follow the change in a little more detail. Ask what the brief image added to the sound.", "I hear the voice, picture platform seven and feel my jaw relax. The number gave me a place to go.", "Which part of the transition would be missing if you reported only the announcement and the relief?"],
        advanced: ["Write a short sequence mentally. Insert the finer detail where it belongs and mark the part whose timing is uncertain.", "A means announcement, N number and R relief. A → R becomes A → N → R. I am sure N followed A but unsure if relief began before N, so I keep that order tentative.", "Does the added detail clarify the timing, or only give you a possible explanation?"],
        transfer: ["A friend’s serious face breaks into a smile. Your tension eases as you notice a tiny change near the eyes.", "I notice a crease at the corner of one eye.", "The eyes seem to soften before the full smile. My shoulders drop around then.", "E is softer eyes, S smile and D shoulders dropping. E → S is clear. D near E is my best estimate, so I leave their precise order open."]
      },
      "sphere": {
        focus: "Returning through different details",
        setup: "You remember a dawn swim. The sting of cold water and a friend’s laugh each bring part of the morning back.",
        beginner: ["Let whichever detail is present open into the wider scene. Include any bodily response or feeling that comes with it.", "I hear the laugh, see the pale beach and feel my face soften.", "Which part returned on its own? A fragment is enough."],
        intermediate: ["If a second way into the memory appears, notice what returns through both routes and what depends on the starting cue.", "Through the cold I remember the beach and tense my shoulders. Through the laugh I see the same beach and smile. The place returns more faithfully than the feeling.", "What can you recognise from either starting point, even if your response differs?"],
        advanced: ["Let a sign stand for the whole return. Unpack it into place, bodily response and felt state. Compare the parts before treating two returns as equivalent.", "I use (place, body, feeling). Cold gives (beach, tight shoulders, alertness). Laughter gives (beach, smile, ease). Only the first part agrees. I let the next detail show whether ease can return by another route.", "If one missing detail resurfaced, which part of your comparison would you update?"],
        transfer: ["The smell of sawdust and the sound of a plane on wood both recall a workshop. What comes back with the place?", "I picture the bench and feel my hands settle.", "Both cues bring back the bench. The sound also brings back the rhythm of working.", "I track (place, movement, feeling). Smell gives (bench, ?, calm) and sound gives (bench, steady strokes, calm). I keep ? until a movement actually returns."]
      }
    },
    heart: {
      "circle": {
        focus: "Rest in the heart area",
        setup: "Breathe easily and let a feeling of love arise in the heart area, however faint. A single point of softness is enough to explore.",
        beginner: ["Rest your attention in the middle of your chest for one breath. Notice whatever is there.", "I feel a small soft spot under my breastbone as my chest lifts.", "Can you describe the spot without needing the feeling to grow?"],
        intermediate: ["Keep the same spot in view from the start of the inhale to the end of the exhale.", "The sense of lift fades as I breathe out. The soft spot stays clear.", "Which lasted longer, the lift or the softness? They may fade together."],
        advanced: ["Give the sense of lift and the softness separate signs. Record what is still clear when the breath ends.", "I use L for lift and S for softness. I get L + S → S, so I can still find S when L fades.", "On another breath, does S remain, change or become uncertain?"],
        transfer: ["At the turn of the breath, check for warmth and a light flutter. Which sensation stays?", "I feel a light warmth and a flutter in my chest.", "The flutter and the warmth both fade by the end of the breath.", "I write F for flutter and W for warmth. F + W → neither this time. I would check another breath before expecting them to fade together."]
      },
      "half-circle": {
        focus: "Shift between wide and close",
        setup: "Begin with affection in the heart area. Sense the rest of your body around that feeling.",
        beginner: ["Take in your whole body, then settle on the heart area. Let your attention widen again.", "I feel the weight of my arms, then a glow in my chest. My arms come back into focus.", "Could you bring attention back to your chest after noticing your arms?"],
        intermediate: ["Follow the same heart feeling as you move from wide awareness to close attention and back.", "The glow is clearer up close. When I include my arms again, I can still find the glow at the edge of attention.", "Did the glow disappear, or was it harder to pick out?"],
        advanced: ["Use two signs for the width of attention. Compare the clarity of the same feeling on each visit.", "W means wide, H means heart focus and C means clarity. I find C(W₁) < C(H) and C(W₂) ≈ C(W₁).", "Start close next time. Does clarity still track the width of attention?"],
        transfer: ["Widen attention to include the movement of your ribs and belly, then return to the heart.", "I notice a quiet fondness alongside the rise of my belly.", "The movement of my ribs becomes clearer and the fondness stays just as easy to find.", "C is clarity of fondness. I get C(close) ≈ C(wide) ≈ C(close again), so narrowing my focus made little difference here."]
      },
      "triangle": {
        focus: "Include heart, body and thought",
        setup: "As love arises, keep the feeling in view alongside your jaw and any passing thought.",
        beginner: ["Notice one heart feeling, one other body sensation and one thought. Return to the heart if you drift.", "My chest feels warm, my jaw is tight and I think, “I can pause.”", "Can you find the heart feeling again after hearing the thought?"],
        intermediate: ["Let the thought pass. Check what changed in your jaw and what happened to the warmth.", "As “I can pause” passes, my jaw loosens. The warmth stays with me.", "Did both sensations change in the same way?"],
        advanced: ["Give each of the three parts a sign. Keep track of which two shift together and which stays steady.", "T is the thought’s vividness, J is jaw tension and W is warmth. I notice T ↓ with J ↓ while W stays steady.", "If the words return, does J rise again? A single pairing leaves the cause open."],
        transfer: ["Include your fingers as you rest with tenderness. What happens when a thought about the day arrives?", "I feel tenderness, a light grip in my fingers and the thought “I’m late.”", "My fingers tighten as the thought arrives. I lose track of the tenderness.", "I mark the thought T, grip G and tenderness F. At T, G ↑ and F becomes ?, so I check F again before calling it weaker."]
      },
      "square": {
        focus: "Give affection room to deepen",
        setup: "Rest with a faint feeling of affection. Notice how much effort you are making to keep it in awareness.",
        beginner: ["Stay with the feeling for another easy breath. Let it develop at its own pace.", "The fondness feels fuller as I settle into my seat.", "Could you stay with a faint or unchanged feeling just as easily?"],
        intermediate: ["Notice what happens to the feeling as you ease your effort. Check your posture at the same time.", "My shoulders drop as I stop trying so hard. The feeling seems fuller, as if I have more room for it.", "Which part changed first, your effort, your posture or the feeling?"],
        advanced: ["Give separate signs to the fullness of affection and the effort of sustaining it. Check whether they move together.", "I use F for fullness and E for effort. F ↑ with E ↓ challenges my guess that I need more effort for a fuller feeling.", "On another breath, keep effort easy. What happens to the fullness now?"],
        transfer: ["As you settle into a comfortable posture, notice a quieter form of tenderness.", "I notice a soft feeling that stays faint.", "I ease my effort further. The feeling stays as full as before.", "With E for effort and F for fullness, E ↓ while F holds steady. F can persist through a change in E."]
      },
      "pentagon": {
        focus: "Tell strength from comfort",
        setup: "Stay with a glimmer of affection as it grows or settles in the heart area. Allow the intensity to find its own level.",
        beginner: ["Notice how strong the affection feels right now. A quiet trace counts.", "I feel a little burst of fondness, then a faint warmth.", "Which word fits the strength of the feeling at the end?"],
        intermediate: ["Follow the strength through the breath. Separately check how easy it feels to stay with it.", "The burst settles to a trace. Both the strong and the faint versions feel comfortable.", "Can strength change while comfort stays similar?"],
        advanced: ["Compare two moments using one sign for strength and another for ease. Test whether the stronger moment was easier.", "S is strength and E is ease. I find S(first) > S(last) with E(first) ≈ E(last), so strength alone tells me little about ease here.", "If attention drifted, which comparison would you mark as uncertain?"],
        transfer: ["Begin with a particularly vivid feeling of care if one is available. How does it settle as you breathe?", "The fondness feels strong at first.", "As the feeling softens, it gets easier to stay with it.", "S means strength and E means ease. S ↓ while E ↑, so my easiest moment came after the strongest one."]
      },
      "hexagon": {
        focus: "Listen for a rhythm",
        setup: "Allow tenderness to come and go in the heart area. Follow it across three comfortable breaths.",
        beginner: ["Notice a moment when the feeling comes forward. Let it fade or return freely.", "I notice tenderness most clearly as I breathe out.", "Could you notice a return without trying to time it?"],
        intermediate: ["Check the same part of each breath. Notice where a possible rhythm holds and where it breaks.", "Tenderness is clearest on the first two exhales. On the third breath it feels even throughout.", "Would you describe all three breaths the same way?"],
        advanced: ["Use a sign for the clearest phase of each breath. Make a prediction from the first two, then test the third.", "O means clearer on the outbreath and = means equally clear. O, O led me to expect O again, but I recorded = on breath three.", "What pattern can you honestly keep after including the third breath?"],
        transfer: ["Try a lighter quality such as joy. Where does the feeling return across three breaths?", "I feel a flicker of joy as I breathe in.", "It comes forward on the first and third inhales. I miss the middle breath.", "I means clearer on the inhale. I, ?, I leaves the middle open, so I need another observation before describing a regular rhythm."]
      },
      "heptagon": {
        focus: "Distinguish spreading from moving",
        setup: "Begin where affection feels warmest in your chest. Keep that spot in awareness as you include your shoulders.",
        beginner: ["Follow any change in where you feel the warmth. Stay with the starting spot if it remains still.", "I feel warmth in my chest. A moment later I notice it near my shoulders too.", "Where can you find the feeling now?"],
        intermediate: ["When you notice a new area, revisit the first one. Check whether the feeling is present in both.", "My chest stays warm as my shoulders join in. The feeling seems to spread.", "How would your description change if you could feel only the shoulders?"],
        advanced: ["Mark each place where you can still find the feeling. Distinguish a wider area from a change of location.", "C is chest and S is shoulders. I get C → C + S, where + means both at once. C → S alone would suggest a shift.", "Can you verify both places together, or did you lose track of C?"],
        transfer: ["Suppose you notice warmth in your arms after first feeling it in your chest. Can you locate it now?", "I notice my arms feeling warm.", "My arms are clear. I cannot tell whether the warmth in my chest remains.", "C means chest and A means arms. I write C → A + C? and leave the distinction between spread and shift open."]
      },
      "octagon": {
        focus: "Trace the direction of change",
        setup: "With love in awareness, follow the path of any warmth between the chest and throat. Stillness is possible too.",
        beginner: ["Find the first place you feel warmth and the next, if there is one. Return your attention to the heart.", "I feel warmth in my chest, then near my throat.", "Did you feel a direction, a single spot or both places at once?"],
        intermediate: ["Separate the route the feeling seems to take from the route you choose for your attention.", "Warmth seems to move up towards my throat. I turn back to my chest while the warmth is still at my throat.", "What moved on the return, your attention, the feeling or both?"],
        advanced: ["Sketch one path for attention and one for warmth. Check if either path retraces the other.", "C is chest and T is throat. Warmth follows C → T → T while attention follows C → T → C. Only attention returns.", "Would adding an arrow from T back to C for warmth fit what you actually felt?"],
        transfer: ["Follow any shift of warmth from your heart towards your hands. Turn your attention back to the heart.", "I sense warmth near my hands and then in my chest again.", "This time the feeling and my attention both seem to return along the same path.", "I use C for chest and H for hands. Both paths read C → H → C, although I cannot tell which led."]
      },
      "prism": {
        focus: "Hold two felt tones together",
        setup: "Include the affection in your chest and the sensation in your stomach in a single moment of awareness.",
        beginner: ["Give each sensation a tone such as pleasant, uneasy, mixed or neutral. Let both remain.", "I feel gentle affection in my chest and an uneasy flutter lower down.", "Can you sense both without needing to settle on one mood?"],
        intermediate: ["Follow the two tones across the breath. Check whether a shift in one changes the other.", "The flutter settles towards neutral as I breathe out. The pleasant feeling in my chest stays.", "Which part changed your impression of the whole feeling?"],
        advanced: ["Make a two-place record with chest first and stomach second. Update only the tone that changes.", "I use + for pleasant, − for uneasy and 0 for neutral. My pair changes from (+, −) to (+, 0), so the second tone accounts for the shift.", "Could one overall score show which tone changed? Try reconstructing the pair."],
        transfer: ["Keep love in awareness as you notice the tone in your chest and around your eyes.", "My chest feels tender and pleasant. My eyes sting a little.", "The stinging stays much the same while the tenderness becomes bittersweet.", "I record chest then eyes. (pleasant, uneasy) → (mixed, uneasy) keeps the new mixed feeling distinct from a neutral one."]
      },
      "cube": {
        focus: "Separate impulse from choice",
        setup: "Rest with a feeling of care and attend to any wish to move your hands.",
        beginner: ["Notice the first wish to respond. Give it a moment before deciding what to do.", "I want to put a hand over my chest. I feel my fingers stirring.", "What did you want to do first?"],
        intermediate: ["Compare that first wish with your eventual choice. Check whether care is still present during the pause.", "I want to reach towards my chest, yet I choose to let my hands rest. I still feel the same care.", "Could the same feeling support more than one response?"],
        advanced: ["Give the feeling, impulse and choice separate places in a sequence. Try another possible ending.", "C means care, R reaching and S staying still. I trace C → urge R → choose S. Choosing R could also begin with C.", "Which step did you experience and which ending did you imagine?"],
        transfer: ["Notice the first movement you feel drawn to as affection brightens. What do you choose?", "I feel a wish to smile.", "I want to smile and I choose to smile. They agree even though I can feel a pause between them.", "U is urge and D is decision. U(smile) → D(smile) records agreement here. A decision to stay still would have left the first urge intact."]
      },
      "dodecahedron": {
        focus: "Find agreement and tension",
        setup: "As you sit with a feeling of care, notice whether your posture, thoughts and impulses seem to point in the same direction.",
        beginner: ["Notice how the different parts of the moment sit together. Find one part that catches your attention.", "I want to stay with the feeling. I think, “Take your time,” yet my foot is tapping.", "Which part of your body asks for another look?"],
        intermediate: ["Check the thought and impulse against the care you feel. Revisit the part that seems out of step.", "My thought and wish to stay fit together. I notice the tapping continues even as I settle into the feeling.", "Did the tapping mean you wanted to leave, or is that still uncertain?"],
        advanced: ["Group the parts that support one intention. Keep a separate mark for any signal whose meaning you cannot establish.", "I use S for staying. Thought and choice both point to S, but tapping → leave? remains open because I still choose S while tapping.", "What extra observation would help you decide what the tapping means?"],
        transfer: ["Notice a wish to give the feeling more time alongside an impulse to put it into words.", "My shoulders ease. I notice an urge to speak.", "I think, “Give it time,” and choose to wait even as the urge to speak remains.", "W means wait and S means speak. Thought = choice = W while urge = S. If the urge fades, I need to update only that part."]
      },
      "icosahedron": {
        focus: "Explore more than one meaning",
        setup: "Rest with a tender ache, if you notice one alongside love. Let a possible meaning arise.",
        beginner: ["Find the raw feeling first. Notice the first meaning you give it.", "I feel a soft ache. The words “I long for closeness” come to mind.", "Can you return to the ache after noticing the words?"],
        intermediate: ["Let another reading of the ache come to mind. Compare what happens to the feeling under each reading.", "When I think of longing, the ache feels sharp. When I think of gratitude, it softens.", "Which detail of the feeling stayed recognisable through both readings?"],
        advanced: ["Hold the sensation as a common starting point. Mark two possible readings and test whether either is uniquely supported.", "A is the ache. I can read A as longing or gratitude. A remains with both, so A alone cannot tell me which reading fits best.", "Reverse the order of the readings. Does the same one still feel softer?"],
        transfer: ["A feeling of warmth accompanies a lift in your chest. What could that warmth mean to you?", "I notice warmth and think of pride.", "Calling it pride draws my attention to the lift. Calling it affection brings out a softness. Both feel warm.", "W means warmth. Pride → W and affection → W both fit my experience, so W leaves both interpretations available."]
      },
      "geodesic": {
        focus: "Separate evidence from expectation",
        setup: "As love comes into focus, notice whether the feeling in the centre of your chest has a clear edge.",
        beginner: ["Find the clearest detail. Let any indistinct area remain uncertain.", "I feel warmth at the centre. I cannot tell how far it reaches.", "Can you name one thing you can feel directly?"],
        intermediate: ["Compare what you can sense with what you expected to feel. Check the edge again before describing a change.", "I expected warmth across my shoulders. When I check, only the centre is clear.", "Where does your observation end and your expectation begin?"],
        advanced: ["Use separate marks for a direct impression and an open question. Revise one mark after a fresh observation.", "A tick means clear and ? means uncertain. I start with centre ✓, shoulders ?. On the next breath I can say left shoulder ✓ while right shoulder stays ?.", "What would be lost if you treated every question mark as absence?"],
        transfer: ["Suppose you expect to feel tenderness, but the first clear sensation is pressure. What can you say for sure?", "I feel a light pressure. I am unsure about tenderness.", "The pressure stays clear while the tenderness I expected is hard to identify.", "I use ✓ for felt and ? for unresolved. Pressure ✓ and tenderness ? leaves room to check tenderness separately on another breath."]
      },
      "sphere": {
        focus: "Return from heart to whole",
        setup: "Begin with a little care in the heart area. Include your posture and thoughts as you consider how to respond to an inner conflict.",
        beginner: ["Let your attention widen to your face, posture, thoughts and wishes. Return to the heart once.", "I feel care, a tight face and the wish to explain myself. I come back to the warmth in my chest.", "What part of the wider experience is easiest to notice on your return?"],
        intermediate: ["Compare your whole experience before and after returning to the heart. Follow what changes first and what lingers.", "My face softens first. The wish to explain stays a little longer, then I feel ready to listen.", "Which part would you have missed by checking only your chest?"],
        advanced: ["Make a short record of the whole response at three moments. Test whether a single bodily change predicts your next choice.", "I track (face, wish) around the return to care. (tight, explain) → (soft, explain) → (soft, listen). A soft face alone leaves two possible wishes.", "Revisit the experience through your posture. Can you recover the same sequence or only part of it?"],
        transfer: ["During a moment of quiet affection, return to the heart and then include your resting hands and your intention.", "I feel quiet affection, heavy hands and a wish to stay.", "My hands relax further, but my thought and wish to stay are unchanged.", "I track (hands, wish). (heavy, stay) → (relaxed, stay) shows that my intention survived the change in sensation."]
      }
    },
    frequency: {
      "circle": {
        focus: "Recognise one felt quality",
        setup: "Let love come forward in the heart area. Notice one quality you can recognise within it, even if it feels faint.",
        beginner: ["Choose one word that fits the feeling. Follow that quality through an easy breath.", "I notice gentleness. I recognise it by a softness that lasts through my breath.", "What detail helped you choose that word?"],
        intermediate: ["Find the same quality at the turn of the breath. Check whether it feels the same on the way out.", "Gentleness feels faint on the inhale and clearer on the exhale. I recognise the same soft edge in both.", "How can you tell that you followed one quality through the change?"],
        advanced: ["Give the quality one sign. Compare its clarity across the two phases, then see if your comparison holds again.", "G is how clearly I sense gentleness. G(out) > G(in) on breath one, but G(out) ≈ G(in) on breath two. The first comparison has a limit.", "Would you keep the same sign if the quality changed from gentleness to excitement?"],
        transfer: ["Settle on the warmth within affection, if you can feel it. Follow it as you breathe.", "I notice a familiar warmth.", "I feel warmth on both halves of the breath, equally clearly.", "W means clarity of warmth. W(in) ≈ W(out) describes this breath. I would check the next breath before calling it steady over time."]
      },
      "half-circle": {
        focus: "Distinguish two qualities",
        setup: "As you stay with a feeling of love, give yourself time to notice two qualities within it.",
        beginner: ["Give each half of the shape a quality. Notice one, then the other.", "One half reminds me of warmth. The other reminds me of the patience I feel as I wait.", "What makes the second quality recognisable? If only one is clear, stay with it."],
        intermediate: ["As the breath turns, check which quality changes and which remains easy to recognise.", "The warmth grows faint on the exhale. I can still sense the same willingness to wait.", "Could you identify patience even when warmth was hard to find?"],
        advanced: ["Write the two qualities as a pair in a fixed order. Test the idea that they always rise or fall together.", "W is warmth and P is patience. I get (W ↓, P steady). On this breath one changes while the other stays steady.", "What would you mark if you lost track of patience partway through?"],
        transfer: ["As affection brightens, see if you can tell delight and ease apart.", "I feel a little delight alongside ease.", "The delight grows brighter as I settle. The ease deepens too.", "D is delight and E is ease. (D ↑, E ↑) fits this moment. If E settles while D grows, the pattern changes."]
      },
      "triangle": {
        focus: "Follow three qualities together",
        setup: "Within love, give warmth, excitement and ease a corner each, or use qualities of your own.",
        beginner: ["Visit each corner in turn. Allow any quality you cannot yet feel to remain open.", "I find warmth first, then excitement. Ease is only a trace.", "Which corner is clearest when you return to it?"],
        intermediate: ["As one quality changes, check the other two without losing the first.", "As the excitement settles, ease becomes clearer. Warmth stays much the same.", "Did both other qualities respond in the same way?"],
        advanced: ["Keep the corners in a fixed order. Mark each change and use the record to predict what might happen next.", "W is warmth, X excitement and E ease. I get (W steady, X ↓, E ↑). If X rises again, I will check whether E falls while W holds.", "Which result would make you revise the proposed link between X and E?"],
        transfer: ["As you sit with fondness and contentment, notice any playful quality that joins them.", "I feel fondness and contentment. A playful feeling joins them.", "Playfulness rises and fondness seems stronger. Contentment stays quiet.", "F, C and P stand for fondness, contentment and playfulness. (F ↑, C steady, P ↑) makes F and P the pair I would recheck at the next joke."]
      },
      "square": {
        focus: "Complete a circuit of attention",
        setup: "Within the feeling of love, let the four sides stand for warmth, softness, ease and quiet in that order.",
        beginner: ["Start with warmth. Visit each side slowly, taking another breath if needed, then revisit warmth.", "I notice warmth, softness, ease and a little quiet. I come back to warmth.", "Which quality tells you that you have arrived back at the start?"],
        intermediate: ["Compare the warmth on your first and last visits. Notice which part of the circuit preceded any change.", "Warmth is faint at first. After the quiet side, I return to a much clearer warmth.", "Did the feeling change, or could your attention have settled during the circuit?"],
        advanced: ["Make a sign for each side. Compare two routes with the same start, reversing the middle order on your second visit.", "W, S, E and Q mean warmth, softness, ease and quiet. After W → S → E → Q → W, warmth is clearer. After W → Q → E → S → W, it stays steady.", "Repeat the routes in the opposite order. Could the first circuit feel different simply because it came first?"],
        transfer: ["Try a different circuit through the feeling of love. Follow joy, calm, trust and warmth back to joy.", "I find the first flicker of joy again at the end.", "Joy feels quieter after warmth, even though I still recognise it.", "J is joy and the arrows show visits. J → calm → trust → warmth → J gives J(end) < J(start) in strength. I can test whether that holds in reverse."]
      },
      "pentagon": {
        focus: "Change the starting quality",
        setup: "Explore the same affection twice, once through warmth and once through ease.",
        beginner: ["Choose a quality as an entrance to the feeling. Begin again from a different one.", "I start with warmth and notice a smile forming. Starting with ease, I notice my hands relaxing.", "What came forward on the second visit?"],
        intermediate: ["Stay with the same affection. Compare what becomes vivid from each starting point and how each detail colours the feeling.", "Starting with warmth brings out the smile and deepens my fondness. Starting with ease brings out relaxed hands and a sense of stillness.", "Which detail was available both times, and which did you notice only on one visit?"],
        advanced: ["Record each starting quality, the detail it brings forward and the feeling that follows. Change only the starting point.", "W means warmth and E means ease. I get W → smile → fondness and E → relaxed hands → stillness. I try E first next time to check whether the order matters.", "If the smile now appears from either start, which link would you revise?"],
        transfer: ["Begin once through delight and once through patience. Notice how each draws your attention to the body.", "Delight brings up a lightness in my chest. Patience brings my attention to my resting hands.", "The lightness makes my delight stronger. My resting hands bring a quiet sense of calm.", "D is delight and P is patience. D → lightness → D returns to its start, while P → resting hands → calm ends in a different quality."]
      },
      "hexagon": {
        focus: "Find the change in between",
        setup: "Trace how a feeling of affection changes as you breathe out. Begin with the first quality that comes into focus.",
        beginner: ["Notice the first quality, then slow your attention around the moment the next one appears.", "I feel warmth. There is a brief softening before I notice a wider sense of ease.", "Is there a middle moment you can recognise, even if you have no word for it?"],
        intermediate: ["Follow the transition again. Check whether the middle change comes before, during or after the last one.", "Softening starts while the warmth is still there. Ease becomes clear only after that.", "Would saying “warmth became ease” leave out something you actually felt?"],
        advanced: ["Record a sequence, then test whether the middle step appears on a second visit. Mark gaps honestly.", "W means warmth, S softening and E ease. I get W → S → E, then W → ? → E. The second passage does not tell me whether S occurred.", "What would you need to observe before treating S as a necessary step?"],
        transfer: ["If you sense a passage from excitement to calm, check for a change in between.", "I notice relief between the excitement and the calm.", "Relief begins before the excitement has fully faded. Calm comes later.", "X, R and C mean excitement, relief and calm. X → X + R → C shows an overlap that a simple list would miss."]
      },
      "heptagon": {
        focus: "Keep a quality in context",
        setup: "Begin with tenderness in the chest, then include the weight of your hands and feet.",
        beginner: ["Let your attention widen slowly. Keep one felt quality available as more of the body comes into view.", "I feel tenderness in my chest. I can also feel the weight of my hands in my lap.", "Can you still find the tenderness with your feet in awareness too?"],
        intermediate: ["Compare tenderness in a narrow focus, in the wider body and once more in a narrow focus.", "Tenderness is less obvious while I notice my feet. It is clear again as I come back to my chest.", "Did you lose the feeling, or did other sensations become more prominent?"],
        advanced: ["Use one sign for clarity of the quality. Compare that sign under each width of attention, including the return.", "T means clarity of tenderness. T(chest first) ≈ T(chest again) > T(whole body). I can describe the contrast even though the underlying strength is uncertain.", "Include just your hands next time. Does the difference appear before you include your feet?"],
        transfer: ["Follow affection while taking in the sensations of warmth and coolness on your skin.", "I notice affection and warmth on my face.", "The warmth is vivid, but affection stays easy to recognise with either focus.", "A means clarity of affection. A(close) ≈ A(wide) ≈ A(return) suggests this wider view left A intact."]
      },
      "octagon": {
        focus: "Track two rhythms side by side",
        setup: "When love has a playful quality, follow playfulness and fondness across three easy breaths.",
        beginner: ["Notice both qualities once per breath. Take one extra breath to find your place again if needed.", "Playfulness comes in little bursts. Fondness seems to stay in the background.", "Which quality is easier to follow between bursts?"],
        intermediate: ["Check the pair at the same point on each breath. Look for a moment when they move together or apart.", "Playfulness swells on the second breath and settles on the third. Fondness stays just as clear on all three.", "Did the quieter quality rise with the brighter one?"],
        advanced: ["Use one short row per quality and align the observations by breath. Check whether their peaks coincide.", "P means playfulness and F means fondness. P = low, high, low while F = steady, steady, steady. Only P peaks on breath two.", "If F rose on breath three, how would you show a possible delay?"],
        transfer: ["If you sense pride and relief alongside love, track the two through three breaths.", "Pride comes forward, then I notice relief.", "Pride is strongest on breath two and relief on breath three.", "P and R mean pride and relief. Peak(R) − peak(P) = 3 − 2 = 1 breath in this example. I would check a second sequence before expecting the same delay."]
      },
      "prism": {
        focus: "Recognise a quality across phases",
        setup: "Choose a quality of care you recognise as you breathe in. See if you can find it as you breathe out.",
        beginner: ["Notice the quality on the inhale and look for it again as you exhale.", "I feel a gentle warmth near the centre of my chest. On the way out I notice warmth across my shoulders too.", "What tells you it is still warmth?"],
        intermediate: ["Compare the quality, its reach and its strength across the two phases. Use extra breaths to check each feature.", "The warmth keeps the same gentle tone and seems just as strong. It covers a wider area on the exhale.", "Which feature changed while the other two stayed recognisable?"],
        advanced: ["Give each phase the same three slots. Test which feature lets you recognise the quality despite a change elsewhere.", "I use (tone, reach, strength). In = (gentle, chest, faint) and out = (gentle, chest + shoulders, faint). Reach changes while tone and strength match.", "Could you still recognise the quality if its strength changed too? Check your next breath."],
        transfer: ["In a quieter moment of affection, compare ease on the inhale and exhale.", "I feel ease around my face on both halves.", "The ease is stronger on the exhale but stays in the same place.", "I track (quality, place, strength). (ease, face, faint) → (ease, face, clear) preserves the first two features while the third changes."]
      },
      "cube": {
        focus: "Check which qualities stay together",
        setup: "As you stay with love, notice which qualities belong together on one breath, then revisit the group on the next.",
        beginner: ["Find a small group of qualities now. Check again on the next breath, leaving room for a newcomer.", "I notice warmth, ease and delight. Then I notice warmth, ease and a trace of longing.", "What is the first quality you can find on both breaths?"],
        intermediate: ["Compare the two groups. Name what stayed together, what faded from view and what joined.", "Warmth and ease stayed together. Delight faded from view and longing came forward.", "Could you recover both groups from that description?"],
        advanced: ["Use one letter per quality and write each group. Find the shared part, then reconstruct both breaths.", "W, E, D and L mean warmth, ease, delight and longing. {W,E,D} and {W,E,L} share {W,E}. Adding D or L back gives me the two readings.", "Check a third breath. Does the same pair still belong together?"],
        transfer: ["Begin with tenderness, leaving room for any other qualities that may arise. Compare two breaths.", "I notice pride and tenderness. Then relief joins them.", "The original pair remains together as relief arrives.", "P means pride, T tenderness and R relief. {P,T} → {P,T,R} adds R while keeping the first group intact."]
      },
      "dodecahedron": {
        focus: "Test a shared description",
        setup: "Notice how you describe your affection and your breathing. You might use the word gentle for both.",
        beginner: ["Find one word that fits two parts of the moment. Feel each part in turn.", "I call the warmth in my chest gentle. My breathing feels gentle too.", "What does the word describe in each place?"],
        intermediate: ["Describe each use of the word more precisely. Check whether the same feature is present in both.", "The warmth feels gentle because it builds slowly. My breathing feels gentle because it takes little effort.", "Can you sense slow change and low effort separately?"],
        advanced: ["Replace the shared word with a testable feature. Apply that same test to both experiences.", "G means builds slowly. G(warmth) fits, but G(breath) is uncertain because I checked only effort. The shared word alone gives me a partial match.", "Try the feature “little effort” in both places. Does the match become stronger?"],
        transfer: ["You describe both fondness and a wish to help as steady. What is shared?", "I notice steady fondness and a steady wish to help.", "Both stay easy to find through two breaths, even as my attention moves.", "S means present on both breaths. S(fondness) and S(wish) both hold. This test leaves their relative strength open."]
      },
      "icosahedron": {
        focus: "Move between part and whole",
        setup: "Begin with a sense of tenderness in the heart area. Let one detail of the larger feeling stand out.",
        beginner: ["Sense the whole feeling, turn towards one quality within it, then widen back to the whole.", "I feel tenderness, notice a softness within it and return to the tenderness.", "Which detail was easiest to find on the return?"],
        intermediate: ["Check what else becomes available when you return through the chosen detail. Compare the whole before and after.", "The softness brings back warmth and the wish to be gentle. The slight tension in my hands has eased.", "Which parts of the feeling returned even though your hands felt different?"],
        advanced: ["Use a sign for the whole and a sign for one detail. Check how much of your original description you can reconstruct.", "T is tenderness with softness, warmth and care. T → softness → T again restores all three qualities. The tension in my hands was outside my definition of T.", "Try the same return through warmth. Would you still use T if care were missing?"],
        transfer: ["If you feel delight alongside affection, focus on the lightness within it, then return.", "I notice lightness inside my delight.", "Lightness brings back excitement, but the pride I noticed at first is harder to find.", "D means delight with lightness, excitement and pride. D → lightness → {lightness, excitement, pride?} gives me a partial return."]
      },
      "geodesic": {
        focus: "Resolve a finer difference",
        setup: "Within affection, choose one quality such as warmth and explore small differences within it.",
        beginner: ["Find a clear spot and a nearby spot. Notice one detail of the same quality in each.", "The warmth feels smooth in the middle of my chest. Near the edge it flickers.", "Which spot can you describe more easily?"],
        intermediate: ["Check a point between the two. Compare it with the centre and edge before describing the whole patch.", "The middle point feels smooth like the centre. Only the edge seems to flicker.", "Did the extra observation change where you would place the difference?"],
        advanced: ["Use a sign for each texture. Sample a point inside the interval where the texture changed and narrow your description.", "S means smooth and F means flickering. Centre → middle → edge reads S, S, F. I check halfway from middle to edge and get F, narrowing the change to the first half of that interval.", "If the texture changes while you look, what can you still say about its location?"],
        transfer: ["A feeling of ease seems steady at first and uneven by the end of a breath. Check the middle.", "I notice a little unevenness halfway through.", "The middle resembles the end more than the beginning.", "S is steady and U uneven. S, U, U places the first observed difference between the start and midpoint. The exact moment remains open."]
      },
      "sphere": {
        focus: "Reach the whole by different routes",
        setup: "Explore the whole feeling of care through warmth on one visit and through patience on the next.",
        beginner: ["Begin with one available quality and let the whole feeling come into view. Begin again through another quality.", "Warmth brings me to a feeling of care. Starting from patience, I recognise that care again.", "What detail tells you that the two visits belong together?"],
        intermediate: ["Compare the two routes. Check what each brings to mind and whether those thoughts alter the feeling in turn.", "Warmth brings a smile and deepens fondness. Patience brings a quiet thought, “I can stay.” I recognise care in both.", "What is shared by the whole experience, and what belongs to just one route?"],
        advanced: ["Choose a feature that would count as a return to the whole. Trace two routes, then try a third that could challenge your rule.", "I use C for care that includes willingness to stay. Warmth → smile → C and patience → thought → C both fit. With joy, I find fondness but no clear wish to stay, so I write C?.", "Does the third route reveal a limit of your rule, or would another feature capture care better?"],
        transfer: ["Try a second pair of entrances into love through lightness and quiet concentration. Look for a shared quality on both visits.", "I recognise a sense of openness from both places.", "Lightness brings a smile and concentration settles my hands. Both bring back the sense of openness.", "O means openness. Lightness → smile → O and focus → settled hands → O preserve the same result through different middle steps."]
      }
    },
    transmutation: {
      "circle": {
        focus: "Recognise one quality",
        setup: "Rest your hands where they feel comfortable. Start with devotion to this moment of practice, then follow confidence on the next inhale.",
        beginner: ["On the inhale, notice what it feels like to care about being present. Stay with that feeling through the exhale, then follow the next triangle.", "I feel a little warmth near the centre of my chest. It lasts until the breath turns.", "Can you name one detail you actually felt, even if it faded?"],
        intermediate: ["Give each quality a full breath. At the end of the second, compare what it felt like to care with what it felt like to be able to begin.", "My chest felt warm with devotion. The warmth stayed with confidence, but now my fingers felt ready to uncurl.", "Which detail distinguished the second quality from the first?"],
        advanced: ["Give each quality a letter and record a felt clue for each. Test whether one clue can distinguish them.", "I call devotion D and confidence C. Warmth occurs in both D and C, so warmth alone cannot identify D. Ready fingers distinguish C on this pass.", "If your fingers also felt ready during D, which part of that rule would you withdraw?"],
        transfer: ["As an urge to fidget arises, try restraint on one breath and patience on the next.", "I feel an impulse to tap my fingers and let my hand rest.", "During restraint my hand stays still with effort. During patience the hand stays still and the urge eases.", "I mark stillness S and urge U. Both breaths have S, but U falls on the second. Stillness alone leaves the quality uncertain."]
      },
      "half-circle": {
        focus: "Hold two qualities together",
        setup: "Your attention has wandered. As you return to the heart, devotion and confidence share one breath.",
        beginner: ["Invite both highlighted qualities as you breathe in. Keep the wish to return and the sense that you can return together as you breathe out.", "I feel tenderness towards my own effort and a quiet sense that I can begin again.", "Can you find a moment when both are present together?"],
        intermediate: ["Compare how prominent each quality feels at the start and end of the same breath.", "At first I mostly feel how much I care about returning. By the end I feel more able to settle here, while the tenderness stays.", "Did one become clearer, or did the other fade?"],
        advanced: ["Use > for ‘stands out more’ and ≈ for ‘about as clear’. Compare the two qualities twice within the breath.", "With D for devotion and C for confidence, I find D > C at first and D ≈ C at the end. I check D separately and find it steady, so C gained ground.", "Could the same pair of signs describe a drop in D? What observation distinguishes the two readings?"],
        transfer: ["As you wait for a feeling to become clear, try restraint and patience together.", "I feel willing to wait as I resist the urge to give the feeling a name.", "The wish to name it dwindles. I still feel willing to wait, and restraint takes less effort.", "I mark patience P and restraint R. P ≈ R becomes P > R in clarity. Here R became fainter while P stayed clear."]
      },
      "triangle": {
        focus: "Notice what the third adds",
        setup: "Notice the choice between resting your attention in your chest and widening it to include your hands. The trio is devotion, confidence and resolve.",
        beginner: ["Bring all three into one inhale. On the exhale, notice what choosing a focus feels like alongside caring and feeling able.", "I care about staying present and feel able to attend to either area. I feel a small settling as I choose to include my hands.", "Can you feel a difference between ‘I can’ and ‘I’ve decided’?"],
        intermediate: ["Hold the trio together. Afterwards, recall what care and confidence felt like and identify what resolve contributed.", "With care and confidence I could still choose either focus. With resolve as well, I feel ready to widen my attention.", "Which felt detail gave the third quality its own role?"],
        advanced: ["Use + for qualities experienced together. Compare what the pair leaves open with what the trio settles, then test another possible reading.", "I use D for devotion, C for confidence and R for resolve. D + C leaves two options open. In D + C + R I settle on one, though either focus could fit that trio.", "Can your notation show a decision while leaving the particular focus open?"],
        transfer: ["As an urge to rush arises, try restraint, patience and composure together.", "I let the impulse pass, give myself time and notice a little steadiness.", "With restraint and patience I can wait while still feeling tense. Composure changes the way the wait feels.", "R means restraint, P patience and C composure. R + P and R + P + C both allow waiting. My shoulders ease only when I also feel C."]
      },
      "square": {
        focus: "Separate four felt roles",
        setup: "You can stay with the feeling in your chest for this breath or aim to follow it for several. Try devotion, confidence, resolve and ambition together.",
        beginner: ["Invite all four together. As you exhale, look for a trace of each, allowing one to be faint or missing.", "I care about the practice, feel able to stay and choose this breath. The wish to follow several breaths is faint.", "Which of the four was hardest to recognise?"],
        intermediate: ["Compare the two qualities you most easily confuse. Keep the other two available as you do.", "I still care and feel capable. Resolve feels like choosing this breath, while ambition feels like wanting to sustain that attention for several.", "Could you keep the first decision even if the larger aim disappeared?"],
        advanced: ["Mark each quality by its initial. Use ✓ for clear and ? for uncertain, then test what you can conclude from the four marks.", "I get D✓ C✓ R✓ A? for devotion, confidence, resolve and ambition. I can recover my decision to stay for this breath from R. That leaves the wish for a longer run uncertain.", "What fresh clue would let you change A? to A✓?"],
        transfer: ["When you feel ready to begin again, try commitment, initiation, discipline and restraint together.", "I feel willing to return, begin, repeat the practice and let the breath turn in its own time.", "Initiation feels like readiness to begin this pass. Discipline feels like willingness to make another pass when the next breath comes.", "I mark commitment C, initiation I, discipline D and restraint R. C✓ I✓ D? R✓ fits being ready to begin and willing to wait, with repetition still unclear."]
      },
      "pentagon": {
        focus: "Include the quietest quality",
        setup: "Rest attention at the heart and notice your willingness to keep returning there. Invite devotion, confidence, resolve, ambition and commitment.",
        beginner: ["Give all five room through one breath. Let the quietest have a turn in your attention while the others remain available.", "I care, feel capable, choose to stay and want to deepen my attention. When I listen for commitment, I find a faint willingness to return if I drift.", "Can a quiet quality remain recognisable without becoming as strong as the others?"],
        intermediate: ["Compare the wish to reach further with the willingness to return. Notice what happens to the other qualities when you attend to the quieter one.", "Ambition draws me towards a steadier focus. When I attend to commitment I feel ready to return after a distraction, and my confidence stays.", "Which quality stayed available as your attention shifted?"],
        advanced: ["Choose one letter per quality and record which you can recognise before and after widening attention. Count only those with a felt clue.", "I use D for devotion, C for confidence, R for resolve, A for ambition and K for commitment. My clear set grows from {D,C,R,A} to {D,C,R,A,K}. Only K is new.", "Did the fifth quality become recognisable while all four earlier ones remained?"],
        transfer: ["As you notice a tendency to hurry through the practice, try discipline, restraint, patience, composure and endurance.", "I feel ready to repeat the exercise, willing to hold back and able to wait. I notice a little calm and the sense that I can keep going.", "When I give composure room, the pace feels less hurried. Endurance is still easy to recognise.", "I use D, R, P, C and E in the order given. {D,R,P,E} becomes {D,P,C,E}. I gained C and lost R, so I still recognise four."]
      },
      "hexagon": {
        focus: "Distinguish time from intensity",
        setup: "Notice how clearly you feel your intention to be here. Devotion leads confidence, resolve, ambition and commitment.",
        beginner: ["Follow the pointer across all five on the inhale and again on the exhale. Linger a little longer on the underlined quality each time.", "I linger over the feeling of care, pass through the other four and begin again with that same care on the exhale.", "Did you make two passes, with the same longer turn in each?"],
        intermediate: ["Compare the time you give the lead with how vivid it feels. Repeat when the longer turn moves to another quality.", "Devotion gets more time, yet my decision to stay present feels clearest. When confidence takes the longer turn, that decision still stands out.", "Did the clearest quality change when the longer turn moved?"],
        advanced: ["Let T mean time offered by the guide and V mean how vivid a quality feels. Test the idea that a longer turn always makes a quality clearer.", "For devotion D and resolve R, I find T(D) > T(R) but V(D) < V(R). That one reversal is enough to question the rule.", "When R leads, can you predict the timing while leaving the felt result open?"],
        transfer: ["As you notice the urge to reposition your hands, try patience as the longer turn beside composure, endurance, authorship and devotion.", "I follow five turns twice, lingering on the willingness to wait.", "Patience receives more time, but the feeling that moving my hands is my choice stays clearest.", "I call patience P and authorship A. The guide gives T(P) > T(A) while I feel V(P) < V(A), where T is time and V is vividness."]
      },
      "heptagon": {
        focus: "Follow a changing reach",
        setup: "Rest your palms and notice the area in which you feel care. Devotion leads, with confidence, resolve, ambition and commitment in the background.",
        beginner: ["Invite the lead to spread from the heart on the inhale and gather back on the exhale. Let the other four stay present.", "Care seems to reach from my chest to my palms as I breathe in. By the end I feel it mostly in my chest.", "How far did the feeling seem to reach, even if it stayed in one place?"],
        intermediate: ["Compare the reach of the lead with its strength. Check whether a companion remains easy to find as the lead gathers.", "The care felt wider in my palms without growing stronger. As it gathered, I could still feel my decision to stay with the breath.", "Which changed more clearly, the area you noticed or the intensity within it?"],
        advanced: ["List the places where you notice the lead at the start, turn and end. Compare the last set with the first.", "With C for chest and P for palms I find {C} → {C,P} → {C}. The last set equals the first, even though the reach changed in between.", "If one palm still carried the feeling, how would you revise the last set?"],
        transfer: ["With your fingers resting lightly, let composure spread and gather beside endurance, authorship, devotion and confidence.", "I feel steadiness move into my fingers and partly return.", "The steadiness reaches my fingers on the inhale. Some stays there as I exhale, while confidence feels unchanged.", "With C for chest and F for fingers, I get {C} → {C,F} → {C,F}. The final reach differs from the start even though the feeling eased."]
      },
      "octagon": {
        focus: "Pass the lead",
        setup: "As you return from a distraction, devotion hands over to confidence. Resolve, ambition and commitment stay in the blend.",
        beginner: ["Let the first quality come forward as you inhale. On the exhale, let it soften as the second comes forward beside it.", "I begin with the wish to give this moment my care. As I breathe out, I feel more aware of being able to return.", "Can you still find some care after confidence takes the lead?"],
        intermediate: ["Notice when the two feel equally prominent, if they do. Within the same five, compare the end of this breath with the next inhale.", "Near the end of my exhale, confidence overtakes devotion. On the next inhale I recognise that same confidence straight away.", "Did the handover you felt coincide with the shading, or come earlier or later?"],
        advanced: ["Write the lead at each inhale and the receiver at each exhale. Within one group of five, use the receiver to predict the next lead.", "I label devotion D, confidence C and resolve R. The guide gives D → C, so I expect C next. C → R confirms that start and gives me the next prediction.", "At a fresh blend, read the new lead from the star. Would your previous prediction still fit?"],
        transfer: ["When you feel an urge to hurry, let restraint pass to patience, with composure, endurance and authorship behind them.", "I ease back from holding myself still into giving the feeling time to settle.", "Patience is more evident at the end and still leads as the next breath begins. Restraint remains faintly present.", "With R for restraint, P for patience and C for composure, R → P predicts P → C in this order. I check the new lead before following the second handover."]
      },
      "prism": {
        focus: "Move a pair together",
        setup: "You have chosen to keep your attention near the heart. Devotion and confidence move together beside resolve, ambition and commitment.",
        beginner: ["Invite both members of the highlighted pair forward on the inhale. Let both ease on the exhale while keeping the other three available.", "Care for this moment and the sense that I can stay present rise together. As they settle, I can still feel my decision to stay.", "Could you recognise both members of the pair as they eased?"],
        intermediate: ["Compare the timing of the two changes. On the next breath within the same five, notice which member of the pair carries over.", "Care comes forward first and confidence follows a moment later. Confidence remains in the next pair, now alongside resolve.", "Which quality stayed in the pair, and which one took a supporting role?"],
        advanced: ["Use braces for the two qualities moving together. Find the shared member of successive pairs, then predict the next pair in the same order.", "D, C, R and A stand for devotion, confidence, resolve and ambition. {D,C} and {C,R} share C. A one-place shift predicts {R,A} next.", "Can you distinguish a correct prediction of the highlighted pair from a felt difference in timing?"],
        transfer: ["As you prepare for another pass through the blend, let discipline and restraint rise and settle beside patience, composure and endurance.", "I feel willing to repeat the practice and to hold back the urge to rush. Both ease as I breathe out.", "Restraint eases first. In the next pair it rises again, this time with patience.", "I use D for discipline, R for restraint and P for patience. {D,R} → {R,P} keeps R. Its partner changed even though the pair still moves together."]
      },
      "cube": {
        focus: "Reverse two pairs",
        setup: "Attend to the wish to deepen your practice. Devotion and confidence form one pair, resolve and ambition the other. Commitment stays steady.",
        beginner: ["Follow the rising pair as the other eases on the inhale. Reverse their roles on the exhale, keeping the fifth quality within reach.", "Care and confidence come forward as decision and ambition soften. As they trade back, I can still feel willing to return if I drift.", "Which quality was meant to stay steady through both halves?"],
        intermediate: ["Compare the two pairs at the end of each phase. Revisit the fifth quality and see whether it changed with either pair.", "By the turn I feel mostly care and confidence. By the end my decision and ambition stand out, while commitment feels much the same.", "Did both pairs change emphasis, or did one simply disappear from attention?"],
        advanced: ["Name the pairs A and B in the order given and the steady quality K. Use arrows for emphasis and = for steady. Predict the exhale by reversing the arrows.", "I read the inhale as A↑ B↓ K=. Reversing the two changes gives A↓ B↑ K= on the exhale. I check K separately before keeping the equals sign.", "If commitment also rose on the exhale, which symbol would have to change?"],
        transfer: ["As you decide whether to shift your posture, try patience and composure against endurance and authorship, with devotion steady.", "I let waiting and steadiness come forward, then ease as effort and choice return. Care stays in view.", "The two pairs exchange prominence. I also notice care strengthen slightly when I feel free to change my posture.", "A and B name the two pairs in order, D means devotion. I get A↑ B↓ D= then A↓ B↑ D↑. The pairs reversed, but my steady reference moved."]
      },
      "dodecahedron": {
        focus: "Unwind two layers",
        setup: "Keep devotion central at the heart as you choose a focus. Confidence and resolve form the first layer, ambition and commitment the second.",
        beginner: ["Keep the centre steady. Include one pair in each half of the inhale, then gather the second pair first and the first pair last on the exhale.", "I keep care at the centre. I widen into feeling able and choosing to stay, then into reaching further and returning if I drift. I gather that second pair first.", "Which pair did you include last and gather first?"],
        intermediate: ["Compare the midpoint of the inhale with the midpoint of the exhale. Find the centre and check which layer is still prominent at both moments.", "Halfway in, confidence and resolve are already clear. Halfway out, ambition and commitment have eased, leaving confidence and resolve clear again.", "Can you recognise the same layer on the way out even though you reached it from a different direction?"],
        advanced: ["Call the centre D, the first pair A and the second B. Use + for layers in the foreground. Reconstruct the return by removing the most recent layer first.", "I trace D → D+A → D+A+B → D+A → D. Removing B first predicts D+A at both midpoints. I check whether my experience agrees.", "What would D+B at the second midpoint tell you about the order in which you gathered the pairs?"],
        transfer: ["With the decision to begin another pass, keep resolve central. Widen to ambition and commitment, then to initiation and discipline.", "I keep my decision in view, add the two layers and ease initiation and discipline first.", "Wanting to reach further and return to practice is clear at both midpoints. Readiness to begin and repeat is strongest at the turn.", "R is resolve, A the first layer and B the second. R+A+B → R+A → R undoes the widening in reverse. R+B in the middle would mean I gathered A first."]
      },
      "icosahedron": {
        focus: "Nest two rhythms",
        setup: "Notice two rhythms of attention in a single breath. Devotion follows one long swell and confidence two shorter swells. Resolve, ambition and commitment stay steady.",
        beginner: ["Keep one ordinary breath. Let the first quality grow all the way in and soften all the way out. Let the second swell and ease once during each half.", "Care grows through my inhale while confidence rises and settles. As care eases on my exhale, confidence rises and settles again.", "Can you follow the quicker changes without adding extra breaths?"],
        intermediate: ["Compare the two qualities just as the inhale turns into the exhale. Then notice what the quicker quality does while the slower one is fading.", "Care is at its fullest when confidence has already settled. During the exhale confidence rises again even as care softens.", "When the quicker quality peaked the second time, was the slower one rising or easing?"],
        advanced: ["Count complete rises and falls in a single breath. Give each role a letter and use the counts to predict where the quicker peaks occur.", "With S for slow and Q for quick, I count S = 1 and Q = 2. I expect one Q peak near the middle of each phase, with the S peak between them at the turn.", "If the exhale lasts longer, does the count change, or does the second quick swell take more time?"],
        transfer: ["As you notice the effort of staying present, let composure swell once and endurance twice, with authorship, devotion and confidence behind them.", "I feel steadiness widen and ease. Inside that movement I invite two brief swells of willingness to keep going.", "At the turn my steadiness is clearest. I notice the second swell of effort less clearly than the first.", "I use S for slow and Q for quick. The guide gives S = 1, Q = 2. I record one clear Q peak and one ?, leaving the felt count open."]
      },
      "geodesic": {
        focus: "Distinguish two small changes",
        setup: "Notice the smallest change you can feel in the care you bring to this breath. Devotion changes in two steps beside steady confidence. Resolve, ambition and commitment remain present.",
        beginner: ["Let the first quality come forward a little, stay there, then come forward a little more as you inhale. Retrace those steps on the exhale beside the second quality.", "I notice a little more care, a brief steady patch and another small lift. I feel one clear easing on the way back and am unsure about the next.", "Was there a moment of steady emphasis between the two changes? Keep breathing through it."],
        intermediate: ["Compare the first small shift with the second using the same reference. Check that the reference itself felt steady before judging the difference.", "Against quiet confidence, the first increase in care is clear. The second is harder to distinguish, though confidence still feels much the same.", "Could the change you noticed have come from a shift in the reference instead?"],
        advanced: ["Use 0, 1 and 2 as labels for distinguishable shades of emphasis. Compare the sequence with its reverse and mark any step you cannot recover.", "For devotion I trace 0 → 1 → 2 → ? → 0 beside steady confidence. The return to 0 is clear. I cannot confirm that I passed through the same middle shade.", "Does a return to the starting shade prove that you recognised both steps on the way back?"],
        transfer: ["As you choose where to rest your attention, tune authorship beside steady devotion, with confidence, resolve and ambition present.", "The feeling that this is my choice comes forward twice in small steps, then settles back.", "I recognise the middle shade in both directions. Care stays about as clear while my sense of choice changes.", "I use 0, 1 and 2 for three shades of authorship. My sequence 0 → 1 → 2 → 1 → 0 reads the same backwards. The size of each shift is still unknown."]
      },
      "sphere": {
        focus: "Find a choice through five",
        setup: "Notice whether you would like to keep your hands still or open them. Try devotion, confidence, resolve, ambition and commitment, entering through a different quality each breath.",
        beginner: ["Enter through the highlighted quality on the inhale and widen to all five. As you exhale, gather them into a felt sense of being able to choose.", "I start with care for my own comfort. As I take in the whole blend, I feel free to let my hands open.", "Can you name a choice that feels available, even if you decide nothing yet?"],
        intermediate: ["Within the same five, enter through a different quality on the next breath. Compare both the feeling of the whole and the choice that comes to mind.", "Through devotion I notice a wish for ease. Through confidence I feel able to act on it. Both routes leave me willing to open my hands.", "Which part changed with the starting point, and what did you recover both times?"],
        advanced: ["Give the whole blend a sign. Map two starting qualities through it to a choice. Predict what a third entry will bring, then check.", "H means the five together, D devotion and C confidence. D → H → open hands and C → H → open hands suggest the same choice. I enter through resolve next to see if it holds.", "If the third route leads to a different choice, how far does your original rule still apply?"],
        transfer: ["Consider resting attention at the heart or widening it. Use patience, composure, endurance, authorship and devotion. Compare entering through patience and then composure.", "I begin with waiting, include all five and feel free to stay with the heart.", "Through patience I feel willing to stay with the heart. Through composure I realise I could widen my attention. Both feel like choices I can make.", "With H for the whole, P for patience and C for composure, P → H → stay differs from C → H → widen. I recover a sense of choice without recovering the same decision."]
      }
    },
    stream: {
      "circle": {
        focus: "Catch one direction of change",
        setup: "2-back. Imagine three results, one per breath, with equal time and other conditions fixed within each test. More sun leaves less ice, a wider net catches more leaves, then stronger wind leaves a shirt less wet.",
        beginner: ["Let each picture arrive on the inhale. On the first two exhales remember what went with what, then on the third bring back the ice.", "I see the shirt drying. Like the ice in the sun, there is less of something left.", "Which picture belongs with breath 3? If the net came back, count two steps back from the shirt."],
        intermediate: ["On each inhale pick out what increases and what happens to the amount left or caught. On exhale 3, compare the roles in scenes 3 and 1.", "I pair wind with sunshine and water left with ice left. In both scenes a stronger input goes with less remaining, even though the materials change differently.", "If you tracked water lost instead of water left, which way would your comparison go?"],
        advanced: ["On each inhale use −1 for opposite changes and +1 for changes together. On exhale 3 multiply the current sign by the one n breaths ago to get C(n). Try 2-back first, then 1-back.", "My signs are (−1, +1, −1). I get C(2) = (−1) × (−1) = +1 for agreement, but C(1) = (−1) × (+1) = −1 for disagreement. Here C(2) = −C(1).", "Replace the net with a wider drain leaving less water. Which comparison changes, and would C(2) still equal −C(1)?"],
        transfer: ["1-back. On breath 1 a child follows a fox. On breath 2 the fox follows the child. What happened to the link?", "I see the same two figures, but the leader has changed.", "I remember who follows whom. The two have exchanged roles.", "I use → for follows. Child → fox becomes fox → child. Reversing the arrow twice restores the first link."]
      },
      "half-circle": {
        focus: "Separate two independent comparisons",
        setup: "1-back. On breath 1 a red balloon floats higher and farther left than a blue one. On breath 2 red drifts to the right of blue while staying higher.",
        beginner: ["Inhale each picture. On the first exhale remember where red sits, then on the second notice what moves and what stays.", "I see red cross the sky above blue. It stays on top even as it changes sides.", "Can you picture the change with your fingers, keeping the red finger higher?"],
        intermediate: ["On each inhale ask two separate questions about red relative to blue. On exhale 2 compare height first, then side.", "I keep red as my starting point. Higher stays higher, yet left becomes right. Saying blue is lower would only repeat my first comparison.", "Could the balloons swap heights while keeping the same left and right positions?"],
        advanced: ["On the inhale form a pair (height, side) for red relative to blue. Use +1 for higher or right and −1 for lower or left. On exhale 2 encode the change.", "I hold (+1, −1) and (+1, +1) together. My rule for this crossing is T(h, s) = (h, −s), so only the side sign flips.", "Apply T to a lower balloon on the right. Where does it finish?"],
        transfer: ["1-back. A violin starts before a flute and sounds softer. Next time the violin still starts first but sounds louder.", "I still hear the violin first. This time it stands out.", "I compare timing and loudness separately. Only loudness reverses.", "I record (starts first, louder), using 1 for yes and 0 for no. (1, 0) becomes (1, 1), a switch in the second answer only."]
      },
      "triangle": {
        focus: "Check the third pair",
        setup: "1-back. In a rehearsal a singer, a drummer and a dancer can all see each other. On breath 2 a screen blocks only the view between singer and dancer.",
        beginner: ["Take in the people on each inhale. On exhale 1 picture their exchanged glances. On exhale 2 find the missing glance.", "I can still see the drummer watching both performers. The singer and dancer can no longer meet each other’s eyes.", "Can you trace the three looks with a fingertip and stop at the blocked one?"],
        intermediate: ["On each inhale trace singer to drummer, drummer to dancer and dancer back to singer. On exhale 2 compare the two routes between singer and dancer.", "I can still pass a nod through the drummer. The direct glance has gone, so seeing the same intermediary tells me nothing certain about the third pair.", "Which two sight lines would you need to check before relying on the drummer to relay a cue?"],
        advanced: ["On each inhale check singer–drummer, drummer–dancer and dancer–singer, in order. Use 1 for visible and 0 for blocked. On exhale 2 test whether a visual relay is still possible.", "I get (1, 1, 1) then (1, 1, 0). The first two sight lines are both required for the relay. Their product stays 1 × 1 = 1 even though direct visibility drops to 0.", "If the drummer also loses sight of the dancer, which sign changes and what becomes of the product?"],
        transfer: ["1-back. A key opens a chest, the chest holds a map and the map pictures that key. The next map in the chest pictures a boat instead.", "I see a map inside the chest again. The little picture of the key is gone.", "The key still opens the chest and the chest still holds a map. Only the link from the map back to the key has changed.", "I mark 1 for yes and 0 for no, testing opens, holds, then depicts key. (1, 1, 1) → (1, 1, 0) shows that the first two facts alone cannot establish the third."]
      },
      "square": {
        focus: "Trace two routes between endpoints",
        setup: "2-back. On breath 1 go from gate to pond via roses or shed. On 2 go from beach to pier via café or dunes. On 3 revisit the garden with only the stretch from roses to pond closed.",
        beginner: ["Inhale each place. On each exhale let your eye follow a path. On the third, recall the first garden and look for a way through.", "I used to walk past the roses. I can still get from the gate to the pond by the shed.", "Did you finish at the original pond or follow the more recent path to the pier?"],
        intermediate: ["On each inhale follow both paths from their common start to their common finish. On exhale 3 check the four garden links against breath 1.", "I can still walk from gate to roses, but the next stretch fails. Both stretches through the shed still work, so one complete route survives.", "If you only knew that someone reached the pond, could you tell which stretch was closed?"],
        advanced: ["On each inhale give each stretch 1 for open or 0 for closed. Multiply along each route and hold the two products. On exhale 3 compare the garden pairs.", "I read roses then shed. My pair changes from (1, 1) to (1 × 0, 1 × 1) = (0, 1). The sum falls from 2 to 1, still above zero.", "Can you close a different stretch and get the same pair? Recovering the failed route may still leave two possible breaks."],
        transfer: ["1-back. A deckhand receives an order twice, through a runner and a speaking tube. Next the captain repeats the order, but the runner stays put and the tube is blocked.", "I remember two ways to hear the order. Now neither brings it through.", "I keep the same sender and receiver. Both routes fail, even though the captain still gives the order.", "With 1 for arrival by that route and 0 for failure, (runner, tube) goes from (1, 1) to (0, 0). Their sum is zero, so neither delivers."]
      },
      "pentagon": {
        focus: "Hold one reference steady",
        setup: "1-back. Picture five beads in a loop, pearl, red, wood, glass, blue. The pearl is 5 mm wide, red 3 mm and blue 7 mm. On breath 2 replace red with an 8 mm red bead.",
        beginner: ["Inhale the loop with the pearl between red and blue. On the second exhale bring the first loop back and look at the pearl again.", "I remember the pearl looking big beside red and small beside blue. Now it looks small beside both.", "Did the pearl itself shrink? Trace the string from red through wood and glass to blue to locate the same neighbours."],
        intermediate: ["On each inhale fix the pearl and compare it with each neighbour. Close the loop through wood and glass. On exhale 2 find which comparison reversed.", "I compare pearl with red, then pearl with blue. Replacing red changes only the first judgement. The far side still runs through the same two beads.", "Starting with the original loop, how could you make the pearl larger than both neighbours by replacing only the blue bead?"],
        advanced: ["On each inhale subtract each neighbour’s width from the pearl’s, red first. On exhale 2 compare both signed gaps in millimetres.", "I get (5 − 3, 5 − 7) = (2, −2), then (−3, −2). Adding 5 to red subtracts 5 from the first gap and leaves the second fixed.", "Which replacement width would make the first gap zero? What would that look like?"],
        transfer: ["1-back. Five singers stand in a ring, alto, bass, tenor, lead, soprano. The alto sings louder than the bass and softer than the soprano. Only the soprano softens until quieter than the alto.", "The alto sounds stronger beside both neighbours now.", "I hold the alto’s voice steady. Only the comparison to the soprano flips, with tenor and lead still linking the far side of the ring.", "I use + when the alto is louder and − when softer. In bass then soprano order, (+, −) → (+, +) reverses just the second comparison."]
      },
      "hexagon": {
        focus: "Follow a change through a relay",
        setup: "1-back. A child turns a crank. The crank spins a gear that winds a cord. The cord raises a flag, ringing a bell that cues the child to repeat. On breath 2 the gear slips and the cord stays still.",
        beginner: ["Inhale the little machine in motion. On exhale 1 follow it back to the child. On exhale 2 remember the first run and find where motion stops.", "I can still see the gear turning. This time the flag stays down and I miss the bell.", "What is the last moving part you can see before the still cord?"],
        intermediate: ["On each inhale trace the six links around the loop. On exhale 2 compare what reaches the gear with what leaves it.", "I see the crank still drive the gear. The gear loses its grip on the cord, so the flag cannot rise and the child gets no bell cue to repeat the turn.", "If you only heard silence, could the fault have been at the bell instead? What observation separates those explanations?"],
        advanced: ["On each inhale name G for gear turning, K for gear gripping the cord and W for cord winding. Use 1 for yes and 0 for no. On exhale 2 test the toy’s rule W = G × K.", "I hold 1 × 1 = 1 against 1 × 0 = 0. I can trace the lost winding forward to the silent bell, but W = 0 alone cannot identify a slipping gear.", "Give another pair (G, K) that predicts no winding. Which part would you watch to distinguish it?"],
        transfer: ["1-back. Pass a cue from caller to drummer to dancer to lantern bearer to singer to trumpeter and back to caller. Next time the dancer hears the drum but gives no signal to light the lantern.", "I hear the same beat and then the lantern stays dark.", "I find the break between dancer and lantern bearer. The drummer’s signal arrived, but the return to the caller never begins.", "For the dancer’s (received, passed on), 1 means yes. (1, 1) → (1, 0) breaks the loop even though the input holds."]
      },
      "heptagon": {
        focus: "Let the frame change meaning",
        setup: "1-back. Lay seven words in a ring and read from “We”. Breath 1 gives “We reached the bank beside the river.” Breath 2 gives “We reached the bank to deposit coins.”",
        beginner: ["On the inhale let the sentence form a picture. On exhale 2 listen again for the word that stayed the same while its picture changed.", "I hear “bank” both times. First I see mud and water, then a counter and a bag of coins.", "Can you keep the sound of “bank” still while the scene around it changes?"],
        intermediate: ["On each inhale keep “bank” between the three words before it and three after it. On exhale 2 compare the clues on each side.", "I hear the same opening, “We reached the”. The three words after “bank” shift my likely reading from a river’s edge to a place for money.", "Cover the final three words. What could you still say with confidence about the meaning?"],
        advanced: ["On each inhale let M(L, R) be your most likely meaning of “bank” given the left and right groups of words. On exhale 2 hold L fixed and compare the results.", "I set L = “We reached the”. M(L, “beside the river”) suggests a shore, while M(L, “to deposit coins”) suggests a financial institution. Only R changed.", "Try M(L, “just before dusk”). Would a question mark be a better result than either earlier meaning?"],
        transfer: ["1-back. Read two seven-word rings. “She spotted the bat above the cave.” Then “She spotted the bat beside the wickets.”", "First I picture wings. Then I picture a cricket bat.", "The sound and the opening stay the same. Wickets suggest sport where the cave suggested an animal, though neither clue settles it completely.", "I use B(context) for my likely reading. B(cave) ≈ animal and B(wickets) ≈ cricket bat. A flying bat above the pitch would overturn my second guess."]
      },
      "octagon": {
        focus: "Align two moving tracks",
        setup: "1-back. On four beats, two hands both move low, high, high, low. On the next breath the right hand goes low, low, high, low while the left repeats its first pattern.",
        beginner: ["Inhale each little dance from the first beat to the last. On exhale 2 remember the earlier movement and find where the hands part.", "I see both hands start and finish together. The second time one hand waits before it rises.", "Can you find the beat when one hand is high and the other still low?"],
        intermediate: ["On each inhale line up both starts and both finishes. Follow each hand forwards. On exhale 2 compare the three movements between beats.", "I see both rise, hold and drop at first. Now the right hand holds while the left rises, rises while the left holds, then drops with it.", "One hand changed position on only one beat. Why did that alter two movements?"],
        advanced: ["On each inhale encode each move as +1 for rise, 0 for hold or −1 for fall. On exhale 2 subtract the left moves from the right in matching positions.", "I get (0, 0, 0) at first. Now (0, +1, −1) minus (+1, 0, −1) gives (−1, +1, 0). The two differences cancel by the finish.", "Would a sum of zero prove that the hands moved together throughout? Point to the two entries that decide it."],
        transfer: ["1-back. Two melodies each play low, middle, high, middle. Next time only the second melody changes, to low, middle, middle, middle.", "I hear the tunes climb together at first. On the return I hear the high point in one tune only.", "Both still rise on the first step. One then holds through the other’s rise and fall, even though both finish on the same note.", "I mark 1 when the two moves agree and 0 otherwise. (1, 1, 1) becomes (1, 0, 0), so a shared finish can hide two disagreements."]
      },
      "prism": {
        focus: "Pair the roles of two triangles",
        setup: "1-back. Picture a painter using a brush to mark a wall and a skater using a blade to mark ice. On breath 2 the skater still moves over the ice, but the blade leaves no visible line.",
        beginner: ["Inhale both scenes together, seeing each person, tool and surface. On exhale 2 recall the first pair of marks.", "I see brush on wall and blade on ice. I used to see a trail behind each. Now I can only see the paint.", "Can you point to the counterpart of the brush even after the ice trail disappears?"],
        intermediate: ["On each inhale link each person to a tool and a surface, then check the mark between tool and surface. On exhale 2 compare the three pairs of roles.", "I pair painter with skater, brush with blade and wall with ice. The skater still uses the blade and travels over ice, but the visible mark no longer carries across the analogy.", "Which role pairing still makes sense even though the effect of the tool has changed?"],
        advanced: ["On each inhale record three links per triangle, person uses tool, person works on surface, tool leaves a mark. Use 1 for yes and 0 for no. On exhale 2 compare the triples.", "My painter and skater both start at (1, 1, 1). The skater becomes (1, 1, 0). Subtracting skater from painter now gives (0, 0, 1), locating the one mismatch.", "Would a zero difference tell you both tools left a mark? Try two invisible marks."],
        transfer: ["1-back. A bird brings a twig to a nest and a builder brings a brick to a wall. Both pieces fit. Next time only the brick fails to fit.", "I see two builders bringing materials. Only the twig fits this time.", "I pair carriers, materials and destinations. Both deliveries happen, yet only the twig still fits its destination.", "I record (carries material, reaches destination, material fits) with 1 for yes and 0 for no. Bird (1, 1, 1) and builder (1, 1, 0) differ only in the final link."]
      },
      "cube": {
        focus: "Check neighbours across two loops",
        setup: "1-back. Compare a circular walk past oak, gate, lake, mill with four postcards in the same loop. On breath 2 swap the gate and lake cards, leaving the walk unchanged.",
        beginner: ["Inhale both loops and mentally return from mill to oak. On exhale 2 remember which picture came after the oak the first time.", "I still see all four places on the cards. Now my eye goes straight from oak to lake, skipping the gate.", "Which card still comes just before the oak?"],
        intermediate: ["On each inhale pair every place with its postcard. On exhale 2 check each neighbouring pair around the walk against the cards, allowing either direction.", "I can still match all four pictures. On the cards gate still touches lake and mill still touches oak, but oak has lost gate and lake has lost mill.", "If you now required the same walking direction as well, which of those two surviving pairs would fail?"],
        advanced: ["On each inhale mark 1 for each original neighbour pair still touching in either order, 0 otherwise. Start at oak–gate. On exhale 2 compare the four answers.", "I change (1, 1, 1, 1) to (0, 1, 0, 1). Requiring the original direction gives (0, 0, 0, 1) because gate–lake has reversed.", "Start again with the original cards and reverse the entire loop. How many pairs survive each test?"],
        transfer: ["1-back. A four-step dance repeats clap, bow, turn, wave. Four cue lights match the steps. On the next breath the lights start at turn and keep the same circular order.", "I see a different first light, yet bow still leads into turn.", "I pair each light to its step. The starting point shifts by two, but every next-step pairing survives when I trace around the loop.", "I number the cues 1 to 4. (1, 2, 3, 4) → (3, 4, 1, 2) shifts by two places. Repeating it restores the original start."]
      },
      "dodecahedron": {
        focus: "Count one shared boundary once",
        setup: "1-back. A lantern has twelve pentagonal panels and one gold strip per seam. Trace two neighbouring faces, F2 and F3. On breath 2 only the strip along their shared edge peels away.",
        beginner: ["Inhale the two panels and follow the same gold strip with your eye. On exhale 2 recall how the lantern looked before it peeled.", "I see a gap in the outline of each panel. My finger finds just one bare seam.", "If you had one replacement strip, where would you put it to restore both outlines?"],
        intermediate: ["On each inhale trace the five sides of one face, then the five of its neighbour. On exhale 2 compare the two counts and locate the overlap.", "Both panels drop from five gold sides to four. They share the same missing side, so I need one strip. Their other eight sides still have trim.", "Would peeling a different strip from each panel give the same two counts? What would look different?"],
        advanced: ["On each inhale let L and R count trimmed sides on the two faces. Let S be 1 if their shared strip is present and 0 otherwise. On exhale 2 compare distinct strips using L + R − S.", "I get 5 + 5 − 1 = 9 before and 4 + 4 − 0 = 8 after. Each face loses one, but the pair loses only one physical strip.", "Keep both readings at four and let S = 1. How many separate strips would have gone missing?"],
        transfer: ["1-back. Every side of two adjacent pentagonal rooms has an open door, including their shared door. On breath 2 only the shared door shuts.", "I lose the doorway from both rooms at once.", "Each room now has four open doors. The direct passage between these two rooms alone has changed.", "I count distinct open doors as the two room counts minus the shared opening. The total drops from 9 to 8, while the sum of room counts drops from 10 to 8."]
      },
      "icosahedron": {
        focus: "Read along and across one edge",
        setup: "1-back. On a model globe two triangular tents share a zip between poles V1 and V2. A ribbon runs along the zip and a mouse can cross between tents. On breath 2 close the zip, leaving the ribbon in place.",
        beginner: ["Inhale the seam and the tents on either side. On exhale 2 trace the ribbon, then imagine the mouse trying the earlier crossing.", "I can still run my eye from pole to pole. The mouse can no longer get straight through.", "Can you trace the two journeys with your finger, first along the line and then across it?"],
        intermediate: ["On each inhale find both endpoints and both triangular faces. On exhale 2 compare the connection between poles with the passage between faces.", "The poles are still joined. The tents still share an edge, but the mouse has lost its direct crossing. Sharing a boundary and being able to cross it are separate tests.", "Would a mouse arriving by another tent show that this zip was open?"],
        advanced: ["On each inhale use (L, C) for an intact lengthwise ribbon and an open crossing. Use 1 for yes and 0 for no. On exhale 2 compare both readings of the same edge.", "I get (1, 1) → (1, 0). For this seam, closing acts as T(L, C) = (L, 0). The edge still has the same endpoints and borders the same faces.", "Can T recover the previous crossing state from the final pair alone? Try starting with the zip already closed."],
        transfer: ["1-back. Two triangular fields share a fence with a white stripe along it and an open gate. On breath 2 remove the stripe but leave the gate open.", "I lose the white line. I can still walk from field to field.", "The marking along the fence goes away, while the fence and passage between the fields stay in place.", "I use 1 for present and 0 for absent. The pair (stripe, passage) goes from (1, 1) to (0, 1). The first entry changes here, where closing the zip changed the second."]
      },
      "geodesic": {
        focus: "Test between the endpoints",
        setup: "2-back. On breath 1 picture a bridge with both ends 6 m above still water. On 2 imagine a different bridge at 4 m throughout. On 3 revisit the unchanged first bridge and measure its midpoint at 9 m.",
        beginner: ["Inhale each bridge in turn. On the third exhale recall the first two ends and let your eye travel through the new middle point.", "I see both ends as high as before. Now I see a rise in the middle that the two ends didn’t show.", "Were you given a flat bridge on breath 1, or did you fill in the middle yourself?"],
        intermediate: ["On each inhale trace one span through its midpoint, like V1 through V13 to V3 on the mesh. On exhale 3 see what the new reading adds to the two end readings from breath 1.", "I still finish level with my starting point. I have to climb at least three metres and descend at least three metres. The flat bridge belongs to breath 2.", "Does the middle reading show the highest point, or could another sample come out higher?"],
        advanced: ["On each inhale record heights from left to right in metres, with ? for a missing midpoint. On exhale 3 compare with breath 1 and compute each local change.", "I reopen (6, ?, 6) as (6, 9, 6). The two changes give +3 − 3 = 0 m net rise. Counting both uphill and downhill, I travel at least 3 + 3 = 6 m vertically.", "The 1-back bridge was flat. At 2-back, did the bridge change or just my knowledge of it? What else could another sample reveal?"],
        transfer: ["1-back. In steady light both ends of a strip of velvet look dark. On the next breath inspect the midpoint and find a bright silver patch.", "I see the ends stay dark with a bright patch between them.", "I can rule out an entirely dark strip. I cannot yet say how wide the silver patch is.", "I use 0 for dark and 1 for bright. (0, ?, 0) becomes (0, 1, 0). The new sample rules out a uniformly dark strip even though the end readings still agree."]
      },
      "sphere": {
        focus: "Test a rule everywhere",
        setup: "1-back. Imagine a blue or white bead at each of the globe’s 42 mesh points. Start with a triangle of blue, blue, white. On breath 2 swap both colours everywhere. Do the same neighbours still match?",
        beginner: ["Picture the same little triangle on both inhales. On exhale 2 remember the earlier colours and look for the pair that matched.", "I see white, white and blue now. The first two still go together, even though their colour changed.", "Find another triangle far away. Can you see whether its matching pairs stay together too?"],
        intermediate: ["On each inhale follow a matching pair and a mixed pair on your triangle. On exhale 2 compare what happens to each kind, then try the rule on a distant triangle.", "A matching pair still matches, and a mixed pair stays mixed. Those two cases cover every edge, even the ones I cannot see on the far side of the globe.", "If just one bead missed the swap, what would happen to every comparison along an edge touching it?"],
        advanced: ["On each inhale encode blue as 0 and white as 1. On exhale 2 apply the swap x → 1 − x at both ends of any edge, calling their original colours a and b.", "My new difference is (1 − a) − (1 − b) = −(a − b). Zero stays zero and a nonzero difference keeps its size but flips sign. The same pairs match across all 120 edges.", "Swap only one end of a matching edge. Which step in the argument now fails?"],
        transfer: ["1-back. All 42 beads start blue. On breath 2 only V1, an original corner with five neighbours, turns white. How much of the globe’s pattern survives?", "I see five unlike pairs around the white bead. Farther away the blue beads still match.", "Only edges touching V1 change. All five now link white to blue. One such edge is enough to disprove the claim that every pair still matches.", "I count matching edges with M. The count changes from M = 120 to M = 120 − 5 = 115. If I changed only V13 instead, its six neighbours would leave 114 matches."]
      }
    },
    encode: {
      "circle": {
        focus: "Give one image a home",
        setup: "Imagine a little brass wren perched on the chipped corner of your kitchen windowsill.",
        beginner: ["Choose an exact spot and settle the bird there as you breathe out.", "I see its claws gripping the chipped corner.", "Look away in imagination. What sits on that chip?"],
        intermediate: ["Revisit the same sill from the other end and compare what returns.", "I remember the bird from either end, but only the chip brings back its curled claws.", "Which detail belonged to the place and which to the bird?"],
        advanced: ["Use @ for “placed at” and test the reverse journey from the address.", "I store wren @ chip. Chip → wren works, but “sill” alone leaves its position uncertain.", "Can you recover the exact position without looking at your signs?"],
        transfer: ["Seat a blue marble in one fold of a curtain.", "I tuck it in the lowest fold.", "The curtain recalls blue, the fold recalls the whole marble.", "I number folds from the bottom and use @ for position. Marble @ fold 1. I test fold 1 → marble with my eyes closed."]
      },
      "half-circle": {
        focus: "Make one action a cue",
        setup: "Picture a brass wren on your windowsill. It spreads its wings when you turn its key.",
        beginner: ["Imagine winding once, then watch for the first movement.", "I turn the key and see two gold wings open.", "Which movement did you start?"],
        intermediate: ["Contrast touching the key with actually turning it.", "My touch recalls the key, but the twist recalls the wings opening.", "Can you start with just the twist and recover the response?"],
        advanced: ["Give the starting gesture and response different signs. Test a weaker gesture.", "I use T for twist and W for wings open. T → W, while touch alone leaves W uncertain.", "Does seeing W tell you how far the key turned?"],
        transfer: ["Give a paper lantern a cord that brings back its glow.", "I tug and see light through the paper.", "Holding the cord recalls its texture. Pulling recalls the glow.", "Pull → glow. I use ? for an untested response and write hold → ? until I check."]
      },
      "triangle": {
        focus: "Close the sequence",
        setup: "On the sill sits a clockwork wren. Turning its key opens a wing, the wing strikes a bell and the ring resets the key.",
        beginner: ["Replay one action per visit until the key is ready again.", "I turn, see the wing strike, then hear the ring return the key.", "What prepares the next turn?"],
        intermediate: ["Repeat the loop with a silent bell and locate the first missing reply.", "The wing still strikes, but silence leaves the key turned.", "Which actions happened before the break?"],
        advanced: ["Write three arrows, then remove one and predict where the loop stops.", "I mark turn → strike → ring → ready to turn. Muting the bell removes the ring that resets the key.", "Restore the sound. Can you recover the closing action unaided?"],
        transfer: ["At one desk, a stamp drops, makes a star and the star lifts the stamp.", "I watch the star raise the stamp for another press.", "Without ink the stamp drops but the star never lifts it.", "Drop → star → lift → ready to drop. No star breaks the return."]
      },
      "square": {
        focus: "Find a second entrance",
        setup: "On a sill, either turning a key or whistling opens a brass wren’s wing. The wing strikes a bell whose ring resets the key.",
        beginner: ["Start once with the key and once with a whistle. Watch both sequences finish.", "I whistle and see the same wing strike the bell and reset the key.", "Where do both starts meet?"],
        intermediate: ["Imagine the key cannot open the wing. Test the spare cue.", "The whistle still opens the wing, so I can recover the strike and the reset.", "Would the whistle help if the wing itself were stuck?"],
        advanced: ["Represent the two entrances and test a failure they share.", "I draw key → wing and whistle → wing, then wing → ring → key ready. Blocking the wing stops both.", "Which single broken link would spare the whistle route?"],
        transfer: ["A clap or a tap wakes a toy frog. It leaps and lands ready for a tap.", "I clap and watch it leap and land.", "A silent clap fails, while a tap still wakes the frog.", "Clap or tap → wake → leap → ready. Losing the leap defeats both starts."]
      },
      "pentagon": {
        focus: "Read the starting cue backwards",
        setup: "A key turn or whistle lifts a toy wren’s wing. The wing rings a bell and the ring resets the key. The wing marks the bell with a dot for a turn and a star for a whistle.",
        beginner: ["Start the wing twice and look at the mark left after each strike.", "I whistle, hear the bell and spot a tiny star.", "What mark would a key turn leave?"],
        intermediate: ["Cover the start of the scene and use just the final mark to recover it.", "I hear the same bell after either start, but the dot tells me I turned the key.", "Which information disappears if the mark rubs off?"],
        advanced: ["Encode the two routes with distinct marks and test whether you can reverse the code.", "I set K → • for key and W → ★ for whistle. A star recovers W, but a common mark would leave K or W.", "Can the ring alone select a unique start?"],
        transfer: ["A toy boat leaves a blue wake under sail and a white one under oars.", "I see blue trail behind the sail.", "From the white wake I recall rowing even with the boat hidden.", "Sail → blue, oars → white. If both fade to grey I mark the origin with ? until I can check."]
      },
      "hexagon": {
        focus: "Change what steers the action",
        setup: "A key turn opens a toy wren’s wing. It drags a feather along a curved slot to strike a bell. The ring resets the key.",
        beginner: ["Turn the key and follow the feather along the slot.", "I see it sweep left before the bell rings.", "Can you picture the bend before you hear the bell?"],
        intermediate: ["Keep the key turn identical and reverse the curve of the slot.", "The same turn now gives me a rightward sweep. The final ring stays familiar.", "Which part of the toy changed the path of the sweep?"],
        advanced: ["Write the trace as a function of the guide, holding the starting cue fixed.", "I call the sweep S. S(left slot) = left arc and S(right slot) = right arc, both after one turn.", "Could you recover the slot from the ring alone?"],
        transfer: ["Aim a marble through a movable chute on a mantel.", "I watch it roll into a cup.", "The same push reaches a bowl when I turn the chute.", "Landing(left) = cup, landing(right) = bowl. Swapping the guide swaps the target."]
      },
      "heptagon": {
        focus: "Vary one condition",
        setup: "On your sill, turn a brass wren’s key. A curved slot guides its wing feather to a bell. The feather glides over silk and skips over ribs in folded paper.",
        beginner: ["Picture one pass over each surface at the same sill.", "I see a smooth sweep, then feel three little catches.", "Can you recall what was under the feather each time?"],
        intermediate: ["Keep the key and curved slot unchanged while swapping only the surface.", "The sweep still ends at the bell, but the ribs divide it into short jolts.", "Did the path change, or the way the feather travelled it?"],
        advanced: ["Track shape and texture separately, then predict a return to silk.", "I write (arc, glide) → (arc, skips) on paper. Restoring silk should restore glide while the arc stays.", "Can skips alone tell you which way the arc bends?"],
        transfer: ["Imagine the same toy wheel rolling over glass and gravel.", "I hear a rattle on the gravel.", "The route is identical and only the second pass rattles.", "Path stays fixed. Sound(glass) = hush, sound(gravel) = rattle. I swap back to check."]
      },
      "octagon": {
        focus: "Separate two traces",
        setup: "On a sill, a toy wren’s feather sweeps left, leaving a blue line on paper and a groove in wax beneath it. Imagine some ink smudges.",
        beginner: ["Follow the blue line, then lift the paper and follow the groove.", "I see the bend above and feel it beneath my finger.", "Which single movement made both traces?"],
        intermediate: ["Smudge the ink and ask what you can still recover by touch.", "My eyes lose the turn, but the wax still tells me it bent left.", "Could the groove alone recover the colour?"],
        advanced: ["Give each result its own sign and record a missing reading without erasing the other.", "I use I for ink, G for groove and ? for unreadable. At the smudge I = ? and G = left. I predict a left bend beneath the smudge.", "What would you check before trusting that prediction?"],
        transfer: ["Picture a toy wheel leaving paint on a path and a rut in the soft clay underneath.", "I follow a green stripe and a low channel.", "Rain washes away green while the rut keeps the route.", "I mark the lost paint colour with ? and record rut = left bend. I recover the turn but leave the colour open."]
      },
      "prism": {
        focus: "Pair two complete traces",
        setup: "A toy wren on the sill draws a hook in ink above a matching wax groove. At the end of each trace return to its start.",
        beginner: ["Trace start, bend and end in each layer, returning to the start. Pair the points in order.", "I touch the notch under the first dot, the turn under the bend and the pit under the last dot.", "At the wax turn, which point do you see above?"],
        intermediate: ["Imagine the paper slides sideways after the stroke. Match the three roles again.", "The points no longer sit directly above one another, yet both bends still mark the change of direction.", "Which pairing survives a shift in position?"],
        advanced: ["Number each loop 1, 2, 3 for start, bend, end. Test whether crossing preserves the next step.", "I pair ink 2 with wax 2. Ink 1 → wax 1 → wax 2 gives the same result as ink 1 → ink 2 → wax 2.", "Can you show both routes from ink 3 back to wax 1?"],
        transfer: ["Pair three notes of a repeating tune with three flashes on a music box.", "I pair the opening, middle and closing notes with their flashes.", "A late middle flash still recalls the middle note.", "I number each note and flash in order. Note 3 ↔ flash 3 marks a pair. Both loops should return to pair 1 together."]
      },
      "cube": {
        focus: "Check a reading twice",
        setup: "At a window, a toy wren draws a hook on paper and presses a groove into wax beneath. Follow each start, bend and end, then check by sight or touch.",
        beginner: ["Follow start, turn, finish and check on each layer, then return to the start.", "I match both starts, turns and finishes, then pair looking at the ink with feeling the groove.", "Which two actions serve as the last pair?"],
        intermediate: ["Cover one bend in ink. Use the corresponding wax check to reconstruct it.", "I see a gap, feel a hook under it and uncover the paper to check my guess.", "What if the groove and line start in different places?"],
        advanced: ["Pair the four positions by role. Distinguish an unknown reading from two conflicting ones.", "I use ? for a hidden bend. If (eye, finger) = (?, left) I predict left. With (right, left) I first check the alignment.", "Which pair permits a tentative repair and which calls for another inspection?"],
        transfer: ["Match a drawn stitch with a raised copy. Each has a start, loop, knot and final check by sight or touch.", "I match start, loop, knot and inspection across the copies.", "A frayed loop is clearer in the raised copy.", "I write (drawing, raised copy). A missing reading (?, round) suggests round, but (square, round) calls for a second check."]
      },
      "dodecahedron": {
        focus: "Share an action across loops",
        setup: "A toy wren’s feather follows a guide. One loop runs from feather to guide to ink line to eye to gap and back to feather. The second runs through the same guide, then wax groove, finger and bump, back to feather.",
        beginner: ["Follow the shared action into each loop and let the final detail call the feather back.", "I watch the gap call the feather back for a touch of ink. Then I feel the bump call it back to smooth the wax.", "Can you name the same movement at the start of both?"],
        intermediate: ["Turn the shared guide, then separately imagine smudging only the ink.", "Turning the guide changes both curves. Smudging the line changes only what I can see.", "Which change must you carry into the neighbouring loop?"],
        advanced: ["Mark the shared link once, count distinct links locally and extend one neighbouring loop at a time.", "I call feather → guide the shared link F. My count is 5 + 5 − 1 = 9 distinct links. Changing F affects both loops.", "Can you recover both complete loops from F before adding another?"],
        transfer: ["On a loom, two loops start with shuttle pulling thread. Follow colour, eye, flaw or texture, hand, snag. Each calls the shuttle back.", "I start each loop with the same pull of thread.", "Changing thread changes both loops. Dimming the light changes my colour check.", "I count 9 distinct links for this pair and test each loop after changing the shared pull."]
      },
      "icosahedron": {
        focus: "Move between whole jobs",
        setup: "A toy wren draws ink on paper and presses wax below. Drawing and pressing share a guide, pressing and repair share a wax bump, repair and drawing share an ink gap.",
        beginner: ["Name one job at a time and visit the other two through the shared actions.", "I go from drawing to pressing at the guide, to repair at the bump and back to drawing at the gap.", "Can you unfold one job into its smaller actions?"],
        intermediate: ["Reach repair directly from drawing, then via pressing. Compare what needs attention.", "The short route recalls the ink gap. The detour recalls a bump in the wax.", "Which route would still work if the gap vanished?"],
        advanced: ["Draw one triangle of jobs. Label each crossing before extending to a neighbouring triangle.", "I mark D for drawing, P for pressing and R for repair. D → R uses the gap, while D → P → R uses guide then bump.", "Remove the guide crossing. Which pair now needs a detour?"],
        transfer: ["At one pottery wheel, shaping and glazing share a rim, glazing and firing a glaze, firing and shaping a crack.", "I follow rim, glaze and crack back to shaping.", "I reach firing through a crack directly or via the rim and glaze.", "Shaping → firing fails without the crack, but shaping → glazing → firing still works."]
      },
      "geodesic": {
        focus: "Recover a finer instruction",
        setup: "On the sill a toy wren repairs a gap in an ink line. A red vane points left to show where its feather should land.",
        beginner: ["Zoom in on one crossing. Let the gap reveal the vane and follow its point.", "I see the red tip touching the left lip of the gap.", "Can you still name the whole job after following the tip?"],
        intermediate: ["Reverse the vane and compare what changes in the repair.", "I still mend the same gap, but the first stroke now starts on the right.", "Which part could you recover without the vane?"],
        advanced: ["Split gap → repair into two steps with the vane between. Try the same refinement elsewhere in the drawing.", "I expand gap → repair into gap → vane → first touch. Turning the vane from left to right moves the first touch to the right.", "Hide the vane. Can you show what is known and what remains open?"],
        transfer: ["A chipped toy boat needs paint. A ribbon indicates the first brushstroke.", "I touch the brush to the knot at the bow.", "Moving the knot changes my starting point while the task stays the same.", "Chip → knot → starting point. Without the knot I mark the start with ? and still know I need paint."]
      },
      "sphere": {
        focus: "Recover a rule from anywhere",
        setup: "A key opens a toy wren’s wing. One guide shapes both an ink line and a wax groove. A red arrow marks where to mend the ink gap. A bell sounds when the stroke ends.",
        beginner: ["Enter once through the key and once through the groove. Trace each route to the repair point.", "I follow the key to the wing and the gap. The groove takes me through the shared guide to that same gap and arrow.", "Can you point to the landing spot from either start?"],
        intermediate: ["Turn the arrow around. Revisit both routes and compare what needs revising.", "Both routes now tell me to start at the far edge. I had to update the old image of the wing.", "Does either route still lead you to the old edge?"],
        advanced: ["Treat agreement as a prediction. Test new entrances across the mesh and look for a failure.", "I let L mean landing point. Turning the arrow right should give L(key) = L(groove) = right. I mark L(bell) with ? until I test it.", "Could both routes agree and still use an outdated arrow?"],
        transfer: ["At a sewing box, reach the first torn stitch from the needle and from the seam.", "I find the same loose loop both ways.", "I move the repair pin and check whether both starts bring back the new stitch.", "I test stitch(needle) = stitch(seam), then enter through the thread to challenge it."]
      }
    },
    connect: {
      "circle": {
        focus: "Let the place prompt recall",
        setup: "You stored a striped shell in the hollow of the front door knocker.",
        beginner: ["Picture the door first. Move closer to the hollow and wait for the entry.", "I see the brass rim and a pink stripe comes back, then the whole shell.", "Did you begin with the location?"],
        intermediate: ["Try the whole door and then the hollow. Compare what each retrieves.", "The door brings back a beach, while the hollow gives me the exact shell.", "Which detail of the place makes the memory specific?"],
        advanced: ["Use an arrow for recall and test how much of the address you need.", "I record door → beach, hollow → shell. I hide “shell” and try the hollow again.", "Does the shell also bring back the hollow, or have you only tested one direction?"],
        transfer: ["Recall the feather stored under the lid of a sugar bowl.", "I picture the lid and find a white plume.", "The bowl recalls breakfast, while the underside of the lid recalls the plume.", "Lid → plume. I check plume → lid separately."]
      },
      "half-circle": {
        focus: "Send one reminder",
        setup: "A striped shell lives at the door and a flute on a shelf. The shell’s whistle can call up the flute.",
        beginner: ["Recall each from its own place. Return to the shell and listen for the whistle.", "I leave the shell at the door and find the answering flute on the shelf.", "Where does the second memory belong?"],
        intermediate: ["Try the shell’s stripe and its whistle separately as reminders.", "The stripe keeps me at the door. The whistle takes me to the flute.", "Which feature carried you to another place?"],
        advanced: ["Use @ to mark each place and one arrow to carry a cue. Mute that cue, then test the destination directly.", "I write shell @ door → flute @ shelf via whistle. I mute the whistle and check whether the crossing survives.", "If you can still recall the shelf directly, what exactly failed?"],
        transfer: ["A lemon in the sink releases a scent that recalls a cake on the table.", "I follow the scent to the cake.", "Yellow recalls the fruit, while the scent recalls the cake at its place.", "Lemon → cake via scent. I hide the scent and test colour alone."]
      },
      "triangle": {
        focus: "Complete a recall loop",
        setup: "At the door a shell whistles for a flute on the shelf. Its note lights a lantern at the window. The lantern casts a spiral shadow back on the shell.",
        beginner: ["Begin at the shell. Follow one reminder at a time until you reach the door again.", "I follow the whistle and note, then see the spiral back on my door.", "What tells you to begin again?"],
        intermediate: ["Silence the flute and try entering at the lantern instead.", "I can still follow the shadow to the shell and the whistle to the flute, where I stop.", "Which memory loses its incoming cue?"],
        advanced: ["Write a directed loop and interrupt one link. Predict what remains reachable from each start.", "I mark shell → flute → lantern → shell. Without flute → lantern I can reach the flute from the lantern but cannot return by that route.", "Can you restore just the missing reminder?"],
        transfer: ["At three places a bee recalls honey, sweetness recalls tea and steam draws a bee.", "I watch the bee reappear in the steam.", "Without steam I reach tea from honey and stop.", "Bee → honey → tea → bee. Removing the last arrow leaves a one-way chain."]
      },
      "square": {
        focus: "Choose between two paths",
        setup: "At the door a shell can whistle to a shelf flute or point its spiral at a compass on the desk. Both recall a lantern at the window.",
        beginner: ["Travel once by sound and once by direction. Pause at each middle place.", "I hear the flute light the lantern. On the next visit I follow the compass needle to it.", "Which two entries are the same on both journeys?"],
        intermediate: ["Imagine the flute is mute. Recover the lantern through the other place.", "The sound route stops on the shelf, so I start again and use the desk compass.", "Where did you make the different choice?"],
        advanced: ["Mark both two-link paths. Predict what happens when only one middle entry is lost.", "I write shell → flute → lantern and shell → compass → lantern. Removing the compass leaves the flute path intact.", "Would losing the shared starting cue have the same effect?"],
        transfer: ["Recall a harbour from a postcard via a foghorn or a painted buoy, each at its own place.", "I follow the horn first and the buoy next.", "Even when I cannot hear the horn, the buoy brings back the harbour.", "Postcard → buoy → harbour survives a break in postcard → horn → harbour."]
      },
      "pentagon": {
        focus: "Turn the destination into a cue",
        setup: "The door shell recalls the window lantern through the shelf flute or desk compass. Give the lantern a spiral shadow pointing back to the shell.",
        beginner: ["Start at the lantern, follow the shadow and choose one route back.", "I see the shell in the shadow, hear the flute and find the lantern again.", "Can you close the other route as well?"],
        intermediate: ["Begin once at the shell and once at the lantern. Compare their jobs.", "The shell gives me a choice. The lantern receives either route and sends me back by its shadow.", "Which reminder closes both loops?"],
        advanced: ["Count the shared return once. Test both paths with the return missing.", "I count 2 outward links by flute + 2 by compass + 1 shadow = 5. Without the shadow both arrivals work, neither loop closes.", "Can you recover five distinct reminders from just the two route names?"],
        transfer: ["A seed recalls a tree via a sprout or a sketch. A falling cone recalls the seed.", "I begin at the tree and follow the cone to the seed.", "The sprout and sketch give different arrivals but share one return.", "Two paths of 2 plus one return make 5. Losing the cone opens both loops."]
      },
      "hexagon": {
        focus: "Translate a reminder",
        setup: "A door shell recalls the window lantern via a compass or flute. The lantern’s shadow recalls the shell. Add a stair mirror between flute and lantern. A note shakes it and a flash recalls the lantern.",
        beginner: ["Let a flute note shake the mirror, then let its flash recall the lantern.", "I hear the shelf flute, see the stair mirror tremble and follow a flash to the window.", "At which place did the sound become light?"],
        intermediate: ["Cover the mirror. Compare the sound route with the unchanged compass route.", "The note still shakes the mirror but I lose its flash. The compass still points to the lantern.", "Which part of the relay survived?"],
        advanced: ["Replace one direct arrow with two and count the revised network.", "I replace flute → lantern with flute → mirror → lantern. My count is 5 − 1 + 2 = 6, with the flash now essential on this path.", "Would keeping the old shortcut give the same count?"],
        transfer: ["A kettle once recalled a train. Now its whistle lifts a ticket at the desk and the ticket recalls the train.", "I watch the ticket rise at the whistle.", "If the print fades I recover the ticket but lose the train.", "Kettle → ticket → train replaces one link with two, adding one."]
      },
      "heptagon": {
        focus: "Let context select a route",
        setup: "A door shell recalls a window lantern via a desk compass or via a shelf flute and stair mirror. The lantern’s shadow recalls the shell. A hall clock lights the compass only at noon.",
        beginner: ["Read the clock. At noon follow the shell’s compass route, otherwise its sound route.", "I picture dusk and follow the shell, shelf flute and stair mirror to the window lantern.", "When is the needle bright enough to follow?"],
        intermediate: ["Repeat at noon with the same shell. Name the cue that changes your choice.", "At noon the lit compass replaces the flute and mirror. I arrive at the same lantern and return by shadow.", "Which place determines the route without becoming its destination?"],
        advanced: ["Write a conditional rule and test the boundary of your imagined condition.", "I set route(noon) = compass, route(other times) = flute then mirror. At one minute past noon I predict the sound route.", "If the clock is unreadable, which condition remains unknown?"],
        transfer: ["At a palace fork an open flower permits the bee path to honey, otherwise use a jar.", "I see closed petals and visit the jar.", "Both paths recall honey, but the bee needs an open flower.", "Open → bee, closed → jar. I check the petals before predicting a route."]
      },
      "octagon": {
        focus: "Distinguish two starting signals",
        setup: "At noon a hall clock lights a compass pointing to a window lantern. At dusk the clock wakes a flute that shakes a mirror flashing at the lantern. A door shell can recall either compass or flute. The lantern’s shadow recalls the shell.",
        beginner: ["Trace noon through the compass. Trace dusk through flute and mirror.", "I follow the noon needle to the lantern and the dusk note to its reflected light at the same window.", "Which cue brought you to the mirror?"],
        intermediate: ["Compare the routes from the clock and then try them from the shell.", "The clock gives a different start to each path. From the shell I can choose either path without checking the time.", "Which part of the route can you infer from seeing the lantern alone?"],
        advanced: ["Count each distinct reminder once. Test what is lost if the dusk cue fails.", "I count 2 clock links + 2 shell links + 3 onward links + 1 shadow = 8. Without the dusk cue, shell → flute still works.", "Can you reconstruct both ways to reach the flute?"],
        transfer: ["A tide chart cues a dinghy at high tide and steps to a path at low tide. Both recall a jetty.", "I follow the low tide steps along the path.", "The jetty stays the same while my approach changes.", "High → dinghy → jetty. Low → steps → path → jetty. From arrival alone I mark tide as uncertain."]
      },
      "prism": {
        focus: "Match jobs across loops",
        setup: "Store each image at a separate landmark. A shell wakes a flute, its note lights a lantern and a shadow recalls the shell. A seed wakes a bird, its call raises the sun and sunshine sprouts the seed.",
        beginner: ["Rehearse each loop, then pair starters, callers and lights.", "I pair shell with seed, flute with bird and lantern with sun.", "Which memory answers the bird?"],
        intermediate: ["Cross at the two callers and finish the loop on the other side.", "I leave the flute for the bird and follow its song to the sun, which recalls the seed.", "Did you cross by a shared job or by appearance?"],
        advanced: ["Pair shell with seed, flute with bird and lantern with sun. Compare taking a step before and after crossing.", "From flute I follow flute → lantern → sun or flute → bird → sun. Both routes agree at sun.", "Can you repeat the test from the starters?"],
        transfer: ["Pair two palace loops. Key wakes chime, chime lights lamp, lamp reveals key. A stick beats a drum, the drum lights a torch and the torch reveals the stick.", "I pair key and stick, chime and drum, lamp and torch.", "Crossing at chime changes the next light from lamp to torch.", "Chime → drum → torch and chime → lamp → torch agree."]
      },
      "cube": {
        focus: "Carry a choice across",
        setup: "A shell recalls a lantern by a flute’s note or compass needle. Elsewhere a seed recalls the sun by a bird’s song or a sunflower pointing towards it. Give each memory its own place.",
        beginner: ["Pair the starters, sound cues, direction cues and lights. Try both paths in each group.", "I pair shell with seed, flute with bird, compass with sunflower and lantern with sun.", "Which two middle cues point somewhere?"],
        intermediate: ["Choose direction at the shell. Cross midway and recover the matching destination.", "The needle points to the lantern. I switch to the sunflower and follow its face to the sun.", "Would crossing to the bird preserve the same choice?"],
        advanced: ["Pair starters, sounds, direction cues and lights. Swap the two middle pairings and test the result.", "I use S for sound, D for direction. Flute S ↔ bird S preserves sound. Flute S ↔ sunflower D still leads to the sun but changes the cue.", "Could checking only the destination reveal that swap?"],
        transfer: ["A map recalls a station by whistle or arrow. A poster recalls a theatre by song or sign.", "I pair map and poster, whistle and song, arrow and sign, station and theatre.", "Crossing from arrow to sign keeps direction as my cue.", "Arrow → sign → theatre agrees with arrow → station → theatre. I repeat via whistle."]
      },
      "dodecahedron": {
        focus: "Choose at a shared link",
        setup: "Build neighbouring routes at distinct places. Music goes shell, flute, mirror, lantern, compass, shell. Weather goes shell, flute, cloud, rain, stream, shell.",
        beginner: ["Let the shell whistle for the flute in both loops. Give each next step a reminder.", "I let the note shake a mirror in Music or puff up a cloud in Weather, then trace each route home.", "Which complete link belongs to both?"],
        intermediate: ["Change the note’s effect on the mirror, then change the shell’s whistle. Compare the reach of each change.", "A still mirror interrupts Music alone. Losing the whistle interrupts both at their shared start.", "Can you enter Weather midway and find the break?"],
        advanced: ["Count one pair of loops, then extend across shared links to the whole shape.", "I count 5 + 5 − 1 = 9 distinct links here. In the full shape each link belongs to two of the 12 loops, so I count 12 × 5 ÷ 2 = 30.", "Which two entries and which reminder justify the subtraction in this pair?"],
        transfer: ["Two routes share brush → wave. One continues to canvas, gallery, ticket and brush. The other goes to beach, shell, sand and brush.", "I watch the brush paint the wave before choosing a route.", "Changing the painting cue affects both, while changing the gallery ticket affects one.", "I count 9 links locally. I need a second shared link to justify subtracting another."]
      },
      "icosahedron": {
        focus: "Treat routes as places",
        setup: "At separate places, build three loops. Music runs shell, flute, mirror, lantern, compass, shell. Weather runs shell, flute, cloud, rain, stream, shell. Travel runs stream, shell, compass, map, road, stream. You can trace a shared reminder backwards.",
        beginner: ["Let the shell whistle for the flute, the stream carry the shell and the compass point to it. Cross where routes share both entries.", "I pass from Music to Weather by the whistle, into Travel by the stream carrying the shell and home by the compass pointing to it.", "Can you reopen one whole route from its name?"],
        intermediate: ["Reach Travel from Music directly, then via Weather. Compare the reminders you need.", "The compass gives direct access. The detour asks me to hear the flute and find the shell in the stream.", "What remains possible if the compass fails?"],
        advanced: ["Draw one triangle of route names, recording each shared link. Rebuild adjacent triangles the same way.", "I use ↔ for a crossing in either direction. Music ↔ Travel shares the compass and shell. Without it I follow Music → Weather → Travel.", "Why would naming the shell alone fail to select a crossing?"],
        transfer: ["In a garden, Water and Scent share can → rose, Scent and Honey share rose → perfume, Honey and Water share bee → rose.", "I travel from Water to Scent by the watered rose.", "The bee takes me from Water to Honey even though both crossings show a rose.", "I label each crossing by both ends. Rose alone gives three possibilities."]
      },
      "geodesic": {
        focus: "Insert a remembered midpoint",
        setup: "Imagine three memory routes, Music, Weather and Travel. Music’s flute wakes a stair tuning fork whose hum recalls Weather. A sink stone links Weather to Travel, a desk chart links Travel to Music. Join the fork, stone and chart.",
        beginner: ["Split each crossing in two. Give each midpoint a cue to its neighbours.", "I hear the flute wake the fork and its hum call up rain. The fork strikes the stone, the stone pins the chart and the chart pictures the fork.", "What brings the fork back, and what does its hum retrieve?"],
        intermediate: ["If the hum fails, let the fork strike the stone. Compare this detour with the direct crossing to Weather.", "If I lose the hum, I go from the stair fork to the sink stone and recall Weather through rain hitting stone.", "Which step restored the route?"],
        advanced: ["Count links around this one triangle, then account for shared sides when extending the mesh.", "I get 3 × 2 outer links + 3 inner = 9 here. Across the mesh 30 original edges become 60, plus 20 trios of inner links, giving 120.", "Why would multiplying 9 by 20 count some links twice?"],
        transfer: ["Three library routes meet at a bookmark, stamp and shelf key. Link the three midpoints.", "I place the stamp’s mark on the bookmark.", "A missing bookmark sends me through the stamp and key.", "Three split sides and three inner links give 6 + 3 = 9 in one patch."]
      },
      "sphere": {
        focus: "Find the same interruption",
        setup: "Three memory routes meet. A flute in Music wakes a tuning fork on the stairs whose hum recalls Weather. A desk chart links Music to Travel and a sink stone links Travel to Weather. Imagine the fork falls silent.",
        beginner: ["Enter through Music, then trace back from Weather. Find the same missing sound.", "I hear the flute from Music and picture a cloud from Weather. Both bring me to the silent stair fork.", "Which half of the crossing still works?"],
        intermediate: ["Find an alternate path and compare the cues it preserves with the one it bypasses.", "I follow Music to the chart, enter Travel, find the stone and hear rain recalling Weather. I bypass the hum.", "Did the detour fix the fork or only recover the destination?"],
        advanced: ["Name the failed link precisely. Try distant entrances on the same mesh before generalising.", "I mark fork → Weather as broken and Music → fork as intact. Restoring the hum should reopen the crossing without changing the path via Travel.", "Can you find a starting place that contradicts your diagnosis?"],
        transfer: ["A frozen lock joins two garden routes. A third route uses an arch and a gate.", "From either garden I find the same stiff lock.", "I reach the far garden through the arch and gate while the lock stays frozen.", "I call the gardens A and B. A → lock works, lock → B fails. I test A → arch → gate → B separately."]
      }
    },
    combined: {
      "circle": {
        focus: "Place and retrieve",
        setup: "A spool of scarlet thread comes to mind. Give it the top hook of the coat rack.",
        beginner: ["Settle it there on the exhale. On a later visit, begin with the hook alone.", "I hang the spool by its loop. Returning to the top hook brings back red thread.", "Can you recall where the loop rests?"],
        intermediate: ["Compare placing the spool with recalling it from its place.", "I chose the colour while placing it. On return I recovered the loop first, then the colour.", "Which detail returned without your adding it again?"],
        advanced: ["Use @ for placement and an arrow for retrieval. Test one detail you might have lost.", "I store red spool @ top hook. Top hook → spool works, but colour = ? until I recall the thread.", "Can you distinguish an unverified detail from a different colour?"],
        transfer: ["Set a paper kite against the third stair and revisit it.", "I find the folded tail on the third stair.", "The landing recalls a toy, while the exact stair restores its tail.", "Kite @ stair 3. Stair 3 → kite. I test the tail separately."]
      },
      "half-circle": {
        focus: "Take a cue elsewhere",
        setup: "A spool hangs on the coat rack. A needle appears next. Give it the windowsill.",
        beginner: ["Give the spool the action “unwind” and let the thread lead to the needle’s eye.", "I see the spool turn on its hook and follow red thread to the sill.", "What did you store at each place?"],
        intermediate: ["Recall each item directly, then see whether unwinding alone leads to the same needle.", "The sill gives me the whole needle. The thread brings me first to its eye at that same sill.", "If the thread breaks, can the place still retrieve the needle?"],
        advanced: ["Use @ for the two addresses and one arrow for the thread leading to the needle. Remove that link and test direct recall.", "I mark spool @ hook and needle @ sill. Deleting spool → needle via unwinding leaves sill → needle available.", "Which cue needs repairing if the sill still works?"],
        transfer: ["Place a brush by the sink and a canvas at the door. Follow a streak of paint.", "I follow the brushstroke to the canvas.", "The door recalls the canvas directly and the streak reaches it by colour.", "Brush → canvas via paint fails if paint fades. Door → canvas still works."]
      },
      "triangle": {
        focus: "Make feedback close the loop",
        setup: "A spool hangs on a hook. Feed thread to a needle on the sill, stitch cloth on the table and let a bare patch call the spool back.",
        beginner: ["Give each action a place to lead you, then return to the hook.", "I feed the needle, stitch the cloth and see a bare patch asking my spool for more.", "Which detail sent you back?"],
        intermediate: ["Picture the cloth complete. Compare its reply with that of the bare patch.", "The bare patch tells me to unwind again. The finished cloth tells me to leave the spool still.", "Where did the decision to repeat arise?"],
        advanced: ["Write a three-link loop and make the last instruction depend on a visible condition.", "I set spool → needle → cloth → spool. Gaps > 0 means feed again, gaps = 0 means stop.", "Can you reconstruct the stopping rule from the cloth alone?"],
        transfer: ["Store a jug, pot and soil in three places. Pour, soak and check for dryness.", "I return to the jug when I see dry soil.", "Dry soil prompts another pour while damp soil ends the round.", "Jug → pot → soil → jug. Dry means repeat, damp means stop."]
      },
      "square": {
        focus: "Reach one measure twice",
        setup: "Give a spool two routes to a measuring tape on the desk. Thread marks the length of a seam on the table or the spacing of buttons on the sill.",
        beginner: ["Let thread mark a seam and recall its length. Then string the buttons and recall their spacing.", "I reach the tape through the long seam or through the gaps between buttons.", "What prompted the tape on the second route?"],
        intermediate: ["Keep the tape in place and compare what you measure after each journey.", "One route asks how long the whole seam is. The other asks how far apart two buttons sit.", "Could the tape alone tell you which question you asked?"],
        advanced: ["Label both paths by the quantity they recover and test a spacing change.", "I mark seam → tape as length L and buttons → tape as gap G. Moving a button changes G while L stays fixed.", "Can two equal readings still answer different questions?"],
        transfer: ["Place a drum, song, pair of beats and clock separately. Recall duration or beat spacing.", "I reach the clock through the song or the beats.", "The whole song lasts longer than the interval I tap.", "I mark duration D and interval I. Adding a verse can increase D while the beat interval I stays fixed."]
      },
      "pentagon": {
        focus: "Recover why the piece fits",
        setup: "Attach five actions to a spool. Sketch a sash pattern, measure with a tape, cut with shears, fit the sash and revise with thread. Use an 80 cm cut for a 75 cm wrap.",
        beginner: ["Sketch, measure, cut, fit and revise. Let each result cue the next entry.", "I go from spool to pattern, tape, shears and sash. A loose end sends me back to my thread.", "Which action returns you to the start?"],
        intermediate: ["Start at the pattern, then at the sash. Compare what the same measurement tells you.", "The pattern tells me to cut 80 cm. At the sash I see why 80 cm leaves 5 cm beyond a 75 cm wrap.", "Where would you look to check the extra length?"],
        advanced: ["Express the fit as a rule and reconstruct the cut in reverse.", "I use tail = cut − wrap. I get 80 − 75 = 5 cm, then recover cut = 75 + 5 = 80 cm at the shears.", "If the wrap grows by 2 cm, which cut preserves the tail?"],
        transfer: ["Map string, sketch, ruler, scissors and parcel in a loop. A 50 cm string wraps 42 cm around the box.", "I follow the loose string back to the roll.", "The ruler tells me what to cut. The parcel shows 8 cm left.", "50 − 42 = 8 cm. Reverse the route with 42 + 8 = 50 cm."]
      },
      "hexagon": {
        focus: "Carry an instruction through",
        setup: "Place a spool, sash pattern, tape, cardboard guide, shears and sash separately. The tape passes 80 cm to the guide, the guide directs the cut and the fit calls you back to the spool.",
        beginner: ["Visit spool, pattern, tape, guide, shears and sash, then use the fit to return to the spool.", "I see the 80 cm tape mark land on the guide and its edge show the shears where to cut.", "Which entry carried the length to the shears?"],
        intermediate: ["Imagine the guide folds 2 cm short while the pattern stays unchanged. Follow the error.", "I read 80 cm at the tape but see a 78 cm guide. The shears copy 78 and the sash loses 2 cm.", "What is the first place where your readings diverge?"],
        advanced: ["Give the source, relay and result signs. Change only the relay and predict the result.", "I use T for tape, G for guide and C for cut. With T = 80 cm and G = T − 2 cm, C = G = 78 cm.", "If C is short, what other reading would you need to blame the guide?"],
        transfer: ["A sketch sends a width by ruler to a stencil before a brush paints a stripe.", "I see the stencil carry the ruler’s mark.", "A narrow stencil shrinks the stripe while the sketch stays wide.", "Width = 6 cm, stencil = 5 cm. If the brush fills it I predict a 1 cm shortfall."]
      },
      "heptagon": {
        focus: "Include the setting",
        setup: "At a spool, recall the wearer, pattern, tape, guide, shears and sash, returning by the fit. A shirt needs a 75 cm wrap and a coat needs 79 cm. Start with an 80 cm sash.",
        beginner: ["From the spool visit wearer, pattern, tape, guide, shears and sash. Return by the fit.", "I picture a red tail at the shirt and a shorter one over the coat.", "Where did you store the choice of clothing?"],
        intermediate: ["Keep the cut fixed. Compare a 75 cm wrap over a shirt with 79 cm over a coat.", "The same sash leaves 5 cm on the shirt and 1 cm on the coat. The coat changes the fit.", "Which instruction would you change to keep a 5 cm tail?"],
        advanced: ["Keep a 5 cm tail. Use the setting to predict a revised cut, then trace it through the guide.", "I set cut = wrap + tail. For the coat I carry 79 + 5 = 84 cm from the tape through the guide to the shears.", "Does the change in cut equal the change in wrap?"],
        transfer: ["A 30 cm strip goes round a bare jar or the same jar in a sleeve.", "I see less strip left over the sleeve.", "The sleeve increases the distance round the jar and reduces the overlap.", "Overlap = 30 cm − circumference. An extra 2 cm round costs 2 cm of overlap."]
      },
      "octagon": {
        focus: "Keep two instructions distinct",
        setup: "At a spool, store two paths to a sash. A sketch, measuring tape and shears set its 80 cm length. A tracing, stencil and chalk set three scallops along its edge.",
        beginner: ["Place each tool separately. Follow one path per visit and watch what arrives at the sash.", "I see an 80 cm cut arrive by one path and three chalk curves by the other.", "Which route carries the shape?"],
        intermediate: ["Change only the scallops. Follow both paths again and name the unaffected result.", "The new tracing gives four curves. The tape still tells me to cut 80 cm.", "Can either route by itself recover the complete instruction?"],
        advanced: ["Write the result as an ordered pair and change one input at a time.", "I use (length in cm, curves). Changing the tracing gives (80, 3) → (80, 4). I test the first coordinate at the tape.", "What revision would give (75, 4) without changing the stencil?"],
        transfer: ["From a spool reach a banner by sketch, tape and shears or by word, stencil and paint. Each sequence takes four links.", "I picture a long cloth and the word “Home” meeting on the banner.", "Changing the word leaves my measured length intact.", "(2 m, Home) → (2 m, Welcome). I still need to check whether the letters fit."]
      },
      "prism": {
        focus: "Transfer the correction",
        setup: "At the thread spool, store two loops. Thread feeds a needle, the needle stitches cloth and a gap requests thread. Ribbon feeds a shuttle, the shuttle weaves a mat and a gap requests ribbon.",
        beginner: ["Give each item a separate place. Match materials, tools and surfaces across the loops.", "I pair thread with ribbon, needle with shuttle and cloth with mat.", "What does a bare patch on the mat request?"],
        intermediate: ["Cross at the tools and carry the request to finish a gap into the new loop.", "From the needle I find the shuttle, weave the mat and ask for ribbon. I changed materials but kept the job.", "Which material would be out of place after crossing?"],
        advanced: ["Pair thread with ribbon, needle with shuttle and cloth with mat. Test whether crossing before or after a step preserves its job.", "I compare cloth → thread → ribbon with cloth → mat → ribbon. Both end at ribbon when a gap calls for more material.", "Would the paths still agree if only the mat were complete?"],
        transfer: ["Pair a pencil, page and correction mark with chalk, board and a rubbed patch. Each correction calls its writing tool back.", "I match tools, surfaces and marks.", "Crossing at the page gives me the board and its rubbed patch.", "Page → correction → rubbed patch and page → board → rubbed patch agree by role."]
      },
      "cube": {
        focus: "Preserve the reason for choosing",
        setup: "At a spool, group two paths through a seam or buttons to a tape. Pair these with routes from ribbon through a border or beads to a ruler. Use separate places for all eight entries.",
        beginner: ["Place each item and pair the two materials, long lines, repeated objects and measures.", "I match spool to ribbon, seam to border, buttons to beads and tape to ruler.", "Which pairing carries a spacing question?"],
        intermediate: ["At the buttons, recall “space evenly” and cross. Try the same move with “measure the whole edge”.", "I cross to beads to measure gaps. For total length I cross from seam to border. Both bring back the ruler.", "Which cue do you need before choosing the ruler’s job?"],
        advanced: ["Write a rule for repeated gaps, then test whether the paired route preserves it.", "I use span = (count − 1) × gap. Four buttons or four beads 2 cm apart give 3 × 2 = 6 cm between first and last centres.", "Would four beads at uneven intervals justify the same calculation from a single gap?"],
        transfer: ["Pair a garden plan using path or posts to reach a tape with a map using line or dots to reach a ruler.", "I pair plan and map, path and line, posts and dots, tape and ruler.", "I measure adjacent dots when I cross from the post route.", "Five marks give four gaps on either route. Scale may change the gap length."]
      },
      "dodecahedron": {
        focus: "Revise both linked plans",
        setup: "At a spool, store two jobs for an 80 cm finished length. Follow spool, pattern, tape, shears, sash, spool. Next follow loom, pattern, tape, cord, braid, loom.",
        beginner: ["Give each entry a place. Use pattern → tape for the same finished length in both loops.", "I see 80 cm on the pattern and carry it through the tape to the sash and its matching braid.", "Which action belongs to both plans?"],
        intermediate: ["Change the finished length to 84 cm. Carry the revision down both paths.", "I revise the sash cut and the braid length. If the braid still measures 80 cm it ends 4 cm early.", "Where else could an old length still be stored?"],
        advanced: ["Name the shared value and derive two distinct instructions. Extend the check to each neighbouring plan.", "I update finished length L to 84 cm. With 2 cm extra for hems, cut = L + 2 cm = 86 cm and braid = L = 84 cm.", "Which measurement stays different even when both plans agree?"],
        transfer: ["A frame and its backing share sketch → tape. Continue via wood, saw and frame to sketch, or via board, knife and backing to sketch.", "I carry the same width into both jobs.", "A wider frame calls for a wider backing.", "For a 30 cm opening and 1 cm overlap per side, backing = 30 + 2 = 32 cm."]
      },
      "icosahedron": {
        focus: "Unpack a name at a crossing",
        setup: "At a spool, store three jobs. Sash and Braid share pattern → tape for measuring, Braid and Label share loom → pattern for the design, Label and Sash share spool → pattern for the thread colour.",
        beginner: ["Use one name to recall its job. Cross to a neighbour by recovering the exact shared action.", "I leave Sash by measuring the pattern, enter Braid, then reach Label by remembering the loom’s pattern.", "Which action leads directly from Label to Sash?"],
        intermediate: ["Carry a size correction from Label to Sash directly and through Braid. Compare the checks.", "By the spool I recall only the pattern’s thread colour. Via the loom I reach the tape and check the size before arriving at Sash.", "Which path actually checked the measurement?"],
        advanced: ["Name one triangle of jobs. Test each crossing before expanding to adjacent groups.", "I mark Label → Sash via spool → pattern. If that cue fails, Label → Braid → Sash still works through loom → pattern and pattern → tape.", "Can you unfold each arrow into the exact two entries it shares?"],
        transfer: ["At a menu, store three meals. Breakfast and Picnic share knife → bread, Picnic and Supper share kettle → tea, Supper and Breakfast share bowl → fruit.", "I use sliced bread to move from Breakfast to Picnic.", "I reach Supper directly via fruit or by Picnic’s tea.", "If Breakfast → Supper via bowl → fruit fails, I try Breakfast → Picnic → Supper via slicing bread then making tea."]
      },
      "geodesic": {
        focus: "Add the missing conversion",
        setup: "At a spool, store a sizing cue. A sash pattern on the desk has a 4 cm line and a scale key saying 1 cm represents 20 cm. The key guides you to a tape and then to shears.",
        beginner: ["Place the key between the pattern and tape. Recover the length and pass it to the shears.", "I see four little sections. Each unfolds into 20 cm, giving 80 cm at the tape.", "What did the tiny key add to the drawing?"],
        intermediate: ["Keep the line fixed and change the key to 10 cm per drawn centimetre. Compare both results.", "The drawing still shows four sections. My tape now shows 40 cm instead of 80 cm.", "Which entry explains the change despite the unchanged line?"],
        advanced: ["Express the conversion, reverse it, then apply the midpoint check to neighbouring links.", "I write actual length = factor × drawn length. A factor of 20 gives 20 × 4 cm = 80 cm. Returning by 80 cm ÷ 20 gives 4 cm.", "If the key fades, what can you still recover with certainty?"],
        transfer: ["Place a scale between a map and a walk. Each centimetre stands for 3 km and the trail measures 2 cm.", "I see two sections of 3 km, making 6 km.", "At 4 km per centimetre the same line gives 8 km.", "2 cm × 3 km per cm = 6 km. Dividing by that scale returns 2 cm on the map."]
      },
      "sphere": {
        focus: "Audit the whole journey",
        setup: "A spool cues a sash pattern. Each of its 4 drawn centimetres represents 20 cm. Place pattern, tape, shears, sash and matching braid separately. Allow no extra cloth for hems.",
        beginner: ["Start with the spool and follow the size cue to the sash. Return from the braid to the pattern.", "I find 80 cm at the tape. From the braid I return to that tape and picture the same little scale key.", "Can you recover the reason for the length from either end?"],
        intermediate: ["Change the factor from 20 to 15. Visit both jobs and find anything left behind.", "The new cut gives 60 cm, yet my old braid still recalls 80 cm. I return to the key and revise the braid.", "Which shared cue let you repair both routes?"],
        advanced: ["Change the scale to 15 cm per drawn centimetre. Test your rule forwards, backwards and from a third starting place.", "I check sash = braid = scale factor × drawing. I get 15 × 4 cm = 60 cm, then 60 cm ÷ 15 = 4 cm. I check the cut at the shears separately.", "If the cut includes a hem, which value must you adjust before reversing the rule?"],
        transfer: ["Recover a 12 km walk from a 3 cm map route at 4 km per centimetre, then start at the finish.", "I trace the same three map sections on my return.", "Changing the scale changes both the planned walk and my return estimate.", "3 cm × 4 km per cm = 12 km. Dividing by that scale returns 3 cm on the map. I check the midpoint at 6 km."]
      }
    }
  };
  if (typeof module === 'object' && module.exports) module.exports = lessons;
  else root.FormShapeLessons = lessons;
})(typeof window !== 'undefined' ? window : globalThis);
