(function (root) {
  'use strict';
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const uid = () => Date.now().toString(36) + '-' + Math.random().toString(36).slice(2,10);
  const time = seconds => { const n = Math.max(0, Math.ceil(seconds)); return Math.floor(n / 60).toString().padStart(2,'0') + ':' + (n % 60).toString().padStart(2,'0'); };

  const PRACTICE_POEMS = {
    body: 'Within your body, a world is always speaking. Its language is sensation: a movement, a warmth, a quiet presence waiting to be noticed. As you bring your awareness to what you feel, the familiar becomes a landscape with its own contours, rhythms and depths. Follow a sensation as it changes, discover where it begins and where it leads, and allow each detail to bring you closer to the living experience of being here.',
    frequency: 'Within your heart lives a depth of feeling, waiting for your attention to discover it. Love may begin as a quiet warmth, scarcely more than a whisper, yet as you stay with it, it can open into a world of its own. Each breath invites you further into that world, where feeling takes shape, deepens and finds new expression. In time, what first seemed distant may become a place you know by heart, a living frequency you can return to and carry into the unfolding of your inner world.',
    stream: 'Inside your mind, an endless world is unfolding, expanding and deepening. You discover it through awareness, attention and observation. As you grow more attuned to your inner eye, you can explore infinite plains that stretch beyond a horizon you can never reach. To begin, simply close your eyes. Let the darkness fill with stars, and let each star unfold into a miniature universe. Ad astra.',
    unitive: 'The worlds that unfold before your inner eye need not vanish when your attention moves on. Within the places you know and imagine, they can find a home: an image, a relationship, a feeling, each given somewhere to return to. As you move between the living stream and the paths you have mapped, memory becomes a landscape of encounters. What you discover in one place can illuminate another, and a state once felt can be remembered and entered again.',
    open: 'Every moment of consciousness is a meeting of worlds: sensation and feeling, imagination and memory, the life within you and the world around you. As these movements begin to find their rhythm together, each can transform the next. A change in your state may open a new scene; a remembered place may bring a feeling to life. Let the practices you have learned move together as the stream unfolds, and explore the correspondence between your inner world and the world beyond it.'
  };

  const WAVE = {
    "circle": {
      "name": "Relation",
      "why": "Notice two things and how one acts on or stands to the other.",
      "example": "The upper tan strip passes in front of the wide green strip.",
      "check": "Which two things appeared, and what did one do in relation to the other?",
      "note": "Naming two items only gives a list. The relation is the specific link between them—here, crossing and covering.",
      "stream": "A remembered voice softens a tight feeling in your chest, or a bright image pulls attention away from a thought. Notice the verb that connects the pair.",
      "teacherNote": "Simply listing “tan and green” or “a face and a room.” Co-appearing is not yet a named relationship.",
      "relationships": [
        "The upper tan strip crosses in front of the wide green strip."
      ],
      "next": "At the upper left of Chair A, the tan strip passes in front of the green. On Chair B, the green passes in front.",
      "bridge": "Both chairs have a crossing there, so “they cross” cannot tell them apart. Naming which strip covers which adds direction.",
      "abstract": {
        "definition": "The circle frames a single directed relationship between two participants, giving each a distinct role.",
        "label": "Test it",
        "check": "Can you replace “A and B” with a verb that says how A relates to B, and check whether reversing A and B changes the truth?"
      }
    },
    "half-circle": {
      "name": "Distinction",
      "why": "Notice a second, independent way the same two things relate.",
      "example": "The two green strips run parallel—and the left one is wider than the right.",
      "check": "What second, independent relationship holds between that same pair?",
      "note": "Stay with the exact same pair from Circle and find a second dimension that could change while the first stays true.",
      "stream": "Two sounds in memory occur one after the other (order) and the second is also quieter than the first (volume). Order and loudness can vary independently.",
      "teacherNote": "Saying “the left strip is wider” and “the right strip is narrower.” Rewording the same comparison from the other side is still one claim, not two.",
      "relationships": [
        "The two green strips run parallel to each other.",
        "The left green strip is wider than the right one."
      ],
      "next": "At the upper left, the strips cross at a right angle on both chairs—yet tan is in front on Chair A, while green is in front on Chair B.",
      "bridge": "Angle holds constant while depth flips. Each claim gives real information that the other leaves completely open.",
      "abstract": {
        "definition": "The half-circle marks two independent claims about the same pair: either one can change without forcing the other to change.",
        "label": "Test it",
        "check": "Could your second claim flip to its opposite while your first claim stays true? If not, you only reworded the first."
      }
    },
    "triangle": {
      "name": "System",
      "why": "Name three parts. Follow two links through a shared part, then check the link between the other two.",
      "example": "The top rail meets the left post. The post meets the seat. The top rail sits above the seat.",
      "check": "Can you name a direct link for each pair, including the pair away from the shared point?",
      "note": "Visit all three pairs. Two links through a shared post still leave the relation between the rail and the seat to check.",
      "stream": "I remember a deadline. My jaw tightens and I want to hurry. Does the urge itself bring the tension back even when the memory fades?",
      "teacherNote": "Spotting three unrelated things in the same breath without naming the shared piece that actually joins them.",
      "relationships": [
        "The top rail joins the left wooden post above.",
        "The left wooden post joins the seat below.",
        "The top rail is above the seat."
      ],
      "next": "On Chair A, the top two tan strips both pass in front of the leftmost green strip. On Chair B, the first goes behind that same green strip and the second comes in front.",
      "bridge": "The first tan strip stays above the second. That third link between the two strips holds while one of their crossings with green changes.",
      "abstract": {
        "definition": "Three roles form a triangle when each pair has a stated relationship. Check the third link independently.",
        "label": "Test it",
        "check": "Remove the middle element mentally: does the direct connection between the other two break or lose its explanation?"
      }
    },
    "square": {
      "name": "Network",
      "why": "Notice two distinct paths joining the exact same two ends.",
      "example": "Both the left post and the right post join the seat to the top rail along separate sides.",
      "check": "What second, independent path reached the exact same endpoint?",
      "note": "Triangle links three pairs. Square gives two distinct two-link paths between the same start and finish.",
      "stream": "A feeling of steadiness arrives by two routes at once: a slower exhale in the body and a calm phrase in inner speech—two distinct paths reaching the same state.",
      "teacherNote": "Counting four parts or following two paths that lead to different destinations. Both routes must share the same two endpoints.",
      "relationships": [
        "The top rail meets the left post.",
        "The left post carries that route down to the seat.",
        "The seat meets the right post on the opposite side.",
        "The right post carries a second, independent route back to the same top rail."
      ],
      "next": "Across the two left green uprights, both upper tan strips run uninterrupted on Chair A. On Chair B, a different green upright interrupts each one.",
      "bridge": "Both upper tan strips span the same two uprights on each chair. Comparing the two routes together separates two clear paths on A from two staggered breaks on B.",
      "abstract": {
        "definition": "Opposite corners of a square are joined by two distinct two-step paths. A network exists when the same endpoints connect through more than one independent route.",
        "label": "Test it",
        "check": "If one route disappeared, would the second still connect the exact same two ends through a different middle point?"
      }
    },
    "pentagon": {
      "name": "Perspective",
      "why": "Notice how one fixed part relates differently to two different neighbours.",
      "example": "The same upper tan strip sits in front of the wide green strip on the left and behind the narrow green strip on the right.",
      "check": "How did one part’s role change when you compared it against a second neighbour?",
      "note": "Nothing has to move for a relationship to invert. Changing which neighbour you use as your anchor flips what the exact same element does.",
      "stream": "A quiet hum feels loud beside total silence yet faint beside distant traffic—the sound itself never changed; only the anchor beside it did.",
      "teacherNote": "Imagining a floating camera orbiting a scene. Perspective here is purely relational: one fixed item holding opposite roles relative to two different anchors.",
      "relationships": [
        "The upper tan strip meets the wide green strip on the left.",
        "Relative to the wide green strip, the upper tan strip lies in front.",
        "That same upper tan strip meets the narrow green strip on the right.",
        "Relative to the narrow green strip, the upper tan strip lies behind.",
        "One unchanged strip holds opposite depth roles against two different anchors."
      ],
      "next": "On Chair A, the single break in the upper tan strip is third from the left post and second from the right post. On Chair B, it sits right beside the left post.",
      "bridge": "Measuring from the left post versus the right post gives two different readings of one fixed crossing, showing that position depends on the chosen origin.",
      "abstract": {
        "definition": "Perspective makes the reference explicit: the same element can hold opposite relational roles depending on which neighbour or origin it is measured against.",
        "label": "Test it",
        "check": "Keep one item completely fixed and compare it to two different neighbours—does its role reverse without the item itself changing?"
      }
    },
    "hexagon": {
      "name": "Mediation",
      "why": "Notice a middle part linking two others, and its relation on each side.",
      "example": "The two tan strips never touch. Through the wide green strip, upper tan covers green and green covers lower tan; through the narrow green strip, that order reverses.",
      "check": "What sat between two separate parts, and how did it relate differently to each side?",
      "note": "Triangle notices that three parts belong together; Hexagon tracks a directed two-step relay across a bridge—and notices that swapping the bridge can reverse the outcome.",
      "stream": "A silent room never directly causes unease—an unspoken thought sits between them: silence triggers the thought, and the thought tightens the chest. Swap the thought, and the same silence brings ease.",
      "teacherNote": "Assuming the two outer parts touch directly, or stopping at “all three go together” without naming the exact relation on each side of the middle part.",
      "relationships": [
        "The upper tan strip passes in front of the wide green strip.",
        "The wide green strip then passes in front of the lower tan strip.",
        "So the wide green relays depth from upper tan down to lower tan.",
        "The lower tan strip passes in front of the narrow green strip.",
        "The narrow green strip then passes in front of the upper tan strip.",
        "So the narrow green links the exact same tan pair in the opposite depth order."
      ],
      "next": "On Chair A, the second tan strip passes over the inner-right green strip and under the outer-right one. On Chair B, every tan strip lies in front of both right greens or behind both.",
      "bridge": "Each upright’s total count stays the same on both chairs, yet only Chair A has a tan strip mediating those two uprights in opposing depth order.",
      "abstract": {
        "definition": "Mediation specifies a bridge between two non-adjacent parts together with the distinct relation on each side of it—without collapsing them into a direct link.",
        "label": "Test it",
        "check": "Name A’s relation to the middle part M, then M’s relation to B. Does changing M change how A and B connect?"
      }
    },
    "heptagon": {
      "name": "Context",
      "why": "Notice how surroundings give an identical local detail a different role.",
      "example": "The upper tan strip divides two openings: the one below is woven on all four sides (interior), while the one above meets the wooden top rail (edge).",
      "check": "How did the surroundings change the role or meaning of one local detail?",
      "note": "Keep the focal element identical and widen attention to its frame. What borders it decides whether it sits at the centre or the edge, at a start or an end.",
      "stream": "The same brief silence inside a memory feels like relief right after good news, yet feels like dread right before a hard verdict—same pause, different frame.",
      "teacherNote": "Changing the focal detail itself instead of noticing how an unchanged detail shifts meaning solely because of what surrounds it.",
      "relationships": [
        "The upper tan strip forms the top border of the centre opening.",
        "That same strip forms the bottom border of the opening directly above.",
        "The wide green strip bounds both openings on the left.",
        "The narrow green strip bounds both openings on the right.",
        "The lower tan strip closes the centre opening below with woven banding.",
        "The wooden top rail closes the upper opening above with the outer frame.",
        "The identical tan divider separates an interior woven space from a frame-edge space."
      ],
      "next": "At the second green strip from the left, the upper tan strip is visible on both chairs. On Chair A, that patch ends a tan run; on Chair B, it starts one.",
      "bridge": "Locally, the crossing looks identical on both chairs. Only its immediate left and right neighbours reveal whether it closes a run or begins one.",
      "abstract": {
        "definition": "Context alters the role or status of an element while the element itself stays unchanged—turning an identical local patch into a start, an end, an interior, or a border.",
        "label": "Test it",
        "check": "Hold one small detail steady and look just outside its border: what changes about its meaning when you include its immediate frame?"
      }
    },
    "octagon": {
      "name": "Parallelism",
      "why": "Track two ordered patterns side by side to see if they shift together or opposite.",
      "example": "Reading left to right, the upper row switches tan to green while the lower row switches green to tan at the exact same uprights.",
      "check": "Reading two tracks in the same direction, where did they move together or in opposite ways?",
      "note": "Parallelism compares two sequences using the same direction and the same landmarks—letting you see immediately whether they move in phase or out of phase.",
      "stream": "As a scene replays from start to finish, your breathing speeds up at the exact moment your inner voice turns sharp—two separate tracks shifting at the same turning point.",
      "teacherNote": "Reading one track alone, or scanning two tracks in opposite directions. Keep direction and reference points aligned so you can compare how both change.",
      "relationships": [
        "On the left upright, the upper tan strip crosses in front.",
        "At that same upright, the lower tan strip crosses behind.",
        "Moving right to the narrow upright, the upper tan strip switches behind.",
        "At that same right upright, the lower tan strip switches in front.",
        "Read left to right, the upper row goes front then back.",
        "Read left to right, the lower row goes back then front.",
        "Both rows switch at the exact same two landmarks.",
        "Their shifts happen together in place but in opposite directions."
      ],
      "next": "Halfway across both chairs, the two lower tan bands both switch depth. On Chair A, one comes forward as the other drops behind; on Chair B, both drop behind together.",
      "bridge": "The switch occurs at the exact same midline on both chairs. Comparing both rows in the same direction separates opposing change on A from synchronized change on B.",
      "abstract": {
        "definition": "Parallelism compares two ordered sequences along matched positions and a shared direction, distinguishing where a change happens from whether the two tracks agree or oppose.",
        "label": "Test it",
        "check": "Line up two unfolding tracks on the same timeline or landmarks: at the same turning point, do they move in phase or out of phase?"
      }
    },
    "prism": {
      "name": "Correspondence",
      "why": "Notice when two unlike parts play the exact same ordered sequence of roles.",
      "example": "The upper tan strip read left to right and the right green strip read top to bottom both go over the first strip they meet, then under the second.",
      "check": "Which two unlike parts played matching ordered roles despite differing in look or kind?",
      "note": "Octagon compares parallel tracks of the same kind; Prism makes the leap to analogy—matching ordered roles across parts that differ in colour, direction, or domain.",
      "stream": "Hesitating before stepping into cold water and pausing before speaking an honest truth share the same sequence—brace, cross the threshold, settle—different worlds, matching roles.",
      "teacherNote": "Matching two things because they share a colour, label, or raw count. Correspondence matches ordered roles: reverse one reading direction and the match breaks.",
      "relationships": [
        "Read the upper tan strip from left to right: it meets the left green first.",
        "It meets the right green second.",
        "Its ordered pattern is over the first, then under the second.",
        "Now read the right green strip from top to bottom: it meets the upper tan first.",
        "It meets the lower tan second.",
        "Its ordered pattern is also over the first, then under the second.",
        "Upper tan and right green play the focal role in their respective readings.",
        "Their first crossings correspond because each focal strip lies in front.",
        "Their second crossings correspond because each focal strip lies behind."
      ],
      "next": "On Chair B, the lowest tan strip read left to right and the rightmost green strip read bottom to top both pass over two strips, then under two.",
      "bridge": "Colour and orientation differ, yet pairing each focal strip with its reading direction reveals an exact one-to-one role match that counts alone could never prove.",
      "abstract": {
        "definition": "A triangular prism links corresponding vertices across two triangles. Correspondence maps one ordered set of roles onto another across different kinds or directions.",
        "label": "Test it",
        "check": "Strip away surface look (colour, medium, direction): do the parts still map one-to-one in the exact same relational order?"
      }
    },
    "cube": {
      "name": "Alignment",
      "why": "Test whether a correspondence still holds across neighbours—and notice what breaks.",
      "example": "Pair diagonally opposite crossings (tan at upper-left and lower-right; green at upper-right and lower-left). Foreground colour and every neighbour link survive, while strip width does not.",
      "check": "When you extended a match to neighbouring parts, what stayed consistent and what broke?",
      "note": "Prism finds one matching role sequence; Cube checks systematicity—whether that mapping stays coherent across the wider neighbourhood and cleanly separates what survives from what does not.",
      "stream": "Comparing an argument to a storm: silence fits the lull and a sharp word fits the thunder—then checking the aftermath reveals where the analogy keeps fitting and where it stops.",
      "teacherNote": "Assuming that because one feature matches, every other feature must match too—or forcing a symmetry onto neighbours that breaks adjacency.",
      "relationships": [
        "Upper left and upper right are joined horizontally along the upper tan strip.",
        "Upper right and lower right are joined vertically along the narrow green strip.",
        "Lower right and lower left are joined horizontally along the lower tan strip.",
        "Lower left and upper left are joined vertically along the wide green strip.",
        "Pair upper left with lower right: both place tan in front.",
        "Pair upper right with lower left: both place green in front.",
        "Test horizontal adjacency: upper left → upper right maps cleanly to lower right → lower left.",
        "Test vertical adjacency: upper right → lower right maps cleanly to lower left → upper left.",
        "Foreground colour survives the diagonal pairing at all four crossings.",
        "Horizontal and vertical neighbour links both survive around the whole weave.",
        "Strip width does not survive: the wide left green pairs with the narrow right green.",
        "Alignment holds when you specify both the structure that survives and the detail that breaks."
      ],
      "next": "On Chair B, both lower tan strips read rightward match both right green strips read upward (over two, under two). Frame position locks the alignment: outer pairs with outer, inner with inner.",
      "bridge": "Crossing pattern alone leaves two ways to pair those rows and columns. Extending the check to the wooden frame resolves which strip aligns with which.",
      "abstract": {
        "definition": "A cube connects four positions on one face with four on another. Alignment checks whether a mapping preserves relationships consistently across neighbours—and names what falls outside it.",
        "label": "Test it",
        "check": "Extend your correspondence one step outward to neighbouring parts: which links survive intact, and which surface details do not?"
      }
    },
    "dodecahedron": {
      "name": "Architecture",
      "why": "Notice one shared structural piece that couples two neighbouring regions together.",
      "example": "The wide green strip is one physical divider: its left edge bounds the left opening and its right edge bounds the centre opening—moving it reshapes both spaces at once.",
      "check": "Which single shared piece coupled two neighbouring regions so neither could change alone?",
      "note": "Context (Heptagon) notices how surroundings change a detail’s meaning; Architecture notices structural coupling—a shared load-bearing wall, boundary, or constraint belonging to two regions at once.",
      "stream": "One habit—like staying up late—acts as a shared wall between two regions of your life: it shapes both morning focus and evening patience at the same time.",
      "teacherNote": "Noticing that two spaces look different because of their surroundings (Context) rather than locating the single shared member that physically or logically couples them.",
      "relationships": [],
      "meshNote": "Each numbered edge in the dodecahedron borders two pentagonal faces—mirroring how one shared structural member couples two neighbouring regions.",
      "next": "On both chairs, the rightmost green strip structurally divides the two rightmost openings just above the lowest tan strip—even though its upper end tucks behind tan on Chair A and stays in front on Chair B.",
      "bridge": "The local crossing flips between the two chairs, yet the underlying architecture stays identical: that same upright still couples those exact two neighbouring openings.",
      "abstract": {
        "definition": "Architecture tracks shared load-bearing members—just as every edge of a dodecahedron is shared by two pentagonal faces, coupling two neighbouring regions into one build.",
        "label": "Test it",
        "check": "Imagine shifting or removing one boundary or constraint: do two distinct regions or outcomes change together because they share it?"
      }
    },
    "icosahedron": {
      "name": "Duality",
      "why": "Flip figure and ground: read the gaps as the positions and the dividers as the links.",
      "example": "Four openings surround the upper-left crossing: side-by-side openings are one step apart across a strip, while diagonal openings are two steps apart through either shared neighbour.",
      "check": "When you read the gaps as the anchors and the dividers as the links, what stayed true?",
      "note": "Give each face a point. Connect two points when their faces share an edge. Each new link corresponds to one old edge, but it connects faces instead of corners.",
      "stream": "Hearing a melody through the pauses between notes, or noticing what is left unsaid in a conversation as the shape holding the spoken words apart.",
      "teacherNote": "Treating empty spaces as mere background, or assuming diagonal openings become direct neighbours just because one strip crosses in front.",
      "relationships": [],
      "meshNote": "Each of the dodecahedron’s 12 faces gives a vertex of the icosahedron. Its 20 vertices give 20 faces. Both shapes have 30 edges.",
      "next": "On both Chair A and Chair B, the centre opening and the one diagonally below-right share the exact same two side-neighbours (directly below and directly right).",
      "bridge": "Which strip sits in front changes between A and B, yet the dual map of neighbouring openings stays invariant—a diagonal step never collapses into a direct neighbour.",
      "abstract": {
        "definition": "The icosahedron is the geometric dual of the dodecahedron: faces become vertices and shared edges become links, revealing a second complete reading of the exact same structure.",
        "label": "Test it",
        "check": "Invert what you treat as foreground and background (objects vs. gaps, words vs. silences): which neighbourhood connections stay completely invariant?"
      }
    },
    "geodesic": {
      "name": "Resolution",
      "why": "Notice when a finer detail settles an ambiguity that a coarse view leaves open.",
      "example": "At the upper-right crossing, a coarse glance shows two bands meeting; the finer pale centre line runs straight through on the green strip and breaks on the tan strip, settling which is in front.",
      "check": "Which finer detail settled a relationship that stayed ambiguous at a coarser glance?",
      "note": "More detail is only higher resolution when it actually discriminates between real alternatives—like splitting a coarse mesh face to settle what happens inside it.",
      "stream": "At a coarse glance, a feeling reads simply as “stress”; zooming in one notch reveals a sharp edge of impatience versus a hollow drop of fatigue—a finer cue that changes the whole meaning.",
      "teacherNote": "Adding decorative detail that changes nothing. Fine texture is only genuine resolution when it decides between two live possibilities.",
      "relationships": [],
      "meshNote": "Subdividing each icosahedron edge at its midpoint raises resolution to 42 vertices, 120 edges and 80 triangular faces—adding finer distinctions inside the original regions.",
      "next": "A coarse look at the top row shows one green strip breaking the top tan on both chairs. Resolving which green it is (3rd on A, 1st on B) and checking its pale line at the bottom row settles them: unbroken in front on A, broken behind on B.",
      "bridge": "Neither the coarse count nor the top row alone distinguishes the weave. Only resolving the specific strip and its finer crossing cue on the bottom row separates A from B.",
      "abstract": {
        "definition": "Join the midpoints of all three sides of a triangular face to divide it into four smaller triangles. Which extra sample lets you tell two possible readings apart?",
        "label": "Test it",
        "check": "Does the finer detail you noticed actually rule out an alternative interpretation, or is it merely extra surface texture?"
      }
    },
    "sphere": {
      "name": "Wholeness",
      "why": "Notice a single global organisation holding across every part at once.",
      "example": "All four strips form one closed “passes in front of” loop: upper tan → wide green → lower tan → narrow green → back to upper tan.",
      "check": "What single global pattern or closed cycle held every part together as one whole?",
      "note": "Where Geodesic zooms in to resolve a local ambiguity, Sphere zooms all the way out—asking whether local links close into one global organisation across the entire weave.",
      "stream": "Seeing an entire mood as one self-closing loop—fatigue fuels doubt, doubt tightens the chest, tension drains energy, and low energy feeds fatigue—so you hold the whole cycle at once.",
      "teacherNote": "Mistaking a local cluster or shorter loop for the whole—or forcing a grand global pattern on a breath where only one clear link is present (a single clear link is always valid).",
      "relationships": [],
      "meshNote": "Sphere shares the finite 120-edge geodesic mesh; the shift here is from resolving a local detail to recognising a global organisation across the entire structure.",
      "next": "On Chair B, all eight strips join into one closed “passes in front of” loop visiting every strip once. On Chair A, both left green strips only come forward over the same tan strip, blocking a full circuit.",
      "bridge": "Both chairs have eight strips, nine four-strip loops, and eight six-strip loops—so local loops look identical. Only Chair B closes a full eight-strip loop, because Chair A’s shared bottleneck forces two uprights into the same turn.",
      "abstract": {
        "definition": "Sphere shifts attention from local cues to a global property of the entire system—here, whether local directed relations close into one complete circuit touching every part once.",
        "label": "Test it",
        "check": "Can you trace how every part participates in one global organisation—or spot the exact bottleneck that keeps the parts split into smaller loops?"
      }
    }
  };

  const HEART_SHAPES = {
  "circle": {
    "name": "Awareness in the heart",
    "label": "Heart awareness",
    "prompt": "Rest your awareness in the centre of your heart. Soften your chest and let the felt quality of love come forward. Breathe gently and stay with whatever you notice.",
    "practice": "Let awareness rest in the heart itself. Stay with the feeling as it emerges and changes.",
    "reflection": "What does love feel like in the heart right now? If it is subtle, stay with the subtlety without forcing it."
  },
  "half-circle": {
    "name": "Awareness and attention",
    "label": "Awareness · heart",
    "prompt": "Begin with love in the heart. Notice awareness itself, then notice where your attention rests on the heart. Gently move between the two while keeping the feeling available.",
    "practice": "Distinguish the wider field of awareness from its focus on the heart; notice how the two relate as you breathe.",
    "reflection": "Does your attention feel narrow or open? What changes in the feeling of love when awareness and heart focus meet?"
  },
  "triangle": {
    "name": "Heart, body and mind",
    "label": "Heart · body · mind",
    "prompt": "Begin with love in the heart. Notice your body and your thoughts alongside it, and gently bring your attention, body and mind into relationship with the feeling.",
    "practice": "Let the felt quality of love be present as you notice the rest of your body. If attention wanders into thought, return to the heart and reconnect without strain.",
    "reflection": "How does your body feel alongside the love in your heart? Does your mind feel settled, distracted or something else?"
  },
  "square": {
    "name": "Deepening love",
    "label": "Deepening",
    "prompt": "Begin with love in the heart and the connection between heart, body and mind. Gently lean into the feeling, allowing it to deepen or extend without forcing it.",
    "practice": "Stay with the quality you recognise. Give it room to develop through the breath, and notice whether it becomes fuller while remaining easy.",
    "reflection": "Is the feeling becoming fuller, subtler or staying the same? How does your body respond as you stay with it?"
  },
  "pentagon": {
    "name": "Intensity",
    "label": "Intensity",
    "prompt": "Bring love forward in the heart and notice its strength. Allow it to deepen gently or remain subtle, while staying connected to your body and mind.",
    "practice": "Explore intensity as a quality of your experience, not a target to achieve. Let your attention make room for changes rather than trying to manufacture them.",
    "reflection": "How strong or subtle is the feeling now? Does it stay comfortable as its intensity changes?"
  },
  "hexagon": {
    "name": "Time and rhythm",
    "label": "Rhythm",
    "prompt": "Sustain love in the heart across several natural breaths. Notice whether the felt signal stays steady, pulses, fades or returns.",
    "practice": "Let the breath support attention to the feeling. When it changes or fades, gently return to the heart and allow it to arise again.",
    "reflection": "How does the feeling change over time? Does it relate to the rhythm of your breathing?"
  },
  "heptagon": {
    "name": "Movement",
    "label": "Movement",
    "prompt": "Begin with love in the heart. Follow any movement or spreading of the feeling through the body, while keeping a connection with the heart.",
    "practice": "Notice movement if it is present; there is no need to make it move. You can return to the heart whenever your attention drifts.",
    "reflection": "Does the feeling stay in one place, spread or move? What changes where you notice it?"
  },
  "octagon": {
    "name": "Direction",
    "label": "Direction",
    "prompt": "As you sustain love in the heart, notice whether the feeling seems to move in a direction through your body. Let the movement be easy and unforced.",
    "practice": "Use the direction you notice as a guide for attention, then return to the heart and sense the connection again. Stillness is an experience too.",
    "reflection": "If the feeling moves, which way does it travel? What is different when it feels still?"
  },
  "prism": {
    "name": "Felt tone",
    "label": "Felt tone",
    "prompt": "Keep love in the heart and notice its felt tone alongside other sensations in your body. Allow mixed or subtle qualities to be present.",
    "practice": "Explore how the heart feeling and the rest of your experience sit together, without needing to change either one.",
    "reflection": "Does love feel warm, quiet, open or different today? Are other sensations pleasant, uncomfortable, neutral or mixed?"
  },
  "cube": {
    "name": "Impulse and choice",
    "label": "Impulse",
    "prompt": "Sustain love from the heart and notice any impulse it brings: a change in posture, a wish to move or a possible action.",
    "practice": "Notice the impulse as part of the experience. Keep the feeling in awareness and give yourself space to choose whether to respond.",
    "reflection": "What does this feeling incline you to do? Can you remain with it before choosing an action?"
  },
  "dodecahedron": {
    "name": "Coherence",
    "label": "Coherence",
    "prompt": "Bring love to awareness in the heart and notice how it relates to your body, thoughts and impulses. Let the parts of the experience come together gently.",
    "practice": "If one part feels different or unsettled, notice that too. Reconnect with the heart and observe what becomes more or less aligned.",
    "reflection": "Which parts of your experience feel in harmony? Is any part asking for a different kind of attention?"
  },
  "icosahedron": {
    "name": "Meaning",
    "label": "Meaning",
    "prompt": "Begin with the felt experience of love in the heart. Notice what meaning you give it while remaining in touch with the sensation itself.",
    "practice": "Let meaning emerge from the experience. You can explore more than one understanding while keeping the heart feeling present.",
    "reflection": "What does this feeling mean to you now? Does a different interpretation change how you experience it?"
  },
  "geodesic": {
    "name": "Clarity and uncertainty",
    "label": "Clarity",
    "prompt": "Return to love in the heart and distinguish what you can directly feel from what you are interpreting or expecting.",
    "practice": "Notice the qualities that are clear and allow uncertainty where the experience is less distinct. Keep the practice gentle.",
    "reflection": "What can you feel directly? What are you unsure about, and does that change as you stay with the heart?"
  },
  "sphere": {
    "name": "Whole-body responsiveness",
    "label": "Wholeness",
    "prompt": "Begin in the heart and let love be present as you include the whole body, your thoughts and your capacity to respond. Move between the heart and the whole experience with ease.",
    "practice": "Bring together the awareness, attention, quality, intensity, rhythm and other distinctions you have practised. Return to the heart whenever you wish to re-establish the feeling.",
    "reflection": "How does the whole experience respond when your attention returns to the heart? What helps the feeling remain available as you move through your experience?"
  }
};

  const LOCI_COURSE = [
  {
    "route": "oscillatory",
    "title": "Encode an entry",
    "description": "Give an experience a home in your memory palace. As the shapes progress, build cues around that same entry and practise what each cue brings back.",
    "first": "Choose a place for the first experience that arises. On the exhale, picture it there.",
    "firstExample": "Now encode a pencil at your doorstep. Let its point touch the step.",
    "lessons": {
      "circle": {
        "name": "Placement",
        "prompt": "Choose one place in your memory palace. On the exhale, place the experience there.",
        "example": "Imagine your front doorstep. Now encode a pencil there. Picture its point resting against the step.",
        "check": "On another breath, visit the doorstep. What did you put there?",
        "labels": []
      },
      "half-circle": {
        "name": "Distinction",
        "prompt": "Keep the pencil in its place and give it one cue of your own. Distinguish the action that starts recall from the pencil it brings back.",
        "example": "At the doorstep, imagine a pencil case. Forge one connection to the pencil. Opening the lid makes the pencil rise.",
        "check": "Picture the lid opening. Can you recall what rises?",
        "labels": [
          {
            "label": "Lid lifts pencil",
            "cue": "Open the case at the doorstep. Picture the pencil rising."
          }
        ]
      },
      "triangle": {
        "name": "System",
        "prompt": "Give the same experience three connections that work together. Make the result of one connection set up the next.",
        "example": "Keep the pencil at the doorstep. Opening the case lifts the pencil. Once upright, the pencil draws a line. When its tip reaches the end, it shuts the lid and slips back inside. You can run the sequence again by opening the case.",
        "check": "Hold the lid shut in imagination. Which later actions can still happen?",
        "labels": [
          {
            "label": "Lid lifts pencil",
            "cue": "Open the case at the doorstep. Picture the pencil rising."
          },
          {
            "label": "Pencil draws",
            "cue": "Let the raised pencil draw its line."
          },
          {
            "label": "Tip shuts lid",
            "cue": "Let the tip shut the case when the stroke ends."
          }
        ]
      },
      "square": {
        "name": "Network",
        "prompt": "Give the triangle’s system a fourth connection that opens another route through it.",
        "example": "At the doorstep, let the word “write” also raise the pencil. Opening the case or saying the word can now start the stroke. Both routes lead to the same line and the same closing lid.",
        "check": "Imagine the lid can no longer lift the pencil. How else could you start the stroke?",
        "labels": [
          {
            "label": "Lid lifts pencil",
            "cue": "Open the case at the doorstep. Picture the pencil rising."
          },
          {
            "label": "Pencil draws",
            "cue": "Let the raised pencil draw its line."
          },
          {
            "label": "Tip shuts lid",
            "cue": "Let the tip shut the case when the stroke ends."
          },
          {
            "label": "Voice lifts pencil",
            "cue": "Say “write” in imagination and let the pencil rise."
          }
        ]
      },
      "pentagon": {
        "name": "Perspective",
        "prompt": "Give the same experience a fifth connection that lets you recover a route from its other end.",
        "example": "Have the pencil mark the start of its line with a dot if the lid raised it or a star if your voice raised it. From the pencil’s starting position you can predict the mark. From the finished drawing you can read back how the pencil started.",
        "check": "Imagine a star on the line. Which route led to it?",
        "labels": [
          {
            "label": "Lid lifts pencil",
            "cue": "Open the case at the doorstep. Picture the pencil rising."
          },
          {
            "label": "Pencil draws",
            "cue": "Let the raised pencil draw its line."
          },
          {
            "label": "Tip shuts lid",
            "cue": "Let the tip shut the case when the stroke ends."
          },
          {
            "label": "Voice lifts pencil",
            "cue": "Say “write” in imagination and let the pencil rise."
          },
          {
            "label": "Start mark",
            "cue": "Read the dot or star to recover what raised the pencil."
          }
        ]
      },
      "hexagon": {
        "name": "Mediation",
        "prompt": "Give the experience a sixth connection that carries or changes the effect of another connection.",
        "example": "Slip a curved stencil under the pencil. The starting cue still raises it, but the stencil now steers its tip. Rotate the stencil at the doorstep and picture how the same cue produces a different stroke.",
        "check": "How could you alter the line while keeping its starting cue?",
        "labels": [
          {
            "label": "Lid lifts pencil",
            "cue": "Open the case at the doorstep. Picture the pencil rising."
          },
          {
            "label": "Pencil draws",
            "cue": "Let the raised pencil draw its line."
          },
          {
            "label": "Tip shuts lid",
            "cue": "Let the tip shut the case when the stroke ends."
          },
          {
            "label": "Voice lifts pencil",
            "cue": "Say “write” in imagination and let the pencil rise."
          },
          {
            "label": "Start mark",
            "cue": "Read the dot or star to recover what raised the pencil."
          },
          {
            "label": "Stencil guides tip",
            "cue": "Turn the stencil and watch the tip follow its curve."
          }
        ]
      },
      "heptagon": {
        "name": "Context",
        "prompt": "Give the experience a seventh connection that sets a condition for an existing action.",
        "example": "Let the surface change how the pencil follows the stencil. On plain paper it traces a smooth curve. On squared paper it traces the curve in little steps along the grid. Keep the starting cue and stencil the same as you switch surfaces.",
        "check": "Which part of the stroke depends on the surface beneath the pencil?",
        "labels": [
          {
            "label": "Lid lifts pencil",
            "cue": "Open the case at the doorstep. Picture the pencil rising."
          },
          {
            "label": "Pencil draws",
            "cue": "Let the raised pencil draw its line."
          },
          {
            "label": "Tip shuts lid",
            "cue": "Let the tip shut the case when the stroke ends."
          },
          {
            "label": "Voice lifts pencil",
            "cue": "Say “write” in imagination and let the pencil rise."
          },
          {
            "label": "Start mark",
            "cue": "Read the dot or star to recover what raised the pencil."
          },
          {
            "label": "Stencil guides tip",
            "cue": "Turn the stencil and watch the tip follow its curve."
          },
          {
            "label": "Surface sets rule",
            "cue": "Change from plain paper to squared paper and trace how the stroke changes."
          }
        ]
      },
      "octagon": {
        "name": "Parallel paths",
        "prompt": "Give the experience an eighth connection that lets one action produce two results you can follow separately.",
        "example": "Imagine a wax sheet beneath the paper. As the pencil follows the curve, it leaves a graphite line above and presses a groove below. Lift the paper and trace the same curve in the wax with your fingertip.",
        "check": "If the graphite smudges, which route still recovers the pencil’s movement?",
        "labels": [
          {
            "label": "Lid lifts pencil",
            "cue": "Open the case at the doorstep. Picture the pencil rising."
          },
          {
            "label": "Pencil draws",
            "cue": "Let the raised pencil draw its line."
          },
          {
            "label": "Tip shuts lid",
            "cue": "Let the tip shut the case when the stroke ends."
          },
          {
            "label": "Voice lifts pencil",
            "cue": "Say “write” in imagination and let the pencil rise."
          },
          {
            "label": "Start mark",
            "cue": "Read the dot or star to recover what raised the pencil."
          },
          {
            "label": "Stencil guides tip",
            "cue": "Turn the stencil and watch the tip follow its curve."
          },
          {
            "label": "Surface sets rule",
            "cue": "Change from plain paper to squared paper and trace how the stroke changes."
          },
          {
            "label": "Groove underneath",
            "cue": "Lift the paper and follow the pencil’s groove in the wax."
          }
        ]
      },
      "prism": {
        "name": "Correspondence",
        "prompt": "Organise connections around the same experience into two three-part systems. Add a bridge between each pair of matching roles.",
        "example": "At the doorstep, build a visible trace and a felt trace. In each, the pencil starts a trail, the stencil guides its course and the trail’s end cues a return to the pencil. Match the graphite start with the groove’s start, their curves with each other, and their ends with each other.",
        "check": "Enter through the groove’s curve. Which bridge brings you to the corresponding part of the graphite line?",
        "labels": [
          {
            "label": "Line starts",
            "cue": "Recover the first graphite mark where the pencil touched the sheet."
          },
          {
            "label": "Line curves",
            "cue": "Trace the line where the stencil turned the pencil."
          },
          {
            "label": "Line returns",
            "cue": "Follow the end of the graphite line back to the pencil that drew it."
          },
          {
            "label": "Groove starts",
            "cue": "Find the first dent made by the pencil in the wax."
          },
          {
            "label": "Groove curves",
            "cue": "Feel the bend pressed into the wax under the stencil."
          },
          {
            "label": "Groove returns",
            "cue": "Follow the groove’s end back to the pencil that pressed it."
          },
          {
            "label": "Match starts",
            "cue": "Match the first graphite mark to the first dent below it."
          },
          {
            "label": "Match curves",
            "cue": "Trace the visible curve and find its counterpart by touch."
          },
          {
            "label": "Match ends",
            "cue": "Lift the paper where the graphite stops. Find the groove’s end."
          }
        ]
      },
      "cube": {
        "name": "Alignment",
        "prompt": "Add a checking step to each trace. Match all four roles across the two traces, including the effect of each check.",
        "example": "Follow the pencil’s visible trail from its start, along its curve, to its end. Inspect it with your eye. Follow the wax trail the same way and check it with a fingertip. Match the starts, curves, ends and checks. Use the felt groove to guide the pencil where the graphite line has smudged.",
        "check": "If the stencil turned halfway through the stroke, where should both checks find the turn?",
        "labels": [
          {
            "label": "Line starts",
            "cue": "Recover the first graphite mark where the pencil touched the sheet."
          },
          {
            "label": "Line curves",
            "cue": "Trace the line where the stencil turned the pencil."
          },
          {
            "label": "Line ends",
            "cue": "Find where the pencil left the surface of the page."
          },
          {
            "label": "Eye checks",
            "cue": "Look for a gap in the graphite trail and bring the tip back to it."
          },
          {
            "label": "Groove starts",
            "cue": "Find the first dent made by the pencil in the wax."
          },
          {
            "label": "Groove curves",
            "cue": "Feel the bend pressed into the wax under the stencil."
          },
          {
            "label": "Groove ends",
            "cue": "Find where the pressure of the tip disappeared from the wax."
          },
          {
            "label": "Finger checks",
            "cue": "Check the groove with your fingertip. Feel for an interruption."
          },
          {
            "label": "Match starts",
            "cue": "Match the first graphite mark to the first dent below it."
          },
          {
            "label": "Match curves",
            "cue": "Trace the visible curve and find its counterpart by touch."
          },
          {
            "label": "Match ends",
            "cue": "Lift the paper where the graphite stops. Find the groove’s end."
          },
          {
            "label": "Match checks",
            "cue": "Use the fingertip’s route to guide the eye back to a smudge in the line."
          }
        ]
      },
      "dodecahedron": {
        "name": "Architecture",
        "prompt": "Join groups of associations around the same experience by giving neighbouring groups a shared connection. Work on one neighbouring pair at a time.",
        "example": "Build a five-link loop around the pencil. The tip follows the stencil, the stencil shapes the line, the line guides your eye, your eye finds a gap, and the gap calls the pencil back. Build a second loop through the same tip and stencil, then through the wax groove, your fingertip and a bump that calls the pencil back. The tip following the stencil belongs to both loops.",
        "check": "Start with the gap in the line. Which shared connection lets you cross into the groove?",
        "labels": [
          {
            "label": "Shared stencil",
            "cue": "Return to the tip following the stencil. Choose either the graphite loop or the wax loop."
          },
          {
            "label": "Visible loop",
            "cue": "Travel from pencil to stencil, line, eye and gap, then return to the pencil."
          },
          {
            "label": "Felt loop",
            "cue": "Travel from pencil to stencil, groove, fingertip and bump, then return to the pencil."
          }
        ]
      },
      "icosahedron": {
        "name": "Duality",
        "prompt": "Treat each group you built as one position. A connection shared by two groups now gives you a route between the groups themselves.",
        "example": "Give the pencil a third job, repairing the two copies. Let both the gap in the line and the bump in the wax cue the pencil to repair them. Now follow the groups. Drawing leads to embossing through the stencil. Embossing leads to repair through the bump. Repair leads back to drawing through the gap. The three jobs form a triangle.",
        "check": "Can you travel from drawing to repair directly, then take the longer route through embossing?",
        "labels": [
          {
            "label": "Drawing ↔ embossing",
            "cue": "Use the shared stencil to pass between drawing and embossing."
          },
          {
            "label": "Embossing ↔ repair",
            "cue": "Use the bump in the wax to enter the repair group."
          },
          {
            "label": "Repair ↔ drawing",
            "cue": "Use the gap in the line to move between repair and drawing."
          }
        ]
      },
      "geodesic": {
        "name": "Resolution",
        "prompt": "Refine a connection within a group by giving it a more precise cue in the middle. Keep both the broad route and its detail available.",
        "example": "Return to the gap that calls the pencil back. Imagine a red arrow pointing from the gap to the exact place for the tip to land. At a glance, the gap means “repair”. Up close, follow gap → arrow → landing point to recover where repair begins.",
        "check": "Move the arrow to the far end of the gap. Which detail of the pencil’s repair changes?",
        "labels": [
          {
            "label": "Broad cue",
            "cue": "Let the gap bring the whole repair action to mind."
          },
          {
            "label": "Exact cue",
            "cue": "Trace the arrow from the gap to the precise landing point for the pencil tip."
          },
          {
            "label": "Detail changes",
            "cue": "Turn the arrow around and recover the changed landing point."
          }
        ]
      },
      "sphere": {
        "name": "Wholeness",
        "prompt": "Recover the same working pattern through different associations around the original experience. Use one detail to check that the routes agree.",
        "example": "Enter by the pencil case at the doorstep. Follow the pencil through the stroke to the gap and its red arrow. Next enter by the wax groove. Follow the shared stencil to the line, find the gap and recover the same arrow. From either entry, place the pencil tip where repair should begin.",
        "check": "From each starting cue, can you recover the same landing point and explain how you got there?",
        "labels": [
          {
            "label": "Case entry",
            "cue": "Enter through the case and recover the gap and its arrow along the graphite route."
          },
          {
            "label": "Wax entry",
            "cue": "Enter through the groove and reach the same arrow by way of the stencil."
          },
          {
            "label": "Cross-check",
            "cue": "Starting from each route, place the pencil tip where the repair begins."
          }
        ]
      }
    }
  },
  {
    "route": "oscillatory-connections",
    "title": "Connect palace entries",
    "description": "Start by recalling each entry from its place. In the later shapes, invent cues that carry you from one stored entry to another. Follow a cue and see what it brings back.",
    "first": "Visit a place in your palace and recall its entry. If you are starting a new palace, place your first experience there on the exhale.",
    "firstExample": "Place a pencil at the doorway. On a later visit, picture the doorway and call the pencil to mind.",
    "lessons": {
      "circle": {
        "name": "Recall by place",
        "prompt": "Choose a location for an experience that arises in your stream. Let that location be your cue for recalling the experience.",
        "example": "Place a pencil in the doorway of your memory palace. Later, return in imagination to the doorway and recover the pencil.",
        "check": "When you visit the doorway, what comes back?",
        "labels": []
      },
      "half-circle": {
        "name": "Distinction",
        "prompt": "Give one stored experience a cue that retrieves another at its own location. Distinguish the cue you send from the memory it calls up.",
        "example": "When a bell has a place on your shelf, return to your pencil at the doorway. Imagine its tip drawing a bell. As the drawing takes shape, go to the shelf and hear the bell there.",
        "check": "Start at the pencil. Which detail tells you where to go next?",
        "labels": [
          {
            "label": "Draw the bell",
            "cue": "At the doorway, draw the bell with the pencil and visit its shelf."
          }
        ]
      },
      "triangle": {
        "name": "System",
        "prompt": "Make three connections that work in a loop. What comes back at one location supplies the cue for the next, until the last memory starts the sequence again.",
        "example": "Use the pencil at your doorway, the bell on your shelf and a lamp at your window. Let the pencil draw the bell, the bell’s ring light the lamp, and the lamp cast a pencil-shaped shadow back at the doorway. The shadow cues the next stroke.",
        "check": "Imagine the bell stays silent. Which part of the loop stops receiving its cue?",
        "labels": [
          {
            "label": "Draw the bell",
            "cue": "At the doorway, draw the bell with the pencil and visit its shelf."
          },
          {
            "label": "Ring for light",
            "cue": "At the shelf, let the bell ring and see the lamp light up at its own location."
          },
          {
            "label": "Cast the pencil",
            "cue": "At the lamp, let its shadow take the shape of the pencil in the doorway."
          }
        ]
      },
      "square": {
        "name": "Network",
        "prompt": "Give a memory two routes to the same destination. Use four connections so each route has its own middle cue.",
        "example": "At the pencil, choose a cue. Draw a bell and follow its ring to the lamp. Or draw a star on a map in your palace and follow the star to the same lamp. You now have two ways to retrieve the lamp from the pencil.",
        "check": "If the ringing no longer brings the lamp to mind, can you still reach it through the map?",
        "labels": [
          {
            "label": "Draw the bell",
            "cue": "At the doorway, draw the bell with the pencil and visit its shelf."
          },
          {
            "label": "Ring for light",
            "cue": "At the shelf, let the bell ring and see the lamp light up at its own location."
          },
          {
            "label": "Mark the map",
            "cue": "At the pencil, draw a star that appears on the map at its location."
          },
          {
            "label": "Follow the star",
            "cue": "At the map, follow its star to the lit lamp."
          }
        ]
      },
      "pentagon": {
        "name": "Perspective",
        "prompt": "Give the destination a fifth connection back to the starting point. Change where you enter the network and recover what each memory does from that position.",
        "example": "Keep both pencil-to-lamp routes, one through the bell and one through the map. Give the lamp a pencil-shaped shadow that calls you back to the doorway. From the pencil you choose a route. From the lamp you receive either route and send the next cue.",
        "check": "Enter at the lamp. What brings you there, and what can you call up from there?",
        "labels": [
          {
            "label": "Draw the bell",
            "cue": "At the doorway, draw the bell with the pencil and visit its shelf."
          },
          {
            "label": "Ring for light",
            "cue": "At the shelf, let the bell ring and see the lamp light up at its own location."
          },
          {
            "label": "Mark the map",
            "cue": "At the pencil, draw a star that appears on the map at its location."
          },
          {
            "label": "Follow the star",
            "cue": "At the map, follow its star to the lit lamp."
          },
          {
            "label": "Cast the pencil",
            "cue": "At the lamp, let its shadow take the shape of the pencil in the doorway."
          }
        ]
      },
      "hexagon": {
        "name": "Mediation",
        "prompt": "Develop six connections by giving one route a relay. Let a memory in the middle translate the cue it receives into a different cue.",
        "example": "Keep the map route and the lamp’s shadow returning to the pencil. Change the bell route. Let the bell shake a mirror at another location, then let its flash light the lamp. Sound calls up the mirror, and reflected light calls up the lamp.",
        "check": "Start with the ring. Which memory turns it into the cue that retrieves the lamp?",
        "labels": [
          {
            "label": "Draw the bell",
            "cue": "At the doorway, draw the bell with the pencil and visit its shelf."
          },
          {
            "label": "Shake the mirror",
            "cue": "At the bell, let its ring shake the mirror at its location."
          },
          {
            "label": "Reflect light",
            "cue": "At the mirror, see the shaking glass flash and call up the lamp."
          },
          {
            "label": "Mark the map",
            "cue": "At the pencil, draw a star that appears on the map at its location."
          },
          {
            "label": "Follow the star",
            "cue": "At the map, follow its star to the lit lamp."
          },
          {
            "label": "Cast the pencil",
            "cue": "At the lamp, let its shadow take the shape of the pencil in the doorway."
          }
        ]
      },
      "heptagon": {
        "name": "Context",
        "prompt": "Give a seventh connection a condition. The context you choose determines when another route is useful.",
        "example": "Keep the pencil, bell, mirror, lamp and map routes. Visit a clock stored elsewhere in your palace. Make its noon chime wake the star on the map. At noon, the map gives a clear route to the lamp. At other times, use the bell and mirror.",
        "check": "Picture the clock at noon and then at dusk. Which route works in each setting?",
        "labels": [
          {
            "label": "Draw the bell",
            "cue": "At the doorway, draw the bell with the pencil and visit its shelf."
          },
          {
            "label": "Shake the mirror",
            "cue": "At the bell, let its ring shake the mirror at its location."
          },
          {
            "label": "Reflect light",
            "cue": "At the mirror, see the shaking glass flash and call up the lamp."
          },
          {
            "label": "Mark the map",
            "cue": "At the pencil, draw a star that appears on the map at its location."
          },
          {
            "label": "Follow the star",
            "cue": "At the map, follow its star to the lit lamp."
          },
          {
            "label": "Cast the pencil",
            "cue": "At the lamp, let its shadow take the shape of the pencil in the doorway."
          },
          {
            "label": "Noon wakes the map",
            "cue": "At the clock, let its noon chime wake the star on the map."
          }
        ]
      },
      "octagon": {
        "name": "Parallelism",
        "prompt": "Coordinate two routes with eight connections. Give each route its own start signal, let them run separately and recover where they meet.",
        "example": "Keep noon as the clock’s cue for the map. Give dusk a second cue from the clock, a chime that rings the bell. Follow the map’s star to the lamp on one pass and the bell’s ring through the mirror to the lamp on another. The pencil can still call up either route.",
        "check": "Which cue belongs to both routes at their destination? Which cues belong to just one route?",
        "labels": [
          {
            "label": "Draw the bell",
            "cue": "At the doorway, draw the bell with the pencil and visit its shelf."
          },
          {
            "label": "Shake the mirror",
            "cue": "At the bell, let its ring shake the mirror at its location."
          },
          {
            "label": "Reflect light",
            "cue": "At the mirror, see the shaking glass flash and call up the lamp."
          },
          {
            "label": "Mark the map",
            "cue": "At the pencil, draw a star that appears on the map at its location."
          },
          {
            "label": "Follow the star",
            "cue": "At the map, follow its star to the lit lamp."
          },
          {
            "label": "Cast the pencil",
            "cue": "At the lamp, let its shadow take the shape of the pencil in the doorway."
          },
          {
            "label": "Noon wakes the map",
            "cue": "At the clock, let its noon chime wake the star on the map."
          },
          {
            "label": "Dusk rings the bell",
            "cue": "At the clock, let dusk set the bell ringing on the shelf."
          }
        ]
      },
      "prism": {
        "name": "Correspondence",
        "prompt": "Give two three-link systems three bridges. Match memories that do the same job so you can move between the systems at that point.",
        "example": "Make the pencil draw the bell, the bell light the lamp, and the lamp cast the pencil’s shadow. At other loci, make a drum wake a bird, the bird call up the sun, and the sun dry the drumskin for another beat. Pair pencil with drum as starters, bell with bird as callers, and lamp with sun as lights.",
        "check": "Start at the bell and cross to the bird. What should the bird call up next?",
        "labels": [
          {
            "label": "Draw",
            "cue": "Draw the bell with the pencil."
          },
          {
            "label": "Ring",
            "cue": "Let the ringing bell light the lamp."
          },
          {
            "label": "Cast a shadow",
            "cue": "Make the lamp cast the pencil’s shadow."
          },
          {
            "label": "Beat",
            "cue": "Let a beat of the drum wake the bird."
          },
          {
            "label": "Call",
            "cue": "Let the bird call up the sun."
          },
          {
            "label": "Dry the skin",
            "cue": "Feel the sun dry the drumskin for another beat."
          },
          {
            "label": "Starters",
            "cue": "Cross from pencil to drum to start the other loop."
          },
          {
            "label": "Callers",
            "cue": "Cross from ringing bell to singing bird to recover the other call."
          },
          {
            "label": "Lights",
            "cue": "Cross from lamp to sun to find the light in the other loop."
          }
        ]
      },
      "cube": {
        "name": "Alignment",
        "prompt": "Match two four-link networks in four places. Use the bridges to predict how a route in one network continues in the other.",
        "example": "Let the pencil reach the lamp through the bell or the map. In another part of the palace, let a drum call up either a bird that sings to the sun or a compass whose needle points to the sun. Pair pencil–drum, bell–bird, map–compass and lamp–sun. A choice of sound or direction now carries over when you cross.",
        "check": "Take the map route, cross to the compass and follow its needle. Do you reach the counterpart of the lamp?",
        "labels": [
          {
            "label": "Draw bell",
            "cue": "Draw the bell with the pencil."
          },
          {
            "label": "Ring for lamp",
            "cue": "Let the bell’s ring bring back the lamp."
          },
          {
            "label": "Draw map",
            "cue": "Draw a star and see it appear on the map."
          },
          {
            "label": "Find lamp",
            "cue": "Let the map’s star show the way to the lamp."
          },
          {
            "label": "Beat for bird",
            "cue": "A quick drumbeat wakes the bird."
          },
          {
            "label": "Sing for sun",
            "cue": "The bird sings and the sun rises."
          },
          {
            "label": "Beat for compass",
            "cue": "A slow drumbeat turns the compass needle."
          },
          {
            "label": "Point to sun",
            "cue": "The needle points to the rising sun."
          },
          {
            "label": "Starters",
            "cue": "Move between pencil and drum to choose a route in either network."
          },
          {
            "label": "Sound cues",
            "cue": "Move between bell and bird to switch sound routes."
          },
          {
            "label": "Direction cues",
            "cue": "Move between map and compass to switch direction routes."
          },
          {
            "label": "Destinations",
            "cue": "Move between lamp and sun to check both destinations."
          }
        ]
      },
      "dodecahedron": {
        "name": "Architecture",
        "prompt": "Build five-link routes that share cues along their edges. A shared cue lets you cross from one whole route into its neighbour. Twelve neighbouring pentagons share thirty distinct connections.",
        "example": "Use a drawing route in which pencil calls bell, bell shakes mirror, mirror lights lamp, lamp reveals map and map guides pencil. Build a timing route around the same pencil-to-bell cue. This time the bell wakes a clock, the clock opens a gate, the gate frees a bird and the bird carries the pencil home.",
        "check": "When the pencil draws the bell, can you choose between the drawing route and the timing route?",
        "labels": [
          {
            "label": "Shared edges",
            "cue": "Bring back the pencil drawing the bell. Both pentagons use this connection."
          },
          {
            "label": "Neighbouring routes",
            "cue": "At the bell, recall what follows in Drawing and what follows in Timing."
          },
          {
            "label": "Crossings",
            "cue": "Follow the pencil to the bell in Drawing, then let it wake the clock in Timing."
          }
        ]
      },
      "icosahedron": {
        "name": "Duality",
        "prompt": "Give each five-link route a name. Treat each route as one place in a larger map and each shared cue as a crossing. A meeting of three routes becomes a triangle.",
        "example": "Name the two routes Drawing and Timing. For a Delivery pentagon, link map to road, road to parcel and parcel to bird. Close it with the bird carrying the pencil and the map guiding the pencil. Cross from Drawing to Timing at the drawn bell, from Timing to Delivery at the carrying bird, and from Delivery to Drawing at the guiding map.",
        "check": "Travel the triangle of route names. Can you recover the precise cue at each crossing?",
        "labels": [
          {
            "label": "Drawing",
            "cue": "Enter Drawing through the map guiding the pencil."
          },
          {
            "label": "Timing",
            "cue": "Enter Timing through the pencil drawing the bell."
          },
          {
            "label": "Delivery",
            "cue": "Enter Delivery through the bird carrying the pencil."
          }
        ]
      },
      "geodesic": {
        "name": "Resolution",
        "prompt": "Give each crossing a midpoint at a remembered location. Split a crossing into two steps and join the midpoints around a triangle. The full mesh has 120 connections across 80 small triangles.",
        "example": "Refine the Drawing-to-Timing crossing with a tuning fork at a stair. Let the pencil’s drawing of a bell wake the fork there. Give its hum the job of calling up the timing route’s bell. Give the other two crossings their own midpoints, then make a cue between each pair of midpoints.",
        "check": "At the stair, can you recover what calls up the tuning fork and what its hum calls up in turn?",
        "labels": [
          {
            "label": "Subdivide",
            "cue": "Let the drawing of the bell wake a tuning fork at a stair."
          },
          {
            "label": "Join midpoints",
            "cue": "Join the fork to the midpoints of both neighbouring crossings."
          },
          {
            "label": "Recover the crossing",
            "cue": "Follow the fork’s hum to the bell in the timing route."
          }
        ]
      },
      "sphere": {
        "name": "Wholeness",
        "prompt": "Use the same 120 connections from different starting locations. Check whether you can recover a dependency and its consequences wherever you enter.",
        "example": "Enter through the drawing pencil and follow the bell image to the tuning fork, then its hum into Timing. Enter again through the timing clock and trace back to the same fork. Imagine the fork falls silent. From either starting point you can recover the crossing that needs a new cue.",
        "check": "Choose a distant starting location. Can you recover the same interrupted crossing and find a route through Delivery?",
        "labels": [
          {
            "label": "Enter anywhere",
            "cue": "Enter through the clock and recover the timing bell."
          },
          {
            "label": "Trace dependence",
            "cue": "Trace the timing bell back through the fork to the drawing that set it humming."
          },
          {
            "label": "Find a detour",
            "cue": "When the fork falls silent, cross from Drawing to Delivery at the map and from Delivery to Timing at the bird."
          }
        ]
      }
    }
  },
  {
    "route": "oscillatory-combined",
    "title": "Combined practice",
    "description": "Give an entry its own cues, then use those cues to reach other entries at their places. Each shape gives you a way to organise the journey and test your return.",
    "first": "Choose a place in your palace. As the first experience arises, place it there on the exhale.",
    "firstExample": "Picture a pencil leaning against your doorway. Take a moment to fix its position in memory.",
    "lessons": {
      "circle": {
        "name": "Placement",
        "prompt": "Give the experience that arises a place of its own. Practise returning to that place and recalling what you put there.",
        "example": "Now encode a pencil at your doorway. Picture it leaning against the frame. Return to the doorway on a later breath and recall the pencil.",
        "check": "What comes back when you picture the doorway?",
        "labels": []
      },
      "half-circle": {
        "name": "Distinction",
        "prompt": "Give the current memory one association. Use that association as a cue to travel to a different entry in your palace.",
        "example": "At the doorway, give the pencil the association “drawing”. When a sheet of paper appears on another breath, encode it at your window. Imagine a stroke running from the pencil to that sheet. Now “drawing” can take you from the doorway to the window.",
        "check": "Can you recall the pencil’s association, then follow it to the paper’s own location?",
        "labels": [
          {
            "label": "Drawing",
            "cue": "Touch the pencil’s “drawing” cue and follow its stroke to the paper at the window."
          }
        ]
      },
      "triangle": {
        "name": "System",
        "prompt": "Give one entry three associations that work together. Use them to build a loop in which the result of one connection guides what happens next.",
        "example": "At the pencil, build the cues “draw”, “measure” and “adjust” over successive visits. When a ruler has its own place, forge the loop. Let the pencil draw a line on the paper, let the line call up the ruler, and let the ruler send the pencil back to lengthen a short line.",
        "check": "Picture the line measuring long enough. What does the ruler now tell the pencil to do?",
        "labels": [
          {
            "label": "Draw",
            "cue": "Let the pencil call up the line on the paper."
          },
          {
            "label": "Measure",
            "cue": "Let the line call up the ruler to check its length."
          },
          {
            "label": "Adjust",
            "cue": "Use the ruler reading to tell the pencil whether to lengthen the line."
          }
        ]
      },
      "square": {
        "name": "Network",
        "prompt": "Give one memory four cues that form two routes to the same destination. Build each link at its own pace.",
        "example": "At the pencil, keep four cues for a drawn line, its length, a row of dots and their spacing. From the pencil, imagine drawing on the paper, then use the line’s length to call up the ruler. A second route goes through a pegboard stored at its own place. The pencil dots its holes and the gaps call up the ruler.",
        "check": "Start at the pencil and reach the ruler through the pegboard. Can you return through the paper?",
        "labels": [
          {
            "label": "Draw line",
            "cue": "Follow the pencil stroke to the paper."
          },
          {
            "label": "Measure line",
            "cue": "Trace the drawn line to the ruler and recall its length."
          },
          {
            "label": "Mark dots",
            "cue": "Follow the pencil’s dot to a hole in the pegboard."
          },
          {
            "label": "Measure gaps",
            "cue": "Use the gap between holes to call up the ruler."
          }
        ]
      },
      "pentagon": {
        "name": "Perspective",
        "prompt": "Give a memory five cues for a task. Use the cues to connect palace entries, then recover the same connection from a different starting point.",
        "example": "At the pencil, build the cues sketch, size, cut, fit and revise. Use them to travel from pencil to plan, plan to ruler, ruler to saw, saw to shelf and shelf back to pencil. From the plan, the ruler tells you how long to cut. From the fitted shelf, that measurement explains why it fits.",
        "check": "Recall the cut from the plan’s location, then from the shelf’s. What question does it answer at each?",
        "labels": [
          {
            "label": "Sketch",
            "cue": "Use the pencil to recall the shelf plan."
          },
          {
            "label": "Size",
            "cue": "Use the plan to retrieve the ruler setting."
          },
          {
            "label": "Cut",
            "cue": "Use the ruler setting to guide the saw."
          },
          {
            "label": "Fit",
            "cue": "Follow the saw cut to the shelf that must fit."
          },
          {
            "label": "Revise",
            "cue": "Let the shelf’s fit cue the pencil to revise the plan."
          }
        ]
      },
      "hexagon": {
        "name": "Mediation",
        "prompt": "Give the current memory six cues and use one of them to carry an instruction between two other entries.",
        "example": "Give the pencil six cues for sketching, sizing, transferring, cutting, fitting and revising. Follow them from pencil to plan, ruler, template, saw and shelf, then back to pencil. At the template’s place, imagine the ruler setting its width. At the saw’s place, let the template guide the cut.",
        "check": "Change the width of the template in memory. Which cut changes, and which measurement on the plan stays the same?",
        "labels": [
          {
            "label": "Sketch",
            "cue": "Use the pencil to retrieve the plan."
          },
          {
            "label": "Size",
            "cue": "Retrieve the required width from the plan."
          },
          {
            "label": "Transfer",
            "cue": "Carry that width from the ruler to the template."
          },
          {
            "label": "Cut",
            "cue": "Use the template to guide the saw cut."
          },
          {
            "label": "Fit",
            "cue": "Recall the shelf the saw must cut to fit."
          },
          {
            "label": "Revise",
            "cue": "Use the shelf’s fit to guide the next pencil mark."
          }
        ]
      },
      "heptagon": {
        "name": "Context",
        "prompt": "Give a memory seven connected cues, including a condition that changes how one of the links should be read.",
        "example": "At the pencil, attach sketch, setting, span, transfer, cut, fit and revise. Use the setting cue to visit the alcove where the shelf belongs. Carry its span to the plan and ruler, then through the template and saw to the shelf. A shelf cut to the same length fits snugly in one alcove and leaves a gap in a wider one.",
        "check": "Keep the cut fixed and imagine a wider alcove. Which part of the fitting instruction must you revise?",
        "labels": [
          {
            "label": "Sketch",
            "cue": "Give the pencil a sketch of the shelf."
          },
          {
            "label": "Setting",
            "cue": "Use the sketch to recall the alcove where the shelf will fit."
          },
          {
            "label": "Span",
            "cue": "Use the alcove width to recall the ruler setting."
          },
          {
            "label": "Transfer",
            "cue": "Transfer that width from ruler to template."
          },
          {
            "label": "Cut",
            "cue": "Use the template to recall the saw cut."
          },
          {
            "label": "Fit",
            "cue": "Check the cut shelf against the alcove."
          },
          {
            "label": "Revise",
            "cue": "Let a gap cue the pencil to revise the sketch."
          }
        ]
      },
      "octagon": {
        "name": "Parallelism",
        "prompt": "Give one entry two sequences of four cues. Send both through the palace from the same starting point and compare their results.",
        "example": "At the pencil, build a route through sketch, ruler and saw to the fitted shelf. Build a second through tracing, template and file to the same shelf. Give each step a job. The first route transfers a measured width. The second copies the outline of the wall.",
        "check": "Imagine a curved wall. Which route carries the curve through to the shelf edge?",
        "labels": [
          {
            "label": "Sketch",
            "cue": "Follow the pencil to the dimensioned sketch."
          },
          {
            "label": "Read size",
            "cue": "Carry the width on the sketch to the ruler."
          },
          {
            "label": "Set saw",
            "cue": "Use the ruler setting to position the saw."
          },
          {
            "label": "Fit cut",
            "cue": "Recall the shelf cut to that width."
          },
          {
            "label": "Trace",
            "cue": "Follow the pencil to a tracing of the wall."
          },
          {
            "label": "Copy contour",
            "cue": "Use the tracing to recall the template contour."
          },
          {
            "label": "Guide file",
            "cue": "Use the template to guide the file."
          },
          {
            "label": "Fit edge",
            "cue": "Recall the shelf edge filed to that contour."
          }
        ]
      },
      "prism": {
        "name": "Correspondence",
        "prompt": "Organise the cues attached to one memory into two working triangles. Join their corresponding roles with three bridges in the palace.",
        "example": "At the pencil, recall the loop “draw, measure, adjust” through paper and ruler. Build its outdoor counterpart around chalk, pavement and measuring tape. Link pencil with chalk as markers, paper with pavement as surfaces, and ruler with tape as measures. Develop one of these links on a visit.",
        "check": "Cross from ruler to tape. Which memory now receives the instruction to correct the line?",
        "labels": [
          {
            "label": "Draw line",
            "cue": "Recall the line the pencil draws on the paper."
          },
          {
            "label": "Measure line",
            "cue": "Use the line on paper to call up the ruler."
          },
          {
            "label": "Adjust pencil",
            "cue": "Let the ruler guide the next pencil mark."
          },
          {
            "label": "Draw stripe",
            "cue": "Recall the stripe the chalk draws on the pavement."
          },
          {
            "label": "Measure stripe",
            "cue": "Use the stripe to call up the measuring tape."
          },
          {
            "label": "Adjust chalk",
            "cue": "Let the tape guide the next chalk mark."
          },
          {
            "label": "Markers",
            "cue": "Cross between pencil and chalk through their shared job of marking."
          },
          {
            "label": "Surfaces",
            "cue": "Cross between paper and pavement through their shared job of receiving the line."
          },
          {
            "label": "Measures",
            "cue": "Cross between ruler and tape through their shared job of checking length."
          }
        ]
      },
      "cube": {
        "name": "Alignment",
        "prompt": "Keep two four-link networks in mind through one entry. Pair their four positions, then check that the same routes work in both.",
        "example": "At the pencil, recall two ways to reach the ruler, through paper or through the pegboard. For the chalk, build the matching routes to the tape through a slate or a tile grid. Match pencil to chalk, paper to slate, pegboard to tiles and ruler to tape. Carry one cue across and try its route.",
        "check": "If the pegboard route uses the spacing between dots, what should the corresponding route measure on the tiles?",
        "labels": [
          {
            "label": "Draw line",
            "cue": "Take the pencil route through the paper."
          },
          {
            "label": "Measure line",
            "cue": "Follow the drawn line from paper to ruler."
          },
          {
            "label": "Mark dots",
            "cue": "Take the pencil route through the pegboard."
          },
          {
            "label": "Measure gaps",
            "cue": "Follow the gaps between holes to the ruler."
          },
          {
            "label": "Draw stripe",
            "cue": "Take the chalk route through the slate."
          },
          {
            "label": "Measure stripe",
            "cue": "Follow the chalk stripe from slate to tape."
          },
          {
            "label": "Mark tiles",
            "cue": "Take the chalk route through the tile grid."
          },
          {
            "label": "Measure spacing",
            "cue": "Follow the spacing of the tiles to the tape."
          },
          {
            "label": "Markers",
            "cue": "Cross between pencil and chalk."
          },
          {
            "label": "Drawing surfaces",
            "cue": "Match the paper route to the slate route."
          },
          {
            "label": "Grids",
            "cue": "Match the pegboard route to the tile route."
          },
          {
            "label": "Measures",
            "cue": "Cross between ruler and tape and check what was measured."
          }
        ]
      },
      "dodecahedron": {
        "name": "Architecture",
        "prompt": "Organise one memory’s cues into groups of five. In the palace, give two neighbouring groups a shared link whose meaning matters to both.",
        "example": "At the pencil, build one group of cues for a shelf plan and another for a curtain plan. Trace one loop through pencil, plan, ruler, saw and shelf. Trace the other through window, plan, ruler, cloth and curtain. Use plan → ruler in both loops to recall the same window width.",
        "check": "Revise the width on the plan. Starting from the ruler, recover the new shelf cut and the new cloth cut.",
        "labels": [
          {
            "label": "Shelf plan",
            "cue": "Recall the pencil, plan, ruler, saw and shelf loop."
          },
          {
            "label": "Shared width",
            "cue": "At the shared plan–ruler link, retrieve the same width from either group."
          },
          {
            "label": "Curtain plan",
            "cue": "Recall the window, plan, ruler, cloth and curtain loop."
          }
        ]
      },
      "icosahedron": {
        "name": "Duality",
        "prompt": "Let a cue on the current entry stand for an entire group of connections. Use a link shared by two groups to move between them.",
        "example": "At the pencil, let “shelf”, “curtain” and “caption” cue whole groups. Shelf and curtain plans share plan → ruler. The shelf and caption groups share pencil → plan. The caption and curtain groups share window → plan. These three meeting points let you travel in a triangle from one group to the next.",
        "check": "Begin in the caption group and reach the shelf group through the curtain group. Which shared link permits each crossing?",
        "labels": [
          {
            "label": "Plan and ruler",
            "cue": "Use this shared link to cross between the shelf and curtain groups."
          },
          {
            "label": "Pencil and plan",
            "cue": "Use this shared link to cross between the caption and shelf groups."
          },
          {
            "label": "Window and plan",
            "cue": "Use this shared link to cross between the curtain and caption groups."
          }
        ]
      },
      "geodesic": {
        "name": "Resolution",
        "prompt": "Refine one association at a time. Give a link between palace entries a cue in the middle that preserves a detail you would otherwise lose.",
        "example": "At the pencil, refine “size” into “read the scale, then measure”. At the plan’s location, use its scale marking to reach the ruler. A two-centimetre line on a plan drawn at one tenth scale now calls up a twenty-centimetre cut. Use this finer route in the shelf and curtain plans.",
        "check": "Keep the drawn line at two centimetres. If each centimetre now represents twenty, what full-size length should the ruler show?",
        "labels": [
          {
            "label": "Read scale",
            "cue": "At the plan, retrieve the scale that converts drawing length to full size."
          },
          {
            "label": "Measure line",
            "cue": "Use the ruler to recover the length drawn on the plan."
          },
          {
            "label": "Recover full size",
            "cue": "Apply the scale to recover the actual shelf length."
          }
        ]
      },
      "sphere": {
        "name": "Wholeness",
        "prompt": "Use the cues on one entry to enter the whole map, then enter elsewhere and see whether you can recover the same dependency.",
        "example": "Begin at the pencil. Use “size” to recall the plan’s scale, then the ruler and the shelf cut. Begin again at the shelf and trace its length back through the ruler to the same scale on the plan. Both journeys should recover the same cut and its reason.",
        "check": "Change the scale marking. Follow both routes again. Do you arrive at the same revised length?",
        "labels": [
          {
            "label": "From pencil",
            "cue": "Travel from the pencil through the plan and ruler to the cut shelf."
          },
          {
            "label": "From shelf",
            "cue": "Trace the cut shelf back through the ruler to the plan."
          },
          {
            "label": "Check agreement",
            "cue": "Recover the same scale and length from both starting points."
          }
        ]
      }
    }
  }
];

  const FEELING_AND_STORY = {
  "circle": {
    "freq": {
      "why": "Rest your attention in your heart. As you breathe, find one quality in the feeling of love.",
      "example": "You might notice a little warmth in the middle of your chest. Stay with it for one easy breath.",
      "check": "What word comes closest to what you feel?"
    },
    "unitive": {
      "why": "Picture two things that go together. Notice how you feel as you watch.",
      "example": "Picture a blanket keeping a kitten warm. You might feel cosy too.",
      "check": "What is the blanket doing for the kitten?"
    }
  },
  "half-circle": {
    "freq": {
      "why": "Use the two halves to tell apart two qualities of the same feeling.",
      "example": "Love might feel both warm and tender. Attend to the warmth, then to the tenderness.",
      "check": "What lets you tell one quality from the other?"
    },
    "unitive": {
      "why": "Keep the same two things in mind. Look for two ways they go together.",
      "example": "Picture your hand around a mug. The mug warms your hand. Your hand keeps the mug steady.",
      "check": "What does the mug do for your hand? What does your hand do for the mug?"
    }
  },
  "triangle": {
    "freq": {
      "why": "Give each corner a quality you notice as you stay with love. Feel how they fit together.",
      "example": "Your chest might feel warm, soft and open. Follow the softness for a breath and see what happens to the warmth and openness.",
      "check": "When one quality changes, can you still feel the others?"
    },
    "unitive": {
      "why": "Pick three things in your picture. See how each one goes with the other two.",
      "example": "Imagine tossing a ball for a dog. The dog catches it and brings it back. How might you feel as you watch?",
      "check": "Who brings the ball back to you?"
    }
  },
  "square": {
    "freq": {
      "why": "Follow a felt quality around the square. At each side, notice what else is present.",
      "example": "As you soften your chest, you might find it easier to feel warmth. Breathe with that warmth, then return to the softness.",
      "check": "How does the first quality feel when you come back to it?"
    },
    "unitive": {
      "why": "Follow the four sides like a story that comes back to where it began.",
      "example": "Imagine tossing a ball to a dog. The dog takes it to your friend, who hands it back to you.",
      "check": "If the dog keeps the ball, who is waiting for it?"
    }
  },
  "pentagon": {
    "freq": {
      "why": "Choose one quality as your starting point. Notice the heart feeling from there, then start elsewhere.",
      "example": "Attend first to the warmth of love, then to its stillness. See what comes forward each time.",
      "check": "Which part of the feeling is clearer from each starting point?"
    },
    "unitive": {
      "why": "Choose who gets to look. Picture what they see and how it might feel to be there.",
      "example": "A child waits at the top of the slide. You see the long queue. From the child's place, you see how far down the ground looks.",
      "check": "What might you say to the child now?"
    }
  },
  "hexagon": {
    "freq": {
      "why": "As love deepens, notice the small change between one felt quality and the next.",
      "example": "Perhaps your chest softens as you breathe out, and only then do you notice warmth spreading.",
      "check": "What could you feel in the moment before the change?"
    },
    "unitive": {
      "why": "Follow what carries something from one part of your picture to another.",
      "example": "Your friend is cold. You pass a coat to your sister. She gives it to your friend. Picture where the warm coat goes.",
      "check": "Who helped your kindness reach your friend?"
    }
  },
  "heptagon": {
    "freq": {
      "why": "Stay with one quality of love while you widen your attention to the rest of your body.",
      "example": "There may be tenderness in your chest and tightness in your shoulders. Notice how the tenderness feels as your shoulders settle.",
      "check": "What stays the same as you take in more of what you feel?"
    },
    "unitive": {
      "why": "Pick one bit of your picture. Find the story around it.",
      "example": "You see a friend crying. Then you remember seeing their tower wobble and fall. You sit beside them.",
      "check": "What happened before you arrived that helps you understand your friend?"
    }
  },
  "octagon": {
    "freq": {
      "why": "Follow two qualities side by side across a few easy breaths.",
      "example": "A sense of warmth might rise and fall while a quiet fondness stays steady underneath.",
      "check": "Do the two qualities change together or at different times?"
    },
    "unitive": {
      "why": "Follow two stories side by side. Watch for the place where they meet.",
      "example": "You get a cup and fill it with water. Your sister finds the puppy and sets down its bowl. You meet at the bowl and pour.",
      "check": "How did both of you help the puppy get a drink?"
    }
  },
  "prism": {
    "freq": {
      "why": "Notice one quality of love on the inhale. Look for that quality again on the exhale.",
      "example": "Warmth might feel gathered in the centre of your chest as you breathe in and more spread out as you breathe out.",
      "check": "What helps you recognise it across both parts of the breath?"
    },
    "unitive": {
      "why": "Picture a story at each end. Match the parts that do the same job.",
      "example": "A child sleeps in a bed under a blanket. A dog sleeps in a basket under a towel. Match the sleepers, the beds and the covers.",
      "check": "What in the puppy's story does the blanket's job?"
    }
  },
  "cube": {
    "freq": {
      "why": "Notice which qualities go together now. Across the next breath, check whether they still do.",
      "example": "Your chest might feel warm and open at first. A breath later, the warmth may still be there even if the openness fades.",
      "check": "Which qualities stayed together across both breaths?"
    },
    "unitive": {
      "why": "Compare two stories. Check whether the things you matched actually work the same way.",
      "example": "Imagine tossing a ball to a friend, who throws it back. Then imagine tossing it to a dog, which runs away with it.",
      "check": "Which part of the second story broke the match?"
    }
  },
  "dodecahedron": {
    "freq": {
      "why": "See whether one quality belongs to two different parts of your experience of love.",
      "example": "You might feel a gentle warmth in your chest and a gentle ease in your breathing. Attend to what you mean by gentle in each.",
      "check": "Does that word describe the same feeling in both places?"
    },
    "unitive": {
      "why": "Find a side that two faces share. Imagine one thing helping two parts of a story.",
      "example": "Picture a park bench. You sit there to tie a shoe. Later, two friends sit there to share a snack. Imagine rain soaking the bench.",
      "check": "What changes for you and for the two friends?"
    }
  },
  "icosahedron": {
    "freq": {
      "why": "Feel love as a whole, then turn your attention to one quality within it. Move between the two.",
      "example": "A feeling you call tenderness might include warmth, softness and a sense of openness. Stay with the softness, then sense the tenderness as a whole again.",
      "check": "What does attending to that one quality reveal about the whole feeling?"
    },
    "unitive": {
      "why": "Imagine each group as one point. Join two points if the groups share something.",
      "example": "Imagine each table at a school fair as a dot. Two tables share a box of crayons. Draw a line between their dots in your mind.",
      "check": "If one table gives the crayons away, which other table might need help?"
    }
  },
  "geodesic": {
    "freq": {
      "why": "Choose one quality you can feel clearly. Look more closely for smaller differences within it.",
      "example": "What first felt like a single patch of warmth might feel steady at its centre and faintly pulsing at its edge.",
      "check": "Which detail can you feel most clearly as you breathe?"
    },
    "unitive": {
      "why": "Choose one part of the big picture. Look for a step hiding inside it.",
      "example": "You help a friend cut out a star. Looking more closely, you see that holding the paper steady is one way you help.",
      "check": "What small step made it easier for your friend?"
    }
  },
  "sphere": {
    "freq": {
      "why": "Take in the whole feeling of love. Then see whether you can find your way back to it through a different quality.",
      "example": "Begin with the warmth you notice in your chest and feel what accompanies it. On your next breath, begin with the tenderness instead, if you feel it.",
      "check": "What do you recognise about the whole feeling from either starting point?"
    },
    "unitive": {
      "why": "Hold the whole story in mind. Start in a different place and find your way through it again.",
      "example": "Picture building a den with a friend. Start with the blanket roof. Then start with your friend's laugh. In both pictures, find the chair that held the roof up.",
      "check": "Can you find the same part by starting somewhere else?"
    }
  }
};

  const PRACTICE_LESSONS = {
  "stream": [
    {
      "title": "See what pops up",
      "body": "A picture, a word or a sound might pop into your mind. Notice what comes next.",
      "try": "Imagine a door. What pops into your mind when it opens?",
      "example": "I picture a red door. I hear a splash. Then I think of a frog."
    },
    {
      "title": "Travel in your picture",
      "body": "If you want a starting point, imagine travelling through a wormhole for about ten seconds. Notice where your imagination takes you.",
      "try": "Look around from inside your picture. Where could you go?",
      "example": "I fly through a starry tunnel in a spaceship. When I come out, there is a moon with a lake."
    },
    {
      "title": "Follow or choose",
      "body": "Sometimes the picture changes on its own. Sometimes you choose what to do next. Either way works.",
      "try": "Stay with what comes up, or try a change. It's fine if nothing new comes yet.",
      "example": "A boat pops into my lake. I choose to climb in. Then a turtle pops its head up."
    },
    {
      "title": "Spot a connection",
      "body": "When you use a shape, look for how two things in your picture go together.",
      "try": "Pick two things you noticed. What does one do for the other?",
      "example": "The turtle rests on a log. The log holds the turtle out of the water."
    }
  ],
  "body": [
    {
      "title": "Find a feeling",
      "body": "Think about what your body feels right now. Something small is enough.",
      "try": "Can you feel where your feet touch the floor, or where your clothes touch your skin?",
      "example": "I can feel my sock against my ankle."
    },
    {
      "title": "Look again",
      "body": "Each word on the shape gives you a way to explore the same feeling.",
      "try": "Choose one word. Where is the feeling? What is it like?",
      "example": "I pick my sleeve. I can feel it on my wrist. One part feels soft and another part tickles."
    },
    {
      "title": "Notice, then guess",
      "body": "Sometimes you can feel something clearly and still wonder what it means. You can say you're unsure.",
      "try": "Finish two thoughts: “I feel …” and “Maybe …”",
      "example": "I feel my cheeks getting warm. Maybe it's because I just ran. I'm still guessing."
    }
  ],
  "frequency": [
    {
      "title": "Begin at the heart",
      "body": "Rest your attention in your heart and soften your chest. Give a sincere feeling of love time to surface.",
      "try": "Breathe gently through the heart area. What can you feel there?",
      "example": "At first I notice only my breath. After a while I feel a little tenderness in my chest."
    },
    {
      "title": "Follow the feeling",
      "body": "Stay with the feeling through an easy inhale and exhale.",
      "try": "Where do you feel it most clearly? Does it stay there as you breathe?",
      "example": "The warmth is clearest in the middle of my chest. As I breathe out, I can feel it a little farther down."
    },
    {
      "title": "Deepen the feeling",
      "body": "Once you can feel love in your heart, gently deepen it with each breath.",
      "try": "What changes as you give that feeling your full attention?",
      "example": "The tenderness is quiet. When I stay with it, I can feel it through the whole breath."
    },
    {
      "title": "Hold two feelings together",
      "body": "You may notice more than one quality in the same feeling. Use the shape to keep track of what you sense.",
      "try": "Stay with one quality. If another comes forward, can you still feel the first?",
      "example": "I notice warmth first. Then I feel a sense of ease alongside it."
    }
  ],
  "heart": [
    {
        "title": "Breathe through the heart",
        "body": "Rest attention in the centre of the heart. Soften the chest and let the breath flow gently in and out through that area.",
        "try": "If the guide feels comfortable, breathe in for five seconds and out for five seconds.",
        "example": "I return my attention to the heart area as the breath moves in and out."
    },
    {
        "title": "Let love come forward",
        "body": "Invite a sincere feeling of love as a felt experience in the heart. Let it arise on its own, beginning with whatever is honestly present.",
        "try": "Keep your attention with the feeling and breathe it through the heart.",
        "example": "A subtle warmth or sense of openness may arise. The feeling can be quiet or difficult to sense."
    },
    {
        "title": "Sustain and deepen",
        "body": "Stay with the feeling of love, sustaining it through the breath and allowing it to deepen. Let your attention follow the signal through the body.",
        "try": "Apply enough attention to stay with the feeling while allowing it to develop naturally.",
        "example": "I sustain the feeling with each breath and notice whether its quality or intensity shifts."
    }
],
  "transmutation": [
    {
      "title": "Enter a quality",
      "body": "Return to the heart as you did in Heart Activation. Bring the highlighted quality forward as you inhale and sustain its feeling as you exhale.",
      "try": "Can you recognise the quality by how it feels?",
      "example": "Let devotion come forward. Across the next breath, see if you can recognise confidence by how it changes your readiness to act."
    },
    {
      "title": "Blend the qualities",
      "body": "Use the highlighted regions together for one full breath. On the next inhale, follow the new combination.",
      "try": "Which quality changes the way the others feel?",
      "example": "Let resolve give your choice direction and patience give you room to wait."
    }
  ],
  "unitive": []
};

  const exerciseNames = {stream:'Wave Psiduction', frequency:'Frequency Psiduction', heart:'Heart Activation', body:'Signal Psiduction', unitive:'Oscillatory Psiduction', open:'Synchronised Psiduction'};
  const exerciseOrder = ['body','frequency','stream','unitive','open'];

  // Shared with the static homepage so the first tap can open the same
  // controls even while the remaining lessons are still downloading.
  function navigationHTML(stages, icons) {
    return `<div class="training-topline">
          <a class="back-link" href="#stage-path">← Back to levels</a>
          <strong class="current-level">Beginner</strong>
        </div>
        <h2 class="training-category-title" id="unity-psiduction-title">Unity Psiduction</h2>
        <div class="training-exercises" role="group" aria-labelledby="unity-psiduction-title">${exerciseOrder.map(name=>`<button type="button" data-exercise="${name}" aria-pressed="${name==='body'}">${exerciseNames[name]} <small hidden></small></button>`).join('')}</div>
        <section class="shape-path" aria-label="Choose a shape">
        <div class="shape-path-heading">
          <label class="training-shape-picker">Shape <select data-shape aria-label="Choose a shape">${stages.map((s,i)=>`<option value="${esc(s.id)}">${String(i+1).padStart(2,'0')} · ${esc(s.name)}</option>`).join('')}</select></label>
          <span data-path-count role="status"></span>
        </div>
        <div class="shape-sequence" role="group" aria-label="Circle to Sphere">
        ${stages.map((s,i)=>`<button type="button" title="${esc(s.name)}" aria-label="${i+1}. ${esc(s.name)}" data-pick-shape="${esc(s.id)}" aria-pressed="${i===0}">
          <span class="shape-index">${String(i+1).padStart(2,'0')}</span>
          <span class="shape-ink" aria-hidden="true">${icons[i]}</span>
          <span class="shape-caption">${esc(s.name)}</span>
        </button>`).join('')}
        </div>
      </section>`;
  }

  function mount({root: host, level = 'beginner', stageId, onStageChange, initialExercise, onExerciseChange}) {
    const D = root.FormShapePractice, E = root.FormExercises, G = root.FormGeometry;
    let storage; try { storage = root.localStorage; } catch (_) { storage = null; }
    const levelNames = {beginner:'Beginner', intermediate:'Intermediate', advanced:'Advanced'};
    const profiles = new Map();
    function profileFor(tier) {
      if (!profiles.has(tier)) profiles.set(tier, {
        store:root.FormTrainingStore.createStore(storage,tier),
        drafts:new Map(), unsaved:false,
        waveSettings:{mode:{beginner:'Intuitive',intermediate:'Integrated',advanced:'Symbolic'}[tier],byStage:{}}
      });
      return profiles.get(tier);
    }
    let profile = profileFor(level);
    let {store,drafts,waveSettings} = profile;
    // Keep only the unchanging SVG nodes. The exercise and the loci
    // example have separate IDs, and no inputs or listeners are cached.
    const symbols = new Map(), symbolEdges = new Map();
    function symbolFor(id, size) {
      const key = id + '/' + size;
      if (!symbols.has(key)) {
        const svg=G.miniIcon(id,size);
        // Keep the projected edges for the pairing labels before packing.
        if(size===65) symbolEdges.set(id,[...svg.matchAll(/<line x1="([\d.-]+)" y1="([\d.-]+)" x2="([\d.-]+)" y2="([\d.-]+)"/g)].map(m=>m.slice(1).map(Number)));
        const ink=document.createElement('div');
        const view=size===65 ? svg.replace('viewBox="0 0 240 240"',id==='half-circle'?'viewBox="24 59 192 106"':'viewBox="24 24 192 192"') : svg;
        // As in the shape picker, M preserves each segment and dash restart.
        ink.innerHTML=view.replace(/(?:<line x1="[-.\d]+" y1="[-.\d]+" x2="[-.\d]+" y2="[-.\d]+"\/>){2,}/g,
          run => '<path d="' + run.replace(/<line x1="([^"]+)" y1="([^"]+)" x2="([^"]+)" y2="([^"]+)"\/>/g,'M$1 $2L$3 $4') + '"/>');
        symbols.set(key,ink.children[0]);
      }
      return symbols.get(key);
    }
    const resolveStage = id => id === 'open-streaming' ? {__proto__:D.getStage('circle'), id:'open-streaming', name:'Open Streaming'} : D.getStage(id);
    const routeExercise = mode => ({
      __proto__: null,
      wave: 'stream', stream: 'stream', frequency: 'frequency', transmutation: 'frequency',
      heart: 'heart', oscillatory: 'unitive', 'oscillatory-connections': 'unitive',
      'oscillatory-combined': 'unitive', open: 'open'
    })[mode] || 'body';
    let stage = resolveStage(stageId), exercise = routeExercise(initialExercise), clock = null, audio = new E.ExerciseAudio({onError:sessionSoundFailure});
    let sessionAudioFailed = false;
    let fieldsGeneration = 0, modelState = 0, selectedRelationship = '', walkthroughStep = 0, walkthroughGeneration = 0;
    const testAudio = new E.ExerciseAudio({onError:soundFailure});
    let interval = null, clockElements, recordOpened = false;
    let recorded = false, peek = null, lastCue = '', lastPrompt = '', announcement = '';
    let sound = true, bell = true, frequency = 10, bellVolume = 1, pacing = ['stream','frequency','heart','unitive','body'].includes(exercise) ? 'paced' : 'natural', duration = 15;
    let inhaleSeconds=5, exhaleSeconds=5;
    const rhythmStorageKey='form-breath-timing-v1';
    try { const saved=JSON.parse(storage?.getItem(rhythmStorageKey)||'null'); if(saved&&E.validBreathTiming(saved.inhaleSeconds,saved.exhaleSeconds)){inhaleSeconds=saved.inhaleSeconds;exhaleSeconds=saved.exhaleSeconds;} } catch (_) {}
    const pacingByExercise = {stream:'paced', frequency:'paced', heart:'paced', body:'paced', unitive:'paced', open:'natural'};
    const volumes = {0:1,1:.48,2:.48,3:.48,8:1,10:1,12:1};
    const q = selector => host.querySelector(selector);
    const all = selector => [...host.querySelectorAll(selector)];
    const guideId = () => exercise==='unitive'||exercise==='frequency'||exercise==='open'?'stream':exercise;
    const frequencyActive = () => ['frequency','heart'].includes(exercise);
    const isTransmutation = () => exercise === 'frequency' && frequencyModule === 'transmutation';
    let agencyMap = null;
    let agencyOrder = [];
    let agencyStartId = null;
    let agencyBreathBase = 0;
    let agencyLastFrame = null;

    function updateAgencyPractice(snapshot, periodic) {
      if (!agencyMap) return;
      const status = snapshot.status;
      const active = status === 'running' || status === 'paused';
      const breath = active ? agencyBreathBase + snapshot.breathCycleIndex : 0;
      const phase = active ? snapshot.breathPhase : 'inhale';
      if (periodic && status === 'running' && agencyLastFrame?.stage.level <= 5 &&
          agencyLastFrame.breath === breath && agencyLastFrame.phase === phase) return;
      if (active || status === 'idle' || !agencyLastFrame) {
        agencyLastFrame = window.AgencyPractice.frame({
          stageId:stage.id, breath, phase,
          progress:active ? snapshot.breathProgress : 0,
          order:agencyOrder, start:agencyStartId
        });
      }
      agencyMap.update(agencyLastFrame, {status,phase:snapshot.breathPhase,shapeName:stage.name});
    }

    function mountAgencyPractice() {
      const element = q('[data-transmutation-map]');
      if (!element) return;
      agencyMap = window.TransmutationMap.mount(element, {
        stageId:stage.id, order:agencyOrder, startId:agencyStartId,
        onStartAt(cellId) {
          if (runningSession()) return;
          agencyStartId=cellId;
          agencyLastFrame=null;
          tick();
        },
        onOrderChange(order) {
          if (runningSession()) return;
          agencyOrder=order.slice();
          agencyStartId=order[0] || null;
          agencyLastFrame=null;
          tick();
        }
      });
      element.querySelector('[data-agency-pacer]').appendChild(q('.training-page-symbol'));
      // The map replaces the ordinary pacer header, so keep the level cue beside it.
      const agencyCue=element.querySelector('[data-agency-phase-cue]');
      if(agencyCue)agencyCue.parentElement.appendChild(q('[data-next-step]'));
    }
    let frequencyModule=['transmutation','heart'].includes(initialExercise) ? initialExercise : 'integrated', signalFocus=0, shapeFocus=0, signalCycleBase=0;
    const lociProgressKey = () => 'form-oscillatory-steps-v1' + (level==='beginner'?'':'.'+level);
    function readLociProgress() {
      try {
        const saved = Number(storage?.getItem(lociProgressKey()));
        return Number.isInteger(saved) && saved >= 0 && saved < LOCI_COURSE.length ? saved : 0;
      } catch (_) { return 0; }
    }
    let unlockedLoci = readLociProgress();
    let previewLociCue = false;
    function permittedLociStep(mode) {
      const requested = LOCI_COURSE.findIndex(step => step.route === mode);
      return Math.min(unlockedLoci, Math.max(0, requested));
    }
    let lociStep = permittedLociStep(initialExercise);
    function currentLociLesson(id = stage.id) {
      return LOCI_COURSE[lociStep].lessons[id] || LOCI_COURSE[lociStep].lessons.circle;
    }
    function lociScale(shape) {
      if (shape.id === 'circle') return 'Placement';
      const count = shape.id === 'half-circle' ? 1 : shape.relationCount;
      return count + (count === 1 ? ' connection' : ' connections');
    }
    function routeMode() {
      if (exercise === 'unitive') return LOCI_COURSE[lociStep].route;
      if (exercise === 'frequency') return frequencyModule === 'transmutation' ? 'transmutation' : 'frequency';
      return {stream:'wave', open:'open', heart:'heart'}[exercise] || '';
    }
    function showRoute(mode, stageChanged=false) {
      const target = routeExercise(mode);
      const module = mode === 'transmutation' || mode === 'heart' ? mode : 'integrated';
      const nextLoci = permittedLociStep(mode);
      if (target === 'unitive' && LOCI_COURSE[nextLoci].route !== mode) {
        onExerciseChange(LOCI_COURSE[nextLoci].route);
      }
      if (exercise === target && (!frequencyActive() || frequencyModule === module)
          && (target !== 'unitive' || lociStep === nextLoci)) {
        if (stageChanged) render();
        return;
      }
      if (!stageChanged) finishSession();
      clock = null;
      exercise = target;
      if (target === 'unitive') lociStep = nextLoci;
      if (frequencyActive()) frequencyModule = module;
      shapeFocus = 0;
      pacing = pacingByExercise[exercise];
      duration = 15;
      peek = null;
      lastPrompt = '';
      announcement = '';
      render();
    }
    // Signal levels count the fourteen training stages, not the shape's edge count.
    const signalAnchorIndex=()=>stage.id==='open-streaming'?-1:D.STAGES.findIndex(item=>item.id===stage.id);
    const signalAnchor=()=>{const i=signalAnchorIndex();return i<0?null:E.BODY_STEPS[i];};
    const signalLimit=()=>signalAnchorIndex()<0?E.BODY_STEPS.length:signalAnchorIndex()+1;
    function resetSignalSelection(){signalFocus=0;signalCycleBase=0;shapeFocus=0;}
    function modePairings(){
      if(stage.id==='open-streaming')return [];
      if(exercise==='body')return E.BODY_STEPS.slice(0,signalLimit()).map((d,i)=>({label:d.label,pair:D.STAGES[i].name+' · '+d.label}));
      if(exercise==='heart'){const heart=HEART_SHAPES[stage.id]||HEART_SHAPES.circle;return [{label:heart.label,pair:heart.name,group:false}];}
      if (isTransmutation()) return [];
      if(exercise==='frequency'){
        const total=stage.relationCount<=8?stage.relationCount:4;
        return Array.from({length:total},(_,i)=>({label:'Quality '+(i+1),pair:'Felt quality '+(i+1),group:false}));
      }
      const total=stage.relationCount;
      if(exercise==='stream'){
        const groupSize=total>12?10:1;
        return Array.from({length:Math.ceil(total/groupSize)},(_,i)=>{
          const first=i*groupSize+1,last=Math.min(first+groupSize-1,total);
          const label=first===last?String(first):first+'–'+last;
          return {label,pair:(groupSize>1?'Mesh edges ':'Relationship ')+label,group:groupSize>1};
        });
      }
      if (exercise === 'unitive') {
        const lesson = currentLociLesson();
        if (!lesson.labels.length) return [{label:'Location', pair:'Placement', cue:lesson.example}];
        return lesson.labels.map(({label, cue}) => ({label, cue, pair:label}));
      }
      if(total<=12)return Array.from({length:total},(_,i)=>({label:'Relationship '+(i+1),pair:'Relationship '+(i+1),group:false}));
      return Array.from({length:Math.ceil(total/10)},(_,i)=>({label:'Relationships '+(10*i+1)+'–'+Math.min(total,10*i+10),pair:'Relationships '+(10*i+1)+'–'+Math.min(total,10*i+10),group:true}));
    }
    function signalShapeLabels(){
      const items=modePairings();if(!items.length)return '';
      const count=items.length, lines=symbolEdges.get(stage.id);
      const point=i=>{
        if(stage.id==='circle')return [50,5];
        if(stage.id==='half-circle')return i===0?[50,2]:[50,91];
        if((exercise==='stream'||exercise==='unitive')&&stage.relationCount<=12&&lines.length===count){
          const [x1,y1,x2,y2]=lines[i],a=Math.hypot(x1-120,y1-120),b=Math.hypot(x2-120,y2-120);
          const [fx,fy,nx,ny]=a>=b?[x1,y1,x2,y2]:[x2,y2,x1,y1];
          let x=(x1+x2)/2,y=(y1+y2)/2;if(Math.hypot(x-120,y-120)<62){x=fx*.78+nx*.22;y=fy*.78+ny*.22;}
          return [(x-24)/192*100,(y-24)/192*100];
        }
        const a=-Math.PI/2+2*Math.PI*i/count,dx=Math.cos(a),dy=Math.sin(a);let far=0;
        for(const [x1,y1,x2,y2] of lines){const ex=x2-x1,ey=y2-y1,den=dx*ey-dy*ex;if(Math.abs(den)<1e-7)continue;const x=x1-120,y=y1-120,t=(x*ey-y*ex)/den,u=(x*dy-y*dx)/den;if(t>far&&u>=-0.001&&u<=1.001)far=t;}
        const radius=far||86;return [(120+dx*radius-24)/192*100,(120+dy*radius-24)/192*100];
      };
      return '<div class="signal-shape-labels" role="group" aria-label="Explore the shape pairings">'+items.map((d,i)=>{const [x,y]=point(i),name=d.label,focus=exercise==='body'?signalFocus:shapeFocus;return `<button type="button" class="signal-shape-label" data-signal-vector="${i}" style="left:${x.toFixed(2)}%;top:${y.toFixed(2)}%" aria-label="${esc(d.pair+(name!==d.label?' · '+name:''))}" title="${esc(d.pair)}" aria-pressed="${i===focus}">${esc(name)}</button>`;}).join('')+'</div>';
    }
    let wavePractice = null;
    const waveMeshRegisters = new Map();
    function waveRegister() {
      if (stage.relationCount <= 12) return WAVE[stage.id].relationships;
      const meshId = stage.id === 'sphere' ? 'geodesic' : stage.id;
      if (!waveMeshRegisters.has(meshId)) {
        const mesh=root.FormWaveModels.meshData(meshId);
        waveMeshRegisters.set(meshId, mesh.edges.map(([a,b],i) => {
          const [left,right]=mesh.borders[i];
          return 'This edge joins vertices ' + (a + 1) + ' and ' + (b + 1) + ' and borders faces ' + left + ' and ' + right + '.';
        }));
      }
      return waveMeshRegisters.get(meshId);
    }
    function waveRelationshipText() {
      const entries=waveRegister();
      const pageSize=entries.length>12?10:1;
      return entries.slice(shapeFocus*pageSize,(shapeFocus+1)*pageSize);
    }
    resetSignalSelection();

    const key = () => stage.id + ':' + exercise;
    function draft() {
      if (!drafts.has(key())) drafts.set(key(), {streamId:uid(),lag:1,source:'',recollection:'',relation:'',revision:'',locked:false,reference:null,revealed:false});
      return drafts.get(key());
    }
    function history(entries=store.data.entries) { const d = draft(); return entries.filter(e => e.streamId === d.streamId && e.stageId === stage.id && e.exercise === exercise); }
    function target(h) { const d=draft(); if(d.locked)return d.reference; return h.length>=d.lag?h[h.length-d.lag]:null; }
    function staleReference(h) { const d=draft(); if(!d.locked||!d.reference)return false; const exact=h[h.length-d.lag]; return !exact||exact.id!==d.reference.id||exact.source!==d.reference.source; }
    function dirty() { return [...profiles.values()].some(item => item.unsaved || [...item.drafts.values()].some(d => ['source','recollection','relation','revision'].some(k => d[k].trim()))); }
    function runningSession() { return clock && ['running','paused'].includes(clock.snapshot().status); }
    function message(text) { announcement = text; const el=q('[data-message]'); if(el) el.textContent=text; }
    function save(data) { const result = store.save(data); profile.unsaved = !result.ok; if (!result.ok) message(result.error + ' Your existing record is preserved. Practice can continue without saving.'); renderStorage(); return result; }
    function renderStorage() {
      const el=q('[data-storage]'); if (!el) return;
      el.hidden = !store.warning;
      el.textContent = store.warning || '';
      const recovery=q('[data-original]'); if(recovery) recovery.hidden = !store.warning || !store.originalRaw;
      const reload=q('[data-reload]'); if(reload) reload.hidden = !store.warning;
    }
    function download(text, suffix) {
      const url=URL.createObjectURL(new Blob([text],{type:'application/json'})), link=document.createElement('a');
      link.href=url;link.download='Philosophy-of-Intelligence-'+suffix+'-'+new Date().toISOString().slice(0,10)+'.json';
      document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),30000);
    }
    function finishRecord(snapshot) {
      if (recorded || !clock || snapshot.elapsedSeconds <= 0) return;
      // The record controls are no longer part of practice. Retain existing data
      // at capacity and let the exercise continue without adding another period.
      const data=store.data;
      if(data.sessions.length>=root.FormTrainingStore.LIMITS.sessions)return;
      const id=uid();
      data.sessions.push({id,stageId:stage.id,exercise,endedAt:new Date().toISOString(),seconds:snapshot.elapsedSeconds,completed:snapshot.status==='completed'});
      save(data);
      const saved=store.data;
      recorded=saved.sessions.some(period=>period.id===id);
      renderRecord(saved);
      if(!recorded)message('This '+time(snapshot.elapsedSeconds)+' practice period could not be added to the saved record. Your earlier records are preserved. You can keep practising.');
    }
    function pause() {
      if (clock && clock.snapshot().status === 'running') clock.pause();
      audio.stop();testAudio.stop();
      if (clock) tick();
    }
    // Leaving a task immediately replaces its panels. Only an explicit
    // End needs to draw the finished state and readiness on those panels.
    function finishSession() {
      audio.stop();testAudio.stop();
      if (interval!==null) { clearInterval(interval); interval=null; }
      if (clock) finishRecord(clock.end());
    }
    function end() {
      finishSession();
      if (clock) { tick(); renderReadiness(); }
    }
    function audioEnabled() { return sound || bell; }
    function soundStatus(text) { const el=q('[data-sound-status]');if(el)el.textContent=text; }
    function soundFailure() { q('.training-sound').open=true;soundStatus('Sound could not start. Tap Test bell to try again.'); }
    function sessionSoundFailure() { sessionAudioFailed=true;soundFailure(); }
    function startAudio() {
      sessionAudioFailed=false;
      soundStatus('');
      if(audioEnabled() && !audio.start({frequency:sound?frequency:0,bellVolume:bell?bellVolume:0})) sessionSoundFailure();
    }
    function refreshAudio() {
      audio.stop();
      if(clock?.snapshot().status==='running')startAudio();
    }
    function setPacing(value) {
      if(value===pacing || (isTransmutation() && value!=='paced'))return;
      pacing=value;pacingByExercise[exercise]=value;
      if(pacing==='paced'&&clock)clock.restartBreath();
      q('[data-pacing]').value=pacing;lastPrompt='';refreshAudio();updateRhythmLabels();tick();
    }
    function rhythmLabel() { return inhaleSeconds+' seconds in · '+exhaleSeconds+' seconds out'; }
    function updateRhythmLabels() {
      const set=(selector,value)=>{
        const el=sessionPanel.querySelector(selector);
        if(el.textContent!==value)el.textContent=value;
      };
      set('[data-paced-option]',rhythmLabel());
      set('[data-rhythm-current]','Guide: '+rhythmLabel()+'.');
      set('[data-bell-help]',isTransmutation()
        ? 'The bell marks the beginning of each inhale and exhale.'
        : 'Bells mark each inhale and exhale with the guide. Own rhythm keeps only the finish bell.');
    }
    function applyBreathTiming() {
      const inhale=Number(q('[data-inhale]').value.trim()),exhale=Number(q('[data-exhale]').value.trim());
      const valid=E.validBreathTiming(inhale,exhale);
      q('[data-inhale]').setAttribute('aria-invalid',String(!Number.isFinite(inhale)||inhale<0.1));
      q('[data-exhale]').setAttribute('aria-invalid',String(!Number.isFinite(exhale)||exhale<0.1));
      if(!valid){q('[data-rhythm-status]').textContent='Enter a valid duration of at least 0.1 seconds for both inhale and exhale.';return false;}
      const changed=inhale!==inhaleSeconds||exhale!==exhaleSeconds;
      if (clock && changed) {
        if (exercise === 'body') signalCycleBase=signalFocus;
        if (isTransmutation()) agencyBreathBase += clock.snapshot().breathCycleIndex;
        clock.setBreathTiming(inhale,exhale);
      }
      inhaleSeconds=inhale;exhaleSeconds=exhale;
      q('[data-inhale]').value=inhale;q('[data-exhale]').value=exhale;
      let saved=true;try { if(!storage)throw new Error('Unavailable');storage.setItem(rhythmStorageKey,JSON.stringify({inhaleSeconds,exhaleSeconds})); } catch (_) {saved=false;}
      updateRhythmLabels();lastPrompt='';
      const state=clock?.snapshot().status;
      q('[data-rhythm-status]').textContent=(changed&&pacing==='paced'&&state==='running'?'Applied · a new inhale starts now.':changed&&pacing==='paced'&&state==='paused'?'Applied · resume to start a new inhale.':'Guide set to '+inhaleSeconds+' / '+exhaleSeconds+' seconds.')+(saved?'':' This rhythm is available in this tab; browser storage could not save it.');
      if(changed&&pacing==='paced'&&state==='running')refreshAudio();
      tick();return true;
    }
    function soundSummary() { return 'Bell '+(bell?'on':'off')+' · Ambient '+(sound?'on':'off'); }
    function setBell(value) {
      bell=value;
      q('[data-bell]').checked=bell;
      const button=q('[data-bell-toggle]');button.textContent='Bell: '+(bell?'on':'off');
      button.setAttribute('aria-pressed',String(bell));button.setAttribute('aria-label',bell?'Mute bell sound':'Enable bell sound');
      q('[data-sound-summary]').textContent=soundSummary();refreshAudio();
    }
    function start() {
      if (runningSession()) return;
      if(!applyBreathTiming())return;
      recorded=false;peek=null;lastCue='';lastPrompt='';message('');
      if(exercise==='body'){signalFocus=0;signalCycleBase=0;}
      agencyBreathBase=0;
      agencyLastFrame=null;
      clock = new E.ExerciseClock({exercise,duration:duration*60,inhaleSeconds,exhaleSeconds,onComplete:snapshot=>{
        finishRecord(snapshot); if(audioEnabled())audio.complete();
        message(exercise==='open'||stage.id==='open-streaming'||frequencyActive()?'Practice complete. Take a moment to rest.':'Practice complete. Take a moment to review your relationships.');
        renderReadiness();
      }});
      q('[data-return]').open=false;
      clock.start(); startAudio(); tick();
    }
    function resume() {
      if (!clock) return;
      q('[data-return]').open=false;
      clock.resume();startAudio();tick();
    }
    function currentModel() { return stage[guideId()].model||root.FormRelationalModels?.getModel(stage.id,guideId()); }
    function modelParts(model,stateIndex=modelState) {
      const state=model.states?.[stateIndex];
      return {state,relations:state?.relations||model.relations||[],nodes:state?.nodes||model.nodes||[]};
    }
    function modelHTML(model,stateIndex=0) {
      const {state,relations,nodes}=modelParts(model,stateIndex),changed=new Set(state?.changedRelationIds||[]);
      return `<p>${esc(state?.label||model.description||'Complete selected relationships for this entry.')}</p><p class="training-fine">${relations.length} relationship${relations.length===1?'':'s'} across ${nodes.length} roles. ${stateIndex===0?'This is the complete starting model.':changed.size?changed.size+' relationship'+(changed.size===1?' changes':'s change')+' from the previous entry; all others are retained.':'Every relationship is retained from the previous entry.'}</p><ol class="training-register">${relations.map(relation=>`<li${changed.has(relation.id)?' class="training-relationship-changed"':''}><span><button type="button" class="training-relation-link" data-trace-relation="${esc(relation.id)}" aria-pressed="${relation.id===selectedRelationship}" aria-label="Trace ${esc(relation.id)}: ${esc(relation.text)}">${esc(relation.id)}</button>${changed.has(relation.id)?'<small>Changed</small>':''}</span><p>${esc(relation.text)}</p></li>`).join('')}</ol>`;
    }
    function explorerHTML(model) {
      return `<div class="training-model-explorer" data-model-explorer><div class="training-explorer-controls"><label class="training-register-picker">Inspect the whole entry<select data-model-state aria-label="Inspect the whole entry">${(model.states||[{breath:1}]).map((state,i)=>`<option value="${i}">Breath ${i+1} · full model</option>`).join('')}</select></label><label class="training-register-picker">Trace a relationship<select data-model-relation aria-label="Trace a relationship"><option value="">Whole structure</option></select></label></div><p class="training-fine" data-model-state-summary></p><figure class="training-network"><div data-model-diagram></div><div class="training-network-key" aria-label="Diagram legend"><span><i aria-hidden="true"></i>Relationship</span><span><i class="is-changed" aria-hidden="true"></i>Changed since the previous entry</span><span><i class="is-traced" aria-hidden="true"></i>Traced relationship</span></div></figure><div class="training-traced-relationship" data-traced-relationship role="status"></div><details class="training-model-roles" data-model-role-key><summary data-model-role-summary>Numbered role key</summary><dl data-model-role-list></dl></details></div>`;
    }
    function updateExplorer() {
      const model=currentModel();if(!model||!q('[data-model-diagram]'))return;
      const {state,relations,nodes}=modelParts(model),nodeNames=new Map(nodes.map(node=>[node.id,node.label])),nodeNumbers=new Map(nodes.map((node,index)=>[node.id,index+1]));
      if(selectedRelationship&&!relations.some(relation=>relation.id===selectedRelationship))selectedRelationship='';
      const picker=q('[data-model-relation]');
      picker.innerHTML='<option value="">Whole structure</option>'+relations.map(relation=>`<option value="${esc(relation.id)}" ${relation.id===selectedRelationship?'selected':''}>${esc(relation.id)} · ${nodeNumbers.get(relation.from)} ${esc(nodeNames.get(relation.from)||relation.from)} / ${nodeNumbers.get(relation.to)} ${esc(nodeNames.get(relation.to)||relation.to)}</option>`).join('');
      picker.value=selectedRelationship;
      q('[data-model-state-summary]').textContent=(state?.label||model.description||'Complete selected model')+' · '+relations.length+' relationship'+(relations.length===1?'':'s')+' / '+nodes.length+' roles';
      q('[data-model-diagram]').innerHTML=root.FormModelView?root.FormModelView.render(model,modelState+1,selectedRelationship||undefined):'<p class="training-fine">The full relationship register below describes this model.</p>';
      const selected=relations.find(relation=>relation.id===selectedRelationship);
      q('[data-traced-relationship]').innerHTML=selected?`<p class="eyebrow">${esc(selected.id)} · SELECTED RELATIONSHIP</p><p>${esc(selected.text)}</p><p class="training-fine">Roles ${nodeNumbers.get(selected.from)} and ${nodeNumbers.get(selected.to)}: ${esc(nodeNames.get(selected.from)||selected.from)} / ${esc(nodeNames.get(selected.to)||selected.to)} · The full model still contains ${relations.length} relationship${relations.length===1?'':'s'}.</p>`:`<p>Whole structure · ${relations.length} relationship${relations.length===1?'':'s'}</p>`;
      q('[data-model-role-summary]').textContent='Numbered role key · '+nodes.length+' roles';
      q('[data-model-role-list]').innerHTML=nodes.map((node,index)=>`<dt>${index+1} · ${esc(node.id)}</dt><dd>${esc(node.label)}</dd>`).join('');
      all('[data-trace-relation]').forEach(button=>button.setAttribute('aria-pressed',String(button.dataset.traceRelation===selectedRelationship)));
    }
    function bindRegister() {
      all('[data-trace-relation]').forEach(button=>button.addEventListener('click',()=>{selectedRelationship=button.dataset.traceRelation;updateExplorer();q('[data-model-relation]').focus();q('[data-model-explorer]').scrollIntoView({block:'nearest'});}));
    }
    function selectWorkedEntry(index) {
      const model=currentModel();if(!Number.isInteger(index)||!model.states?.[index])return;
      modelState=index;walkthroughStep=0;q('[data-model-state]').value=String(index);
      q('[data-model-content]').innerHTML=modelHTML(model,index);bindRegister();updateExplorer();renderWalkthrough();
    }
    function renderWalkthrough() {
      const guide=stage[guideId()],example=guide.examples[modelState],previous=guide.examples[modelState-1];
      const titles=['Inhale · receive and select','Exhale · encode first',previous?'Then retrieve the earlier entry':'Seed the history',previous?'Compare and annotate':'Preserve the first entry'];
      const prompts=[example.inhale,example.encode,
        previous?'With the current entry secured at your '+example.address+', mentally retrieve the entry at your '+previous.address+'. Recover its roles and meanings before revealing the worked comparison. If recall is uncertain, keep that uncertainty.':'There is no earlier entry in this separate run. Keep the current selection at your '+example.address+'; do not invent a comparison target.',
        previous?example.compare+' Append this comparison separately, preserving both original entries.':'The first entry is now the history for the next return. Leave it intact at your '+example.address+'.'];
      const generation=++walkthroughGeneration,currentKey=key();
      const isCurrent=()=>generation===walkthroughGeneration&&key()===currentKey;
      q('[data-walkthrough]').innerHTML=`<p class="eyebrow">ENTRY ${modelState+1} OF 4</p><p class="training-fine">${esc(stage.name)} · ${esc(exerciseNames[exercise])} · ${esc(example.address)}${previous?' → return to '+esc(previous.address):' · no earlier target'}</p><h3 data-walkthrough-title tabindex="-1">${titles[walkthroughStep]}</h3><p data-walkthrough-prompt>${esc(prompts[walkthroughStep])}</p><div class="training-walkthrough-actions"><button type="button" class="text-button" data-walk-back ${walkthroughStep===0&&modelState===0?'disabled':''}>← ${walkthroughStep===0?'Previous entry':'Previous step'}</button><button type="button" class="button secondary" data-walk-next>${walkthroughStep<3?['Continue to encoding','Current entry encoded →','Show worked comparison'][walkthroughStep].replace('Show worked comparison',previous?'Show worked comparison':'Keep the first entry'):modelState<3?'Next entry →':'Rehearse again'}</button></div>`;
      q('[data-walk-next]').addEventListener('click',()=>{if(!isCurrent())return;if(walkthroughStep<3){walkthroughStep++;renderWalkthrough();}else selectWorkedEntry(modelState<3?modelState+1:0);q('[data-walkthrough-title]').focus();});
      q('[data-walk-back]').addEventListener('click',()=>{if(!isCurrent())return;if(walkthroughStep>0){walkthroughStep--;renderWalkthrough();}else if(modelState>0)selectWorkedEntry(modelState-1);q('[data-walkthrough-title]').focus();});
    }
    function bindWorkedExample() {
      const examples = q('[data-examples]');
      const content = examples.querySelector('[data-example-content]');
      const generation = ++walkthroughGeneration;
      const current = () => examples.open && generation === walkthroughGeneration;
      let loading = false;
      async function openExample() {
        if (!current() || loading) return;
        try {
          if ((!root.FormRelationalModels || !root.FormModelView) && root.FormAssets?.loadReference) {
            loading = true;
            content.innerHTML = '<p role="status">Loading the worked reference…</p>';
            await root.FormAssets.loadReference();
            if (!current()) return;
          }
          renderExample();
          examples.removeEventListener('toggle', openExample);
        } catch {
          if (!current()) return;
          content.innerHTML = '<p role="status">The worked reference could not load.</p><button type="button" class="text-button" data-retry-example>Try again</button>';
          content.querySelector('[data-retry-example]').addEventListener('click', () => {
            examples.querySelector('summary').focus();
            openExample();
          });
        } finally {
          loading = false;
        }
      }
      function renderExample() {
        const guide = stage[guideId()], model = currentModel();
        const register = guide.register || model?.relations || [];
        content.innerHTML = `
          <p class="training-fine">${stage.relationCount>8?'Learn the full register before rehearsing. ':''}Take additional natural breaths as needed. These controls rehearse entries; they do not save notes.</p>
          <div class="training-walkthrough" data-walkthrough></div>
          ${model?explorerHTML(model):''}
          <details class="training-model" data-model-register><summary>All ${register.length} relationships</summary><div data-model-content>${modelHTML(model||{relations:register})}</div></details>`;
        q('[data-model-state]')?.addEventListener('change',event=>selectWorkedEntry(Number(event.target.value)));
        q('[data-model-relation]')?.addEventListener('change',event=>{selectedRelationship=event.target.value;updateExplorer();});
        bindRegister();
        updateExplorer();
        renderWalkthrough();
      }
      examples.addEventListener('toggle', openExample);
    }
    // The laboratory is self-paced and separate from the running exercise.
    let labMode='stream',labModule='integrated',labPage=0;
    const labOrder=['signal','frequency','stream','unitive'];
    const labNames={signal:'Signal Psiduction',frequency:'Frequency Psiduction',stream:'Wave Psiduction',unitive:'Oscillatory Psiduction'};
    const labModuleNames={heart:'Heart Activation',transmutation:'Transmutation',integrated:'Frequency Practice'};
    const labLessonKey=()=>labMode==='signal'?'body':labMode==='frequency'?(labModule==='integrated'?'frequency':labModule):labMode;
    function laboratoryLessons(mode) {
      const cards=PRACTICE_LESSONS[mode];
      if(stage.id==='open-streaming')return mode==='stream'?cards.filter(card=>card.title!=='Spot a connection'):cards;
      const wave=WAVE[stage.id], anchor=signalAnchor();
      let first;
      if(mode==='stream')first={title:stage.name+' · '+wave.name,body:wave.why,try:wave.check,example:wave.example};
      else if(mode==='body')first={title:stage.name+' · '+anchor.label,body:anchor.pairing,try:anchor.prompt,example:anchor.example};
      else if(mode==='frequency'){
        const lesson=FEELING_AND_STORY[stage.id].freq;
        first={title:stage.name+' · Try a feeling',body:lesson.why,try:lesson.check,example:lesson.example};
      }else if(mode==='unitive'){
        const lesson = currentLociLesson();
        return [{title:stage.name+' · '+lesson.name, body:lesson.prompt, try:lesson.check, example:lesson.example}];
      }
      const rest=mode==='body'?cards.concat(E.BODY_STEPS.filter(step=>step!==anchor).map(step=>({
        title:D.STAGES[E.BODY_STEPS.indexOf(step)].name+' · '+step.label,
        body:step.pairing,try:step.prompt,example:step.example
      }))):cards;
      return first?[first,...rest]:rest;
    }
    function laboratoryTheory(mode) {
      const heartTheory=[
        {title:'The heart and its nervous system', paragraphs:[
          'The heart has its own neural activity and chemical signalling. Heart Activation invites attention to the felt body as well as to the heart’s symbolic meaning.',
          'Research describes an intrinsic cardiac nervous system with sensory, local-circuit and motor neurons that participates in regulating the heart and communicates with the wider nervous system. An estimate of about 40,000 sensory neurons is sometimes cited; that specific figure and classification are not established by the review linked below. A heart can generate a rhythm without direct brain commands because it contains pacemaker cells; that is not evidence that it stores autobiographical memories.',
          'The idea that experiences of love are held in heart tissue and reactivated there is a hypothesis. The cardiac-neuron and oxytocin studies do not establish this claim about personal memory.' ], refs:['armour','jankowski']},
        {title:'Breath, heart-rate variability and resonance', paragraphs:[
          'Heart-rate variability (HRV) describes variation in the time between heartbeats. Heart rate naturally changes with breathing, and the baroreflex links blood-pressure changes with adjustments in heart rate.',
          'The practice offers natural breathing and an adjustable guide; its initial guide is five seconds in and five seconds out, or six breaths per minute. HRV biofeedback research investigates breathing near a person’s resonance frequency. That frequency varies between people, and this site does not measure it or provide HRV feedback.',
          'A large app dataset reported 0.10 Hz as its most common coherence frequency, but it measured sessions from people using one biofeedback app, not a representative sample of every person. A regular trace is a measurement, not proof of a particular emotion or a guarantee of health.' ], refs:['lehrer','balaji']},
        {title:'What feeling may add', paragraphs:[
          'Heart Activation invites a sincere feeling of love or appreciation to add an emotional dimension to slow breathing. Attend to a felt sense of care while maintaining a comfortable breath.',
          'Possible pathways associated with love and care include a caregiving and reward network involving regions such as the orbitofrontal cortex, anterior cingulate, striatum and ventral tegmental area. Oxytocin release, vagal activity and cortisol have also been proposed as relevant pathways. Studies of romantic and maternal love compared brain activity while people viewed photographs of loved ones and comparison individuals; a separate small study compared HRV patterns during self-induced anger and appreciation. These observations do not establish that this exercise activates a unique circuit, releases a specified amount of oxytocin or suppresses cortisol.',
          'A randomised meditation study also examined telomere length after loving-kindness and mindfulness training. Its result is interesting, but it does not directly test heart-focused breathing or establish the long-term biological effects of this practice.' ], refs:['bartels2000','bartels2004','mccraty','lenguyen']},
        {title:'Sincerity, expression and effort', paragraphs:[
          'The practice distinguishes a feeling that is genuinely present from an attempt to perform or force an emotion. Start with whatever degree of warmth or care can honestly be felt, then sustain and gently deepen it.',
          'Research on facial expression has examined differences between types of smiles and associated brain activity. Gross and Levenson studied the short-term effects of suppressing expressions during emotional films. Those studies do not provide a reliable test of whether a person’s feeling is genuine, and suppressing an expression is not the same thing as intentionally cultivating care.',
          'In practice, acknowledge what is present. A subtle or absent feeling is useful information; attention can remain gentle without demanding a specific experience.' ], refs:['ekman','gross']},
        {title:'Ambient sound and brain rhythms', paragraphs:[
          'The site offers an optional ambient sound with selectable pulse rates. Alpha and delta rhythms are discussed as topics for exploration; the heart practice does not require sound.',
          'Lustenberger and colleagues’ 2015 study investigated 10 Hz activity and creativity using electrical stimulation applied through scalp electrodes, not binaural beats or an audio track. The experiment therefore cannot establish that this site’s sound produces the same brain activity, creativity change, sleep or relaxation.' ], refs:['lustenberger']}
      ];
      const bodyTheory=[
        {title:'The body as a source of information', paragraphs:[
          'Signal Psiduction treats bodily sensation as an entry point into feeling. An apparently undivided mood can be explored through its sensory features and the meanings that form around them.',
          'Interoception research concerns how signals from within the body are sensed and represented. Sensations can contribute to emotional experience, but a particular location, texture or movement does not uniquely identify an emotion. Context, interpretation and individual differences matter.',
          'You may notice a pattern of bodily sensations before you can put the emotion into words. For example, a racing heart and a fluttering stomach can accompany anxiety before an exam or excitement before a reunion.' ], refs:['craig']},
        {title:'Fourteen vectors, fourteen shape cues', paragraphs:[
          'Signal Psiduction pairs each shape level with one vector. Circle represents awareness as an unbroken field; half-circle represents attention as a focus within that field. The later shapes introduce location and boundary, quality, intensity, time and rhythm, movement, direction, felt tone, impulse, coherence, meaning, confidence and responsiveness.',
          'These shape pairings are proposed memory cues for this practice. Some vectors depend on others: direction may be absent without movement; coherence compares aspects of experience; meaning is an interpretation. An unclear or absent quality is a valid observation.',
          'The number of selected vectors follows the shape’s position in the Signal training sequence, not its geometric edge count. Earlier vectors can remain present while attention moves among them; awareness is involved throughout, even when not singled out.' ], refs:['maia']},
        {title:'Find an anchor and refine noticing', paragraphs:[
          'Rest attention in one comfortable region and, if useful, lightly place a hand there as a temporary anchor. The aim is steadiness of attention rather than making a sensation appear.',
          'Fine noticing compares nearby experiences, such as before and after a breath, or hand on the chest and hand lifted. Describe only what you notice; the two moments may not feel different.',
          'Repeated observation may make personal patterns easier to recognise. This is a learning hypothesis for the practice, rather than proof that every person’s accuracy will improve over a particular number of weeks.' ], refs:[]},
        {title:'Confidence is different from accuracy', paragraphs:[
          'After describing a sensation, ask how close the description feels to what was experienced and how confident you are. Strong sensation, confidence and objective accuracy are different things.',
          'Garfinkel and colleagues distinguished objective heartbeat-detection accuracy, subjective confidence in bodily perception and awareness of the match between confidence and accuracy. Their experiment concerns heartbeat tasks; it does not validate an emotion inferred from a sensation.' ], refs:['garfinkel']},
        {title:'From sensation to meaning', paragraphs:[
          'The practice explores a possible chain: sensation, what attracts attention, the interpretation that arises, and the action the body seems ready to take. Observing the chain can create space to consider an interpretation before acting on it.',
          'For example, a warm sensation may accompany a memory and an urge to move closer. Describe the sensation separately from the interpretation; the same sensation can have different meanings in different circumstances.',
          'The practice can also include noticing how a sensation changes or stays the same when attention or posture shifts. A change is an observation; its cause remains a question to investigate.' ], refs:[]}
      ];
      const streamTheory=[
        {title:"A living field of experience", paragraphs:[
          "Open Streaming begins by turning inward, usually with eyes closed, and following what unfolds. Images, inner speech, sounds, spatial impressions, sensations, emotions and meanings may move into and through one another. A stream can be vivid or subtle, visual or nonvisual; the inner eye is an invitation to inward attention, not a requirement to see pictures.",
          "One way to understand it is as an evolving field rather than a succession of isolated objects. A forest, for example, may include a point of view, movement, atmosphere and felt meaning as well as its visible features. As attention shifts, the field can reorganise around something previously in the background. This is a proposed way to describe experience, not a claim that the inner world is physically separate from the mind."
        ], refs:["zeman"]},
        {title:"Continuity through change", paragraphs:[
          "The movement may take many forms: a scene transforms, an association leads elsewhere, a sound changes the atmosphere, or a subtle feeling redirects attention. A connection can be spatial, sensory, emotional or meaningful without needing to be named or counted.",
          "Continuity does not mean maintaining a perfect picture or avoiding all gaps. A pause, uncertainty or change in clarity can be part of the experience. When something reappears, following it is enough. In this model, the developing capacity is to remain available to movement and return to it, rather than to force an unbroken sequence."
        ], refs:[]},
        {title:"Receptivity, agency and emergence", paragraphs:[
          "The stream can be received, gently shaped, or both. You might deliberately imagine a doorway and then encounter an unplanned landscape; that landscape may invite another choice. What arises and what is introduced are not always sharply separable.",
          "The proposed skill is flexible participation: staying open enough for novelty while being able to influence direction when it feels natural. Neither total passivity nor constant control is the goal. Research on mind wandering distinguishes intentionality from awareness, although it does not test this particular practice."
        ], refs:["seli"]},
        {title:"The inner world as a navigable space", paragraphs:[
          "An image need not be treated only as something observed. A scene can have depth, a sense of location and paths through it; attention may approach, enter, move through or leave it. An imagined tunnel or wormhole can provide initial momentum, after which the scene is free to develop in its own way.",
          "This suggests a possibility. the stream is not only a flow of content but also a changing field in which a person can explore their own imagined position and movement. Spatial vividness varies greatly and is not a measure of success; words, sound, felt direction or an abstract sense of place are equally valid ways in."
        ], refs:[]},
        {title:"Perspective and the sense of self", paragraphs:[
          "An optional exploration is to imagine being a UFO moving through an inner landscape. Experience the movement from within the craft, looking forward toward a destination; then imagine seeing the craft from outside, already at that destination. The scene can continue to change as you follow it.",
          "This explores how the sense of identity, movement, place and perspective can shift within an unfolding stream. Moving between an immersed viewpoint and a view of the whole scene is an invitation to explore, not a required sequence or proof of an external event."
        ], refs:[]},
        {title:"Attention within the flow", paragraphs:[
          "Attention can rest on a detail while a wider scene remains implicit, or move from a foreground image to its surrounding atmosphere. It can also notice a shift without stopping the experience to analyse it. Immersion and gentle awareness are not necessarily opposites.",
          "A useful distinction is between experiencing something and noticing that you are experiencing it. Research on mind wandering suggests that awareness and intentionality can vary independently. The implication here is a possibility for practice, not evidence that constant self-observation is needed or beneficial."
        ], refs:["seli"]},
        {title:"Meaning as a changing context", paragraphs:[
          "Meaning is not only a label attached after an image appears. A remembered place may feel welcoming or threatening; that felt context can make different details salient and suggest where the stream goes next. A new image or association may in turn change the meaning of the scene.",
          "This is a proposed feedback between content, attention and interpretation. It offers a way to explore how an inner world develops without requiring a person to extract a fixed number of relationships. A connection may be noticed naturally, left unspoken or never arise at all."
        ], refs:[]},
        {title:"Discernment without breaking the stream", paragraphs:[
          "An experience can be spontaneous, intentionally imagined, influenced by a suggestion, inferred, or a mixture. Vividness, felt significance and confidence describe the experience; they do not by themselves establish the source or accuracy of an impression.",
          "During practice there is no need to interrupt the flow to classify every image. Afterwards, if reflecting, distinguish what was experienced from what it seemed to mean and from anything independently checked. This makes exploration more open as well as more discerning."
        ], refs:[]},
        {title:"What might become more flexible?", paragraphs:[
          "The theory proposes several capacities that could be explored: sustaining or returning to a flow, following transformations, moving between immersion and wider awareness, shifting imagined perspective, and choosing when to invite a direction. These are possibilities for observation, not a rigid sequence or a checklist to complete.",
          "A creative-incubation study found improved later performance on previously encountered unusual-uses problems after an undemanding task. It did not test this exercise or show that streaming improves general intelligence. The effects and transfer of this particular practice remain questions for direct study."
        ], refs:["baird"]},
        {title:"Imagining yourself as a UFO", paragraphs:[
          "One reported exercise describes a flight imagined from within a vehicle and then from outside, with the vehicle seen at its destination. As an optional adaptation, imagine that you are a UFO: let the feeling of being the craft and moving through space become part of your stream. You might direct the craft up, down or sideways, shifting between the forward view from within and an outside view of the craft at its destination when it feels natural.",
          "Notice how changing your imagined identity or viewpoint may alter the scene, your sense of movement and what arises next. You can follow those changes wherever they lead. This is an exploration in imagination; it does not require equipment, a fixed number of switches or a particular outcome."
        ], refs:[]},
        ...(stage.id==='open-streaming'?[]:[
        {title:'Shape practice: relationships and structure', paragraphs:[
          'A relationship states how two elements connect; a list of objects or properties does not by itself state that connection. The shape framework proposes organising identified relationships into an interconnected structure.',
          'Wave Psiduction gives this structured activity its place alongside Signal, Frequency and Oscillatory Psiduction. Open Streaming requires no prescribed shape or relationship count.' ], refs:[]}
        ])
      ];
      const frequencyTheory=[
        {title:'State, stream and energetic fluency',paragraphs:[
          'Frequency Psiduction proposes that the felt state of attention and emotion can influence what arises in the stream and how fluently it moves. A memory or image arising in the stream can also change that state.',
          'Energetic fluency describes the felt ease and continuity of the experience, not its speed or the number of images produced. A quiet stream may be fluid; changes and pauses are welcome.',
          'Frequency is used here as a description of lived experience, not as a claim that a feeling is a specific measurable brain-wave frequency.' ],refs:[]},
        {title:'Signal and heart foundations',paragraphs:[
          'Heart Activation brings attention to the heart area and invites a sincere feeling of love to arise, be sustained and deepen with the breath. Signal Psiduction explores bodily awareness through the fourteen named vectors, including location and boundary, quality, intensity, movement, felt tone, meaning and uncertainty.',
          'Bring their insights into the stream as a whole, noticing what changes without forcing an outcome.' ],refs:[]}
      ];
      const transmutationTheory=[
        {title:'Agency and felt experience',paragraphs:[
          'In this practice, felt energy describes the bodily character of a state. The Agency hexagram organises qualities you can practise alone or in combination and then recognise in choices and actions.',
          'The progression first changes how many qualities you hold and then changes how you distribute attention within each breath.' ],refs:[]}
      ];
      frequencyTheory.push(
        {title:'Shapes and felt qualities',paragraphs:[
          'In Frequency Practice, the selected shape helps you explore felt qualities within one activation. Through Octagon the preview offers a place for each selected quality; at the later shapes it offers four places to attend rather than requiring 9, 12, 30 or 120 feelings.',
          'A quality can be absent, mixed or uncertain. Frequency here describes the character of the experience, while the ambient sound controls select a separate audio pulse rate.'
        ],refs:[]}
      );
      streamTheory.unshift(
        {title:'Wave Psiduction and Open Streaming',paragraphs:[
          'Unity Psiduction brings together Signal, Frequency, Wave, Oscillatory and Synchronised Psiduction. Wave lets you represent a scene in symbols, change one part and follow the consequences. Wave follows the consciousness stream and, when a shape is selected, explores the relationships within it.',
          'Open Streaming offers a way to follow experience without a prescribed shape or relationship count. The stream can include imagery, inner speech, sound, sensation, emotion, movement and meaning; visual vividness is not required.'
        ],refs:['zeman']},
        {title:'Relationship, interdependence and inference',paragraphs:[
          'A relationship identifies participants and how they connect. Interdependence asks whether and how the relationships constrain, enable or explain one another. An inference is a conclusion supported by those meanings and any stated conditions.',
          'For example, if A is 2 metres below B and B is 3 metres below C, A is 5 metres below C. The conclusion follows from the two height differences. A closed shape by itself does not establish causal feedback or a shared function.',
          'Clement and Gentner studied the use of connected relational systems in analogy; Kroger and colleagues compared relational complexity with difficulty produced by distractors. Their experiments inform the questions the practice can pose.'
        ],refs:['clement','kroger']}
      );
      const unitiveTheory=[
        {title:'Remembering by place', paragraphs:[
          'Choose a remembered or imagined location. Give an experience a precise place there and practise returning to it.' ],refs:['wagner']},
        {title:'Designing a cue', paragraphs:[
          'An invented association can help you recover the entry at a location. It can also call up a different entry elsewhere in the palace. Give the cue a precise consequence you can try on a later visit.' ],refs:[]},
        {title:'Trying the connections', paragraphs:[
          'Trace one route from its beginning. Change a cue and see which later steps depend on it. When several routes lead to the same entry, try a different way in.' ],refs:[]}
      ];
      return {heart:heartTheory,body:bodyTheory,frequency:frequencyTheory,transmutation:transmutationTheory,stream:streamTheory,unitive:unitiveTheory}[mode];
    }
    const labReferences=Object.freeze({
      clement:{title:'Clement & Gentner (1991) · Systematicity in analogy',url:'https://groups.psych.northwestern.edu/gentner/papers/ClementGentner91.pdf',summary:'Three experiments examined how relations embedded in a common system influence analogical judgments and predictions.'},
      kroger:{title:'Kroger et al. (2002) · Relational complexity',url:'https://pubmed.ncbi.nlm.nih.gov/11950765/',summary:'A reasoning study varied relational complexity and compared it with difficulty increased by adding distractors.'},
      chekaf:{title:'Chekaf et al. (2018) · Compression and fluid intelligence',url:'https://pubmed.ncbi.nlm.nih.gov/29524237/',summary:'Performance on compressible colour sequences was associated with Raven’s matrices performance. This was not a trial of shape or breath-back training.'},
      wagner:{title:'Wagner et al. (2021) · Method of loci and durable memory',url:'https://pubmed.ncbi.nlm.nih.gov/33658191/',summary:'A mnemonic-training study investigated word-list memory and neural measures in people using the method of loci.'},
      zeman:{title:'Zeman et al. (2015) · Lives without imagery',url:'https://pubmed.ncbi.nlm.nih.gov/26115582/',summary:'A report of people describing lifelong absence of voluntary visual imagery. It illustrates variation in imagery; vivid pictures are not a prerequisite for the practice.'},
      seli:{title:'Seli et al. (2017) · Intentionality and awareness in mind wandering',url:'https://pmc.ncbi.nlm.nih.gov/articles/PMC5572547/',summary:'Research distinguishes deliberate versus spontaneous mind wandering from whether a person is aware of it. It did not test consciousness streaming.'},
      baird:{title:'Baird et al. (2012) · Mind wandering and creative incubation',url:'https://pubmed.ncbi.nlm.nih.gov/22941876/',summary:'An undemanding task preceded improved later performance on previously encountered unusual-uses problems. The study did not test this method or general intelligence.'},
      armour:{title:'Armour (2008) · The intrinsic cardiac nervous system',url:'https://pubmed.ncbi.nlm.nih.gov/17981929/',summary:'Review of cardiac sensory, local-circuit and motor neurons and their interactions with central control. It does not establish memory of personal experiences in the heart.'},
      jankowski:{title:'Jankowski et al. (1998) · Oxytocin in the rat heart',url:'https://pubmed.ncbi.nlm.nih.gov/9826739/',summary:'Laboratory research found oxytocin and related signalling in rat cardiac tissue. The often-quoted atrium-to-uterus comparison is from rats, not a measurement of human feelings or stored memories.'},
      lehrer:{title:'Lehrer & Gevirtz (2014) · How HRV biofeedback may work',url:'https://pmc.ncbi.nlm.nih.gov/articles/PMC4104929/',summary:'A review of respiration, resonance and baroreflex mechanisms. It discusses individual resonance, not a universal required breathing rate.'},
      balaji:{title:'Balaji et al. (2025) · HRV biofeedback app sessions',url:'https://www.nature.com/articles/s41598-025-87729-7',summary:'Observational analysis of 1.8 million sessions from users of a HeartMath app; 0.10 Hz was the most common coherence frequency. Sessions are not unique participants, and associations do not establish causation.'},
      bartels2000:{title:'Bartels & Zeki (2000) · Romantic love',url:'https://pubmed.ncbi.nlm.nih.gov/11117499/',summary:'An fMRI study of 17 people viewing partner and friend photographs found differences in activity across several brain regions. It did not test the present exercise.'},
      bartels2004:{title:'Bartels & Zeki (2004) · Maternal and romantic love',url:'https://pubmed.ncbi.nlm.nih.gov/15006682/',summary:'An fMRI comparison of maternal attachment with romantic-love findings. Its neural observations do not show that heart-focused breathing uniquely switches a particular network on or off.'},
      mccraty:{title:'McCraty et al. (1995) · Emotion and HRV spectra',url:'https://pubmed.ncbi.nlm.nih.gov/7484873/',summary:'The authors reported differences in short-term HRV spectral patterns during self-induced anger and appreciation. The abstract alone does not establish that breathing was matched.'},
      lenguyen:{title:'Le Nguyen et al. (2019) · Loving-kindness meditation and telomeres',url:'https://pubmed.ncbi.nlm.nih.gov/31185369/',summary:'A 12-week randomised study of 142 adults compared loving-kindness, mindfulness and a waitlist. The loving-kindness group showed less telomere shortening than the waitlist; the mindfulness result was intermediate and not significantly different from either. It did not test this heart exercise.'},
      corrigendum:{title:'Le Nguyen et al. (2019) · Published correction',url:'https://pubmed.ncbi.nlm.nih.gov/31526525/',summary:'The authors corrected transposed group sample sizes in the original report.'},
      ekman:{title:'Ekman, Davidson & Friesen (1990) · Duchenne smiles',url:'https://pubmed.ncbi.nlm.nih.gov/2319446/',summary:'Compared smiles with and without eye-muscle involvement and associated measures of experience and brain activity. A smile pattern alone cannot reliably certify a feeling as genuine.'},
      gross:{title:'Gross & Levenson (1997) · Suppressing emotional expression',url:'https://pubmed.ncbi.nlm.nih.gov/9103721/',summary:'In an experiment with 180 women viewing films, instructions to suppress expression altered responses including cardiovascular sympathetic activity. Suppression is a different intervention from cultivating a felt sense of care.'},
      lustenberger:{title:'Lustenberger et al. (2015) · Frontal alpha activity and creativity',url:'https://pubmed.ncbi.nlm.nih.gov/25913062/',summary:'A small randomised crossover experiment investigated 10 Hz transcranial electrical stimulation and a creativity measure. It did not test binaural beats or the ambient audio on this site.'},
      maia:{title:'Mehling et al. (2018) · Dimensions of bodily awareness',url:'https://pmc.ncbi.nlm.nih.gov/articles/PMC6279042/',summary:'The MAIA-2 study used self-report to examine multiple dimensions of bodily awareness. It does not test this shape progression.'},
      craig:{title:'Additional background: Craig (2002) · Interoception',url:'https://pubmed.ncbi.nlm.nih.gov/12154366/',summary:'A review of bodily physiological representation and possible relationships with feeling and self-awareness.'},
      garfinkel:{title:'Additional background: Garfinkel et al. (2015) · Accuracy and awareness',url:'https://pubmed.ncbi.nlm.nih.gov/25451381/',summary:'Distinguishes heartbeat-detection performance, subjective sensibility and confidence–accuracy correspondence.'}
    });
    function renderLabTheory(){
      const topic=labLessonKey(),sections=laboratoryTheory(topic),refs=[...new Set(sections.flatMap(s=>s.refs))];
      if(refs.includes('lenguyen'))refs.splice(refs.indexOf('lenguyen')+1,0,'corrigendum');
      q('[data-lab-theory]').innerHTML=`<div class="lab-theory-heading"><p class="eyebrow">GO DEEPER</p><h2>Theory and research</h2><p>Explore ${esc(labMode==="frequency"?labNames.frequency:labNames[labMode])}, its place within Unity Psiduction, and the research relevant to its ideas.</p></div>${sections.map(section=>`<details class="lab-theory-section"><summary>${esc(section.title)}</summary><div>${section.paragraphs.map(p=>`<p>${esc(p)}</p>`).join('')}${section.refs.length?`<p class="lab-related">Related research: ${section.refs.map(key=>`<a href="${labReferences[key].url}" target="_blank" rel="noopener noreferrer">${esc(labReferences[key].title)}</a>`).join(' · ')}</p>`:''}</div></details>`).join('')}${refs.length?`<section class="lab-references" aria-label="Research studies"><h3>Research and sources</h3><p>Open a study to read its original abstract or article.</p>${refs.map(key=>{const r=labReferences[key];return `<article><h4><a href="${r.url}" target="_blank" rel="noopener noreferrer">${esc(r.title)} ↗</a></h4><p>${esc(r.summary)}</p></article>`;}).join('')}</section>`:''}`;
      if(topic==='stream'){
        const details=document.createElement('details');
        details.className='lab-theory-section wave-research';
        const summary=document.createElement('summary');
        summary.textContent='Interdependence, inference and the shape progression';
        details.append(summary,document.getElementById('wave-reasoning-material').content.cloneNode(true));
        if(WAVE[stage.id]){
          const formal=document.createElement('details');
          formal.className='lab-theory-section';
          const pairing=WAVE[stage.id];
          const isMesh=stage.relationCount>12;
          const title=isMesh?'Numbered edges in the geometric model':'Numbered relationships in the teaching chair';
          formal.innerHTML=`<summary>Current example · ${esc(stage.name)} · ${esc(pairing.name)}</summary><p>${esc(pairing.why)}</p><p>${esc(pairing.example)}</p><p>${esc(pairing.check)}</p><details><summary>${esc(title)}</summary>${isMesh?'<p>Each entry names the endpoints and the adjacent faces of an edge in the reference mesh.</p>':''}<ol>${waveRegister().map(r=>'<li>'+esc(r)+'</li>').join('')}</ol></details>`;
          details.append(formal);
        }
        q('[data-lab-theory]').querySelector('.lab-theory-heading').after(details);
      }
    }
    function renderLab() {
      const topic=labLessonKey(),lessons=laboratoryLessons(topic);labPage=Math.max(0,Math.min(labPage,lessons.length-1));const lesson=lessons[labPage];
      renderLabTheory();
      q('[data-lab-tabs]').innerHTML=labOrder.map(name=>`<button type="button" data-lab-tab="${name}" aria-pressed="${labMode===name}">${esc(labNames[name])}</button>`).join('');
      const modules=q('[data-lab-modules]');modules.hidden=labMode!=='frequency';
      modules.innerHTML=Object.keys(labModuleNames).map(name=>`<button type="button" data-lab-module="${name}" aria-pressed="${labModule===name}">${esc(labModuleNames[name])}</button>`).join('');
      const nextLabel=labMode==='frequency'&&labModule!=='integrated'?'Next: '+labModuleNames[labModule==='heart'?'transmutation':'integrated']+' →':labOrder.indexOf(labMode)<labOrder.length-1?'Next: '+labNames[labOrder[labOrder.indexOf(labMode)+1]]+' →':'Back to practice';
      const progressName=labMode==='frequency'?labNames.frequency+' · '+labModuleNames[labModule]:labNames[labMode];
      q('[data-lab-content]').innerHTML=`<p class="eyebrow lab-progress">${String(labPage+1).padStart(2,'0')} / ${String(lessons.length).padStart(2,'0')} · ${esc(progressName)}</p><h2 tabindex="-1" data-lab-heading>${esc(lesson.title)}</h2><p class="lab-body">${esc(lesson.body)}</p><div class="lab-try"><p class="eyebrow">Try it</p><p>${esc(lesson.try)}</p></div><details class="lab-example"><summary>See an example</summary><p>${esc(lesson.example)}</p></details><div class="lab-nav"><button type="button" class="text-button" data-lab-previous ${labPage===0?'disabled':''}>← Previous</button><button type="button" class="button secondary" data-lab-next>${labPage===lessons.length-1?esc(nextLabel):'Next →'}</button></div>`;
      all('[data-lab-tab]').forEach(el=>el.addEventListener('click',()=>{labMode=el.dataset.labTab;labPage=0;renderLab();q('[data-lab-tab="'+labMode+'"]').focus();}));
      all('[data-lab-module]').forEach(el=>el.addEventListener('click',()=>{labModule=el.dataset.labModule;labPage=0;renderLab();q('[data-lab-module="'+labModule+'"]').focus();}));
      q('[data-lab-previous]').addEventListener('click',()=>{if(labPage>0){labPage--;renderLab();q('[data-lab-heading]').focus();}});
      q('[data-lab-next]').addEventListener('click',()=>{if(labPage<lessons.length-1){labPage++;renderLab();q('[data-lab-heading]').focus();}else if(labMode==='frequency'&&labModule!=='integrated'){labModule=labModule==='heart'?'transmutation':'integrated';labPage=0;renderLab();q('[data-lab-heading]').focus();}else {const next=labOrder.indexOf(labMode)+1;if(next<labOrder.length){labMode=labOrder[next];labModule=labMode==='frequency'?'heart':'integrated';labPage=0;renderLab();q('[data-lab-heading]').focus();}else closeLab();}});
    }
    function openLab(){if(clock?.snapshot().status==='running')pause();testAudio.stop();labMode=exercise==='body'?'signal':['frequency','heart'].includes(exercise)?'frequency':exercise;labModule=exercise==='heart'?'heart':exercise==='frequency'&&frequencyModule==='transmutation'?'transmutation':'integrated';labPage=0;renderLab();q('[data-practice-surface]').hidden=true;q('[data-lab-surface]').hidden=false;q('[data-lab-title]').focus();q('[data-lab-surface]').scrollIntoView({block:'start'});}
    function closeLab(){q('[data-lab-surface]').hidden=true;q('[data-practice-surface]').hidden=false;q('[data-review-examples]')?.focus();}
    function mountLociProgression() {
      const container=q('[data-loci-progression]');
      if(!container)return;
      let index=Math.max(0,D.STAGES.indexOf(stage));
      function draw(focus) {
        const shape=D.STAGES[index], lesson=currentLociLesson(shape.id);
        const before=index?D.STAGES[index-1].name:null;
        container.querySelector('.loci-progress-icon')?.children[0]?.remove();
        container.innerHTML=`<div class="loci-progression-head"><span>Preview · ${String(index+1).padStart(2,'0')} / ${D.STAGES.length}</span><strong>${before?esc(before)+' → ':''}${esc(shape.name)}</strong></div>${shape.id===stage.id?'':`<p class="loci-preview-note">Your practice is still on ${esc(stage.name)}. <button type="button" class="text-button" data-preview-return>Return to ${esc(stage.name)}</button></p>`}<div class="loci-progression-grid"><div class="loci-progression-copy"><h4 data-loci-progress-title tabindex="-1">${esc(lesson.name)}</h4><p>${esc(lesson.prompt)}</p><p class="loci-recall-check">${esc(lesson.check)}</p></div><div class="loci-progression-symbol" aria-label="${esc(shape.name)}"><span class="loci-progress-icon" aria-hidden="true"></span><strong>${esc(shape.name)}</strong><small>${esc(lociScale(shape))}</small></div><div class="loci-progression-copy"><h4>Example</h4><p>${esc(lesson.example)}</p></div></div><div class="loci-progression-nav"><button type="button" class="text-button" data-loci-prev ${index===0?'disabled':''}>← Previous example</button><button type="button" class="text-button" data-loci-next ${index===D.STAGES.length-1?'disabled':''}>Next example →</button></div>`;
        container.querySelector('.loci-progress-icon').appendChild(symbolFor(shape.id,140));
        container.querySelector('[data-preview-return]')?.addEventListener('click',()=>{index=Math.max(0,D.STAGES.indexOf(stage));draw(true);});
        container.querySelector('[data-loci-prev]').addEventListener('click',()=>{if(index>0){index--;draw(true);}});
        container.querySelector('[data-loci-next]').addEventListener('click',()=>{if(index<D.STAGES.length-1){index++;draw(true);}});
        if(focus)container.querySelector('[data-loci-progress-title]').focus({preventScroll:true});
      }
      draw(false);
    }
    function taskGuide(focus) {
      if (exercise==='stream' || stage.id==='open-streaming') return null;
      return root.FormPracticeLevels.guide({level,exercise,stage,frequencyModule,lociStep,signalFocus:focus});
    }

    function teachingGuide(wave,lesson) {
      const name = frequencyActive() ? labModuleNames[exercise==='heart'?'heart':frequencyModule] :
        exercise==='unitive' ? 'Oscillatory · '+LOCI_COURSE[lociStep].title : exerciseNames[exercise];
      if(stage.id==='open-streaming') return `<details class="practice-guide"><summary>How to practise ${esc(name)}</summary>${practiceInstructions()}</details>`;
      const {track,goal,method,operation,skill,test,repair} = root.FormPracticeLevels.teaching({exercise,level,frequencyModule,lociStep});
      const heading = wave ? wave.name+' · '+goal.title : skill;
      const explanation = wave ? operation : lesson.summary;
      const number = D.STAGES.indexOf(stage)+1;
      const subject = levelNames[level]+' · '+stage.name;
      let shapeHint = '';
      if(exercise==='body') {
        const last=signalAnchor().label;
        shapeHint=number===1 ? 'This shape repeats Awareness on every breath.' :
          `This cycle has ${number} breaths. ${last} comes on breath ${number}. The questions on screen follow the current vector.`;
      } else if(exercise==='unitive') {
        shapeHint=currentLociLesson().prompt+' The pencil illustration is a separate rehearsal. Previous example and Next example preview other shapes. Use the shape picker to change practice.'+
          (lociStep<2?' Use Continue below the timer to unlock the next step at this level.':'');
      } else if(isTransmutation()) {
        shapeHint=root.AgencyPractice.stages[stage.id].prompt;
      } else if(exercise==='heart') {
        shapeHint=HEART_SHAPES[stage.id].practice;
      } else if(exercise==='frequency') {
        shapeHint=FEELING_AND_STORY[stage.id].freq.why;
      } else if(wave) {
        shapeHint=wave.why;
      } else {
        shapeHint='Let the next event arrive by itself. The example below is one possible path through this shape. You can let it go as soon as the stream moves elsewhere.';
      }
      const key=level+'/'+stage.id+'/'+routeMode();
      const previous=q('.practice-guide');
      const keepOpen=previous?.open && previous.dataset.guideKey===key;
      return `<section class="task-guide" aria-label="${esc(subject)} guidance">
          <div class="lesson-context">${esc(subject)}</div>
          <h3>${esc(heading)}</h3>
          <p>${esc(explanation)}</p>
        </section>
        <div class="lesson-tools" data-shape-lessons="${track}">
          <details class="practice-guide${wave?' wave-guide':''}" data-guide-key="${esc(key)}"${keepOpen?' open':''}>
            <summary aria-label="How to practise ${esc(name)}">${root.FormLessonBook.icon('guide')}<span>How to practise</span></summary>
            <div class="lesson-method">
              <h3>${esc(name)} · ${esc(stage.name)}</h3>
              <p class="book-purpose">${esc(wave?skill:operation)}</p>
              <dl><dt>Begin</dt><dd>${esc(method[0])}</dd>
                <dt>Follow the guide</dt><dd>${esc(method[1])}</dd>
                <dt>On ${esc(stage.name)}</dt><dd>${esc(shapeHint)} <span data-shape-skill></span></dd></dl>
              ${level==='advanced'?'<details class="sign-key"><summary>A key to the notation</summary><p>Choose a letter for each part. If W is warmth, W↑ means it increases and W↓ means it decreases. W₁ and W₂ are the first and second readings. W₂ ≈ W₁ means they feel much alike.</p><p>Define the link too. A → B might mean “A brings B to mind”. Try A again and see if B returns. Use ? when you cannot tell. Each example defines its own signs.</p></details>':''}
              <div data-guided-turn></div>
              <dl><dt>If you lose the thread</dt><dd>${esc(method[2])}</dd>
                <dt>Before moving on</dt><dd>${esc(test)}</dd></dl>
              <details class="book-repair"><summary>What if I’m unsure?</summary><p>${esc(repair)}</p></details>
              <div class="lesson-links"><button type="button" class="text-button" data-next-rehearsal>Try the next example →</button>
                <button type="button" class="text-button" data-lessons-practice>Return to practice ↓</button></div>
            </div>
            <details class="lesson-notes"><summary>${wave?'Five stages of Wave N-back':'More about '+esc(name)}</summary>
              ${practiceInstructions()}
            </details>
          </details>
          <button type="button" class="book-trigger" data-open-cases aria-expanded="false" aria-controls="case-book">${root.FormLessonBook.icon('cases')}<span>5 examples</span></button>
          <button type="button" class="book-trigger" data-open-comparison aria-haspopup="dialog" aria-controls="comparison-book">${root.FormLessonBook.icon('compare')}<span>Compare levels</span></button>
          <section class="level-examples" hidden id="case-book" aria-label="${esc(subject)} examples">
            <div data-lesson-content></div>
          </section>
          <dialog class="lesson-comparison" aria-labelledby="comparison-title" id="comparison-book">
            <header><div><span class="book-kicker">${esc(name)} · ${esc(stage.name)}</span>
              <h3 id="comparison-title">Compare levels</h3></div>
              <div class="book-options"><button type="button" class="book-close" data-compare-top aria-label="Back to comparison overview">↑</button>
              <button type="button" class="book-close" data-close-comparison aria-label="Close comparison" autofocus>Close ×</button></div></header>
            <div class="comparison-scroll" data-comparison-content></div>
          </dialog>
        </div>`;
    }

    function bindTeachingGuide() {
      const box=q('[data-shape-lessons]');
      if(!box) return;
      root.FormLessonBook.bind({
        host,box,level,levelNames,stage,shapePicker,esc,
        anchor:exercise==='body'?signalAnchor().label:'',
        options:{exercise,frequencyModule,lociStep},
        status:()=>clock?.snapshot().status
      });
    }

    function practiceInstructions() {
      switch (exercise) {
        case 'stream':
          return stage.id==='open-streaming'
            ? '<p>Notice the next event in your stream. Choose a shape to start Wave N-back.</p>'
            : root.FormWavePractice.guide(level,stage);
        case 'unitive':
          return `<p>${esc(LOCI_COURSE[lociStep].description)}</p>
            <p>Begin with placement at Circle. On later shapes, build the pattern one connection at a time across breaths.</p>
            <details class="loci-background"><summary>About Oscillatory Psiduction and the method of loci</summary><p>Oscillatory Psiduction is the practice of learning to oscillate between the world you encounter through inner sight and the vision you give those experiences through memory mapping and the connections you forge between them.</p><p>As the stream unfolds, you give an experience a place in a remembered imagined space. You can later return to that place, recall the experience and connect it with what is unfolding now. In doing so, you move between the present stream and the experiences you have mapped.</p><p>Mapping also brings you into relationship with the state in which an experience was encoded. You can revisit a remembered frequency and practise returning to it, while recognising the states and strategies connected to earlier experiences. These memories can become experiences you re-enact and learn to synchronise with, carrying the practice into Synchronised Psiduction, the fifth stage.</p><p>The <a href="https://www.laits.utexas.edu/memoria/Cicero.html" target="_blank" rel="noopener noreferrer">method of loci</a>, or memory palace, is an ancient technique traditionally attributed to the Greek poet Simonides of Ceos and described by Cicero in <em>De Oratore</em>. To learn its basic principle, imagine placing an image at a remembered doorway, then returning to that doorway to retrieve it. From there, the locations and the kinds of places you use are yours to imagine and create.</p><p>In Oscillatory Psiduction, you give memories their own cues and build paths among the entries in your palace. The relationships you recognise in Wave Psiduction can guide the connections you make between what you map; those connections can, in turn, reveal new relationships as your stream unfolds. The two practices feed one another, cycling experiences, meanings and their felt energies between the present stream and memory.</p></details>`;
        case 'open':
          return `<p>Throughout these modules, you’ve been learning to stay aware of each event as it unfolds in consciousness. You’ve learned to let a sincere feeling of love arise from the heart, breathe with it and sustain and deepen its felt signal. Through Transmutation, you’ve practised honing a particular felt frequency and returning to it from a different state. With the method of loci, you’ve learned to map events in your stream to places along a familiar route, so that revisiting a place brings the event back to mind.</p>
        <p>Now you’re ready to bring it all together. In Synchronised Psiduction, let these skills begin to work on autopilot while you stream. Stay aware as one event gives way to the next. As a memory surfaces, you might feel your breathing change. You can bring that bodily response into focus, sense the shift in your felt frequency and encode it at a familiar place. You can tune back to a frequency you remember or follow a new connection between the memory and what’s unfolding now. Let the stream itself suggest what comes next.</p>
        <h3>Four meanings of synchronisation</h3><p><strong>First · Signal Psiduction.</strong> Synchronise with the body. Bring the sensations you have learned to notice into awareness as the stream unfolds. Notice their location, quality, intensity and movement, and how a sensation and an event in consciousness influence one another.</p>
        <p><strong>Second · Frequency Psiduction.</strong> Synchronise with your felt state. Attend to the frequency you are experiencing, including the feeling of love cultivated through Heart Activation and the qualities explored through Transmutation. Notice how that state shapes the contents of consciousness and how those contents can, in turn, change the state. Practise returning to and adjusting a frequency as the stream continues.</p>
        <p><strong>Third · Wave Psiduction.</strong> Synchronise with the movement and relationships within the stream. Let images, thoughts, sensations, feelings and meanings unfold, and notice the relationships and interdependencies that emerge among them. In this framework, a change in consciousness may involve a change in how these events come together and influence one another.</p>
        <p><strong>Fourth · Oscillatory Psiduction.</strong> Synchronise the present stream with what you have mapped in memory. Move between the experience arising now and the places, connections and states you have encoded. Return to an earlier experience or frequency and bring it into relationship with the present, so that an embodied state and its associated strategies can be recognised and re-enacted.</p>
        <p>Together, these four practices can move as one: bodily signals, felt frequency, the evolving stream and remembered experience continually inform one another. The project also proposes that each point of synchronisation has an internal and an external aspect, with consciousness, bodily action and the surrounding world meeting through movement in time and space. Within this framework, dimensional and energetic alignment may influence which possible realities become available to explore in consciousness. This proposed correspondence between inner and outer experience is at the heart of psi in the project.</p>`;
        case 'body':
          if (stage.id === 'open-streaming') return '<p>Bring your attention to one bodily sensation. Follow it for a breath and notice where or how it changes.</p>';
          return `<p><strong>${esc(stage.name)} · ${signalLimit()} ${signalLimit()===1?'vector':'vectors'}</strong> — This shape brings ${signalLimit()===1?'one vector':'these '+signalLimit()+' vectors'} into practice and invites you to notice how ${signalLimit()===1?'it informs your experience':'they influence and depend on one another'}. Follow the highlighted vector for one complete inhale and exhale. At the next inhale, move to the next vector; continue in order, returning to the first until your chosen time ends. If enabled, the bell marks each inhale and exhale.</p>`;
        case 'heart':
          return `<p>Begin by bringing a sincere feeling of love forward from the heart. Each shape builds on the last, applying what you learned in Signal Psiduction to notice, deepen and sustain that feeling throughout your experience.</p>`;
        case 'frequency':
          if (isTransmutation()) return `<p>Begin as you did in Heart Activation. Notice the feeling of care, then turn towards the first highlighted quality and feel what changes.</p>
            <p>At Circle, stay with one quality for a full inhale and exhale. At the next inhale, follow the highlighted quality again. The next four shapes build blends of two, three, four and five. From Hexagon onwards, keep five present and follow the shading to expand or soften each quality.</p>
            <p>The Agency hexagram is an example you can adapt or draw for yourself. Its twelve families represent qualities associated with the capacity to choose and act. Practise calling them up alone and together until you can recognise agency as a whole felt state.</p>
            <p><strong>Energetic → emotional → meaning entrainment</strong> begins with a bodily shift. You might feel yourself steady, recognise resolve and sense what “I choose” means. As with love in Heart Activation, repeated practice may make that state easier to enter and sustain. This model proposes “cellular learning” as a possible explanation for how the nervous system comes to recognise agency more deeply.</p>`;
          return '<p>As you breathe through the heart area, attend to the feeling of love as it arises. Use the shape to follow one quality you can feel. If a second quality emerges, notice how the two feel together. If an image or thought comes of its own accord, notice how the feeling colours it and whether it changes the feeling in turn.</p>';
      }
    }

    // Keep navigation and its fourteen engraved SVGs in the document.
    // Only the exercise content below the path changes when switching.
    let surface, shapePicker, shapeButtons, taskButtons, taskPanels = [];
    function mountNavigation() {
      surface=q('[data-practice-surface]');
      if (!surface || q('[data-lab-surface]')) {
        const icons=D.STAGES.map(shape=>G.miniIcon(shape.id,54));
        host.innerHTML=`<div data-practice-surface>${navigationHTML(D.STAGES,icons)}</div>`;
        surface=q('[data-practice-surface]');
      }
      const lab=document.createElement('div');
      lab.innerHTML=`
        <section class="learning-lab" data-lab-surface hidden aria-labelledby="lab-title">
          <button type="button" class="text-button lab-back" data-close-lab>← Back to practice</button>
          <p class="eyebrow">LEARNING LABORATORY</p><h1 id="lab-title" data-lab-title tabindex="-1">Learn the practice</h1>
          <p class="lab-intro">Pick something to try. You can take as long as you like.</p>
          <div class="training-exercises lab-tabs" data-lab-tabs role="group" aria-label="Choose a learning topic"></div>
          <div class="training-body-steps lab-modules" data-lab-modules role="group" aria-label="Frequency Psiduction learning modules" hidden></div>
          <p class="lab-research-jump"><button type="button" class="text-button" data-lab-research-jump>Read the research ↓</button></p>
          <article class="lab-lesson" data-lab-content></article>
          <section id="lab-theory" class="lab-theory" data-lab-theory aria-label="Theory and research"></section>
        </section>`;
      host.appendChild(lab.children[0]);
      shapePicker=q('[data-shape]');
      shapeButtons=all('[data-pick-shape]');
      taskButtons=all('[data-exercise]');
      q('[data-close-lab]').addEventListener('click',closeLab);
      q('[data-lab-research-jump]').addEventListener('click',()=>q('[data-lab-theory]').scrollIntoView({behavior:'smooth',block:'start'}));
      shapePicker.addEventListener('change',e=>onStageChange(e.target.value,routeMode()));
      shapeButtons.forEach(button => button.addEventListener('click',()=>{
        const id = button.dataset.pickShape;
        if(id!==stage.id)onStageChange(id,routeMode(),'[data-pick-shape="'+id+'"]');
      }));
      taskButtons.forEach(button => button.addEventListener('click', () => {
        const target=button.dataset.exercise;
        if (target===exercise || (target==='frequency' && frequencyActive())) return;
        finishSession();
        clock=null;
        exercise=target;
        if (exercise==='frequency' && frequencyModule==='heart') frequencyModule='integrated';
        onExerciseChange(routeMode());
        shapeFocus=0;
        pacing=pacingByExercise[exercise];
        duration=15;
        peek=null;
        lastPrompt='';
        announcement='';
        render();
        if (document.activeElement!==button) button.focus({preventScroll:true});
      }));
    }
    function updateNavigation() {
      if (!surface) mountNavigation();
      if (surface.hidden) {
        surface.hidden=false;
        q('[data-lab-surface]').hidden=true;
      }
      if (surface.dataset.practiceLevel!==level) {
        surface.dataset.practiceLevel=level;
        q('.current-level').textContent=levelNames[level];
      }
      const value=stage.id==='open-streaming'?D.STAGES[0].id:stage.id;
      if (shapePicker.value!==value) shapePicker.value=value;
      for (const button of shapeButtons) {
        const selected=String(button.dataset.pickShape===stage.id);
        if (button.getAttribute('aria-pressed')!==selected) button.setAttribute('aria-pressed',selected);
      }
      for (const button of taskButtons) {
        const selected=String(button.dataset.exercise===(frequencyActive()?'frequency':exercise));
        if (button.getAttribute('aria-pressed')!==selected) button.setAttribute('aria-pressed',selected);
      }
    }

    // Only the instructions and exercise artwork change between shapes.
    // Keep native form controls and their handlers alive across transitions.
    let sessionLayout, sessionPanel, durationChoices, controlsIdle = false;
    function togglePractice() {
      const status=clock?.snapshot().status;
      if(status==='running')pause();
      else if(status==='paused')resume();
      else start();
    }
    function createSessionPanel() {
      const holder=document.createElement('div');
      holder.innerHTML=`
        <div class="training-layout"><div class="training-primary"><section class="training-panel" aria-labelledby="exercise-title">
          <div class="training-panel-heading"><div><p class="eyebrow">THE EXERCISE</p><h2 id="exercise-title"></h2></div><div class="training-panel-controls"><span data-session-state class="training-state">At your own pace</span></div></div>
          <div data-live><div class="training-session-bar" data-session-bar><span data-timer aria-label="Time remaining" hidden>15:00</span><div><button type="button" class="text-button" data-start-toolbar>Start</button><button type="button" class="text-button" data-pause hidden>Pause</button><button type="button" class="text-button" data-end hidden>End practice</button></div></div>
            <div class="training-exercise-preview" data-exercise-preview><button type="button" class="text-button training-live-pace" data-live-pace hidden>Use my own rhythm</button>
            </div>
            <div class="training-progress" role="progressbar" aria-label="Session time elapsed" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" hidden><span data-fill></span></div>
            <p data-finished class="training-finish" hidden>Practice complete.</p></div>
          <div class="training-config" aria-label="Practice settings">
          <form class="training-rhythm" data-breath-form novalidate><div class="training-settings training-preset-grid"><label data-duration-field>Length<select data-duration></select></label><label>Breathing<select data-pacing><option data-natural-option value="natural" ${(exercise==='body'||isTransmutation())?'disabled hidden':''} ${pacing==='natural'?'selected':''}>My own rhythm</option><option data-paced-option value="paced" ${pacing==='paced'?'selected':''}>${rhythmLabel()}</option></select></label><label>Inhale (seconds)<input data-inhale type="number" inputmode="decimal" min="0.1" step="any" required value="${inhaleSeconds}" aria-describedby="rhythm-help"></label><label>Exhale (seconds)<input data-exhale type="number" inputmode="decimal" min="0.1" step="any" required value="${exhaleSeconds}" aria-describedby="rhythm-help"></label></div><p id="rhythm-help" class="training-fine">Choose your rhythm, then Start.</p><button type="submit" class="button secondary" data-apply-rhythm hidden>Apply rhythm</button><p class="training-fine training-rhythm-current" data-rhythm-current hidden>Guide: ${rhythmLabel()}.</p><p class="training-fine" data-rhythm-status role="status"></p></form>
          <div class="training-sound-row"><details class="training-sound"><summary>Sound settings <span data-sound-summary>${soundSummary()}</span></summary><label class="training-check"><input type="checkbox" data-bell ${bell?'checked':''}> Enable bell sound</label><label class="training-check"><input type="checkbox" data-sound ${sound?'checked':''}> Enable ambient sound</label><div class="training-settings"><label>Ambient pulse<select data-frequency>${[0,1,2,3,8,10,12].map(f=>`<option value="${f}" ${f===frequency?'selected':''}>${f===0?'Off · bells only':f+' Hz'}</option>`).join('')}</select></label><label>Bell volume <output data-volume-label>${Math.round(bellVolume*100)}%</output><input data-volume type="range" min="0" max="1.5" step="0.01" value="${bellVolume}" aria-label="Bell volume"></label></div><button type="button" class="text-button" data-test-sound>Test bell</button><p class="training-fine" data-sound-status role="status"></p><p class="training-fine" data-bell-help>Bells mark each inhale and exhale with the guide. Own rhythm keeps only the finish bell.</p></details><button type="button" class="text-button training-bell-toggle" data-bell-toggle aria-pressed="${bell}" aria-label="${bell?'Mute bell sound':'Enable bell sound'}">Bell: ${bell?'on':'off'}</button></div>

          </div>
        </section>
        </div></div>`;
      sessionLayout=holder.children[0];
      sessionPanel=sessionLayout.querySelector('.training-primary');
      const q=selector=>sessionPanel.querySelector(selector);
      q('[data-duration]').addEventListener('change',e=>{duration=Number(e.target.value);tick();});
      q('[data-pacing]').addEventListener('change',e=>setPacing(e.target.value));
      q('[data-breath-form]').addEventListener('submit',event=>{event.preventDefault();applyBreathTiming();});
      q('[data-start-toolbar]').addEventListener('click',start);
      q('[data-pause]').addEventListener('click',()=>clock.snapshot().status==='running'?pause():resume());
      q('[data-end]').addEventListener('click',end);
      q('[data-live-pace]').addEventListener('click',()=>setPacing(pacing==='natural'?'paced':'natural'));
      q('[data-bell-toggle]').addEventListener('click',()=>setBell(!bell));
      q('[data-bell]').addEventListener('change',e=>setBell(e.target.checked));
      q('[data-sound]').addEventListener('change',e=>{sound=e.target.checked;refreshAudio();q('[data-sound-summary]').textContent=soundSummary();});
      q('[data-frequency]').addEventListener('change',e=>{frequency=Number(e.target.value);bellVolume=volumes[frequency];q('[data-volume]').value=bellVolume;q('[data-volume-label]').textContent=Math.round(bellVolume*100)+'%';refreshAudio();});
      q('[data-volume]').addEventListener('input',e=>{bellVolume=Number(e.target.value);volumes[frequency]=bellVolume;q('[data-volume-label]').textContent=Math.round(bellVolume*100)+'%';refreshAudio();});
      q('[data-test-sound]').addEventListener('click',()=>{
        if(bellVolume<=0){soundStatus('Bell volume is at 0%. Raise it, then test again.');return;}
        soundStatus('');
        if(sessionAudioFailed && clock?.snapshot().status==='running' && audioEnabled())startAudio();
        if(!testAudio.start({frequency:0,bellVolume})){soundFailure();return;}
        if(testAudio.preview()===false)soundFailure();
      });
    }
    function refreshSessionPanel() {
      const q=selector=>sessionPanel.querySelector(selector);
      const title=exercise==='heart'?'Frequency Psiduction · Heart Activation':exercise==='frequency'&&frequencyModule==='transmutation'?'Frequency Psiduction · Transmutation':exerciseNames[exercise];
      if (q('#exercise-title').textContent!==title) q('#exercise-title').textContent=title;
      const choices=(exercise==='stream'||exercise==='open'?E.STREAM_DURATIONS:(exercise==='heart'||exercise==='unitive')?E.HEART_DURATIONS:E.BODY_DURATIONS);
      const length=q('[data-duration]');
      if (durationChoices!==choices) {
        length.innerHTML=choices.map(m=>`<option value="${m}" ${m===duration?'selected':''}>${m<60?m+' minutes':m/60+(m===60?' hour':' hours')}</option>`).join('');
        durationChoices=choices;
      }
      if(length.value!==String(duration)) length.value=String(duration);
      const natural=q('[data-natural-option]');
      const pacedOnly=exercise==='body'||isTransmutation();
      if(natural.disabled!==pacedOnly) natural.disabled=natural.hidden=pacedOnly;
      if(q('[data-pacing]').value!==pacing) q('[data-pacing]').value=pacing;
      for (const [field,seconds] of [['[data-inhale]',inhaleSeconds],['[data-exhale]',exhaleSeconds]]) {
        const input=q(field);
        if(input.value!==String(seconds))input.value=String(seconds);
        if(input.getAttribute('aria-invalid')==='true')input.setAttribute('aria-invalid','false');
      }
      const soundPanel=q('.training-sound');
      if(soundPanel.open) soundPanel.open=false;
      for (const selector of ['[data-rhythm-status]', '[data-sound-status]']) {
        const status=q(selector);
        if(status.textContent) status.textContent='';
      }
    }
    function render() {
      if (agencyMap) agencyMap.destroy();
      agencyMap=null;
      agencyLastFrame=null;
      if (isTransmutation()) pacing='paced';
      modelState=0;selectedRelationship='';walkthroughStep=0;
      previewLociCue=false;
      const savedPractice=store.data;
      recordOpened=false;
      const wave = exercise === 'stream' ? WAVE[stage.id] : null;
      const basicChair = wave ? document.getElementById('wave-chair-basic')?.innerHTML || '' : '';
      const comparisonChairs = wave ? document.getElementById('wave-chair-comparison')?.innerHTML || '' : '';
      const furtherChairs = wave && stage.id === 'sphere' ? document.getElementById('wave-chair-further')?.innerHTML || '' : '';
      const category = frequencyActive() ? 'frequency' : exercise;
      const lesson = taskGuide();
      const shapeIcon=stage.id==='open-streaming'?'':symbolFor(stage.id,65);
      updateNavigation();
      const panels=document.createElement('div');
      panels.innerHTML=`
        ${frequencyActive()?`<div class="training-body-steps training-frequency-modules" role="group" aria-label="Frequency Psiduction modules">${['heart','transmutation','integrated'].map(name=>`<button type="button" data-frequency-module="${name}" aria-pressed="${name==='heart'?exercise==='heart':exercise==='frequency'&&frequencyModule===name}">${name==='integrated'?'Frequency Practice':name==='heart'?'Heart Activation':'Transmutation'}</button>`).join('')}</div>`:''}
        ${exercise==='unitive'?`
          <div class="training-body-steps loci-tabs" role="tablist" aria-label="Oscillatory Psiduction practice steps">
            ${LOCI_COURSE.map((step,i)=>`<button type="button" id="loci-tab-${i}" role="tab" data-loci-tab="${i}" aria-selected="${i===lociStep}" aria-controls="loci-panel" tabindex="${i===lociStep?0:-1}" ${i>unlockedLoci?'disabled':''}>${i+1} · ${esc(step.title)}</button>`).join('')}
          </div>
          <div id="loci-panel" role="tabpanel" aria-labelledby="loci-tab-${lociStep}">`:''}
        ${teachingGuide(wave,lesson)}
        ${wave?'<section data-wp aria-label="Wave practice and examples"></section>':''}
        ${exercise==='unitive'?`<div class="loci-progression" data-loci-progression aria-label="Shape-by-shape memory progression"></div>`:''}
        ${isTransmutation()?`<section data-transmutation-map aria-label="Agency hexagram"></section>`:''}
        <header ${isTransmutation()?'hidden':''} class="training-symbol-header${wave?' wave-header':''}"><h1 class="visually-hidden">${exercise==='open'?'Synchronised Psiduction':esc(stage.name)+(wave?' · '+esc(wave.name):'')}</h1><div class="training-page-symbol${stage.id==='open-streaming'?' training-page-symbol--open':stage.id==='half-circle'?' training-page-symbol--half-circle':''}"><span class="training-shape-ink" aria-hidden="true"></span>${exercise==='open'?'':signalShapeLabels()}<div class="training-pacer" data-pacer><div data-orb class="training-orb" aria-hidden="true"></div>${wave?`<span class="wave-medallion"><small>${esc(stage.name)}</small><strong>${esc(wave.name)}</strong></span>`:''}<button type="button" class="training-pacer-start" data-start-orb aria-label="Start practice">Start</button><div class="training-breath-readout" data-breath-readout hidden><span data-breath-label aria-live="polite">Ready</span><small data-breath-count aria-hidden="true"></small></div></div></div><aside class="training-signal-explanation" data-signal-explanation hidden aria-label="${exercise==='open'?'Synchronised Psiduction guidance':'Shape pairing explanation'}"><div data-pair-details>${exercise==='open'?`<p class="eyebrow training-current-step">A RETURN TO THE STREAM</p><p class="training-prompt">Come back to this practice whenever you like. Notice what now arises naturally, without trying to use every skill.</p><p class="training-fine">You can begin here, or return after practising the other categories.</p>`:''}${wave?`<div data-wp-chair><p class="eyebrow training-current-step">The teaching chair</p>${basicChair}<p class="training-prompt">${esc(wave.example)}</p></div><h3 data-wp-current hidden></h3><p data-wp-whole hidden></p><button type="button" class="text-button" data-wp-restore hidden>Check the original links</button><div class="wave-selected-relationship" data-wave-relationship ${stage.relationCount>12?'hidden':''} aria-live="polite"><span class="visually-hidden" data-wave-selected></span>`:''}<p class="eyebrow training-current-step" data-signal-pair></p><div class="training-prompt" data-signal-pairing></div><p class="training-fine" data-signal-example></p>${wave?'</div>':''}</div><div class="training-heart-instructions" data-heart-instructions hidden aria-label="Heart activation guidance"><p class="eyebrow training-current-step" data-heart-step></p><p class="training-prompt" data-heart-prompt aria-live="polite"></p><div class="training-body-instructions" data-unitive-body hidden aria-label="Body sensation guidance"><p class="eyebrow training-current-step" data-unitive-body-label></p><p class="training-prompt" data-unitive-body-prompt></p></div></div></aside><div class="training-cue"><p data-step-label class="eyebrow training-current-step"></p><h3 data-dimension class="training-dimension" hidden></h3><p data-prompt class="training-prompt" aria-live="polite" aria-atomic="true"></p><ul data-signal-questions class="signal-reflection-questions" aria-label="Questions for reflection" hidden></ul><p data-next-step class="training-fine"></p>${wave?`<div data-wp-controls></div><details data-wp-pad></details><details class="wave-detail"><summary>Explore ${esc(wave.name)}</summary><p>${esc(wave.note)}</p>${wave.stream?`<p><strong>In your stream:</strong> ${esc(wave.stream)}</p>`:''}${wave.teacherNote?`<p><strong>Not this:</strong> ${esc(wave.teacherNote)}</p>`:''}</details><details class="wave-detail wave-abstract"><summary>Abstract</summary><p>${esc(wave.abstract.definition)}</p><p><strong>${esc(wave.abstract.label)}:</strong> ${esc(wave.abstract.check)}</p></details>`:''}</div></header>
        ${wave?`<details class="wave-chair-study"><summary>Compare the two chairs</summary><div class="wave-chair-comparison">${comparisonChairs}<p class="wave-comparison-example"><strong>${esc(stage.name)} · ${esc(wave.name)}</strong> ${esc(wave.next)}</p>${wave.bridge?`<p>${esc(wave.bridge)}</p>`:''}${stage.id==='sphere'?`<details class="wave-circuit-key"><summary>One complete loop on Chair B</summary><p>Read each arrow as “passes in front of.” Count the horizontals from the top and the uprights from the left.</p><p>Top horizontal → third upright → third horizontal → second upright → second horizontal → rightmost upright → lowest horizontal → leftmost upright → top horizontal.</p></details>`:''}${furtherChairs}</div></details>`:''}
        <div data-storage class="training-notice" role="status" hidden></div><p data-message class="training-message" role="status">${esc(announcement)}</p>
        ${exercise==='unitive'?'</div>':''}
        <section class="training-reference" aria-label="${esc(stage.name)} worked reference" data-reference hidden><details class="training-examples" data-examples><summary>More detail · four practice turns</summary><div data-example-content></div></details></section>
        <details hidden class="training-record"><summary>Your practice record <span data-record-count></span></summary><p class="training-fine">Downloads include your private notes.</p><div data-record></div><div class="training-record-actions"><button type="button" class="text-button" data-export>Download practice record (includes notes)</button><button type="button" class="text-button" data-original hidden>Download original saved data</button><button type="button" class="text-button" data-reload hidden>Load saved version</button><button type="button" class="text-button" data-reset>Clear this practice record</button></div></details>
        <p hidden class="training-attribution"><a href="#palace">Earlier saved observations →</a></p>`;
      // Remove ink from the outgoing panels before they are detached,
      // so the small symbol cache never holds old controls or drafts.
      q('.training-shape-ink')?.children[0]?.remove();
      q('.loci-progress-icon')?.children[0]?.remove();
      if(shapeIcon) panels.querySelector('.training-shape-ink').appendChild(shapeIcon);
      const footer=document.createElement('div');
      footer.innerHTML=`
        ${exercise==='unitive' && lociStep<LOCI_COURSE.length-1?`<div class="loci-step-next"><button type="button" class="button secondary" data-loci-continue>Continue to ${esc(LOCI_COURSE[lociStep+1].title)} →</button></div>`:''}
        ${stage.id==='open-streaming'?'':'<div class="lab-open-wrap"><button type="button" class="button secondary" data-review-examples>Review the five examples ↑</button></div>'}
        <p class="practice-poem">${esc(PRACTICE_POEMS[category])}</p>
        <details hidden data-return class="training-panel training-return"><summary>Private notes</summary><p class="training-fine">Pause to write. Entries, not timer breaths, set the return distance.</p><form data-return-form><div data-fields></div><button type="submit" class="button primary" data-keep>Keep this entry</button><p class="training-fine">Saved in this browser.</p></form></details>
        <section data-readiness class="training-panel training-readiness"></section>
      `;
      if (!sessionLayout) createSessionPanel();
      refreshSessionPanel();
      for(const child of [...sessionPanel.children].slice(1)) child.remove();
      sessionPanel.append(...footer.children);
      for (const previous of taskPanels) previous.remove();
      taskPanels=[...panels.children];
      const parent=exercise==='unitive'?panels.querySelector('#loci-panel'):surface;
      // Keep the session attached where possible so the browser can reuse
      // its layout. Oscillatory places the controls inside its tab panel.
      if(parent===surface) {
        const index=taskPanels.indexOf(panels.querySelector('[data-reference]'));
        const before=taskPanels.slice(0,index);
        if(sessionLayout.parentElement===surface && sessionLayout.before) sessionLayout.before(...before);
        else surface.append(...before,sessionLayout);
        surface.append(...taskPanels.slice(index));
      } else {
        parent.appendChild(sessionLayout);
        surface.append(...taskPanels);
      }
      wavePractice = wave && root.FormWavePractice ? root.FormWavePractice.mount({
        host,stage,level,pairing:wave,settings:waveSettings,
        onUpdate(index){
          if(index!==undefined)shapeFocus=index;
          lastPrompt='';tick();
        }
      }) : null;
      mountAgencyPractice();
      clockElements = {
        timer:q('[data-timer]'), orb:q('[data-orb]'), label:q('[data-breath-label]'),
        count:q('[data-breath-count]'), progress:q('.training-progress'), fill:q('[data-fill]')
      };
      mountLociProgression();
      function openLociStep(index) {
        if (runningSession() || index > unlockedLoci || index === lociStep) return;
        const route = LOCI_COURSE[index].route;
        onExerciseChange(route);
        showRoute(route);
        q('[data-loci-tab="'+index+'"]').focus();
      }
      all('[data-loci-tab]').forEach(tab => {
        const index = Number(tab.dataset.lociTab);
        tab.addEventListener('click', () => openLociStep(index));
        tab.addEventListener('keydown', event => {
          const targets = {ArrowRight:(index+1)%(unlockedLoci+1),
            ArrowLeft:(index+unlockedLoci)%(unlockedLoci+1), Home:0, End:unlockedLoci};
          if (!Object.hasOwn(targets, event.key)) return;
          event.preventDefault();
          openLociStep(targets[event.key]);
        });
      });
      q('[data-loci-continue]')?.addEventListener('click', () => {
        if (runningSession() || lociStep === LOCI_COURSE.length-1) return;
        const next = lociStep+1;
        unlockedLoci = Math.max(unlockedLoci, readLociProgress(), next);
        try { storage?.setItem(lociProgressKey(), String(unlockedLoci)); } catch (_) {}
        openLociStep(next);
      });
      bindTeachingGuide();
      bindWorkedExample();
      all('[data-frequency-module]').forEach(el=>el.addEventListener('click',()=>{const next=el.dataset.frequencyModule;if((next==='heart'&&exercise==='heart')||(exercise==='frequency'&&frequencyModule===next))return;finishSession();clock=null;exercise=next==='heart'?'heart':'frequency';frequencyModule=next;onExerciseChange(routeMode());shapeFocus=0;pacing=pacingByExercise[exercise];duration=15;peek=null;lastPrompt='';announcement='';render();q('[data-frequency-module="'+next+'"]').focus();}));
      q('[data-start-orb]').addEventListener('click',togglePractice);
      all('[data-signal-vector]').forEach(el=>el.addEventListener('click',()=>{
        if(exercise==='body'&&runningSession())return;
        if(exercise==='body')signalFocus=Number(el.dataset.signalVector);
        else shapeFocus=Number(el.dataset.signalVector);
        if(exercise==='unitive')previewLociCue=true;
        if(exercise==='stream'&&q('[data-wp-restore]').hidden)q('[data-wave-relationship]').hidden=false;
        lastPrompt='';
        tick();
      }));
      q('[data-return]').addEventListener('toggle',()=>{if(q('[data-return]').open){pause();renderFields();}});
      q('[data-return-form]').addEventListener('submit',saveObservation);
      q('[data-export]').addEventListener('click',()=>download(store.exportJSON(),'practice-private'));
      q('[data-original]').addEventListener('click',()=>download(store.originalRaw,'original-recovery'));
      q('[data-reload]').addEventListener('click',()=>{if(!root.confirm('Load the saved version from this browser? Download this tab’s record first to keep any work that could not be saved. Unfinished notes stay in this tab.'))return;pause();const result=store.reload();if(result.ok){profile.unsaved=false;renderStorage();renderReadiness();renderRecord();renderFields();message('Saved version loaded.');}else message(result.error);});
      q('[data-reset]').addEventListener('click',()=>{if(!root.confirm('Clear this browser’s new practice record, including private notes and self-assessments? Earlier archive data is kept. Download a copy first if you want to keep it.'))return;end();const result=store.reset();if(!result.ok){message(result.error);return;}clock=null;profile.unsaved=false;drafts.clear();message('This practice record has been cleared.');render();});
      const records=q('.training-record');
      records.addEventListener('toggle',()=>{
        if (records.open && !recordOpened) {
          recordOpened=true;
          renderRecord();
        }
      });
      renderFields(savedPractice.entries);renderReadiness(savedPractice.readiness);renderRecord(savedPractice);renderStorage();updateRhythmLabels();tick();
    }
    function renderFields(entries) {
      const d=draft(), h=history(entries), old=target(h), stale=staleReference(h), draftKey=key(), generation=++fieldsGeneration;
      const isCurrent=()=>generation===fieldsGeneration&&key()===draftKey&&drafts.get(draftKey)===d;
      q('[data-fields]').innerHTML=`${stale?`<div class="training-notice" role="status"><p>The saved version no longer contains this return’s exact earlier entry. Your current selection, recollection and earlier source remain here; the target has not been changed.</p><button type="button" class="text-button" data-recover-return>Download this unfinished return and begin new history</button></div>`:''}<p class="training-return-phase">${d.revealed?'03 · Compare the preserved entries':d.locked?'02 · Retrieve the exact earlier entry':'01 · Receive and encode the current entry'}</p>
        <label class="training-field">My current relationship${stage.relationCount===1?'':'s'}<textarea data-note="source" rows="3" maxlength="3000" required ${d.locked?'readonly':''} placeholder="Preserve the selected relationships, their roles and meanings. This is the current entry, before deliberate retrieval.">${esc(d.source)}</textarea></label>
        <label class="training-lag">Return distance<select data-lag ${d.locked?'disabled':''}>${[1,2,3,4].map(n=>`<option value="${n}" ${n===d.lag?'selected':''}>${n} marked entr${n===1?'y':'ies'} back (N = ${n})</option>`).join('')}</select></label>
        <p class="training-fine">${h.length} entr${h.length===1?'y':'ies'} in this ${esc(stage.name)} / ${esc(exerciseNames[exercise])} stream. Each entry has its own home address. Extra breaths do not move this return distance.</p>
        ${old?`${!d.locked?`<button type="button" class="button secondary" data-lock-source>Encode current entry, then retrieve →</button><p class="training-fine">Keep the current selection first. Deliberate retrieval starts after this step.</p>`:`<label class="training-field">My recollection, before looking<textarea data-note="recollection" rows="2" maxlength="3000" ${d.revealed?'readonly':''} placeholder="Retrieve from the earlier address, or write ‘I do not recall’.">${esc(d.recollection)}</textarea></label><button type="button" class="text-button" data-reveal ${d.revealed?'disabled':''}>Keep recollection and reveal original →</button>`}
          <div class="training-original" ${d.revealed?'':'hidden'}><p class="eyebrow">PRESERVED ORIGINAL · ${d.lag} BACK</p><p>${d.revealed?esc(old.source):''}</p></div>`:`<p class="training-empty-return">Keep ${Math.max(0,d.lag-h.length)} more entr${d.lag-h.length===1?'y':'ies'} to create a ${d.lag}-back return. Encode the current relationships at their own address. This builds the history; no earlier target is invented.</p>`}
        ${d.revealed?`<label class="training-field">My comparison <span>(optional note)</span><textarea data-note="relation" rows="3" maxlength="3000" placeholder="${esc(stage[guideId()].relate)}">${esc(d.relation)}</textarea></label><label class="training-field">My correction or uncertainty <span>(optional note)</span><textarea data-note="revision" rows="2" maxlength="3000" placeholder="${esc(stage[guideId()].revise)}">${esc(d.revision)}</textarea></label><p class="training-fine">Compare the exact earlier entry with the encoded current one. Preserve both originals. A changed selection does not by itself make the earlier relationship false.</p>`:''}
        <button type="button" class="text-button" data-fresh>Begin a fresh observation stream</button>`;
      all('[data-note]').forEach(el=>el.addEventListener('input',()=>{const field=el.dataset.note;if(!isCurrent()||el.readOnly||(field==='source'&&d.locked)||(field==='recollection'&&d.revealed)||(['relation','revision'].includes(field)&&!d.revealed))return;d[field]=el.value;}));
      q('[data-lag]').addEventListener('change',e=>{if(!isCurrent()||d.locked)return;d.lag=Number(e.target.value);d.recollection='';d.revealed=false;renderFields();});
      q('[data-lock-source]')?.addEventListener('click',()=>{
        if(!isCurrent()||d.locked)return;
        if(!d.source.trim()){message('First select and describe the current relationships.');q('[data-note="source"]').focus();return;}
        d.reference={id:old.id,source:old.source};d.locked=true;renderFields();message('Current entry encoded. Now retrieve the exact earlier entry before looking.');q('[data-note="recollection"]').focus();
      });
      q('[data-reveal]')?.addEventListener('click',()=>{
        if(!isCurrent()||!d.locked||d.revealed)return;
        if(!d.recollection.trim()){message('Write what you remember, or “I do not recall”, before revealing the original.');q('[data-note="recollection"]').focus();return;}
        d.revealed=true;renderFields();message('Recollection kept. Compare both preserved entries, then append any correction.');q('[data-note="relation"]').focus();
      });
      q('[data-recover-return]')?.addEventListener('click',()=>{if(!isCurrent())return;download(JSON.stringify({kind:'unfinished-breath-back-return',stageId:stage.id,exercise,...d},null,2),'unfinished-return');const source=d.source,lag=d.lag;drafts.delete(key());const fresh=draft();fresh.source=source;fresh.lag=lag;renderFields();message('Unfinished return downloaded. The same current selection is ready to seed a new history; no earlier target has been substituted.');});
      const keep=q('[data-keep]');if(keep){keep.disabled=stale||!!old&&!d.revealed;keep.textContent=old?'Keep this return':'Keep this entry';}
      q('[data-fresh]').addEventListener('click',()=>{if(!isCurrent())return;if(['source','recollection','relation','revision'].some(field=>d[field].trim())&&!root.confirm('Begin a fresh stream and discard the unfinished note for this exercise? Saved observations stay in your record.'))return;drafts.delete(key());renderFields();message('A fresh observation stream is ready.');});
    }
    function saveObservation(event) {
      event.preventDefault();const d=draft(),h=history(),old=target(h);
      if(!d.source.trim())return;
      if(staleReference(h)){message('This return’s exact earlier entry is absent from the loaded record. Download the unfinished return and begin a new history with your current selection.');q('[data-recover-return]').focus();return;}
      if(old&&!d.locked){message('Encode the current entry before deliberately retrieving the earlier one.');q('[data-lock-source]').focus();return;}
      if(old&&!d.revealed){message('Retrieve first, then reveal the preserved original before keeping your comparison. It is fine not to remember.');q('[data-reveal]').focus();return;}
      const data=store.data,id=uid();
      data.entries.push({id,stageId:stage.id,exercise,streamId:d.streamId,createdAt:new Date().toISOString(),source:d.source.trim(),recollection:d.recollection.trim(),referenceId:old?.id||null,referenceSource:old?.source||'',lag:d.lag,relation:d.relation.trim(),revision:d.revision.trim()});
      const result=save(data);
      if(store.data.entries.some(e=>e.id===id)){d.source='';d.recollection='';d.relation='';d.revision='';d.locked=false;d.reference=null;d.revealed=false;renderFields();renderRecord();if(result.ok)message('Entry kept. Its original wording and the earlier original are preserved.');}
    }
    function renderReadiness(progress=store.data.readiness) {
      const el=q('[data-readiness]');if(!el)return;
      const next=D.STAGES[D.STAGES.indexOf(stage)+1];
      const other=exerciseOrder[(exerciseOrder.indexOf(exercise)+1)%exerciseOrder.length];
      const ready=progress[stage.id]||{};
      for (const button of taskButtons) {
        const note=button.querySelector('small'), label=ready[button.dataset.exercise]?'Self-assessed: ready':'';
        if (note.textContent!==label) note.textContent=label;
      }
      const task=frequencyActive()?'frequency':exercise;
      const count=D.STAGES.filter(s=>progress[s.id]?.[task]).length;
      const complete=count===D.STAGES.length;
      const subject=levelNames[level]+' · '+exerciseNames[task];
      const status=q('[data-path-count]'), label=complete?'All 14 mastered':count+' of 14 mastered';
      if (status.textContent!==label) status.textContent=label;
      shapeButtons.forEach((button,index)=>{
        const s=D.STAGES[index],done=!!progress[s.id]?.[task];
        if (button.classList.contains('mastered')===done) return;
        button.classList.toggle('mastered',done);
        button.setAttribute('aria-label',(index+1)+'. '+s.name+(done?', mastered':''));
      });
      el.hidden=stage.id==='open-streaming';
      const shared = frequencyActive() ? 'This mark covers the three Frequency modules.' :
        exercise==='unitive' ? 'This mark covers the three Oscillatory steps.' : '';
      el.innerHTML=`<p class="lesson-ready">${esc((root.FormPracticeLevels.teaching({exercise,level,frequencyModule,lociStep})?.test || root.FormPracticeLevels.levelGoals[level].test))}${shared?' '+shared:''}</p><div class="shape-result">
        <label class="training-check"><input type="checkbox" data-ready ${ready[task]?'checked':''}> I’ve mastered ${esc(stage.name)} · ${esc(subject)}</label>
        ${complete?`<a class="text-link" href="#stage-path">Level complete · Back to levels →</a>`:next?`<button type="button" class="text-button" data-next-shape>Next shape · ${esc(next.name)} →</button>`:'<a class="text-link" href="#stage-path">Back to levels →</a>'}
        <button type="button" data-other hidden>Try ${exerciseNames[other]} →</button>
      </div>`;
      q('[data-next-shape]')?.addEventListener('click',()=>onStageChange(next.id,routeMode(),''));
      q('[data-ready]').addEventListener('change',e=>{
        if(e.target!==q('[data-ready]'))return;
        const data=store.data;
        data.readiness[stage.id]={heart:false,body:false,...ready,[task]:e.target.checked};
        if(task==='frequency')data.readiness[stage.id].heart=e.target.checked;
        save(data);renderReadiness();renderRecord();q('[data-ready]').focus();
      });
      q('[data-other]').addEventListener('click',()=>{finishSession();clock=null;exercise=other;onExerciseChange(routeMode());pacing=pacingByExercise[exercise];duration=15;peek=null;lastPrompt='';render();q('[data-exercise="'+exercise+'"]').focus();q('[data-live]').scrollIntoView({block:'start'});});
    }
    function renderRecord(data=store.data) {
      const entries=recordOpened ? data.entries.slice().reverse() : [];
      q('[data-record-count]').textContent='· '+data.entries.length+' observation'+(data.entries.length===1?'':'s');
      q('[data-record]').innerHTML=`<p>${data.sessions.length} recorded practice period${data.sessions.length===1?'':'s'} · ${data.entries.length} private observation${data.entries.length===1?'':'s'}</p>${entries.map(e=>`<details class="training-saved-entry"><summary>${esc(D.getStage(e.stageId).name)} · ${exerciseNames[e.exercise]} · ${esc(new Date(e.createdAt).toLocaleString())}</summary><h4>Original observation</h4><p>${esc(e.source)}</p>${e.referenceId?`<h4>Recollection before reveal</h4><p>${esc(e.recollection||'No recollection recorded.')}</p><h4>Original ${e.lag} observation${e.lag===1?'':'s'} back</h4><p>${esc(e.referenceSource)}</p>`:''}${e.relation?`<h4>My comparison</h4><p>${esc(e.relation)}</p>`:''}${e.revision?`<h4>Appended correction</h4><p>${esc(e.revision)}</p>`:''}</details>`).join('')}`;
    }
    function updateSessionControls(s, idle, active, finished) {
      const symbolHeader=q('.training-symbol-header');
      symbolHeader.classList.add('has-live-cue','has-signal-layout');
      q('[data-signal-explanation]').hidden=exercise!=='open'&&stage.id==='open-streaming'&&!(active&&exercise==='unitive');
      q('[data-pair-details]').hidden=exercise!=='open'&&stage.id==='open-streaming';
      symbolHeader.classList.toggle('has-heart-guidance',false);
      q('[data-heart-instructions]').hidden=true;
      q('[data-unitive-body]').hidden=true;
      const orbButton=q('[data-start-orb]');orbButton.hidden=false;orbButton.textContent=active?'':'Start';orbButton.setAttribute('aria-label',s.status==='running'?'Pause practice':s.status==='paused'?'Resume practice':'Start practice');
      q('[data-breath-readout]').hidden=!active;
      // The timer panel stays in the document. Avoid writing identical text
      // and visibility attributes on every idle shape switch.
      if (!idle || !controlsIdle) {
        const q=selector=>sessionPanel.querySelector(selector);
        q('[data-start-toolbar]').hidden=active;
        q('[data-live]').hidden=false;
        q('[data-session-bar]').hidden=false;q('[data-timer]').hidden=idle;
        q('[data-duration-field]').hidden=active;
        q('[data-apply-rhythm]').hidden=!active;
        q('[data-rhythm-current]').hidden=!active;
        q('#rhythm-help').textContent=active?'Apply changes to begin a new inhale; the practice timer continues.':'Choose your rhythm, then Start.';
        q('[data-exercise-preview]').classList.toggle('training-preview-body',exercise==='body'&&pacing==='natural');
        q('.training-progress').hidden=!active;
        q('[data-session-state]').textContent=idle?'Ready':s.status==='running'?'Practising':s.status==='paused'?'Paused':s.status==='completed'?'Complete':'Ended';
        q('[data-pause]').textContent=s.status==='paused'?'Resume':'Pause';q('[data-pause]').hidden=!active;q('[data-end]').hidden=!active;
        q('[data-finished]').hidden=!finished;q('[data-finished]').textContent=s.status==='completed'?'Practice complete.':'Practice ended.';
        q('[data-live-pace]').hidden=!active||exercise==='body'||isTransmutation();q('[data-live-pace]').textContent=pacing==='natural'?'Use my '+inhaleSeconds+' / '+exhaleSeconds+' guide':'Use my own rhythm';
        controlsIdle=idle;
      }
      // Switching shapes ends and records the old period in setStage().
      const locked=s.status==='running';
      for (const button of taskButtons) {
        if (button.disabled!==locked) button.disabled=locked;
      }
      if (frequencyActive()) all('[data-frequency-module]').forEach(el=>el.disabled=locked);
      if (exercise === 'unitive') {
        all('[data-loci-tab]').forEach(tab => {tab.disabled=active || Number(tab.dataset.lociTab)>unlockedLoci;});
        const proceed=q('[data-loci-continue]');
        if (proceed) proceed.disabled=active;
      }
      q('[data-pacer]').hidden=false;
    }
    function tick(periodic = false) {
      // An exercise only needs animation while its clock is running.
      const idle=!clock;
      const s=clock?clock.tick():{status:'idle',remainingSeconds:duration*60,elapsedSeconds:0,progress:0,breathPhase:'inhale',breathProgress:0,breathRemaining:inhaleSeconds,breathPhaseIndex:0};
      const running=s.status==='running', active=running||s.status==='paused', finished=!idle&&!active;
      if (running && interval === null) interval=setInterval(() => tick(true),50);
      if (!running && interval !== null) {
        clearInterval(interval);
        interval=null;
      }
      if (!periodic || !running) updateSessionControls(s,idle,active,finished);
      const {timer,orb,label,count,progress:progressBar,fill}=clockElements;
      const timeLeft=time(s.remainingSeconds);
      if (timer.textContent!==timeLeft) timer.textContent=timeLeft;
      const scaled=pacing==='paced'&&active;
      const progress=s.breathProgress;
      // Keep the label still and enclosed even at the smallest point. Own rhythm
      // has a gentle visual pulse; only paced mode gives timed breathing cues.
      const expansion=scaled?(s.breathPhase==='inhale'?progress:1-progress):(1-Math.cos(s.elapsedSeconds*Math.PI/6))/2;
      orb.style.transform=active?'scale('+(1+0.18*expansion)+')':'scale(1)';
      const phaseLabel=idle?(pacing==='paced'?'Ready':'Own rhythm'):finished?'Rest':s.status==='paused'?'Paused':pacing==='paced'?(s.breathPhase==='inhale'?'Inhale':'Exhale'):'Own rhythm';
      if (label.textContent!==phaseLabel) label.textContent=phaseLabel;
      const remaining=Math.ceil(s.breathRemaining*10-1e-8)/10;
      const countdown=idle?(pacing==='paced'?inhaleSeconds+'s in · '+exhaleSeconds+'s out':'Gently · without holds'):scaled?(s.status==='paused'?(s.breathPhase==='inhale'?'Inhale · ':'Exhale · '):'')+remaining+' second'+(remaining===1?'':'s'):'Gently · without holds';
      if (count.textContent!==countdown) {
        count.textContent=countdown;
        if (isTransmutation() && scaled) {
          // Longer timings and the paused phase name share the contracted ring.
          count.style.fontSize = `min(var(--count-size), ${120 / countdown.length}cqi)`;
        }
      }
      updateAgencyPractice(s,periodic);
      if(exercise==='body'&&active)signalFocus=(signalCycleBase+(s.breathCycleIndex||0))%signalLimit();
      const firstLociEntry=exercise==='unitive'&&(idle||(active&&pacing==='paced'&&s.breathPhaseIndex<2));
      const promptKey=(exercise==='stream'&&pacing==='paced'?s.breathCycleIndex:0)+':'+s.status+':'+exercise+':'+stage.id+':'+lociStep+':'+frequencyModule+':'+signalFocus+':'+shapeFocus+':'+(pacing==='paced'?s.breathPhase:'natural')+':'+(firstLociEntry?'first':'later');
      if(promptKey!==lastPrompt){
        lastPrompt=promptKey;
        const story=FEELING_AND_STORY[stage.id];
        const phase=pacing==='paced'?s.breathPhase:'natural';
        const lesson=taskGuide(signalFocus);
        if(exercise!=='open'&&exercise!=='body'&&!isTransmutation()&&stage.id!=='open-streaming'){
          const items=modePairings(),item=items[Math.min(shapeFocus,items.length-1)];
          q('[data-signal-pair]').textContent=stage.name+' · '+item.pair;
          if(exercise!=='stream'){
            const lesson=story.freq;
            if(exercise==='unitive'){
              const lesson=currentLociLesson();
              q('[data-signal-pair]').textContent=stage.name+' · '+lociScale(stage);
              const showPlacement = firstLociEntry && (active || !previewLociCue);
              q('[data-signal-pairing]').textContent=showPlacement ? LOCI_COURSE[lociStep].firstExample : item.cue;
              q('[data-signal-example]').textContent=showPlacement ? '' : lesson.check;
            }else{
              q('[data-signal-pairing]').textContent=exercise==='heart' ? (HEART_SHAPES[stage.id]||HEART_SHAPES.circle).practice : lesson.example;
              q('[data-signal-example]').textContent=exercise==='heart' ? (HEART_SHAPES[stage.id]||HEART_SHAPES.circle).reflection :
                (items.length===1 ? lesson.check : (shapeFocus===0 ? 'Choose a first quality to return to. ' : 'What distinguishes quality '+(shapeFocus+1)+' from the first one? ')+lesson.check);
            }
          }
          if(exercise==='stream'){
            const guided=wavePractice?.register(shapeFocus);
            // A closed free-practice mesh needs no adjacency index or list.
            // Guided recall still prepares its answer for the restore button.
            if(guided || !item.group || !q('[data-wave-relationship]').hidden) {
              const examples=guided?.lines||waveRelationshipText();
              const selectedLabel=item.pair+(guided?' in the situation. ':item.group?' in the reference mesh. ':' in the teaching chair. ');
              if(q('[data-wave-selected]').textContent!==selectedLabel)q('[data-wave-selected]').textContent=selectedLabel;
              q('[data-signal-pair]').textContent=item.group ? item.pair : '';
              const selectedText=item.group?'<ol start="'+(shapeFocus*10+1)+'">'+examples.map(t=>'<li>'+esc(t)+'</li>').join('')+'</ol>':esc(examples[0]);
              if(q('[data-signal-pairing]').innerHTML!==selectedText)q('[data-signal-pairing]').innerHTML=selectedText;
              q('[data-signal-example]').textContent=guided?guided.summary:item.group?(WAVE[stage.id]?.meshNote||'The numbers refer to edges, vertices and faces in the geometric reference model.'):'';
            }
          }
          all('[data-signal-vector]').forEach(el=>{const focus=Number(el.dataset.signalVector)===shapeFocus;el.hidden=firstLociEntry && active && stage.id!=='circle';el.setAttribute('aria-pressed',String(focus));el.classList.toggle('is-current',focus);});
        }
        if(exercise==='open'){
          q('[data-step-label]').textContent='Synchronised Psiduction';
          q('[data-dimension]').hidden=true;
          q('[data-prompt]').textContent='Let images, thoughts, sensations, feelings or meanings arise as they are. Follow what unfolds and respond naturally.';
          q('[data-next-step]').textContent=lesson?.natural || 'Follow whatever comes into awareness.';
        }else if(exercise==='frequency'){
          q('[data-step-label]').textContent=exerciseNames.frequency;
          q('[data-dimension]').hidden=true;
          if (!isTransmutation()) {
            q('[data-prompt]').textContent=story?story.freq.why:'Rest your attention in your heart. As you breathe gently, what can you feel there?';
            q('[data-next-step]').textContent='You can name just the feelings you notice. It’s okay to say “I’m not sure.”';
          }
        }else if(exercise==='heart'){
          const heart=HEART_SHAPES[stage.id]||HEART_SHAPES.circle;
          q('[data-step-label]').textContent='Heart Activation · '+stage.name;
          q('[data-dimension]').hidden=false;q('[data-dimension]').textContent=heart.name;
          q('[data-prompt]').textContent=heart.prompt;
          q('[data-next-step]').textContent='';
        }else if(exercise==='body'){
          const item=E.BODY_STEPS[signalFocus],anchor=signalAnchor();
          q('[data-step-label]').textContent='Signal Psiduction · '+stage.name;
          q('[data-dimension]').hidden=false;q('[data-dimension]').textContent=anchor?item.label:'Open awareness';
          q('[data-prompt]').textContent=anchor?'Choose one question to explore on this breath.':'What can you feel where your feet touch the floor?';
          const questions=q('[data-signal-questions]');questions.hidden=!anchor;const questionHTML=anchor?item.questions.map(question=>'<li>'+esc(question)+'</li>').join(''):'';if(questions.innerHTML!==questionHTML)questions.innerHTML=questionHTML;
          q('[data-next-step]').textContent=anchor && signalLimit()>1
            ? 'Start at Awareness. On breath '+signalLimit()+', follow '+anchor.label+'. Then repeat.'
            : '';
          q('[data-signal-pair]').textContent='Vector '+(signalFocus+1)+' of '+signalLimit()+' · '+item.label;
          q('[data-signal-pairing]').textContent=item.pairing;
          q('[data-signal-example]').textContent=item.example;
          all('[data-signal-vector]').forEach(el=>{const focused=Number(el.dataset.signalVector)===signalFocus;el.setAttribute('aria-pressed',String(focused));el.classList.toggle('is-current',focused);});
        }else if(stage.id==='open-streaming'){
          q('[data-step-label]').textContent=exerciseNames[exercise]+' · Open Streaming';
          q('[data-dimension]').hidden=true;
          q('[data-prompt]').textContent=exercise==='unitive'?'Choose a remembered place and a route through it. Give each experience that arises a distinct location along the route.':'A picture, a word or a sound might pop into your mind. What comes next?';
          q('[data-next-step]').textContent=exercise==='unitive'?'Return to an earlier location, retrieve what you placed there, and connect it with the present experience. If it is your first entry, begin by placing it.':' ';
        }else if(exercise==='stream'){
          q('[data-step-label]').textContent='Wave Psiduction · '+stage.name;
          const pairing=WAVE[stage.id];
          q('[data-dimension]').hidden=false;
          const reading=wavePractice?.prompt(s,pacing);
          q('[data-dimension]').textContent=reading?.label||pairing.name;
          q('[data-prompt]').textContent=reading?.prompt||pairing.why;
          q('[data-next-step]').textContent=reading?.cue||pairing.check;
        }else{
          const step=LOCI_COURSE[lociStep];
          const lesson=currentLociLesson();
          q('[data-step-label]').textContent=step.title+' · '+stage.name;
          q('[data-dimension]').hidden=false;
          q('[data-dimension]').textContent=lesson.name;
          q('[data-prompt]').textContent=firstLociEntry ? step.first : lesson.prompt;
          q('[data-next-step]').textContent=firstLociEntry || stage.id==='circle' ? '' : 'Choose one cue on the shape to practise on this visit.';
        }
        if(lesson && active && !firstLociEntry)q('[data-next-step]').textContent=lesson[phase];
        if(finished){
          q('[data-signal-questions]').hidden=true;
          q('[data-prompt]').textContent=stage.id==='open-streaming'||exercise!=='unitive'?'Rest in your own rhythm.':'Keep your last entry. Rest in your own rhythm.';
          q('[data-step-label]').textContent='';
          q('[data-dimension]').hidden=true;
          q('[data-next-step]').textContent='';
        }
      }
      if (running && s.breathPhaseIndex!==lastCue) {
        lastCue=s.breathPhaseIndex;
        if (bell && pacing==='paced') audio.cue(s.breathPhase==='inhale',true);
      }
      const percent=String(Math.round(s.progress*100));
      if (fill.style.width!==percent+'%') {
        fill.style.width=percent+'%';
        progressBar.setAttribute('aria-valuenow',percent);
      }
    }
    function setStage(id,mode,tier=level) {
      const next=resolveStage(id);
      if (next.id===stage.id && tier===level) {
        if (mode!==undefined) showRoute(mode);
        return;
      }
      finishSession();clock=null;stage=next;
      if(tier!==level) {
        level=tier;
        profile=profileFor(level);
        ({store,drafts,waveSettings}=profile);
        unlockedLoci=readLociProgress();
        lociStep=permittedLociStep(mode);
        frequencyModule=mode==='transmutation'||mode==='heart'?mode:'integrated';
      }
      resetSignalSelection();peek=null;lastPrompt='';announcement='';
      if (mode===undefined) render();
      else showRoute(mode,true);
    }
    function storageChanged(event){if(event.key===root.FormTrainingStore.storageKey(level)||event.key===null){pause();save(store.data);renderStorage();message('Another tab changed the saved record. Your existing data is preserved; practice can continue without saving.');}}
    if (exercise === 'unitive' && initialExercise !== routeMode()) onExerciseChange(routeMode());
    render();root.addEventListener('storage',storageChanged);
    return {get level(){return level;},setStage,pause,showRoute,routeMode,closeComparison(){q('.lesson-comparison')?.close?.();},showWave(){if(exercise!=='stream')q('[data-exercise="stream"]').click();},showOpen(){if(exercise!=='open')q('[data-exercise="open"]').click();},hasDraft:dirty,destroy(){walkthroughGeneration++;pause();if(agencyMap)agencyMap.destroy();clearInterval(interval);audio.destroy();testAudio.destroy();root.removeEventListener('storage',storageChanged);}};
  }
  root.FormTraining = Object.freeze({mount,navigationHTML});
})(typeof window !== 'undefined' ? window : globalThis);


