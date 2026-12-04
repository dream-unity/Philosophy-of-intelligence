(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.SelfLociCurriculum = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const STAGES = Object.freeze([
    {
      id: 'A',
      code: 'Stage A',
      shortLabel: 'A · Imagine a New Palace',
      title: 'Imagine & Hold a Brand-New Palace',
      summary: 'Generate a completely new environment of any kind, sculpt 5 distinct landmarks in order, walk it forward and backward, and confirm you can hold it in memory.',
      routeKind: 'imagined',
      recommendedMinutes: 2
    },
    {
      id: 'B',
      code: 'Stage B',
      shortLabel: 'B · Vivid Loci Symbols',
      title: 'Anchor & Recall Vivid Symbols',
      summary: 'Learn the pure Method of Loci mechanic inside your palace: attach vivid, touching, moving symbols to each landmark and let space pull them back.',
      routeKind: 'imagined',
      recommendedMinutes: 2
    },
    {
      id: 'C',
      code: 'Stage C',
      shortLabel: 'C · 8-Breath Emotion',
      title: 'Encode Emotional Memory & Identity (8 Breaths)',
      summary: 'Encode one real emotional memory onto your breath: arrive, recall the moment, feel then and now without denial, bind symbol and identity truth, then test recall.',
      routeKind: 'imagined',
      recommendedMinutes: 2
    },
    {
      id: 'D',
      code: 'Stage D',
      shortLabel: 'D · Known Place → Extend',
      title: 'Start with a Known Place & Extend It',
      summary: 'Optional bridge for warming up with a familiar real-world space, opening a threshold at its edge, and extending straight into an imagined continuation.',
      routeKind: 'extend',
      recommendedMinutes: 2
    },
    {
      id: 'E',
      code: 'Stage E',
      shortLabel: 'E · New Palace Each Time',
      title: 'Permanent Hub + Fresh Palace Each Session',
      summary: 'Enter one steady hub, touch an older pathway, open a fresh emblem-marked portal into today’s new imaginary palace, and encode today’s emotional truth.',
      routeKind: 'imagined',
      recommendedMinutes: 2
    }
  ]);

  const MODES = Object.freeze([
    {
      id: 'build',
      number: '01',
      label: 'Learn & Build (A–E)',
      description: 'Generate and hold an imaginary palace, master Method of Loci binding, encode emotional memories on the breath, and expand your emotional architecture.'
    },
    {
      id: 'recall',
      number: '02',
      label: 'Recall & Identity',
      description: 'Walk your emotional architecture from memory to bring wider context and agency to consciousness without denying novel present emotions.'
    },
    {
      id: 'reflect',
      number: '03',
      label: 'CBT Spatial Method',
      description: 'Map 8 universal cognitive-restructuring principles onto any 8 landmarks in your palace: facts, feelings, thoughts, evidence, wider view, and action.'
    },
    {
      id: 'observe',
      number: '04',
      label: 'Vipassana Interval',
      description: 'Let all imagined environments dissolve so you can observe raw breath, bodily sensation, and present emotion honestly without denial.'
    }
  ]);

  const IDENTITY_AREAS = Object.freeze([
    { id: 'agency', label: 'Agency', hint: 'A moment you followed through or solved something.' },
    { id: 'connection', label: 'Connection', hint: 'A moment you felt understood or cared for someone.' },
    { id: 'self-respect', label: 'Self-respect', hint: 'A moment you kept a boundary or acted by your values.' },
    { id: 'repair', label: 'Repair', hint: 'A moment you owned a mistake and recovered.' },
    { id: 'curiosity', label: 'Curiosity', hint: 'A moment you stayed open and learned.' },
    { id: 'enjoyment', label: 'Enjoyment & care', hint: 'A simple moment of calm, joy, or care.' },
    { id: 'cbt', label: 'CBT principle', hint: 'A cognitive-restructuring step anchored in space.' },
    { id: 'drill', label: 'Spatial symbol drill', hint: 'A vivid interacting image practicing pure Loci.' }
  ]);

  // Universal Loci binding principles (work in any real or imaginary environment)
  const STAGE_A_DRILL_OBJECTS = Object.freeze([
    { object: 'Vivid motion', shortAction: 'Place a vivid, moving symbol.', recallAsk: 'Let its symbol appear alone.', action: 'Give your chosen symbol unmistakable movement.' },
    { object: 'Physical contact', shortAction: 'Make a symbol touch the space.', recallAsk: 'Watch the image return.', action: 'Let the symbol physically interact with the landmark.' },
    { object: 'Weight or sound', shortAction: 'Add motion, weight, or sound.', recallAsk: 'Notice what arises there.', action: 'Add a sensory detail like heft, resonance, or texture.' },
    { object: 'Scale & contrast', shortAction: 'Make the symbol bold and clear.', recallAsk: 'Let space pull memory back.', action: 'Make the symbol boldly distinct from its surroundings.' },
    { object: 'Clean anchor', shortAction: 'Lock the symbol into place.', recallAsk: 'See the whole route clearly.', action: 'Let the landmark itself hold the symbol effortlessly.' }
  ]);

  // Open place-agnostic starter + optional example templates in the drawer
  const PALACE_PRESETS = Object.freeze([
    {
      id: 'open-palace',
      label: 'Blank 5-Landmark Palace (Any Place)',
      name: 'My First Palace',
      kind: 'imagined',
      stageTag: 'A',
      doorSymbol: 'Star',
      purpose: 'Use any newly imagined world or known place—rename each landmark to match what you picture.',
      stops: [
        { name: 'Landmark 1' },
        { name: 'Landmark 2' },
        { name: 'Landmark 3' },
        { name: 'Landmark 4' },
        { name: 'Landmark 5' }
      ]
    },
    {
      id: 'extended-annex',
      label: 'Example · Known Place + Imagined Annex',
      name: 'Known & Imagined Annex',
      kind: 'extend',
      stageTag: 'D',
      doorSymbol: 'Arch',
      purpose: 'Start in a place you know, open a threshold at its edge, and step into an imagined continuation.',
      stops: [
        { name: 'Known start' },
        { name: 'Known midpoint' },
        { name: 'Outer threshold' },
        { name: 'Imagined landmark 1' },
        { name: 'Imagined landmark 2' },
        { name: 'Imagined landmark 3' }
      ]
    },
    {
      id: 'coastal-observatory',
      label: 'Example · Coastal Observatory (Imaginary)',
      name: 'Coastal Observatory',
      kind: 'imagined',
      stageTag: 'A',
      doorSymbol: 'Compass',
      purpose: 'Optional example of a wholly imaginary cliffside palace with 5 distinct landmarks.',
      stops: [
        { name: 'Cliff threshold' },
        { name: 'Spiral ascent' },
        { name: 'Round map hall' },
        { name: 'Sky dome' },
        { name: 'Sea overlook' }
      ]
    },
    {
      id: 'woodland-path',
      label: 'Example · Woodland Clearing (Imaginary)',
      name: 'Woodland Clearing',
      kind: 'imagined',
      stageTag: 'A',
      doorSymbol: 'Leaf',
      purpose: 'Optional example of an open outdoor imaginary palace for emotional memories.',
      stops: [
        { name: 'Mossy trailhead' },
        { name: 'Fallen cedar' },
        { name: 'Sunlit clearing' },
        { name: 'High ridge' },
        { name: 'Quiet stream' }
      ]
    },
    {
      id: 'underground-archive',
      label: 'Example · Quiet Archive (Imaginary)',
      name: 'Quiet Archive',
      kind: 'imagined',
      stageTag: 'E',
      doorSymbol: 'Lamp',
      purpose: 'Optional example of a sheltered imaginary palace for agency and self-respect memories.',
      stops: [
        { name: 'Stone arch' },
        { name: 'Lantern gallery' },
        { name: 'Echo alcove' },
        { name: 'Still pool' },
        { name: 'Daylight rise' }
      ]
    },
    {
      id: 'cbt-palace',
      label: '8-Landmark CBT Processing Route',
      name: 'CBT Spatial Route',
      kind: 'imagined',
      stageTag: 'cbt',
      doorSymbol: 'Scale',
      purpose: 'Map the 8 universal cognitive-restructuring principles onto any 8 landmarks in your chosen palace.',
      stops: [
        { name: '1. Plain facts', event: 'What happened? State only observable facts.', meaning: 'Facts steady the mind before stories take over.', action: 'Name one plain observable fact first.' },
        { name: '2. Real feeling', event: 'What feelings arose in my body?', meaning: 'Feelings are honest signals, not flaws.', action: '' },
        { name: '3. Automatic thought', event: 'What quick conclusion did my mind jump to?', meaning: 'A thought can be examined instead of obeyed.', action: '' },
        { name: '4. Evidence for', event: 'What real facts support that thought?', meaning: 'Facing real concerns keeps thinking honest.', action: '' },
        { name: '5. Evidence against', event: 'What real facts limit or contradict it?', meaning: 'One event never defines my whole identity.', action: '' },
        { name: '6. Wider view', event: 'What fairer, wider view fits all the facts?', meaning: 'A wider view holds both honesty and self-respect.', action: '' },
        { name: '7. Present check', event: 'How do I actually feel right now?', meaning: 'I do not have to force instant relief to act well.', action: '' },
        { name: '8. Next agency step', event: 'What small useful action comes next?', meaning: 'Small honest actions build real self-trust.', action: 'Walk Facts → Thought → Wider View → Next Step when spiralling.' }
      ]
    }
  ]);

  const EIGHT_BREATH_PHASES = Object.freeze([
    { id: 'locate', breaths: 'Breaths 1–2', label: 'Arrive & recall moment' },
    { id: 'feel', breaths: 'Breaths 3–4', label: 'Feel then & now' },
    { id: 'bind', breaths: 'Breaths 5–6', label: 'Bind symbol & truth' },
    { id: 'retrieve', breaths: 'Breaths 7–8', label: 'Clear & test recall' }
  ]);

  // Universal, place-agnostic CBT spatial principles (fit any real or imaginary environment)
  const CBT_LOCATIONS = Object.freeze([
    {
      landmark: 'Landmark 1 · Plain facts',
      question: 'What actually happened?',
      symbol: 'Any clear surface holding bare facts only',
      inhale: 'Arrive at landmark one.',
      exhale: 'Place only the plain facts.',
      own: 'Landmark 1: state only what actually happened.'
    },
    {
      landmark: 'Landmark 2 · Real feeling',
      question: 'What emotion is present?',
      symbol: 'A physical sensation or weight resting here',
      inhale: 'Move to landmark two.',
      exhale: 'Name the real feeling here.',
      own: 'Landmark 2: name the emotion without judging it.'
    },
    {
      landmark: 'Landmark 3 · Raw thought',
      question: 'What automatic story appeared?',
      symbol: 'The thought displayed outside yourself',
      inhale: 'Move to landmark three.',
      exhale: 'See the raw thought clearly.',
      own: 'Landmark 3: view the automatic thought as a hypothesis.'
    },
    {
      landmark: 'Landmark 4 · Evidence for',
      question: 'What facts support it?',
      symbol: 'Solid pieces representing real concerns',
      inhale: 'Move to landmark four.',
      exhale: 'Place real facts supporting it.',
      own: 'Landmark 4: list genuine facts supporting the thought.'
    },
    {
      landmark: 'Landmark 5 · Evidence against',
      question: 'What facts contradict or limit it?',
      symbol: 'Light revealing what the harsh story missed',
      inhale: 'Move to landmark five.',
      exhale: 'Place facts that challenge it.',
      own: 'Landmark 5: recall real evidence that limits the claim.'
    },
    {
      landmark: 'Landmark 6 · Wider view',
      question: 'What fairer view fits everything?',
      symbol: 'An open expanse or horizon',
      inhale: 'Move to landmark six.',
      exhale: 'Form a fairer, wider view.',
      own: 'Landmark 6: synthesize one balanced, honest perspective.'
    },
    {
      landmark: 'Landmark 7 · Present check',
      question: 'How do I feel right now?',
      symbol: 'A steady rhythm marking present time',
      inhale: 'Move to landmark seven.',
      exhale: 'Notice how you feel now.',
      own: 'Landmark 7: check your present feeling honestly without forcing.'
    },
    {
      landmark: 'Landmark 8 · Grounded agency',
      question: 'What small useful step follows?',
      symbol: 'A forward path leading back into life',
      inhale: 'Move to landmark eight.',
      exhale: 'Choose one grounded next step.',
      own: 'Landmark 8: commit to one small real-world action.'
    }
  ]);

  function cue(title, inhale, exhale, own, extra) {
    return Object.assign({
      title,
      prompt: inhale,
      inhale,
      exhale,
      own: own || `${inhale} ${exhale}`
    }, extra || {});
  }

  // ---- Stage A: Imagine, Visualize & Hold a Brand-New Palace (12 breaths, 100% universal) ----
  function buildStageA() {
    return [
      {
        id: 'imagine-world',
        title: 'Imagine a brand-new environment',
        prompt: 'Generate a completely new place of any kind and stabilize its atmosphere, light, and ground.',
        detail: 'Your palace can be indoors, outdoors, natural, cosmic, or abstract—only clear sensory atmosphere and path direction matter. (If you prefer warming up with a familiar place first, select Stage D anytime.)',
        example: 'Any imagined world works: a quiet forest trail, sunlit courtyard, cliffside tower, vessel in space, or calm stone sanctuary.',
        cues: [
          cue('Create the place', 'Picture a brand-new place.', 'Let it appear around you.', 'Let a completely new environment take form.', { phase: 'route' }),
          cue('Sense atmosphere', 'Sense its light and air.', 'Feel the ground beneath you.', 'Make the light, air, and surfaces vivid.', { phase: 'route' }),
          cue('Hold scene & start', 'Hold the whole scene steady.', 'Choose where your path starts.', 'Stabilize the scene and mark your starting point.', { phase: 'route' })
        ]
      },
      {
        id: 'sculpt-landmarks',
        title: 'Shape five distinct landmarks',
        prompt: 'Build five unmistakable landmarks in one clear order along your imagined path.',
        detail: 'Give each landmark a distinct form, height, texture, or lighting so no two spots ever blur together.',
        example: 'Keep every landmark boldly different from the last so moving 1 → 5 feels natural.',
        cues: [
          cue('Landmark 1', 'Shape your first landmark.', 'See its clear form.', 'Sculpt Landmark 1 with unmistakable visual form.', { stop: 0, phase: 'route' }),
          cue('Landmark 2', 'Move to your second landmark.', 'Make it clearly different.', 'Give Landmark 2 distinct shape, height, or texture.', { stop: 1, phase: 'route' }),
          cue('Landmark 3', 'Move to your third landmark.', 'Notice its light or height.', 'Establish Landmark 3 cleanly along your path.', { stop: 2, phase: 'route' }),
          cue('Landmark 4', 'Move to your fourth landmark.', 'Keep the path simple.', 'Make Landmark 4 unmistakable along the route.', { stop: 3, phase: 'route' }),
          cue('Landmark 5', 'Move to your fifth landmark.', 'See all five in order.', 'Complete the path and see all five landmarks clearly.', { stop: 4, phase: 'route' })
        ]
      },
      {
        id: 'maintain-palace',
        title: 'Maintain your palace in memory',
        prompt: 'Walk your new palace forward, backward, clear your mind, and re-enter so it stays solid.',
        detail: 'Dropping the image and summoning it back proves your brain can maintain this new palace on demand.',
        example: 'Walk 1 → 5, reverse 5 → 1, feel one real breath, and step cleanly back inside.',
        cues: [
          cue('Walk forward', 'Walk forward, one to five.', 'Keep your new world steady.', 'Walk all five landmarks forward smoothly.', { phase: 'retrieve', concealStops: true }),
          cue('Walk backward', 'Walk back, five to one.', 'Feel the space hold firm.', 'Retrace backward to lock spatial order.', { phase: 'retrieve', concealStops: true }),
          cue('Clear your mind', 'Clear your mind completely.', 'Feel only your real breath.', 'Drop the scene completely for one breath.', { phase: 'retrieve', concealStops: true }),
          cue('Summon it back', 'Step back into your palace.', 'See it return cleanly.', 'Re-enter your imagined world and feel it hold.', { phase: 'retrieve', concealStops: true })
        ]
      }
    ];
  }

  // ---- Stage B: Pure Method of Loci — Bind & Recall Vivid Symbols (9 breaths, 100% universal) ----
  function buildStageB() {
    return [
      {
        id: 'bind-symbols',
        title: 'Place vivid interacting symbols',
        prompt: 'Attach one bold, moving, touching symbol to each landmark in your palace.',
        detail: 'Space locks memory effortlessly when an image physically touches, moves, or sounds inside the landmark.',
        example: 'Any vivid symbol works—exaggerate its movement, weight, texture, or light against the spot.',
        cues: [
          cue('Enter palace', 'Enter your palace.', 'Arrive at landmark one.', 'Step cleanly into your palace at Landmark 1.', { stop: 0, phase: 'route' }),
          cue('Bind landmark 1', 'Place a vivid, moving symbol.', 'Make it touch landmark one.', 'Bind a moving symbol physically onto Landmark 1.', { stop: 0, phase: 'bind' }),
          cue('Bind landmark 2', 'Move to landmark two.', 'Add motion, weight, or sound.', 'Attach a vivid sensory symbol at Landmark 2.', { stop: 1, phase: 'bind' }),
          cue('Bind landmark 3', 'Move to landmark three.', 'Make the symbol bold and clear.', 'Bind a distinct contrasting symbol at Landmark 3.', { stop: 2, phase: 'bind' }),
          cue('Bind landmark 4', 'Move to landmark four.', 'Link image straight to space.', 'Make the symbol interact physically with Landmark 4.', { stop: 3, phase: 'bind' }),
          cue('Bind landmark 5', 'Move to landmark five.', 'Lock the symbol into place.', 'Anchor the final symbol cleanly onto Landmark 5.', { stop: 4, phase: 'bind' })
        ]
      },
      {
        id: 'recall-space',
        title: 'Recall from space alone',
        prompt: 'Walk back through your landmarks and let the space pull each symbol back unaided.',
        detail: 'Immediate retrieval trains your brain to trust spatial memory instead of repeating words.',
        example: 'Simply arrive at each landmark and watch its symbol return on its own.',
        cues: [
          cue('Recall spot 1', 'Return to landmark one.', 'Let its symbol reappear alone.', 'Retrieve Landmark 1 from space alone.', { stop: 0, phase: 'retrieve', concealStops: true }),
          cue('Recall spots 2–3', 'Walk landmarks two and three.', 'Watch each image return.', 'Retrieve Landmarks 2 and 3 unaided.', { stop: 2, phase: 'retrieve', concealStops: true }),
          cue('Recall spots 4–5', 'Walk landmarks four and five.', 'Feel space pull memory back.', 'Retrieve Landmarks 4 and 5 and sense the whole route.', { stop: 4, phase: 'retrieve', concealStops: true })
        ]
      }
    ];
  }

  // ---- Stage C: 8-Breath Emotional Memory & Identity Encoding (10 breaths, 100% universal) ----
  function buildStageC() {
    return [
      {
        id: 'encode-8-breaths',
        title: 'Encode an emotional memory (8 breaths)',
        prompt: 'Inside any palace landmark, encode one real emotional memory across 8 steady breaths.',
        detail: '1–2 Locate & recall · 3–4 Feel then & welcome now without denial · 5–6 Bind symbol & identity truth · 7–8 Clear & test retrieval.',
        example: 'Choose a real moment of agency, self-respect, connection, repair, curiosity, or quiet resilience.',
        cues: [
          cue('Breath 1 · Arrive', 'Enter your palace.', 'Arrive at one chosen landmark.', 'Enter your palace and stand clearly at one landmark.', { stop: 'target', phase: 'locate', breathOf8: 1 }),
          cue('Breath 2 · Real moment', 'Recall one real, meaningful moment.', 'See it plainly as it happened.', 'Bring one specific real memory cleanly to mind.', { stop: 'target', phase: 'locate', breathOf8: 2 }),
          cue('Breath 3 · Feel then', 'Feel what you felt then.', 'Let that emotion come alive.', 'Reconnect honestly with the emotion of that moment.', { stop: 'target', phase: 'feel', breathOf8: 3 }),
          cue('Breath 4 · Feel now', 'Notice what you feel right now.', 'Welcome today’s feeling honestly.', 'Allow whatever emotion is present today without denying it.', { stop: 'target', phase: 'feel', breathOf8: 4 }),
          cue('Breath 5 · Bind symbol', 'Turn the moment into a symbol.', 'Make it touch this landmark.', 'Place a vivid touching symbol onto this landmark.', { stop: 'target', phase: 'bind', breathOf8: 5 }),
          cue('Breath 6 · Identity truth', 'Name what this shows about you.', 'Breathe that truth into place.', 'Link one grounded, revisable truth about who you are.', { stop: 'target', phase: 'bind', breathOf8: 6 }),
          cue('Breath 7 · Clear mind', 'Clear the picture completely.', 'Feel only your real breath.', 'Drop the visualization completely for one breath.', { stop: 'target', phase: 'retrieve', breathOf8: 7 }),
          cue('Breath 8 · Test recall', 'Return to that same landmark.', 'Let symbol and feeling return.', 'Step back to the spot and retrieve memory unaided.', { stop: 'target', phase: 'retrieve', breathOf8: 8 })
        ]
      },
      {
        id: 'turn-into-agency',
        title: 'Turn memory into living agency',
        prompt: 'Connect this encoded truth to one small real-world choice so it shapes thought and action.',
        detail: 'Emotional architecture transforms identity when recalled memories inform real decisions.',
        example: 'When self-doubt or rush appears today, recall this landmark and act from steadiness.',
        cues: [
          cue('Link to action', 'Link this truth to real life.', 'Choose one small action today.', 'Pair this anchor with a concrete choice in daily life.', { stop: 'target', phase: 'action' }),
          cue('Close gently', 'Let the scene settle gently.', 'Carry this steadiness forward.', 'Return to your surroundings carrying wider context.', { stop: 'target', phase: 'action' })
        ]
      }
    ];
  }

  // ---- Stage D: Known Place Warm-Up → Extend into Imagination (8 breaths, 100% universal) ----
  function buildStageD() {
    return [
      {
        id: 'known-to-imagined',
        title: 'Bridge a known place into imagination',
        prompt: 'Start from any real environment you already know, then open its edge into a newly imagined space.',
        detail: 'Great warm-up whenever you want the effortless stability of a known space before crossing into pure imagination.',
        example: 'Begin anywhere familiar, create an opening at its boundary, and let a new space unfold beyond it.',
        cues: [
          cue('Recall known place', 'Recall a place you know.', 'Let it appear effortlessly.', 'Step into any familiar place you remember easily.', { stop: 0, phase: 'route' }),
          cue('Open threshold', 'Walk toward its outer edge.', 'Create an opening there.', 'Approach a boundary and open a clear threshold.', { stop: 1, phase: 'route' }),
          cue('Cross into new space', 'Step beyond what you know.', 'Let an imagined space form.', 'Cross into brand-new imagined territory.', { stop: 2, phase: 'route' }),
          cue('Set 3 new landmarks', 'Sense its air, light, and ground.', 'Set three distinct new landmarks.', 'Establish three unmistakable spots beyond the boundary.', { stop: 3, phase: 'route' })
        ]
      },
      {
        id: 'lock-and-anchor',
        title: 'Connect & test the extended space',
        prompt: 'Walk forward and backward across the boundary, then anchor and recall one meaningful symbol.',
        detail: 'Moving both ways locks familiar and imagined space into one stable palace.',
        example: 'Walk known → imagined, reverse back to start, bind one symbol, clear, and retrieve.',
        cues: [
          cue('Walk forward', 'Walk from known into imagined.', 'Notice each landmark clearly.', 'Walk forward across your threshold cleanly.', { phase: 'retrieve', concealStops: true }),
          cue('Walk backward', 'Walk backward to your start.', 'Feel both worlds connect.', 'Reverse back to solidify the connection.', { phase: 'retrieve', concealStops: true }),
          cue('Anchor symbol', 'Place one meaningful symbol.', 'Let it touch a new landmark.', 'Bind a vivid symbol inside the imagined space.', { stop: 'target', phase: 'bind' }),
          cue('Clear & recall', 'Clear your mind, then return.', 'Watch the symbol reappear.', 'Verify retrieval unaided in the imagined extension.', { stop: 'target', phase: 'retrieve' })
        ]
      }
    ];
  }

  // ---- Stage E: Permanent Hub + Fresh Imaginary Palace Each Session (9 breaths, 100% universal) ----
  function buildStageE() {
    return [
      {
        id: 'entrance-hall',
        title: 'Enter your permanent hub',
        prompt: 'Begin in one steady Entrance Hall or hub holding portals to every palace you build.',
        detail: 'Revisit one older pathway briefly so past growth stays alive, then open a brand-new portal for today.',
        example: 'Your hub can be a hall of doors, a starlit crossroads, a courtyard of arches, or any gathering place you choose.',
        cues: [
          cue('Enter your hub', 'Enter your permanent hub.', 'Sense the paths you keep here.', 'Arrive in your steady Entrance Hall holding all past palaces.', { phase: 'route' }),
          cue('Revisit older path', 'Touch one older pathway.', 'Let a past anchor resurface.', 'Briefly touch a previous palace so nothing gets lost.', { phase: 'retrieve' }),
          cue('Open fresh portal', 'Create one brand-new portal.', 'Mark it with today’s emblem.', 'Place a clear symbol marking today’s new imaginary palace.', { phase: 'route' })
        ]
      },
      {
        id: 'build-fresh-palace',
        title: 'Generate today’s new palace',
        prompt: 'Step through today’s portal and generate a fresh imaginary environment on the breath.',
        detail: 'Generating a new palace each session keeps imagination flexible and prevents memory crowding.',
        example: 'Let three distinct landmarks form cleanly, then walk them forward and backward.',
        cues: [
          cue('Enter fresh world', 'Step into a completely new world.', 'Sense its light, air, and ground.', 'Let today’s unique imaginary environment form effortlessly.', { phase: 'route' }),
          cue('Shape & walk', 'Shape three distinct landmarks.', 'Walk them in one clear order.', 'Establish three unmistakable landmarks along one path.', { stop: 0, phase: 'route' }),
          cue('Lock fresh route', 'Walk backward, three to one.', 'Feel today’s new world hold.', 'Reverse the path so today’s palace stabilizes.', { phase: 'retrieve', concealStops: true })
        ]
      },
      {
        id: 'encode-and-close',
        title: 'Encode emotional truth & close',
        prompt: 'Anchor today’s emotional truth inside your new palace, then return to your permanent hub.',
        detail: 'Seeing today’s emblem back in your hub makes the new palace easy to revisit anytime.',
        example: 'Leave today’s portal clearly marked so your emotional architecture keeps expanding.',
        cues: [
          cue('Bind today’s truth', 'Hold a real emotional truth.', 'Bind its symbol to a landmark.', 'Anchor today’s meaningful feeling and symbol in this palace.', { stop: 'target', phase: 'bind', breathOf8: 5 }),
          cue('Context & openness', 'Notice how this shapes you.', 'Keep present feelings welcome too.', 'Grow identity agency without suppressing novel emotions.', { stop: 'target', phase: 'feel', breathOf8: 4 }),
          cue('Return to hub', 'Step back into your hub.', 'Remember today’s emblem clearly.', 'Step back to your Entrance Hall and note the new portal.', { phase: 'action' })
        ]
      }
    ];
  }

  // ---- Mode 2: Recall & Identity Feedback Loop (10 breaths, 100% universal) ----
  function recallCourse() {
    return [
      {
        id: 'walk-recall',
        title: 'Walk your emotional architecture',
        prompt: 'Revisit your chosen palace and let each landmark bring its stored memory back unaided.',
        detail: 'Recalling real evidence of agency, growth, and self-respect widens consciousness and counters narrow reactive habits.',
        example: 'Move cleanly from landmark to landmark, letting each space pull its feeling and meaning into view.',
        cues: [
          cue('Enter palace', 'Enter your chosen palace.', 'Arrive at landmark one.', 'Step smoothly into the palace you want to recall.', { stop: 0, phase: 'retrieve' }),
          cue('Recall landmark 1', 'Let landmark one speak first.', 'Recall the feeling and truth there.', 'Retrieve your first emotional anchor unaided.', { stop: 0, phase: 'retrieve' }),
          cue('Recall landmark 2', 'Move along to landmark two.', 'Let its stored anchor arise.', 'Allow the second landmark to pull its memory back.', { stop: 1, phase: 'retrieve' }),
          cue('Recall landmark 3', 'Visit landmark three calmly.', 'Feel your past growth clearly.', 'Sense the concrete evidence of your own growth.', { stop: 2, phase: 'retrieve' }),
          cue('Sense whole route', 'Complete the rest of your route.', 'Sense the full architecture.', 'Hold the whole sequence of anchors in quiet awareness.', { stop: 4, phase: 'retrieve' })
        ]
      },
      {
        id: 'identity-loop',
        title: 'Wider context without denial',
        prompt: 'Welcome whatever novel emotion is present right now while letting your architecture widen perspective.',
        detail: 'This feedback loop never forces fake positivity—it gives consciousness wider autobiographical context so you can respond with agency.',
        example: 'Notice both what feels raw right now AND the wider trajectory of who you are becoming.',
        cues: [
          cue('Welcome present', 'Notice what you feel right now.', 'Welcome novel feelings honestly.', 'Meet your present emotional state without suppression.', { phase: 'feel' }),
          cue('Hold wider context', 'Never deny what hurts or shifts.', 'Hold this moment in wider context.', 'See this feeling as one true moment inside a larger life.', { phase: 'bind' }),
          cue('Update identity', 'See who you are becoming.', 'Update any outgrown story.', 'Let your identity construction stay living and honest.', { phase: 'bind' }),
          cue('Claim agency', 'Feel your own quiet agency.', 'Choose one grounded next step.', 'Translate self-awareness into one real action.', { phase: 'action' }),
          cue('Ground in breath', 'Return to your real breath.', 'Carry this context into life.', 'Close calmly with grounded presence.', { phase: 'action' })
        ]
      }
    ];
  }

  // ---- Mode 3: CBT Spatial Method (10 breaths, 100% universal principles) ----
  function cbtPalaceCourse() {
    return [
      {
        id: 'cbt-facts-feelings',
        title: 'Landmarks 1–3 · Facts, Feeling & Thought',
        prompt: 'Use the first three landmarks of any palace to separate bare facts, real feelings, and automatic thoughts.',
        detail: 'Giving each cognitive step its own physical spot slows reactive loops and makes CBT second nature under stress.',
        example: 'Any three landmarks work—assign Spot 1 to plain facts, Spot 2 to real feeling, Spot 3 to raw thought.',
        cues: CBT_LOCATIONS.slice(0, 3).map((loc, i) =>
          cue(loc.landmark, loc.inhale, loc.exhale, loc.own, { stop: i, phase: 'bind' })
        )
      },
      {
        id: 'cbt-evidence-window',
        title: 'Landmarks 4–6 · Evidence & Wider View',
        prompt: 'Use landmarks four through six to test supporting facts, limiting facts, and a fairer wider view.',
        detail: 'Honest counter-evidence grounded in reality transforms thought patterns far more reliably than forced optimism.',
        example: 'Spot 4 holds facts supporting the worry, Spot 5 holds facts limiting it, Spot 6 holds the balanced whole.',
        cues: CBT_LOCATIONS.slice(3, 6).map((loc, idx) => {
          const i = idx + 3;
          return cue(loc.landmark, loc.inhale, loc.exhale, loc.own, { stop: i, phase: 'bind' });
        })
      },
      {
        id: 'cbt-clock-exit',
        title: 'Landmarks 7–8 · Check, Repair & Act',
        prompt: 'Check how you honestly feel now, choose one useful next step, and encode repair without harshness.',
        detail: 'You do not have to erase a difficult feeling before taking a wise, self-respecting step.',
        example: 'Spot 7 checks present reality honestly; Spot 8 commits to one small concrete action.',
        cues: [
          ...CBT_LOCATIONS.slice(6, 8).map((loc, idx) => {
            const i = idx + 6;
            return cue(loc.landmark, loc.inhale, loc.exhale, loc.own, { stop: i, phase: 'action' });
          }),
          cue('Honest repair', 'Hold mistakes without harshness.', 'Choose repair and self-respect.', 'Practice grounded accountability without shame.', { phase: 'action' }),
          cue('Lock CBT method', 'Glance across all eight spots.', 'Feel this thinking tool stick.', 'Lock all eight cognitive steps into spatial memory.', { phase: 'retrieve' })
        ]
      }
    ];
  }

  // ---- Mode 4: Vipassana Observation Interval (8 breaths, 100% universal) ----
  function vipassanaCourse() {
    return [
      {
        id: 'release-imagery',
        title: 'Dissolve all imagined spaces',
        prompt: 'Let every memory palace fade completely so awareness returns to direct reality.',
        detail: 'Constructing a palace and observing raw present experience are complementary skills—letting imagery go prevents emotional bypassing.',
        example: 'Drop every picture and feel only the natural rhythm of breath.',
        cues: [
          cue('Release imagery', 'Let every imagined place fade.', 'Drop all mental pictures.', 'Switch out of visualization completely.', { phase: 'observe' }),
          cue('Natural breath', 'Feel breath entering naturally.', 'Feel breath leaving naturally.', 'Observe the real breath without controlling it.', { phase: 'observe' })
        ]
      },
      {
        id: 'direct-sensation',
        title: 'Observe raw sensation & emotion',
        prompt: 'Scan bodily sensation and welcome novel emotions with calm equanimity—never denying what is here.',
        detail: 'Watching sensations arise, shift, and pass builds deep emotional clarity and resilience.',
        example: 'Notice warmth, tightness, pressure, or ease anywhere in the body without fighting it.',
        cues: [
          cue('Scan body', 'Scan your body gently.', 'Notice tension, warmth, or weight.', 'Observe physical sensation directly.', { phase: 'observe' }),
          cue('Allow as-is', 'Feel sensation without fixing it.', 'Let it exist just as it is.', 'Meet bodily experience without resistance.', { phase: 'observe' }),
          cue('Welcome novel emotion', 'Welcome whatever emotion is here.', 'Even if raw or unfamiliar.', 'Allow novel emotions honestly without denial.', { phase: 'observe' }),
          cue('Watch change', 'Watch sensation rise and shift.', 'Notice nothing stays frozen.', 'Observe impermanence with steady equanimity.', { phase: 'observe' })
        ]
      },
      {
        id: 'integrate-reality',
        title: 'Let present reality update you',
        prompt: 'Sense what is actually present right now and let honest reality keep your palace grounded.',
        detail: 'Your emotional architecture serves living truth—present experience continually refines and matures self-awareness.',
        example: 'Ask plainly what is actually true now and bring that clear awareness back.',
        cues: [
          cue('Honest presence', 'Sense what is actually present now.', 'Listen honestly to reality.', 'Check what is truly happening in this moment.', { phase: 'observe' }),
          cue('Integrate & return', 'Let truth update your palace.', 'Return with clear awareness.', 'Close grounded in real-world clarity.', { phase: 'observe' })
        ]
      }
    ];
  }

  function getCourse(options) {
    const cfg = options || {};
    const modeId = MODES.some(m => m.id === cfg.mode) ? cfg.mode : 'build';
    const stageId = STAGES.some(s => s.id === cfg.stage) ? cfg.stage : 'A';

    if (modeId === 'recall') return recallCourse();
    if (modeId === 'reflect') return cbtPalaceCourse();
    if (modeId === 'observe') return vipassanaCourse();
    if (stageId === 'B') return buildStageB();
    if (stageId === 'C') return buildStageC();
    if (stageId === 'D') return buildStageD();
    if (stageId === 'E') return buildStageE();
    return buildStageA();
  }

  // Flatten a course into exact 1-breath-per-cue timeline slots
  function flattenCourse(course) {
    const list = [];
    const steps = Array.isArray(course) ? course : [];
    steps.forEach((step, stepIndex) => {
      const cues = Array.isArray(step.cues) && step.cues.length
        ? step.cues
        : [{ title: step.title, prompt: step.prompt, inhale: step.prompt, exhale: step.prompt, own: step.prompt }];
      cues.forEach((c, cueIndex) => {
        list.push({
          globalIndex: list.length,
          stepIndex,
          totalSteps: steps.length,
          cueIndex,
          stepCueCount: cues.length,
          step,
          cue: c
        });
      });
    });
    return list;
  }

  // Exact breath-cycle resolver: 1 cue per `cuePace` complete breaths.
  function resolveBreathFrame(course, breathCycleIndex, cuePace) {
    const slots = flattenCourse(course);
    if (!slots.length) return null;
    const pace = Math.max(1, Math.min(3, Math.floor(Number(cuePace) || 1)));
    const totalBreaths = slots.length * pace;
    const rawBreath = Math.max(0, Math.floor(Number(breathCycleIndex) || 0));
    const slotIndex = Math.min(slots.length - 1, Math.floor(rawBreath / pace));
    const slot = slots[slotIndex];
    const done = rawBreath >= totalBreaths;
    return {
      slotIndex,
      totalSlots: slots.length,
      breathNumber: Math.min(totalBreaths, rawBreath + 1),
      totalBreaths,
      stepIndex: slot.stepIndex,
      totalSteps: slot.totalSteps,
      cueIndex: slot.cueIndex,
      stepCueCount: slot.stepCueCount,
      step: slot.step,
      cue: slot.cue,
      done
    };
  }

  // Natural next stage progression for seamless automatic stage-to-stage flow
  function nextStageInPath(mode, stage) {
    if (mode === 'build') {
      const order = ['A', 'B', 'C', 'D', 'E'];
      const idx = order.indexOf(stage);
      if (idx >= 0 && idx < order.length - 1) {
        return { mode: 'build', stage: order[idx + 1] };
      }
      return { mode: 'recall', stage: 'E' };
    }
    if (mode === 'recall') return { mode: 'reflect', stage: stage || 'E' };
    if (mode === 'reflect') return { mode: 'observe', stage: stage || 'E' };
    return null;
  }

  return Object.freeze({
    STAGES,
    MODES,
    IDENTITY_AREAS,
    STAGE_A_DRILL_OBJECTS,
    PALACE_PRESETS,
    EIGHT_BREATH_PHASES,
    CBT_LOCATIONS,
    getCourse,
    flattenCourse,
    resolveBreathFrame,
    nextStageInPath
  });
});
