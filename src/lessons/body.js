// Five rehearsals per shape, each with three independent readings.
(function(root) {
  const lessons = {
    "circle": {
      focus: "Awareness across the body",
      setup: "You are sitting on a bus. Your shoes touch the floor and a bag rests on your lap.",
      beginner: ["Let the whole body come into view. Stay with whichever contacts you can feel through one easy breath.","I feel the weight on my thighs and the soles of my shoes at once.","Can you still feel the floor while the bag is in view? One clear contact is enough to begin."],
      intermediate: ["Notice which contacts stay together as the breath turns. Compare the end of the breath with the start.","At first I feel the bag and the floor. By the end only the bag stands out, though my feet are still down.","Which changed, the contact itself or how clearly you noticed it?"],
      advanced: ["Give each contact a letter. Group the ones you notice together, then find what both groups share.","I use B for bag and F for floor. I go from {B, F} to {B}. B stays clear. I check for F again before saying my feet moved.","Can you recover both moments from your signs and explain what a missing letter means?"],
      transfer: ["A breeze brushes your face while a cushion supports your back. What lasts?","I feel cool air and support.","I lose track of the cushion while the air stays clear.","A means air, C means cushion. {A, C} becomes {A}. I still feel A when I check for C again."],
      skill: "Every breath returns to Awareness. Let the circle remind you to include the whole body, even if only one contact stands out.",
      walk: [
        "At the piano",
        "Before the first note your fingertips rest on the keys and you sit on the stool.",
        ["As you breathe in, let the weight of your body settle into the seat.","As you breathe out, allow any other contact to register.","I feel the stool under me. The smooth tops of the keys are there too."],
        ["Notice what you can feel together as the breath begins.","At the end, check whether both contacts are still present to you.","The stool stands out at first. By the end I feel the keys alongside it. The seat stays clear throughout."],
        ["Give each contact a letter. Group only the ones you actually sense together.","Predict which contact will carry into the next breath and check.","S is seat and K is keys. {S} becomes {S, K}. I expect S to last. On the next breath I find only K."]
      ],
      diagnose: ["Under a quilt","You feel the quilt across your toes, then notice the pillow. Which contacts were clear together?","I named both, so I felt both at once.","The toes came first. Pause with the pillow and see if the toes are still clear.","The two contacts were noticed in sequence. Check for overlap while the second is still present.","T then P marks toes followed by pillow. Write {T, P} only if you catch both together."],
      apply: ["Floating","You are afloat in a pool. What can you feel at once?","Water touches the backs of my ears.","I feel water at my ears throughout. The lift under my knees comes into view later.","E means ears, K means knees. {E, K} becomes {E}. I check K again before inferring my legs sank."]
    },
    "half-circle": {
      focus: "Attention within awareness",
      setup: "Your hands rest around a bowl. A tiny ridge presses against one fingertip.",
      beginner: ["Begin with both hands in view. When Attention comes round, settle on one small spot for a breath.","I notice the little ridge under my right index finger.","Can you point to the spot you chose without describing the whole bowl?"],
      intermediate: ["Narrow your focus to the ridge, then widen it again. Notice what gains clarity and what recedes.","The ridge feels sharper up close. When I widen my attention, the warmth in both palms returns to the foreground.","Did the bowl move, or did you change what you attended to?"],
      advanced: ["Use the same detail to test whether narrowing and widening give opposite changes in clarity.","R means how clear the ridge feels. R(narrow) > R(wide). I widen again and find R stays high this time, so the shift did not fully reverse.","Which observation would make you revise the rule that a wider focus always softens the detail?"],
      transfer: ["A shoelace presses through the tongue of your shoe. Move your focus from both feet to the lace and back.","I find one thin line of pressure.","The line becomes clearer while the other foot fades from attention.","L is lace clarity, F is clarity of the other foot. L ↑ as F ↓. I widen again to see if both recover together."],
      skill: "Keep Awareness on breath 1. On breath 2, Attention, find the smaller part you are selecting within that whole.",
      walk: [
        "A violin at rest",
        "The violin rests on your shoulder. Your left hand supports its neck.",
        ["On the second inhale, find the contact under your jaw.","Stay with a single point as you breathe out.","I find the curved lip of the chin rest just under my jaw."],
        ["Start wide enough to sense both hand and jaw.","Move attention to the jaw and check what happens to the hand.","The curved lip becomes distinct. I still sense my hand, but I lose the separate fingertips."],
        ["Choose a detail you can count, such as distinct fingertips in contact.","Estimate how many will stay clear when you attend to your jaw. Test again when Attention returns.","F counts clear fingertips. I predict F will fall from three to zero. I can still distinguish one, so the shift is partial."]
      ],
      diagnose: ["Under a hat","You focus on the brim and stop noticing the band behind your head. What changed?","The band must have lifted off.","Bring the back of your head into focus. Look for a light pressure there.","The brim gained clarity while the band faded. A change of focus alone could explain that.","A is attention to the band and P is pressure. A ↓ leaves P unknown. Refocus before claiming P fell."],
      apply: ["At the potter’s wheel","Both hands cup clay. Attend to one thumb. What remains?","I feel wet clay at the edge of my thumbnail.","A grain stands out under one thumb while the other hand becomes less distinct.","G is grain clarity. G(close) > G(wide). I widen again to see if the grain recedes."]
    },
    "triangle": {
      focus: "Location and boundary",
      setup: "A warm patch from a mug lingers on your palm.",
      beginner: ["On the Location and boundary turn, find the clearest point. Trace the feeling towards your fingers.","I feel warmth in the middle of my palm. It fades near the crease.","Where is the last place you can clearly feel warmth? A fuzzy edge is a valid answer."],
      intermediate: ["Follow two paths out from the same centre. Compare where the warmth fades on each path.","The warmth reaches the base of my thumb. Towards my little finger it fades much sooner.","Can you describe the difference in reach separately from the strength at the centre?"],
      advanced: ["Mark the last clear point on each path. Compare their distances from the centre and flag any uncertain stretch.","T and L are the clear reaches towards thumb and little finger. T > L. Beyond L I put ? and trace back inwards to check the boundary.","If tracing back changes the apparent edge, which part of your inequality can you still support?"],
      transfer: ["A sock leaves a band of pressure around your ankle. Trace its upper and lower edges.","I find a band just above my ankle.","The top edge feels crisp. The lower edge blends into the rest of the sock.","I let U and D stand for upper and lower edge clarity. U > D. I start below the band and test D again."],
      skill: "After finding a focus, use breath 3 for Location and boundary. Check a clear point, an uncertain edge and a point beyond it.",
      walk: [
        "A spot of sunlight",
        "A patch of sun falls across your forearm. Trace the warmth by feel.",
        ["Find the warmest point on your arm.","Follow it towards your elbow until you lose it.","It feels warm halfway along my arm. I lose it just before the bend."],
        ["Find where the warmth fades towards your elbow.","Compare with the edge towards your wrist, using the same starting point.","Towards my elbow I can name a last warm spot. Towards my wrist it fades over a wider strip."],
        ["Mark the last certain warmth and the first certain coolness on each side.","Compare the widths of the uncertain strips. Check on another pass.","E and W are the elbow and wrist strips. E < W on the first pass. Starting from cool skin, I find almost equal widths."]
      ],
      diagnose: ["A watch strap","You feel two small contacts under a watch. The space between them is unclear. What can you map?","I can feel one continuous strip.","Find each contact and pause in the gap. Leave it unclear if necessary.","The two ends feel distinct. Knowing the strap connects them adds no felt evidence about the middle.","Use + for clear contact and ? for uncertain. + ? + would become + + + only with a clear middle."],
      apply: ["A narrow bench","What tells you where the edge of the seat meets your thighs?","A line of pressure ends a little before my knees.","The line feels sharp on the left and harder to locate on the right.","L and R are widths of uncertainty. L < R. I trace back from each knee to check that difference."]
    },
    "square": {
      focus: "Qualities of touch",
      setup: "A linen napkin lies across your hand. Its stitched hem rests against your thumb.",
      beginner: ["When Quality is highlighted, find a word that fits the feel of the hem.","I feel little raised bumps under my thumb.","Could someone recognise the feel from your word without knowing the object?"],
      intermediate: ["Compare the hem with the flat cloth. Keep the pressure as similar as you comfortably can.","The hem feels ridged. The middle feels grainy but even. Both feel dry.","Which quality do the two spots share and which sets them apart?"],
      advanced: ["Choose two features and make a pair of signs for each spot. Change one condition and check which feature still separates them.","D means dry, R ridged and E even. I get hem (D, R) and cloth (D, E). With a lighter touch I still feel R at the hem alone.","Can you tell the surfaces apart from your signs if you remove the shared feature?"],
      transfer: ["Compare a wooden pencil’s painted side with the exposed wood by its tip.","I feel a smooth surface along the side.","Both feel firm. The exposed wood feels rougher.","F means firm, S smooth, G grainy. (F, S) and (F, G) differ in the second place. I try a different painted face to check."],
      skill: "Keep the location from breath 3. On breath 4, Quality, give the touch a description that would help you recognise it without seeing the object.",
      walk: [
        "The garden gate",
        "One finger rests on the painted latch, another on a worn patch of bare metal.",
        ["On the fourth inhale, choose one fingertip.","On the exhale, find a word for the surface against it.","The paint feels waxy. I can pick out a tiny bump in it."],
        ["Find the texture at one fingertip.","Check that same feature at the other, leaving temperature for later.","The paint feels bumpy and the bare patch smooth. Both feel cool."],
        ["Predict which feature will follow the surface when you exchange fingers.","If comfortable, swap the contacts and compare on the next Quality turn.","B means bumpy. I get B on the paint with either finger. B seems tied to this patch, though I have tested only two fingers."]
      ],
      diagnose: ["A mystery parcel","You feel sharp folds and a silky surface through a bag. What can touch establish?","I know the wrapping is silk.","Keep the slippery feel and the sharp folds. The fabric is still hidden.","Silky describes how the surface feels. Several materials could share it.","S means silky. If satin ribbon and smooth paper both give S, S alone cannot identify silk."],
      apply: ["After the rain","Two leaves feel equally wet. How could you tell them apart by touch?","One feels furry underneath.","Both are wet. The underside of one is furry and the other is slick.","F means furry. F singles out one underside. I check the upper faces before extending that rule to the whole leaf."]
    },
    "pentagon": {
      focus: "Strength of a sensation",
      setup: "A folded coat rests across your knees. One side bears more of the weight.",
      beginner: ["On the Intensity turn, choose one knee and find a word for how strong the pressure feels.","I feel a firm weight on my left knee.","Could you describe the strength as faint, moderate or strong in your own terms?"],
      intermediate: ["Compare the pressure on the two knees. If the coat settles, compare the same two places again.","At first the left feels heavier. As the fold slips across, the two sides feel almost equal.","Did the difference shrink because one side changed or because both did?"],
      advanced: ["Let two letters stand for felt pressure. Track the order before and after the coat shifts, then check what the order leaves out.","L and R mean left and right pressure. L > R becomes L ≈ R. Looking back, I can tell L eased, but I am unsure whether R rose.","Could the same final comparison arise through a different change?"],
      transfer: ["Notice how strongly the arms of your glasses touch each side of your head as you settle.","The right side feels faint.","Both sides start faint. The right fades first.","L and R are felt strengths. L ≈ R becomes L > R as R drops. I check whether L changed too."],
      skill: "Once you can name a quality, ask how strong it feels. On breath 5, Intensity, compare the same sensation at the same spot.",
      walk: [
        "A canvas handle",
        "You hold a light shopping bag. Its handle lies across your fingers.",
        ["Choose one finger and find the pressure.","Stay there as you breathe out. How strong does it feel?","The pressure feels quite firm across my middle finger."],
        ["Remember how firmly the handle presses at the start.","Compare the same finger at the end.","The line still feels narrow, but its pressure has eased a little."],
        ["Set a personal scale with faint, clear and strong as 1, 2 and 3.","Check the same point again when Intensity returns.","P is felt pressure. P goes from 3 to 2. My prediction of another fall fails when I get 2 again. The scale only ranks sensations."]
      ],
      diagnose: ["A wide cuff","A sleeve presses faintly across a broad band. A tiny button presses firmly. Which feels stronger?","The sleeve feels stronger because it covers more skin.","The firm point under the button feels stronger.","The sleeve covers more skin. At a single spot the button presses harder.","A is area and I is local intensity. A(sleeve) > A(button), yet I(sleeve) < I(button). Size fails as a strength rule."],
      apply: ["Inside a sleeping bag","The air feels warm around your ankles. Is it equally warm at each ankle?","My left ankle feels gently warm.","Both feel warm, with a stronger glow on the left.","L and R rank felt warmth on each side. L > R. I check right first next time to test an effect of order."]
    },
    "hexagon": {
      focus: "Time and rhythm",
      setup: "You feel a train’s wheels through the seat. A pair of bumps returns after a gap.",
      beginner: ["When Time and rhythm comes round, feel one arrival, the pause and whatever follows.","I feel two quick bumps, then a stretch of quiet.","Can you tell the difference between a continuous vibration and a separate bump?"],
      intermediate: ["Listen through the seat for another pair. Compare the gap inside each pair with the gap between pairs.","The two bumps sit close together. The pause before the next pair is longer, and that pattern repeats.","Have you felt enough returns to call it a rhythm yet?"],
      advanced: ["Invent a short score for the timing. Use one repeat to predict the next and mark where the prediction fails.","I mark each bump • and a long gap |. After •• | •• | I expect two more. I get •••, so I keep the extra bump in my score.","Does your score preserve the unexpected event as well as the repeated one?"],
      transfer: ["A cat kneads your knee and stops for a moment. How do the touches return?","I feel alternating paws and a pause.","The taps alternate evenly until a much longer gap.","L and R are paw touches. L R L R | L resumes with the left as predicted. I check if the next touch is R."],
      skill: "On breath 6, Time and rhythm, listen with your skin. Track the gaps between touches separately from how strong they feel.",
      walk: [
        "A loose shutter",
        "With your forearm on the window sill you feel two quick knocks, a wait, then another pair.",
        ["Catch one knock as it reaches your arm.","Notice what comes just after it.","I feel a second knock close behind the first, then a quiet stretch."],
        ["Compare the gap inside the first pair with the wait between pairs.","Check whether the last two knocks are close again.","The first and last gaps are short. Only the middle one stretches out."],
        ["Use a mark for each gap, starting after the first knock.","Predict the next gap and leave the prediction open until another knock arrives.","S means short and L long. I have S L S. I expect L next if the pairs continue. Silence alone cannot confirm another pair."]
      ],
      diagnose: ["The sewing machine","Three pulses reach your foot at equal intervals. Each feels stronger. What speeds up?","The machine must be speeding up.","Notice the stronger last pulse. The waits are still equal.","Strength rose across the three taps. Their spacing stayed steady.","I marks intensity and G the gap. I₁ < I₂ < I₃ but G₁ = G₂. A shorter gap would support faster tapping."],
      apply: ["On a pontoon","You feel one slow lift, a pause and another lift. Is there a regular beat?","I feel a still moment between the lifts.","The two lifts feel alike. I have only one interval to judge.","G₁ is the gap between starts. A third lift gives G₂. Only then can I compare G₁ and G₂."]
    },
    "heptagon": {
      focus: "Travel or spread",
      setup: "Your palms rest against a warm bowl. Warmth begins near the base of one thumb.",
      beginner: ["On the Movement turn, notice where warmth began and whether it seems to move, widen or stay still.","The warm patch seems to grow across my palm.","Can you still feel the place where it started?"],
      intermediate: ["Track the first warm spot while a neighbouring spot comes into view. Compare their timing.","The centre stays warm while the edge reaches my fingers. It feels like spreading because the start is still there.","What would you have noticed if one small patch had simply travelled?"],
      advanced: ["Mark each region that feels warm. Use the overlap between successive groups to distinguish spreading from a shift.","T marks thumb and P marks palm. {T} becomes {T, P}. T persists as P joins. A move from {T} to {P} would tell a different story.","Could bringing a new area into attention explain the extra mark? Check the first area again."],
      transfer: ["A drop rolls along your wrist. What does the place behind it feel like?","I feel a small cool spot moving.","The first spot loses its coolness as the next one gains it.","A and B are successive spots. {A} becomes {B}. If I still feel both, I revise the last group to {A, B}."],
      skill: "On breath 7, Movement, revisit the starting spot as soon as a new one becomes involved. This helps separate spreading from travel.",
      walk: [
        "Warm sand",
        "Your heel settles into sunlit sand. Warmth reaches the arch of your foot.",
        ["Locate the first patch of warmth.","When another part feels warm, check the heel again.","My heel still feels warm as I begin to feel warmth under the arch."],
        ["Remember the boundary around the heel.","Compare the area before and after warmth reaches the arch.","At first only the heel feels warm. Now the area includes both, which fits spreading."],
        ["Sketch two possible endings in your mind. Would warmth stay behind or leave?","Test both by checking the heel and the arch together.","H means heel and A arch. {H} becomes {H, A}. Travel leaving the heel cool would give {A} alone."]
      ],
      diagnose: ["A moving shadow","Coolness appears on your forehead, then on your cheek. You never checked the forehead again. What happened?","The cool patch definitely spread.","Check the first spot too. You only know the cheek became cool.","Both spread and travel could give the same order. They differ in what stays behind.","F and C mean cool forehead and cheek. The ending could be {F, C} or {C}. A second forehead reading would decide."],
      apply: ["A drifting feather","A tickle starts at your knuckle and ends near the nail. What would support travel?","The tickle has left the knuckle.","I feel it at the nail while the old spot is quiet.","K and N are knuckle and nail. {K} becomes {N}. A lingering tickle at K would challenge a simple travelling point."]
    },
    "octagon": {
      focus: "Direction of movement",
      setup: "A loose cord slides over your palm as you let a blind down.",
      beginner: ["On the Direction turn, follow the contact from one familiar landmark to the next. If it rests, say so.","I feel the cord slide from the heel of my palm towards my fingers.","Where would the head of an arrow point?"],
      intermediate: ["Compare the path when the blind comes down with the path as it goes back up.","First the contact runs towards my fingers. On the return it travels towards my wrist along the same strip of skin.","Does the return retrace the same strip, or only head the other way?"],
      advanced: ["Give the start, middle and end short names. Reverse their order and test the proposed return against the sensation.","H is heel, C centre and F fingers. H → C → F predicts F → C → H on reversal. I feel it skim my thumb on the way back, so only the ends match.","Can you name a path with the same endpoints that would fail your reversal test?"],
      transfer: ["A breeze travels along your arm, then dies away. Trace only what you feel.","The coolness seems to head towards my elbow.","It moves from wrist to elbow, then fades there. I feel no return trip.","W means wrist, E elbow. I get W → E and a fade at E. I leave E → W unmarked until I feel it."],
      skill: "Movement asks whether a sensation travels. On breath 8, Direction, use two landmarks to show which way it goes and where it turns.",
      walk: [
        "A loose bracelet",
        "As your hand tilts, a bead brushes from your wrist towards your elbow, then slips back.",
        ["Catch the first touch near the wrist.","Find the landmark it moves towards.","I feel the bead heading up my arm towards my elbow."],
        ["Trace the outward stroke to its furthest point.","Follow the return stroke using the same landmarks.","The bead moves towards the elbow, stops halfway and heads back towards the wrist."],
        ["Choose one direction as positive. Separate each leg of the journey.","Check whether the return reaches the starting point.","I use + for elbowward and − for wristward. A + then a − leaves the bead partway up my arm. A reversal need not undo the whole journey."]
      ],
      diagnose: ["Barefoot on the shore","You see water running away from the beach. At your toes you feel steady coolness. What direction did you feel?","The coolness moved out to sea.","Stay with the steady cool patch on your toes.","You saw movement in the water. The felt patch stayed in place.","V marks visible flow and F felt motion. V points seaward while F is still. A travelling edge on the skin could give F a direction."],
      apply: ["A sliding scarf","The fringe brushes from the centre of your neck towards both shoulders. How many directions?","I feel a brush towards my left shoulder.","Two touches leave the centre together, one on either side.","C is centre, L and R the shoulders. C → L and C → R branch. A single L → R sweep would start at one side."]
    },
    "prism": {
      focus: "Felt tone",
      setup: "A cool sheet touches your legs on a warm evening. A folded seam catches your ankle.",
      beginner: ["When Felt tone arrives, let your response be pleasant, unpleasant, mixed or neutral.","I like the coolness. There is also a small irritation at my ankle.","Can you allow both responses to be present without choosing a winner?"],
      intermediate: ["Follow the tone of the coolness and the tone of the seam separately as the sheet settles.","The coolness still feels welcome. The seam eases and I stop minding it, though I can still feel it.","Which changed first, the contact or your response to it?"],
      advanced: ["Use + for pleasant, − for unpleasant and 0 for neutral. Keep a fixed order for two contacts and revise one sign at a time.","In the order coolness, seam, I go from (+, −) to (+, 0). I check that the seam is still present before assigning 0.","What extra sign would separate a missing sensation from a neutral one?"],
      transfer: ["You hold a heavy, smooth stone. How do weight and texture feel together?","I like the smoothness. I feel little about the weight.","As my hand tires, the weight bothers me while the surface stays pleasant.","In the order weight, texture, (0, +) becomes (−, +). I set the stone down and mark both absent."],
      skill: "On breath 9, Felt tone, notice how welcome a sensation feels. One touch can have several aspects, each with its own tone.",
      walk: [
        "The first splash",
        "At the edge of a fountain, cool mist reaches your face and a larger drop catches your collar.",
        ["Find one touch of water.","Does it feel welcome, unwelcome or somewhere between?","The mist feels refreshing on my cheeks. I would happily feel it again."],
        ["Notice what you like or dislike about the mist.","Compare the drop at your collar before describing the whole experience.","Both are cool. I welcome the mist and dislike the trickle inside my collar."],
        ["Predict the tone from coolness alone.","Check each place separately and keep any exception.","I use + for pleasant and − for unpleasant. Cool gives + at my cheek and − inside my collar. I need more than temperature to predict tone."]
      ],
      diagnose: ["A concert floor","The bass vibrates strongly through your shoes. You enjoy the sensation. What is its tone?","A strong vibration belongs under unpleasant.","You enjoy this vibration. Pleasant fits what you feel.","Strong describes the intensity. Enjoyment tells you its tone.","I is intensity and + is pleasant. High I with + is a counterexample to the rule that high I always feels bad."],
      apply: ["Fresh laundry","A warm towel surrounds you. The stitched label brushes your neck. Can you keep both impressions?","I like the warmth.","The warmth feels comforting while the tickle feels neutral.","I use + for pleasant and 0 for neutral. Warmth + and tickle 0 can coexist. I check whether repeated tickling shifts the 0."]
    },
    "cube": {
      focus: "Impulse and action",
      setup: "Your phone vibrates in a pocket while your hands rest on a table.",
      beginner: ["When Impulse comes round, catch the first hint of wanting to do something. You are free to act or stay still.","I feel a little pull to reach for the phone.","What did you want to do just before your hand moved, if it moved at all?"],
      intermediate: ["Separate the vibration, the urge and the action. Notice which parts of the sequence you actually experience.","The buzz stops. I still want to reach for the phone for a moment, but my hands stay put.","Could an urge last beyond its cue even if no action followed?"],
      advanced: ["Give urge and action separate signs. Test whether every urge predicts a movement in this example.","U means I want to reach and M means I move. With 1 for present and 0 for absent, I get (U, M) = (1, 0). That one moment breaks my rule that an urge always leads straight to action.","Can your notation show a later choice without erasing the moment when the urge stood alone?"],
      transfer: ["You hear a door open behind you. Trace any wish to turn.","I feel like looking over my shoulder.","The wish comes first. I turn only when I hear my name.","W means wish and T means turn. W alone becomes W + T. I check what happened between the two states."],
      skill: "On breath 10, Impulse, catch the wish to act. A movement may follow, or the wish may change before you move.",
      walk: [
        "A page lifts",
        "A breeze raises the corner of an open book. You feel your fingers getting ready to catch it.",
        ["Find the first hint of readiness in your hand.","Notice what your fingers actually do next.","I feel a little gathering in my fingertips. Then my index finger reaches out."],
        ["Keep the urge to catch the page in mind.","As the page settles, check the urge against your hand’s position.","The urge fades as the page drops back. My hand stays in my lap throughout."],
        ["Mark readiness and reaching as separate events.","Test whether readiness always ends in a reach.","U means an urge and R a reach. I notice U, then it passes without R. On a later page U is followed by R. The first case rules out an automatic link."]
      ],
      diagnose: ["An empty platform","You want to wave at a friend and keep both hands in your pockets. What did you experience?","I did nothing, so there was no impulse.","The wish to wave was the impulse.","The wish arose, yet the hands stayed put. These are two separate observations.","Give urge and wave 1 if present and 0 otherwise. This case gives (1, 0), so watching hands alone misses the urge."],
      apply: ["A favourite rhythm","A tune starts in a café. Can you locate a wish to join in?","I feel my toes ready to tap.","The wish starts on the first beat. My toe moves on the second.","U is readiness and T a tap. Here U precedes T by one beat. I check whether that delay recurs on the next phrase."]
    },
    "dodecahedron": {
      focus: "Coherence across responses",
      setup: "A friend offers to read your draft. You think you would welcome feedback, yet your grip tightens on the page.",
      beginner: ["At Coherence, notice one bodily response, one thought and one inclination. Let a missing part stay open.","My fingers tighten. I think “yes” and feel like holding the page a moment longer.","Which part was easiest to recognise directly?"],
      intermediate: ["Compare the direction of the thought with the action you feel drawn towards. Ask how the bodily feeling fits either one.","My thought favours sharing. Holding on fits the tight grip. I seem ready for feedback and hesitant about handing over the draft.","Can both responses make sense if you distinguish wanting feedback from wanting it right now?"],
      advanced: ["Set one question for all three signs, such as whether to hand it over now. Test a second reading against the same observations.","T is thought, U urge and G grip. T = yes, U = wait, G = tight. If T meant “eventually”, the conflict with U disappears. G alone cannot tell me which reading fits.","What would you have to ask yourself before deciding the responses disagree?"],
      transfer: ["A piece of music starts. Your foot taps and you consider joining the dance.","I feel the beat, think “I like this” and want to get up.","Enjoying the music and wanting to dance fit together. My foot is already moving.","E means enjoyment and D desire to dance. E + D fits this moment. I recall enjoying a song while sitting still, so E alone cannot predict D."],
      skill: "On breath 11, Coherence, put a sensation, a thought and an impulse beside one another. Ask which support the same next action.",
      walk: [
        "Your turn at the microphone",
        "You know the answer, think of speaking and feel your shoulders draw in.",
        ["Find the clearest bodily detail.","Notice the next thing you feel like doing.","My shoulders curl in. I still want to raise my hand."],
        ["Hold the thought of speaking alongside the urge.","Check how the posture fits those two.","My thought and urge both favour joining in. My shoulders draw back, so I check whether I also want a moment to wait."],
        ["Choose a single question about the next action. Mark uncertain evidence separately.","See what changes if the shoulders ease.","For speaking now I use + for support and ? for uncertain. Thought +, urge +, posture ?. My shoulders ease and I still want to speak. Posture alone was ambiguous."]
      ],
      diagnose: ["The unfamiliar path","You plan to explore a lane, lean towards it and feel an urge to turn home. Where is the tension?","All three point into the lane.","The urge points home.","The plan and lean agree. The wish to turn back pulls the other way.","Mark lane + and home −. Plan, lean and urge give (+, +, −). A majority still leaves a conflict."],
      apply: ["At a tasting","You think the soup smells inviting. You lean closer but want to wait for it to cool. What fits?","I want to smell it again.","Leaning closer fits enjoying the smell. Waiting fits my caution about tasting.","S means smell now, T taste now. I support S and defer T. Separating the actions resolves the apparent clash."]
    },
    "icosahedron": {
      focus: "Meaning and alternative readings",
      setup: "A letter with familiar handwriting arrives. Your stomach flutters before you open it.",
      beginner: ["When Meaning is highlighted, start with the sensation and notice the first meaning you give it.","My stomach flutters. The word “anticipation” comes to mind.","Can you say which part you felt and which part you named?"],
      intermediate: ["Try two plausible readings of the same sensation. Find the detail in the scene that favours each.","I recognise an old friend’s handwriting and feel excited. We lost touch after a row, so I also wonder if I am uneasy.","Which observation would help you tell those readings apart? They might coexist."],
      advanced: ["Keep the sensation fixed. Give each reading a short sign and update its support as more context appears.","F means flutter. E? means excitement and U? unease. F fits both. A friendly first line makes E more plausible to me, but I keep U? until I notice how I respond.","Could you revise the interpretation while keeping the original sensation exactly as you felt it?"],
      transfer: ["At the starting line of a fun run, your legs feel restless. What could that mean?","I feel restless and think “ready”.","I might be eager to start or tired of waiting. Both fit the restlessness.","R is restlessness, A eagerness and B boredom. R fits A? and B?. The urge to run when the line moves favours A for me."],
      skill: "On breath 12, Meaning, keep the physical detail fixed while you try a second interpretation. Look for evidence that would distinguish the two.",
      walk: [
        "Behind the curtain",
        "As you wait to go on stage you feel a grin forming and a tightness around your mouth.",
        ["Name what your face is doing.","Notice the first meaning you attach to it.","I feel the corners of my mouth lift. I read that as delight."],
        ["Try delight as one reading of the grin.","Recall a time you smiled out of embarrassment. Which detail would separate the two here?","The same grin could fit either. I am looking forward to my first line, which favours delight for me."],
        ["Give each explanation a sign. Predict one clue that might favour it.","Check for that clue while allowing both feelings to coexist.","D is delight and E embarrassment. I expect eagerness with D. I find eagerness and a wish to hide, so I keep D and E open."]
      ],
      diagnose: ["A crowded lift","Your arms are folded. You feel cold and have no room at your sides. What might the posture mean?","Folded arms prove I dislike the people here.","You can feel the cold. Folding your arms may be a way to stay warm.","Cold and limited space both fit this posture. Dislike would need its own evidence.","F means folded arms. Cold or cramped space could each give F. F alone cannot select dislike."],
      apply: ["The long queue","You shift your weight from foot to foot. What reading comes to mind?","I take my shifting as impatience.","It could be impatience or a search for comfort. My feet feel better after shifting.","I is impatience and C comfort seeking. If I still shift while happy to wait, I alone looks less convincing. I check for C."]
    },
    "geodesic": {
      focus: "Confidence and uncertainty",
      setup: "A faint vibration seems to pass through your desk. Your fingertips are resting on the edge.",
      beginner: ["On the Confidence and uncertainty turn, find one thing you can report clearly and one detail you are unsure of.","I feel a faint buzz in my fingers. I cannot tell which finger felt it first.","Can a feeling be faint and still be easy to recognise?"],
      intermediate: ["Compare your confidence in the sensation, its location and its source. Give a reason for each judgement.","I am sure of the buzz and less sure of its first location. I suspect the fan because I can hear it, but I have only heard and felt them together once.","Which claim rests on a guess about what produced the feeling?"],
      advanced: ["Give each claim a confidence mark. Change only the marks affected by a new observation.","✓ means clear to me and ? means uncertain. Buzz ✓, first finger ?, fan as source ?. The fan stops and the buzz continues, so I lower my confidence in the fan explanation alone.","If a source becomes less likely, must you also change your confidence that the buzz occurred?"],
      transfer: ["One sleeve feels damp after a walk. You recall both light rain and brushing a hedge.","My wrist feels cool. I am unsure whether the cloth is wet.","I feel more certain of coolness than of dampness, and least certain of the cause.","C means cool and D damp. C✓, D? becomes C✓, D✓ when I feel a wet patch. Rain? and hedge? both remain open."],
      skill: "On breath 13, Confidence and uncertainty, split a broad judgement into small claims. Give each claim only the confidence its own evidence earns.",
      walk: [
        "A stray thread",
        "Something brushes the back of your neck. You suspect a loose hair, but a jacket collar touches the same spot.",
        ["Find the touch you are sure of.","Leave the source open if you cannot feel it clearly.","I feel a tickle at the back of my neck. I cannot tell what brushed it."],
        ["Compare your certainty about the place with your certainty about the cause.","Look for a clue that could separate hair from fabric.","I can point to the spot. I never felt the hair itself, and the tickle returns when the collar shifts."],
        ["Give a mark to what you directly sense and another to suspected sources.","If the collar moves away, what result would challenge your guess?","✓ means felt and ? means uncertain. Tickle ✓, collar ?, hair ?. Another tickle with the collar clear weakens the collar explanation for that touch."]
      ],
      diagnose: ["The lift stops","You clearly felt a jolt. You did not see which floor the lift reached. What is secure?","I am certain it was the third floor because the jolt was so clear.","The jolt is clear. Check the floor sign.","Confidence in the jolt says little about the floor number.","J means jolt and F floor. A clear J is compatible with several values of F. Read the sign to test F = 3."],
      apply: ["A faint draught","A cool patch touches one cheek beside a closed window. What remains uncertain?","I feel coolness on the right.","The side is clear. I am less sure that air is moving.","C means coolness and D draught. C is clear but D is uncertain. A moving curtain could support D without identifying its source."]
    },
    "sphere": {
      focus: "Responsiveness to change",
      setup: "You set down a stack of books and rest your hands on a table.",
      beginner: ["When Responsiveness comes round, notice your hands and shoulders together. Find one thing that changed after the movement.","My fingers are free of the weight. I can still feel the edge of a book across them.","What remains just after the change?"],
      intermediate: ["Compare the timing of two responses and keep a third contact as a reference.","Pressure at my fingers drops at once. My shoulders soften a little later. My feet feel much the same throughout.","Which response would you have missed if you stopped at the first instant?"],
      advanced: ["Choose signs for several responses. Preserve their order and identify a detail that could test whether the pattern repeats.","P is finger pressure, T shoulder tension and F foot contact. P ↓ first, T ↓ later, F steady. Next time I put a book down I check whether T ever falls before P.","If the order reverses once, which claim about your response needs revising?"],
      transfer: ["You rest your elbows on chair arms after holding a sketchbook. What changes together and what lingers?","The chair meets my elbows. My wrists still feel busy.","Elbow contact grows immediately while the effort at my wrists eases gradually.","C means elbow contact and E wrist effort. C ↑ before E ↓. I try the other arm and check whether the delay is shared."],
      skill: "On breath 14, Responsiveness, bring earlier observations together around one small change. Follow its timing at more than one place, then return to Awareness.",
      walk: [
        "Uncurling a hand",
        "A soft ball rests in your loosely curled hand. Notice your fingers and forearm as the hand opens.",
        ["Find the pressure on one finger.","Let your hand open comfortably and notice what changes first.","The pressure leaves my little finger as soon as it opens. I can still feel the ball on my palm."],
        ["Take the finger pressure and forearm effort as starting points.","Compare how quickly each changes when you open the hand.","The pressure ends at once. My forearm feels busy for a moment before it settles."],
        ["Predict which response will come first and which contact will last.","Check the order again on another Responsiveness turn.","F is finger pressure, E effort and P palm contact. F falls before E while P remains. On a second opening F and E seem simultaneous. I keep P as the repeatable part."]
      ],
      diagnose: ["Leaning back","You lean back and loosen a shoulder strap together. The pressure eases. Which adjustment helped?","Leaning back alone explains it.","Both changes happened together. Try one comfortable change at a time.","Posture and strap fit both changed. Hold the strap setting steady to examine posture.","L is lean and S strap adjustment. L + S eased pressure. Testing L alone may give a different response."],
      apply: ["At the sink","You put down a sponge. What happens to the grip and the sense of dampness?","My fingers open. They still feel wet.","The grip eases immediately. The cool damp feeling lasts longer.","G is grip and D dampness. G ↓ while D stays steady. Drying my hands later changes D separately."]
    }
  };
  if (typeof module === "object" && module.exports) module.exports = lessons;
  else (root.FormShapeLessons ||= Object.create(null)).body = lessons;
})(globalThis);
