/* Each ordered link pairs a compact reading with its meaning. */
window.FormWaveExamples = {
  "circle": [
    {
      "title": "Two puddles at noon",
      "scene": "Picture twin puddles on sealed tiles. Start with equal water, compare after ten minutes and keep wind and humidity the same. In this scene the sunnier tile loses more water. Both are still wet.",
      "roles": [
        "Sunlight intensity",
        "Water left"
      ],
      "links": [
        [
          "A↑ ⇒ B↓",
          "The puddle in stronger sunlight has less water left after the same time."
        ]
      ],
      "change": "Repeat the trial with a shade over the sunnier tile so it now gets less sun than its twin. Which puddle holds more?",
      "answer": "A↓ ⇒ B↑. Under the same rule, the newly shaded puddle retains more than its twin. It can still be shrinking.",
      "reverse": "B↓ alone cannot prove A↑. If the controls slip, a gust could also increase the loss.",
      "fold": "X = A↑ ⇒ B↓. Say “more sun, less left”. Unpack X and restore the equal time limit."
    },
    {
      "title": "The last note in the tunnel",
      "scene": "Imagine a singer facing a flat wall in a long, empty tunnel. Hear one clear echo. Keep the speed of sound fixed.",
      "roles": [
        "Distance to wall",
        "Echo delay"
      ],
      "links": [
        [
          "A × 2 ⇒ B × 2",
          "Doubling the distance doubles the time for the sound to go there and back."
        ]
      ],
      "change": "Move from 20 metres to 10 metres away. A note had taken 0.12 seconds to return. When does it come back now?",
      "answer": "A ÷ 2 ⇒ B ÷ 2. Listen for the return at 0.06 seconds.",
      "reverse": "A shorter delay implies a shorter journey at the same speed. Check that the echo still comes from that wall.",
      "fold": "X = round trip. Hear the note twice, then recover how the gap scales with distance."
    },
    {
      "title": "A moon behind a ticket",
      "scene": "From one fixed seat on a stopped night train, picture a paper ticket held just in front of your eye. Its edge cuts across a bright crescent.",
      "roles": [
        "Ticket",
        "Moon"
      ],
      "links": [
        [
          "A covers B",
          "The ticket hides part of the moon from this viewpoint."
        ]
      ],
      "change": "Slide the ticket down until the entire crescent is visible. Does the same link hold?",
      "answer": "A no longer covers B. The direction of the old overlap is clear even though the overlap is gone.",
      "reverse": "Seeing all of B leaves the position of A open. It could be above, below or beside the moon.",
      "fold": "X = A covers B. Picture the missing sliver, then recover which object was in front."
    },
    {
      "title": "A smell with a doorway",
      "scene": "Imagine opening a tin of orange peel. In this memory, the first trace of citrus brings back a blue kitchen door.",
      "roles": [
        "Citrus scent",
        "Door image"
      ],
      "links": [
        [
          "A cues B",
          "The scent calls up the picture of the door in this particular memory."
        ]
      ],
      "change": "Now picture the door first. No scent comes to mind. Does this undo the first observation?",
      "answer": "A cues B still describes the first moment. B did not cue A on this return.",
      "reverse": "B alone cannot identify the cue. A familiar song might also bring the door to mind.",
      "fold": "X = scent to image. Recall X, then name the cue before the image it evoked."
    },
    {
      "title": "The clockwork bird",
      "scene": "A tiny brass bird sings once every four turns of its winding wheel. Begin just after a song, with the mechanism engaged.",
      "roles": [
        "Full turns",
        "Songs heard"
      ],
      "links": [
        [
          "A = 4 ⇒ B = 1",
          "Each complete group of four turns produces one song."
        ]
      ],
      "change": "Wind through eleven turns. How many songs have you heard? What does one more turn do?",
      "answer": "A = 11 gives B = 2. At A = 12, B = 3. The count changes in steps.",
      "reverse": "B = 2 permits A = 8, 9, 10 or 11. Hearing two songs does not fix the turn count.",
      "fold": "X = four turns per song. Repeat X twice, then feel the three silent turns before the next song."
    }
  ],
  "half-circle": [
    {
      "title": "The lighthouse duet",
      "scene": "Hear a foghorn followed by a bell. The foghorn begins first, but the bell sounds louder from the pier.",
      "roles": [
        "Foghorn",
        "Bell"
      ],
      "links": [
        [
          "A before B",
          "The foghorn starts before the bell."
        ],
        [
          "Volume(A) < Volume(B)",
          "The foghorn sounds quieter than the bell."
        ]
      ],
      "change": "Keep the timing. Raise the foghorn’s recorded level until it sounds louder than the bell. Which comparison flips?",
      "answer": "Volume(A) > Volume(B). A still begins before B because the two recorded starts stayed in place.",
      "reverse": "The louder sound could start first or last. Volume leaves timing open.",
      "fold": "X = early and soft. Replay X with A first, then change only its loudness."
    },
    {
      "title": "The atlas and the firefly",
      "scene": "A firefly glows inside a transparent glass globe painted with tiny islands. Its light makes the coastlines shine.",
      "roles": [
        "Globe",
        "Firefly"
      ],
      "links": [
        [
          "A contains B",
          "The firefly is inside the globe."
        ],
        [
          "B lights A",
          "The firefly illuminates the islands on the glass."
        ]
      ],
      "change": "The insect goes dark without moving. Which part of the picture survives?",
      "answer": "A still contains B. B no longer lights A, even though it is in exactly the same place.",
      "reverse": "Lit glass does not place B inside A. A firefly could also shine on the globe from outside.",
      "fold": "X = inside and shining. Recover both directions, first what contains what, then what lights what."
    },
    {
      "title": "A map stitched in silk",
      "scene": "Imagine a gold thread crossing a red one at right angles. At the crossing you can trace the gold stitch without interruption.",
      "roles": [
        "Gold thread",
        "Red thread"
      ],
      "links": [
        [
          "A ⟂ B",
          "The two threads meet at a right angle."
        ],
        [
          "A over B",
          "Gold passes over red at this stitch."
        ]
      ],
      "change": "Reweave just that crossing so red passes over gold. Keep the paths drawn on the cloth fixed.",
      "answer": "B over A. The threads still meet at 90°, so A ⟂ B survives.",
      "reverse": "The right angle cannot tell you which thread is on top. Trace the uninterrupted thread to decide.",
      "fold": "X = angle plus layer. Rebuild the stitch from X, then rotate one thread without swapping layers."
    },
    {
      "title": "The comet race",
      "scene": "Two skaters glide clockwise on the same short stretch of ice. Jade is six metres ahead of Sol, but Sol moves two metres per second faster.",
      "roles": [
        "Jade",
        "Sol"
      ],
      "links": [
        [
          "A ahead of B",
          "Jade leads on the track."
        ],
        [
          "Speed(A) < Speed(B)",
          "Sol moves faster than Jade."
        ]
      ],
      "change": "Keep both speeds fixed and allow a free pass. Who leads four seconds later?",
      "answer": "B ahead of A by two metres. Sol gains eight metres against a six-metre gap. Speed(A) < Speed(B) still holds.",
      "reverse": "Being ahead says little about current speed. A slower skater can still lead for a while.",
      "fold": "X = lead and pace. Recover the six-metre gap and the two-metre gain each second before replaying the pass."
    },
    {
      "title": "A gift to the gallery",
      "scene": "In a dream gallery, an oil portrait shows a violinist as a child. The adult violinist owns it.",
      "roles": [
        "Portrait",
        "Violinist"
      ],
      "links": [
        [
          "A depicts B",
          "The portrait represents the violinist."
        ],
        [
          "B owns A",
          "The violinist owns the portrait."
        ]
      ],
      "change": "The violinist gives the painting to the gallery. Nobody alters the canvas. What changes between A and B?",
      "answer": "A still depicts B. B no longer owns A. The gift changes ownership while the likeness survives.",
      "reverse": "Knowing who appears on a canvas does not tell you who owns it. Look for a separate record of the gift.",
      "fold": "X = sitter and owner. Unpack the two roles one person held before the gift."
    }
  ],
  "triangle": [
    {
      "title": "A lake of borrowed stars",
      "scene": "Imagine an astronomer at a still lake. She can see a single bright star and a second point of light in the water beneath it.",
      "roles": [
        "Star",
        "Lake",
        "Astronomer"
      ],
      "links": [
        [
          "A lights B",
          "Starlight reaches the surface of the lake."
        ],
        [
          "B → C",
          "The lake reflects the starlight towards the astronomer."
        ],
        [
          "C sees A",
          "The astronomer also sees the star directly in the sky."
        ]
      ],
      "change": "She raises a hand to block only her direct view of the star. Can the reflected point remain?",
      "answer": "C loses sight of A directly. A → B → C still works because the hand misses both parts of that light path.",
      "reverse": "The reflected point alone cannot establish the direct view. Check the sky separately.",
      "fold": "X = one star seen two ways. Unpack the two steps through B and the direct sightline between C and A."
    },
    {
      "title": "The bakery bell",
      "scene": "Picture a bakery where one bread roll drops from a chute every time a bell rings. The baker can also see the customer through a round window.",
      "roles": [
        "Customer",
        "Bell",
        "Baker"
      ],
      "links": [
        [
          "A pulls B",
          "The customer operates the bell by pulling its cord."
        ],
        [
          "B alerts C",
          "The bell tells the baker to release a roll."
        ],
        [
          "C sees A",
          "The baker sees the customer through the window."
        ]
      ],
      "change": "A felt pad silences the bell. The same customer pulls the cord in full view. Which parts of the system still work?",
      "answer": "A still operates B and C still sees A. B no longer alerts C. Whether the baker releases a roll on sight is open.",
      "reverse": "Seeing the customer does not confirm a sound. Listen for B before inferring that C heard a ring.",
      "fold": "X = sound and sight at the counter. Replay the two actions involving the bell, then recover the independent view."
    },
    {
      "title": "The double-time dance",
      "scene": "Hear a singer, a drummer and a dancer rehearse. The drummer follows every sung beat. The dancer steps on every drumbeat and faces the singer.",
      "roles": [
        "Singer",
        "Drummer",
        "Dancer"
      ],
      "links": [
        [
          "A cues B",
          "Each sung beat cues one drumbeat."
        ],
        [
          "B cues C",
          "Each drumbeat cues one step."
        ],
        [
          "C faces A",
          "The dancer faces the singer throughout the phrase."
        ]
      ],
      "change": "The singer doubles the tempo from 60 to 120 beats per minute. Everyone keeps the same rule. What changes at C?",
      "answer": "Tempo(A) × 2 ⇒ Tempo(B) × 2 ⇒ Pace(C) × 2. The dancer takes 120 steps per minute. The dancer still faces the singer.",
      "reverse": "At 120 steps per minute you can recover 120 sung beats per minute only if neither performer skipped or added cues.",
      "fold": "X = a beat passed on. Restore both handoffs, then recover the dancer’s orientation to close the triangle."
    },
    {
      "title": "The paper eclipse",
      "scene": "Make a shadow theatre in your mind. A point lamp shines on a white screen. Between them, a paper dragon blocks some light while the rest lights the screen.",
      "roles": [
        "Lamp",
        "Dragon",
        "Screen"
      ],
      "links": [
        [
          "A lights B",
          "Light from the lamp strikes the dragon."
        ],
        [
          "B shades C",
          "The dragon casts its shadow on the screen."
        ],
        [
          "C receives A",
          "The screen receives direct light from the lamp around the shadow."
        ]
      ],
      "change": "Halve the distance from the dragon to the lamp. Keep the lamp and screen fixed. The flat dragon stays parallel to the screen. The shadow still fits. What happens?",
      "answer": "Distance AB ÷ 2 ⇒ shadow width on C × 2. The same three links remain, but B now shades a wider part of C.",
      "reverse": "A larger cutout can also cast a larger shadow. Hold the lamp, screen, cutout size and angle fixed to infer a change in distance.",
      "fold": "X = the silhouette. Recover the lit dragon, its shadow and the light that reaches the screen around it."
    },
    {
      "title": "The postcard in the piano",
      "scene": "Imagine finding a postcard in a piano. The handwriting brings back a tune. The tune evokes your aunt, and her signature is visible on the card.",
      "roles": [
        "Postcard",
        "Tune",
        "Aunt"
      ],
      "links": [
        [
          "A cues B",
          "The writing on the postcard calls the tune to mind."
        ],
        [
          "B evokes C",
          "Hearing the tune inwardly brings back your aunt."
        ],
        [
          "C signed A",
          "You recognise your aunt’s signature on the postcard."
        ]
      ],
      "change": "A second card in the same handwriting recalls the same tune, but the corner where a signature would be is missing. Can you close this triangle?",
      "answer": "A → B → C still describes the memory. C signed A is now uncertain for the second card. Leave the last link open.",
      "reverse": "Thinking of your aunt cannot establish that she signed a particular card. A surviving signature would help.",
      "fold": "X = a memory with a signature. Unpack two associations and one visible clue. Keep the missing clue missing on the second card."
    }
  ],
  "square": [
    {
      "title": "The island telegram",
      "scene": "A lighthouse sends the same warning to a ferry by two routes. Its lamp flashes directly to the crew and its radio broadcasts the message to them.",
      "roles": [
        "Lighthouse",
        "Lamp",
        "Ferry crew",
        "Radio"
      ],
      "links": [
        [
          "A drives B",
          "The lighthouse triggers the warning lamp."
        ],
        [
          "B → C",
          "The crew reads the lamp flashes."
        ],
        [
          "D → C",
          "The crew hears the radio warning."
        ],
        [
          "A drives D",
          "The lighthouse sends the message to the radio."
        ]
      ],
      "change": "Fog hides the flashes from the crew. The lamp is still running and the radio remains clear. Which route still delivers the warning?",
      "answer": "A → D → C survives. A → B still works but B → C fails. The crew can hear the warning without seeing a flash.",
      "reverse": "A report from C that the warning arrived tells you at least one route worked. Ask how it arrived to identify which.",
      "fold": "X = the light route. Y = the sound route. Start at the crew and trace each route back to the same lighthouse."
    },
    {
      "title": "Rain on the butterfly roof",
      "scene": "Rain runs down both wings of a roof into one tank. The east gutter delivers three litres a minute and the west delivers two. There are no other flows.",
      "roles": [
        "Roof runoff",
        "East gutter",
        "Tank",
        "West gutter"
      ],
      "links": [
        [
          "A → B",
          "One wing feeds the east gutter."
        ],
        [
          "B → C",
          "The east gutter adds three litres a minute to the tank."
        ],
        [
          "D → C",
          "The west gutter adds two litres a minute to the same tank."
        ],
        [
          "A → D",
          "The other wing feeds the west gutter."
        ]
      ],
      "change": "Divert half the east gutter’s flow to the garden after it enters the gutter. Keep the rain steady. What reaches the tank in two minutes?",
      "answer": "B → C falls to 1.5 litres a minute. D → C stays at 2. Together they add 3.5 each minute, or 7 litres in two minutes.",
      "reverse": "A total of 7 litres cannot identify the diverted side by itself. Measure one gutter to recover the other contribution.",
      "fold": "X = east supply. Y = west supply. Unpack both paths from roof to tank before adding their rates."
    },
    {
      "title": "A ghost in the headphones",
      "scene": "A voice recording feeds two channels into one headphone mix. The dry channel plays immediately. Its twin plays 300 milliseconds later, creating a ghostly repeat.",
      "roles": [
        "Recording",
        "Dry channel",
        "Headphone mix",
        "Delay channel"
      ],
      "links": [
        [
          "A → B",
          "The recording feeds the dry channel."
        ],
        [
          "B → C",
          "The dry channel sends the original voice to the mix."
        ],
        [
          "D → C",
          "The delay channel sends a later copy to the mix."
        ],
        [
          "A → D",
          "The same recording feeds the delay channel."
        ]
      ],
      "change": "Increase the delay by 200 milliseconds and mute only the dry output. What will you hear after pressing play?",
      "answer": "A → D → C brings one voice after 500 milliseconds. A still feeds B but B → C is muted, so there is no immediate voice.",
      "reverse": "One audible voice need not mean the recording has only one route. Listen for the onset and check the mute switches.",
      "fold": "X = now. Y = later. Restore the shared recording, both channels and their meeting point."
    },
    {
      "title": "Two doors into winter",
      "scene": "Imagine a music box. Its melody brings back a snowy station. A painted fox on the lid independently calls up that same station.",
      "roles": [
        "Music box",
        "Melody",
        "Station memory",
        "Painted fox"
      ],
      "links": [
        [
          "A plays B",
          "The box plays a familiar melody."
        ],
        [
          "B evokes C",
          "The melody brings the station to mind."
        ],
        [
          "D evokes C",
          "The painted fox also evokes the station."
        ],
        [
          "A bears D",
          "The music box carries the fox on its lid."
        ]
      ],
      "change": "The spring snaps while the box is in view. The picture still evokes the station. Which route reaches the memory now?",
      "answer": "A → D → C remains available. A stops playing B. The silence leaves open whether hearing B elsewhere would still evoke C.",
      "reverse": "The station image alone cannot identify its cue. Recall whether you saw the fox or heard the melody first.",
      "fold": "X = through the ear. Y = through the eye. Recover two distinct cues between one object and one memory."
    },
    {
      "title": "The two-faced clock",
      "scene": "A single clock drives a fast hand that turns once per minute and a slow hand that turns once per hour. A camera sees both on the same dial. Both begin at twelve.",
      "roles": [
        "Clock drive",
        "Fast hand",
        "Camera",
        "Slow hand"
      ],
      "links": [
        [
          "A turns B",
          "The clock drives the fast hand through one turn per minute."
        ],
        [
          "B → C",
          "The fast hand shows its position to the camera."
        ],
        [
          "D → C",
          "The slow hand shows its position to the same camera."
        ],
        [
          "A turns D",
          "The clock drives the slow hand through one turn per hour."
        ]
      ],
      "change": "Run the clock for exactly fifteen minutes. Both paths still work. What does the camera see?",
      "answer": "B completes 15 turns and points to twelve. D completes ¼ turn and points to three. The same drive produces different visible results.",
      "reverse": "Seeing B at twelve is consistent with any whole minute. D helps distinguish minute 15 from minute 16, but another whole hour looks identical.",
      "fold": "X = fast route. Y = slow route. Recover one drive, two rates and one view. Predict the dial at minute 30."
    }
  ],
  "pentagon": [
    {
      "title": "A kite between rooftops",
      "scene": "Picture a red kite hovering 24 metres above a flat square. Read every height from the same paving stone.",
      "roles": [
        "Kite",
        "Bell",
        "West tower",
        "East tower",
        "Weather vane"
      ],
      "links": [
        [
          "A > B",
          "The kite flies above the bell at 18 metres."
        ],
        [
          "B ∈ C",
          "The bell hangs in the west tower."
        ],
        [
          "C ↔ D",
          "A glass bridge joins the two towers."
        ],
        [
          "E ∈ D",
          "The east tower carries the weather vane."
        ],
        [
          "E > A",
          "The vane stands above the kite at 30 metres."
        ]
      ],
      "change": "A winch lowers the vane to 21 metres. Keep the kite still. Which comparison flips?",
      "answer": "E ↓ below A. Now A > E and A > B. The kite stayed at 24 metres and the towers remain joined.",
      "reverse": "Seeing the kite above both landmarks cannot tell you which one moved. Compare their earlier heights.",
      "fold": "X = B < A < E was the opening view. Rebuild the two towers and bridge, then replace only the final comparison."
    },
    {
      "title": "One note, two harmonies",
      "scene": "Imagine holding a 440 Hz tone while two glass bowls sing on either side of you. Compare pitch by frequency.",
      "roles": [
        "Held tone",
        "Blue note",
        "Blue bowl",
        "Gold bowl",
        "Gold note"
      ],
      "links": [
        [
          "A > B",
          "Your tone is higher than the 330 Hz note."
        ],
        [
          "C → B",
          "The blue bowl produces that note."
        ],
        [
          "C ↔ D",
          "The bowls sound together for four beats."
        ],
        [
          "D → E",
          "The gold bowl produces a 550 Hz note."
        ],
        [
          "E > A",
          "The gold note is higher than your tone."
        ]
      ],
      "change": "On the next four beats the blue bowl plays 495 Hz instead. What stays fixed?",
      "answer": "B ↑ past A. The same A is now below both notes. The gold bowl keeps its pitch and the notes still overlap for four beats.",
      "reverse": "If both notes sound higher than A, their order relative to each other is still open until you compare them.",
      "fold": "X = one pitch between two others. Recover the frequencies, which bowl made each one and the shared four beats."
    },
    {
      "title": "The midnight platform",
      "scene": "A parcel lands on a station bench at midnight. Follow the departures on either side of that single instant.",
      "roles": [
        "Parcel arrival",
        "Silver departure",
        "Silver train",
        "Blue train",
        "Blue departure"
      ],
      "links": [
        [
          "A > B",
          "The parcel arrives after 11.58 pm."
        ],
        [
          "C → B",
          "The silver train makes that departure."
        ],
        [
          "D → C",
          "The blue train follows the silver train on the same line."
        ],
        [
          "D → E",
          "The blue train departs at 12.03 am."
        ],
        [
          "E > A",
          "That departure is after the parcel arrives."
        ]
      ],
      "change": "The silver train leaves four minutes late. Both trains still use the line in order. Where does midnight now fall?",
      "answer": "B moves to 12.02 am. A < B and A < E. The parcel is early for both departures, though the silver train still leaves first.",
      "reverse": "Knowing the parcel arrived before both departures sets a bound on its arrival. It does not establish midnight.",
      "fold": "X = one arrival bracketed by two departures. Unpack which train owns each time before changing the timetable."
    },
    {
      "title": "The diver in the glass",
      "scene": "Imagine a toy diver suspended 12 centimetres below the surface of a tank. Larger depth means farther down.",
      "roles": [
        "Diver depth",
        "Blue beam depth",
        "Blue lamp",
        "Amber lamp",
        "Amber beam depth"
      ],
      "links": [
        [
          "A > B",
          "The diver is deeper than the blue beam at 8 cm."
        ],
        [
          "C → B",
          "The blue lamp sets the upper beam height."
        ],
        [
          "C ↔ D",
          "Both lamps ride on one vertical rail."
        ],
        [
          "D → E",
          "The amber lamp sets the lower beam height."
        ],
        [
          "E > A",
          "At 15 cm the amber beam passes below the diver."
        ]
      ],
      "change": "Slide the rail up 4 cm. The waterline and diver stay fixed. Which light crosses the diver?",
      "answer": "B ↓ to 4 cm and E ↓ to 11 cm. Only E passes A. Both beams are now above the diver and their gap is still 7 cm.",
      "reverse": "A constant gap alone cannot show which way the rail moved. You need one depth against the waterline.",
      "fold": "X = two lights on one rail. Expand X into both lamp and beam pairs, then place the diver against each beam."
    },
    {
      "title": "The shadow behind the curtain",
      "scene": "Three cutouts cast overlapping shadows. Picture their distances from the lamp along the same beam. The fox is fixed at 2 metres.",
      "roles": [
        "Fox",
        "Reed",
        "Front slider",
        "Rear slider",
        "Moon"
      ],
      "links": [
        [
          "A > B",
          "The fox is farther from the lamp than the reed at 1 metre."
        ],
        [
          "B ∈ C",
          "The front slider holds the reed."
        ],
        [
          "C ↔ D",
          "A cord pulls the two sliders towards one another."
        ],
        [
          "E ∈ D",
          "The rear slider holds the moon."
        ],
        [
          "E > A",
          "The moon is farther from the lamp than the fox at 4 metres."
        ]
      ],
      "change": "The cord pulls each slider 1.2 metres towards the other along separate tracks. Which side of the fox holds the reed?",
      "answer": "B ↑ to 2.2 and E ↓ to 2.8 metres. Only the reed passes the fox. A is now closest to the lamp.",
      "reverse": "If the fox is closest, you still need another measurement to decide whether the reed or moon comes next.",
      "fold": "X = B < A < E. Open X into cutouts and sliders. Move both sliders before deciding whether X still fits."
    }
  ],
  "hexagon": [
    {
      "title": "A greenhouse at dawn",
      "scene": "An automatic blind keeps a greenhouse cool. Picture each step separately, including the pause before the air cools.",
      "roles": [
        "Air temperature",
        "Sensor reading",
        "Blind opening",
        "Sunlight inside",
        "Heat gained",
        "Stored heat"
      ],
      "links": [
        [
          "A ↑ → B ↑",
          "Warmer air raises a working sensor’s reading."
        ],
        [
          "B ↑ → C ↓",
          "Above the set point, higher readings narrow the blind opening."
        ],
        [
          "C ↓ → D ↓",
          "A narrower opening admits less direct sunlight."
        ],
        [
          "D ↓ → E ↓",
          "Less sunlight brings in less heat per minute."
        ],
        [
          "E → F",
          "Incoming heat adds to storage while heat loss drains it."
        ],
        [
          "F ↑ → A ↑",
          "More stored heat warms the air in this model."
        ]
      ],
      "change": "The sensor sticks at a low reading. The sun grows stronger. Which part of the cooling response fails?",
      "answer": "B stays low, so C stays wide. D and E rise. If heat gain exceeds loss, F and then A rise, but B fails to follow.",
      "reverse": "A wide blind could also mean the air really is cool. Compare B with an independent temperature reading.",
      "fold": "X = A → B → C. Reopen the sensing step, then follow C through light, heat gain and storage back to A."
    },
    {
      "title": "The letter in the ice",
      "scene": "A research camp sends a message by sled across a marked ice crossing. A second team returns a signed slip by a different route.",
      "roles": [
        "Writer",
        "Outbound sled",
        "Reader",
        "Signed slip",
        "Return sled",
        "Camp clerk"
      ],
      "links": [
        [
          "A → B",
          "The writer seals the letter and loads it onto the sled."
        ],
        [
          "B → C",
          "The outbound sled carries it across the lake to the reader."
        ],
        [
          "C → D",
          "The reader signs the slip on receipt."
        ],
        [
          "D → E",
          "The slip goes into the return sled’s pouch."
        ],
        [
          "E → F",
          "The return driver hands the slip to the clerk."
        ],
        [
          "F → A",
          "The clerk confirms delivery to the writer."
        ]
      ],
      "change": "The outbound sled must wait for a marked crossing to open. No letter has arrived yet. What can the writer infer?",
      "answer": "A → B is complete. B → C must wait, so C cannot sign D yet. E and F have no confirmation to carry.",
      "reverse": "If A hears nothing, the letter could still have arrived. A delay on the return route would also explain the silence.",
      "fold": "X = outbound delivery. Y = signed return. Unpack each route and point to the first handover that has yet to happen."
    },
    {
      "title": "A wheel of blue light",
      "scene": "A lamp at full power shines through a rotating filter onto a white wall. A camera measures brightness, and a controller tries to keep it steady.",
      "roles": [
        "Lamp output",
        "Light through filter",
        "Wall brightness",
        "Camera reading",
        "Controller request",
        "Power supplied"
      ],
      "links": [
        [
          "A ↑ → B ↑",
          "At a fixed filter setting, more lamp light passes through."
        ],
        [
          "B ↑ → C ↑",
          "More transmitted light brightens the wall."
        ],
        [
          "C ↑ → D ↑",
          "The camera reports a higher reading with its exposure fixed."
        ],
        [
          "D ↑ → E ↓",
          "A brighter reading reduces the request. A dimmer one raises it."
        ],
        [
          "E → F",
          "The supply follows the request up to its maximum."
        ],
        [
          "F ↑ → A ↑",
          "More power makes this lamp brighter."
        ]
      ],
      "change": "A darker filter rotates in while the lamp is already at maximum power. Can the controller restore the old brightness?",
      "answer": "B ↓, C ↓ and D ↓. E rises, but F is capped. A cannot rise to compensate, so the wall stays dimmer.",
      "reverse": "A dim wall alone cannot distinguish a darker filter from a weaker lamp. Check A before the filter.",
      "fold": "X = A → B → C. Rebuild the light path, then trace the camera and power limit back to the lamp."
    },
    {
      "title": "A fountain that listens",
      "scene": "Picture a fountain whose pump responds to a float. It draws water from an outside supply while the pool drains to a separate tank.",
      "roles": [
        "Pool level",
        "Float height",
        "Inlet opening",
        "Flow to pump",
        "Jet flow",
        "Water returning"
      ],
      "links": [
        [
          "A ↑ → B ↑",
          "The float rises with the pool level."
        ],
        [
          "B ↑ → C ↓",
          "A rising float pulls the inlet towards closed."
        ],
        [
          "C ↓ → D ↓",
          "A smaller inlet reduces flow at fixed supply pressure."
        ],
        [
          "D ↓ → E ↓",
          "The pump sends less water through the jet."
        ],
        [
          "E ↓ → F ↓",
          "Less jet water falls back into the pool after a brief delay."
        ],
        [
          "F → A",
          "The pool rises when return flow exceeds drainage."
        ]
      ],
      "change": "The pool starts in balance. The float jams high enough to close the inlet fully. What changes after the last splash?",
      "answer": "B stays high as C closes. D, E and then F fall to zero. A falls while drainage continues, but the jam prevents B from falling with it.",
      "reverse": "A falling level shows that outflow exceeds inflow. A larger drain could cause that even with a working float.",
      "fold": "X = level control through the float. Open X into A, B and C. Trace the remaining water through the pump, air and pool."
    },
    {
      "title": "The upside-down fox",
      "scene": "A puppeteer watches a fox puppet in a mirror and uses a lever to keep its nose level with a painted star. The lever pivots in the middle.",
      "roles": [
        "Hand height",
        "Lever tilt",
        "Rod height",
        "Nose height",
        "Reflected gap",
        "Next correction"
      ],
      "links": [
        [
          "A ↑ → B ↑",
          "Raising the hand tips the lever farther up on the hand side."
        ],
        [
          "B ↑ → C ↓",
          "The opposite end pushes the rod down."
        ],
        [
          "C ↓ → D ↓",
          "The rod lowers the fox’s nose."
        ],
        [
          "D ↓ → E ↑",
          "Below the star, lowering the nose widens the gap in the mirror."
        ],
        [
          "E ↑ → F ↑",
          "A wider gap below the star calls for a larger upward correction of the nose."
        ],
        [
          "F ↑ → A ↓",
          "To lift the nose farther, the puppeteer lowers the hand farther."
        ]
      ],
      "change": "Move the rod to the hand side of the pivot. The nose starts below the star. What happens if the puppeteer still lowers the hand?",
      "answer": "B ↓ now brings C ↓ instead of C ↑. D drops, E grows and the old correction makes the mistake larger. Raise the hand to close the gap.",
      "reverse": "A rising nose alone cannot tell you which way the hand went. Find the rod’s side of the pivot first.",
      "fold": "X = the lever between hand and rod. Expand X and name which side carries each end before choosing a correction."
    }
  ],
  "heptagon": [
    {
      "title": "One white tile",
      "scene": "A glider follows a row of coloured tiles from left to right. At first you see blue, white, white. Keep the middle tile in focus.",
      "roles": [
        "Middle tile",
        "Right tile",
        "Exit comparison",
        "Glider",
        "Run rule",
        "Entry comparison",
        "Left tile"
      ],
      "links": [
        [
          "A → B",
          "A second white tile follows the white middle tile."
        ],
        [
          "B → C",
          "Its white colour makes the exit comparison a match."
        ],
        [
          "C → D",
          "The match tells the glider to continue the white run."
        ],
        [
          "D → E",
          "The glider follows the rule for consecutive tiles of one colour."
        ],
        [
          "E → F",
          "The rule marks a fresh start when the entry colours differ."
        ],
        [
          "G → F",
          "The blue tile supplies the different colour on entry."
        ],
        [
          "G → A",
          "Blue comes immediately before the fixed white tile."
        ]
      ],
      "change": "Swap only the outer tiles. Is the middle white tile still a beginning?",
      "answer": "G becomes white and B becomes blue. F now matches and C differs. A is the end of the white run, although its colour never changed.",
      "reverse": "Seeing only A cannot tell you whether it starts, ends or lies inside a run. Look to both sides.",
      "fold": "X = entry differs and exit matches. Unpack the two neighbours, then reverse their colours and name the new role."
    },
    {
      "title": "A knock backstage",
      "scene": "In a puppet theatre a single wooden knock marks a change of scene. First the curtains open on a moonlit forest.",
      "roles": [
        "Knock",
        "Curtain movement",
        "Scene change",
        "Stagehand",
        "Cue sheet",
        "Scene just before",
        "Curtain position"
      ],
      "links": [
        [
          "A → B",
          "The knock cues the curtains to open."
        ],
        [
          "B → C",
          "The rising cloth reveals the forest."
        ],
        [
          "D → C",
          "A stagehand performs this change."
        ],
        [
          "D → E",
          "The stagehand follows the cue sheet."
        ],
        [
          "E → F",
          "The sheet places the forest after a dark interlude."
        ],
        [
          "F → G",
          "The interlude leaves the curtains shut."
        ],
        [
          "G → A",
          "The knock sounds while the curtains are shut."
        ]
      ],
      "change": "Replay exactly the same knock at the end of the forest scene. The sheet calls for darkness. Which way does the cloth move?",
      "answer": "F is now the forest and G is open. The same A cues B to close. C hides the trees instead of revealing them.",
      "reverse": "The sound alone cannot identify an opening or a close. Recover the sheet and the position just before the knock.",
      "fold": "X = the knock in its frame. Restore the preceding scene and curtain position, then say which transition the stagehand makes."
    },
    {
      "title": "The word in the fog",
      "scene": "Imagine hearing the same recording of the word “port” on two radio channels. The first channel plays “Turn to port now.”",
      "roles": [
        "Recorded word",
        "Following word",
        "Listener",
        "Interpretation",
        "Radio channel",
        "Message type",
        "Preceding word"
      ],
      "links": [
        [
          "A → B",
          "The recording runs straight into “now”."
        ],
        [
          "B → C",
          "The listener hears a cue to act at once."
        ],
        [
          "C → D",
          "The listener interprets “port” as left."
        ],
        [
          "D ↔ E",
          "A direction fits the ship’s steering channel."
        ],
        [
          "E → F",
          "This channel carries helm orders."
        ],
        [
          "F → G",
          "The order begins with the verb “turn” followed by “to”."
        ],
        [
          "G → A",
          "“To” comes immediately before the recorded word."
        ]
      ],
      "change": "Splice the identical word into “Enter port slowly” on the harbour channel. How does the meaning change while the sound stays fixed?",
      "answer": "A sounds identical. G becomes “enter” and B becomes “slowly”. In this arrival message D now means the harbour.",
      "reverse": "The isolated recording supports either reading. Listen to the phrase just before the word to distinguish them.",
      "fold": "X = one sound in a sentence. Recover the two neighbouring words, channel and listener’s reading before switching channels."
    },
    {
      "title": "The green dot on a chart",
      "scene": "A green dot sits at the same pixel on two transparent maps. On the walking map a trail begins at that dot and leads east.",
      "roles": [
        "Green dot",
        "East segment",
        "Trail",
        "Walker",
        "Map key",
        "West boundary",
        "West neighbour"
      ],
      "links": [
        [
          "A → B",
          "The dot touches the eastbound line."
        ],
        [
          "B ∈ C",
          "That line forms the first segment of a trail."
        ],
        [
          "D → C",
          "The walker traces the trail eastward."
        ],
        [
          "D → E",
          "The walker checks the key for the map symbols."
        ],
        [
          "E → F",
          "The key marks the western boundary as open water."
        ],
        [
          "F → G",
          "Water fills the patch just west of the dot."
        ],
        [
          "G → A",
          "The water meets the dot on its west side."
        ]
      ],
      "change": "Keep the green dot and east line still. Slide in a winter map showing a marked ice trail from the west. Where is the dot now?",
      "answer": "G changes from water alone to a trail segment on the ice. A now joins two segments of C. It has become an interior point.",
      "reverse": "A dot with a line to its east could sit at a start or in the middle. Inspect the western patch and key.",
      "fold": "X = the dot with both approaches. Unpack the two sides, then name whether the walker starts or passes through."
    },
    {
      "title": "A rest of exactly one beat",
      "scene": "Hear three bars of invented music. At the centre is a single silent beat. The score first places it just before a new phrase.",
      "roles": [
        "Silent beat",
        "Next note",
        "New phrase",
        "Pianist",
        "Score",
        "Phrase mark",
        "Previous note"
      ],
      "links": [
        [
          "A → B",
          "A bright note follows the silent beat."
        ],
        [
          "B ∈ C",
          "That note opens a new phrase."
        ],
        [
          "D → C",
          "The pianist plays the new phrase lightly."
        ],
        [
          "D → E",
          "The pianist follows the score."
        ],
        [
          "E → F",
          "The score places a phrase ending before the rest."
        ],
        [
          "F → G",
          "The mark closes the phrase on its last low note."
        ],
        [
          "G → A",
          "The low note gives way to one silent beat."
        ]
      ],
      "change": "Keep the sound and duration of the silence fixed. Extend the phrase mark across it to the bright note. What changes in the reading?",
      "answer": "F now groups G, A and B together. B closes the existing phrase, so C begins later. A becomes a pause within a phrase.",
      "reverse": "One beat of silence gives the duration. Check the score for where the phrase ends.",
      "fold": "X = low note, rest, bright note. Restore the phrase mark and the pianist’s reading, then move only the mark."
    }
  ],
  "octagon": [
    {
      "title": "The weather clock",
      "scene": "At dawn, noon, dusk and midnight compare observed wind speeds with a forecast in the same units. Read A to D beside H to E.",
      "roles": [
        "Dawn wind",
        "Noon wind",
        "Dusk wind",
        "Midnight wind",
        "Midnight forecast",
        "Dusk forecast",
        "Noon forecast",
        "Dawn forecast"
      ],
      "links": [
        [
          "A < B",
          "The wind rises from 2 to 6."
        ],
        [
          "B > C",
          "It drops from 6 to 3."
        ],
        [
          "C < D",
          "It climbs from 3 to 5."
        ],
        [
          "D = E",
          "Both tracks end at 5."
        ],
        [
          "F < E",
          "The forecast rises from 4 to 5."
        ],
        [
          "G > F",
          "The forecast drops from 8 to 4."
        ],
        [
          "H < G",
          "The forecast rises from 2 to 8."
        ],
        [
          "H = A",
          "Both tracks begin at 2."
        ]
      ],
      "change": "Revise the dusk forecast from 4 to 9. Keep all observations. Where do the changes now disagree?",
      "answer": "A to D still goes ↑ ↓ ↑. H to E now goes ↑ ↑ ↓. The last two changes oppose each other even though both endpoints agree.",
      "reverse": "Equal start and finish values cannot prove the forecast followed the wind in between. Check noon and dusk.",
      "fold": "X = observed changes. Y = forecast changes. Replay X and Y together, restoring the four times and exact values."
    },
    {
      "title": "The clockwork whale",
      "scene": "Across four drumbeats, compare a mechanical whale’s height in metres with the plan on a music roll. Read A to D beside H to E.",
      "roles": [
        "Whale 1",
        "Whale 2",
        "Whale 3",
        "Whale 4",
        "Plan 4",
        "Plan 3",
        "Plan 2",
        "Plan 1"
      ],
      "links": [
        [
          "A < B",
          "The whale rises from 1 to 3."
        ],
        [
          "B = C",
          "It hangs at 3 for another beat."
        ],
        [
          "C > D",
          "It sinks from 3 to 1."
        ],
        [
          "D = E",
          "It ends at the planned height of 1."
        ],
        [
          "F > E",
          "The plan calls for a drop from 3 to 1."
        ],
        [
          "G < F",
          "The plan rises from 2 to 3."
        ],
        [
          "H < G",
          "The plan rises from 1 to 2."
        ],
        [
          "H = A",
          "The whale starts at the planned height of 1."
        ]
      ],
      "change": "Lower only the second observed height to 2. Does that move the peak or change the final drop?",
      "answer": "B ↓ to 2. A < B < C, giving a single peak at beat 3. Both tracks now rise twice and fall once. The last drop stays 3 to 1.",
      "reverse": "A final splash at the right beat cannot tell you whether the whale paused at the top. Check the middle beats.",
      "fold": "X = actual lift. Y = punched plan. Open them on the same four beats and tap each rise, hold or fall."
    },
    {
      "title": "Where the signal fades",
      "scene": "At four bends in a tunnel, compare measured radio strength with bars on a coverage map. Both use a scale from 0 to 5. Read A to D beside H to E.",
      "roles": [
        "Signal 1",
        "Signal 2",
        "Signal 3",
        "Signal 4",
        "Map 4",
        "Map 3",
        "Map 2",
        "Map 1"
      ],
      "links": [
        [
          "A > B",
          "The signal drops from 5 to 2."
        ],
        [
          "B < C",
          "It recovers from 2 to 4."
        ],
        [
          "C > D",
          "It drops from 4 to 1."
        ],
        [
          "D < E",
          "The final reading of 1 falls below the mapped 3."
        ],
        [
          "F = E",
          "The last two bends both show 3 on the map."
        ],
        [
          "G > F",
          "The map falls from 4 to 3."
        ],
        [
          "H > G",
          "The map falls from 5 to 4."
        ],
        [
          "H = A",
          "The first bend reads 5 on both tracks."
        ]
      ],
      "change": "A relay is switched off and the third reading falls to 2. At which bends do the directions of change still disagree?",
      "answer": "B = C now gives a hold where G > F predicts a fall. At bend 4 the signal still drops while the map stays level. Only the first change agrees.",
      "reverse": "A low reading cannot identify a failed relay on its own. A passing obstruction could also weaken reception.",
      "fold": "X = readings. Y = map. Cover the numbers, recall the turns in order, then open each track to check where they part."
    },
    {
      "title": "Two voices in a canyon",
      "scene": "Mark four equal time windows. Compare the loudness of a call with the delayed echo your sound model predicts, on a scale from 0 to 3. Read A to D beside H to E.",
      "roles": [
        "Call 1",
        "Call 2",
        "Call 3",
        "Call 4",
        "Echo 4",
        "Echo 3",
        "Echo 2",
        "Echo 1"
      ],
      "links": [
        [
          "A < B",
          "The voice rises from silence to 3."
        ],
        [
          "B > C",
          "It softens from 3 to 1."
        ],
        [
          "C > D",
          "It fades from 1 to silence."
        ],
        [
          "D < E",
          "The predicted echo still has level 1 in the final silence."
        ],
        [
          "F > E",
          "The echo falls from 3 to 1."
        ],
        [
          "G < F",
          "The echo rises from silence to 3."
        ],
        [
          "H = G",
          "The first two echo windows are silent."
        ],
        [
          "H = A",
          "Both tracks start in silence."
        ]
      ],
      "change": "Shorten the model delay from one window to zero. Keep the same loudness pattern. Which peak shifts?",
      "answer": "The voice still peaks at B. The echo peak moves from F to G. Both tracks now go ↑ ↓ ↓ and finish at zero.",
      "reverse": "If peaks coincide, a delay shorter than a window could still be present. Narrow the windows to test it.",
      "fold": "X = voice. Y = X one window later. Rebuild the four echo levels from the voice, then compare them at matching times."
    },
    {
      "title": "The ferry and its shadow",
      "scene": "Follow a ferry through four gates. A toy on a display copies its sideways position, sometimes with left and right swapped. Use metres east of the channel centre, with west negative. Read A to D beside H to E.",
      "roles": [
        "Ferry 1",
        "Ferry 2",
        "Ferry 3",
        "Ferry 4",
        "Toy 4",
        "Toy 3",
        "Toy 2",
        "Toy 1"
      ],
      "links": [
        [
          "A < B",
          "The ferry moves from 0 to 2 east."
        ],
        [
          "B > C",
          "It crosses from 2 to −1."
        ],
        [
          "C < D",
          "It returns from −1 to 0."
        ],
        [
          "D = E",
          "Both end on the centre line."
        ],
        [
          "F > E",
          "The toy returns from 1 to 0."
        ],
        [
          "G < F",
          "It moves from −2 to 1."
        ],
        [
          "H > G",
          "It moves from 0 to −2."
        ],
        [
          "H = A",
          "Both start on the centre line."
        ]
      ],
      "change": "Correct the display by reversing the sign of every toy position. What happens at the centre and between the gates?",
      "answer": "G becomes 2 and F becomes −1. H and E stay zero. The toy now follows ↑ ↓ ↑ with the ferry instead of ↓ ↑ ↓.",
      "reverse": "Agreement at the centre cannot reveal a reversed display. A nonzero position gives a decisive check in this model.",
      "fold": "X = ferry offsets. Y = opposite offsets. Expand both lists from gate 1 to gate 4 and find the positions unchanged by a sign flip."
    }
  ],
  "prism": [
    {
      "title": "The cliff and the Moon",
      "scene": "Clap beside a cliff. Then picture a laser station timing a flash bounced off a lunar reflector. For this model, each signal travels at a fixed speed along the same path out and back.",
      "roles": [
        "Clap",
        "Cliff",
        "Echo",
        "Laser pulse",
        "Lunar reflector",
        "Returned light"
      ],
      "links": [
        [
          "A → B",
          "The clap reaches the cliff."
        ],
        [
          "B → C",
          "The cliff reflects sound back to you."
        ],
        [
          "C → A",
          "You time the echo against the original clap."
        ],
        [
          "D → E",
          "The laser pulse reaches the lunar reflector."
        ],
        [
          "E → F",
          "The reflector sends light back towards the station."
        ],
        [
          "F → D",
          "The station times the return against the outgoing pulse."
        ],
        [
          "A ≈ D",
          "Both departures start a clock."
        ],
        [
          "B ≈ E",
          "Both surfaces turn a signal back."
        ],
        [
          "C ≈ F",
          "Both arrivals end a round trip, at very different speeds."
        ]
      ],
      "change": "You double your distance from the cliff. The lunar experiment continues unchanged. Which wait grows?",
      "answer": "A to C takes twice as long because both legs double. D to F takes the same time. The three role matches still hold.",
      "reverse": "With the same speed and a symmetric round trip, twice the delay implies twice the distance. A slower signal could also delay an echo if speed varied.",
      "fold": "X = out, reflect, return. Unpack X once as sound and once as light. Where does each clock stop?"
    },
    {
      "title": "A melody woven in silk",
      "scene": "Hear three notes repeating, low, high, middle. A loom repeats three colours in matching order. Begin both cycles together.",
      "roles": [
        "Low note",
        "High note",
        "Middle note",
        "Indigo thread",
        "Gold thread",
        "Rose thread"
      ],
      "links": [
        [
          "A → B",
          "The low note leaps to the high note."
        ],
        [
          "B → C",
          "The high note drops to the middle note."
        ],
        [
          "C → A",
          "The middle note returns to the low note."
        ],
        [
          "D → E",
          "Indigo leads into gold."
        ],
        [
          "E → F",
          "Gold leads into rose."
        ],
        [
          "F → D",
          "Rose meets indigo at the repeat."
        ],
        [
          "A ≈ D",
          "Low and indigo mark the start."
        ],
        [
          "B ≈ E",
          "High and gold take the second position."
        ],
        [
          "C ≈ F",
          "Middle and rose lead into the restart."
        ]
      ],
      "change": "The loom now repeats indigo, rose, gold. Keep low paired with indigo. How can you recover the same order?",
      "answer": "Keep A ≈ D. Swap the other two bridges to B ≈ F and C ≈ E. A → B → C → A then matches D → F → E → D.",
      "reverse": "Hearing the melody alone gives no colour order. The bridge comes from your decision to pair positions.",
      "fold": "X = one repeat. Start X on the high note and name the three colours in their new order."
    },
    {
      "title": "The raven and the turnstile",
      "scene": "A raven enters a tower by bringing its own brass ring to a gate. Across town, a commuter taps a pass at a turnstile. Both entrances check only the object presented.",
      "roles": [
        "Raven",
        "Brass ring",
        "Tower gate",
        "Commuter",
        "Travel pass",
        "Turnstile"
      ],
      "links": [
        [
          "A → B",
          "The raven carries the ring."
        ],
        [
          "B → C",
          "The ring unlocks the tower gate."
        ],
        [
          "C → A",
          "The gate admits the raven."
        ],
        [
          "D → E",
          "The commuter carries the pass."
        ],
        [
          "E → F",
          "The pass unlocks the turnstile."
        ],
        [
          "F → D",
          "The turnstile admits the commuter."
        ],
        [
          "A ≈ D",
          "Each traveller presents something."
        ],
        [
          "B ≈ E",
          "Each object supplies permission to enter."
        ],
        [
          "C ≈ F",
          "Each barrier admits the bearer after a check."
        ]
      ],
      "change": "The pass expires. The commuter still holds it and tries again. Which two links of the commuter’s three-step journey fail on this attempt?",
      "answer": "D → E remains. E no longer unlocks F, so F denies D. B still works where E fails. Both barriers still test their credentials.",
      "reverse": "A closed turnstile does not prove expiry. A damaged pass or a failed reader could look the same.",
      "fold": "X = bearer, credential, barrier. Unpack X for a locked diary and a key. Who is the bearer?"
    },
    {
      "title": "The pinhole and the map",
      "scene": "In a dark tent a pinhole projects a tower’s flat façade onto a parallel screen. A plotter draws a track on paper. Both images initially show one centimetre per metre of their subjects.",
      "roles": [
        "Tower",
        "Pinhole",
        "Tower image",
        "Track",
        "Plotter",
        "Drawn line"
      ],
      "links": [
        [
          "A → B",
          "Light from the tower reaches the pinhole."
        ],
        [
          "B → C",
          "Light passing through the pinhole forms an inverted image."
        ],
        [
          "C ≈ A",
          "The image preserves the tower’s proportions at the chosen scale."
        ],
        [
          "D → E",
          "Measurements of the track feed the plotter."
        ],
        [
          "E → F",
          "The plotter draws a line to scale."
        ],
        [
          "F ≈ D",
          "The line follows the bends of the track in miniature."
        ],
        [
          "A ≈ D",
          "Both subjects supply the original dimensions."
        ],
        [
          "B ≈ E",
          "Each device makes a smaller representation."
        ],
        [
          "C ≈ F",
          "Both outputs begin at the same scale."
        ]
      ],
      "change": "Double the distance from pinhole to screen while the whole tower still fits. Leave everything else fixed. Which match changes?",
      "answer": "The height of C doubles by similar triangles. F stays fixed. C and F are still scale images, but their scales now differ.",
      "reverse": "A larger C alone cannot prove that A grew. The screen position also affects image size.",
      "fold": "X = subject, device, image. Unpack X for a model railway and a 3D printer. Which two lengths would you compare?"
    },
    {
      "title": "Two doorways into memory",
      "scene": "Imagine the smell of orange peel bringing back a winter kitchen. A violin phrase brings back a pier at dusk. Follow the particular details that make each memory vivid.",
      "roles": [
        "Orange scent",
        "Kitchen memory",
        "Peelings on a stove",
        "Violin phrase",
        "Pier memory",
        "Busker on the jetty"
      ],
      "links": [
        [
          "A → B",
          "The scent cues the kitchen memory."
        ],
        [
          "B → C",
          "Inside the kitchen you picture peelings on a warm stove."
        ],
        [
          "C → A",
          "Those imagined peelings renew the scent in your mind."
        ],
        [
          "D → E",
          "The phrase cues the pier memory."
        ],
        [
          "E → F",
          "In the pier scene you picture a busker."
        ],
        [
          "F → D",
          "Imagining the busker brings the phrase back."
        ],
        [
          "A ≈ D",
          "Smell and music each open a remembered scene."
        ],
        [
          "B ≈ E",
          "Each scene supplies a setting for a detail."
        ],
        [
          "C ≈ F",
          "Both details bring their original cue to mind again."
        ]
      ],
      "change": "In the pier scene the busker fades away, yet you still hear the original violin. What can you keep?",
      "answer": "D → E remains. E no longer supplies F, so the return through F is unavailable. A ≈ D and B ≈ E still fit. Leave C ≈ F open.",
      "reverse": "The phrase alone cannot establish who played it. A vivid association is no guarantee of an accurate memory.",
      "fold": "X = cue, scene, returning detail. Reopen X from the kitchen and check whether its scent returns spontaneously."
    }
  ],
  "cube": [
    {
      "title": "The greenhouse and the fountain",
      "scene": "Imagine a greenhouse losing heat on a cold night and a fountain losing water through a drain. Each has a sensor that starts a top-up below a chosen mark and stops it above the mark.",
      "roles": [
        "Air temperature",
        "Thermometer",
        "Heat switch",
        "Heater",
        "Water level",
        "Float",
        "Pump switch",
        "Pump"
      ],
      "links": [
        [
          "A → B",
          "The thermometer tracks the air temperature."
        ],
        [
          "B → C",
          "A low reading closes the heat switch."
        ],
        [
          "C → D",
          "The closed switch powers the heater."
        ],
        [
          "D → A ↑",
          "The working heater warms the air faster than heat escapes."
        ],
        [
          "E → F",
          "The float follows the water level."
        ],
        [
          "F → G",
          "A low float closes the pump switch."
        ],
        [
          "G → H",
          "The closed switch powers the pump."
        ],
        [
          "H → E ↑",
          "The working pump fills faster than the drain empties."
        ],
        [
          "A ≈ E",
          "Each quantity can fall below a target."
        ],
        [
          "B ≈ F",
          "Both sensors track the quantity nearby."
        ],
        [
          "C ≈ G",
          "Each switch acts on a low reading."
        ],
        [
          "D ≈ H",
          "Both devices correct a shortfall."
        ]
      ],
      "change": "The float jams high as the fountain drains. What happens when the water falls below its mark?",
      "answer": "E ↓ while F stays high. G stays open and H stays off, so E falls further. B still tracks A. The sensor match fails even though the switches still obey their inputs.",
      "reverse": "A falling E does not locate the fault. Compare F with E before blaming the pump.",
      "fold": "X = sense, switch, correct, measure again. Rebuild both loops and point to the first broken link."
    },
    {
      "title": "Four doors in a mirror",
      "scene": "Walk clockwise around a square courtyard. In the mirror, the same walk goes anticlockwise. Count doors as neighbours when you can walk between them without passing another door.",
      "roles": [
        "Oak door",
        "Blue door",
        "Arch",
        "Iron gate",
        "Reflected oak",
        "Reflected blue",
        "Reflected arch",
        "Reflected gate"
      ],
      "links": [
        [
          "A → B",
          "Walk from oak to blue."
        ],
        [
          "B → C",
          "Blue leads to the arch."
        ],
        [
          "C → D",
          "The arch leads to the iron gate."
        ],
        [
          "D → A",
          "The gate brings you back to oak."
        ],
        [
          "E → F",
          "Reflected oak leads to reflected blue."
        ],
        [
          "F → G",
          "Reflected blue leads to the reflected arch."
        ],
        [
          "G → H",
          "The reflected arch leads to the reflected gate."
        ],
        [
          "H → E",
          "The reflected gate closes the walk at reflected oak."
        ],
        [
          "A ≈ E",
          "Both oak doors mark the start."
        ],
        [
          "B ≈ F",
          "Both blue doors follow oak, in opposite turning directions."
        ],
        [
          "C ≈ G",
          "Both arches stand opposite oak."
        ],
        [
          "D ≈ H",
          "Both iron gates immediately precede oak."
        ]
      ],
      "change": "Imagine a painted copy of the reflection. Keep each letter attached to its landmark as you swap the blue door and the arch in the copy. Which neighbour pairs still match, ignoring travel direction?",
      "answer": "The copy now runs E → G → F → H → E. B–C still matches F–G and D–A still matches H–E. A–B and C–D lose their counterparts.",
      "reverse": "Reversing direction alone cannot explain that loss. A true reflection preserves every neighbour pair.",
      "fold": "X = one circuit with four landmarks. Open X at the arch and reconstruct both walks in order."
    },
    {
      "title": "The last tram and the last verse",
      "scene": "Picture a tram circling four stops while a band repeats four verses. The first verse starts as the tram reaches the pier. Each verse and each trip between stops takes one minute.",
      "roles": [
        "Pier",
        "Market",
        "Gardens",
        "Station",
        "First verse",
        "Second verse",
        "Third verse",
        "Fourth verse"
      ],
      "links": [
        [
          "A → B",
          "The tram leaves the pier for the market."
        ],
        [
          "B → C",
          "The market comes just before the gardens."
        ],
        [
          "C → D",
          "The gardens lead to the station."
        ],
        [
          "D → A",
          "The station closes the route at the pier."
        ],
        [
          "E → F",
          "The opening verse leads into the second."
        ],
        [
          "F → G",
          "The second verse leads into the third."
        ],
        [
          "G → H",
          "The third verse leads into the fourth."
        ],
        [
          "H → E",
          "The fourth verse gives way to the opening again."
        ],
        [
          "A ≈ E",
          "The first verse begins at the pier."
        ],
        [
          "B ≈ F",
          "The second begins at the market."
        ],
        [
          "C ≈ G",
          "The third begins at the gardens."
        ],
        [
          "D ≈ H",
          "The fourth begins at the station."
        ]
      ],
      "change": "The tram waits one extra minute at the market. The music continues. Which verse begins at the gardens and on the next return to the pier?",
      "answer": "C now meets H, D meets E and A meets F. Both cycles keep their order, but every arrival after the delay is one verse later.",
      "reverse": "H at C reveals an offset. A skipped verse could produce that pairing even if the tram ran on time.",
      "fold": "X = one lap paired with one song. Reopen X after the delay and find the new partner for B."
    },
    {
      "title": "The shadow theatre",
      "scene": "A puppeteer and a drummer improvise together. In a second room, a dancer and a painter do the same. In each room one artist takes a cue from the other’s reply.",
      "roles": [
        "Puppeteer",
        "Shadow bird",
        "Drummer",
        "Drum roll",
        "Dancer",
        "Hand gesture",
        "Painter",
        "Brushstroke"
      ],
      "links": [
        [
          "A → B",
          "The puppeteer lifts the shadow bird."
        ],
        [
          "B → C",
          "The drummer watches the bird rise."
        ],
        [
          "C → D",
          "The drummer answers with a roll."
        ],
        [
          "D → A",
          "The sound guides the puppeteer’s next move."
        ],
        [
          "E → F",
          "The dancer sweeps a hand through the air."
        ],
        [
          "F → G",
          "The painter follows the sweep by eye."
        ],
        [
          "G → H",
          "The painter answers with a brushstroke."
        ],
        [
          "H → E",
          "The visible stroke guides the dancer’s next move."
        ],
        [
          "A ≈ E",
          "Each performer sends a visual cue."
        ],
        [
          "B ≈ F",
          "Bird and gesture carry the cue across the room."
        ],
        [
          "C ≈ G",
          "Each partner translates motion into a new medium."
        ],
        [
          "D ≈ H",
          "Both replies guide the next move, one by sound and one by sight."
        ]
      ],
      "change": "A screen hides the canvas from the dancer without blocking the painter’s view of the dance. The first room stays unchanged. Which direction still works?",
      "answer": "E → F → G → H survives. H can no longer guide E by sight. D still reaches A, so the replies now differ in whether they complete the loop.",
      "reverse": "A matching movement after a stroke is weak evidence for H → E. Both artists might be following a shared beat.",
      "fold": "X = performer, cue, partner, reply. Reopen X and name the sense that carries each reply."
    },
    {
      "title": "The clockwork orchard",
      "scene": "Imagine two toy trees. On one, each falling apple trips a lever that releases the next apple. On the other, each glass pear sends a flash to a sensor that lights the next pear. Each pear resets before its next turn. Each apple branch stays empty after releasing its fruit. Four triggers run round each tree.",
      "roles": [
        "Red branch",
        "Gold branch",
        "Green branch",
        "Pink branch",
        "Clear pear",
        "Blue pear",
        "Violet pear",
        "Amber pear"
      ],
      "links": [
        [
          "A → B",
          "An apple falls from red and trips the release on gold."
        ],
        [
          "B → C",
          "The apple from gold triggers green."
        ],
        [
          "C → D",
          "The apple from green triggers pink."
        ],
        [
          "D → A",
          "The last apple falls from pink and trips the empty red branch."
        ],
        [
          "E → F",
          "Clear lights blue."
        ],
        [
          "F → G",
          "Blue lights violet."
        ],
        [
          "G → H",
          "Violet lights amber."
        ],
        [
          "H → E",
          "Amber lights clear again after its glow fades."
        ],
        [
          "A ≈ E",
          "Red and clear both begin the sequence."
        ],
        [
          "B ≈ F",
          "Gold and blue both receive the first trigger."
        ],
        [
          "C ≈ G",
          "Green and violet each pass the signal to the last position."
        ],
        [
          "D ≈ H",
          "Pink and amber both trigger the start, but only clear can respond again unaided."
        ]
      ],
      "change": "A spring now reloads each branch with an apple before the branch is triggered again. Start both trees together. What changes on the second lap?",
      "answer": "D → A now produces a fresh fall, just as H → E produces a fresh glow. Both loops can repeat. The matching order still gives no guarantee of matching speed.",
      "reverse": "Two falls from A require fruit at the red branch both times. You cannot infer whether a spring or a hand reloaded it.",
      "fold": "X = four triggers in a ring. Unpack X twice and identify what each position must recover before the next lap."
    }
  ]
};
