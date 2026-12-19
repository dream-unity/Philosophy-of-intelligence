// Five rehearsals per shape, each with three independent readings.
(function(root) {
  const lessons = {
    "circle": {
      focus: "One spontaneous connection",
      setup: "A teaspoon rings against a cup. A bicycle bell comes to mind.",
      beginner: ["If a sound catches your attention, let the next image arrive in its own time.","I hear the bright little ring and picture my old bicycle.","What came next, even if it was just a moment of quiet?"],
      intermediate: ["Notice what the sound and the image share. Let the stream continue while you recognise the link.","The spoon and the bell both have a bright, short ring. It is the sound that connects them for me.","Could you name the connection in a few words without adding a story?"],
      advanced: ["Give the connection a short sign. Check whether it describes the order, the resemblance or both.","S means spoon, B means bell. S → B records the order. S ≈ B in sound still works when I reverse the comparison, though B came second.","Which part of your shorthand can you reverse without changing what happened?"],
      transfer: ["A patch of sun on the floor brings a yellow kite to mind. What joins them?","I see light and then a kite.","The yellow carries over from the floor to the kite.","P is patch and K kite. P → K is the sequence. P ≈ K in colour alone still fits when their shapes differ."],
      skill: "Circle offers one link. If a sensation brings an image or feeling with it, notice the crossing once. If nothing follows, leave the moment whole.",
      walk: [
        "Two soft thuds",
        "An apple lands in the grass. For an instant you picture a boot falling on a rug.",
        ["Notice the first thing that reaches you.","If the image follows, catch a detail in it before moving on.","I hear the apple land and see the boot. Both land with a soft thud."],
        ["Stay briefly with the quality of the landing.","See what carries over even though the objects change.","The grass and rug both soften the landing. The objects differ but the muffled sound feels familiar."],
        ["Give the transition a short sign if it helps.","Keep the order separate from your guess about the link.","A → B means apple followed by boot. The thud may connect them. If a silent falling leaf brings the boot back, I would consider the fall itself."]
      ],
      diagnose: ["An empty pause","A dab of cold paint touches your hand. No image arrives. What belongs here?","I need to invent a winter scene to complete Circle.","The cold spot is enough. Let the pause be there.","Distinguish the touch that arrived from a picture you would be choosing deliberately.","C means cold. Keep C alone. Adding C → snow would record a transition that has yet to occur."],
      apply: ["A turning wheel","A spinning wheel brings a pinwheel to mind. What passed between them?","I see the colours flicker round.","The spokes become petals of paper. Both turn around a still centre.","W → P marks wheel then pinwheel. Rotation is one candidate. A still wheel recalling it too would suggest shape also matters."]
    },
    "half-circle": {
      focus: "Image and feeling in return",
      setup: "You picture a reading lamp. A sense of calm arrives and the imagined room seems softer.",
      beginner: ["Let an image and the feeling beside it share your attention if they arise together.","I see a lamp. I feel quiet as the room comes into view.","Can you recognise the feeling even if the picture stays faint?"],
      intermediate: ["Notice how the image colours the feeling and how the feeling colours what you picture next.","The pool of light feels restful. As I settle, the corners of the room seem less stark.","What changed in the picture after the feeling arrived?"],
      advanced: ["Give the first and later images separate marks. Trace the return through the feeling and compare the two images.","R₁ is the first room, C calm and R₂ the later room. R₁ → C → R₂. The lamp stays bright while the contrast in R₂ softens. The sequence leaves the cause open.","Could the feeling have shifted while the picture stayed the same? How would that change the last mark?"],
      transfer: ["A steep trail comes to mind and you feel eager. Does the trail look any different next?","I see a steep track and feel keen to climb.","The climb stirs eagerness. Now I notice footholds where I first saw a wall.","T is trail and E eagerness. T₁ → E → T₂. I add footholds to T₂ while keeping the slope unchanged."],
      skill: "Sometimes the feeling that follows an image colours the image in return. Notice both directions only if they unfold on their own.",
      walk: [
        "The narrow alley",
        "A lane appears in imagination. Curiosity stirs, and the dark end begins to look like a doorway.",
        ["Let the lane appear as it does.","If the feeling shifts, see what stands out next.","I feel curious. Now I notice a thin line of light at the end."],
        ["Notice how the lane first feels.","If you are still looking inwardly, compare the same end of the lane.","The dark end first seems blank. With curiosity it begins to look like somewhere I could enter."],
        ["Distinguish the first image from the returning version.","Mark the feeling between them without assuming it did all the work.","L₁ → C → L₂ means blank lane, curiosity, possible door. If the door appeared before curiosity I would reverse the last two events."]
      ],
      diagnose: ["An unfinished return","A postcard image comes to mind, followed by homesickness. Attention moves to your feet. Was there a return?","Homesickness must have made the postcard look sadder.","The next thing you felt was your feet. Leave the postcard as it appeared.","The image led into a feeling. You never saw the image again to compare its tone.","P → H → F marks postcard, homesickness and feet. A second P would be needed to test whether its appearance changed."],
      apply: ["The crowded stalls","A market comes to mind, excitement follows, and the same bustle seems inviting. What changed?","I feel drawn towards the stalls.","The crowd stays dense. What felt overwhelming now looks lively.","M₁ and M₂ are the market before and after excitement. Density seems equal, welcome rises. I would reconsider if the crowd also thinned."]
    },
    "triangle": {
      focus: "A memory completes the scene",
      setup: "The smell of orange peel brings a playful feeling and a memory of making paper boats at your aunt’s table.",
      beginner: ["If a memory follows a feeling, let the three moments come into view at their own pace.","I smell orange, feel playful and see the table where we folded boats.","Which part came as a surprise?"],
      intermediate: ["Notice whether the remembered place changes your sense of the first detail.","The playfulness takes me to the table. I remember our boats floating in a bowl with curls of peel, and the smell now belongs to that afternoon.","What joins the last moment back to the first? If nothing does, leave the sequence open."],
      advanced: ["Mark the sequence. Close it only if the memory supplies a specific link back to the original cue.","O is orange, P playfulness and T the table. O → P → T. I add T → O because I recall the peel in the bowl. Without that detail I would leave the last link uncertain.","Can you explain each arrow in ordinary words, including the one that completes the loop?"],
      transfer: ["A squeak brings nervousness and then an old school hall to mind. You remember the floorboards.","I hear a squeak, feel nervous and picture the hall.","Remembering the floorboards gives the first sound a familiar place.","S means squeak, N nerves and H hall. S → N → H → S closes through the boards. I leave the source of today’s sound open."],
      skill: "A memory can give the first detail a new place in a scene. When that happens, follow the detail through the feeling and memory and back again.",
      walk: [
        "A green ribbon",
        "A flash of green brings pride, then a memory of a school garden prize. A ribbon appears on a pot.",
        ["Let the first colour catch your eye.","If a memory arrives, notice where that colour lands.","The green is on a ribbon tied around my pot. I feel proud again."],
        ["Notice what you knew about the colour before the feeling.","See what the remembered scene adds to that first patch.","It starts as a nameless green. Pride gives way to the prize table and I recognise the ribbon."],
        ["Use one sign for each part of the passage.","If the first detail returns, check what has been added.","G → P → M → G means green, pride, memory and green again. The last G has a place on the pot. A memory without green would leave the return open."]
      ],
      diagnose: ["The red balloon","A red balloon brings delight and a memory of a picnic with blue flags. No balloon appears there. What returned?","There must have been a red balloon at the picnic.","The picnic image contains blue flags. Leave the balloon in the first scene.","Delight joins the two scenes. Their decorations differ.","B → D → P marks balloon, delight and picnic. P → B is unobserved. A present association cannot establish an earlier event."],
      apply: ["A chipped plate","A white chip brings affection, then a memory of your uncle serving pears on that plate. Where does the chip return?","I see it by the sliced pear.","The bare chip becomes part of a familiar meal. The affection stays.","C → A → M → C is chip, affection, meal and chip. I can trace the return in imagination even if the original plate is gone."]
    },
    "square": {
      focus: "Two paths to one feeling",
      setup: "A striped towel recalls a swim. Later, a radio tune brings back the same unhurried holiday feeling.",
      beginner: ["Let each cue go by. If something familiar returns, notice it for a moment.","I picture the swim. Later I hear the tune and feel that holiday ease again.","What did you recognise the second time?"],
      intermediate: ["Follow each cue to the familiar feeling. Compare the detail that carried you there in each case.","The towel reminds me of floating. The tune brings back a slow drive. Both lead to a sense of having plenty of time.","Do the two routes recover the same feeling, the same place or both?"],
      advanced: ["Give each route its own middle step. Test whether they converge by choosing one feature of the destination.","I call unhurried ease E. Towel → floating → E and tune → drive → E. Time seems plentiful in both, but only floating brings the feel of water.","If you defined E as ease in water, would both paths still reach it?"],
      transfer: ["A bakery smell and a floury apron each bring back a sense of belonging. Which details carry it?","I recognise the same warmth twice.","The smell recalls sharing bread. The apron recalls being invited to help.","B means belonging. Smell → sharing → B and apron → helping → B agree on inclusion. The actions differ."],
      skill: "Two different beginnings may lead to a similar state. If a second route appears, compare the feeling at the end of each journey.",
      walk: [
        "The end of term",
        "A zip closing recalls packing away your books. Later an empty timetable appears. Both bring a sense of freedom.",
        ["Follow whichever image has arrived.","If that light feeling returns, notice where you feel it.","My shoulders lift when I picture the empty week. I felt that lift while packing too."],
        ["Notice what the packed books let you leave behind.","Compare the freedom in the empty week if it returns.","Packing means the work is finished. The blank week means I can choose. Both feel like having room again."],
        ["Name the two entrances and the proposed common feeling.","Keep one feature that would distinguish their endings.","Z → F and T → F mark zip and timetable leading to freedom. If only the zip brings relief, F describes just part of both experiences."]
      ],
      diagnose: ["Quiet at last","An empty office brings loneliness. A quiet garden brings contentment. Is the feeling shared?","Both places are quiet, so they bring the same state.","Loneliness and contentment feel different here.","Quiet is shared by the settings. The emotional endings differ.","Q means quiet. Q with office gives loneliness and Q with garden gives contentment. Q alone cannot predict which."],
      apply: ["Ready to begin","A sharpened pencil and the smell of fresh paint each bring anticipation. How do the routes differ?","I feel ready to start something.","One leads through a blank page, the other through a bare wall. Each has the same eager pause.","P → A and S → A mark pencil and smell reaching anticipation. A paint smell bringing only irritation next time would limit the pattern."]
    },
    "pentagon": {
      focus: "A change of viewpoint",
      setup: "You picture a rehearsal, first from the piano bench and then from the doorway.",
      beginner: ["If the viewpoint shifts, notice one detail that now stands out.","At the piano I see my hands. From the door I notice the whole group.","Where do you seem to be looking from now?"],
      intermediate: ["Keep the rehearsal in mind. Compare how one brief silence feels from the two positions.","At the bench I feel exposed during the pause. From the door it feels like the group is listening together.","What stayed the same in the scene while its meaning changed?"],
      advanced: ["Hold one event fixed and mark its felt meaning from each position. Check which detail might account for the difference.","P means the pause. P(bench) feels exposed and P(door) attentive. I notice listening faces only from the door. If they come into view at the bench too, I check the reading again.","Could what you can see matter as much as where you stand?"],
      transfer: ["Imagine a dog bounding up a path, first beside its owner and then beside a passer-by.","I see the dog from a different angle.","The same run feels playful beside the owner and uncertain beside the stranger.","R means the run. R(owner) ≠ R(stranger) in felt safety. I check whether seeing the wagging tail in both views narrows the difference."],
      skill: "A viewpoint can change while the event stays recognisable. If the scene turns, check where you seem to stand before interpreting the difference.",
      walk: [
        "A paper aeroplane",
        "You picture a paper plane flying from a balcony. Suddenly you are below it, watching its nose dip.",
        ["Find your place in the first image.","Notice where you seem to be when the plane dips.","I start by the railing. Then I am looking up from the lawn."],
        ["Notice the feeling as the plane leaves your hand.","If the view shifts, compare how the very same dip feels from below.","From above I hope it flies far. From below I wonder if it will reach me. The flight still looks steep."],
        ["Keep the flight fixed and give each position a sign.","Check whether the feeling changes as the position changes.","B means balcony and L lawn. I find pride at B and surprise at L. If I also picture a different flight, I cannot isolate viewpoint."]
      ],
      diagnose: ["A changing score","You picture a match from one seat. Your team falls behind and you feel worried. What shifted?","Worry proves I changed seats in my imagination.","You stayed in the same seat. The score changed.","The viewpoint is steady. The changed score accompanies the change of feeling.","V means viewing position and S score. V stays fixed while S changes. The mood shift cannot establish a change in V."],
      apply: ["A surprise party","The same shout of welcome comes first from inside the room, then from outside the door. Where are you?","I go from shouting to hearing the shout.","Inside I feel eager to surprise someone. At the door I feel surprised myself.","I means inside, D doorway. I → D switches my role from caller to listener. If I remain a caller, the position alone misses that switch."]
    },
    "hexagon": {
      focus: "The detail that carries you",
      setup: "A fan hums. An image of a ferry engine passes through your mind, followed by the harbour.",
      beginner: ["If a place comes to mind, notice any small image that passed just before it.","I hear the hum. There is a flash of an engine before I see the harbour.","What did you notice between the sound and the place? It may be unclear."],
      intermediate: ["Follow the middle image both ways. Ask what it takes from the sound and what it adds to the memory.","The engine shares the low hum of the fan. It belongs to the ferry I used to catch at the harbour.","Would the sound alone tell you which harbour it was?"],
      advanced: ["Mark the middle step and give each link its own meaning. Test what is lost when the middle step drops out.","F is fan, E engine and H harbour. F → E uses a similar sound. E → H uses a remembered place. F → H alone hides the switch from resemblance to memory.","Which step could change if the hum reminded you of a different machine?"],
      transfer: ["A flash of blue becomes a team scarf, then a stadium. What made the crossing possible?","I glimpse the scarf before the crowd.","Blue belongs to the scarf. The scarf reminds me where I wore it.","B is blue, S scarf and G ground. B → S → G uses colour then place. Another blue object could lead elsewhere."],
      skill: "When a memory seems to arrive in one leap, a small image may have carried you there. Accept a missing step if the link passes too quickly.",
      walk: [
        "A trace of mint",
        "A mint scent is followed by a striped sweet wrapper and a glimpse of the corner shop.",
        ["Notice the first impression that follows the scent.","If the shop appears, see what came just before it.","I see the stripes on a sweet wrapper before I see the jars in the shop."],
        ["Catch what joins the scent to the wrapper.","Compare that with what joins the wrapper to the shop.","The smell fits the sweet. The stripes remind me of a jar on the counter. The wrapper carries both details."],
        ["Mark the order and one clue for each crossing.","Keep an eye out for a shorter route if the scent returns naturally.","M → W → S means mint, wrapper, shop. Flavour leads into W and stripes lead out. M → S on another occasion would show W can be skipped."]
      ],
      diagnose: ["A cut in the film","You hear a tuning note and immediately remember a theatre. Later you reason that a violin would fit. What came between?","I definitely saw a violin first.","Only the note and theatre were clear at the time.","The violin is a later explanation. Keep it separate from the original sequence.","N → T records note then theatre. V for violin is a possible link. Mark V with ? until you actually notice it in between."],
      apply: ["A curl of steam","Steam becomes a dragon’s breath, then a picture book comes to mind. What carries the change?","I see the dragon between steam and book.","The breath keeps the curling shape. The dragon belongs to the book.","S → D → B marks steam, dragon and book. D carries shape in and story out. A book appearing first would change that order."]
    },
    "heptagon": {
      focus: "Context around one detail",
      setup: "You hear clapping in your imagination. The setting shifts from a concert hall to a quiet library.",
      beginner: ["Let the setting come into focus around the sound. Notice your immediate response.","The clapping seems ordinary at the concert. In the library I feel startled.","Which part of the setting did you notice first?"],
      intermediate: ["Keep the sound similar and compare what you expected in each setting.","At a concert I expect applause. In a library I expect quiet, so the same sound makes me look up.","Did the imagined sound grow louder or did it fit the setting less well?"],
      advanced: ["Mark the detail, the expectation and the response. Test your explanation against a small change of context.","A means applause. A fits a concert and surprises me in a library. At a library book launch I expect A again. The occasion predicts my response better than the building alone.","What other change could make the response switch while the sound stays fixed?"],
      transfer: ["A whistle sounds on a playing field and then in a cinema. What changes?","I feel surprised in the cinema.","On the field the whistle belongs to the game. In the cinema it interrupts my attention.","W means whistle. W fits the field and jars in the cinema until it comes from a match on screen. I revise my rule to include the source."],
      skill: "A setting can cast the same detail in a different light. If the surroundings change, check which part of the detail remains familiar.",
      walk: [
        "A knock after dark",
        "Three knocks sound in imagination, first at a puppet theatre and then at a cabin door.",
        ["Listen for the knocks in the scene that arrives.","If the setting changes, let your response register.","At the theatre I smile. At the cabin I feel my back straighten."],
        ["Notice what you expect to follow the first three knocks.","Compare what you expect in the other place.","I expect the curtain to rise at the theatre. At the cabin I wonder who is outside. The rhythm stays familiar."],
        ["Let a sign for the sound stay the same across settings.","Test whether the sound alone fits both reactions.","K means three knocks. K in the theatre brings delight, K at the cabin brings caution. If the cabin knocks were louder too, I would keep loudness in mind."]
      ],
      diagnose: ["A bright flash","A soft glow appears in a bedroom and a dazzling flash at a festival. Can you isolate the setting?","The different place alone explains why I jumped.","The light got brighter too.","Both the setting and the brightness changed. Either might matter.","P is place and B brightness. P and B both change. Equal B across places would give a clearer comparison if it arises."],
      apply: ["A raised hand","An open palm appears at a crossing, then at a reunion. What does it mean to you?","I feel like stopping at the crossing.","At the crossing it asks me to wait. At the reunion I take it as a greeting.","H is the raised hand. H with traffic suggests stop, H among friends suggests hello. Neither reading holds everywhere."]
    },
    "octagon": {
      focus: "Two changes side by side",
      setup: "You picture a swing travelling back and forth while you feel your shoulders settle.",
      beginner: ["If a moving image and a bodily feeling coincide, let both stay in view for a moment.","I see the swing return and feel my shoulders soften.","Which change is easiest to follow?"],
      intermediate: ["Notice what each does at the same turning point. Allow the two movements to differ.","The swing changes direction on its way back. My shoulders keep relaxing even as the swing reverses.","When one movement turns, what happens to the other?"],
      advanced: ["Choose one feature of the image and one bodily feature. Compare their directions over two matching intervals.","H is the seat’s height and T shoulder tension. On the climb H ↑, T ↓. On the descent H ↓, T ↓. The two move together only on the descent.","Would seeing only the first interval give a misleading rule about the pair?"],
      transfer: ["A tune grows loud and soft while your fingers gradually unclench. Compare the two changes.","I hear the tune and feel my hand loosen.","The sound swells and fades. My hand loosens during both parts.","V is volume, G grip. (V ↑, G ↓) becomes (V ↓, G ↓). I check whether G ever rises with V on the next swell."],
      skill: "Two changes can unfold together without following the same rhythm. If both remain clear, notice what each is doing at one shared moment.",
      walk: [
        "In the rear-view mirror",
        "Streetlights flash past in a memory of a car ride. A feeling of being far from home grows.",
        ["Notice one passing light.","If the feeling stays through the next dark gap, catch it there.","The light goes out of view. I still feel the pull of home."],
        ["Notice what comes and goes with the lights.","Compare the feeling across a bright stretch and a gap.","The lights appear and vanish, but the homesick feeling keeps growing through both parts."],
        ["Give each passing detail a sign. Compare the two at successive moments.","Look for a place where one change reverses and the other continues.","L means light and H homesickness. L rises then falls while H rises twice. The dark gap breaks a rule that they always rise together."]
      ],
      diagnose: ["An approaching train","The imagined train gets louder as your jaw relaxes. The sound then stops while your jaw stays loose. What followed what?","Every change in sound produced an opposite change in tension.","When the sound stopped your jaw stayed loose.","Loudness rose as tension fell. Later loudness fell but tension held steady.","L is loudness and T tension. L ↑ with T ↓ fits an opposite change. L ↓ with T steady breaks it."],
      apply: ["The turning pages","Pages flick by in your mind as a question gradually becomes clearer. What repeats?","The little flick happens again.","Each page turn ends and begins again. The growing clarity continues across turns.","P is a page turn and C clarity. P repeats while C rises. I would revise this if C reset after each turn."]
    },
    "prism": {
      focus: "A pattern in a new scene",
      setup: "You picture a gardener tying a sapling to a stake. A memory of a friend steadying your bicycle follows.",
      beginner: ["If a second scene appears, notice the familiar gesture in it.","I see a hand on my bicycle seat and recognise the feeling of being steadied.","What felt familiar before you put it into words?"],
      intermediate: ["Find who or what offers support in each picture. Notice what the support allows and where the comparison stops.","The stake steadies a sapling as it grows. My friend steadied the bicycle while I learnt to balance. My friend could decide when to let go.","Which part plays the same role, even though it looks different?"],
      advanced: ["Give the shared relationship a sign. Substitute the people or objects from the second scene, then test a limit.","S(a, b) means a steadies b. S(stake, sapling) and S(friend, bicycle) both fit. Adding “chooses when to release” would rule out the stake.","Can you preserve the useful resemblance without transferring a property that belongs to only one example?"],
      transfer: ["A stone holds a map down. You remember a hand keeping sheet music open in the wind.","I recognise the same steadying gesture.","The stone keeps the map readable and the hand keeps the music readable.","H(a, b) means a holds b in place. H(stone, map) and H(hand, music) fit. Only the hand can turn a page deliberately."],
      skill: "Look for a familiar relationship in an unfamiliar scene. If two images meet, ask what each part does for another part.",
      walk: [
        "Two small bridges",
        "A plank spans a puddle in your mind. A memory follows of a book laid between two cushions for toy cars.",
        ["Let the first crossing come into view.","If the toys appear, notice what their wheels travel over.","The cars roll over the book. It reminds me of walking across the plank."],
        ["Notice the gap, the crossing surface and what crosses.","Find their counterparts in the second scene as far as they appear.","Water becomes a gap between cushions. The book serves the plank’s purpose and the toy car takes my place."],
        ["Make one short statement that fits both images.","Test it by asking which part must reach both sides.","S is a surface and G a gap. S spans G for the plank and the book. A book resting on only one cushion would fail this test."]
      ],
      diagnose: ["Two red things","A red umbrella keeps you dry. A red scarf in a shop window catches your eye. What actually repeats?","They both shelter me from rain.","The same red stands out in both.","The umbrella shelters you. The scarf attracts attention. Their colour matches, their jobs differ here.","R means red and S shelters me. Both have R. Only the umbrella shows S, so R cannot establish S."],
      apply: ["Two warnings","A buoy marks a rock. Later you picture a flag beside a hole. What carries over?","My eyes go straight to the flag.","The buoy points out danger to a boat as the flag does for a walker.","M marks hazard H. Buoy marks rock and flag marks hole. A flag marking a finish line would break the hazard rule."]
    },
    "cube": {
      focus: "Where the resemblance breaks",
      setup: "Two memories of crossing a stream surface. Both have stepping stones, but the last stone is underwater in one.",
      beginner: ["When a familiar scene returns differently, let the changed detail stand out.","I recognise the line of stones. This time the last one has disappeared under water.","Which detail first told you this was a different crossing?"],
      intermediate: ["Trace the shared path up to the difference. Notice what changes in your body or plans from there.","Both crossings feel easy until the last step. In the second I tense and look for another route.","How far can you follow both memories before the same plan stops working?"],
      advanced: ["Give the shared part a short name, then split the routes at the first difference. Check which outcome you really remember.","P means the path to the penultimate stone. P → dry step → bank on one visit. P → submerged step → pause on the other. I mark the next step ? because I cannot recall it.","Does your notation distinguish a remembered detour from one you could invent now?"],
      transfer: ["Two arrivals at a station come to mind. In one, the familiar footbridge is closed.","I notice the barrier.","Both routes lead to the stairs. The barrier makes me turn back on my second visit.","S means arrival at the stairs. S → bridge → platform changes to S → barrier → return. I leave the later destination open."],
      skill: "A resemblance can hold for several steps and fail at the next one. If you notice a mismatch, keep the part of the pattern that still works.",
      walk: [
        "The last domino",
        "Two remembered rows of dominoes begin to fall. In one, the last piece is just out of reach.",
        ["Follow the falling row while it stays in view.","Notice the first piece that stays standing.","I see the very last domino standing after the others have fallen."],
        ["Notice how one piece passes the fall to its neighbour.","Compare the last pair in each remembered row.","Both rows pass the fall along. In the second row the next-to-last piece misses its neighbour, so the chain stops there."],
        ["Describe one link by whether a falling piece reaches the next.","Test the last link before applying the pattern to the whole row.","I use 1 for reaches and 0 for misses. The last links give 1 and 0. Matching every earlier link cannot settle the final one."]
      ],
      diagnose: ["The two lifts","Both lifts take you to the fourth floor. One opens onto the office, the other onto a locked lobby. Where do the routes differ?","The second lift must have reached a different floor.","Both reached floor four. The locked lobby is the difference.","The ride matches through arrival. The change is in access after the doors open.","F is floor and A access. F = 4 in both, A differs. Equal F cannot guarantee equal A."],
      apply: ["Folding paper","Two folded sheets become boats. Only one floats. What remains alike?","I see the same pointed bow.","Both hold the boat shape while dry. One loses it in water.","B is boat shape and F floats. Both have B before launching. Only one shows F, so B alone predicts too much."]
    },
    "dodecahedron": {
      focus: "One cue, two memories",
      setup: "A blue enamel mug appears in two memories, a noisy family breakfast and a quiet morning after moving house.",
      beginner: ["If the same object brings back another occasion, let each memory have its own place.","I see the mug on a crowded table, then on a packing box.","What belongs to just one of those mornings?"],
      intermediate: ["Notice how the same cue sits inside two different felt states. Find a detail that helps you tell the memories apart.","The mug and clatter bring back company. The mug beside the packing tape brings back the stillness of an empty room.","Can you revisit one morning without borrowing a detail from the other?"],
      advanced: ["Give the shared cue one sign. Add the smallest extra detail that lets you recover each occasion separately.","M is mug, C clatter and T tape. M + C brings breakfast, M + T the move. M alone leaves two possibilities. I check that I did not put the tape at breakfast.","What extra cue would still work if the room were silent in both memories?"],
      transfer: ["The same song played at a wedding and on a solo drive. What separates the two returns?","I see dancers, then the road.","The dancers bring back excitement. The road brings back quiet concentration.","S is song. S + dancers recalls the wedding, S + lane markings the drive. S alone cannot choose between them."],
      skill: "One detail may belong to two memories. Keep that detail in place while noticing which surrounding details and feelings belong to each occasion.",
      walk: [
        "A brass key",
        "A heavy key appears at the first opening of a studio and again on the day you hand it back.",
        ["Notice the feel of the key if it appears.","If the second moment comes, find one detail that places it.","I feel the teeth against my thumb. The second time there are pale squares where pictures used to hang."],
        ["Let each return of the key bring its own surroundings.","Compare the feeling of the bare walls on each occasion.","The empty walls feel full of possibility at the start. With the pictures gone they feel lonely. The key is familiar in both."],
        ["Give the shared detail a sign and mark what separates the two returns.","Check which detail lets you identify one memory without the other.","K is the key. K alone fits both days. K with picture marks fits the farewell here. If the marks were there when I arrived, that clue would fail."]
      ],
      diagnose: ["One checked blanket","You remember a checked blanket at a picnic and later during a power cut. Which memory contains the candle?","The candle must have been at both because the blanket was.","Place the candle only where you remember it.","The blanket is shared. A candle recalled during the power cut says little about the picnic.","B is blanket and C candle. B appears twice. C in the picnic stays ? unless it returns with that scene."],
      apply: ["The chalk line","A line on the ground recalls a school race and drawing a street game. What separates them?","I see a starting whistle in one scene.","At the race I wait behind the line. In the game I draw it myself.","L is line. L with waiting suggests race, L with drawing suggests game. L by itself leaves the occasion open."]
    },
    "icosahedron": {
      focus: "Moving between whole episodes",
      setup: "A childhood kite flight gives way to a memory of sailing. In both, a line pulls tight in your hand as the wind catches.",
      beginner: ["Let each episode gather into one impression. Notice the moment the first gives way to the second.","I see the kite climbing. I feel a tug and suddenly I am on the boat.","What was still present as the scene changed?"],
      intermediate: ["Follow the shared detail into the second episode. Notice how its role changes with the scene.","The pull tells me the kite is climbing. On the boat a similar pull tells me the sail has filled. My hand recalls both, but the actions differ.","Can you recover one detail unique to each episode as well as the link between them?"],
      advanced: ["Give each whole event a short name. Unpack the shared relationship inside both, then check if it can take you back.","K is kite flight, S sailing and T the line pulling tight in wind. K → T → S. Returning through T, I recover the kite reel and keep the cleat with S.","Would a different tug still connect these episodes if the wind were missing?"],
      transfer: ["Kneading bread brings back a pottery class. Both involve pressing material that yields beneath your palms.","My hands move from dough to clay in memory.","The pressure is familiar. In one scene I fold the dough and in the other I shape a bowl.","B means baking, P pottery and Y the yielding feel. B → Y → P. Going back through Y, I recover the flour, keeping the kiln with P."],
      skill: "Let a whole episode pass into another through a shared detail. See whether the next episode brings its own sequence of actions and feelings with it.",
      walk: [
        "The tightening knot",
        "You remember lacing skates before a first lesson. The pull of the lace becomes the tug of a tent rope in a storm.",
        ["Notice what your hands seem to be doing.","If the scene changes, catch the first detail that places you elsewhere.","I am pulling a cord. Then I hear canvas snapping and I am at the campsite."],
        ["Let the tug join the two scenes.","Compare what each episode is moving towards.","I fasten the skates to step onto ice. I tighten the rope to keep the tent secure. The same pull carries me from excitement into urgency."],
        ["Use a short name for each episode and a separate sign for the crossing.","Check that you can recover a different next event on either side.","Skating → T → camping, where T is tug. I step onto ice in one and check a peg in the other. If only the rope appears, the second episode is incomplete."]
      ],
      diagnose: ["The bright tray","A school lunch, a shiny tray and a flash of light appear. Did a second whole episode arrive?","The flash means I revisited my birthday dinner.","Only the flash followed the tray. Leave room for what comes next.","A flash could fit many meals. No birthday action or setting appeared.","L → T → F marks lunch, tray and flash. To add dinner D, look for something belonging to D beyond the shared glint."],
      apply: ["A spinning thread","A snapped fishing line brings back a snapped sewing thread. What else returns?","I find myself looking for a needle.","I untangle the reel by the river. At home I thread the needle again.","River → snap → sewing. The repair changes from reel to needle. If I only hear a snap, I leave the destination open."]
    },
    "geodesic": {
      focus: "A finer turning point",
      setup: "You remember waiting for a train. A station announcement is followed by relief, with a brief image of the platform number in between.",
      beginner: ["As the feeling shifts, notice one small detail that comes into focus near the change.","For an instant I see the number seven on a sign.","Was that detail actually present or are you filling it in afterwards?"],
      intermediate: ["Follow the change in a little more detail. Ask what the brief image added to the sound.","I hear the voice, picture platform seven and feel my jaw relax. The number gave me a place to go.","Which part of the transition would be missing if you reported only the announcement and the relief?"],
      advanced: ["Write a short sequence mentally. Insert the finer detail where it belongs and mark the part whose timing is uncertain.","A means announcement, N number and R relief. A → R becomes A → N → R. I am sure N followed A but unsure if relief began before N, so I keep that order tentative.","Does the added detail clarify the timing, or only give you a possible explanation?"],
      transfer: ["A friend’s serious face breaks into a smile. Your tension eases as you notice a tiny change near the eyes.","I notice a crease at the corner of one eye.","The eyes seem to soften before the full smile. My shoulders drop around then.","E is softer eyes, S smile and D shoulders dropping. E → S is clear. D near E is my best estimate, so I leave their precise order open."],
      skill: "A tiny event sometimes appears inside a larger change. If it becomes clear, place it before, during or after the turn in feeling without filling gaps from guesswork.",
      walk: [
        "The delayed reply",
        "You remember waiting for a reply. Between the screen lighting up and relief, you glimpse a familiar nickname.",
        ["Catch the first detail that becomes readable.","Notice where the relief begins if you can tell.","The nickname stands out. I feel my shoulders drop before I see the full message."],
        ["Separate the glow of the screen from recognising the name.","Compare how you feel just before and after recognition.","I am still waiting when the screen lights up. I soften as I see the nickname, before the rest of the text."],
        ["Give the close events signs and leave uncertain order open.","Test whether you needed the full message for this first relief.","N is nickname, R relief and M full message. N → R → M puts relief before M. It leaves open whether the name alone was enough."]
      ],
      diagnose: ["The missing beat","You remember a door creaking and then laughter. You cannot place the moment you recognised the visitor. What is known?","I must have recognised them halfway through the creak.","You recall the creak and the laughter. Keep the recognition time open.","The remembered sounds have an order. Recognition has no clear position between them.","C → L is creak then laughter. R for recognition has uncertain timing. C → R → L remains one possibility."],
      apply: ["Changing light","A cloud thins. A glint appears on a roof just before delight. Which detail refines the turn?","I see a bright point on the tiles.","The sky had already lightened. The small flash came closer to the delight.","C → G → D means cloud thins, glint, delight. A later D without G would challenge the idea that a glint is required."]
    },
    "sphere": {
      focus: "Returning through different details",
      setup: "You remember a dawn swim. The sting of cold water and a friend’s laugh each bring part of the morning back.",
      beginner: ["Let whichever detail is present open into the wider scene. Include any bodily response or feeling that comes with it.","I hear the laugh, see the pale beach and feel my face soften.","Which part returned on its own? A fragment is enough."],
      intermediate: ["If a second way into the memory appears, notice what returns through both routes and what depends on the starting cue.","Through the cold I remember the beach and tense my shoulders. Through the laugh I see the same beach and smile. The place returns more faithfully than the feeling.","What can you recognise from either starting point, even if your response differs?"],
      advanced: ["Let a sign stand for the whole return. Unpack it into place, bodily response and felt state. Compare the parts before treating two returns as equivalent.","I use (place, body, feeling). Cold gives (beach, tight shoulders, alertness). Laughter gives (beach, smile, ease). Only the first part agrees. I let the next detail show whether ease can return by another route.","If one missing detail resurfaced, which part of your comparison would you update?"],
      transfer: ["The smell of sawdust and the sound of a plane on wood both recall a workshop. What comes back with the place?","I picture the bench and feel my hands settle.","Both cues bring back the bench. The sound also brings back the rhythm of working.","I track (place, movement, feeling). Smell gives (bench, ?, calm) and sound gives (bench, steady strokes, calm). I keep ? until a movement actually returns."],
      skill: "The same episode may open from a sound, a feeling or a bodily detail. If another entrance appears, check how much of the scene and its felt state return together.",
      walk: [
        "The last lantern",
        "The rustle of paper recalls a lantern parade. Later, a remembered warmth in your palms brings back the same street.",
        ["Follow the first detail into the scene.","If a second detail opens the scene again, notice one familiar part.","I see lanterns above the cobbles. With the warmth in my hands I see that street again."],
        ["Notice the place, the people and the feeling that arrive with the rustle.","Compare what returns through the warm palms.","Both bring the cobbles and my sister beside me. The rustle brings excitement. The warmth brings quiet affection."],
        ["Mark each entrance and check place, companion and feeling separately.","Test the claim that either entrance restores everything.","I use 1 for match and 0 for difference. Rustle versus warmth gives (1, 1, 0) for place, companion and feeling. The full return fails on feeling."]
      ],
      diagnose: ["The old cinema","The smell of popcorn recalls a cinema and your delight. A red curtain recalls the cinema alone. How much returned?","Finding the cinema again means I felt the delight again too.","The curtain brought back the cinema. The delight was clear only with popcorn.","The setting returned through both routes. The second feeling remains uncertain.","P is place and D delight. Popcorn gives (P, D), curtain gives (P, ?). Missing evidence for D leaves it open."],
      apply: ["A night outdoors","A cricket call and the roughness of a blanket each recall a camp. What comes back together?","I see the tent beside a tree.","Both bring the tent and stillness. Only the call brings back the stars.","T means tent, S stillness and L starlight. {T, S, L} and {T, S} share T and S. A different sound may bring back less."]
    }
  };
  if (typeof module === "object" && module.exports) module.exports = lessons;
  else (root.FormShapeLessons ||= Object.create(null)).open = lessons;
})(globalThis);
