// Five rehearsals per shape, each with three independent readings.
(function(root) {
  const lessons = {
    "circle": {
      focus: "Place and retrieve",
      setup: "A spool of scarlet thread comes to mind. Give it the top hook of the coat rack.",
      beginner: ["Settle it there on the exhale. On a later visit, begin with the hook alone.","I hang the spool by its loop. Returning to the top hook brings back red thread.","Can you recall where the loop rests?"],
      intermediate: ["Compare placing the spool with recalling it from its place.","I chose the colour while placing it. On return I recovered the loop first, then the colour.","Which detail returned without your adding it again?"],
      advanced: ["Use @ for placement and an arrow for retrieval. Test one detail you might have lost.","I store red spool @ top hook. Top hook → spool works, but colour = ? until I recall the thread.","Can you distinguish an unverified detail from a different colour?"],
      transfer: ["Set a paper kite against the third stair and revisit it.","I find the folded tail on the third stair.","The landing recalls a toy, while the exact stair restores its tail.","Kite @ stair 3. Stair 3 → kite. I test the tail separately."],
      skill: "Begin with the fresh experience. On Circle, placing and retrieving that one experience completes the whole turn. Leave other memories at their own places.",
      walk: [
        "A squeak at the gate",
        "You hear a shoe squeak on wet tiles. Imagine a gate at the entrance to your memory palace.",
        ["On the exhale, give that squeak to the gate hinge. Let the sound fade.","On a later breath, picture the hinge alone. Gently swing the gate.","The same short squeak comes back as the gate moves. I stay at the hinge for the whole turn."],
        ["Place the sharp squeak at the hinge. Notice how long the original sound lasts.","Revisit the hinge. Compare what you hear now with what you first heard.","I recover the high pitch but imagine a much longer creak. I shorten the swing to recover the original quick sound."],
        ["Use @ for placement. Record pitch and duration separately before leaving the sound.","Return from the place alone. Mark details you can recover before consulting the original.","I stored (high, short) @ hinge. Hinge → (high, ?) means I recovered pitch. I retest duration after one brief swing."]
      ],
      diagnose: ["The ready-made story","A peppermint taste arises. You immediately imagine a sweet shop, a till and a child. You cannot say where you left the taste. What was missed?","A detailed story gives me a reliable address.","Place the cool taste on one familiar spoon. Revisit the spoon.","The story added people and places. Test whether one fixed spoon can recall the coolness without the story.","Let P mean peppermint. I need place → P. P → shop → child only tests what follows P."],
      apply: ["Ten seconds of applause","You hear a short burst of applause. Give it the bottom drawer. How do you check the placement?","I open the drawer in my mind and hear clapping.","I hear the claps again but lose the length of the pause afterwards.","I expect drawer → applause. I test the ten-second detail separately and mark duration unknown if only the claps return."]
    },
    "half-circle": {
      focus: "Take a cue elsewhere",
      setup: "A spool hangs on the coat rack. A needle appears next. Give it the windowsill.",
      beginner: ["Give the spool the action “unwind” and let the thread lead to the needle’s eye.","I see the spool turn on its hook and follow red thread to the sill.","What did you store at each place?"],
      intermediate: ["Recall each item directly, then see whether unwinding alone leads to the same needle.","The sill gives me the whole needle. The thread brings me first to its eye at that same sill.","If the thread breaks, can the place still retrieve the needle?"],
      advanced: ["Use @ for the two addresses and one arrow for the thread leading to the needle. Remove that link and test direct recall.","I mark spool @ hook and needle @ sill. Deleting spool → needle via unwinding leaves sill → needle available.","Which cue needs repairing if the sill still works?"],
      transfer: ["Place a brush by the sink and a canvas at the door. Follow a streak of paint.","I follow the brushstroke to the canvas.","The door recalls the canvas directly and the streak reaches it by colour.","Brush → canvas via paint fails if paint fades. Door → canvas still works."],
      skill: "Give the new entry its own address and a cue that takes you to an earlier one. Check the destination separately before relying on the cue.",
      walk: [
        "The tide in a shell",
        "A low surf sound already lives at the bath. A striped shell comes to mind now. The soap dish is free.",
        ["On the exhale, rest the shell in the dish. Return to the dish to recover it.","Lift the shell to your ear. Follow the roar to the bath and recall the surf there.","I see the stripes at the dish and hear waves at the bath. Lifting the shell takes me between them."],
        ["Store the shell. Recall the surf from the bath on its own.","Return to the dish and follow the listening gesture. Compare both arrivals at the bath.","Both bring back surf. A faint whistle appears only when I listen through the shell, so I leave that detail with the gesture."],
        ["Use S for shell and W for waves. Mark their places before adding the gesture.","Remove the listening cue in imagination. Test each place and the crossing independently.","Dish → S and bath → W survive. S → W fails without the lift. I repair that gesture and check again from the dish."]
      ],
      diagnose: ["A crowded bowl","A lime lives at the fruit bowl. A grater appears and you put it on the lime. You want two separate entries. What is missing?","Their touching gives each a distinct address.","Give the grater a hook. Let the smell of zest lead back to the bowl.","The bowl now prompts a pair. Rehearse hook and bowl separately, then add the scent between them.","Two objects @ bowl leave one address. I test hook → grater and bowl → lime before grater → zest → lime."],
      apply: ["The red flag","A race finish lives at the arch. Store a red flag at the bench. What action could bring you to the finish?","I wave the flag and see the arch.","The arch alone recalls the finish. The wave gives me a reason to go there from the bench.","Bench → flag → wave → arch works forwards. I start at the arch to test whether the reverse also works."]
    },
    "triangle": {
      focus: "Make feedback close the loop",
      setup: "A spool hangs on a hook. Feed thread to a needle on the sill, stitch cloth on the table and let a bare patch call the spool back.",
      beginner: ["Give each action a place to lead you, then return to the hook.","I feed the needle, stitch the cloth and see a bare patch asking my spool for more.","Which detail sent you back?"],
      intermediate: ["Picture the cloth complete. Compare its reply with that of the bare patch.","The bare patch tells me to unwind again. The finished cloth tells me to leave the spool still.","Where did the decision to repeat arise?"],
      advanced: ["Write a three-link loop and make the last instruction depend on a visible condition.","I set spool → needle → cloth → spool. Gaps > 0 means feed again, gaps = 0 means stop.","Can you reconstruct the stopping rule from the cloth alone?"],
      transfer: ["Store a jug, pot and soil in three places. Pour, soak and check for dryness.","I return to the jug when I see dry soil.","Dry soil prompts another pour while damp soil ends the round.","Jug → pot → soil → jug. Dry means repeat, damp means stop."],
      skill: "Store a fresh entry, then let two existing entries carry its result back as feedback. Give the last cue a clear instruction for what happens on return.",
      walk: [
        "Balancing the scales",
        "A balance lives on a shelf and its pointer at the clock. A little brass weight arrives. The left pan is too light.",
        ["Place the weight at the mat. On returning, send it to the left pan on the shelf.","Follow the tilt to the clock. A high left pan calls for another weight. A level pointer means stop.","The left side is still high, so the pointer sends me to the mat. When both pans match I leave the weights alone."],
        ["Build the route from weight to balance to pointer and back. Picture one run that stays uneven.","Repeat with the pans level. Find the first instruction that differs.","Both visits use the shelf and clock. The high pan requests more from the mat. Equality ends the adding."],
        ["Let L and R mean the loads on the left and right. Encode the pointer’s instruction.","Test equality, then imagine you added too much. Which instruction was missing?","L < R sends me back to add. L = R means stop. If L > R I need a removal cue at the mat before continuing."]
      ],
      diagnose: ["The endless bell","A new bell at the door calls a singer at the chair. A listener at the window rings again even after hearing the note clearly. What is wrong if the goal is one clear note?","Reaching the bell always means ring again.","Return to the bell and rest your hand when the note was clear.","Both paths reach the bell. Only an unclear note calls for another attempt.","Let C mean clear. Use C → stop and unclear → ring. Always ringing ignores C."],
      apply: ["The top-up","Place a ladle at the hook. Visit soup at the pot and a fill mark on the bowl. How does the mark send you back?","I see a gap under the mark and reach for the ladle.","The low bowl requests more. Reaching the mark ends the refill.","For level L and mark M, L < M requests more. I stop at equality and check for excess if L > M."]
    },
    "square": {
      focus: "Reach one measure twice",
      setup: "Give a spool two routes to a measuring tape on the desk. Thread marks the length of a seam on the table or the spacing of buttons on the sill.",
      beginner: ["Let thread mark a seam and recall its length. Then string the buttons and recall their spacing.","I reach the tape through the long seam or through the gaps between buttons.","What prompted the tape on the second route?"],
      intermediate: ["Keep the tape in place and compare what you measure after each journey.","One route asks how long the whole seam is. The other asks how far apart two buttons sit.","Could the tape alone tell you which question you asked?"],
      advanced: ["Label both paths by the quantity they recover and test a spacing change.","I mark seam → tape as length L and buttons → tape as gap G. Moving a button changes G while L stays fixed.","Can two equal readings still answer different questions?"],
      transfer: ["Place a drum, song, pair of beats and clock separately. Recall duration or beat spacing.","I reach the clock through the song or the beats.","The whole song lasts longer than the interval I tap.","I mark duration D and interval I. Adding a verse can increase D while the beat interval I stays fixed."],
      skill: "Attach two choices to one new entry. Give each choice its own stop along the way and follow both to one destination. Remember which question each route answers.",
      walk: [
        "The concert clock",
        "A clock lives at the landing, a singer by the piano and a conductor on the rug. A new concert ticket reminds you of both the whole song and the gaps between beats.",
        ["Place the ticket at the door. Follow its song title to the singer and then the clock.","Revisit the ticket. Follow the printed beats to the conductor and time two adjacent taps.","At the landing I recover three minutes for the song. By the rug I arrive with one second between taps."],
        ["Visit the clock by each route. At each middle place say exactly what starts and stops the count.","Imagine the singer adds a verse at the same beat rate. Check both routes again.","First to last note now takes longer. Two adjacent taps still take one second. The same clock answers different questions."],
        ["Use D for duration and G for beat gap. Assign the singer and conductor routes.","Suppose an extra verse lasts 30 seconds at the same tempo. Predict both arrivals in seconds.","Singer → D = 180 + 30 = 210. Conductor → G = 1. I time another adjacent pair before assuming the gap held."]
      ],
      diagnose: ["Two prices","A menu at the door leads by a slice at the chair or a whole cake at the table to a till. Both readings say £4. What has been priced?","Equal prices mean both routes priced a whole cake.","Return to the chair. That route priced one slice.","The number matches. The middle place changes the item being priced.","Price(slice) = price(cake) = £4 does not give slice = cake. I double the slice count to test which total changes."],
      apply: ["A box of buttons","Place a box. Visit its lid or one button at separate places, then the same ruler. What travels with you?","I carry the lid width one way and a button diameter the other.","A larger lid changes the first reading even when the buttons stay the same.","Let W mean lid width and D button diameter. Changing W alone should leave D fixed. I return via the button to check."]
    },
    "pentagon": {
      focus: "Recover why the piece fits",
      setup: "Attach five actions to a spool. Sketch a sash pattern, measure with a tape, cut with shears, fit the sash and revise with thread. Use an 80 cm cut for a 75 cm wrap.",
      beginner: ["Sketch, measure, cut, fit and revise. Let each result cue the next entry.","I go from spool to pattern, tape, shears and sash. A loose end sends me back to my thread.","Which action returns you to the start?"],
      intermediate: ["Start at the pattern, then at the sash. Compare what the same measurement tells you.","The pattern tells me to cut 80 cm. At the sash I see why 80 cm leaves 5 cm beyond a 75 cm wrap.","Where would you look to check the extra length?"],
      advanced: ["Express the fit as a rule and reconstruct the cut in reverse.","I use tail = cut − wrap. I get 80 − 75 = 5 cm, then recover cut = 75 + 5 = 80 cm at the shears.","If the wrap grows by 2 cm, which cut preserves the tail?"],
      transfer: ["Map string, sketch, ruler, scissors and parcel in a loop. A 50 cm string wraps 42 cm around the box.","I follow the loose string back to the roll.","The ruler tells me what to cut. The parcel shows 8 cm left.","50 − 42 = 8 cm. Reverse the route with 42 + 8 = 50 cm."],
      skill: "Build a five-link circuit through separate places. Use the fitted result to reconstruct the original instruction and explain any spare amount.",
      walk: [
        "A frame for a print",
        "A new print suggests a frame. Keep a drawing, a ruler, a mount and a finished frame at separate familiar places. A 20 cm opening has a 3 cm border on each side.",
        ["Place the print at the easel. Visit the drawing, ruler and mount. Slide a finger across both borders and the opening.","At the frame, cover the two borders. Return to the print and check the visible width.","I cross 3 cm, then 20 cm, then 3 cm. The frame is 26 cm across. The middle still shows 20 cm."],
        ["Place the print. Carry the opening from drawing to ruler, add both borders at the mount and inspect the frame.","Trace back from the frame to the print. Which amounts do you remove?","Going out I add two strips. Coming back I remove 6 cm from 26 cm. The uncovered 20 cm explains the fit."],
        ["At the print, name opening O, border B and total width W. Carry them round the five places.","Predict the opening if the frame stays fixed and both borders grow to 4 cm.","W = O + 2B = 26 cm. Reversing gives O = 26 − 8 = 18 cm. I return to the print and find 2 cm hidden."]
      ],
      diagnose: ["A one-sided margin","Place a new sign, sketch, ruler, backing and display separately. A 30 cm sign needs 2 cm of backing on each side. Is 32 cm enough?","I added the margin, so it fits.","Trace both edges. You need 2 cm on the left and 2 cm on the right.","The 32 cm board has only 2 cm spare. Centring leaves 1 cm each side.","Backing = 30 + 2 × 2 = 34 cm. Test backwards with 32 − 4 = 28 cm available."],
      apply: ["The remaining seats","Store a ticket, plan, count, booking and coach separately. Its 40 seats include six reserved. Recover the available number and check backwards.","I cover six seats on the plan and count 34 available.","I remove the reserved six going out and restore them to check all 40 on return.","Available = 40 − 6 = 34. If reservations rise to eight, I expect 32 available and check 32 + 8 = 40."]
    },
    "hexagon": {
      focus: "Carry an instruction through",
      setup: "Place a spool, sash pattern, tape, cardboard guide, shears and sash separately. The tape passes 80 cm to the guide, the guide directs the cut and the fit calls you back to the spool.",
      beginner: ["Visit spool, pattern, tape, guide, shears and sash, then use the fit to return to the spool.","I see the 80 cm tape mark land on the guide and its edge show the shears where to cut.","Which entry carried the length to the shears?"],
      intermediate: ["Imagine the guide folds 2 cm short while the pattern stays unchanged. Follow the error.","I read 80 cm at the tape but see a 78 cm guide. The shears copy 78 and the sash loses 2 cm.","What is the first place where your readings diverge?"],
      advanced: ["Give the source, relay and result signs. Change only the relay and predict the result.","I use T for tape, G for guide and C for cut. With T = 80 cm and G = T − 2 cm, C = G = 78 cm.","If C is short, what other reading would you need to blame the guide?"],
      transfer: ["A sketch sends a width by ruler to a stencil before a brush paints a stripe.","I see the stencil carry the ruler’s mark.","A narrow stencil shrinks the stripe while the sketch stays wide.","Width = 6 cm, stencil = 5 cm. If the brush fills it I predict a 1 cm shortfall."],
      skill: "Give the information a relay of its own. Visit the source, the relay and the result separately to locate any change introduced in transit.",
      walk: [
        "The festival projector",
        "A new slide joins a poster plan, a ruler, a projector, a screen and a review card, each at its own place. A 5 cm logo is projected at four times its width.",
        ["Set the slide on the ledge. Follow the plan to the ruler, then pass the width to the projector.","See four widths across the screen. Let the review card call you back to the slide.","I carry 5 cm to the lens. On the wall I can lay four copies side by side, making 20 cm."],
        ["Place the slide. Travel through all six stops once, recalling the width before and after the lens.","Change only the lens to double size. Revisit the ruler and screen.","The ruler still gives 5 cm. The screen falls from 20 to 10 cm. The first changed instruction lives at the projector."],
        ["Let S mean source width and M the multiplier. Store the lens setting separately from the slide.","Use the review card to ask whether a 10 cm result identifies the source.","Screen = S × M. I get 10 cm from 5 × 2 or 2.5 × 4. I return to the lens before reversing the calculation."]
      ],
      diagnose: ["A quiet speaker","Place a song, score, volume mark, mixer, speaker and review at six places. A mark of 8 passes through a mixer set to halve it. The speaker receives 4. Where did it change?","The score must say 4.","Look at the mark again. Eight reaches the mixer before it becomes four.","The score and mark agree. The mixer explains the change between the mark and speaker.","Output = input ÷ 2. From 4 I recover 8. I try bypassing the mixer to check for 8 at the speaker."],
      apply: ["The packer","Place an order. Recall list, count, packing table, crate and check separately. The table puts six apples in each bag. What becomes of 24 apples?","I see the table fill four bags.","The count remains 24 apples. The crate now holds four bags.","Bags = 24 ÷ 6 = 4. Switching to eight per bag predicts three bags with the same count."]
    },
    "heptagon": {
      focus: "Include the setting",
      setup: "At a spool, recall the wearer, pattern, tape, guide, shears and sash, returning by the fit. A shirt needs a 75 cm wrap and a coat needs 79 cm. Start with an 80 cm sash.",
      beginner: ["From the spool visit wearer, pattern, tape, guide, shears and sash. Return by the fit.","I picture a red tail at the shirt and a shorter one over the coat.","Where did you store the choice of clothing?"],
      intermediate: ["Keep the cut fixed. Compare a 75 cm wrap over a shirt with 79 cm over a coat.","The same sash leaves 5 cm on the shirt and 1 cm on the coat. The coat changes the fit.","Which instruction would you change to keep a 5 cm tail?"],
      advanced: ["Keep a 5 cm tail. Use the setting to predict a revised cut, then trace it through the guide.","I set cut = wrap + tail. For the coat I carry 79 + 5 = 84 cm from the tape through the guide to the shears.","Does the change in cut equal the change in wrap?"],
      transfer: ["A 30 cm strip goes round a bare jar or the same jar in a sleeve.","I see less strip left over the sleeve.","The sleeve increases the distance round the jar and reduces the overlap.","Overlap = 30 cm − circumference. An extra 2 cm round costs 2 cm of overlap."],
      skill: "Store the setting as a separate stop. Carry its requirement through the rest of the route before judging whether the original result still fits.",
      walk: [
        "A tray on the train",
        "A new tray joins six places for carriage, plan, measure, template, cutter and fit. A table is 45 cm wide in one carriage and 39 cm in another. Leave 1 cm clear at each side.",
        ["Place the tray. Visit the wider carriage and take its width to the plan and measure.","Follow template and cutter to the fit. Move the same tray to the narrow table.","My tray is 43 cm wide. On the 39 cm table its edges stick out. I return to the carriage to begin again."],
        ["Place the tray and carry the 45 cm requirement through all seven stops.","Switch the carriage before repeating. Keep both clear spaces unchanged.","The plan now starts from 39 cm. The template and cut fall from 43 to 37 cm. The two clear edges stay at 1 cm each."],
        ["Use W for table width and C for the cut. Store the two clear spaces as part of the rule.","Switch carriage and predict the change before reaching the template.","C = W − 2 cm. A 6 cm narrower table needs a 6 cm narrower cut. I check 37 + 2 = 39 at the fit."]
      ],
      diagnose: ["The packed room","A seating plan allows four chairs per table. The garden fits five tables and the hall fits three. What changes indoors?","The same chairs per table means the same total.","Visit the hall. Only three groups of four fit.","The group size holds. The setting changes the group count, reducing 20 places to 12.","Seats = 4 × tables. I test the hall with 12 ÷ 4 = 3 tables and check the room again."],
      apply: ["A picnic jug","Place a jug. Visit group, menu, cup, measuring line, pour and supply. Each guest gets 200 mL. Change from three guests to five.","I add two cupfuls at the jug.","The cup stays fixed while the supply rises from 600 to 1,000 mL.","Volume = guests × 200 mL. Five need 1,000 mL. I check the line before assuming the jug holds it."]
    },
    "octagon": {
      focus: "Keep two instructions distinct",
      setup: "At a spool, store two paths to a sash. A sketch, measuring tape and shears set its 80 cm length. A tracing, stencil and chalk set three scallops along its edge.",
      beginner: ["Place each tool separately. Follow one path per visit and watch what arrives at the sash.","I see an 80 cm cut arrive by one path and three chalk curves by the other.","Which route carries the shape?"],
      intermediate: ["Change only the scallops. Follow both paths again and name the unaffected result.","The new tracing gives four curves. The tape still tells me to cut 80 cm.","Can either route by itself recover the complete instruction?"],
      advanced: ["Write the result as an ordered pair and change one input at a time.","I use (length in cm, curves). Changing the tracing gives (80, 3) → (80, 4). I test the first coordinate at the tape.","What revision would give (75, 4) without changing the stencil?"],
      transfer: ["From a spool reach a banner by sketch, tape and shears or by word, stencil and paint. Each sequence takes four links.","I picture a long cloth and the word “Home” meeting on the banner.","Changing the word leaves my measured length intact.","(2 m, Home) → (2 m, Welcome). I still need to check whether the letters fit."],
      skill: "Build two four-link routes from one entry to the same result. Preserve what each contributes by changing one instruction and recovering the untouched one from its own route.",
      walk: [
        "A tune for the ferry",
        "Place a new ferry tune at the pier. From it, visit score, bar count and repeat sign to reach the performance. Or visit clock, pendulum and conductor to reach that performance. Give each stop a place. Play eight bars twice at four beats per bar and one beat per second.",
        ["Return to the pier. Follow the score route and watch eight bars go by twice.","Return by the pier again. Take the clock route and hear the conductor mark a steady beat.","One route gives me 16 bars to play. The other gives me a tap every second. I hear them together at the performance."],
        ["Trace both routes to the performance, saying what you carry over the last link.","Remove the repeat. Keep the clock steady and revisit each stop.","I now play eight bars instead of 16. The taps are still a second apart. I reach the end sooner without playing faster."],
        ["Use B for total bars and G for seconds per beat. Track the routes separately.","Predict the total time. Lose the repeat but double the gap. Recheck the performance.","Time = B × 4 × G. Both 16 × 4 × 1 and 8 × 4 × 2 give 64 seconds. Equal duration hides two changed instructions."]
      ],
      diagnose: ["A striped sail","One route to a sail fixes its width. Another fixes the number of stripes. The sail widens from 60 to 80 cm while four equal stripes remain. What changed?","Each stripe stayed the same width.","Lay four stripes across the wider sail. Each now fills more space.","The count is unchanged. The same count sharing a greater width gives wider stripes.","Stripe width = total width ÷ count. The two readings are 15 and 20 cm. I check 4 × 20 = 80."],
      apply: ["Two orders","Place a cake order. Travel by guest list, count and portions to the cake. Or use sample, colour and icing to reach it. Change blue to gold.","I see gold icing and the same portions.","The icing route changes. The count still gives the original number of portions.","I record (portions, colour) = (12, blue) → (12, gold) for twelve guests. I revisit the list to verify 12."]
    },
    "prism": {
      focus: "Transfer the correction",
      setup: "At the thread spool, store two loops. Thread feeds a needle, the needle stitches cloth and a gap requests thread. Ribbon feeds a shuttle, the shuttle weaves a mat and a gap requests ribbon.",
      beginner: ["Give each item a separate place. Match materials, tools and surfaces across the loops.","I pair thread with ribbon, needle with shuttle and cloth with mat.","What does a bare patch on the mat request?"],
      intermediate: ["Cross at the tools and carry the request to finish a gap into the new loop.","From the needle I find the shuttle, weave the mat and ask for ribbon. I changed materials but kept the job.","Which material would be out of place after crossing?"],
      advanced: ["Pair thread with ribbon, needle with shuttle and cloth with mat. Test whether crossing before or after a step preserves its job.","I compare cloth → thread → ribbon with cloth → mat → ribbon. Both end at ribbon when a gap calls for more material.","Would the paths still agree if only the mat were complete?"],
      transfer: ["Pair a pencil, page and correction mark with chalk, board and a rubbed patch. Each correction calls its writing tool back.","I match tools, surfaces and marks.","Crossing at the page gives me the board and its rubbed patch.","Page → correction → rubbed patch and page → board → rubbed patch agree by role."],
      skill: "Store a new example, then pair its three jobs with those of an earlier loop. Carry a correction across to the matching job and check whether the same condition holds there.",
      walk: [
        "Two rehearsals",
        "A new dancer joins a floor pattern and coach. An older loop holds a singer, melody and tutor. Give all six separate places. A missed step sends the dancer back to practise. A missed note does the same for the singer.",
        ["Place the dancer. Trace dancer to pattern to coach. Let the coach point out a missed step.","Cross from coach to tutor. Recover the melody, then ask who repeats a missed note.","I see the singer try again. The dancer and singer perform, the pattern and melody guide, and the coach and tutor check."],
        ["Place the dancer and pair the two performers, two guides and two reviewers.","Imagine a missed step but a correct melody. Compare what each reviewer sends back.","Both reviewers check accuracy. The coach calls for another step. The tutor can finish. Matching jobs can give different decisions."],
        ["Use D and S for mistakes in dance and song. Let 1 mean a mistake and 0 mean none.","Test carrying “repeat” from the coach to the tutor when only the dance has an error.","With (D, S) = (1, 0) I get (repeat, finish). What transfers is the rule “repeat on 1”. I check S before carrying over the verdict."]
      ],
      diagnose: ["The wrong partner","A pump fills a tyre and a gauge checks it. A tap fills a tank and a float checks it. Which job matches the gauge?","Gauge and tank match because both hold markings.","The float checks the level. Match the two checkers.","The tank receives water as the tyre receives air. Gauge and float return the readings.","I pair source → receiver → check. Gauge occupies position 3, tank position 2. Test gauge → pump against float → tap."],
      apply: ["The two kitchens","Store baker, loaf, taster. Recall cook, soup, guest at other places. A taster requests less salt. What crosses?","I move from the taster to the guest.","Both can report saltiness. The soup needs its own tasting.","I use salty → reduce. The loaf supplies one result. I leave soup = ? until the guest reports."]
    },
    "cube": {
      focus: "Preserve the reason for choosing",
      setup: "At a spool, group two paths through a seam or buttons to a tape. Pair these with routes from ribbon through a border or beads to a ruler. Use separate places for all eight entries.",
      beginner: ["Place each item and pair the two materials, long lines, repeated objects and measures.","I match spool to ribbon, seam to border, buttons to beads and tape to ruler.","Which pairing carries a spacing question?"],
      intermediate: ["At the buttons, recall “space evenly” and cross. Try the same move with “measure the whole edge”.","I cross to beads to measure gaps. For total length I cross from seam to border. Both bring back the ruler.","Which cue do you need before choosing the ruler’s job?"],
      advanced: ["Write a rule for repeated gaps, then test whether the paired route preserves it.","I use span = (count − 1) × gap. Four buttons or four beads 2 cm apart give 3 × 2 = 6 cm between first and last centres.","Would four beads at uneven intervals justify the same calculation from a single gap?"],
      transfer: ["Pair a garden plan using path or posts to reach a tape with a map using line or dots to reach a ruler.","I pair plan and map, path and line, posts and dots, tape and ruler.","I measure adjacent dots when I cross from the post route.","Five marks give four gaps on either route. Scale may change the gap length."],
      skill: "Pair two four-position systems by the questions the routes answer. Start a question in one system and finish it in the other without changing what is being measured.",
      walk: [
        "A parade and a race",
        "At the gate place a new parade. Reach a stopwatch through the whole march or through gaps between drummers. Elsewhere a race reaches a timer through the whole run or through gaps between runners. Use eight distinct places.",
        ["Recall the parade at the gate. Choose the gaps route. Hear three drummers pass one second apart.","Cross to the runners and visit the timer. Imagine three runners with the same spacing.","I hear two gaps between the three arrivals. The timer gives two seconds from first to last."],
        ["Pair the events, whole journeys, spaced arrivals and timing devices. Select the whole march first.","Now choose the drummer gaps and cross at that point. What starts and stops each clock?","The whole run starts at the race signal. The gaps clock starts when the first runner passes. Both end with the last runner, but they measure different spans."],
        ["Mark arrivals as A and a uniform gap as G. Use the gaps route in both systems.","Compare three drummers one second apart with four runners two seconds apart.","Span = (A − 1) × G. I get 2 seconds and 6 seconds. If gaps vary, I add the actual intervals before trusting a total."]
      ],
      diagnose: ["A misleading match","One route measures music from start to finish. Another measures the gap between two notes. In a play you time the entire show. Which route matches?","Any route ending at a clock works.","Choose the whole piece. Find its first sound and its finish.","Whole music and whole play use the event boundaries. Two notes sample only an interval inside.","Use span = finish − start. Moving an inner note can alter a note gap while this span stays fixed."],
      apply: ["Two price lists","Place a menu. Use a meal or a single dish to reach the till. Pair this with a catalogue, set or individual cup, and invoice. Cross at dish.","I look up one cup.","I carry the price for one item. The set would answer the meal question.","Unit price × count gives a total only without discounts. I compare the set price with six single cups before multiplying."]
    },
    "dodecahedron": {
      focus: "Revise both linked plans",
      setup: "At a spool, store two jobs for an 80 cm finished length. Follow spool, pattern, tape, shears, sash, spool. Next follow loom, pattern, tape, cord, braid, loom.",
      beginner: ["Give each entry a place. Use pattern → tape for the same finished length in both loops.","I see 80 cm on the pattern and carry it through the tape to the sash and its matching braid.","Which action belongs to both plans?"],
      intermediate: ["Change the finished length to 84 cm. Carry the revision down both paths.","I revise the sash cut and the braid length. If the braid still measures 80 cm it ends 4 cm early.","Where else could an old length still be stored?"],
      advanced: ["Name the shared value and derive two distinct instructions. Extend the check to each neighbouring plan.","I update finished length L to 84 cm. With 2 cm extra for hems, cut = L + 2 cm = 86 cm and braid = L = 84 cm.","Which measurement stays different even when both plans agree?"],
      transfer: ["A frame and its backing share sketch → tape. Continue via wood, saw and frame to sketch, or via board, knife and backing to sketch.","I carry the same width into both jobs.","A wider frame calls for a wider backing.","For a 30 cm opening and 1 cm overlap per side, backing = 30 + 2 = 32 cm."],
      skill: "Join two five-link plans at one action that carries a value both need. Revise the value once and trace its different consequences through each plan.",
      walk: [
        "The festival tables",
        "Place a new seating chart. Give each object its own stop. Visit chart → bookings → count → chairs → hall → chart. Also visit menu → bookings → count → plates → kitchen → menu. There are 24 bookings. Set two spare chairs and one plate per guest.",
        ["Return to the chart. Follow the bookings to the count and picture the chairs in the hall.","Return to the count through the menu. Take the plate route to the kitchen.","Both use the same 24 names. I see 26 chairs and 24 plates. The extras belong to the hall."],
        ["Locate the shared action of counting bookings in both loops. Recover both totals.","Add three guests. Carry the change to the hall before revisiting the kitchen.","The count now gives 27. The hall needs 29 chairs. My old 24 plates would leave three guests without one, so I revise the kitchen too."],
        ["Call the shared count N. Store one rule at chairs and another at plates.","Raise N to 27. Reverse both totals to test whether the loops still agree.","Chairs = N + 2 and plates = N give 29 and 27. I recover 29 − 2 = 27 from the hall and 27 from the kitchen."]
      ],
      diagnose: ["Two kinds of extras","Two plans share list → count for ten parcels. Each needs a box and two labels. You add one parcel. What follows?","I add one box and one label.","Put a label on each of the new box’s two ends.","One extra parcel travels down both paths. The label path uses its count twice.","For count N, boxes = N and labels = 2N. At N = 11 I check 22 labels against 11 boxes."],
      apply: ["Cast and crew","Place a new cast list. Two plans share names → count. Give each actor one hat and a pair of shoes. An eighth actor joins seven.","I add a hat and two shoes.","Both use eight names. The wardrobe needs eight hats and sixteen shoes.","I check hats = shoes ÷ 2 = 8. If a hat is spare, I remove it before reversing."]
    },
    "icosahedron": {
      focus: "Unpack a name at a crossing",
      setup: "At a spool, store three jobs. Sash and Braid share pattern → tape for measuring, Braid and Label share loom → pattern for the design, Label and Sash share spool → pattern for the thread colour.",
      beginner: ["Use one name to recall its job. Cross to a neighbour by recovering the exact shared action.","I leave Sash by measuring the pattern, enter Braid, then reach Label by remembering the loom’s pattern.","Which action leads directly from Label to Sash?"],
      intermediate: ["Carry a size correction from Label to Sash directly and through Braid. Compare the checks.","By the spool I recall only the pattern’s thread colour. Via the loom I reach the tape and check the size before arriving at Sash.","Which path actually checked the measurement?"],
      advanced: ["Name one triangle of jobs. Test each crossing before expanding to adjacent groups.","I mark Label → Sash via spool → pattern. If that cue fails, Label → Braid → Sash still works through loom → pattern and pattern → tape.","Can you unfold each arrow into the exact two entries it shares?"],
      transfer: ["At a menu, store three meals. Breakfast and Picnic share knife → bread, Picnic and Supper share kettle → tea, Supper and Breakfast share bowl → fruit.","I use sliced bread to move from Breakfast to Picnic.","I reach Supper directly via fruit or by Picnic’s tea.","If Breakfast → Supper via bowl → fruit fails, I try Breakfast → Picnic → Supper via slicing bread then making tea."],
      skill: "Give one new entry three cues for entire groups. To move between groups, unfold a cue until you find the particular action they share.",
      walk: [
        "Opening night",
        "Place a new theatre programme. Its cues are Tickets, Seating and Lighting. Tickets and Seating share reading the seat number from a ticket. Seating and Lighting share tracing an aisle on a plan. Lighting and Tickets share checking the date on a poster. Store each prop at its own stop.",
        ["Return to the programme. Follow Tickets to a printed seat number. Use that action to enter Seating.","Cross to Lighting by tracing the aisle. Find the action that closes the triangle.","I check the date on the poster and Tickets returns. I can name each crossing from the action I perform."],
        ["Visit Lighting directly from Tickets. Recover the particular detail you checked.","Start at the programme again and detour through Seating. Which new details do you acquire?","The direct path checks the date. The detour gives me a seat number and an aisle. Both reach Lighting but only the detour shows where the seat is."],
        ["Label the groups T, S and L. Record the action on each link in the triangle.","Obscure the poster and predict the surviving route. Test what information is lost.","T → L loses its date cue. T → S → L survives through seat number and aisle. I can reach Lighting while date = ?, so arrival alone cannot verify the night."]
      ],
      diagnose: ["A vague crossing","At a station, Travel and Lunch both mention a kiosk. Travel buys a ticket there. Lunch collects rolls. Is the same link shared?","A common place guarantees the same action.","Point to what your hand collects. A ticket differs from a roll.","The address matches. Give both jobs a shared action such as checking the kiosk clock.","Kiosk → ticket differs from kiosk → roll. Test kiosk → time as a common cue by retrieving both jobs from the clock."],
      apply: ["A show garden","Store a garden plan. Planting and Watering share reading a seed label. Watering and Display share filling a vase. Display and Planting share choosing colours. Detour from Display to Planting.","I fill the vase and then read the label.","The detour recovers water and seed details. The direct way recalls colour.","If colour fails I test Display → Watering → Planting via vase then label. I still need a separate colour check."]
    },
    "geodesic": {
      focus: "Add the missing conversion",
      setup: "At a spool, store a sizing cue. A sash pattern on the desk has a 4 cm line and a scale key saying 1 cm represents 20 cm. The key guides you to a tape and then to shears.",
      beginner: ["Place the key between the pattern and tape. Recover the length and pass it to the shears.","I see four little sections. Each unfolds into 20 cm, giving 80 cm at the tape.","What did the tiny key add to the drawing?"],
      intermediate: ["Keep the line fixed and change the key to 10 cm per drawn centimetre. Compare both results.","The drawing still shows four sections. My tape now shows 40 cm instead of 80 cm.","Which entry explains the change despite the unchanged line?"],
      advanced: ["Express the conversion, reverse it, then apply the midpoint check to neighbouring links.","I write actual length = factor × drawn length. A factor of 20 gives 20 × 4 cm = 80 cm. Returning by 80 cm ÷ 20 gives 4 cm.","If the key fades, what can you still recover with certainty?"],
      transfer: ["Place a scale between a map and a walk. Each centimetre stands for 3 km and the trail measures 2 cm.","I see two sections of 3 km, making 6 km.","At 4 km per centimetre the same line gives 8 km.","2 cm × 3 km per cm = 6 km. Dividing by that scale returns 2 cm on the map."],
      skill: "Preserve a whole journey while slowing one link down. Place the missing instruction where it can pass an exact value from one entry to the next.",
      walk: [
        "The rehearsal tape",
        "A new rehearsal recording joins a score and a clock in separate places. The score marks 12 beats. A tempo card says 60 beats per minute.",
        ["Place the recording. Visit the score. Set the tempo card at the stair between score and clock.","Hear one beat each second. Carry twelve full beats to the clock.","I hear twelve seconds. The stair reminds me how long each beat lasts."],
        ["Follow the route through the tempo card once. Change it to 120 beats per minute and return to the score.","Keep twelve beats. Trace what reaches the clock now.","The number on the score is unchanged. I hear two beats per second, so the same passage now takes six seconds."],
        ["Use B for beats and T for beats per minute. Put the conversion on the stair.","Predict duration at 120. Reverse the calculation from the clock to the score.","Seconds = 60 × B ÷ T. I get 60 × 12 ÷ 120 = 6. Returning, 6 × 120 ÷ 60 gives 12 beats. Without T I cannot recover that count uniquely."]
      ],
      diagnose: ["Which dozen?","A new order shows three cartons. A card between order and shelf says twelve eggs per carton. You remember only “three”. What reaches the shelf?","I should put out three eggs.","Picture the cartons opening. Each one holds twelve eggs.","The order counts cartons and the shelf counts eggs. The card changes the unit.","3 cartons × 12 eggs per carton = 36 eggs. I divide 36 by 12 to recover the order."],
      apply: ["The train board","Place a departure at 14.10. A station clock is five minutes fast. Put that correction between the timetable and display. What should the clock show at departure?","I move the hands five minutes ahead to 14.15.","The train still leaves at 14.10. The displayed time is later by five minutes.","Display = actual + 5 minutes. I check 14.15 − 5 minutes = 14.10. A slow clock would reverse the sign."]
    },
    "sphere": {
      focus: "Audit the whole journey",
      setup: "A spool cues a sash pattern. Each of its 4 drawn centimetres represents 20 cm. Place pattern, tape, shears, sash and matching braid separately. Allow no extra cloth for hems.",
      beginner: ["Start with the spool and follow the size cue to the sash. Return from the braid to the pattern.","I find 80 cm at the tape. From the braid I return to that tape and picture the same little scale key.","Can you recover the reason for the length from either end?"],
      intermediate: ["Change the factor from 20 to 15. Visit both jobs and find anything left behind.","The new cut gives 60 cm, yet my old braid still recalls 80 cm. I return to the key and revise the braid.","Which shared cue let you repair both routes?"],
      advanced: ["Change the scale to 15 cm per drawn centimetre. Test your rule forwards, backwards and from a third starting place.","I check sash = braid = scale factor × drawing. I get 15 × 4 cm = 60 cm, then 60 cm ÷ 15 = 4 cm. I check the cut at the shears separately.","If the cut includes a hem, which value must you adjust before reversing the rule?"],
      transfer: ["Recover a 12 km walk from a 3 cm map route at 4 km per centimetre, then start at the finish.","I trace the same three map sections on my return.","Changing the scale changes both the planned walk and my return estimate.","3 cm × 4 km per cm = 12 km. Dividing by that scale returns 3 cm on the map. I check the midpoint at 6 km."],
      skill: "Use a new entry to enter the whole route, then start at a distant result. Recover the same dependency both ways and change it to expose any outdated links.",
      walk: [
        "A lantern procession",
        "A new parade notice calls up a route of six blocks. At separate places recall the route, a pace card giving three minutes per block, a clock, a departure at 18.00 and a finish banner. Assume no stops.",
        ["Place the notice. Follow the route to the pace card and count six groups of three minutes.","Visit the banner first this time. Work back from 18.18 to the departure. Find the card that explains the gap.","I get eighteen minutes either way. I can recover three minutes for each of the six blocks."],
        ["Travel from the notice to the finish. Then change the pace card to four minutes per block.","Start again from the banner. Check its remembered time against the new card and unchanged departure.","My old banner says 18.18. Six groups of four give 24 minutes, so I replace the time with 18.24. Walking back now recovers 18.00."],
        ["Use B for blocks and P for minutes per block. Predict the finish, then enter at the clock and reconstruct P.","Set P to four. Test both directions and introduce a two-minute stop as a boundary case.","Duration = B × P = 24 minutes. I recover 24 ÷ 6 = 4. With a stop I use (26 − 2) ÷ 6. Dividing all 26 minutes by six would mix walking and waiting."]
      ],
      diagnose: ["Agreement without a check","A new order changes from three packs to four at five cards each. Till and dispatch both still show 15 cards. Is agreement enough?","Both records agree, so the order must be correct.","Return to the four packs. Count five in each and update both records.","The records agree with the old order. The revised count adds five at both destinations.","From 15 ÷ 5 I recover three packs, contradicting four. I test both against 4 × 5 = 20."],
      apply: ["Starting at the destination","Place a new ferry schedule. Three equal crossings take 12 minutes each without stops. Recall the total from the schedule and the crossing time from arrival.","I see three stretches of twelve minutes making 36.","Going out I add the three crossings. At arrival I split the total into equal stretches.","Time = 3 × 12 = 36. I check 36 ÷ 3 = 12. A wait must be removed before reversing."]
    }
  };
  if (typeof module === "object" && module.exports) module.exports = lessons;
  else (root.FormShapeLessons ||= Object.create(null)).combined = lessons;
})(globalThis);
