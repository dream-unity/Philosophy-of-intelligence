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

  return {
    intro: "Build a place in your mind, keep meaningful experiences accessible, and practise how you want to respond.",
    guidance: [
      "Begin with three distinct stops and one real memory. You can leave stops empty.",
      "The rhythm is a guide. A step can take as many comfortable breaths as you need; use Next when you are ready.",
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
            exhale: "Follow the route when ready.",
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
            detail: "Choose one useful response, or revise an earlier intention. You can also decide that this memory is not relevant right now. Finish by noticing your surroundings.",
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
            detail: "You might choose action, rest, more time, information or support. The feeling can remain while you choose. Notice your surroundings as you finish.",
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
            own: "Choose a response you can try, then finish at your own pace.",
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
});
