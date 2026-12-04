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
      shortLabel: 'A · Known Place',
      title: 'Start with a Known Place',
      summary: 'Choose any place you already know, mark 5 distinct landmarks in order, bind vivid interacting symbols, and recall from space alone.',
      routeKind: 'familiar',
      recommendedMinutes: 3
    },
    {
      id: 'B',
      code: 'Stage B',
      shortLabel: 'B · Extend into Imagination',
      title: 'Extend a Known Place into Imagination',
      summary: 'Begin in a familiar environment, open a threshold at its edge, step into an imagined continuation, and lock both sides together.',
      routeKind: 'extend',
      recommendedMinutes: 2
    },
    {
      id: 'C',
      code: 'Stage C',
      shortLabel: 'C · Imaginary Palace',
      title: 'Create an Imaginary Palace from Scratch',
      summary: 'Generate a completely new environment of any kind, shape 5 distinct landmarks in clear order, and walk it forward and backward until it holds.',
      routeKind: 'imagined',
      recommendedMinutes: 2
    },
    {
      id: 'D',
      code: 'Stage D',
      shortLabel: 'D · 8-Breath Emotion',
      title: 'Encode Emotional Memory & Identity (8 Breaths)',
      summary: 'Inside any known or imaginary palace, encode one real emotional memory across 8 breaths: locate, feel then and now without denial, bind symbol and identity truth, then test recall.',
      routeKind: 'imagined',
      recommendedMinutes: 2
    },
    {
      id: 'E',
      code: 'Stage E',
      shortLabel: 'E · New Palace Each Time',
      title: 'Permanent Hub + Fresh Palace Each Session',
      summary: 'Enter one permanent hub, touch an older pathway, open a new emblem-marked portal into a freshly imagined world, and anchor today’s emotional truth.',
      routeKind: 'imagined',
      recommendedMinutes: 2
    }
  ]);

  const MODES = Object.freeze([
    {
      id: 'build',
      number: '01',
      label: 'Learn & Build (A–E)',
      description: 'Master Method of Loci from known places to freshly generated imaginary palaces and breath-synced emotional memory encoding.'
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
      description: 'Map 8 universal cognitive-restructuring steps onto any 8 landmarks in your palace: facts, feelings, thoughts, evidence, wider view, and action.'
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
    { object: 'Weight or sound', shortAction: 'Give the image weight or sound.', recallAsk: 'Notice what arises there.', action: 'Add a sensory detail like heft, resonance, or texture.' },
    { object: 'Scale & contrast', shortAction: 'Exaggerate size, color, or motion.', recallAsk: 'Let space pull memory back.', action: 'Make the symbol boldly distinct from its surroundings.' },
    { object: 'Clean anchor', shortAction: 'Lock the image into place.', recallAsk: 'See the whole route clearly.', action: 'Let the landmark itself hold the symbol effortlessly.' }
  ]);

  // Optional palace templates (first is an open, place-agnostic starter; others are optional examples)
  const PALACE_PRESETS = Object.freeze([
    {
      id: 'open-palace',
      label: 'Blank 5-Landmark Palace (Any Place)',
      name: 'My First Palace',
      kind: 'familiar',
      stageTag: 'A',
      doorSymbol: 'Key',
      purpose: 'Use any known place or imagined world—rename each landmark to match what you picture.',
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
      label: 'Example · Known Place + Imagined Annex (Stage B)',
      name: 'Known & Imagined Annex',
      kind: 'extend',
      stageTag: 'B',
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
      stageTag: 'C',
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
      stageTag: 'C',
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

  // ---- Stage A: Start with a Known Place (14 breaths, 100% universal) ----
  function buildStageA() {
    return [
      {
        id: 'summon-known',
        title: 'Choose and enter a known place',
        prompt: 'Start with any real environment you know effortlessly before inventing new worlds.',
        detail: 'Known spatial memory already exists in your brain—pick a home, street, park, or trail and sense five distinct landmarks along one natural path.',
        example: 'Any familiar place works: a street walk, a room, a park path, or a workplace.',
        cues: [
          cue('Choose a known place', 'Choose a place you know well.', 'Let that space appear around you.', 'Pick any familiar place and let it come into view.', { phase: 'route' }),
          cue('Sense ground & light', 'Sense the ground and light.', 'Choose where your path begins.', 'Feel the scale, surfaces, and starting point of this space.', { phase: 'route' }),
          cue('Pick 5 landmarks', 'Pick five clear landmarks ahead.', 'Keep them in one simple order.', 'Choose five distinct spots along one natural direction.', { phase: 'route' }),
          cue('Walk empty path', 'Step through your five landmarks.', 'Feel the route hold together.', 'Move through all five spots cleanly from start to finish.', { phase: 'route' })
        ]
      },
      {
        id: 'bind-symbols',
        title: 'Anchor vivid interacting symbols',
        prompt: 'Attach one memorable symbol to each landmark using motion, contact, scale, or sound.',
        detail: 'Space locks memory best when an image physically touches or transforms the landmark instead of floating passively nearby.',
        example: 'Pick any striking object or symbol you like—make it move, glow, chime, or lean against the landmark.',
        cues: STAGE_A_DRILL_OBJECTS.map((principle, i) =>
          cue(
            `Anchor landmark ${i + 1}`,
            i === 0 ? 'Arrive at landmark one.' : `Move to landmark ${['one', 'two', 'three', 'four', 'five'][i]}.`,
            principle.shortAction,
            `At landmark ${i + 1}: ${principle.shortAction}`,
            { stop: i, phase: 'bind' }
          )
        )
      },
      {
        id: 'recall-space',
        title: 'Recall from space alone',
        prompt: 'Revisit each landmark cleanly and let the space pull its symbol back up.',
        detail: 'Immediate retrieval trains your brain to trust spatial cues instead of verbal repetition.',
        example: 'Simply step back to each spot and wait half a breath for the symbol to reappear.',
        cues: STAGE_A_DRILL_OBJECTS.map((principle, i) =>
          cue(
            `Recall landmark ${i + 1}`,
            i === 0 ? 'Return to landmark one.' : `Move to landmark ${['one', 'two', 'three', 'four', 'five'][i]}.`,
            principle.recallAsk,
            `At landmark ${i + 1}: ${principle.recallAsk}`,
            { stop: i, phase: 'retrieve', concealStops: true }
          )
        )
      }
    ];
  }

  // ---- Stage B: Extend a Known Place into Imagination (10 breaths, 100% universal) ----
  function buildStageB() {
    return [
      {
        id: 'open-threshold',
        title: 'Cross from known into imagined',
        prompt: 'Use a familiar place as a launchpad, then open an edge into a newly imagined space.',
        detail: 'Extending a known environment bridges effortlessly from recalling real places to inventing entirely new ones.',
        example: 'Step through a boundary, archway, path, or horizon into any new space your mind invents.',
        cues: [
          cue('Enter known place', 'Enter a place you know.', 'Move toward its outer edge.', 'Begin in your familiar space and approach its boundary.', { stop: 0, phase: 'route' }),
          cue('Open a threshold', 'Create an opening there.', 'Step beyond what you know.', 'Open any boundary into brand-new imagined territory.', { stop: 1, phase: 'route' }),
          cue('Form new space', 'Let an imagined space form.', 'Sense its air, light, and ground.', 'Allow any landscape, structure, or atmosphere to emerge.', { stop: 2, phase: 'route' }),
          cue('Set 3 new landmarks', 'Choose three distinct new landmarks.', 'Set them in one clear path.', 'Mark three unmistakable spots in your imagined continuation.', { stop: 3, phase: 'route' })
        ]
      },
      {
        id: 'solidify-extension',
        title: 'Lock known and imagined together',
        prompt: 'Walk the combined route forward and backward so the boundary feels solid.',
        detail: 'Reversing direction turns a fleeting daydream into stable spatial architecture.',
        example: 'Move smoothly from known space across the threshold, then retrace your steps back.',
        cues: [
          cue('Walk forward', 'Walk from known into imagined.', 'Notice each landmark clearly.', 'Move forward across the threshold through your new landmarks.', { phase: 'retrieve', concealStops: true }),
          cue('Walk backward', 'Turn and walk back again.', 'Feel the boundary connect cleanly.', 'Retrace from the final imagined landmark back to your known start.', { phase: 'retrieve', concealStops: true }),
          cue('Sense stability', 'Look across your extended world.', 'Notice how stable it feels.', 'Register the whole connected space as one coherent map.', { phase: 'route' })
        ]
      },
      {
        id: 'anchor-extension',
        title: 'Test one symbol in imagined space',
        prompt: 'Anchor one vivid symbol inside the newly imagined area and verify recall.',
        detail: 'Confirming recall proves an invented environment holds memories just as reliably as a real one.',
        example: 'Place one meaningful emblem at any new landmark, clear the picture, and return.',
        cues: [
          cue('Place symbol', 'Step into your new space.', 'Place one meaningful symbol there.', 'Bind one vivid symbol to a new imagined landmark.', { stop: 'target', phase: 'bind' }),
          cue('Clear imagery', 'Clear your mind completely.', 'Feel your real breath here.', 'Drop the scene for one full breath.', { phase: 'retrieve' }),
          cue('Verify recall', 'Return to that new landmark.', 'Let the symbol reappear.', 'Step back in and retrieve the symbol unaided.', { stop: 'target', phase: 'retrieve' })
        ]
      }
    ];
  }

  // ---- Stage C: Create a Wholly Imaginary Palace from Scratch (11 breaths, 100% universal) ----
  function buildStageC() {
    return [
      {
        id: 'generate-world',
        title: 'Generate a new imaginary world',
        prompt: 'Create a completely original environment of any style, scale, or setting from scratch.',
        detail: 'It can be indoors, outdoors, ancient, futuristic, natural, or abstract—only clear sensory contrast and path order matter.',
        example: 'A quiet forest trail, a cliffside observatory, a sunlit courtyard, a vessel in space, or an underground sanctuary.',
        cues: [
          cue('Choose mood & world', 'Choose a mood for your palace.', 'Let a brand-new world appear.', 'Let an original environment take shape around a chosen feeling.', { phase: 'route' }),
          cue('Sense light & ground', 'Sense its light, scale, and air.', 'Feel the path beneath you.', 'Ground your senses inside the invented environment.', { phase: 'route' }),
          cue('Set starting point', 'Mark where your journey starts.', 'Make the entry unmistakable.', 'Establish a clear point of arrival for every future visit.', { phase: 'route' })
        ]
      },
      {
        id: 'sculpt-landmarks',
        title: 'Sculpt five distinct landmarks',
        prompt: 'Shape five unmistakable landmarks along one natural direction of movement.',
        detail: 'Contrast height, light, texture, and shape so no two landmarks ever blur together.',
        example: 'Make each spot clearly distinct in form and atmosphere—never five identical spaces.',
        cues: [
          cue('Landmark 1', 'Shape your first landmark.', 'Give it bold form and texture.', 'Sculpt Landmark 1 with unmistakable visual contrast.', { stop: 0, phase: 'route' }),
          cue('Landmark 2', 'Move onward to landmark two.', 'Make it clearly different.', 'Give Landmark 2 a distinct shape, light, or height.', { stop: 1, phase: 'route' }),
          cue('Landmark 3', 'Continue to landmark three.', 'Notice its height and light.', 'Establish Landmark 3 cleanly along your path.', { stop: 2, phase: 'route' }),
          cue('Landmark 4', 'Turn toward landmark four.', 'Keep the path unmistakable.', 'Give Landmark 4 its own clear identity.', { stop: 3, phase: 'route' }),
          cue('Landmark 5', 'Reach your fifth landmark.', 'Pause and take in its view.', 'Complete the path with a memorable final vantage point.', { stop: 4, phase: 'route' })
        ]
      },
      {
        id: 'lock-imaginary',
        title: 'Lock the imaginary palace',
        prompt: 'Walk your newly created world forward, backward, and after clearing your mind.',
        detail: 'Testing the empty palace right away stabilizes it as permanent mental architecture.',
        example: 'Walk 1 → 5, then 5 → 1, break focus briefly, and re-enter cleanly.',
        cues: [
          cue('Forward pass', 'Jump back to landmark one.', 'Walk one through five cleanly.', 'Walk your invented palace forward without hesitation.', { phase: 'retrieve', concealStops: true }),
          cue('Backward pass', 'Reverse from five back to one.', 'Feel your invented world hold.', 'Walk backward to cement spatial relationships.', { phase: 'retrieve', concealStops: true }),
          cue('Re-enter fresh', 'Look away, then step back in.', 'Your imaginary palace is real.', 'Clear the picture and confirm you can re-enter effortlessly.', { phase: 'retrieve', concealStops: true })
        ]
      }
    ];
  }

  // ---- Stage D: 8-Breath Emotional Memory & Identity Encoding (10 breaths, 100% universal) ----
  function buildStageD() {
    return [
      {
        id: 'encode-8-breaths',
        title: 'Encode an emotional memory (8 breaths)',
        prompt: 'Inside any known or imaginary palace, encode one real emotional memory across 8 steady breaths.',
        detail: '1–2 Locate & recall · 3–4 Feel then & welcome now without denial · 5–6 Bind symbol & identity truth · 7–8 Clear & test retrieval.',
        example: 'Choose a real moment of agency, self-respect, connection, repair, curiosity, or quiet resilience.',
        cues: [
          cue('Breath 1 · Arrive', 'Enter your palace.', 'Arrive at one chosen landmark.', 'Enter any known or imagined palace and stand at one landmark.', { stop: 'target', phase: 'locate', breathOf8: 1 }),
          cue('Breath 2 · Real moment', 'Recall one real, meaningful moment.', 'See it simply as it happened.', 'Bring one specific real memory cleanly to mind.', { stop: 'target', phase: 'locate', breathOf8: 2 }),
          cue('Breath 3 · Feel then', 'Feel what you felt then.', 'Let that emotion come alive.', 'Reconnect honestly with the emotion of that moment.', { stop: 'target', phase: 'feel', breathOf8: 3 }),
          cue('Breath 4 · Feel now', 'Notice what you feel right now.', 'Allow today’s feeling honestly.', 'Welcome whatever emotion is present today without denying it.', { stop: 'target', phase: 'feel', breathOf8: 4 }),
          cue('Breath 5 · Bind symbol', 'Turn the moment into a symbol.', 'Make it interact with the spot.', 'Place a vivid touching symbol onto this landmark.', { stop: 'target', phase: 'bind', breathOf8: 5 }),
          cue('Breath 6 · Identity truth', 'Name what this proves about you.', 'Breathe that identity truth in.', 'Link one grounded, revisable truth about who you are.', { stop: 'target', phase: 'bind', breathOf8: 6 }),
          cue('Breath 7 · Clear mind', 'Look away and clear the image.', 'Feel only your real breath.', 'Drop the visualization completely for one breath.', { stop: 'target', phase: 'retrieve', breathOf8: 7 }),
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

  // ---- Stage E: Permanent Hub + Fresh Imaginary Palace Each Session (10 breaths, 100% universal) ----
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
          cue('Landmarks 1 & 2', 'Shape landmark one clearly.', 'Move onward to landmark two.', 'Establish two unmistakable landmarks in clear order.', { stop: 0, phase: 'route' }),
          cue('Landmark 3 & walk', 'Shape landmark three clearly.', 'Walk all three in clear order.', 'Complete the fresh path and walk it smoothly.', { stop: 2, phase: 'route' }),
          cue('Lock fresh route', 'Walk backward from three to one.', 'Feel today’s new world hold.', 'Reverse the path so today’s palace stabilizes.', { phase: 'retrieve', concealStops: true })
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
          cue('Context & openness', 'Notice how this shapes who you are.', 'Keep present feelings welcome too.', 'Grow identity agency without suppressing novel emotions.', { stop: 'target', phase: 'feel', breathOf8: 4 }),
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
        detail: 'Constructing a palace and observing raw present experience are complementary skills—letting imagery go prevents spiritual or emotional bypassing.',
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

  // Natural next stage progression for seamless auto-advance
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
