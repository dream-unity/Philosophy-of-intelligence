// Five rehearsals per shape, each with three independent readings.
(function(root) {
  const lessons = {
    "circle": {
      focus: "Give one image a home",
      setup: "Imagine a little brass wren perched on the chipped corner of your kitchen windowsill.",
      beginner: ["Choose an exact spot and settle the bird there as you breathe out.","I see its claws gripping the chipped corner.","Look away in imagination. What sits on that chip?"],
      intermediate: ["Revisit the same sill from the other end and compare what returns.","I remember the bird from either end, but only the chip brings back its curled claws.","Which detail belonged to the place and which to the bird?"],
      advanced: ["Use @ for “placed at” and test the reverse journey from the address.","I store wren @ chip. Chip → wren works, but “sill” alone leaves its position uncertain.","Can you recover the exact position without looking at your signs?"],
      transfer: ["Seat a blue marble in one fold of a curtain.","I tuck it in the lowest fold.","The curtain recalls blue, the fold recalls the whole marble.","I number folds from the bottom and use @ for position. Marble @ fold 1. I test fold 1 → marble with my eyes closed."],
      skill: "Circle gives an experience a single address. Test the address by letting the place return first and waiting to see what it brings back.",
      walk: [
        "A splash of orange",
        "A curl of orange peel comes to mind. Picture the cold metal tap in your kitchen.",
        ["On the exhale, wrap the peel round the base of the tap.","Look away in imagination. Return to the tap and feel where the curl touches it.","I see an orange spiral hugging the metal just above the sink. I can point to the exact spot."],
        ["Place the curl at the base of the tap. Remember its colour and shape.","Picture the kitchen as a whole, then move in to the tap. Which detail comes back first?","The kitchen brings back orange. At the tap I recover the twist and where it touches the metal. I never placed a whole fruit."],
        ["Use @ for placement. Record the smallest address you expect will work.","Hide the record. Test the kitchen and the tap base separately, without naming the peel first.","I set peel @ tap base. Kitchen → orange, tap base → curl. If “orange” alone could mean a fruit, I need the narrower address to recover the shape."]
      ],
      diagnose: ["Two alike","You left a shell on the left of two matching cushions. You recall a shell on the sofa, with no sense of side. How precise is that?","I recovered its exact position.","The sofa came back. Picture the left cushion alone and seat the shell in its seam.","The shell and sofa are clear. Left and right are still interchangeable in recall. Give the left seam a distinctive dent.","Let L and R mean the cushions. Recall gives {L, R} as possible sites. Test L alone before shrinking that set to {L}."],
      apply: ["A note in the air","Place a low hum at the brass latch of a gate. How could you recover a sound?","I feel the latch vibrate and hear the hum again.","I see the gate in silence. Touching the latch brings back the low pitch.","I use H for hum. Latch → H is my prediction. I picture the latch without humming first to test it."]
    },
    "half-circle": {
      focus: "Make one action a cue",
      setup: "Picture a brass wren on your windowsill. It spreads its wings when you turn its key.",
      beginner: ["Imagine winding once, then watch for the first movement.","I turn the key and see two gold wings open.","Which movement did you start?"],
      intermediate: ["Contrast touching the key with actually turning it.","My touch recalls the key, but the twist recalls the wings opening.","Can you start with just the twist and recover the response?"],
      advanced: ["Give the starting gesture and response different signs. Test a weaker gesture.","I use T for twist and W for wings open. T → W, while touch alone leaves W uncertain.","Does seeing W tell you how far the key turned?"],
      transfer: ["Give a paper lantern a cord that brings back its glow.","I tug and see light through the paper.","Holding the cord recalls its texture. Pulling recalls the glow.","Pull → glow. I use ? for an untested response and write hold → ? until I check."],
      skill: "Keep one address and add a gesture there. Half-circle asks which way the reminder works, from the deliberate action to the experience it retrieves.",
      walk: [
        "A pocket of rain",
        "Imagine a tiny rain cloud stitched inside the pocket of a coat by the door. Opening the pocket starts a shower.",
        ["Set the cloud inside the pocket on an exhale.","Return to the coat. Part the pocket with one finger and watch for the first drop.","I pull the fabric open and a drop lands on my finger. Opening the pocket is my reminder."],
        ["Store the shower with the pocket opening. Let the coat fade.","Visit once with the pocket closed and once with it open. Compare the detail that returns.","The closed pocket reminds me of the cloud. The opening brings back the drop striking my skin. I can distinguish the object from its action."],
        ["Give the opening and the shower separate signs. Predict what a smaller movement will recall.","Try touching the seam without parting it. Then open it fully.","I use O for opening and R for rain. O → R works. Touch → R fails this time. Hearing rain alone would still leave its trigger uncertain."]
      ],
      diagnose: ["Which came first?","A toy seal on the mantel claps when you tug its scarf. On returning, you imagine the clap immediately. What have you tested?","The clap proves that I remembered the tug.","You heard the clap. Return to the scarf and feel the tug before listening.","The sound returned on its own. Try the gesture first to check whether it can retrieve the same sound.","T means tug and C means clap. Recalling C alone tests neither T → C nor C → T. Try each direction separately."],
      apply: ["A folding fan","At your dressing table, let tapping a closed fan recall the painted crane spreading its wings. Which action starts the scene?","I tap the handle and see two painted wings open.","Holding the fan brings back the crane. Tapping brings back the opening motion.","I predict tap → wings. I try a stroke instead. If both work, a tap is sufficient here but may be unnecessary."]
    },
    "triangle": {
      focus: "Close the sequence",
      setup: "On the sill sits a clockwork wren. Turning its key opens a wing, the wing strikes a bell and the ring resets the key.",
      beginner: ["Replay one action per visit until the key is ready again.","I turn, see the wing strike, then hear the ring return the key.","What prepares the next turn?"],
      intermediate: ["Repeat the loop with a silent bell and locate the first missing reply.","The wing still strikes, but silence leaves the key turned.","Which actions happened before the break?"],
      advanced: ["Write three arrows, then remove one and predict where the loop stops.","I mark turn → strike → ring → ready to turn. Muting the bell removes the ring that resets the key.","Restore the sound. Can you recover the closing action unaided?"],
      transfer: ["At one desk, a stamp drops, makes a star and the star lifts the stamp.","I watch the star raise the stamp for another press.","Without ink the stamp drops but the star never lifts it.","Drop → star → lift → ready to drop. No star breaks the return."],
      skill: "Make the last event prepare the first one again. Test the third connection by pausing at the end and recovering the starting position without rebuilding the scene.",
      walk: [
        "The self-resetting swing",
        "At a porch, a wooden owl swings forward, taps a chime and rides the sound back to its starting perch.",
        ["Place the owl on the porch. Imagine one forward swing and hear the tap.","Follow the ringing sound back to the perch. See whether the owl can swing again.","The tap makes a ring. The ring carries my owl back. Its toes touch the perch, ready for another swing."],
        ["Rehearse swing, contact and return as a single circuit at the porch.","Repeat with a silent chime. Compare the first point where the two runs differ.","Both owls reach the metal. Only the ringing one travels back. The tap can happen without completing the circuit."],
        ["Label the three connections from perch to chime, chime to ring and ring to perch.","Silence the chime and predict which transition fails first. Restore just that transition.","I write P → C → R → P. Without sound, C → R fails first. If I supply R and the owl still hangs there, I must also repair R → P."]
      ],
      diagnose: ["A loose ending","A toy crab on a ledge pulls a cord. A flag rises and its shadow falls on a wall. What returns the crab to its start?","Three events make a complete circuit.","The shadow ends on the wall. Let it tickle the claw so the crab lets go and can pull again.","Flag and shadow follow one another, but neither yet prepares the next pull. Add the release, then test from the shadow.","Pull → flag → shadow is open. Add shadow → ready claw. Starting at shadow should now recover a fresh pull."],
      apply: ["The bubble","A bubble rises from a toy fish at the basin, bursts and sprays its tail. How can the spray prepare the next bubble?","The drops squeeze the tail and a fresh bubble appears.","A dry tail ends the scene. Spray presses the tail and starts another rise.","I use rise → burst → tail squeeze → rise. Divert the spray and I predict no squeeze, even after a burst."]
    },
    "square": {
      focus: "Find a second entrance",
      setup: "On a sill, either turning a key or whistling opens a brass wren’s wing. The wing strikes a bell whose ring resets the key.",
      beginner: ["Start once with the key and once with a whistle. Watch both sequences finish.","I whistle and see the same wing strike the bell and reset the key.","Where do both starts meet?"],
      intermediate: ["Imagine the key cannot open the wing. Test the spare cue.","The whistle still opens the wing, so I can recover the strike and the reset.","Would the whistle help if the wing itself were stuck?"],
      advanced: ["Represent the two entrances and test a failure they share.","I draw key → wing and whistle → wing, then wing → ring → key ready. Blocking the wing stops both.","Which single broken link would spare the whistle route?"],
      transfer: ["A clap or a tap wakes a toy frog. It leaps and lands ready for a tap.","I clap and watch it leap and land.","A silent clap fails, while a tap still wakes the frog.","Clap or tap → wake → leap → ready. Losing the leap defeats both starts."],
      skill: "Give a working circuit a second entrance. Try one entrance at a time, then locate the first action they both need.",
      walk: [
        "Two ways into the show",
        "A miniature theatre rests on your desk. A clap raises its curtain, the players bow, and the bow lowers the curtain. A foot pedal can raise it too.",
        ["Place the theatre on the desk. Clap, watch the curtain rise and wait for the bow.","Once the curtain falls, use the pedal instead. Find the first familiar sight.","My foot goes down and the same red curtain goes up. The players bow and the curtain drops again."],
        ["Follow each entrance from the closed theatre until the curtain falls.","Imagine first a broken pedal, then a stuck curtain. Which parts can still run?","A broken pedal leaves the clap available. A stuck curtain blocks both routes before the bow."],
        ["Let C and P stand for clap and pedal. Give the raised curtain a shared sign.","Test the routes with only one cue available at a time. Block their meeting point next.","C → U and P → U both reach curtain up, U. U → bow → closed is shared. If U is blocked, adding another trigger for U cannot restore the bow."]
      ],
      diagnose: ["One switch","Your miniature fountain starts when you touch a button. You call this “pressing” or “pushing”. How many entrances have you built?","I have two because I can name two.","Both words send your finger to the same button. Imagine a whistle starting the water as well.","The button breaking would stop both versions. A whistle that bypasses the button would survive that change.","Both names → button → flow. Test a second route, whistle → flow, with the button covered."],
      apply: ["An extra entrance","At a bookshelf, a knock wakes a dragon, its yawn lights a candle and the glow sends it to sleep. Add another way in.","I stroke a scale and see the same yawn.","A knock and a stroke both wake it. Neither puts it back to sleep without the glow.","I try knock or stroke → wake. If the candle fails, either cue wakes the dragon once but neither completes the reset."]
    },
    "pentagon": {
      focus: "Read the starting cue backwards",
      setup: "A key turn or whistle lifts a toy wren’s wing. The wing rings a bell and the ring resets the key. The wing marks the bell with a dot for a turn and a star for a whistle.",
      beginner: ["Start the wing twice and look at the mark left after each strike.","I whistle, hear the bell and spot a tiny star.","What mark would a key turn leave?"],
      intermediate: ["Cover the start of the scene and use just the final mark to recover it.","I hear the same bell after either start, but the dot tells me I turned the key.","Which information disappears if the mark rubs off?"],
      advanced: ["Encode the two routes with distinct marks and test whether you can reverse the code.","I set K → • for key and W → ★ for whistle. A star recovers W, but a common mark would leave K or W.","Can the ring alone select a unique start?"],
      transfer: ["A toy boat leaves a blue wake under sail and a white one under oars.","I see blue trail behind the sail.","From the white wake I recall rowing even with the boat hidden.","Sail → blue, oars → white. If both fade to grey I mark the origin with ? until I can check."],
      skill: "Keep both entrances and add a clue that survives the action. Read backwards from the result and check whether the clue actually distinguishes the two beginnings.",
      walk: [
        "The snow globe",
        "On a bedside table a turn or a shake starts a blizzard inside a globe. As the snow settles it leaves a spiral for a turn or a heap for a shake.",
        ["Place the globe. Rehearse one turn and watch the snow settle.","Look away, return to the spiral and let its shape remind your hand what to do.","My finger curls round the spiral. I recall turning the globe."],
        ["Run the turn and shake separately. Compare the snow in flight and on the ground.","Return when the snow is still. Decide which detail lets you retrace the gesture.","Both beginnings give me flying snow. Only the shape left on the ground separates them. The heap takes me back to a shake."],
        ["Encode the two gestures as T and S and give each a distinct ending.","Reverse the assignments from each ending. Now imagine that part of the glass fogs over.","T → spiral, S → heap. A clear spiral gives T. If all I see is snow, the possible starts are {T, S}. I need the outline to decide."]
      ],
      diagnose: ["One footprint","A toy horse on a rug trots at a click or a whistle. Either leaves the same hoofprint. Which sound happened?","A print means I whistled.","Both sounds leave that print. Give the whistle a second, tiny print beside it.","The mark tells you the horse moved. Compare the two finishes and choose a detail that differs.","Click → print and whistle → print. The inverse has two answers. I would test one print for click and two for whistle."],
      apply: ["A coloured echo","At a mirror a sung note leaves a blue halo and a spoken word leaves green. Recover the start from green.","I see green and recall a speaking voice.","Both voices leave a halo. Green tells me which kind of voice, but I cannot recover the exact word.","Green → speech recovers a category. Two different words both leave green, so the word itself remains unknown."]
    },
    "hexagon": {
      focus: "Change what steers the action",
      setup: "A key turn opens a toy wren’s wing. It drags a feather along a curved slot to strike a bell. The ring resets the key.",
      beginner: ["Turn the key and follow the feather along the slot.","I see it sweep left before the bell rings.","Can you picture the bend before you hear the bell?"],
      intermediate: ["Keep the key turn identical and reverse the curve of the slot.","The same turn now gives me a rightward sweep. The final ring stays familiar.","Which part of the toy changed the path of the sweep?"],
      advanced: ["Write the trace as a function of the guide, holding the starting cue fixed.","I call the sweep S. S(left slot) = left arc and S(right slot) = right arc, both after one turn.","Could you recover the slot from the ring alone?"],
      transfer: ["Aim a marble through a movable chute on a mantel.","I watch it roll into a cup.","The same push reaches a bowl when I turn the chute.","Landing(left) = cup, landing(right) = bowl. Swapping the guide swaps the target."],
      skill: "Insert a guide between the starting action and its effect. Change the guide alone to discover what information it carries.",
      walk: [
        "A ribbon of light",
        "On a bedside cabinet a button wakes a little lighthouse. Its turning mirror sends a ribbon of light to either edge of the cabinet.",
        ["Set the lighthouse down. Press the button and follow the beam to a mirror tilted left.","Turn only the mirror to the right. Press again and trace the beam.","I see light run to the right edge. My finger still starts in the same place."],
        ["Rehearse both mirror positions while keeping the lamp and switch fixed.","Return to the bright edge and trace the beam back. What selects the edge and what lights the lamp?","The button starts both beams. The mirror changes their destination. When I remove it I still recall the lamp lighting."],
        ["Use M for mirror direction and E for the lit edge. Model one press with each setting.","Predict the effect of restoring the first tilt. Test without moving the lighthouse.","For my two settings E(left) = left and E(right) = right. Restoring M to left should restore the left edge. With the lamp off, neither reading is available."]
      ],
      diagnose: ["The vanished guide","A toy cart rolls along a curved rail at your skirting board. You reverse the rail and push harder. Its landing changes. What selected the landing?","The harder push explains the entire change.","You turned the rail as well. Keep the push gentle and follow each bend.","Both push and rail changed. Compare two runs with the same push and only the rail reversed.","Write landing = f(push, rail). Test f(gentle, left) against f(gentle, right) before assigning an effect to the push."],
      apply: ["A leaf on water","A tap releases a leaf into a floating channel in the bath. Turn only the channel. What should move?","I see the leaf leave by a different side.","The tap still releases the leaf. The channel changes where it finishes.","I predict exit = channel end. I turn it back and check the original exit before assuming this holds with faster water."]
    },
    "heptagon": {
      focus: "Vary one condition",
      setup: "On your sill, turn a brass wren’s key. A curved slot guides its wing feather to a bell. The feather glides over silk and skips over ribs in folded paper.",
      beginner: ["Picture one pass over each surface at the same sill.","I see a smooth sweep, then feel three little catches.","Can you recall what was under the feather each time?"],
      intermediate: ["Keep the key and curved slot unchanged while swapping only the surface.","The sweep still ends at the bell, but the ribs divide it into short jolts.","Did the path change, or the way the feather travelled it?"],
      advanced: ["Track shape and texture separately, then predict a return to silk.","I write (arc, glide) → (arc, skips) on paper. Restoring silk should restore glide while the arc stays.","Can skips alone tell you which way the arc bends?"],
      transfer: ["Imagine the same toy wheel rolling over glass and gravel.","I hear a rattle on the gravel.","The route is identical and only the second pass rattles.","Path stays fixed. Sound(glass) = hush, sound(gravel) = rattle. I swap back to check."],
      skill: "Place a condition around the guided action. Preserve the route while testing whether the condition changes the way the route is followed.",
      walk: [
        "A dancer on a plate",
        "On your draining board a miniature dancer follows the circular rim of a plate. In socks she slides. In clogs she takes small steps.",
        ["Set the dancer on the rim in socks. Follow a continuous slide.","Replay the same circle in clogs. Listen as she reaches the same starting point.","I hear separate taps under her feet. She still comes round to the chip in the rim."],
        ["Choose the chip as a common start and finish. Hold the plate steady for both journeys.","Compare the footprint pattern halfway round and the final position.","The glide leaves an unbroken sweep. The clogs leave separate marks. The gap between marks changes, yet both routes close at the chip."],
        ["Use R for route and M for movement. Record both when the footwear changes.","Predict the result of putting the socks back on. Keep the same plate.","I get (R, M) = (circle, slide) then (circle, steps). I expect slide to return in socks. A change of plate would test a different condition."]
      ],
      diagnose: ["Soft and square","A bead follows a round, hard rim. You change to a square padded one and hear less tapping. What can you conclude?","Corners always make the bead quieter.","The new rim is soft too. Try padding the round one and listen.","Shape and padding changed together. Compare bare and padded square rims along the same route.","Let Q mean quieter. Square + padding → Q leaves two possible influences. Test square alone and padding alone against the original."],
      apply: ["Through the fog","A model train circles your bedside clock. In imagined fog you hear every wheel but see only the headlamp. What changes?","I can still follow the lamp all the way round.","I lose sight of the carriages while the wheel rhythm stays clear.","I mark visible detail V and rhythm R. Fog predicts V↓ with R steady. I clear the fog and check each separately."]
    },
    "octagon": {
      focus: "Separate two traces",
      setup: "On a sill, a toy wren’s feather sweeps left, leaving a blue line on paper and a groove in wax beneath it. Imagine some ink smudges.",
      beginner: ["Follow the blue line, then lift the paper and follow the groove.","I see the bend above and feel it beneath my finger.","Which single movement made both traces?"],
      intermediate: ["Smudge the ink and ask what you can still recover by touch.","My eyes lose the turn, but the wax still tells me it bent left.","Could the groove alone recover the colour?"],
      advanced: ["Give each result its own sign and record a missing reading without erasing the other.","I use I for ink, G for groove and ? for unreadable. At the smudge I = ? and G = left. I predict a left bend beneath the smudge.","What would you check before trusting that prediction?"],
      transfer: ["Picture a toy wheel leaving paint on a path and a rut in the soft clay underneath.","I follow a green stripe and a low channel.","Rain washes away green while the rut keeps the route.","I mark the lost paint colour with ? and record rut = left bend. I recover the turn but leave the colour open."],
      skill: "Follow one action into two different records. Practise recalling each on its own so the clearer one cannot silently supply missing details in the other.",
      walk: [
        "The skating beetle",
        "On a plate of frost, a tiny beetle skates in a zigzag. Its feet cut a track. A bell on its back rings once at every turn.",
        ["Place the beetle on the plate and picture two sharp turns. Follow the cut track.","Close your eyes in the scene and listen for the same turns.","My fingertip finds two corners. I hear two separate rings when I replay the skate."],
        ["Rehearse two turns, one left and one right. Return by touch and then by sound.","Cover the plate in fresh snow. Decide which part of the path sound can recover.","Two rings give me the number of turns. The groove also told me which way each turn went. I cannot hear that difference."],
        ["Let T count turns and B count rings. Make one run with the bell free.","Predict what would happen with the bell caught in the beetle’s scarf.","Normally B = T = 2. With the bell trapped, B = 0 can coexist with T = 2. I inspect the groove before concluding the route was straight."]
      ],
      diagnose: ["Blank film","A dancing puppet on a stool creates moving shadows and a row of photographs. The film was blank. Did the puppet stay still?","No photographs means no movement.","Follow the dancing shadow. The film failed to record it.","The shadow moved while the photos stayed blank. Only the photographic record is missing.","I use ? for an unavailable reading. (shadow, film) = (moving, ?) cannot support a speed of zero."],
      apply: ["A circle of ripples","A stone plops into the birdbath and rings spread out. Someone covers your ears. Which record survives?","I watch the rings grow wider.","I lose the sound while the widening circles still mark the splash.","Let S mean sound and W waves. I record (S, W) = (?, present). Uncovering my ears on a second drop tests the missing channel."]
    },
    "prism": {
      focus: "Pair two complete traces",
      setup: "A toy wren on the sill draws a hook in ink above a matching wax groove. At the end of each trace return to its start.",
      beginner: ["Trace start, bend and end in each layer, returning to the start. Pair the points in order.","I touch the notch under the first dot, the turn under the bend and the pit under the last dot.","At the wax turn, which point do you see above?"],
      intermediate: ["Imagine the paper slides sideways after the stroke. Match the three roles again.","The points no longer sit directly above one another, yet both bends still mark the change of direction.","Which pairing survives a shift in position?"],
      advanced: ["Number each loop 1, 2, 3 for start, bend, end. Test whether crossing preserves the next step.","I pair ink 2 with wax 2. Ink 1 → wax 1 → wax 2 gives the same result as ink 1 → ink 2 → wax 2.","Can you show both routes from ink 3 back to wax 1?"],
      transfer: ["Pair three notes of a repeating tune with three flashes on a music box.","I pair the opening, middle and closing notes with their flashes.","A late middle flash still recalls the middle note.","I number each note and flash in order. Note 3 ↔ flash 3 marks a pair. Both loops should return to pair 1 together."],
      skill: "Prism pairs the beginnings, middles and endings of two repeating sequences. Cross at a matching role, then carry on in the new sequence.",
      walk: [
        "The dancing fox",
        "A mechanical fox on your chest of drawers crouches, leaps and lands. Its music plays low, high and low again. The third note is held longer. Both sequences repeat.",
        ["Place the fox and rehearse the three movements. Listen for the note at take-off.","Cross from the leap to the high note, then hum what follows. Recover the movement that belongs there.","I hold the last low note as the paws touch down. The next short low note takes me back to the crouch."],
        ["Follow the fox from landing to crouch and cross to music. Return to the landing.","Cross to music first this time, then move forward one note. Compare the two arrivals.","Both give me the short low note. Pitch alone would also fit the landing, so I use duration to separate the roles."],
        ["Number the poses P and notes N from 1 to 3. Pair equal numbers.","Test crossing before and after moving one step. Include the return from position 3.","P3 → N3 → N1 and P3 → P1 → N1 agree. If I pair by pitch alone, the two low notes can swap and this test catches the error."]
      ],
      diagnose: ["The repeated flash","A toy window shows dawn, noon, dusk in a loop. Its lights blink white, gold, white. You arrive at white. Which sky is it?","White always takes me to dawn.","Dusk also flashes white. Look for the next flash.","Dawn is followed by gold. Dusk is followed by another white. Use the next event to recover the present one.","I use W for white and G for gold. In this cycle WG starts at dawn and WW at dusk. A lone W is ambiguous."],
      apply: ["The juggler","A toy juggler at your desk throws, waits and catches to the repeating sounds tick, hush, clap. Cross from the catch and continue.","My hands clap and I hear the next tick.","Catch to throw gives the same next beat as clap to tick.","With catch = 3 and throw = 1, I test 3 → 1 across the repeat. A missing tick breaks the pairing at the throw."]
    },
    "cube": {
      focus: "Check a reading twice",
      setup: "At a window, a toy wren draws a hook on paper and presses a groove into wax beneath. Follow each start, bend and end, then check by sight or touch.",
      beginner: ["Follow start, turn, finish and check on each layer, then return to the start.","I match both starts, turns and finishes, then pair looking at the ink with feeling the groove.","Which two actions serve as the last pair?"],
      intermediate: ["Cover one bend in ink. Use the corresponding wax check to reconstruct it.","I see a gap, feel a hook under it and uncover the paper to check my guess.","What if the groove and line start in different places?"],
      advanced: ["Pair the four positions by role. Distinguish an unknown reading from two conflicting ones.","I use ? for a hidden bend. If (eye, finger) = (?, left) I predict left. With (right, left) I first check the alignment.","Which pair permits a tentative repair and which calls for another inspection?"],
      transfer: ["Match a drawn stitch with a raised copy. Each has a start, loop, knot and final check by sight or touch.","I match start, loop, knot and inspection across the copies.","A frayed loop is clearer in the raised copy.","I write (drawing, raised copy). A missing reading (?, round) suggests round, but (square, round) calls for a second check."],
      skill: "Cube adds a fourth role to each sequence, the check that tells you whether to accept or replay it. Compare the checks before correcting a mismatch.",
      walk: [
        "The night ferry",
        "On your bed a toy ferry draws a route in light and presses the same route into velvet. Each starts at a dock, bends right and ends at a buoy. Inspect the light with your eyes and the velvet with a finger.",
        ["Place the ferry. Follow dock, bend and buoy in light. Look back along the route.","Follow the velvet by touch and check its bend. Imagine the light fades halfway.","I feel the groove turn right. I can use my finger to show where to light the bend again."],
        ["Pair both starts, both bends and both finishes. Carry out each check separately.","First cover the middle light. Then show it turning left while the velvet still turns right.","The covered bend gives me one reading. Opposite turns give me two conflicting readings. I go back to the dock and check direction before repairing either."],
        ["Write the two checks in order, eye then finger. Use ? for hidden.","Predict a repair for the hidden bend. Try the same rule with opposite bends.","With R for right, (?, R) suggests R. With L for left, (L, R) gives no unique repair. I verify the same dock and direction, then replay the ferry."]
      ],
      diagnose: ["A contrary beat","A wind-up drummer raises, strikes and rests. You count its motions and listen to the beats. Four visible strikes give three audible beats. What happened?","The fourth strike was silent.","One sound is missing. Replay slowly and listen at every strike.","The totals differ by one. They do not tell you which strike lacked a sound. Match each strike to a beat before deciding.","4 − 3 = 1 gives the count gap. Both (1, 0, 1, 1) and (1, 1, 1, 0) give three sounds if 0 means silent."],
      apply: ["Embossed letter","A seal in your drawer prints a crescent and raises it in relief. Check start, tip and end by sight and touch. The printed tip is hidden.","I feel for the raised tip and point to it.","Touch gives a location. Sight leaves the same part unreadable. I uncover it to check.","Let H mean the highest point by touch. I predict printed tip = H only if the starts and ends align."]
    },
    "dodecahedron": {
      focus: "Share an action across loops",
      setup: "A toy wren’s feather follows a guide. One loop runs from feather to guide to ink line to eye to gap and back to feather. The second runs through the same guide, then wax groove, finger and bump, back to feather.",
      beginner: ["Follow the shared action into each loop and let the final detail call the feather back.","I watch the gap call the feather back for a touch of ink. Then I feel the bump call it back to smooth the wax.","Can you name the same movement at the start of both?"],
      intermediate: ["Turn the shared guide, then separately imagine smudging only the ink.","Turning the guide changes both curves. Smudging the line changes only what I can see.","Which change must you carry into the neighbouring loop?"],
      advanced: ["Mark the shared link once, count distinct links locally and extend one neighbouring loop at a time.","I call feather → guide the shared link F. My count is 5 + 5 − 1 = 9 distinct links. Changing F affects both loops.","Can you recover both complete loops from F before adding another?"],
      transfer: ["On a loom, two loops start with shuttle pulling thread. Follow colour, eye, flaw or texture, hand, snag. Each calls the shuttle back.","I start each loop with the same pull of thread.","Changing thread changes both loops. Dimming the light changes my colour check.","I count 9 distinct links for this pair and test each loop after changing the shared pull."],
      skill: "Build two loops of five links around one experience. Rehearse the shared action once, then choose which loop to complete. A shared object alone is insufficient.",
      walk: [
        "The orange press",
        "A tiny press on your counter squeezes an orange. Follow press → orange → juice → glass → low level → press. Also follow press → orange → scent → nose → faint smell → press.",
        ["Place the press. Fill the glass in imagination. Let the low level prompt another squeeze.","At the next squeeze, follow the scent instead. Let a weak smell recall the press.","I can start both journeys by pressing the fruit. The glass brings me back by sight and the scent by smell."],
        ["Trace each loop until its reminder returns you to the press. Locate the shared action.","Cover the glass. Then try a separate run in which the press jams. Which loops lose a step?","The cover hides only my level check. A jam prevents the squeeze used by both. I can name where the two journeys part."],
        ["Mark press → orange once on your sketch. Count directed links in the two loops.","Predict which break would interrupt both. Test it from each of the two return cues.","5 + 5 − 1 = 9 distinct links. Both reminders still bring me to a jammed press, but neither can carry me through the shared squeeze."]
      ],
      diagnose: ["The same rose?","One loop begins rose → scent → nose. The other begins rose → colour → eye. The remaining steps are all different. Where is the shared action?","Both contain rose, so they share a link.","Follow the rose one step. One route smells it and the other sees it.","Only the starting object matches. Try beginning both with a hand lifting the rose before the routes split.","For rose R, R → scent differs from R → colour. Add hand → R to both and test whether that exact step serves both tasks."],
      apply: ["A clockwork mill","Two five-link loops at a model mill both start wheel → axle. One returns by flour, sack and low weight. The other by squeak, ear and silence. What if the axle slips?","I see the wheel turn without carrying the axle.","The sack and ear can still remind me to start. Neither can make the slipping axle turn.","I mark wheel → axle as A. Removing A opens both loops. Removing sack → low weight opens just one."]
    },
    "icosahedron": {
      focus: "Move between whole jobs",
      setup: "A toy wren draws ink on paper and presses wax below. Drawing and pressing share a guide, pressing and repair share a wax bump, repair and drawing share an ink gap.",
      beginner: ["Name one job at a time and visit the other two through the shared actions.","I go from drawing to pressing at the guide, to repair at the bump and back to drawing at the gap.","Can you unfold one job into its smaller actions?"],
      intermediate: ["Reach repair directly from drawing, then via pressing. Compare what needs attention.","The short route recalls the ink gap. The detour recalls a bump in the wax.","Which route would still work if the gap vanished?"],
      advanced: ["Draw one triangle of jobs. Label each crossing before extending to a neighbouring triangle.","I mark D for drawing, P for pressing and R for repair. D → R uses the gap, while D → P → R uses guide then bump.","Remove the guide crossing. Which pair now needs a detour?"],
      transfer: ["At one pottery wheel, shaping and glazing share a rim, glazing and firing a glaze, firing and shaping a crack.","I follow rim, glaze and crack back to shaping.","I reach firing through a crack directly or via the rim and glaze.","Shaping → firing fails without the crack, but shaping → glazing → firing still works."],
      skill: "Treat each complete job as one position. Travel a triangle of jobs, pausing at each crossing to recover the shared action that makes the change possible.",
      walk: [
        "The bookbinder",
        "At one stool a bookbinder folds pages, sews a spine and checks the book. Folding and Sewing share aligning edges. Sewing and Checking share pulling thread. Checking and Folding share opening the crease.",
        ["Set the book on the stool. Start at Folding and mime the action that leads to Sewing.","Reach Checking through the thread. Find the way back to Folding.","My hands line up the edges, tug the thread and finally ease open the crease. Each gesture brings the next whole job to mind."],
        ["Go from Folding to Checking directly. Recall precisely what your fingers do.","Return to Folding. Go by Sewing this time and compare the evidence each route gives.","Opening the crease lets me inspect the fold. Aligning and tugging also tests the thread. Both reach Checking, but they check different details."],
        ["Use F, S and C for the three jobs. Put the shared gesture on each crossing.","Imagine the crease cue vanishes. Find a surviving path and name the lost check.","F → C fails without opening the crease. F → S → C still works by alignment and tugging. Arrival at C does not prove that I inspected the fold."]
      ],
      diagnose: ["Three names","A teapot cues Filling, Pouring and Washing. You can recite those names, but no shared action comes back. What needs rebuilding?","Reciting the names proves I can cross between jobs.","Picture lifting the lid for both Washing and Filling. Try recalling Filling from the lift.","Names give an order. A shared gesture gives a reason to move. Recover the lift from either job before adding another crossing.","W and F stand for Washing and Filling. Test W → lift lid → F with F hidden. W followed by a supplied F bypasses that test."],
      apply: ["A single drum","Tuning and Playing share a tap. Playing and Packing share damping the skin. Packing and Tuning share loosening a strap. How do you reach Packing from Tuning?","I loosen the strap and recall the case.","I can loosen directly or tap and damp through Playing.","If strap → Packing fails I try tap → damp. A muted tap may also block that detour, so I test both."]
    },
    "geodesic": {
      focus: "Recover a finer instruction",
      setup: "On the sill a toy wren repairs a gap in an ink line. A red vane points left to show where its feather should land.",
      beginner: ["Zoom in on one crossing. Let the gap reveal the vane and follow its point.","I see the red tip touching the left lip of the gap.","Can you still name the whole job after following the tip?"],
      intermediate: ["Reverse the vane and compare what changes in the repair.","I still mend the same gap, but the first stroke now starts on the right.","Which part could you recover without the vane?"],
      advanced: ["Split gap → repair into two steps with the vane between. Try the same refinement elsewhere in the drawing.","I expand gap → repair into gap → vane → first touch. Turning the vane from left to right moves the first touch to the right.","Hide the vane. Can you show what is known and what remains open?"],
      transfer: ["A chipped toy boat needs paint. A ribbon indicates the first brushstroke.","I touch the brush to the knot at the bow.","Moving the knot changes my starting point while the task stays the same.","Chip → knot → starting point. Without the knot I mark the start with ? and still know I need paint."],
      skill: "Zoom in on one transition without losing its wider purpose. Put a precise instruction between a general cue and its effect, then recover the short and detailed versions.",
      walk: [
        "A carousel tooth",
        "A musical carousel on your mantel catches. A blue notch beside the jam shows which tooth to lift. Two teeth look alike.",
        ["Set the carousel on the mantel. Listen for the click that means “free the wheel”.","Slow the click down in imagination. Find the blue notch and lift the tooth beside it.","The click brings back the repair. The blue mark tells me which of the two teeth to lift."],
        ["Rehearse the repair first as click followed by release. Return and include the notch.","Move the notch to the second tooth in the imagined instruction. Keep the click identical.","Both clicks tell me to free the wheel. Only the detailed route changes my finger from the first tooth to the second."],
        ["Write the short route and expand just the step that chooses a tooth.","Shift the notch, then hide it. Predict what can still be recovered.","I expand jam → repair to jam → notch N → lift tooth beside N. If N moves, my target follows. When N is hidden, repair is known but the target remains uncertain."]
      ],
      diagnose: ["A useless middle","A model boat needs a patch on one of two leaks. You insert “boat” between leak and patch. Does it select a side?","An extra word always makes the repair more precise.","Both leaks belong to the boat. Put a red pin at the leak you mean.","The word repeats the object. A pin at the bow distinguishes it from the stern.","If bow and stern both → boat, boat cannot select one. Test pin at bow → front patch and move the pin to check."],
      apply: ["The missing beat","At your piano, “restart” brings back a tune but loses the entry beat. Add a silent count of two.","I count one, two and let the melody enter next.","The broad cue brings back the tune. The count also tells me when to enter.","With n silent beats, entry is beat n + 1. I test n = 2 at beat 3 and n = 1 at beat 2."]
    },
    "sphere": {
      focus: "Recover a rule from anywhere",
      setup: "A key opens a toy wren’s wing. One guide shapes both an ink line and a wax groove. A red arrow marks where to mend the ink gap. A bell sounds when the stroke ends.",
      beginner: ["Enter once through the key and once through the groove. Trace each route to the repair point.","I follow the key to the wing and the gap. The groove takes me through the shared guide to that same gap and arrow.","Can you point to the landing spot from either start?"],
      intermediate: ["Turn the arrow around. Revisit both routes and compare what needs revising.","Both routes now tell me to start at the far edge. I had to update the old image of the wing.","Does either route still lead you to the old edge?"],
      advanced: ["Treat agreement as a prediction. Test new entrances across the mesh and look for a failure.","I let L mean landing point. Turning the arrow right should give L(key) = L(groove) = right. I mark L(bell) with ? until I test it.","Could both routes agree and still use an outdated arrow?"],
      transfer: ["At a sewing box, reach the first torn stitch from the needle and from the seam.","I find the same loose loop both ways.","I move the repair pin and check whether both starts bring back the new stitch.","I test stitch(needle) = stitch(seam), then enter through the thread to challenge it."],
      skill: "Enter the same experience through distant details. Change one instruction, travel again and check whether all routes recover its new consequence and its reason.",
      walk: [
        "The weather house",
        "On a shelf, a toy cloud turns a dial. A pointer selects a red or blue door. A figure steps out and leaves matching footprints. At first the pointer shows blue.",
        ["Set the house down. Follow the cloud to the dial and see which door opens.","Start again at the footprints. Follow them back to the door and look for the pointer.","I find blue marks, the blue door and a pointer aimed at blue. I can get there from the cloud or from the tracks."],
        ["Run the scene both ways. Turn the pointer to red and imagine a fresh set of tracks.","Enter by the dial, then by the newest footprints. Check for a leftover blue detail.","The dial gives red, yet I first picture old blue prints. I replay the exit and follow only the fresh tracks to recover red from both ends."],
        ["Use P for pointer, D for door and F for fresh prints. Predict the colour of each after a turn.","Enter at each detail independently. Check the pointer itself even if door and tracks agree.","I expect P = D = F = red. If D = F = blue while P = red, two routes share an old result. I rebuild pointer → door and replay the exit."]
      ],
      diagnose: ["Two old echoes","A toy lighthouse now flashes twice. Both the imagined echo and the tally on its wall still give three. Which link needs checking?","Two routes agree, so three must be current.","Look back at the lamp itself. Hear two fresh flashes echoed and replace the old marks.","Echo and tally agree with each other and disagree with the changed lamp. Replay each from the change.","Echo = tally = 3 fails the independent test lamp = 2. I regenerate both records from the lamp before trusting agreement."],
      apply: ["The cinema reel","A toy cinema now runs backwards. A bird that used to fly out of a cage appears at the end. Check the new direction from the reel and the final frame.","I rewind the flight and see the bird go into the cage.","The reel says reverse. Ending inside the cage agrees, while the old empty cage would conflict.","If forward is in → out, reverse predicts out → in. I check both frames because a bird inside alone could also be stationary."]
    }
  };
  if (typeof module === "object" && module.exports) module.exports = lessons;
  else (root.FormShapeLessons ||= Object.create(null)).encode = lessons;
})(globalThis);
