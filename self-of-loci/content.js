(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else if (typeof define === "function" && define.amd) {
    define([], factory);
  } else {
    root.SelfLociContent = factory();
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const content = {
    intro: "Build a place in your mind, keep meaningful experiences accessible, and practise how you want to respond.",
    guidance: [
      "Begin with three distinct stops and one real memory. You can leave stops empty.",
      "Start begins the rhythm and the guided sequence. Prompts move forward automatically through each stage.",
      "Choose Stay here when you want more time with an instruction. It pauses the instructions, not your breathing; keep breathing comfortably.",
      "Writing is optional. You can complete every practice by listening, imagining and reflecting.",
      "An invented symbol can remind you of a real event. Keep the symbol, the event and your interpretation distinct.",
      "Feelings may be pleasant, difficult, mixed or quiet. No particular feeling is required.",
      "You can keep a memory and revise what it means. Return to a palace or build a new one when you choose.",
      "Shapes offer different ways to attend to experience. Their sides do not determine the number of palace stops."
    ],
    routes: [
      {
        id: "familiar",
        label: "A familiar place",
        description: "Learn the method with somewhere you already know. Recommended for your first session.",
        placePrompt: "Choose a familiar place that feels comfortable to use: a room, garden, library or ordinary walk.",
        routePrompt: "Begin at its entrance. Choose three distinct stops and visit them in the same order."
      },
      {
        id: "extend",
        label: "Extend your place",
        description: "Add an imagined room or outdoor area to a route you can already recall.",
        placePrompt: "Bring a familiar route to mind, then imagine one doorway leading to a new room or outdoor area.",
        routePrompt: "Keep the original route recognisable. Add a few distinct landmarks beyond the doorway and walk to them in order."
      },
      {
        id: "imagined",
        label: "An imagined palace",
        description: "Construct an original place with a clear entrance and a route you can revisit.",
        placePrompt: "Choose a setting for your palace. Picture its entrance, overall layout and one recognisable feature.",
        routePrompt: "Create three distinct stops to begin with. Walk the same route twice before placing a memory."
      }
    ],
    modes: [
      {
        id: "build",
        label: "Build and encode",
        description: "Create a short route, place one real memory and practise bringing it back to mind.",
        steps: [
          {
            id: "arrive",
            title: "Arrive",
            prompt: "Notice where you are now.",
            detail: "Feel your contact with the chair or floor, or look at something nearby. Let your breathing stay comfortable. You can keep your eyes open.",
            inhale: "Notice the present.",
            exhale: "Allow yourself time.",
            own: "Notice your surroundings at your own pace."
          },
          {
            id: "place",
            title: "Choose your place",
            prompt: "Bring your chosen place to mind.",
            detail: "Use the place guidance for your selected route. Begin with a clear entrance and one feature you can recognise. A simple impression is enough.",
            inhale: "Find the entrance.",
            exhale: "Notice one feature.",
            own: "Let the place take shape without rushing.",
            example: "A familiar library: the entrance, a reading table and a window."
          },
          {
            id: "route",
            title: "Make a short route",
            prompt: "Choose three distinct stops.",
            detail: "Visit the stops in the same order. Give each one a recognisable feature. You can leave stops empty and add memories later.",
            inhale: "Locate this stop.",
            exhale: "Notice the route onward.",
            own: "Visit each stop in order; take the time you need.",
            example: "Entrance, table, window. The table has a green lamp; the window overlooks a tree."
          },
          {
            id: "moment",
            title: "Choose a real moment",
            prompt: "Remember one specific moment that matters to you.",
            detail: "Choose an ordinary, manageable event involving curiosity, connection, kindness, persistence, rest, repair or asking for help. Notice what happened and what you feel now.",
            inhale: "Bring the event to mind.",
            exhale: "Make room for what you notice.",
            own: "Recall a specific event without requiring a particular feeling.",
            example: "A time you returned to a task after a break, listened carefully or asked a useful question."
          },
          {
            id: "encode",
            title: "Give it a location",
            prompt: "Place a reminder at your first stop.",
            detail: "Choose an object or small scene that points to the event. Let it interact with the location. The reminder may be invented; keep the event as you actually remember it.",
            inhale: "Find the reminder.",
            exhale: "Link it with this place.",
            own: "Connect the location, the reminder and the real event.",
            example: "A notebook opening on the table reminds you of returning to a difficult task."
          },
          {
            id: "recall",
            title: "Step away and return",
            prompt: "Follow your route and retrieve the memory.",
            detail: "Begin at the entrance. What does the first stop bring to mind? Recall the event, then what it means to you today. Check a note only after trying, if you kept one.",
            inhale: "Return to the location.",
            exhale: "Let the memory come to mind.",
            own: "Try the route without a prompt, then check anything you need."
          },
          {
            id: "carry",
            title: "Carry it forward",
            prompt: "Choose one small way to practise this today.",
            detail: "Complete this in your mind: When ___ happens, I will ___. Choose something manageable, then notice your actual surroundings again. A change in mood is optional.",
            inhale: "Notice the opportunity.",
            exhale: "Choose one small action.",
            own: "Choose an action and return your attention to the room.",
            example: "When I open my study materials, I will try one question."
          }
        ]
      },
      {
        id: "recall",
        label: "Recall and use",
        description: "Return to a palace, retrieve its memories and consider what is useful today.",
        steps: [
          {
            id: "arrive",
            title: "Choose a route to revisit",
            prompt: "Find the entrance to a palace you know.",
            detail: "Notice your actual surroundings first, then bring the route to mind. If this is your first palace, use Build and encode to create a few stops.",
            inhale: "Notice where you are.",
            exhale: "Find the imagined entrance.",
            own: "Orient yourself, then bring a familiar route to mind."
          },
          {
            id: "tour",
            title: "Walk the route",
            prompt: "What does each stop remind you of?",
            detail: "Visit your stops in order and try recalling before checking notes. If something is missing, move on and return later. Empty stops can stay empty.",
            inhale: "Notice the location.",
            exhale: "Recall its reminder.",
            own: "Visit the stops at your own pace; check reminders after trying."
          },
          {
            id: "context",
            title: "Bring back the context",
            prompt: "What happened, and what does it mean to you now?",
            detail: "Choose one retrieved event. Keep its details separate from your interpretation. Notice any feeling that is present; it does not have to match how you felt then.",
            inhale: "Recall the actual event.",
            exhale: "Notice its meaning today.",
            own: "Let the memory add context while your present experience stays welcome."
          },
          {
            id: "use",
            title: "Use what fits",
            prompt: "What could this help you choose today?",
            detail: "Choose one useful response, or revise an earlier intention. You can also decide that this memory is not relevant right now. Notice your surroundings alongside your chosen response.",
            inhale: "Consider what is useful.",
            exhale: "Choose your response.",
            own: "Take what fits the situation and return to the present.",
            example: "Remembering a time you asked for help may prompt one clear question today."
          }
        ]
      },
      {
        id: "observe",
        label: "Observe and allow",
        description: "Practise noticing present experience. This is a brief mindfulness-inspired exercise, separate from constructing images.",
        steps: [
          {
            id: "arrive",
            title: "Orient to the present",
            prompt: "Let the palace image recede for a moment.",
            detail: "Notice the room, a nearby sound, or your contact with the chair or floor. Choose whichever feels comfortable to attend to.",
            inhale: "Notice the present.",
            exhale: "Let the image recede.",
            own: "Choose one comfortable point of contact with the present."
          },
          {
            id: "notice",
            title: "Notice what is here",
            prompt: "What sensation, feeling or thought is present?",
            detail: "Notice one thing without searching for a special experience. You may use a simple word, or leave it unnamed. Quiet, mixed and unclear experiences are welcome.",
            inhale: "Notice one thing.",
            exhale: "Give it some space.",
            own: "Notice without needing to explain or name the experience."
          },
          {
            id: "allow",
            title: "Allow its course",
            prompt: "Does it change, remain, or become less clear?",
            detail: "There is no required outcome. You do not need to intensify the experience or make it disappear. You can return attention to the room or finish whenever you choose.",
            inhale: "Notice what is happening.",
            exhale: "Allow it to be as it is.",
            own: "Observe at a comfortable pace, with permission to pause."
          },
          {
            id: "respond",
            title: "Choose what comes next",
            prompt: "What would be a useful response now?",
            detail: "You might choose action, rest, more time, information or support. The feeling can remain while you choose. Include your surroundings in your attention.",
            inhale: "Notice what you need.",
            exhale: "Choose a response.",
            own: "Choose what fits now and return your attention to the room."
          }
        ]
      },
      {
        id: "reflect",
        label: "Examine a thought",
        description: "Use a CBT-inspired sequence to examine a manageable situation and choose a proportionate next step.",
        steps: [
          {
            id: "situation",
            title: "What happened?",
            prompt: "Choose one specific, manageable situation.",
            detail: "Describe the event as plainly as you can. Keep what you observed separate from what you inferred. You can think it through or keep a short note.",
            inhale: "Recall the situation.",
            exhale: "Keep to what happened.",
            own: "Describe one event at your own pace.",
            example: "I forgot one task I had intended to do."
          },
          {
            id: "feelings",
            title: "What am I feeling?",
            prompt: "Notice your response to the situation.",
            detail: "There may be more than one feeling, or it may be hard to name. A simple description is enough. The feeling is part of your experience; it is not a mistake to correct.",
            inhale: "Notice your response.",
            exhale: "Allow room for it.",
            own: "Notice how the situation affects you without forcing a label.",
            example: "Frustration, disappointment, or a tense feeling."
          },
          {
            id: "thought",
            title: "What am I concluding?",
            prompt: "What thought or prediction is attached to this event?",
            detail: "Notice the sentence your mind is offering. Treat it as a conclusion you can examine. It may be accurate, partly accurate or uncertain.",
            inhale: "Notice the thought.",
            exhale: "Hold it open to examination.",
            own: "Identify the conclusion without deciding its accuracy yet.",
            example: "I forgot this, so I cannot be relied on."
          },
          {
            id: "support",
            title: "What supports it?",
            prompt: "What actual evidence supports that conclusion?",
            detail: "Include relevant facts, even when they are uncomfortable. Try to be specific about what the evidence establishes, rather than treating a feeling as proof.",
            inhale: "Consider the evidence.",
            exhale: "Keep it specific.",
            own: "Give supporting evidence fair attention.",
            example: "I did forget the task, and it has happened before."
          },
          {
            id: "limits",
            title: "What limits it?",
            prompt: "What evidence or context points to a fuller picture?",
            detail: "Consider exceptions, other explanations and information you do not yet have. A real memory from your palace can be relevant evidence; an invented symbol is only its reminder.",
            inhale: "Look for other relevant facts.",
            exhale: "Allow uncertainty.",
            own: "Consider what supports another interpretation, without inventing reassurance.",
            example: "I remembered several other commitments and have followed through reliably on many occasions."
          },
          {
            id: "balanced",
            title: "What interpretation fits?",
            prompt: "What account is fair to all the available evidence?",
            detail: "Aim for a realistic or neutral view that you can believe. A concern may be justified and require a boundary or practical action. You do not have to replace it with a positive thought.",
            inhale: "Consider the whole picture.",
            exhale: "Choose a fair interpretation.",
            own: "Form an interpretation that leaves room for facts and uncertainty.",
            example: "I missed a task. That is a problem I can address, and it does not describe everything I do."
          },
          {
            id: "action",
            title: "What will I do next?",
            prompt: "Choose one proportionate, manageable response.",
            detail: "You might act, seek information or support, or give yourself more time. Notice how you feel now without requiring improvement. Return to your surroundings when you are ready.",
            inhale: "Notice the available choices.",
            exhale: "Choose one next step.",
            own: "Choose a response you can try and notice your actual surroundings.",
            example: "I will complete the missed task and put a reminder where I will see it."
          }
        ]
      }
    ],
    shapes: [
      {
        id: "circle",
        name: "Circle",
        dimension: "Awareness",
        practice: "Notice that an experience is present before deciding what it means.",
        pairing: "A remembered event and your awareness of the present.",
        example: "I am remembering a conversation, and I also notice the chair beneath me."
      },
      {
        id: "half-circle",
        name: "Half-circle",
        dimension: "Attention",
        practice: "Choose one feature of a palace stop, then deliberately return attention to the room.",
        pairing: "Keep awareness while practising where you direct attention.",
        example: "I attend to the imagined doorway, then to a sound around me."
      },
      {
        id: "triangle",
        name: "Triangle",
        dimension: "Location and boundary",
        practice: "Give a memory a distinct address and notice where its scene begins and ends.",
        pairing: "Add a clear location to awareness and chosen attention.",
        example: "The conversation belongs at the window in my palace; I am here in the present room."
      },
      {
        id: "square",
        name: "Square",
        dimension: "Quality",
        practice: "Notice one recognisable quality, such as texture, sound or colour, without requiring vivid imagery.",
        pairing: "Let a clear quality help distinguish one location or memory from another.",
        example: "A rough wooden table and a soft voice help me recognise this memory."
      },
      {
        id: "pentagon",
        name: "Pentagon",
        dimension: "Intensity",
        practice: "Notice how strong, faint or unclear an experience feels. Let its current intensity be enough.",
        pairing: "Attend to qualities and their strength while keeping the memory manageable.",
        example: "The memory is faint today, but I can still recognise the kindness it involved."
      },
      {
        id: "hexagon",
        name: "Hexagon",
        dimension: "Time and rhythm",
        practice: "Distinguish what happened then, what is present now and what you may choose next.",
        pairing: "Add time to the earlier dimensions; let the rhythm offer space rather than a deadline.",
        example: "I asked for help then. I feel uncertain now. I can ask one useful question next."
      },
      {
        id: "heptagon",
        name: "Heptagon",
        dimension: "Movement",
        practice: "Notice whether attention or feeling shifts while the palace location stays recognisable.",
        pairing: "Observe movement within the place, qualities, intensity and time you have noticed.",
        example: "The reminder stays at the table while my feeling changes from tense to mixed."
      },
      {
        id: "octagon",
        name: "Octagon",
        dimension: "Direction",
        practice: "Notice where an experience draws your attention and choose where to direct it next.",
        pairing: "Give movement a direction while keeping your options open.",
        example: "My attention moves toward a mistake; I choose also to recall how I repaired it."
      },
      {
        id: "prism",
        name: "Triangular prism",
        dimension: "Felt tone",
        practice: "Notice whether experience feels pleasant, unpleasant, mixed, neutral or unclear.",
        pairing: "Include felt tone alongside the earlier dimensions without requiring a positive state.",
        example: "Remembering an apology feels uncomfortable and meaningful at the same time."
      },
      {
        id: "cube",
        name: "Cube",
        dimension: "Impulse",
        practice: "Notice an urge to act, withdraw, explain or continue. Consider whether following it would help.",
        pairing: "Connect felt tone with an impulse while preserving a choice of response.",
        example: "I want to abandon the task. I can choose a pause, a smaller step or help."
      },
      {
        id: "dodecahedron",
        name: "Dodecahedron",
        dimension: "Coherence",
        practice: "Consider how the event, feeling, interpretation and possible action fit together. Notice gaps without forcing a tidy story.",
        pairing: "Bring the earlier dimensions into a connected account that can still contain uncertainty.",
        example: "I value learning, feel frustrated, and can take a break before trying a different approach."
      },
      {
        id: "icosahedron",
        name: "Icosahedron",
        dimension: "Meaning",
        practice: "Choose a believable meaning supported by the event, and allow that meaning to change with experience.",
        pairing: "Let the connected account suggest a capacity or value without making it a fixed identity.",
        example: "This event shows that I have practised persistence; I can practise it again."
      },
      {
        id: "geodesic",
        name: "Geodesic sphere",
        dimension: "Confidence and uncertainty",
        practice: "Distinguish what you remember, what you infer and what remains unknown.",
        pairing: "Calibrate confidence in the meanings you draw from all the earlier dimensions.",
        example: "I remember making the call. I am less certain how the other person interpreted it."
      },
      {
        id: "sphere",
        name: "Sphere",
        dimension: "Responsiveness",
        practice: "Use what you have noticed to choose a response that fits the current situation, then learn from what happens.",
        pairing: "Bring the dimensions together in a flexible response: act, pause, ask, revise or seek support.",
        example: "A memory reminds me that I can ask for help; I choose one clear question for this situation."
      }
    ]
  };

  function cue(title, prompt, inhale, exhale, own, stop) {
    const item = { title, prompt, inhale, exhale, own };
    if (stop === "target" || (Number.isInteger(stop) && stop >= 0)) item.stop = stop;
    return item;
  }

  function stopNames(stops) {
    const source = Array.isArray(stops) && stops.length ? stops.slice(0, 12) : [
      { name: "Entrance" }, { name: "Table" }, { name: "Window" }
    ];
    return Array.from(source, function (stop, index) {
      const value = typeof stop === "string" ? stop :
        stop && typeof stop.name === "string" ? stop.name : "";
      return value.slice(0, 120).replace(/[\u0000-\u001f\u007f]/g, " ").trim() || "Stop " + (index + 1);
    });
  }

  function courseStep(mode, index, breaths, cues, overrides) {
    return Object.assign({}, mode.steps[index], { breaths, cues }, overrides || {});
  }

  function placeCues(kind) {
    if (kind === "extend") return [
      cue("Recall your familiar route", "Bring a route you already know to mind.", "Find the familiar entrance.", "Recall the way through.", "Bring the existing route to mind."),
      cue("Choose an extension point", "Choose where a new room or outdoor area could connect.", "Locate one existing stop.", "Imagine a way beyond it.", "Choose a clear connection to the new space."),
      cue("Imagine the doorway", "Give the connection a recognisable entrance.", "Find the new doorway.", "Notice one distinct feature.", "Make the doorway easy to recognise."),
      cue("Step into the new space", "Imagine the layout beyond the doorway.", "Notice the space ahead.", "Choose a simple layout.", "Let the new area have a simple, clear layout."),
      cue("Find the way back", "Mentally return through the doorway to the familiar route.", "Locate the way back.", "Reconnect with the familiar place.", "Retrace how the new space joins the familiar route.")
    ];
    if (kind === "imagined") return [
      cue("Choose a setting", "Imagine one setting for your palace.", "Bring a possible place to mind.", "Settle on one setting.", "Choose a setting without needing a perfect image."),
      cue("Create an entrance", "Give the palace a clear way in.", "Imagine the entrance.", "Notice its position.", "Make the entrance easy to find again."),
      cue("Set the layout", "Choose a simple arrangement of spaces beyond the entrance.", "Look into the imagined space.", "Decide how its parts connect.", "Choose a layout you could retrace."),
      cue("Add a landmark", "Give one part of the place a distinctive feature.", "Find one landmark.", "Notice its colour, shape or texture.", "Make one feature recognisable; vividness is optional."),
      cue("Retrace the entrance", "Return mentally to the entrance by the same route.", "Recall the way back.", "Find the entrance again.", "Check that the entrance and layout still fit together.")
    ];
    return [
      cue("Choose somewhere known", "Bring a comfortable, familiar place to mind.", "Recall a place you know.", "Settle on one place.", "Choose one familiar place to use."),
      cue("Find the entrance", "Locate the usual way into this place.", "Find the entrance.", "Notice where it sits.", "Find the place where your route begins."),
      cue("Notice a landmark", "Notice one recognisable feature near the entrance.", "Find a familiar feature.", "Notice one detail.", "Choose a feature that makes this place recognisable."),
      cue("Recall the layout", "Recall how the nearby parts of the place connect.", "Notice the space beyond the entrance.", "Recall the way through.", "Bring the familiar layout to mind."),
      cue("Return to the beginning", "Mentally retrace the route to its entrance.", "Follow the way back.", "Find the entrance again.", "Check that you can return to the starting point.")
    ];
  }

  function buildCourse(mode, kind, names) {
    const firstStops = names.slice(0, 3);
    const route = content.routes.find(item => item.id === kind);
    const routeCues = [];
    firstStops.forEach(function (name, index) {
      routeCues.push(
        cue("Find stop " + (index + 1), "Bring " + name + " to mind.", "Locate " + name + ".", "Notice where it sits.", "Find this location in your palace.", index),
        cue("Give this stop a feature", "Notice one detail that makes " + name + " distinct.", "Attend to this location.", "Notice a colour, texture or object.", "Choose one recognisable feature for this stop.", index),
        cue("Connect this stop", index === 0 ? "Begin your route here, at " + name + "." : "Notice how you reach " + name + " from " + firstStops[index - 1] + ".", "Notice where you arrived from.", "Keep this place in the route.", "Connect this location with its position in the route.", index)
      );
    });
    const retrievalCues = [
      cue("Step away briefly", "Notice the actual room around you before revisiting the palace.", "Notice your present surroundings.", "Let the palace image recede.", "Briefly return attention to your actual surroundings.")
    ];
    firstStops.forEach(function (name, index) {
      retrievalCues.push(cue("Revisit stop " + (index + 1), "Follow your route to " + name + ".", "Find this location.", "Notice what it brings to mind.", "Visit this stop without checking a written reminder.", index));
    });
    retrievalCues.push(
      cue("Return to your memory", "Return to the chosen stop and see what event comes to mind.", "Find your memory location.", "Let the event come to mind.", "Try retrieving the event before revealing a reminder.", "target"),
      cue("Recall what happened", "Recall one actual detail of the event.", "Notice a remembered detail.", "Keep it distinct from the symbol.", "Recall the event itself; the imagined symbol is its reminder.", "target"),
      cue("Notice its meaning now", "What does this event bring into view today?", "Consider what mattered.", "Leave its meaning open to revision.", "Notice a present meaning without needing a particular feeling.", "target")
    );

    return [
      courseStep(mode, 0, 3, [
        cue("Notice the room", "Notice one thing in your actual surroundings.", "Notice where you are.", "Allow yourself to arrive.", "Notice a nearby object or sound."),
        cue("Feel your support", "Notice contact with the chair or floor.", "Notice a point of contact.", "Let your posture settle.", "Choose a comfortable point of contact."),
        cue("Join the rhythm", "Let your breathing stay comfortable as the guide begins.", "Allow a comfortable breath in.", "Let the breath out finish naturally.", "Breathe naturally while the guide continues.")
      ]),
      courseStep(mode, 1, 5, placeCues(kind), { detail: route.placePrompt }),
      courseStep(mode, 2, 9, routeCues, {
        title: "Build your route",
        prompt: "Visit " + firstStops.length + " distinct " + (firstStops.length === 1 ? "stop" : "stops") + " in order.",
        detail: "The guide visits " + firstStops.join(", ") + ". Give each location one recognisable feature. You can leave locations empty."
      }),
      courseStep(mode, 3, 8, [
        cue("Choose a real moment", "Recall one specific, manageable event that matters to you.", "Bring a real moment to mind.", "Settle on one event.", "An ordinary moment of kindness, curiosity or persistence is enough.", "target"),
        cue("Locate the event", "Recall where and roughly when it happened.", "Notice the original setting.", "Recall its place in time.", "Recall the event's setting without inventing missing details.", "target"),
        cue("Recall the action", "What did you or someone else actually do?", "Notice one real action.", "Recall what followed.", "Keep your attention on what happened in this event.", "target"),
        cue("Notice what is here now", "Notice your present response to remembering it.", "Notice a feeling or sensation.", "Allow it to be mixed, quiet or unclear.", "The feeling now does not have to match the feeling then.", "target")
      ]),
      courseStep(mode, 4, 10, [
        cue("Find your chosen stop", "Return to the palace location that will hold this reminder.", "Locate your chosen stop.", "Notice its distinctive feature.", "Bring your memory location clearly to mind.", "target"),
        cue("Choose a reminder", "Choose an object or small scene that points to the event.", "Let a possible symbol come to mind.", "Choose one simple reminder.", "The symbol may be imagined; the event remains a real memory.", "target"),
        cue("Connect symbol and place", "Let the symbol interact with this palace location.", "Find the symbol at this stop.", "Imagine one interaction.", "For example, a notebook might open on the table.", "target"),
        cue("Link back to the event", "Let the symbol remind you of what actually happened.", "Notice the reminder.", "Recall the real event it points to.", "Keep invented imagery separate from the facts of the event.", "target"),
        cue("Choose a meaning for today", "What capacity, value or connection does the event suggest?", "Notice what mattered to you.", "Keep the meaning believable and revisable.", "A memory may show a capacity you have practised, without defining you completely.", "target")
      ]),
      courseStep(mode, 5, 7, retrievalCues),
      courseStep(mode, 6, 6, [
        cue("Name what you can practise", "Choose one capacity or value this event brings to mind.", "Recall what mattered.", "Choose one thing to practise.", "Choose a quality that feels credible to you.", "target"),
        cue("Find an opportunity", "Where could this be useful in your day?", "Notice a likely situation.", "Choose one opportunity.", "Connect the memory with an ordinary situation you may encounter."),
        cue("Make the action small", "Choose a manageable response within your control.", "Consider one small action.", "Make it practical.", "A question, a brief attempt or a considered pause can be enough."),
        cue("Choose the occasion", "Identify when or where you could try that action.", "Picture the occasion.", "Notice its cue.", "Choose a situation that will remind you to act."),
        cue("Form your intention", "Complete: When ___ happens, I will ___.", "Recall the situation.", "Connect it with your chosen action.", "Form one specific intention; the outcome can remain uncertain."),
        cue("Include the present", "Notice your actual surroundings alongside the intention you have chosen.", "Notice where you are now.", "Let attention include the room.", "Orient to the present while keeping your intention available.")
      ])
    ];
  }

  function recallCourse(mode, names) {
    const tour = [];
    names.forEach(function (name, index) {
      tour.push(
        cue("Find stop " + (index + 1), "Follow your route to " + name + ".", "Locate " + name + ".", "Notice its distinctive feature.", "Bring this location to mind before looking for a reminder.", index),
        cue("Try recalling", "What, if anything, does this location bring to mind?", "Attend to the location.", "Let a memory come to mind.", "Try recalling before revealing notes; an empty stop is fine.", index),
        cue("Recall one real detail", "If an event comes to mind, recall one thing that actually happened.", "Notice the remembered event.", "Recall a real detail.", "Keep the actual event distinct from an invented symbol.", index),
        cue("Keep what you found", "Notice what you could retrieve before the route continues.", "Notice what came to mind.", "Leave room for anything unclear.", "You can revisit an unclear reminder later.", index)
      );
    });
    return [
      courseStep(mode, 0, 3, [
        cue("Notice the present", "Notice your actual room before entering the palace.", "Notice your surroundings.", "Allow yourself to arrive.", "Choose a comfortable point of contact with the present."),
        cue("Choose your palace", "Bring the selected palace to mind.", "Recall its overall setting.", "Locate the beginning of its route.", "Bring a palace you have used before to mind."),
        cue("Find its entrance", "Locate the entrance and prepare to follow the familiar order.", "Find the entrance.", "Recall the first stop.", "Begin the route without revealing your reminders.", 0)
      ]),
      courseStep(mode, 1, 4 * names.length, tour, {
        detail: "The guide visits all " + names.length + " " + (names.length === 1 ? "stop" : "stops") + " in order. Try recalling before choosing Reveal reminder. Empty stops can stay empty."
      }),
      courseStep(mode, 2, 9, [
        cue("Choose one retrieved event", "Choose one event from your route to consider more closely.", "Recall a real event.", "Notice one concrete detail.", "Choose one memory that feels useful to consider now."),
        cue("Separate event and interpretation", "What happened, and what are you making of it today?", "Recall what you observed.", "Notice the meaning you are adding.", "Keep the event distinct from the interpretation you give it."),
        cue("Bring in the present", "Notice how this memory fits your situation now.", "Notice what is different today.", "Keep only the meaning that still fits.", "Let the memory add context without overriding your present experience.")
      ]),
      courseStep(mode, 3, 6, [
        cue("Consider what is useful", "What capacity, value or relationship could be useful to remember?", "Notice what the event offers.", "Leave aside what does not fit.", "You can decide that a memory is not relevant to the current situation."),
        cue("Choose a response", "Choose one manageable response for a real situation today.", "Notice an opportunity.", "Choose a small action.", "Form an intention you can try and later revise."),
        cue("Include your surroundings", "Notice the actual room with the memory's context in mind.", "Notice where you are now.", "Let attention include the room.", "Notice the present with whatever context was useful.")
      ])
    ];
  }

  function observeCourse(mode) {
    return [
      courseStep(mode, 0, 3, [
        cue("Let the image recede", "Let any palace scene move out of the foreground.", "Notice the present.", "Let the imagined scene recede.", "Bring attention back to your actual surroundings."),
        cue("Choose an anchor", "Notice a nearby sound, object or point of contact.", "Notice one comfortable anchor.", "Let attention rest there.", "Choose an external or bodily point of contact that feels comfortable."),
        cue("Stay with the present", "Notice this anchor as the rhythm continues.", "Notice it again.", "Give yourself time.", "Keep breathing comfortably while noticing the present.")
      ]),
      courseStep(mode, 1, 6, [
        cue("Notice one experience", "What sensation, feeling or thought is here now?", "Notice one experience.", "Allow it some space.", "Notice without searching for a special experience."),
        cue("Notice its qualities", "Notice one quality, such as texture, tone or clarity.", "Attend to one quality.", "Let it be as clear or faint as it is.", "A simple impression is enough."),
        cue("Leave naming optional", "You may use a simple word or leave the experience unnamed.", "Notice what is present.", "Let naming be optional.", "Mixed, quiet and unclear experiences all belong in the practice.")
      ]),
      courseStep(mode, 2, 12, [
        cue("Check for change", "Does the experience shift, remain or become less clear?", "Notice its current form.", "Allow its own course.", "Observe without needing a particular change."),
        cue("Allow what remains", "An experience may remain much as it was.", "Notice what is still present.", "Make room for it.", "Remaining the same is an observation, not a failure."),
        cue("Notice attention moving", "If attention has wandered, notice where it went.", "Notice the shift in attention.", "Return gently if you choose.", "You can return to the anchor without criticising the wandering."),
        cue("Recognise a thought", "If a thought is present, notice it as something occurring now.", "Notice the thought arriving.", "Let it be a thought you can observe.", "You do not have to settle its meaning during this observation."),
        cue("Include the surroundings", "Notice a nearby sound or object again.", "Notice the actual room.", "Let attention widen.", "Include your surroundings alongside the inner experience."),
        cue("Choose where to attend", "Stay with what is comfortable to observe, or return to your anchor.", "Notice your options.", "Choose where attention rests.", "You can pause or finish this exercise whenever you choose.")
      ]),
      courseStep(mode, 3, 3, [
        cue("Notice what would help", "Would action, rest, information, support or more time be useful?", "Notice what you need.", "Consider a fitting response.", "Consider what is useful in the actual situation."),
        cue("Choose one response", "Choose a manageable response without requiring the feeling to disappear.", "Notice an available choice.", "Choose one response.", "The feeling can remain while you choose what to do."),
        cue("Include your surroundings", "Notice the room alongside the response you are considering.", "Notice where you are.", "Let attention include the room.", "Orient to the room without needing to preserve or change the experience.")
      ])
    ];
  }

  function reflectCourse(mode) {
    return [
      courseStep(mode, 0, 4, [
        cue("Choose one situation", "Bring one specific, manageable situation to mind.", "Recall the situation.", "Settle on one event.", "Choose one event rather than several concerns at once."),
        cue("Keep to what happened", "What did you actually observe?", "Recall an observable detail.", "Set interpretations aside for a moment.", "Describe the event plainly, without filling in missing facts.")
      ]),
      courseStep(mode, 1, 4, [
        cue("Notice your response", "Notice your feelings about this situation.", "Notice how it affects you.", "Allow room for the feeling.", "The feeling is part of your experience, not a mistake to correct."),
        cue("Allow a mixed response", "There may be several feelings, or an unclear impression.", "Notice what else is present.", "Leave naming optional.", "A simple description is enough; you need not analyse every feeling.")
      ]),
      courseStep(mode, 2, 4, [
        cue("Find the conclusion", "What sentence or prediction is your mind offering?", "Notice the thought.", "Identify its main claim.", "Notice the conclusion attached to the event."),
        cue("Hold the conclusion open", "Treat this thought as something you can examine.", "Notice what it assumes.", "Allow its accuracy to remain open.", "It may be accurate, partly accurate or uncertain.")
      ]),
      courseStep(mode, 3, 6, [
        cue("Find supporting evidence", "What actual facts support the conclusion?", "Recall one relevant fact.", "Keep it specific.", "Give supporting evidence fair attention."),
        cue("Check what the fact establishes", "What does this fact show, and how far does it reach?", "Notice what is established.", "Avoid adding more than it shows.", "Separate a specific difficulty from a conclusion about your whole identity."),
        cue("Include real concerns", "Allow evidence that points to a genuine problem.", "Notice any justified concern.", "Let the facts remain part of the picture.", "The exercise does not require dismissing a real problem.")
      ]),
      courseStep(mode, 4, 6, [
        cue("Look for other facts", "What evidence limits the conclusion or gives another perspective?", "Recall an exception or relevant fact.", "Include it fairly.", "A real memory may add evidence; an imagined symbol is only a reminder."),
        cue("Consider another explanation", "Is there another explanation supported by what you know?", "Consider an alternative.", "Keep it grounded in evidence.", "Consider other explanations without inventing reassurance."),
        cue("Name what remains unknown", "What information do you not yet have?", "Notice an uncertainty.", "Allow it to remain unresolved.", "Distinguish what you know from what you would need to find out.")
      ]),
      courseStep(mode, 5, 6, [
        cue("Bring the evidence together", "Consider the supporting facts, limiting facts and unknowns together.", "Notice the whole picture.", "Give each part its proper weight.", "Let the interpretation fit the available evidence."),
        cue("Form a fair interpretation", "What realistic or neutral account can you believe?", "Consider a balanced sentence.", "Let it remain specific.", "A concern may be justified; a positive thought is not required."),
        cue("Keep it revisable", "Leave room for your interpretation to change with new information.", "Notice what could change your view.", "Keep the conclusion open to learning.", "You can hold a useful interpretation without treating it as a permanent identity.")
      ]),
      courseStep(mode, 6, 6, [
        cue("Choose a proportionate response", "What practical response fits what you now understand?", "Notice the available choices.", "Choose a manageable response.", "You might act, ask, set a boundary, seek support or allow more time."),
        cue("Connect it to an occasion", "Complete: When ___ happens, I will ___.", "Identify the situation.", "Connect it with your chosen action.", "Choose something within your control that you can try."),
        cue("Notice and orient", "Notice how you feel now and your actual surroundings.", "Notice your present response.", "Let attention include the room.", "A change in feeling is optional. Keep the present situation in view.")
      ])
    ];
  }

  // Counts are curriculum weights, not claims about a learning or health dose.
  // The controller may distribute a chosen session length across these stages.
  // Each cue is plain text. Stop addresses only direct attention; they do not
  // create reminders, reveal answers, or indicate that learning has occurred.
  function getCourse(modeId, routeKind, stops) {
    const mode = content.modes.find(item => item.id === modeId) || content.modes[0];
    const kind = content.routes.some(item => item.id === routeKind) ? routeKind : "familiar";
    const names = stopNames(stops);
    if (mode.id === "recall") return recallCourse(mode, names);
    if (mode.id === "observe") return observeCourse(mode);
    if (mode.id === "reflect") return reflectCourse(mode);
    return buildCourse(mode, kind, names);
  }

  content.getCourse = getCourse;
  return content;
});
