// Five rehearsals per shape, each with three independent readings.
(function(root) {
  const lessons = {
    "circle": {
      focus: "Let the place prompt recall",
      setup: "You stored a striped shell in the hollow of the front door knocker.",
      beginner: ["Picture the door first. Move closer to the hollow and wait for the entry.","I see the brass rim and a pink stripe comes back, then the whole shell.","Did you begin with the location?"],
      intermediate: ["Try the whole door and then the hollow. Compare what each retrieves.","The door brings back a beach, while the hollow gives me the exact shell.","Which detail of the place makes the memory specific?"],
      advanced: ["Use an arrow for recall and test how much of the address you need.","I record door → beach, hollow → shell. I hide “shell” and try the hollow again.","Does the shell also bring back the hollow, or have you only tested one direction?"],
      transfer: ["Recall the feather stored under the lid of a sugar bowl.","I picture the lid and find a white plume.","The bowl recalls breakfast, while the underside of the lid recalls the plume.","Lid → plume. I check plume → lid separately."],
      skill: "Circle asks for a single return. Begin with the empty place in your memory palace and see what comes back before you supply the answer.",
      walk: [
        "The torn cinema seat",
        "A magpie holding a brass button belongs in the torn seam of seat seven. Treat the cinema as a familiar place in imagination.",
        ["Look away from the description. Walk down the aisle to seat seven.","Feel the split in the velvet. Wait for one detail before you build the rest.","I see a black beak tugging at the tear. The brass button comes back a moment later."],
        ["Try the aisle first. Remember exactly what appears.","Visit the seam separately. Which part of the image arrives only there?","The aisle brings back rows of red seats. The tear gives me a pulling beak and then the button. The seam recovers the action."],
        ["Use A for aisle, T for tear and B for the complete bird scene.","Predict the smallest cue that will recover B. Try that cue first on your next visit.","I get A → seats and T → B. If T alone gives me only frayed cloth next time, I will test seat seven plus T."]
      ],
      diagnose: ["The cold drawer","A blue skate belongs in the freezer drawer. When you picture the drawer you feel cold but see nothing else. What have you recovered?","The cold proves that I recalled the skate.","The cold fits the freezer. Revisit the drawer and wait for a blade or a lace.","Cold belongs to many freezer scenes. The colour and blade would distinguish this one. Check which detail returns unprompted.","Let C mean cold and S mean skate. An ice tray also gives C, so C alone cannot establish S. Test for a blade."],
      apply: ["A loose brick","At the loose brick in a courtyard you once heard an accordion wheeze. How could you test the location without naming the instrument?","I walk to the brick and press it. I listen for the wheeze.","The courtyard recalls footsteps. Pressing the brick brings back the wheeze.","I mark P for pressing and W for wheeze. I test P → W against simply looking at the brick."]
    },
    "half-circle": {
      focus: "Send one reminder",
      setup: "A striped shell lives at the door and a flute on a shelf. The shell’s whistle can call up the flute.",
      beginner: ["Recall each from its own place. Return to the shell and listen for the whistle.","I leave the shell at the door and find the answering flute on the shelf.","Where does the second memory belong?"],
      intermediate: ["Try the shell’s stripe and its whistle separately as reminders.","The stripe keeps me at the door. The whistle takes me to the flute.","Which feature carried you to another place?"],
      advanced: ["Use @ to mark each place and one arrow to carry a cue. Mute that cue, then test the destination directly.","I write shell @ door → flute @ shelf via whistle. I mute the whistle and check whether the crossing survives.","If you can still recall the shelf directly, what exactly failed?"],
      transfer: ["A lemon in the sink releases a scent that recalls a cake on the table.","I follow the scent to the cake.","Yellow recalls the fruit, while the scent recalls the cake at its place.","Lemon → cake via scent. I hide the scent and test colour alone."],
      skill: "Keep two memories in their own places. Let a feature of the first send you to the second, then check what you actually find there.",
      walk: [
        "A ribbon of sound",
        "A cat rests on the radiator. A cello stands beside the wardrobe. Imagine its lowest note in the cat’s purr.",
        ["Visit each place separately and find its occupant.","Return to the radiator. Follow the low purr until you reach the other place.","I hear the note deepen and find the curved instrument beside the wardrobe. The cat stays warm on the radiator."],
        ["Try the cat’s warmth as a reminder. Stop and name where it leaves you.","Try its pitch instead. Check the location as well as the object.","The warmth recalls hot metal. Only the low pitch takes me to the wardrobe and the cello beside it."],
        ["Let P mean purr and C mean cello at the wardrobe. Test P → C.","Now imagine the cat asleep and silent. Check C directly at the wardrobe.","Without P the crossing fails for me. I still recover C at its own place, so I would repair the sound cue first."]
      ],
      diagnose: ["Orange peel","A curl of peel on a chopping board recalls a spiral staircase in the museum. You picture tiny stairs growing from the peel. Where did you arrive?","I recovered the second memory because I saw stairs on the board.","Those stairs are the reminder. Follow the spiral to the museum and find the full staircase.","The outline matches, but the location is still the kitchen. Check for the museum landing before counting the crossing.","Write S for stairs and M for museum. I need S at M. An image of S at the board satisfies only one condition."],
      apply: ["The tug","A kite above a schoolyard tugs like a hooked fish saved at the jetty. What cue can you follow?","I feel the string pull and visit the fish at the jetty.","Colour keeps me with the kite. The sudden tug takes me to the jetty.","T is tug and F is fish at the jetty. I test T → F, then try steady tension to check whether the sudden change matters."]
    },
    "triangle": {
      focus: "Complete a recall loop",
      setup: "At the door a shell whistles for a flute on the shelf. Its note lights a lantern at the window. The lantern casts a spiral shadow back on the shell.",
      beginner: ["Begin at the shell. Follow one reminder at a time until you reach the door again.","I follow the whistle and note, then see the spiral back on my door.","What tells you to begin again?"],
      intermediate: ["Silence the flute and try entering at the lantern instead.","I can still follow the shadow to the shell and the whistle to the flute, where I stop.","Which memory loses its incoming cue?"],
      advanced: ["Write a directed loop and interrupt one link. Predict what remains reachable from each start.","I mark shell → flute → lantern → shell. Without flute → lantern I can reach the flute from the lantern but cannot return by that route.","Can you restore just the missing reminder?"],
      transfer: ["At three places a bee recalls honey, sweetness recalls tea and steam draws a bee.","I watch the bee reappear in the steam.","Without steam I reach tea from honey and stop.","Bee → honey → tea → bee. Removing the last arrow leaves a one-way chain."],
      skill: "The third cue must bring back the starting memory in a state that can set off the first cue again. Test the restart.",
      walk: [
        "The theatre trick",
        "At three palace stops a hat on a hook releases a rabbit on the rug. Its paw strikes a drum on the stool. The boom flips the hat open.",
        ["Start with the open hat and follow the rabbit to its rug.","Watch the paw, hear the boom and see what opens next.","The drum flips the hat open on the hook. I see the rabbit jump out again. That second jump tells me the loop closed."],
        ["Start at the stool and go round once.","Try again with a soft drumskin that makes no sound. Where does the route end if you start at the rug?","The boom used to return me to the hat. Now the rabbit still strikes the drum but nothing opens. I can reach the drum but get stuck there."],
        ["Call the memories H, R and D for hat, rabbit and drum. Predict the effect of removing the paw strike.","Enter once at H and once at D. Trace only the cues that remain.","H → R stops at the rug. D → H → R also stops there. Restoring R → D should let me begin again from either place."]
      ],
      diagnose: ["Last stop","At separate stops, a tram recalls a market, the market a peach and its scent a picnic. Does this close a triangle?","Three reminders make a closed loop.","I land at a picnic. I need the peach to bring back the tram, perhaps by rolling down its aisle.","The first two cues can stay. Replacing the picnic with the tram changes the last arrival and makes another journey possible.","Let T, M, P and X be tram, market, peach and picnic. T → M → P → X has three arrows but X differs from T. Test P → T instead."],
      apply: ["On the ice","A skate cuts a crack, a crack wakes a seal and the seal pushes the skate. Start at the crack and check the return.","I see the seal push the skate until it cuts another crack.","The push brings back the skate. I need the blade cutting to return to my starting crack.","With C for crack, S for seal and B for blade, C → S → B → C. A blunt B would interrupt the last step."]
    },
    "square": {
      focus: "Choose between two paths",
      setup: "At the door a shell can whistle to a shelf flute or point its spiral at a compass on the desk. Both recall a lantern at the window.",
      beginner: ["Travel once by sound and once by direction. Pause at each middle place.","I hear the flute light the lantern. On the next visit I follow the compass needle to it.","Which two entries are the same on both journeys?"],
      intermediate: ["Imagine the flute is mute. Recover the lantern through the other place.","The sound route stops on the shelf, so I start again and use the desk compass.","Where did you make the different choice?"],
      advanced: ["Mark both two-link paths. Predict what happens when only one middle entry is lost.","I write shell → flute → lantern and shell → compass → lantern. Removing the compass leaves the flute path intact.","Would losing the shared starting cue have the same effect?"],
      transfer: ["Recall a harbour from a postcard via a foghorn or a painted buoy, each at its own place.","I follow the horn first and the buoy next.","Even when I cannot hear the horn, the buoy brings back the harbour.","Postcard → buoy → harbour survives a break in postcard → horn → harbour."],
      skill: "Keep the same start and finish. Give each of the two paths its own middle memory and its own way to reach the finish.",
      walk: [
        "Two ways backstage",
        "In your palace a ticket on the rail recalls either a drum on the stage or a mask in the wings. The drumroll and the mask’s grin each recall a clown in the dressing room.",
        ["Touch the ticket. Take the stage path and listen.","Go back to the ticket and look for the grin in the wings. Check where both journeys end.","I reach the dressing room first by the drumroll and then by the grin. The clown is there both times."],
        ["Make the drum silent. Follow the ticket to the stage and notice what remains.","Now leave the drum silent and try the other path from the rail.","I can still find the drum but its roll no longer calls the clown. The grin gets me there without using sound."],
        ["Use T for ticket and C for clown. Write both routes in full.","Find a single middle cue you could remove to stop both paths, if one exists.","T → drum → C and T → mask → C share no middle cue. Removing the grin leaves the drumroll. Losing T blocks both starts."]
      ],
      diagnose: ["One tunnel","A station sign and the sound of the whistle at that station both bring back a tunnel, which recalls a lake. Can you reach the lake if the tunnel fades?","I can lose the tunnel and still reach the lake by the whistle.","Follow the whistle. It brings back the same tunnel. Give the whistle another stop, such as a ferry that recalls the lake.","I start at the station both times. Two different features of it bring me to the same tunnel. Losing that memory interrupts both journeys.","Call the tunnel T and lake L. Both paths require T → L. Removing that one link blocks both, even if both starting cues work."],
      apply: ["A winter kitchen","A cupboard recalls a mug or a pan. Mug steam and bubbling in the pan recall the same cocoa. Can you manage without steam?","I open the cupboard and follow the bubbling pan to the cocoa.","The mug stays accessible but its cue is missing. The pan still gives me a complete route.","Let C mean cupboard and K mean cocoa. C → pan → K survives. Recovering K alone cannot tell me which route worked."]
    },
    "pentagon": {
      focus: "Turn the destination into a cue",
      setup: "The door shell recalls the window lantern through the shelf flute or desk compass. Give the lantern a spiral shadow pointing back to the shell.",
      beginner: ["Start at the lantern, follow the shadow and choose one route back.","I see the shell in the shadow, hear the flute and find the lantern again.","Can you close the other route as well?"],
      intermediate: ["Begin once at the shell and once at the lantern. Compare their jobs.","The shell gives me a choice. The lantern receives either route and sends me back by its shadow.","Which reminder closes both loops?"],
      advanced: ["Count the shared return once. Test both paths with the return missing.","I count 2 outward links by flute + 2 by compass + 1 shadow = 5. Without the shadow both arrivals work, neither loop closes.","Can you recover five distinct reminders from just the two route names?"],
      transfer: ["A seed recalls a tree via a sprout or a sketch. A falling cone recalls the seed.","I begin at the tree and follow the cone to the seed.","The sprout and sketch give different arrivals but share one return.","Two paths of 2 plus one return make 5. Losing the cone opens both loops."],
      skill: "Make two outward routes share a single return cue. Enter at the destination to learn what starts the next journey.",
      walk: [
        "A whale comes up for air",
        "A postcard on the mantel recalls a spout at the tap or a fluke on the doormat. Both bring back a whale in the bath. The whale spits the postcard back to the mantel.",
        ["Start in the bath. Wait for the whale to spit.","Find the card at its own place. Try going back to the whale by the tap.","I see the wet card on the mantel, then a spout at the tap. I am back at the bath ready for another card."],
        ["Travel out by the spout and home by the card.","Now go by the fluke. Imagine the whale keeps the card this time.","The two arrivals need different images. Both returns need the same spit. I can reach the whale again from the mantel but cannot leave the bath by that cue."],
        ["Call postcard P and whale W. Draw the two loops, counting each reminder once.","Remove only W → P. Which situations still let you see W?","I count P → spout → W and P → fluke → W plus W → P, five links. Both outward paths survive. Neither can repeat unaided."]
      ],
      diagnose: ["An extra turn","Bread recalls a picnic by way of cheese or pears. The picnic calls up a basket, then the basket the bread. Is the return a single reminder?","The return counts as one because I make one trip home.","Stop at the basket. It is a memory of its own. Try seeing bread directly on the picnic rug.","The outward paths each use two cues. The return also needs two if the basket must appear first.","Let R count return cues. R = 2 gives 2 + 2 + 2 = 6 links. A direct picnic → bread would reduce R to 1."],
      apply: ["Spinning wool","Fleece recalls a jumper through yarn or through a sketch. A sheep motif on the jumper recalls fleece. Begin with the motif.","I find the fleece and take the yarn route to the jumper.","Yarn and sketch lead in. The sheep motif leads out along the shared return.","Let J mean jumper and F mean fleece. Covering the motif removes J → F. I test both approaches to J separately."]
    },
    "hexagon": {
      focus: "Translate a reminder",
      setup: "A door shell recalls the window lantern via a compass or flute. The lantern’s shadow recalls the shell. Add a stair mirror between flute and lantern. A note shakes it and a flash recalls the lantern.",
      beginner: ["Let a flute note shake the mirror, then let its flash recall the lantern.","I hear the shelf flute, see the stair mirror tremble and follow a flash to the window.","At which place did the sound become light?"],
      intermediate: ["Cover the mirror. Compare the sound route with the unchanged compass route.","The note still shakes the mirror but I lose its flash. The compass still points to the lantern.","Which part of the relay survived?"],
      advanced: ["Replace one direct arrow with two and count the revised network.","I replace flute → lantern with flute → mirror → lantern. My count is 5 − 1 + 2 = 6, with the flash now essential on this path.","Would keeping the old shortcut give the same count?"],
      transfer: ["A kettle once recalled a train. Now its whistle lifts a ticket at the desk and the ticket recalls the train.","I watch the ticket rise at the whistle.","If the print fades I recover the ticket but lose the train.","Kettle → ticket → train replaces one link with two, adding one."],
      skill: "Replace one reminder with a relay. At the added place, notice what comes in and how that memory sends a different cue onwards.",
      walk: [
        "Footsteps become light",
        "Boots at the mat recall a floorboard or a torch. The torch recalls a bat in the loft. A creak from the floorboard swings a bulb on the landing. Its light reveals the bat. The bat drops a lace onto the boots.",
        ["Follow the boots to the board and hear the creak.","Stop on the landing. Find the movement that turns the sound into a visual reminder.","The bulb swings. I follow the pool of light to the bat and watch the lace fall back to the mat."],
        ["Let the bulb swing without shining. Start at the boots.","Compare the board route with the torch route. Check the return too.","The creak gets me to the landing but I lose the bat there. The torch still shows the bat and brings the lace back."],
        ["Call board B, bulb L and bat A. Replace a former direct B → A.","Count all the reminders and predict what keeping the shortcut would change.","B → L → A replaces one link with two. The long path uses three, the torch path two and the return one. Keeping B → A gives seven and bypasses L."]
      ],
      diagnose: ["The extra spoon","A whistle recalls soup directly. You add a spoon at the sink but still jump from whistle to soup without visiting it. Does the spoon relay anything?","Another object automatically adds a step.","Hear the whistle rattle the spoon. Now let the spoon’s salty taste bring back the soup.","The old cue skips the sink. On the new route I should hear a rattle there before I taste anything.","With W for whistle, S for spoon and P for soup, test W → S → P. If removing S leaves recall unchanged, check for W → P."],
      apply: ["In the tent","A gust lifts a flap at one place. The triangle of sky recalls a mountain at another. Which step translates the reminder?","I see the flap lift and find a triangle of sky.","The gust supplies movement. The opening supplies the shape that recalls the mountain.","G is gust, F flap and M mountain. In G → F → M I cover the opening. F can still move while M loses its cue."]
    },
    "heptagon": {
      focus: "Let context select a route",
      setup: "A door shell recalls a window lantern via a desk compass or via a shelf flute and stair mirror. The lantern’s shadow recalls the shell. A hall clock lights the compass only at noon.",
      beginner: ["Read the clock. At noon follow the shell’s compass route, otherwise its sound route.","I picture dusk and follow the shell, shelf flute and stair mirror to the window lantern.","When is the needle bright enough to follow?"],
      intermediate: ["Repeat at noon with the same shell. Name the cue that changes your choice.","At noon the lit compass replaces the flute and mirror. I arrive at the same lantern and return by shadow.","Which place determines the route without becoming its destination?"],
      advanced: ["Write a conditional rule and test the boundary of your imagined condition.","I set route(noon) = compass, route(other times) = flute then mirror. At one minute past noon I predict the sound route.","If the clock is unreadable, which condition remains unknown?"],
      transfer: ["At a palace fork an open flower permits the bee path to honey, otherwise use a jar.","I see closed petals and visit the jar.","Both paths recall honey, but the bee needs an open flower.","Open → bee, closed → jar. I check the petals before predicting a route."],
      skill: "A condition can make one reminder available. Keep the memories fixed while you change that condition and watch which route opens.",
      walk: [
        "The harbour flag",
        "A gull on the roof recalls a pier or a rope. The pier points to a ferry. The rope hauls up an anchor that recalls the ferry. Its horn calls the gull. A green flag on the rail lights the pier. Otherwise follow the rope.",
        ["See a grey flag. Begin at the gull and follow the available path.","Turn the flag green. Return to the roof and look for the light.","I see the rope pull the anchor up first. With green I see the lit pier instead. Both take me to the ferry."],
        ["Start with the green flag. Follow the pier, ferry and horn.","As the gull returns, change only the flag to grey. Which memory do you need this time?","The horn still takes me to the roof. Now I need the rope and the anchor. The flag changes the approach, while the return stays the same."],
        ["Set G to 1 for green and 0 for another visible colour. Trace each choice.","Imagine the flag hidden behind a sail. Can you predict the next stop?","G = 1 gives pier, G = 0 gives rope. The flag adds one cue to six existing links. When it is hidden I record G = ? and check again."]
      ],
      diagnose: ["The silent gauge","Use a snow path at or below zero degrees and a stream path above zero. The gauge reads exactly zero. Which fits?","Only negative readings take me to snow.","The instruction includes zero. Picture the snow path.","Zero and one degree lie on opposite sides of the choice. Zero and minus one share the snow cue.","For temperature T the rule is T ≤ 0 for snow. Trying T = 0 distinguishes this from T < 0."],
      apply: ["The velvet rope","When a rope hangs loose, recall the gallery via the arch. When taut, recall it via stairs and a landing. Picture the rope stretched tight.","I go to the stairs and find the landing.","The taut rope changes my approach. I can still recover the gallery.","Let T mean taut. T → stairs → landing → gallery. I loosen the rope and predict the arch instead."]
    },
    "octagon": {
      focus: "Distinguish two starting signals",
      setup: "At noon a hall clock lights a compass pointing to a window lantern. At dusk the clock wakes a flute that shakes a mirror flashing at the lantern. A door shell can recall either compass or flute. The lantern’s shadow recalls the shell.",
      beginner: ["Trace noon through the compass. Trace dusk through flute and mirror.","I follow the noon needle to the lantern and the dusk note to its reflected light at the same window.","Which cue brought you to the mirror?"],
      intermediate: ["Compare the routes from the clock and then try them from the shell.","The clock gives a different start to each path. From the shell I can choose either path without checking the time.","Which part of the route can you infer from seeing the lantern alone?"],
      advanced: ["Count each distinct reminder once. Test what is lost if the dusk cue fails.","I count 2 clock links + 2 shell links + 3 onward links + 1 shadow = 8. Without the dusk cue, shell → flute still works.","Can you reconstruct both ways to reach the flute?"],
      transfer: ["A tide chart cues a dinghy at high tide and steps to a path at low tide. Both recall a jetty.","I follow the low tide steps along the path.","The jetty stays the same while my approach changes.","High → dinghy → jetty. Low → steps → path → jetty. From arrival alone I mark tide as uncertain."],
      skill: "Give each route a distinct starting signal. Keep track of where the two paths can also be entered and where they join.",
      walk: [
        "Two calls to supper",
        "A dinner gong gives one beat for a tray or two for a jug. From a menu you can also recall either. The tray reveals a bowl. The jug pours a stream that fills the bowl. Inside the bowl is a copy of the menu.",
        ["Hear a single beat. Visit the tray and look under its cover.","Try two beats instead. Follow the pour and find what lies inside.","Once I lift a cover. Next I see a stream. I find the same bowl with its little menu inside."],
        ["Start at the gong. Find the jug using two beats.","Return through the bowl to the menu. Can you find the jug again in silence?","The gong distinguishes tray from jug by count. The menu can still call up the jug when I cannot hear the second beat."],
        ["Let G be gong, M menu and J jug. Count the distinct links, including both ways to J.","Delete G → J alone. Can a single beat still lead you eventually to J?","Two starts from G, two from M, three onward links and one return give eight. I follow G → tray → bowl → M → J."]
      ],
      diagnose: ["Tracks in the snow","A blue flare calls a sled, a red one a skier. Both recall a cabin. You remember the cabin alone. What was the signal?","The cabin proves there was a red flare.","Try the sled. It also brings the cabin back.","A skier would distinguish the red route from the blue one. The cabin is common to both.","Let C mean cabin. Both red → skier → C and blue → sled → C fit. I need an earlier observation to infer the colour."],
      apply: ["A stage cue","A raised hand recalls a fan. A lowered hand recalls a cord, then a tassel. Each path opens a curtain. Try starting low.","I find the cord and tassel before the curtain opens.","The fan route skips both cord and tassel. The curtain opens either way.","Let L and H mean low and high. L needs three links to the curtain and H two. Lose the tassel and test H separately."]
    },
    "prism": {
      focus: "Match jobs across loops",
      setup: "Store each image at a separate landmark. A shell wakes a flute, its note lights a lantern and a shadow recalls the shell. A seed wakes a bird, its call raises the sun and sunshine sprouts the seed.",
      beginner: ["Rehearse each loop, then pair starters, callers and lights.","I pair shell with seed, flute with bird and lantern with sun.","Which memory answers the bird?"],
      intermediate: ["Cross at the two callers and finish the loop on the other side.","I leave the flute for the bird and follow its song to the sun, which recalls the seed.","Did you cross by a shared job or by appearance?"],
      advanced: ["Pair shell with seed, flute with bird and lantern with sun. Compare taking a step before and after crossing.","From flute I follow flute → lantern → sun or flute → bird → sun. Both routes agree at sun.","Can you repeat the test from the starters?"],
      transfer: ["Pair two palace loops. Key wakes chime, chime lights lamp, lamp reveals key. A stick beats a drum, the drum lights a torch and the torch reveals the stick.","I pair key and stick, chime and drum, lamp and torch.","Crossing at chime changes the next light from lamp to torch.","Chime → drum → torch and chime → lamp → torch agree."],
      skill: "Two loops each have three jobs. Pair the entries by what they do, then cross to a partner and let that loop supply the next cue.",
      walk: [
        "Frost and fire",
        "In one room a breath frosts a pane, frost reveals a face and the face exhales. In another a spark blackens paper, the soot reveals a dragon and the dragon spits a spark.",
        ["Follow each loop back to its start. Notice what leaves a mark.","Pair the starters, the marks and the figures. Cross at the frost.","I match breath to spark, frost to soot and face to dragon. The soot brings the dragon back."],
        ["Start at the frost and find the face before crossing to its partner.","Try crossing at the frost instead. Compare what you see directly before the dragon.","One route gives me a face, the other soot. Both reach the dragon, which can spit a spark to continue the second loop."],
        ["Let C mean cross to a partner and N mean follow one cue within a room.","Test whether C then N and N then C agree from the face. Try another pair.","I get face → dragon → spark and face → breath → spark. From breath both orders give soot. I still need to check frost."]
      ],
      diagnose: ["A golden echo","A golden mallet strikes a plate, its note wakes a child who lifts the mallet. A stick taps a golden cup, waking a bird that brings the stick. Which objects strike?","The golden cup pairs with the golden mallet.","Watch what moves first. The stick and the mallet both strike.","Gold matches appearance. The cup receives a tap like the plate. The mallet gives a tap like the stick.","Define J as job. J(mallet) = striker = J(stick), while J(cup) = receiver. Repaint the cup to test whether the pairing holds."],
      apply: ["Paper gardens","Rain grows a flower. The flower feeds a cloud and the cloud rains. Ink makes a drawing. The drawing fills a pen and the pen drips ink. Cross at flower.","I find the drawing and follow it to the pen.","The flower supplies the cloud as the drawing supplies the pen. Both are the middle images.","Let C pair the jobs. C(flower) = drawing and C(cloud) = pen. Crossing before or after feeding gives pen."]
    },
    "cube": {
      focus: "Carry a choice across",
      setup: "A shell recalls a lantern by a flute’s note or compass needle. Elsewhere a seed recalls the sun by a bird’s song or a sunflower pointing towards it. Give each memory its own place.",
      beginner: ["Pair the starters, sound cues, direction cues and lights. Try both paths in each group.","I pair shell with seed, flute with bird, compass with sunflower and lantern with sun.","Which two middle cues point somewhere?"],
      intermediate: ["Choose direction at the shell. Cross midway and recover the matching destination.","The needle points to the lantern. I switch to the sunflower and follow its face to the sun.","Would crossing to the bird preserve the same choice?"],
      advanced: ["Pair starters, sounds, direction cues and lights. Swap the two middle pairings and test the result.","I use S for sound, D for direction. Flute S ↔ bird S preserves sound. Flute S ↔ sunflower D still leads to the sun but changes the cue.","Could checking only the destination reveal that swap?"],
      transfer: ["A map recalls a station by whistle or arrow. A poster recalls a theatre by song or sign.","I pair map and poster, whistle and song, arrow and sign, station and theatre.","Crossing from arrow to sign keeps direction as my cue.","Arrow → sign → theatre agrees with arrow → station → theatre. I repeat via whistle."],
      skill: "Pair two starts, two finishes and both pairs of middle memories. Preserve which choice you made when crossing between the two groups.",
      walk: [
        "A feast and a festival",
        "A recipe recalls a sizzling pan or a fragrant herb. Each recalls a meal. A poster recalls a beating drum or scented incense. Both lead to a parade. Keep each at its own place.",
        ["Pair the recipe with the poster and the meal with the parade.","Find the two sound cues and the two scent cues. Begin with the herb and cross by smell.","I pair pan with drum and herb with incense. Following the scent from the herb, I reach the incense and then the parade."],
        ["Take the sound path from the recipe. Cross halfway and finish.","Repeat by scent. Which details prove that your second crossing kept your choice?","I switch from sizzling to beating on one pass. On the other I smell herb and incense. Seeing the parade twice would tell me less."],
        ["Use S for sound and F for fragrance. Write the two middle pairings that preserve the choice.","Exchange just those pairings. Test both the destination and the cue type.","Pan → drum keeps S and herb → incense keeps F. Pan → incense still reaches the parade but changes S to F, so a destination check alone misses the swap."]
      ],
      diagnose: ["Crossed wires","A coat recalls home through a woolly cuff or a silver zip. A tent recalls camp through rough canvas or a shining peg. You pair the cuff with the peg while trying to preserve texture. What slips?","The match works because I still reach camp.","Feel the wool and the canvas. Those two give you textures.","A shining peg preserves the visual path of the zip. The cuff needs the rough canvas to keep touch in play.","Write T for texture and L for light. Cuff → peg changes T to L. Test the swap back to cuff → canvas while keeping camp fixed."],
      apply: ["Two invitations","A concert card leads to a recital via a date or a venue. A race bib leads to a race via a day or a track. Carry the venue choice across.","I leave the venue for the track and arrive at the race.","Venue and track both tell me where. Date and day would tell me when.","Let W mean where. W(venue) = W(track) = true. Crossing to day preserves the event but fails W."]
    },
    "dodecahedron": {
      focus: "Choose at a shared link",
      setup: "Build neighbouring routes at distinct places. Music goes shell, flute, mirror, lantern, compass, shell. Weather goes shell, flute, cloud, rain, stream, shell.",
      beginner: ["Let the shell whistle for the flute in both loops. Give each next step a reminder.","I let the note shake a mirror in Music or puff up a cloud in Weather, then trace each route home.","Which complete link belongs to both?"],
      intermediate: ["Change the note’s effect on the mirror, then change the shell’s whistle. Compare the reach of each change.","A still mirror interrupts Music alone. Losing the whistle interrupts both at their shared start.","Can you enter Weather midway and find the break?"],
      advanced: ["Count one pair of loops, then extend across shared links to the whole shape.","I count 5 + 5 − 1 = 9 distinct links here. In the full shape each link belongs to two of the 12 loops, so I count 12 × 5 ÷ 2 = 30.","Which two entries and which reminder justify the subtraction in this pair?"],
      transfer: ["Two routes share brush → wave. One continues to canvas, gallery, ticket and brush. The other goes to beach, shell, sand and brush.","I watch the brush paint the wave before choosing a route.","Changing the painting cue affects both, while changing the gallery ticket affects one.","I count 9 links locally. I need a second shared link to justify subtracting another."],
      skill: "Practise one neighbouring pair of five-link loops. Find both ends of the shared reminder and learn which cue selects the loop you want.",
      walk: [
        "The potter’s wheel",
        "Both loops begin when a foot turns a wheel. In Clay the wheel shapes a bowl, the bowl holds a sponge, the sponge drips on a sandal and the sandal tickles the foot. In Travel the wheel pulls a cart, the cart sheds a stone, the stone lodges in a boot and the boot squeezes the foot.",
        ["Visit the foot and let it turn the wheel.","Choose Clay and follow every cue home. Repeat for Travel, calling up each memory in its own place.","I feel the turn twice. I see the bowl on one visit and the cart on the other. Both leave me back at the foot."],
        ["Imagine the sponge dries. Find the first lost cue and try Travel.","Now restore the drip and stop the foot turning. Compare both starts.","Only Clay loses its sandal when the sponge dries. When the wheel fails to turn I lose the shared start of both loops."],
        ["Count each distinct cue from the pair once. Mark the shared cue F → W for foot to wheel.","Test the count against the whole shape, where each edge belongs to two faces.","Here 5 + 5 − 1 = 9 because F → W recurs. In the full shape 12 × 5 ÷ 2 = 30. Counting once per face would duplicate every edge."]
      ],
      diagnose: ["One familiar face","Two loops both contain a baker. In one a loaf calls up the baker, who rings a till. In the other an apron calls up the baker, who stirs a pot. Do these steps share a link?","The baker alone proves that one link repeats.","Follow what the baker does. Ringing the till and stirring a pot recall different things.","The incoming cues differ too. A familiar person marks a meeting place, but no complete action repeats here.","Call the baker B. Among loaf → B, B → till, apron → B and B → pot no pair of endpoints repeats. I cannot subtract a link."],
      apply: ["A lift opens","Two five-link loops share only button → lift. One continues to a rooftop, the other a cellar. What if the button jams?","I press it and wait. The lift fails to appear on both visits.","I can visit the cellar separately. That leaves the shared entrance blocked for both.","Nine distinct links include one shared start. I remove that one and count eight remaining, four in each broken route."]
    },
    "icosahedron": {
      focus: "Treat routes as places",
      setup: "At separate places, build three loops. Music runs shell, flute, mirror, lantern, compass, shell. Weather runs shell, flute, cloud, rain, stream, shell. Travel runs stream, shell, compass, map, road, stream. You can trace a shared reminder backwards.",
      beginner: ["Let the shell whistle for the flute, the stream carry the shell and the compass point to it. Cross where routes share both entries.","I pass from Music to Weather by the whistle, into Travel by the stream carrying the shell and home by the compass pointing to it.","Can you reopen one whole route from its name?"],
      intermediate: ["Reach Travel from Music directly, then via Weather. Compare the reminders you need.","The compass gives direct access. The detour asks me to hear the flute and find the shell in the stream.","What remains possible if the compass fails?"],
      advanced: ["Draw one triangle of route names, recording each shared link. Rebuild adjacent triangles the same way.","I use ↔ for a crossing in either direction. Music ↔ Travel shares the compass and shell. Without it I follow Music → Weather → Travel.","Why would naming the shell alone fail to select a crossing?"],
      transfer: ["In a garden, Water and Scent share can → rose, Scent and Honey share rose → perfume, Honey and Water share bee → rose.","I travel from Water to Scent by the watered rose.","The bee takes me from Water to Honey even though both crossings show a rose.","I label each crossing by both ends. Rose alone gives three possibilities."],
      skill: "Treat a whole five-link loop as one named stop. Three loops form a triangle when each pair shares a crossing. Recall both ends of each crossing before changing loops.",
      walk: [
        "Three stories in thread",
        "Follow these palace loops. Sewing runs yarn, needle, cloth, pocket, coin, yarn. Magnet runs yarn, needle, magnet, door, key, yarn. Treasure runs coin, yarn, key, box, bank, coin. Imagine yarn threading a needle, a key tangled in yarn and a coin buying yarn. You can trace these three reminders both ways.",
        ["Begin at Sewing. Follow the threaded needle to Magnet.","At Magnet find the tangle and cross to Treasure. Which picture returns you to Sewing?","The coin buys yarn. I am back in Sewing and can follow the yarn to the needle and cloth."],
        ["Go from Sewing to Treasure by the purchase.","Try the journey through Magnet. Name each cue you need if the purchase slips away.","The direct crossing takes one remembered action. The detour uses the threaded needle and the tangled key. Both bring back Treasure, where I can recover the box."],
        ["Write S, M and T for Sewing, Magnet and Treasure. Label each side of their triangle with a specific pair.","Hide the tangle and predict how to reach T from M.","M → T loses key with yarn. I take M → S by yarn with needle, then S → T by coin with yarn. Yarn alone fits every crossing."]
      ],
      diagnose: ["A station name","Two routes share the image of a conductor punching a ticket. A third has the same conductor calling a name. Which routes does the punch join?","All three are joined by the punch.","Find the ticket. Only the first two routes show it being punched.","The conductor reappears, but the action changes from punching to calling. Only the first pair gives the same crossing.","Label the punch P. The routes containing P are {1, 2}. Route 3 needs separate evidence for a crossing."],
      apply: ["Around the orchard","Picking meets Cooking at apple to pie. Cooking meets Serving at pie to plate. Serving meets Picking at basket to apple. Reach Serving from Picking without the basket.","I follow the apple into the pie and the pie onto the plate.","The lost basket closes my direct crossing. Cooking gives two intact crossings.","Let P, C and S name the routes. Removing P ↔ S leaves P → C → S. Losing pie → plate as well would cut S off here."]
    },
    "geodesic": {
      focus: "Insert a remembered midpoint",
      setup: "Imagine three memory routes, Music, Weather and Travel. Music’s flute wakes a stair tuning fork whose hum recalls Weather. A sink stone links Weather to Travel, a desk chart links Travel to Music. Join the fork, stone and chart.",
      beginner: ["Split each crossing in two. Give each midpoint a cue to its neighbours.","I hear the flute wake the fork and its hum call up rain. The fork strikes the stone, the stone pins the chart and the chart pictures the fork.","What brings the fork back, and what does its hum retrieve?"],
      intermediate: ["If the hum fails, let the fork strike the stone. Compare this detour with the direct crossing to Weather.","If I lose the hum, I go from the stair fork to the sink stone and recall Weather through rain hitting stone.","Which step restored the route?"],
      advanced: ["Count links around this one triangle, then account for shared sides when extending the mesh.","I get 3 × 2 outer links + 3 inner = 9 here. Across the mesh 30 original edges become 60, plus 20 trios of inner links, giving 120.","Why would multiplying 9 by 20 count some links twice?"],
      transfer: ["Three library routes meet at a bookmark, stamp and shelf key. Link the three midpoints.","I place the stamp’s mark on the bookmark.","A missing bookmark sends me through the stamp and key.","Three split sides and three inner links give 6 + 3 = 9 in one patch."],
      skill: "Slow a crossing down by giving its middle a remembered address. Split all three sides of a triangle this way, then join the three middle places to each other.",
      walk: [
        "The miniature railway",
        "Use three familiar routes called Quarry, Port and Town. A coal wagon on the stairs joins Quarry and Port. A suitcase on the sofa joins Port and Town. A drill on a stool joins Town and Quarry. Picture the wagon carrying the case, the case holding the drill and the drill mending the wagon.",
        ["Recall Quarry. Watch coal drop into the wagon on the stairs. Let its wheels squeal like a ship arriving at Port.","Revisit the stairs. This time follow the case to the sofa, then the drill to the stool. What takes you home?","The drill mends the wagon. I find myself at the stair again. I can follow its squeal to Port."],
        ["Silence the wagon wheels and try to reach Port from Quarry.","At the wagon follow the case instead. Use a luggage tag on the case to recall Port.","Coal still brings me to the stair. I lose the squeal but reach Port through the case on the sofa. I used a link inside the triangle."],
        ["Let W, C and D mean wagon, case and drill. Count the split sides separately from the links between those three.","Extend the count to the full mesh of twenty original triangles sharing thirty sides.","Here I get six outer links plus W–C, C–D and D–W. Across the mesh 30 × 2 + 20 × 3 = 120. Multiplying nine by twenty repeats the shared outer links."]
      ],
      diagnose: ["The missing seam","A triangular set of routes has a bead at each side’s midpoint. Red joins blue and blue joins gold. Is the inner triangle complete?","Visiting all three beads once closes it.","Try returning straight from gold to red. The reminder for that step is missing.","Going back via blue retraces a path. A separate gold-to-red reminder would close the little triangle.","Three split sides give six links. Two inner links give eight in total. Adding gold–red gives nine."],
      apply: ["Between two songs","A whistle in a song recalls a kettle on a hob. Steam from it recalls a second song about fog. The kettle stays cold. Which half works?","I still find the kettle when I hear the whistle.","The whistle gets me to the hob. Without steam I lose the cue for the fog song.","Let K be kettle, A and B the songs. A → K survives. I restore steam and test K → B alone."]
    },
    "sphere": {
      focus: "Find the same interruption",
      setup: "Three memory routes meet. A flute in Music wakes a tuning fork on the stairs whose hum recalls Weather. A desk chart links Music to Travel and a sink stone links Travel to Weather. Imagine the fork falls silent.",
      beginner: ["Enter through Music, then trace back from Weather. Find the same missing sound.","I hear the flute from Music and picture a cloud from Weather. Both bring me to the silent stair fork.","Which half of the crossing still works?"],
      intermediate: ["Find an alternate path and compare the cues it preserves with the one it bypasses.","I follow Music to the chart, enter Travel, find the stone and hear rain recalling Weather. I bypass the hum.","Did the detour fix the fork or only recover the destination?"],
      advanced: ["Name the failed link precisely. Try distant entrances on the same mesh before generalising.","I mark fork → Weather as broken and Music → fork as intact. Restoring the hum should reopen the crossing without changing the path via Travel.","Can you find a starting place that contradicts your diagnosis?"],
      transfer: ["A frozen lock joins two garden routes. A third route uses an arch and a gate.","From either garden I find the same stiff lock.","I reach the far garden through the arch and gate while the lock stays frozen.","I call the gardens A and B. A → lock works, lock → B fails. I test A → arch → gate → B separately."],
      skill: "Keep the same web of 120 connections. Enter from distant places and test whether the same cue explains every interruption. Reaching the destination another way can hide a broken link.",
      walk: [
        "A lighthouse in fog",
        "On your palace map, Coast recalls a prism on the sill. Its rainbow retrieves Carnival. Forest reaches the same prism by a dewdrop. You can also reach Carnival from Coast by following a gull to Market and a balloon from Market. Fog removes the rainbow.",
        ["Take the Coast path to the sill. Stop at the last clear image.","Enter from Forest and follow the dewdrop. Look for the first thing that fails to appear.","I find the prism both times, but neither visit gives me colours. I know exactly where to look again."],
        ["Try the gull and balloon while the rainbow is missing.","Once Carnival returns, start at Forest. Check whether you can now cross by the prism.","I can hear the music by way of Market. From Forest I still stop on the sill. Recalling the music did nothing to restore the rainbow."],
        ["Call the prism P and Carnival C. Predict which paths would recover if you restored P → C alone.","Lift the fog just at the sill. Retest Coast and Forest and use Market as an independent check.","Both approaches to P should now reach C. Market → C should stay unchanged. If Forest still fails before P, I need to check the dewdrop as well."]
      ],
      diagnose: ["Two locked doors","From Library you reach a lock but the click no longer recalls Garden. From Kitchen you cannot even find the lock. Would restoring the click resolve both failures?","Both starts miss Garden, so both need only the click.","Start in Kitchen. Find what used to bring the lock back before you listen for a click.","Library reaches the lock and loses the next step. Kitchen stops earlier. The click can help only after I reach the lock.","Let L be lock and G garden. Test Kitchen → L independently of L → G. Restoring L → G still leaves Kitchen → L broken."],
      apply: ["A faint transmission","From two distant rooms you reach the same radio. Its tune fails to recall a dance. A third room still retrieves the dance through shoes. What would you retest?","I revisit the radio and listen for the first notes.","The shoes still lead to the dance. I retry the tune from both rooms without the shoes.","Let R mean radio and D dance. I test R → D from each room. One success would weaken a claim that the cue always fails."]
    }
  };
  if (typeof module === "object" && module.exports) module.exports = lessons;
  else (root.FormShapeLessons ||= Object.create(null)).connect = lessons;
})(globalThis);
