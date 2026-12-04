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
      shortLabel: 'A · Known Place + Objects',
      title: 'Known Place + Interacting Objects',
      summary: 'Walk 5 spots you already know, place 5 vivid objects on them, then test your memory from the spots alone.',
      routeKind: 'familiar',
      recommendedMinutes: 3
    },
    {
      id: 'B',
      code: 'Stage B',
      shortLabel: 'B · 8-Breath Memory',
      title: 'Save 1 Emotional Memory (8 Breaths)',
      summary: 'Walk to one spot and encode one real memory in 8 breaths: locate, feel then and now, bind a symbol and meaning, then test recall.',
      routeKind: 'familiar',
      recommendedMinutes: 3
    },
    {
      id: 'C',
      code: 'Stage C',
      shortLabel: 'C · Extend a Place',
      title: 'Extend a Known Place into an Annex',
      summary: 'Start in a familiar room, push open a window or door into an imagined garden, and place a memory there.',
      routeKind: 'extend',
      recommendedMinutes: 3
    },
    {
      id: 'D',
      code: 'Stage D',
      shortLabel: 'D · Imaginary Palace',
      title: 'Build a New Imaginary Palace',
      summary: 'Invent a brand-new place with 5 clear landmarks, walk it forward and backward, then save one real memory inside.',
      routeKind: 'imagined',
      recommendedMinutes: 3
    },
    {
      id: 'E',
      code: 'Stage E',
      shortLabel: 'E · Entrance Hall + New Palace',
      title: 'Entrance Hall + Fresh Palace Each Time',
      summary: 'Start in your permanent Entrance Hall, peek into one older door, then open a brand-new door for today’s imaginary palace.',
      routeKind: 'imagined',
      recommendedMinutes: 3
    }
  ]);

  const MODES = Object.freeze([
    {
      id: 'build',
      number: '01',
      label: 'Learn & Build (A–E)',
      description: 'Learn Method of Loci step by step from a known room to fresh imaginary palaces with emotional memories.'
    },
    {
      id: 'recall',
      number: '02',
      label: 'Recall & Identity',
      description: 'Walk your palace from memory to bring wider context to this moment without denying what you feel now.'
    },
    {
      id: 'reflect',
      number: '03',
      label: 'CBT 8-Stop Palace',
      description: 'Walk 8 spatial stops (Entrance to Exit) to separate facts, feelings, automatic thoughts, evidence, and next action.'
    },
    {
      id: 'observe',
      number: '04',
      label: 'Vipassana Interval',
      description: 'Drop all imagined rooms to feel your real breath and body right now so reality can update your palace.'
    }
  ]);

  const IDENTITY_AREAS = Object.freeze([
    { id: 'agency', label: 'Agency', hint: 'A moment you followed through or solved something.' },
    { id: 'connection', label: 'Connection', hint: 'A moment you felt understood or cared for someone.' },
    { id: 'self-respect', label: 'Self-respect', hint: 'A moment you kept a boundary or acted by your values.' },
    { id: 'repair', label: 'Repair', hint: 'A moment you owned a mistake and recovered.' },
    { id: 'curiosity', label: 'Curiosity', hint: 'A moment you stayed open and learned.' },
    { id: 'enjoyment', label: 'Enjoyment & care', hint: 'A simple moment of calm, joy, or care.' },
    { id: 'cbt', label: 'CBT thought-record', hint: 'A spatial step from the 8-stop CBT palace.' },
    { id: 'drill', label: 'Stage A object drill', hint: 'A vivid interacting object from Stage A.' }
  ]);

  const STAGE_A_DRILL_OBJECTS = Object.freeze([
    { object: 'Yellow lemon', shortAction: 'Wedge a yellow lemon under it.', recallAsk: 'What fruit wedges this spot?', action: 'A bright yellow lemon wedging the front door open' },
    { object: 'Wooden boat', shortAction: 'Rock a small boat on it.', recallAsk: 'What is rocking on this spot?', action: 'A small wooden boat rocking across the shoe rack' },
    { object: 'Brass bell', shortAction: 'Hang a ringing bell over it.', recallAsk: 'What is hanging over this spot?', action: 'A heavy brass bell hanging and chiming above the armchair' },
    { object: 'White feather', shortAction: 'Sweep a white feather across it.', recallAsk: 'What is sweeping across this spot?', action: 'A large white feather sweeping cleanly across the table' },
    { object: 'Lit candle', shortAction: 'Light a warm candle on it.', recallAsk: 'What is glowing on this spot?', action: 'A warm lit candle standing on the windowsill' }
  ]);

  const PALACE_PRESETS = Object.freeze([
    {
      id: 'familiar-5',
      label: 'Familiar Room (Stage A · 5 stops)',
      name: 'My Familiar Route',
      kind: 'familiar',
      stageTag: 'A',
      doorSymbol: 'Key',
      purpose: '5 familiar stops for mastering Method of Loci on the breath.',
      stops: [
        { name: 'Front door', cue: 'A bright yellow lemon wedging the front door open', event: 'Stage A object 1: Yellow lemon', meaning: 'Vivid physical contact makes recall effortless.', action: 'Walk stops 1 to 5 mentally once later today.' },
        { name: 'Shoe rack', cue: 'A small wooden boat rocking across the shoe rack', event: 'Stage A object 2: Small wooden boat', meaning: 'Motion makes an image stick fast.', action: '' },
        { name: 'Armchair', cue: 'A heavy brass bell hanging and chiming above the armchair', event: 'Stage A object 3: Brass bell', meaning: 'Sound and weight strengthen the memory hook.', action: '' },
        { name: 'Table', cue: 'A large white feather sweeping cleanly across the table', event: 'Stage A object 4: White feather', meaning: 'Clear texture makes a landmark vivid.', action: '' },
        { name: 'Window', cue: 'A warm lit candle standing on the windowsill', event: 'Stage A object 5: Lit candle', meaning: 'Light and warmth anchor the final stop.', action: '' }
      ]
    },
    {
      id: 'extended-garden',
      label: 'Extended Place · Room + Garden (Stage C)',
      name: 'Room & Imaginary Garden',
      kind: 'extend',
      stageTag: 'C',
      doorSymbol: 'Arch',
      purpose: 'Push through a familiar window into an invented garden annex.',
      stops: [
        { name: 'Front door' },
        { name: 'Table' },
        { name: 'Window' },
        { name: 'Garden gate' },
        { name: 'Stone bench' },
        { name: 'Stone fountain' }
      ]
    },
    {
      id: 'coastal-observatory',
      label: 'Imaginary · Coastal Observatory (Stage D/E)',
      name: 'Coastal Observatory',
      kind: 'imagined',
      stageTag: 'D',
      doorSymbol: 'Compass',
      purpose: 'Wholly imaginary cliffside palace with 5 clear vertical stops.',
      stops: [
        { name: 'Iron cliff gate' },
        { name: 'Spiral stairs' },
        { name: 'Round map table' },
        { name: 'Telescope dome' },
        { name: 'Sea balcony' }
      ]
    },
    {
      id: 'woodland-house',
      label: 'Imaginary · Woodland House (Stage D/E)',
      name: 'Woodland House',
      kind: 'imagined',
      stageTag: 'D',
      doorSymbol: 'Leaf',
      purpose: 'Quiet timber house in tall pines for emotional memories.',
      stops: [
        { name: 'Cedar porch' },
        { name: 'Stone fireplace' },
        { name: 'Oak workbench' },
        { name: 'Loft skylight' },
        { name: 'Stream bridge' }
      ]
    },
    {
      id: 'underground-library',
      label: 'Imaginary · Underground Library (Stage D/E)',
      name: 'Underground Library',
      kind: 'imagined',
      stageTag: 'D',
      doorSymbol: 'Lamp',
      purpose: 'Quiet stone archive below ground for agency and repair memories.',
      stops: [
        { name: 'Stone doorway' },
        { name: 'Lantern desk' },
        { name: 'Oak alcove' },
        { name: 'Quiet fountain' },
        { name: 'Daylight stairs' }
      ]
    },
    {
      id: 'cbt-palace',
      label: '8-Stop CBT Thought-Record Palace',
      name: 'CBT Thought-Record Palace',
      kind: 'familiar',
      stageTag: 'cbt',
      doorSymbol: 'Scale',
      purpose: 'Walk 8 spatial stops to check facts, feelings, thoughts, evidence, and next action.',
      stops: [
        { name: '1. Entrance', cue: 'A plain slate board bolted beside the entrance', event: 'What happened? State only observable facts.', meaning: 'Facts calm the mind before stories take over.', action: 'Pause at the Entrance and name one plain fact first.' },
        { name: '2. Bench', cue: 'A heavy wool blanket resting on the bench', event: 'What feelings arose in my body?', meaning: 'Feelings are honest signals, not mistakes.', action: '' },
        { name: '3. Mirror', cue: 'One chalk sentence written across the mirror', event: 'What automatic thought did I conclude?', meaning: 'A thought on glass can be tested instead of obeyed.', action: '' },
        { name: '4. First shelf', cue: 'Solid wooden blocks stacked on the first shelf', event: 'What real evidence supports that thought?', meaning: 'Facing real concerns keeps thinking honest.', action: '' },
        { name: '5. Second shelf', cue: 'A bright lantern lighting books on the second shelf', event: 'What real evidence limits or challenges it?', meaning: 'One event never defines my whole self.', action: '' },
        { name: '6. Window', cue: 'Wide shutters thrown open to the whole sky', event: 'What fair, balanced view fits all facts?', meaning: 'A wider view holds both honesty and self-respect.', action: '' },
        { name: '7. Clock', cue: 'A slow brass clock ticking steadily on the wall', event: 'How do I feel right now?', meaning: 'I do not have to force instant relief to act well.', action: '' },
        { name: '8. Exit', cue: 'Walking boots lined up neatly by the exit door', event: 'What small useful action comes next?', meaning: 'Small real actions build genuine self-trust.', action: 'When harsh self-talk hits, walk Entrance → Mirror → Window → Exit.' }
      ]
    }
  ]);

  const EIGHT_BREATH_PHASES = Object.freeze([
    { id: 'locate', breaths: 'Breaths 1–2', label: 'Locate spot & event' },
    { id: 'feel', breaths: 'Breaths 3–4', label: 'Feel then & now' },
    { id: 'bind', breaths: 'Breaths 5–6', label: 'Bind symbol & meaning' },
    { id: 'retrieve', breaths: 'Breaths 7–8', label: 'Look away & test' }
  ]);

  const CBT_LOCATIONS = Object.freeze([
    {
      landmark: 'Entrance',
      question: 'What happened?',
      symbol: 'A plain slate board by the door',
      inhale: 'Stand at the Entrance slate.',
      exhale: 'Name only what actually happened.',
      own: 'At the Entrance: state only the plain facts.'
    },
    {
      landmark: 'Bench',
      question: 'What feelings arose?',
      symbol: 'A warm blanket on the bench',
      inhale: 'Sit down on the Bench.',
      exhale: 'Name the feeling in your body.',
      own: 'At the Bench: name the real feeling present.'
    },
    {
      landmark: 'Mirror',
      question: 'What did I conclude?',
      symbol: 'A chalk sentence on the mirror',
      inhale: 'Look at the Mirror glass.',
      exhale: 'See your thought as a guess.',
      own: 'At the Mirror: inspect the automatic conclusion.'
    },
    {
      landmark: 'First shelf',
      question: 'What supports that thought?',
      symbol: 'Wooden blocks on the first shelf',
      inhale: 'Look at the First shelf.',
      exhale: 'What real facts support it?',
      own: 'At the First shelf: list real supporting facts.'
    },
    {
      landmark: 'Second shelf',
      question: 'What limits that thought?',
      symbol: 'A lantern on the second shelf',
      inhale: 'Light the Second shelf.',
      exhale: 'What facts challenge or limit it?',
      own: 'At the Second shelf: recall facts that limit the claim.'
    },
    {
      landmark: 'Window',
      question: 'What balanced view fits?',
      symbol: 'Wide open window shutters',
      inhale: 'Throw the Window wide open.',
      exhale: 'See the fair, balanced picture.',
      own: 'At the Window: form one balanced interpretation.'
    },
    {
      landmark: 'Clock',
      question: 'How do I feel now?',
      symbol: 'A steady brass wall clock',
      inhale: 'Look at the slow Clock.',
      exhale: 'Notice how you feel right now.',
      own: 'At the Clock: check your feeling honestly, without forcing.'
    },
    {
      landmark: 'Exit',
      question: 'What useful step follows?',
      symbol: 'Walking boots by the exit',
      inhale: 'Step to the Exit boots.',
      exhale: 'Pick one small useful action.',
      own: 'At the Exit: choose one concrete next step.'
    }
  ]);

  function shortName(name, fallback) {
    const raw = (name || fallback || 'this spot').trim();
    return raw.replace(/^\d+\.\s*/, '').replace(/\s*\(.*?\)\s*/g, '').trim() || fallback || 'this spot';
  }

  function stopList(stops) {
    const cleaned = Array.isArray(stops)
      ? stops.map(s => (typeof s === 'string' ? s : s && s.name ? s.name : '')).map(s => s.trim()).filter(Boolean)
      : [];
    return cleaned.length >= 2 ? cleaned : ['Front door', 'Shoe rack', 'Armchair', 'Table', 'Window'];
  }

  function cue(title, inhale, exhale, own, extra) {
    return Object.assign({
      title,
      prompt: inhale,
      inhale,
      exhale,
      own: own || `${inhale} ${exhale}`
    }, extra || {});
  }

  // ---- Stage A: Known Place + Interacting Objects (15 breaths for 5 stops) ----
  function buildStageA(names) {
    const route = names.slice(0, 5);
    return [
      {
        id: 'empty-walk',
        title: 'Walk the empty route',
        prompt: 'Picture each familiar spot in order.',
        detail: 'Walk the same path at eye level so the order becomes automatic.',
        example: 'Front door → Shoe rack → Armchair → Table → Window.',
        cues: route.map((n, i) => {
          const s = shortName(n, `Stop ${i + 1}`);
          return cue(`Spot ${i + 1} · ${s}`, `Stand at ${s}.`, `See ${s} clearly.`, `See ${s} clearly as Spot ${i + 1}.`, { stop: i, phase: 'route' });
        })
      },
      {
        id: 'bind-objects',
        title: 'Place 5 vivid objects',
        prompt: 'Make each object physically touch its spot.',
        detail: 'Big, moving, touching images stick effortlessly without repeating words.',
        example: 'Lemon wedging the door, boat rocking on the shoe rack, bell over the chair.',
        cues: route.map((n, i) => {
          const s = shortName(n, `Stop ${i + 1}`);
          const drill = STAGE_A_DRILL_OBJECTS[i];
          const out = drill ? drill.shortAction : `Place a bright object on ${s}.`;
          return cue(`Place object ${i + 1}`, `Step to ${s}.`, out, `At ${s}: ${out}`, { stop: i, phase: 'bind' });
        })
      },
      {
        id: 'test-objects',
        title: 'Recall from the spots alone',
        prompt: 'Visit each spot and let the object pop back up.',
        detail: 'Testing retrieval right away locks the Method of Loci mechanic in.',
        example: 'See the front door — notice the yellow lemon wedged beneath it.',
        cues: route.map((n, i) => {
          const s = shortName(n, `Stop ${i + 1}`);
          const drill = STAGE_A_DRILL_OBJECTS[i];
          const ask = drill ? drill.recallAsk : 'What object did you put here?';
          return cue(`Test spot ${i + 1}`, `Return to ${s}.`, ask, `At ${s}: ${ask}`, { stop: i, phase: 'retrieve', concealStops: true });
        })
      }
    ];
  }

  // ---- Stage B: 8-Breath Emotional Memory Protocol (3 + 8 + 2 = 13 breaths) ----
  function buildStageB(names, targetStopName) {
    const t = shortName(targetStopName || names[0], 'your spot');
    const warmupStops = names.slice(0, Math.min(3, names.length));
    return [
      {
        id: 'route-warmup',
        title: 'Arrive in your place',
        prompt: 'Take a few calm breaths to step inside your palace.',
        detail: 'Arrive cleanly before encoding your emotional memory.',
        example: 'Walk your first spots calmly at one breath each.',
        cues: warmupStops.map((n, i) => {
          const s = shortName(n, `Stop ${i + 1}`);
          return cue(`Arrive · ${s}`, `Step to ${s}.`, `See it clearly.`, `Arrive cleanly at ${s}.`, { stop: i, phase: 'route' });
        })
      },
      {
        id: 'encode-8-breaths',
        title: `8-Breath memory at ${t}`,
        prompt: 'Save one real emotional memory across 8 steady breaths.',
        detail: '1–2 Locate · 3–4 Feel then & now · 5–6 Bind symbol & meaning · 7–8 Look away & test.',
        example: 'Choose a real moment of Agency, Connection, Self-respect, Repair, Curiosity, or Care.',
        cues: [
          cue('Breath 1 · Locate spot', `Stand at ${t}.`, 'See its exact shape.', `Stand clearly at ${t}.`, { stop: 'target', phase: 'locate', breathOf8: 1 }),
          cue('Breath 2 · Pick memory', 'Recall one real moment.', 'See where you were.', 'Bring one specific real memory to mind.', { stop: 'target', phase: 'locate', breathOf8: 2 }),
          cue('Breath 3 · Feel then', 'What did you feel then?', 'Remember that feeling plainly.', 'Recall what you felt back then.', { stop: 'target', phase: 'feel', breathOf8: 3 }),
          cue('Breath 4 · Feel now', 'What do you feel now?', 'Let it be here honestly.', 'Notice what arises right now without forcing.', { stop: 'target', phase: 'feel', breathOf8: 4 }),
          cue('Breath 5 · Bind symbol', 'Pick one vivid object.', `Make it touch ${t}.`, `Place a vivid symbol touching ${t}.`, { stop: 'target', phase: 'bind', breathOf8: 5 }),
          cue('Breath 6 · Name meaning', 'What does this show?', 'Say one honest truth.', 'Link one grounded, revisable meaning.', { stop: 'target', phase: 'bind', breathOf8: 6 }),
          cue('Breath 7 · Look away', 'Look at your real room.', 'Clear the picture completely.', 'Break the image and feel the real room.', { stop: 'target', phase: 'retrieve', breathOf8: 7 }),
          cue('Breath 8 · Test recall', `Return to ${t}.`, 'See the symbol return.', `Return to ${t} and retrieve unaided.`, { stop: 'target', phase: 'retrieve', breathOf8: 8 })
        ]
      },
      {
        id: 'carry-action',
        title: 'Carry it into today',
        prompt: 'Link this memory to one small real-world action.',
        detail: 'Memories shape identity most when linked to real choices.',
        example: 'When I feel rushed, I will pause for one breath.',
        cues: [
          cue('Next action', 'Picture one moment today.', 'Choose one helpful response.', 'Link this memory to a real moment today.', { stop: 'target', phase: 'action' }),
          cue('Close gently', 'Let the image soften.', 'Keep this steadiness.', 'Return gently to the room.', { stop: 'target', phase: 'action' })
        ]
      }
    ];
  }

  // ---- Stage C: Extend a Known Place (12 breaths) ----
  function buildStageC(names, targetStopName) {
    const s1 = shortName(names[0], 'Front door');
    const boundary = shortName(names[Math.min(2, names.length - 1)], 'Window');
    const newStop = shortName(targetStopName || names[names.length - 1], 'Stone bench');
    return [
      {
        id: 'known-to-boundary',
        title: 'Walk to the boundary',
        prompt: 'Start in your familiar room and push open a door or window.',
        detail: 'Adding an imagined annex onto a real room trains spatial invention safely.',
        example: 'Walk Front door → Window, then step out into an invented garden.',
        cues: [
          cue('Known start', `Stand at ${s1}.`, 'Feel how easy it is.', `Start at ${s1}.`, { stop: 0, phase: 'route' }),
          cue('Reach boundary', `Walk to ${boundary}.`, 'Push it wide open.', `Open ${boundary} into new space.`, { stop: Math.min(2, names.length - 1), phase: 'route' }),
          cue('New landmark 1', 'Step through a garden gate.', 'See its color and size.', 'Invent a clear garden gate.', { phase: 'route' }),
          cue('New landmark 2', 'Walk to a stone bench.', 'Notice its cool texture.', 'Place a stone bench ahead.', { phase: 'route' }),
          cue('New landmark 3', 'Stop at a stone fountain.', 'Hear water splashing.', 'Place a fountain at the end.', { phase: 'route' })
        ]
      },
      {
        id: 'verify-extension',
        title: 'Walk old + new in order',
        prompt: 'Test the combined route forward and backward.',
        detail: 'If it feels clear both ways, it is ready to hold a memory.',
        example: 'Front door → Window → Gate → Bench → Fountain, then backward.',
        cues: [
          cue('Forward walk', `Jump back to ${s1}.`, 'Walk straight into the garden.', 'Walk from known room into invented annex.', { phase: 'retrieve', concealStops: true }),
          cue('Backward walk', 'Start at the fountain.', `Walk back to ${s1}.`, 'Walk the whole route backward.', { phase: 'retrieve', concealStops: true })
        ]
      },
      {
        id: 'encode-in-annex',
        title: `Save a memory at ${newStop}`,
        prompt: 'Place one real emotional memory in your new imagined stop.',
        detail: 'Use the same calm breath rhythm to bind symbol and meaning.',
        example: 'Place a bright compass on the stone bench for a moment of clear direction.',
        cues: [
          cue('Locate & recall', `Stand at ${newStop}.`, 'Bring one real memory here.', `Recall a real memory at ${newStop}.`, { stop: 'target', phase: 'locate', breathOf8: 1 }),
          cue('Feel honestly', 'Notice what you felt then.', 'Welcome what is here now.', 'Feel honestly without forcing.', { stop: 'target', phase: 'feel', breathOf8: 3 }),
          cue('Bind symbol', 'Place a touching symbol.', 'Name one honest meaning.', 'Bind a vivid object and grounded meaning.', { stop: 'target', phase: 'bind', breathOf8: 5 }),
          cue('Break image', 'Look at your real room.', 'Clear the picture.', 'Break imagery briefly.', { stop: 'target', phase: 'retrieve', breathOf8: 7 }),
          cue('Test recall', `Return to ${newStop}.`, 'See the memory pop back.', `Retrieve your memory at ${newStop}.`, { stop: 'target', phase: 'retrieve', breathOf8: 8 })
        ]
      }
    ];
  }

  // ---- Stage D: Wholly Imaginary Palace (14 breaths) ----
  function buildStageD(names, targetStopName) {
    const route = names.slice(0, 5);
    const t = shortName(targetStopName || route[0], 'Landmark 1');
    return [
      {
        id: 'sculpt-palace',
        title: 'Build 5 imaginary landmarks',
        prompt: 'Invent a bold entrance and 5 clear landmarks in fixed order.',
        detail: 'Use high contrast: gates, stairs, tables, domes, balconies, or fountains.',
        example: 'Coastal Observatory: Iron gate → Spiral stairs → Map table → Dome → Sea balcony.',
        cues: [
          cue('Setting & light', 'Picture a brand-new place.', 'Set its light and weather.', 'Choose your imaginary palace setting.', { phase: 'route' }),
          ...route.map((n, i) => {
            const s = shortName(n, `Landmark ${i + 1}`);
            return cue(`Build stop ${i + 1}`, `Step to ${s}.`, 'Make it big and clear.', `Sculpt ${s} as Stop ${i + 1}.`, { stop: i, phase: 'route' });
          })
        ]
      },
      {
        id: 'lock-imaginary',
        title: 'Walk forward & backward',
        prompt: 'Test your brand-new route empty before putting anything in it.',
        detail: 'Walking forward and backward cements an imaginary palace fast.',
        example: '1 → 2 → 3 → 4 → 5, then 5 → 4 → 3 → 2 → 1.',
        cues: [
          cue('Walk forward', 'Start at Stop 1.', 'Walk 1 to 5 cleanly.', 'Walk your new palace forward.', { phase: 'retrieve', concealStops: true }),
          cue('Walk backward', 'Start at Stop 5.', 'Walk 5 back to 1.', 'Walk your new palace backward.', { phase: 'retrieve', concealStops: true })
        ]
      },
      {
        id: 'encode-imaginary',
        title: `Encode a memory at ${t}`,
        prompt: 'Save one real memory inside your new imaginary palace.',
        detail: 'Locate, feel honestly, bind symbol & meaning, step away, and retrieve.',
        example: 'Place a glowing lantern on the map table for a moment of clarity.',
        cues: [
          cue('Locate & recall', `Stand at ${t}.`, 'Bring one real moment here.', `Recall one real memory at ${t}.`, { stop: 'target', phase: 'locate', breathOf8: 1 }),
          cue('Feel then', 'What did you feel then?', 'Remember it clearly.', 'Recall what you felt then.', { stop: 'target', phase: 'feel', breathOf8: 3 }),
          cue('Feel now', 'What do you feel now?', 'Let it stay as-is.', 'Welcome what is present now.', { stop: 'target', phase: 'feel', breathOf8: 4 }),
          cue('Bind symbol', 'Place a moving symbol.', `Let it touch ${t}.`, `Bind a touching symbol at ${t}.`, { stop: 'target', phase: 'bind', breathOf8: 5 }),
          cue('Look away', 'Feel your real room.', 'Drop the picture.', 'Clear the picture completely.', { stop: 'target', phase: 'retrieve', breathOf8: 7 }),
          cue('Test recall', `Return to ${t}.`, 'See the memory return.', `Test unaided recall at ${t}.`, { stop: 'target', phase: 'retrieve', breathOf8: 8 })
        ]
      }
    ];
  }

  // ---- Stage E: Persistent Entrance Hall + Fresh Palace Each Session (12 breaths) ----
  function buildStageE(names, targetStopName) {
    const t = shortName(targetStopName || names[0], 'Landmark 1');
    return [
      {
        id: 'entrance-hall',
        title: 'Enter your permanent Hall',
        prompt: 'Start in one familiar Entrance Hall lined with doors to all your palaces.',
        detail: 'Revisit one older door first so past memories never get lost.',
        example: 'See doors marked Key, Compass, Leaf, and Scale along the hall.',
        cues: [
          cue('Enter the Hall', 'Step into your Entrance Hall.', 'See doors along the walls.', 'Arrive in your permanent Entrance Hall.', { phase: 'route' }),
          cue('Revisit old door', 'Touch one older palace door.', 'Recall one memory inside.', 'Revisit an earlier palace briefly.', { phase: 'retrieve' }),
          cue('Find fresh door', 'Turn to a brand-new door.', 'Carve today’s symbol on it.', 'Mark a fresh door for today.', { phase: 'route' })
        ]
      },
      {
        id: 'build-fresh-palace',
        title: 'Build today’s new palace',
        prompt: 'Push the new door open and place 5 clear landmarks inside.',
        detail: 'Build one landmark per breath without rushing.',
        example: 'Open the door into a sunlit courtyard, stone arch, bridge, tower, and garden.',
        cues: [
          cue('Open new door', 'Push the fresh door open.', 'See a brand-new world.', 'Step into today’s new setting.', { phase: 'route' }),
          cue('Place stops 1–2', 'Place Landmark 1 clearly.', 'Step onward to Landmark 2.', 'Build stops 1 and 2.', { stop: 0, phase: 'route' }),
          cue('Place stops 3–4', 'Shape Landmark 3 clearly.', 'Move on to Landmark 4.', 'Build stops 3 and 4.', { stop: Math.min(2, names.length - 1), phase: 'route' }),
          cue('Place stop 5', 'Finish at Landmark 5.', 'Walk 1 to 5 once.', 'Complete and check all 5 stops.', { stop: Math.min(4, names.length - 1), phase: 'route' })
        ]
      },
      {
        id: 'encode-and-close',
        title: 'Encode & close the door',
        prompt: 'Save today’s memory inside, then step back into the Entrance Hall.',
        detail: 'Closing the door with its emblem keeps your new palace easy to find next week.',
        example: 'See the carved symbol on the closed door before finishing.',
        cues: [
          cue('Recall moment', `Stand at ${t}.`, 'Bring today’s real memory.', `Hold today’s memory at ${t}.`, { stop: 'target', phase: 'locate', breathOf8: 1 }),
          cue('Feel honestly', 'Notice what is felt now.', 'Welcome it without forcing.', 'Meet your feeling honestly.', { stop: 'target', phase: 'feel', breathOf8: 4 }),
          cue('Bind symbol', 'Place a vivid symbol.', 'Name one grounded meaning.', 'Bind symbol and revisable meaning.', { stop: 'target', phase: 'bind', breathOf8: 6 }),
          cue('Test recall', 'Look away, then look back.', 'See the symbol return.', 'Verify recall unaided.', { stop: 'target', phase: 'retrieve', breathOf8: 8 }),
          cue('Close Hall door', 'Step back to the Hall.', 'Close today’s door gently.', 'Leave the door marked in your Entrance Hall.', { phase: 'action' })
        ]
      }
    ];
  }

  // ---- Mode 2: Recall & Identity Loop (10 breaths) ----
  function recallCourse(names) {
    const route = names.slice(0, 5);
    return [
      {
        id: 'walk-recall',
        title: 'Recall from each spot',
        prompt: 'Visit each landmark and let the stored memory appear unaided.',
        detail: 'Try to remember before ever looking at your written card.',
        example: 'Stand at each spot on the inhale; watch the symbol appear on the exhale.',
        cues: route.map((n, i) => {
          const s = shortName(n, `Stop ${i + 1}`);
          return cue(`Recall · ${s}`, `Stand at ${s}.`, 'Let the symbol appear.', `Recall your memory at ${s}.`, { stop: i, phase: 'retrieve' });
        })
      },
      {
        id: 'identity-loop',
        title: 'Context without denial',
        prompt: 'Welcome what you feel right now while letting your palace widen perspective.',
        detail: 'Your palace adds context to consciousness—it never denies novel feelings.',
        example: 'I feel tense right now, AND I have handled hard moments before.',
        cues: [
          cue('Welcome now', 'What do you feel now?', 'Let it be here honestly.', 'Acknowledge your present emotion first.', { phase: 'feel' }),
          cue('Widen context', 'Recall one steady memory.', 'This moment is not everything.', 'Let past evidence widen your view.', { phase: 'bind' }),
          cue('Update meaning', 'Is an old meaning still true?', 'Update it if you grew.', 'Keep your identity grounded and revisable.', { phase: 'bind' }),
          cue('Choose action', 'Pick one small real step.', 'When this comes up, I will…', 'Choose one concrete next action.', { phase: 'action' }),
          cue('Ground now', 'Feel your feet on the floor.', 'Carry this clarity forward.', 'Return steadily to the room.', { phase: 'action' })
        ]
      }
    ];
  }

  // ---- Mode 3: 8-Stop CBT Thought-Record Palace (10 breaths) ----
  function cbtPalaceCourse(names) {
    return [
      {
        id: 'cbt-facts-feelings',
        title: 'Entrance → Mirror (Facts & Thought)',
        prompt: 'Separate observable facts, real feelings, and the automatic thought.',
        detail: 'Walking these 3 spots slows reactive spirals down immediately.',
        example: 'Entrance slate → Bench blanket → Mirror chalk sentence.',
        cues: CBT_LOCATIONS.slice(0, 3).map((loc, i) =>
          cue(`${i + 1}. ${loc.landmark}`, loc.inhale, loc.exhale, loc.own, { stop: i < names.length ? i : undefined, phase: 'bind' })
        )
      },
      {
        id: 'cbt-evidence-window',
        title: 'Shelves → Window (Test & Balance)',
        prompt: 'Weigh supporting and limiting evidence honestly, then open the wide view.',
        detail: 'Real counter-evidence beats fake positivity every time.',
        example: 'First shelf blocks → Second shelf lantern → Open Window.',
        cues: CBT_LOCATIONS.slice(3, 6).map((loc, idx) => {
          const i = idx + 3;
          return cue(`${i + 1}. ${loc.landmark}`, loc.inhale, loc.exhale, loc.own, { stop: i < names.length ? i : undefined, phase: 'bind' });
        })
      },
      {
        id: 'cbt-clock-exit',
        title: 'Clock → Exit (Check & Act)',
        prompt: 'Check how you feel now, choose one useful step, and practice repair.',
        detail: 'Even if a feeling lingers, clarity lets you choose a good next step.',
        example: 'Clock check → Exit walking boots → Repair cue.',
        cues: [
          ...CBT_LOCATIONS.slice(6, 8).map((loc, idx) => {
            const i = idx + 6;
            return cue(`${i + 1}. ${loc.landmark}`, loc.inhale, loc.exhale, loc.own, { stop: i < names.length ? i : undefined, phase: 'action' });
          }),
          cue('Repair cue', 'What needs acknowledging now?', 'What is kind and useful?', 'Practice honest self-compassion and repair.', { phase: 'action' }),
          cue('Lock CBT route', 'Glance back down all 8 stops.', 'Walk this route anytime.', 'Lock the 8-stop CBT palace in memory.', { phase: 'retrieve' })
        ]
      }
    ];
  }

  // ---- Mode 4: Vipassana Observation Interval (8 breaths) ----
  function vipassanaCourse() {
    return [
      {
        id: 'release-imagery',
        title: 'Drop all imagined rooms',
        prompt: 'Let the memory palace fade completely so you can feel raw reality.',
        detail: 'Building a palace and observing raw present sensation are two distinct skills.',
        example: 'Let every picture dissolve; feel only breath and body.',
        cues: [
          cue('Release imagery', 'Let the palace fade out.', 'Stop picturing anything.', 'Release all imagined scenes completely.', { phase: 'observe' }),
          cue('Natural breath', 'Feel air enter your nose.', 'Feel the breath leave easily.', 'Follow your real breath as it is.', { phase: 'observe' })
        ]
      },
      {
        id: 'direct-sensation',
        title: 'Feel raw bodily sensation',
        prompt: 'Notice warmth, tightness, pressure, or stillness without trying to fix it.',
        detail: 'Honest observation welcomes novel emotions without denying them.',
        example: 'Notice your jaw, chest, and stomach exactly as they feel right now.',
        cues: [
          cue('Scan head & shoulders', 'Feel your jaw and shoulders.', 'Notice warmth or tightness.', 'Observe physical sensation directly.', { phase: 'observe' }),
          cue('Feel chest & belly', 'Feel your chest and belly.', 'No need to change anything.', 'Let sensation be here as-is.', { phase: 'observe' }),
          cue('Welcome emotion', 'Notice any feeling here now.', 'Welcome it, even if new.', 'Allow novel emotions honestly.', { phase: 'observe' }),
          cue('Watch change', 'Watch whether it shifts.', 'Or stays the same.', 'Observe impermanence calmly.', { phase: 'observe' })
        ]
      },
      {
        id: 'integrate-reality',
        title: 'Let reality update your palace',
        prompt: 'Ask what is actually present right now, and let truth guide your next step.',
        detail: 'Your palace serves real life—never the other way around.',
        example: 'Notice anything unexpected and carry honest awareness back to the room.',
        cues: [
          cue('Honest check', 'What is actually present now?', 'Listen to your real body.', 'Check what is truly here right now.', { phase: 'observe' }),
          cue('Return gently', 'Let reality update your map.', 'Return gently to the room.', 'Close with grounded awareness.', { phase: 'observe' })
        ]
      }
    ];
  }

  function getCourse(options) {
    const cfg = options || {};
    const modeId = MODES.some(m => m.id === cfg.mode) ? cfg.mode : 'build';
    const stageId = STAGES.some(s => s.id === cfg.stage) ? cfg.stage : 'A';
    const names = stopList(cfg.stops);
    const targetStopName = typeof cfg.targetStopName === 'string' && cfg.targetStopName.trim()
      ? cfg.targetStopName.trim()
      : names[0];

    if (modeId === 'recall') return recallCourse(names);
    if (modeId === 'reflect') return cbtPalaceCourse(names);
    if (modeId === 'observe') return vipassanaCourse();
    if (stageId === 'B') return buildStageB(names, targetStopName);
    if (stageId === 'C') return buildStageC(names, targetStopName);
    if (stageId === 'D') return buildStageD(names, targetStopName);
    if (stageId === 'E') return buildStageE(names, targetStopName);
    return buildStageA(names);
  }

  // Flatten a course into exact 1-breath-per-cue timeline slots
  function flattenCourse(course) {
    const list = [];
    const steps = Array.isArray(course) ? course : [];
    steps.forEach((step, stepIndex) => {
      const cues = Array.isArray(step.cues) && step.cues.length ? step.cues : [{ title: step.title, prompt: step.prompt, inhale: step.prompt, exhale: step.prompt, own: step.prompt }];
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
  // Never stretches or stalls a stage across artificial extra breaths.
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
