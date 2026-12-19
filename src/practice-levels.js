// One shape, three ways to work with it. Changing level leaves the task's
// actual vector order, heart exercise, blend schedule and palace route intact.
(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.FormPracticeLevels = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  // A sensory cue, a question about a relationship, a possible experience,
  // and one way to express it. Signs describe this example only. The user
  // can invent another notation, including a mark for an uncertain reading.
  // Signal is ordered because its highlighted vector changes on each breath.
  const signal = {
    circle: ['Feel your body as a whole.', 'Which contacts can you sense at the same time?', 'I feel my feet against the floor and my back against the chair.', 'F + B means feet and back together. If the chair fades from awareness, I have F alone.'],
    'half-circle': ['Let one spot catch your attention.', 'What becomes clearer when you narrow your focus?', 'Both feet are in view until I notice a crease in my left sock.', 'Both feet → left foot → crease. Each arrow narrows my focus.'],
    triangle: ['Find the edge of a sensation.', 'Where does clear contact begin to fade?', 'The cup feels distinct on my palm and barely there at the base of my fingers.', 'For contact C, I feel C(palm) > C(fingers).'],
    square: ['Notice the texture of a feeling.', 'Does the texture change from one spot to another?', 'The rim of the cup is smooth. The handle is rough.', 'Texture(rim) ≠ texture(handle). I can name both textures.'],
    pentagon: ['Feel how strong or faint the sensation is.', 'How does its strength compare with the start of this breath?', 'The pressure from my bag strap eases a little.', 'Pressure P falls. P(end) < P(start).'],
    hexagon: ['Stay with a sensation as it comes and goes.', 'Does it return at regular intervals?', 'There are two taps, a pause, then two more taps.', 'T T | T T. T is a tap and the bar marks the pause.'],
    heptagon: ['Notice any movement across your skin.', 'Does the feeling travel or spread from its starting point?', 'A warm patch widens while its centre stays put.', 'Area ↑, centre unchanged. A wider patch need not travel.'],
    octagon: ['See which way a sensation travels, if it moves.', 'Where is it heading in relation to where it began?', 'A cool drop runs down my forearm towards my thumb.', 'Elbow → wrist → thumb marks the path of the cool spot.'],
    prism: ['Let the feeling be pleasant, unpleasant, mixed or neutral.', 'Do two parts of the same touch feel different?', 'My scarf warms my neck but tickles my chin.', 'Neck +, chin −. I use the signs for pleasant and unpleasant.'],
    cube: ['Notice the first hint of wanting to move.', 'Can the urge change while your hands stay still?', 'I want to scratch my elbow. My hand stays where it is.', 'Urge ↑, hand still. An urge and a movement are different events.'],
    dodecahedron: ['Feel how sensation, thought and action fit together.', 'Which parts point towards the same response?', 'I recognise a friend, smile and want to wave.', 'Smile + wish to wave ≈ greeting. Both fit the same intention.'],
    icosahedron: ['Notice the story you give a sensation.', 'What else might that same feeling mean?', 'The flutter before a performance could be excitement or nerves.', 'Flutter → excitement? Flutter → nerves? I keep both readings open.'],
    geodesic: ['Find one detail you can feel clearly.', 'Which part can you sense and which part are you inferring?', 'My cheeks feel warm. I am unsure whether it is the sun or the run.', 'Warmth ✓, sun?, run? The tick marks what I felt directly.'],
    sphere: ['Notice your whole body after a small shift.', 'Which parts respond first, later or hardly at all?', 'I put my bag down. The pressure leaves at once and the tingling fades later.', 'Bag down → pressure ↓ → tingling ↓ later. The order matters.']
  };

  const heart = {
    circle: ['Rest with whatever you feel in the heart area.', 'What can you still feel at the end of this breath?', 'As I rest with love, a faint warmth stays in my chest.', 'Warmth W. W(end) ≈ W(start) if that faint feeling stays.'],
    'half-circle': ['Notice the heart within your wider awareness.', 'What changes as you shift from the whole body to the heart?', 'As I focus on my chest, the warmth feels clearer.', 'Whole → heart, clarity ↑. Reverse the shift and check again.'],
    triangle: ['Include body and thoughts as you feel love.', 'What happens in the body as a thought joins the feeling?', 'I think “I can rest.” My shoulders soften and the warmth remains.', 'Thought → tension ↓, warmth steady. Two things took different paths.'],
    square: ['Give the heart feeling room to deepen.', 'Does the feeling deepen as you settle, or stay much the same?', 'My chest relaxes. A quiet fondness becomes fuller.', 'Tension ↓ with fondness ↑. See if the two move together again.'],
    pentagon: ['Sense the strength of the feeling gently.', 'Can a change in intensity leave comfort unchanged?', 'The warmth grows stronger and still feels easy.', 'Warmth ↑, ease steady. Compare each with the start.'],
    hexagon: ['Notice any rhythm in the heart feeling.', 'Does a change in the feeling recur at the same point in the breath?', 'For two breaths the tenderness is clearest as I breathe out.', 'Out₁ ≈ out₂ in tenderness. Check whether out₃ fits.'],
    heptagon: ['Feel where the warmth reaches, if it spreads.', 'What stays in the heart area as the feeling reaches elsewhere?', 'The warmth spreads towards my arms while my chest stays warm.', 'Chest → chest + arms. The original warmth remains.'],
    octagon: ['Follow any direction the feeling takes.', 'Does the feeling follow the same route on its return?', 'Warmth moves from my chest towards my hands and settles there.', 'Chest → hands. Hands → chest? Leave the return open.'],
    prism: ['Feel the tone of love alongside another sensation.', 'Can two different tones be present at once?', 'There is quiet tenderness and a restless feeling in my feet.', 'Tenderness + restlessness. Here + means both at once.'],
    cube: ['Notice any wish to respond to the feeling.', 'Which part is an impulse and which is a choice?', 'I feel like reaching out. I choose to rest my hands together.', 'Impulse = reach, choice = rest. Both can express care.'],
    dodecahedron: ['Let thought, body and intention come into view together.', 'Which parts fit the feeling of care, and which pull away?', 'I want to rest, yet my jaw is tight and I feel ready to rush.', 'Rest ≠ rush. I use the tension as a cue to check my intention.'],
    icosahedron: ['Stay with the feeling as a meaning comes to mind.', 'How does a second interpretation affect the same feeling?', 'What I first call longing also feels like gratitude.', 'One feeling → longing? gratitude? Try each reading in turn.'],
    geodesic: ['Notice what is clear and what is hard to tell.', 'How much of the feeling can you sense directly?', 'I can feel openness in my chest. I am less sure what it means.', 'Open chest ✓, trust? I keep the sensation and its meaning separate.'],
    sphere: ['Include your whole body, thoughts and readiness to act.', 'What changes in the whole when you return to the heart?', 'I return to the feeling of care. My face relaxes and I want to pause.', 'Heart → softer face + wish to pause. Can I recover the whole from either detail?']
  };

  const frequency = {
    circle: ['Find one quality in the feeling of love.', 'Does that quality remain as the breath turns?', 'I can feel a little warmth on both parts of the breath.', 'Warmth W. W(in) ≈ W(out) if the two feel alike.'],
    'half-circle': ['Notice two qualities within the same feeling.', 'Can one quality change while the other stays?', 'The warmth fades a little. Tenderness stays.', 'Warmth ↓, tenderness steady. Follow each separately.'],
    triangle: ['Feel three qualities together, if they arise.', 'How do the other two feel when one changes?', 'As my chest softens, I feel more open and just as warm.', 'Softness ↑, openness ↑, warmth steady. Check the three together.'],
    square: ['Follow a quality as you move away from it and back.', 'How does the quality at the end compare with the start?', 'I follow warmth into ease, then quiet, then openness and back to warmth.', 'Warmth → ease → quiet → openness → warmth. Did the warmth change?'],
    pentagon: ['Enter the feeling through whichever quality is clearest.', 'What comes forward when you start from another quality?', 'Warmth draws my attention to my chest. Stillness draws it to my hands.', 'Warmth → chest, stillness → hands. Change the starting point.'],
    hexagon: ['Notice the moment between two feelings.', 'What comes between the first change and the next?', 'I breathe out, my chest softens, then I notice warmth spreading.', 'Exhale → softness → spreading warmth. Can I still find the middle step?'],
    heptagon: ['Feel one quality against the rest of your body.', 'Does that quality change when you widen your attention?', 'The tenderness remains as I become aware of my shoulders.', 'Tenderness(narrow) ≈ tenderness(wide). Test the wider view.'],
    octagon: ['Follow two qualities side by side.', 'Where do the two rhythms move together or apart?', 'Warmth rises and falls while fondness stays quiet and steady.', 'Warmth ↑↓, fondness steady. Each has its own rhythm.'],
    prism: ['Find the same quality on both halves of a breath.', 'How do you recognise it when its location changes?', 'The warmth gathers in my chest, then spreads across my shoulders.', 'Warmth(in) → warmth(out). Same quality, wider reach.'],
    cube: ['Notice which feelings come together on this breath.', 'Do those same qualities still accompany each other on the next breath?', 'There is warmth and openness at first. Only warmth is clear a breath later.', 'Breath 1 = warmth + openness. Breath 2 = warmth. What carried over?'],
    dodecahedron: ['Look for a quality shared by two parts of the experience.', 'Does the same word describe the same feeling in both places?', 'Gentleness describes both the warmth in my chest and the ease of breathing.', 'Gentle(warmth) ≈ gentle(breath)? Check that the resemblance holds.'],
    icosahedron: ['Move between one detail and the whole feeling.', 'Which part helps you recognise the whole again?', 'I notice softness in tenderness. Softness brings the tenderness back.', 'Tenderness → softness → tenderness. Can another part bring it back?'],
    geodesic: ['Stay with one fine detail of a feeling.', 'What differs between the centre and the edge?', 'The centre of the warm patch feels still. The edge pulses faintly.', 'Centre = steady, edge = pulsing. Both belong to one warm patch.'],
    sphere: ['Return to the whole feeling from different starting points.', 'What do you recognise whichever way you enter?', 'I can find the same feeling of care through warmth or through tenderness.', 'Warmth → care and tenderness → care. Test a third way in.']
  };

  // The star supplies the actual qualities, their order and timing. A and B
  // below refer to roles in the current blend, never to fixed star positions.
  const transmutation = {
    circle: ['Feel one highlighted quality for the full breath.', 'What distinguishes this quality from the one before it?', 'I stay with devotion for a breath. Confidence feels more like readiness.', 'Devotion → confidence. Care gives way to readiness on the next breath.'],
    'half-circle': ['Let the two highlighted qualities coexist.', 'Which quality is easier to recognise in the pair?', 'I feel resolve alongside patience. Patience is quieter.', 'Resolve + patience. Resolve > patience in prominence.'],
    triangle: ['Let the third quality join the first two.', 'What does the third contribute to the pair?', 'Confidence joins patience and resolve. I feel ready to begin.', 'Patience + resolve + confidence ≈ readiness for me.'],
    square: ['Let all four qualities remain within reach.', 'Which is hardest to recognise alongside the others?', 'I can feel care, resolve and confidence. Patience is faint.', 'A + B + C + D? The question mark flags the least distinct quality.'],
    pentagon: ['Feel the five qualities as a blend.', 'Which quieter quality becomes clearer when you give it attention?', 'I notice composure beneath the other four feelings.', 'A + B + C + D + E. Let E name the quietest quality and check it again.'],
    hexagon: ['Linger on the lead as you pass over the five.', 'How does the longer turn affect the blend?', 'I give resolve a little longer than each of the other four.', 'Time(lead) > time(each other quality). Do I also feel it more strongly?'],
    heptagon: ['Let the lead spread, then gather it back.', 'Can the lead change its reach while the other four stay present?', 'Patience spreads through my body and returns to the heart.', 'Reach of lead ↑ then ↓. I can still find all four companions.'],
    octagon: ['Follow the handover from one quality to another.', 'When does the second quality overtake the first?', 'Resolve eases and patience comes forward within the same blend.', 'A leads → B leads. Find the moment when A and B feel equally present.'],
    prism: ['Follow the highlighted pair as it grows and softens.', 'Do the two change together beside the other three?', 'I feel resolve and confidence grow together, then ease back.', 'Pair ↑ then ↓, three steady. Check both members of the pair.'],
    cube: ['Follow the two pairs as they exchange emphasis.', 'Does the fifth quality stay steady through the exchange?', 'One pair comes forward as the other eases. On the way out they trade places.', 'In A ↑ B ↓, out A ↓ B ↑. A and B are pairs. The fifth stays steady.'],
    dodecahedron: ['Widen in two layers, then gather in reverse.', 'Which pair returns first, and what stays at the centre?', 'The last pair I include is the first I gather back.', 'In A → B, out B → A. The two pairs reverse order around one steady lead.'],
    icosahedron: ['Feel the quick rise and fall inside the longer movement.', 'How many swells fit inside one full rise and fall of the lead?', 'One quality grows and eases once while the second swells twice.', 'Slow to quick = 1 to 2 over one complete breath.'],
    geodesic: ['Notice two small shifts beside a steady reference.', 'Can you distinguish each of the two steps on the way back?', 'I feel a small change, a pause and a second small change beside the steady quality.', 'A ↑ ↑ then ↓ ↓, B steady. A shifts by two small steps each way.'],
    sphere: ['Enter through one quality and gather the five into a sense of choice.', 'Can you reach the same choice through another quality?', 'I start with patience, then with resolve. Both lead me to choose to wait.', 'Patience → whole → wait. Resolve → whole → wait. Compare the choices.']
  };

  // These are short rehearsals from the three existing palace lessons.
  // A single cue can be explored over several visits, including on the mesh.
  const encode = {
    circle: ['Choose a place for what arises.', 'What returns when you revisit that exact spot?', 'I picture a pencil with its point touching the doorstep.', 'Pencil @ doorstep. The @ marks its home. Can the spot bring it back?'],
    'half-circle': ['Picture the action that brings your entry back.', 'What starts the action and what does it reveal?', 'I lift the lid and the pencil rises.', 'Lid ↑ → pencil ↑. Can I recall the pencil from the first movement?'],
    triangle: ['Let the actions run in a loop.', 'Which action prepares the next turn?', 'The lid lifts the pencil, the pencil draws, then the stroke shuts the case.', 'Lift → draw → close → ready to lift. Check how the loop restarts.'],
    square: ['Try another way to start the action.', 'Do both starting cues bring back the same result?', 'I can lift the lid or say “write” to raise the pencil.', 'Lid → pencil ↑ and word → pencil ↑. One result has two cues.'],
    pentagon: ['Look at the mark left by the starting cue.', 'Can you reconstruct the start from that mark?', 'A dot tells me I lifted the lid. A star tells me I spoke.', 'Dot → lid, star → voice. Trace the route back from its mark.'],
    hexagon: ['Follow the pencil along its guide.', 'How does the same starting cue produce a different stroke?', 'I turn the stencil and the drawn curve turns too.', 'Stencil turns → curve turns. The starting cue stays the same.'],
    heptagon: ['Notice the surface under the pencil.', 'What changes when you swap surfaces but keep the guide?', 'The same curve runs smoothly on plain paper and in steps on the grid.', 'Plain → smooth, grid → stepped. Keep the stencil fixed.'],
    octagon: ['Follow the mark on each layer.', 'How does the visible line compare with the groove below?', 'I see a curve in graphite and feel it in the wax.', 'One stroke → line + groove. Trace both curves.'],
    prism: ['Find the start of each trace.', 'Which point in the wax corresponds to the point you see?', 'The visible and felt curves begin, turn and end together.', 'Line ≈ groove at start, bend and end. Check each pairing.'],
    cube: ['Check the trace by sight, then by touch.', 'Can the second check recover a missing detail?', 'My fingertip finds the curve where the graphite smudged.', 'Sight = gap, touch = curve. Use the second reading to repair the first.'],
    dodecahedron: ['Find one action shared by two loops.', 'Which loops change if that action changes?', 'The pencil follows the stencil for both the drawing and the groove.', 'Tip → stencil belongs to both loops. Turn the stencil and check both.'],
    icosahedron: ['Move from one job to a neighbouring job.', 'Which cue lets you cross from one job to the next?', 'A bump in the wax sends me from embossing to repair.', 'Embossing → bump → repair. The bump links two jobs.'],
    geodesic: ['Picture one small cue inside a familiar action.', 'Which detail can you recover through the extra cue?', 'A red arrow tells me where to begin repairing the gap.', 'Gap → arrow → landing point. Hide the arrow and test what is lost.'],
    sphere: ['Find the same pattern from two starting points.', 'Do both routes recover the same repair point?', 'I follow the case or the groove back to the same red arrow.', 'Case → arrow and groove → arrow. Check the same landing point.']
  };
  const connect = {
    circle: ['Revisit one place in your palace.', 'Which detail of the place brings back its entry?', 'I see the frame of the doorway and remember the pencil.', 'Doorway → pencil. The arrow marks recall by place.'],
    'half-circle': ['Follow one reminder to the next place.', 'Which part of the first memory calls up the second?', 'The pencil draws a bell and I hear the bell on the shelf.', 'Drawing → bell @ shelf. The cue takes me to the bell’s own place.'],
    triangle: ['Follow each memory to the next until you return.', 'What closes the loop at the first place?', 'The lamp casts a pencil shadow after the bell wakes it.', 'Pencil → bell → lamp → pencil. A shadow closes the loop.'],
    square: ['Visit a destination along either path.', 'What differs on the way to the same place?', 'I reach the lamp through a bell or through a map.', 'Pencil → bell → lamp or pencil → map → lamp. Compare the middle cues.'],
    pentagon: ['Enter through the destination this time.', 'How does that memory become a new starting cue?', 'The lamp receives the bell’s ring, then sends a shadow to the pencil.', 'Bell → lamp → pencil. The lamp receives one cue and sends another.'],
    hexagon: ['Notice the memory that passes a signal along.', 'How does that memory transform what it receives?', 'A bell shakes a mirror and a flash lights my lamp.', 'Ring → mirror → flash. A sound becomes a visual cue.'],
    heptagon: ['Notice the condition that opens a route.', 'When would you take the other route?', 'At noon the clock wakes the star on my map. Later I use the bell.', 'Noon → map, otherwise → bell. Check the clock before choosing.'],
    octagon: ['Let the clock start each route in turn.', 'Where do the routes meet after their different starts?', 'Noon sends me through the map and dusk through the bell and mirror.', 'Noon → map → lamp. Dusk → bell → mirror → lamp. Same destination.'],
    prism: ['Cross between memories that play the same role.', 'Which memory makes the call in the other loop?', 'The bell calls up the lamp as the bird calls up the sun.', 'Bell → lamp ≈ bird → sun. Each caller brings back a light.'],
    cube: ['Carry a choice of route into the paired network.', 'Does your choice of sound or direction still work?', 'I take the map route and find its counterpart through the compass.', 'Map → lamp ≈ compass → sun. Both use direction.'],
    dodecahedron: ['Follow a shared cue into a neighbouring route.', 'Where can you turn towards the other group?', 'A drawn bell can lead to the mirror or wake the clock.', 'Pencil → bell is shared. Bell → mirror or bell → clock picks the route.'],
    icosahedron: ['Give a whole route a name and move to its neighbour.', 'Which memory belongs to both routes?', 'The picture of the bell takes me from Drawing to Timing.', 'Drawing → bell → Timing. Recover both routes at the crossing.'],
    geodesic: ['Pause at a midpoint between two familiar routes.', 'Which part of the journey depends on the new cue?', 'I imagine a tuning fork on the stair between Drawing and Timing.', 'Drawing → fork → Timing. Use the fork’s hum for the second step.'],
    sphere: ['Enter the palace from a different place.', 'Which crossing would fail from either starting point?', 'From the clock or the pencil, I find the same silent fork.', 'Clock → fork and pencil → fork. Both reveal the missing hum.']
  };
  const combined = {
    circle: ['Settle one experience at its own place.', 'Does the place bring back the entry in its original position?', 'The pencil leans against the doorway. I revisit it there.', 'Pencil @ doorway, doorway → pencil. Place first, recall later.'],
    'half-circle': ['Give your entry one association to carry elsewhere.', 'Which action takes you from this entry to the next?', 'I follow the pencil’s stroke to the paper at my window.', 'Pencil → stroke → paper @ window. The stroke connects the places.'],
    triangle: ['Let each action cue the next place.', 'How does the last action return you to the first?', 'The ruler tells me to lengthen the pencil line.', 'Draw → measure → adjust → draw. The ruler cues another stroke.'],
    square: ['Try two cues for the same destination.', 'Where do the two routes agree?', 'The line on paper and the spacing of dots both remind me of the ruler.', 'Line → ruler and spacing → ruler. I check length by two routes.'],
    pentagon: ['Look back at an earlier cue from the finished work.', 'Which earlier choice explains how the result fits?', 'Looking at the shelf, I remember measuring its width on the plan.', 'Plan → width → fit. From the fit I recover the measurement.'],
    hexagon: ['Follow the instruction carried by one entry.', 'What does the intermediate memory pass on?', 'My template carries the ruler’s measurement to the saw.', 'Ruler → template → saw. The width travels with the cue.'],
    heptagon: ['Picture the setting of the finished work.', 'What changes if you move the same piece elsewhere?', 'The shelf fits one alcove and leaves a gap in a wider one.', 'Gap = alcove width − shelf width. Hold the shelf width fixed.'],
    octagon: ['Follow each route to the finished object.', 'Which detail does each route preserve?', 'One path measures the width. The other copies the outline.', 'Measure → width, trace → outline. Check both at the shelf.'],
    prism: ['Match a cue to its counterpart in the second loop.', 'Which entry does the same job outdoors?', 'The pencil marks paper as chalk marks the pavement.', 'Pencil → paper ≈ chalk → pavement. Pair the markers and surfaces.'],
    cube: ['Carry the same choice of path across the two groups.', 'Does the matching cue lead to the matching tool?', 'Pegboard dots lead me to a ruler as tiles lead me to a tape.', 'Dots → ruler ≈ tiles → tape. Check what each spacing recalls.'],
    dodecahedron: ['Find the shared cue in neighbouring plans.', 'Does that cue carry the same meaning in both?', 'The shelf and curtain plans both need the window width.', 'Plan → ruler recalls width in both loops. Change it and check both plans.'],
    icosahedron: ['Use a cue for an entire group of memories.', 'Which shared link takes you from one group to the other?', 'The shelf plan and the curtain plan meet at the ruler.', 'Shelf → curtain through plan → ruler. Rebuild that shared link.'],
    geodesic: ['Add a detail that makes the next action precise.', 'How does the extra cue change the measurement you recover?', 'A two-centimetre line at one-tenth scale recalls a twenty-centimetre cut.', 'Cut length = 10 × plan length. Here 10 × 2 cm = 20 cm.'],
    sphere: ['Recover the whole route from either end.', 'Do both journeys give you the same cut and the same reason?', 'I begin with the pencil, then the shelf. Both take me to the plan’s scale.', 'Plan length × 10 = cut length. Cut length ÷ 10 = plan length. Check both.']
  };

  // Synchronised practice remains open. Each shape offers a possible point
  // of entry when the corresponding experience arises spontaneously.
  const synchronised = {
    circle: ['Let one moment lead to the next.', 'What joins a sensation to the image that follows?', 'A soft breeze brings a sailboat to mind.', 'Breeze → boat. The arrow marks what came next.'],
    'half-circle': ['Let one experience have two sides.', 'How do the image and the feeling colour each other?', 'I picture a fire and feel cosy. The cosiness makes the room seem inviting.', 'Fire → comfort, comfort → welcoming room. Follow the two directions.'],
    triangle: ['Let an image, feeling and memory meet.', 'How does the memory change the original image?', 'Rain feels peaceful and brings back a quiet porch. Now I picture rain on its roof.', 'Rain → calm → porch → rain. The memory completes the scene.'],
    square: ['Notice another way back to a familiar feeling.', 'What do the two ways back have in common?', 'A tune and a smell each lead me back to the same kitchen.', 'Tune → kitchen and smell → kitchen. Both restore the same place.'],
    pentagon: ['Let the point of view shift.', 'How does the same scene feel from the other position?', 'The crowd feels welcoming from my seat and daunting from the stage.', 'Crowd(seat) ≠ crowd(stage) in felt tone. The audience is the same.'],
    hexagon: ['Notice what carries you into a memory.', 'What happens between the sound and the remembered place?', 'A whistle becomes a kettle, then I am in my childhood kitchen.', 'Whistle → kettle → kitchen. The middle image carries me across.'],
    heptagon: ['Let the scene around a detail come into focus.', 'How does the surrounding scene change your response?', 'Footsteps startle me until I picture a friend arriving.', 'Footsteps → startle, familiar arrival → ease. The setting changed.'],
    octagon: ['Let two parts of the stream unfold side by side.', 'When do the two begin to move differently?', 'My imagined waves rise and fall as my shoulders grow steadily softer.', 'Waves ↑↓, tension ↓. Follow both changes together.'],
    prism: ['Let a familiar pattern return in a new scene.', 'Which detail in the new scene plays the earlier role?', 'A roof shelters a child. A wing shelters a chick. Both feel protective.', 'Roof → child ≈ wing → chick. Each pair shares shelter.'],
    cube: ['Notice where a familiar pattern changes.', 'Which part of the second scene breaks the resemblance?', 'I picture two homecomings. One doorway opens, the other stays shut.', 'Arrival ≈ arrival, welcome ≠ welcome. Which difference shifts the feeling?'],
    dodecahedron: ['Notice one detail shared by two memories.', 'What does that detail bring back in each memory?', 'The same bench brings back a goodbye and a reunion.', 'Bench → goodbye and bench → reunion. What changes in my body?'],
    icosahedron: ['Let a whole episode stand for a single moment.', 'Which shared detail lets you move between episodes?', 'A lantern takes me from a camping trip to a festival.', 'Camp → lantern → festival. One shared cue joins two whole scenes.'],
    geodesic: ['Let a small detail come into focus.', 'What happened just before the wider feeling changed?', 'Before the relief I notice a hand unclenching in my image.', 'Worry → hand opens → relief. The middle detail fills in the shift.'],
    sphere: ['Let the whole experience gather around any detail.', 'Can another detail bring back the same scene and response?', 'The smell of salt or the sound of gulls brings back the pier and a sense of ease.', 'Salt → pier + ease. Gulls → pier + ease. See what returns together.']
  };

  // Each task keeps its own action. The level changes what the learner
  // attends to, independently of the size or complexity of the shape.
  function task(rows, beginner, intermediate, advanced, settle, compare, encodeCue) {
    return {rows, beginner, intermediate, advanced, settle, compare, encodeCue};
  }
  const body = task(signal,
    'Feel one vector at a time', 'Relate what you feel', 'Give the sensation a sign',
    'Stay with this vector until the next inhale.',
    'Keep the first impression as a reference.',
    'Choose a sign for what you feel. Update it as the sensation changes.');
  const activation = task(heart,
    'Stay with the heart feeling', 'Follow the response', 'Trace a felt change',
    'Let the feeling stay subtle if it is subtle.',
    'Keep the heart feeling present.',
    'Give the feeling a sign. Show what changes alongside it.');
  const integrated = task(frequency,
    'Feel the qualities of love', 'Compare felt qualities', 'Express the pattern',
    'Let the feeling settle in its own way.',
    'Keep the quality you began with in mind.',
    'Name each quality you feel with a sign. Show how the pattern shifts.');
  const star = task(transmutation,
    'Follow the highlighted qualities', 'Compare the shifts', 'Represent the blend',
    'Follow the star through the end of this breath.',
    'Follow the highlighted qualities.',
    'Let signs stand for the highlighted qualities. Trace the changes you actually feel.');
  const palace = [
    task(encode, 'Give the experience a home', 'Test the cue', 'Represent a memory cue',
      'Keep the same entry at its place. One detail is enough for this visit.',
      'Return to the entry at its place.',
      'Give the entry a sign. Show how a visit brings it back.'),
    task(connect, 'Recall by place', 'Test the route', 'Map the route',
      'Let the place bring back its own entry.',
      'Recall the entry from its own place first.',
      'Mark a place and what it recalls. Let an arrow show the path you took.'),
    task(combined, 'Place and revisit', 'Check the return', 'Reconstruct the route',
      'Keep the entry at its own place as you follow the cue.',
      'Start from a place you can revisit.',
      'Mark the cue and its destination. Rebuild the journey from your signs.')
  ];
  const open = task(synchronised,
    'Follow the stream', 'Notice a connection', 'Recognise a pattern as it forms',
    'Let the next moment arrive freely.',
    'Use this cue only if it fits the stream.',
    'If a pattern emerges, give it a sign and let the stream continue.');
  const signalIds = Object.keys(signal);

  function guide({level, exercise, stage, frequencyModule, lociStep, signalFocus}) {
    const practice = {
      body,
      heart: activation,
      frequency: frequencyModule === 'transmutation' ? star : integrated,
      unitive: palace[lociStep] || palace[0],
      open
    }[exercise];
    if (!practice || !Object.hasOwn(practice, 'rows')) return null;
    const id = practice === body && Number.isInteger(signalFocus)
      ? signalIds[signalFocus] : stage?.id;
    const [notice, question, experience, notation] = Object.hasOwn(practice.rows, id)
      ? practice.rows[id] : practice.rows.circle;
    const invitation = practice === open ? 'Optional cue · ' : '';
    if (level === 'advanced') {
      return {
        title: practice.advanced, summary: invitation + notice + ' ' + practice.encodeCue,
        example: experience + ' ' + notation,
        inhale: notice + ' Choose your own shorthand.',
        exhale: 'In your own symbols · ' + question,
        natural: invitation + notice + ' Show the pattern in your own symbols.'
      };
    }
    if (level === 'intermediate') {
      return {
        title: practice.intermediate, summary: invitation + notice + ' ' + question,
        example: experience + ' ' + practice.compare,
        inhale: notice + ' ' + practice.compare, exhale: question,
        natural: invitation + notice + ' ' + question
      };
    }
    return {
      title: practice.beginner, summary: invitation + notice + ' ' + practice.settle,
      example: experience, inhale: notice, exhale: practice.settle,
      natural: invitation + notice
    };
  }
  return Object.freeze({guide});
});
