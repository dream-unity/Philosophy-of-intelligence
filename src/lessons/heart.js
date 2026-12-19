// Five rehearsals per shape, each with three independent readings.
(function(root) {
  const lessons = {
    "circle": {
      focus: "Rest in the heart area",
      setup: "Breathe easily and let a feeling of love arise in the heart area, however faint. A single point of softness is enough to explore.",
      beginner: ["Rest your attention in the middle of your chest for one breath. Notice whatever is there.","I feel a small soft spot under my breastbone as my chest lifts.","Can you describe the spot without needing the feeling to grow?"],
      intermediate: ["Keep the same spot in view from the start of the inhale to the end of the exhale.","The sense of lift fades as I breathe out. The soft spot stays clear.","Which lasted longer, the lift or the softness? They may fade together."],
      advanced: ["Give the sense of lift and the softness separate signs. Record what is still clear when the breath ends.","I use L for lift and S for softness. I get L + S → S, so I can still find S when L fades.","On another breath, does S remain, change or become uncertain?"],
      transfer: ["At the turn of the breath, check for warmth and a light flutter. Which sensation stays?","I feel a light warmth and a flutter in my chest.","The flutter and the warmth both fade by the end of the breath.","I write F for flutter and W for warmth. F + W → neither this time. I would check another breath before expecting them to fade together."],
      skill: "Circle gives you one place to return to. Let care arise if it will. A clear report of an ordinary sensation or an uncertain feeling is a good starting point.",
      walk: [
        "A quiet invitation",
        "Rest awareness in the heart area. Offer yourself a moment of kindness without requiring a particular feeling.",
        ["As you breathe in, notice what you can actually feel in your chest.","As you breathe out, find that spot again. Use one word if it helps.","I notice a little give behind my breastbone. I can find it again as my breath leaves."],
        ["Notice the wish to be kind and any accompanying sensation.","Let the words of the wish fall away. Check what remains.","The phrase goes quiet. I can still feel a gentle release in my chest. The two lasted different lengths of time."],
        ["Use K for silently saying a kind phrase and S for a softening in the chest.","Test whether S stops the moment you stop repeating K.","I had K and S. Now I have S alone. This time the softening outlasted the words."]
      ],
      diagnose: ["A clear word","The word “love” is distinct in your mind. The heart area is hard to read. What is certain?","I can hear every syllable, so the feeling in my chest must be just as clear.","The word is clear. Try one breath with attention in the chest. “Unclear” is a usable answer.","You can repeat the word precisely and still struggle to describe the feeling. Check each separately.","W means word clarity and H means heart clarity. W is high, H is unknown. Revisit the sensation before assigning H a value."],
      apply: ["After a sigh","If a sigh comes naturally, return to the heart area afterwards. What do you recognise there?","I notice a quiet space low in my chest.","The sense of opening during the sigh becomes much subtler afterwards. I can still locate it.","O means an opening I can find. I mark O during the sigh and ? afterwards. I need another check to tell whether it faded or my attention wandered."]
    },
    "half-circle": {
      focus: "Shift between wide and close",
      setup: "Begin with affection in the heart area. Sense the rest of your body around that feeling.",
      beginner: ["Take in your whole body, then settle on the heart area. Let your attention widen again.","I feel the weight of my arms, then a glow in my chest. My arms come back into focus.","Could you bring attention back to your chest after noticing your arms?"],
      intermediate: ["Follow the same heart feeling as you move from wide awareness to close attention and back.","The glow is clearer up close. When I include my arms again, I can still find the glow at the edge of attention.","Did the glow disappear, or was it harder to pick out?"],
      advanced: ["Use two signs for the width of attention. Compare the clarity of the same feeling on each visit.","W means wide, H means heart focus and C means clarity. I find C(W₁) < C(H) and C(W₂) ≈ C(W₁).","Start close next time. Does clarity still track the width of attention?"],
      transfer: ["Widen attention to include the movement of your ribs and belly, then return to the heart.","I notice a quiet fondness alongside the rise of my belly.","The movement of my ribs becomes clearer and the fondness stays just as easy to find.","C is clarity of fondness. I get C(close) ≈ C(wide) ≈ C(close again), so narrowing my focus made little difference here."],
      skill: "Use one half to remember the whole field of bodily awareness and the other to bring the heart into focus. Practise making the change in both directions.",
      walk: [
        "The weight of the arms",
        "As you rest with any affection in your heart, let the weight of both arms enter awareness.",
        ["Include your arms and heart together.","Bring the heart closer to the centre of attention. Can you still sense the arms?","I find a faint glow in my chest. My arms are still there at the edges of awareness."],
        ["Notice what stands out when you include the whole body.","Focus on the heart, then widen again. Which detail recedes each time?","At first my arms feel heavy. Close in, the glow stands out. I notice the weight clearly again as I widen."],
        ["Use G for clarity of the glow and A for clarity of arm weight.","Try wide, close, wide. Test whether G and A always move in opposite directions.","Closing in, G rose and A fell. Opening out, A rose but G stayed clear. The reversal was only partial."]
      ],
      diagnose: ["The moving belly","Focusing on the heart, you lose track of your belly moving. You notice it again when you widen. What stopped?","My belly stopped moving when I turned to my heart.","You stopped noticing the movement. Include your belly again on the next breath.","You have two reports of movement with an unchecked interval between. The interval says little about stillness.","Use 1 for movement felt, 0 for checked and still, ? for unchecked. The sequence is 1, ?, 1. A stop would need evidence for 0."],
      apply: ["A spreading yawn","After a yawn, open attention to your face and chest, then rest with the heart alone. What comes forward?","Up close I find a soft patch at the centre of my chest.","When I widen, my jaw feels loose. The patch is quieter but still there.","P is the patch I recognise. I can find P in both views. On a second pass I check whether the loose jaw can stand out while P stays clear."]
    },
    "triangle": {
      focus: "Include heart, body and thought",
      setup: "As love arises, keep the feeling in view alongside your jaw and any passing thought.",
      beginner: ["Notice one heart feeling, one other body sensation and one thought. Return to the heart if you drift.","My chest feels warm, my jaw is tight and I think, “I can pause.”","Can you find the heart feeling again after hearing the thought?"],
      intermediate: ["Let the thought pass. Check what changed in your jaw and what happened to the warmth.","As “I can pause” passes, my jaw loosens. The warmth stays with me.","Did both sensations change in the same way?"],
      advanced: ["Give each of the three parts a sign. Keep track of which two shift together and which stays steady.","T is the thought’s vividness, J is jaw tension and W is warmth. I notice T ↓ with J ↓ while W stays steady.","If the words return, does J rise again? A single pairing leaves the cause open."],
      transfer: ["Include your fingers as you rest with tenderness. What happens when a thought about the day arrives?","I feel tenderness, a light grip in my fingers and the thought “I’m late.”","My fingers tighten as the thought arrives. I lose track of the tenderness.","I mark the thought T, grip G and tenderness F. At T, G ↑ and F becomes ?, so I check F again before calling it weaker."],
      skill: "Let each corner stand for a different observation. Find the feeling in the heart, one response elsewhere in the body and one thought. Check whether they overlap.",
      walk: [
        "The urge to hurry",
        "While inviting a little kindness towards yourself, notice any thought about how long the exercise is taking.",
        ["Find any tenderness in the heart area.","Include your toes and listen for a few words in your mind as you breathe out.","I notice tenderness, toes curled inwards and the thought “Nearly done?” I can find all three."],
        ["Find the heart feeling and check how your toes rest while the thought is present.","Let the thought pass if it will. Revisit your toes and heart.","As the question fades my toes uncurl. My tenderness feels much the same before and after."],
        ["Mark tenderness T, curled toes C and a hurried thought H. Use 1 for present and 0 for absent.","Test the idea that all three change together when the thought passes.","In T, C, H order I go from (1,1,1) to (1,0,0). Tenderness survives both changes."]
      ],
      diagnose: ["The idea of ease","You notice affection and think “My shoulders must be loose.” You have yet to feel your shoulders. Which corner needs attention?","The thought about my shoulders confirms that my body is relaxed.","Check the weight or position of your shoulders directly.","The thought predicts a sensation. Compare the prediction with how your shoulders actually feel.","H means heart, B body and T thought. I have H and T. B stays unknown until I check my shoulders."],
      apply: ["A wandering count","You catch yourself counting breaths. Return to the heart and include your jaw. Which parts of the triangle remain?","I feel a trace of care, a loose jaw and the word “four”.","The count fades. My jaw stays loose and I can still find some tenderness.","T means tenderness, J a loose jaw and N a number in mind. {T,J,N} becomes {T,J}. I check whether N returns with the next breath."]
    },
    "square": {
      focus: "Give affection room to deepen",
      setup: "Rest with a faint feeling of affection. Notice how much effort you are making to keep it in awareness.",
      beginner: ["Stay with the feeling for another easy breath. Let it develop at its own pace.","The fondness feels fuller as I settle into my seat.","Could you stay with a faint or unchanged feeling just as easily?"],
      intermediate: ["Notice what happens to the feeling as you ease your effort. Check your posture at the same time.","My shoulders drop as I stop trying so hard. The feeling seems fuller, as if I have more room for it.","Which part changed first, your effort, your posture or the feeling?"],
      advanced: ["Give separate signs to the fullness of affection and the effort of sustaining it. Check whether they move together.","I use F for fullness and E for effort. F ↑ with E ↓ challenges my guess that I need more effort for a fuller feeling.","On another breath, keep effort easy. What happens to the fullness now?"],
      transfer: ["As you settle into a comfortable posture, notice a quieter form of tenderness.","I notice a soft feeling that stays faint.","I ease my effort further. The feeling stays as full as before.","With E for effort and F for fullness, E ↓ while F holds steady. F can persist through a change in E."],
      skill: "Revisit a heart feeling gently. Check for a fuller experience by asking what else you can recognise within it while remaining at ease.",
      walk: [
        "A softer hold",
        "If you notice an effort to hold affection in place, give yourself permission to let it change.",
        ["Find one detail of affection as you breathe in.","As you breathe out, loosen any effort to keep it. See if another detail appears.","At first I find quiet warmth. A little tenderness becomes clear beside it. Both feel easy to stay with."],
        ["Notice how much effort goes into keeping the feeling clear.","Let your brow rest and revisit the feeling. How much can you recognise now?","I was concentrating so hard that I lost the feeling. When I settle, I can sense warmth and a wish to be gentle."],
        ["Count recognisable details D and describe effort E as low or high.","Let the effort ease. Test whether finding more detail requires more effort.","D rises from one to two as E falls from high to low. I can distinguish tenderness too. More detail took less effort this time."]
      ],
      diagnose: ["A longer visit","You stay with care for four breaths instead of two. Its felt quality seems unchanged. What increased?","Twice as long means twice as deep.","You stayed longer. Check the feeling itself for a change.","The duration doubled. Look for a feature of the experience, such as a new sense of gentleness, before describing it as fuller.","N means breaths and Q recognisable qualities. N went from 2 to 4 while Q stayed at 1. Duration alone cannot measure depth."],
      apply: ["Room for tiredness","Let any care in the heart include how tired or alert you feel. Does that change its character?","I notice a wish to give my tired body a little rest.","The warmth stays gentle. I now recognise a willingness to let myself be tired alongside it.","W means warmth and A acceptance. W becomes {W,A} at similar strength. I check whether I can still distinguish both on the next breath."]
    },
    "pentagon": {
      focus: "Tell strength from comfort",
      setup: "Stay with a glimmer of affection as it grows or settles in the heart area. Allow the intensity to find its own level.",
      beginner: ["Notice how strong the affection feels right now. A quiet trace counts.","I feel a little burst of fondness, then a faint warmth.","Which word fits the strength of the feeling at the end?"],
      intermediate: ["Follow the strength through the breath. Separately check how easy it feels to stay with it.","The burst settles to a trace. Both the strong and the faint versions feel comfortable.","Can strength change while comfort stays similar?"],
      advanced: ["Compare two moments using one sign for strength and another for ease. Test whether the stronger moment was easier.","S is strength and E is ease. I find S(first) > S(last) with E(first) ≈ E(last), so strength alone tells me little about ease here.","If attention drifted, which comparison would you mark as uncertain?"],
      transfer: ["Begin with a particularly vivid feeling of care if one is available. How does it settle as you breathe?","The fondness feels strong at first.","As the feeling softens, it gets easier to stay with it.","S means strength and E means ease. S ↓ while E ↑, so my easiest moment came after the strongest one."],
      skill: "Give strength and comfort separate descriptions. A vivid feeling can be difficult to sustain and a faint one can feel easy.",
      walk: [
        "After a swell",
        "When you notice a swell of tenderness in the heart area, let it rise or settle at its own pace.",
        ["Notice the strength of the feeling first.","Check how comfortable it feels to stay with it. Let your attention rest if you need to.","The first rush is strong. It is a little overwhelming, so I let it settle."],
        ["At the crest, describe strength and comfort separately.","Ask the same two questions as the swell passes.","The rush softens. It becomes easier to stay with even though it feels less intense."],
        ["Let S stand for strength and C for comfort. Choose low, medium or high for each.","Test whether the more intense moment is also easier to sustain.","At the crest S is high and C medium. Later S is medium and C high. The quieter moment feels easier."]
      ],
      diagnose: ["An easy trace","You sense faint affection that feels easy to stay with. How strong was the affection?","It was very strong because it was so comfortable.","Use “faint” for strength. Keep “easy” for how it felt to stay with it.","Comfort tells you how manageable the experience felt. You already noticed the affection itself was subtle.","S is strength, C comfort. Here (S,C) is (low,high). A high C alone cannot predict a high S."],
      apply: ["Unclenching","If your hands relax while you rest with affection, check the intensity and comfort of the heart feeling again.","I notice a stronger sense of care as my hands open.","With my fists curled I felt faint affection and some strain. With open hands I feel stronger affection and more ease.","I give affection A and ease E separate ratings. Both rise as my hands relax. I watch for a later moment when A changes while E stays steady."]
    },
    "hexagon": {
      focus: "Listen for a rhythm",
      setup: "Allow tenderness to come and go in the heart area. Follow it across three comfortable breaths.",
      beginner: ["Notice a moment when the feeling comes forward. Let it fade or return freely.","I notice tenderness most clearly as I breathe out.","Could you notice a return without trying to time it?"],
      intermediate: ["Check the same part of each breath. Notice where a possible rhythm holds and where it breaks.","Tenderness is clearest on the first two exhales. On the third breath it feels even throughout.","Would you describe all three breaths the same way?"],
      advanced: ["Use a sign for the clearest phase of each breath. Make a prediction from the first two, then test the third.","O means clearer on the outbreath and = means equally clear. O, O led me to expect O again, but I recorded = on breath three.","What pattern can you honestly keep after including the third breath?"],
      transfer: ["Try a lighter quality such as joy. Where does the feeling return across three breaths?","I feel a flicker of joy as I breathe in.","It comes forward on the first and third inhales. I miss the middle breath.","I means clearer on the inhale. I, ?, I leaves the middle open, so I need another observation before describing a regular rhythm."],
      skill: "One rise and fall gives you a change. Hexagon asks whether it recurs. Check the same part of each breath before calling anything a rhythm.",
      walk: [
        "A returning glow",
        "Follow any fondness you feel in the heart through three ordinary breaths.",
        ["Choose a small detail of fondness, such as a soft glow.","Look for it near the end of each exhale. Leave a gap if you lose it.","I find the glow on the first and third exhale. I am unsure about the second."],
        ["Check for fondness once on the inhale and once on the exhale.","Repeat for two more breaths. Does the clearer moment keep returning in the same place?","It is clearer on the first two exhales. On the third breath it stays equally clear throughout."],
        ["Use I for clearer on inhale, E for clearer on exhale and = for equally clear.","After two breaths, predict the third result. Compare it with what comes.","I recorded E, E, so I expected E again. I got = instead. The first two repetitions suggested a rhythm that did not hold on the third."]
      ],
      diagnose: ["A tapping finger","You notice five finger taps in three breaths. You feel one swell of tenderness. What repeated?","My tenderness rose five times with the tapping.","Count the rises you actually felt. You noticed tenderness once.","The tapping repeated. To compare rhythms you would need to catch the feeling returning on several taps too.","T means observed taps and S observed swells of tenderness. T = 5, S = 1. Test for a link by noting which taps coincide with a swell."],
      apply: ["As a smile settles","After a spontaneous smile, follow the heart feeling through three breaths. Does a pulse repeat?","I notice one distinct swell near the start, then quiet.","The first inhale has a swell. The next two feel steady, though affection remains.","S means a distinct swell and Q a steady feeling. I record S,Q,Q. That gives no regular spacing yet. I wait for another swell."]
    },
    "heptagon": {
      focus: "Distinguish spreading from moving",
      setup: "Begin where affection feels warmest in your chest. Keep that spot in awareness as you include your shoulders.",
      beginner: ["Follow any change in where you feel the warmth. Stay with the starting spot if it remains still.","I feel warmth in my chest. A moment later I notice it near my shoulders too.","Where can you find the feeling now?"],
      intermediate: ["When you notice a new area, revisit the first one. Check whether the feeling is present in both.","My chest stays warm as my shoulders join in. The feeling seems to spread.","How would your description change if you could feel only the shoulders?"],
      advanced: ["Mark each place where you can still find the feeling. Distinguish a wider area from a change of location.","C is chest and S is shoulders. I get C → C + S, where + means both at once. C → S alone would suggest a shift.","Can you verify both places together, or did you lose track of C?"],
      transfer: ["Suppose you notice warmth in your arms after first feeling it in your chest. Can you locate it now?","I notice my arms feeling warm.","My arms are clear. I cannot tell whether the warmth in my chest remains.","C means chest and A means arms. I write C → A + C? and leave the distinction between spread and shift open."],
      skill: "To distinguish spreading from a change of location, revisit the original spot when a new spot comes into view. A missed check leaves both explanations open.",
      walk: [
        "Across the ribs",
        "If care has a soft, warm quality for you, notice the area it seems to occupy as you breathe.",
        ["Find one spot in your chest where you sense softness.","If you also notice it around the ribs, check back at the first spot.","I find it near my ribs and can still feel the first patch in my chest."],
        ["Notice the extent of the soft feeling on the inhale.","On the exhale check both the old and new boundaries. Is more of the area involved?","The first patch remains and I can trace softness from it out to my ribs. It seems to have widened."],
        ["Use C for softness in the centre and R for softness over the ribs.","Predict what a complete shift away from the centre would leave. Compare that with both sites now.","A complete shift would leave R alone. I go from C to {C,R}. That fits a wider area. I check the space between before calling it continuous."]
      ],
      diagnose: ["A second patch","A soft glow is clear at the chest and later clear at the elbows. You skip the chest check. What moved?","The glow definitely left my chest and travelled to my elbows.","Check the chest again. You know where you noticed the glow most recently.","The elbow report fits either a wider glow or a change of place. The missing chest observation separates those possibilities.","Let C and E mark glow in chest and elbows. The later reading is (C unknown, E yes). Both {C,E} and {E} fit. Revisit C."],
      apply: ["Front and back","Stay with any tenderness as your shoulder blades settle. Where can you still find softness?","I can feel softness across my back. The chest patch has faded.","At first I find it only in front. Later I can locate it only behind. I missed what happened between.","F means front and B means back. F then B leaves the route open. On a repeat I check midway for {F,B} to see whether the areas overlap in time."]
    },
    "octagon": {
      focus: "Trace the direction of change",
      setup: "With love in awareness, follow the path of any warmth between the chest and throat. Stillness is possible too.",
      beginner: ["Find the first place you feel warmth and the next, if there is one. Return your attention to the heart.","I feel warmth in my chest, then near my throat.","Did you feel a direction, a single spot or both places at once?"],
      intermediate: ["Separate the route the feeling seems to take from the route you choose for your attention.","Warmth seems to move up towards my throat. I turn back to my chest while the warmth is still at my throat.","What moved on the return, your attention, the feeling or both?"],
      advanced: ["Sketch one path for attention and one for warmth. Check if either path retraces the other.","C is chest and T is throat. Warmth follows C → T → T while attention follows C → T → C. Only attention returns.","Would adding an arrow from T back to C for warmth fit what you actually felt?"],
      transfer: ["Follow any shift of warmth from your heart towards your hands. Turn your attention back to the heart.","I sense warmth near my hands and then in my chest again.","This time the feeling and my attention both seem to return along the same path.","I use C for chest and H for hands. Both paths read C → H → C, although I cannot tell which led."],
      skill: "Name the start, path and end of any movement. Track the direction of attention separately from the direction you actually feel.",
      walk: [
        "A rising lift",
        "As you invite love into awareness, notice whether a lift or softening begins anywhere in the chest. Stillness is possible too.",
        ["Locate the first sign of a lift if one comes.","As you breathe out, follow it only as far as you can feel it.","It starts low in my chest and rises to my collarbones. I lose it there."],
        ["Follow the lift once, noting each place you recognise.","Bring attention back down to the heart. Does the lift return by the same route?","The lift goes up past my breastbone. I look down again but find no downward sweep."],
        ["Use arrows for felt travel and a dotted line for the route you deliberately search.","Trace the first movement, then look back along it. Which line can you draw twice?","I have chest → collarbones, then collarbones ⋯ chest. I would need to feel a downward movement to replace those dots with an arrow."]
      ],
      diagnose: ["The sideways sweep","You check left, centre, then right across the chest. The feeling stays even. Which way did it flow?","It flowed right because I looked right last.","You moved your attention rightward. The feeling seemed even.","A deliberate sweep has a direction even when the sensation stays steady. Rest at the centre and see whether anything passes through.","A means attention and F felt movement. A goes left to right, F is undetected. Reverse A to check whether you simply report the order of the search."],
      apply: ["Two directions","As your ribs lift on an easy inhale, what direction, if any, do you sense within the heart feeling?","The ribs rise. In my chest I sense a slow settling downwards.","The ribs move upwards while the feeling settles lower. They seem to go opposite ways.","R and F trace ribs and feeling. R ↑, F ↓. I check the exhale to see whether their directions remain opposed."]
    },
    "prism": {
      focus: "Hold two felt tones together",
      setup: "Include the affection in your chest and the sensation in your stomach in a single moment of awareness.",
      beginner: ["Give each sensation a tone such as pleasant, uneasy, mixed or neutral. Let both remain.","I feel gentle affection in my chest and an uneasy flutter lower down.","Can you sense both without needing to settle on one mood?"],
      intermediate: ["Follow the two tones across the breath. Check whether a shift in one changes the other.","The flutter settles towards neutral as I breathe out. The pleasant feeling in my chest stays.","Which part changed your impression of the whole feeling?"],
      advanced: ["Make a two-place record with chest first and stomach second. Update only the tone that changes.","I use + for pleasant, − for uneasy and 0 for neutral. My pair changes from (+, −) to (+, 0), so the second tone accounts for the shift.","Could one overall score show which tone changed? Try reconstructing the pair."],
      transfer: ["Keep love in awareness as you notice the tone in your chest and around your eyes.","My chest feels tender and pleasant. My eyes sting a little.","The stinging stays much the same while the tenderness becomes bittersweet.","I record chest then eyes. (pleasant, uneasy) → (mixed, uneasy) keeps the new mixed feeling distinct from a neutral one."],
      skill: "Hold two aspects of the same moment together. Give the heart feeling and another bodily sensation their own tone, whether pleasant, uncomfortable, neutral or mixed.",
      walk: [
        "Care alongside fatigue",
        "You may feel care towards yourself while your legs feel tired. Include the tone of each in one moment.",
        ["Notice the felt tone of care in your chest.","Include your legs in the same breath. How does it feel to rest them?","I like the feeling of tenderness. The heaviness in my legs is uncomfortable. I can sense both."],
        ["Notice what feels welcome and what feels difficult.","Let your legs settle comfortably. Check the heart and legs again.","The heavy feeling eases. The tenderness stays pleasant before and after the change."],
        ["Give chest and legs separate signs. Use + for pleasant, − for uncomfortable and 0 for neutral.","Predict which sign might change as you settle. Recheck both.","In chest, leg order I go from (+,−) to (+,0). My prediction holds for the legs. The chest stays pleasant."]
      ],
      diagnose: ["The tickle","You feel pleasant affection and an irritating tickle at the neck in the same moment. How can you report both?","The tickle cancels the affection, so I felt nothing.","Both affection and the tickle are present. Name each in its own place.","An uncomfortable neck and a pleasant heart feeling can coexist. Combining them into one rating loses the contrast.","With + for pleasant and − for uncomfortable, (+,−) preserves both tones. Calling it (0,0) would wrongly predict two neutral reports."],
      apply: ["The weight of eyelids","Stay with the heart feeling and include the sensation around your eyes. Which tones can you distinguish?","I enjoy the softness in my chest. My eyelids feel neutral.","My enjoyment stays steady. The heaviness of my eyelids changes from neutral to restful.","P marks pleasant care and E the tone around my eyes. P stays while E changes from neutral to pleasant. I check P again when my eyes open."]
    },
    "cube": {
      focus: "Separate impulse from choice",
      setup: "Rest with a feeling of care and attend to any wish to move your hands.",
      beginner: ["Notice the first wish to respond. Give it a moment before deciding what to do.","I want to put a hand over my chest. I feel my fingers stirring.","What did you want to do first?"],
      intermediate: ["Compare that first wish with your eventual choice. Check whether care is still present during the pause.","I want to reach towards my chest, yet I choose to let my hands rest. I still feel the same care.","Could the same feeling support more than one response?"],
      advanced: ["Give the feeling, impulse and choice separate places in a sequence. Try another possible ending.","C means care, R reaching and S staying still. I trace C → urge R → choose S. Choosing R could also begin with C.","Which step did you experience and which ending did you imagine?"],
      transfer: ["Notice the first movement you feel drawn to as affection brightens. What do you choose?","I feel a wish to smile.","I want to smile and I choose to smile. They agree even though I can feel a pause between them.","U is urge and D is decision. U(smile) → D(smile) records agreement here. A decision to stay still would have left the first urge intact."],
      skill: "Observe the feeling, the first impulse and the choice that follows. Leave a small pause between noticing what you want to do and deciding whether to do it.",
      walk: [
        "A hand to the heart",
        "As tenderness arises, you may notice an inclination to bring a hand to your chest. Allow any response to be optional.",
        ["Find the feeling of care first.","Notice any wish to move. Give yourself time to choose.","I want to touch my chest. My fingers lift a little and I decide to let my hand rest again."],
        ["Recall the first gesture care inclines you towards.","Compare that impulse with what you actually choose after the pause.","I want to soothe myself with touch. I choose instead to rest my arm. The intention stays while the gesture changes."],
        ["Mark U for an urge to touch the chest, T for touching and R for resting the hand elsewhere.","Test whether U always leads to T. Check the first choice after the urge.","I find U followed by R. The urge was real even though I rested my hand. One pause rules out “always touch”."]
      ],
      diagnose: ["Before a stretch","Feeling kindly towards your tired body, you think about stretching and choose to wait. Your posture is unchanged. Which action happened?","I stretched because I felt ready to move.","You felt ready and waited. The stretch is still a possibility.","Readiness concerns what you wanted to do. Check your actual movement separately.","R means ready, S means stretched. R = 1 and S = 0 for this moment. Readiness alone is a poor test of movement."],
      apply: ["Eyes opening","With care in awareness, notice any impulse to open your eyes wider or let them rest. What comes before the choice?","I feel a slight pull to close my eyes.","My first impulse is to close them. I choose to soften my gaze instead. Both seem restful.","C means wanting to close my eyes and G softening my gaze. I observe C then G. Next time I check whether the same impulse leads to the same choice."]
    },
    "dodecahedron": {
      focus: "Find agreement and tension",
      setup: "As you sit with a feeling of care, notice whether your posture, thoughts and impulses seem to point in the same direction.",
      beginner: ["Notice how the different parts of the moment sit together. Find one part that catches your attention.","I want to stay with the feeling. I think, “Take your time,” yet my foot is tapping.","Which part of your body asks for another look?"],
      intermediate: ["Check the thought and impulse against the care you feel. Revisit the part that seems out of step.","My thought and wish to stay fit together. I notice the tapping continues even as I settle into the feeling.","Did the tapping mean you wanted to leave, or is that still uncertain?"],
      advanced: ["Group the parts that support one intention. Keep a separate mark for any signal whose meaning you cannot establish.","I use S for staying. Thought and choice both point to S, but tapping → leave? remains open because I still choose S while tapping.","What extra observation would help you decide what the tapping means?"],
      transfer: ["Notice a wish to give the feeling more time alongside an impulse to put it into words.","My shoulders ease. I notice an urge to speak.","I think, “Give it time,” and choose to wait even as the urge to speak remains.","W means wait and S means speak. Thought = choice = W while urge = S. If the urge fades, I need to update only that part."],
      skill: "Check several parts of the experience against one intention. Look for the exact point of disagreement. A different pace can coexist with the same purpose.",
      walk: [
        "Permission to rest",
        "While attending to care in the heart, let yourself consider the intention to rest. Include your posture, thoughts and impulse to move.",
        ["Notice whether the wish to rest feels kind.","Check the words in your mind and the position of your shoulders.","I think “There is time” while my shoulders brace to get up. I can spot the conflict."],
        ["Compare the invitation in your thought with the direction of your first movement.","Give the shoulders an easy breath. Check whether the urge to rise is still there.","My thought favours rest. My shoulders settle before the urge to get up fades."],
        ["For thought, shoulders and urge, mark + if it supports resting and − if it favours getting up.","Check all three again as your shoulders settle. Did they come into agreement?","I get (+,−,−) then (+,+,−). The urge still points the other way. I check it again before saying I am fully settled."]
      ],
      diagnose: ["Quiet on the surface","You want to stay quietly with love. You sit still but keep mentally rehearsing your next task. What agrees?","My still posture means every part of me has settled.","Notice the rehearsal too. Your thoughts are busy.","Posture supports quiet. The thought pulls attention ahead. Stillness in one part can hide activity in another.","Let P, I and T be posture, intention and thought. In support of quiet I find {P,I}. T would have to join them for all three to agree."],
      apply: ["Letting go of effort","You wish to stay with tenderness lightly. Check your brow, inner speech and urge to concentrate.","I want to take it gently, yet my brow is tight.","My words and intention favour ease. Releasing my brow brings the body closer to that intention.","I count how many of brow, words and impulse support ease. My count rises from two to three. I check again when concentration returns."]
    },
    "icosahedron": {
      focus: "Explore more than one meaning",
      setup: "Rest with a tender ache, if you notice one alongside love. Let a possible meaning arise.",
      beginner: ["Find the raw feeling first. Notice the first meaning you give it.","I feel a soft ache. The words “I long for closeness” come to mind.","Can you return to the ache after noticing the words?"],
      intermediate: ["Let another reading of the ache come to mind. Compare what happens to the feeling under each reading.","When I think of longing, the ache feels sharp. When I think of gratitude, it softens.","Which detail of the feeling stayed recognisable through both readings?"],
      advanced: ["Hold the sensation as a common starting point. Mark two possible readings and test whether either is uniquely supported.","A is the ache. I can read A as longing or gratitude. A remains with both, so A alone cannot tell me which reading fits best.","Reverse the order of the readings. Does the same one still feel softer?"],
      transfer: ["A feeling of warmth accompanies a lift in your chest. What could that warmth mean to you?","I notice warmth and think of pride.","Calling it pride draws my attention to the lift. Calling it affection brings out a softness. Both feel warm.","W means warmth. Pride → W and affection → W both fit my experience, so W leaves both interpretations available."],
      skill: "Start with the sensation before naming its meaning. Try two interpretations on the same detail and see what extra evidence would help distinguish them.",
      walk: [
        "A catch in the breath",
        "As you make room for care, a brief catch in the breath may occur. Consider two ways you might understand it.",
        ["Locate the catch if you notice one.","Listen for the first meaning you give it. Describe sensation and meaning separately.","I feel a brief hesitation. I take it as a sign of tenderness. I can say which part I sensed directly."],
        ["Stay with the feeling as you consider tenderness.","Consider effort too. What in the rest of your body supports each reading?","A warm sense of care fits tenderness. A tight brow suggests effort. The catch could go with either."],
        ["Let C mean catch, T tenderness and E effort. Ask whether C by itself singles out T.","Let any effort settle. Check which of the three you still recognise.","I had {C,T,E} and now find T alone. Tenderness can remain without the catch. Its original cause is still open."]
      ],
      diagnose: ["Relief and kindness","You feel a warm rush as tension in your jaw eases. You notice both kindness and relief. Which meaning does warmth prove?","The warmth proves it could only be kindness.","You noticed relief too. Hold both words lightly and return to the warmth.","Kindness fits the wish to be gentle. Relief fits the release of tension. The warmth alone cannot choose between them.","W stands for warmth. Kindness with W and relief with W both fit. Look for W during a release without obvious kindness to test the claim."],
      apply: ["A gentle heaviness","You notice heaviness as you rest with affection. What could the heaviness mean?","I feel weight across my chest and think of settling.","My quiet thoughts fit settling. My drooping eyelids also suggest tiredness.","H means heaviness. I check H when I feel rested and again when sleepy. If it occurs in both, H alone cannot tell them apart."]
    },
    "geodesic": {
      focus: "Separate evidence from expectation",
      setup: "As love comes into focus, notice whether the feeling in the centre of your chest has a clear edge.",
      beginner: ["Find the clearest detail. Let any indistinct area remain uncertain.","I feel warmth at the centre. I cannot tell how far it reaches.","Can you name one thing you can feel directly?"],
      intermediate: ["Compare what you can sense with what you expected to feel. Check the edge again before describing a change.","I expected warmth across my shoulders. When I check, only the centre is clear.","Where does your observation end and your expectation begin?"],
      advanced: ["Use separate marks for a direct impression and an open question. Revise one mark after a fresh observation.","A tick means clear and ? means uncertain. I start with centre ✓, shoulders ?. On the next breath I can say left shoulder ✓ while right shoulder stays ?.","What would be lost if you treated every question mark as absence?"],
      transfer: ["Suppose you expect to feel tenderness, but the first clear sensation is pressure. What can you say for sure?","I feel a light pressure. I am unsure about tenderness.","The pressure stays clear while the tenderness I expected is hard to identify.","I use ✓ for felt and ? for unresolved. Pressure ✓ and tenderness ? leaves room to check tenderness separately on another breath."],
      skill: "Divide a confident description into smaller claims. Check each one directly. You can be certain a feeling occurred and uncertain about its timing, extent or name.",
      walk: [
        "When did it begin?",
        "You notice a glow of affection somewhere around the turn of an easy breath. How precisely can you locate its beginning?",
        ["Find any glow you can feel now in the heart area.","Ask whether you also remember exactly when it began.","I can find a glow now. I cannot tell which half of the breath it began on."],
        ["Separate what you feel from what you remember about the timing.","On the next breath, attend just before the turn as well as just after.","I was sure about the glow and hazy about its start. This time I feel it before the turn as well as after."],
        ["Mark G for a clear glow and ? for an unchecked moment. Sample before, at and after the turn.","Test whether a glow is detectable only once the exhale begins.","My first pass gives ?,G,G. Next I get G,G,G. I can find the glow before the exhale. The original start remains uncertain."]
      ],
      diagnose: ["A familiar release","A loose jaw often accompanies affection for you. Today you notice the release but cannot tell whether affection arose. What can you record?","I know affection was absent because I could not decide.","You recognised the release. Keep the feeling uncertain.","Failing to distinguish affection differs from checking carefully and finding it absent. Revisit the heart area once without needing an answer.","Use 1 for sensed, 0 for checked and absent, ? for unclear. Release is 1 and affection is ?. Substituting 0 would treat uncertainty as evidence."],
      apply: ["An elusive name","After a gentle exhale, how precisely can you describe what you feel in the heart area?","I notice some softness. I am unsure what to call it.","I can locate softness near the centre of my chest more easily than I can decide between relief and fondness.","S marks softness and F fondness. I have S and F unknown. I check whether the word “fondness” still fits after the relief settles."]
    },
    "sphere": {
      focus: "Return from heart to whole",
      setup: "Begin with a little care in the heart area. Include your posture and thoughts as you consider how to respond to an inner conflict.",
      beginner: ["Let your attention widen to your face, posture, thoughts and wishes. Return to the heart once.","I feel care, a tight face and the wish to explain myself. I come back to the warmth in my chest.","What part of the wider experience is easiest to notice on your return?"],
      intermediate: ["Compare your whole experience before and after returning to the heart. Follow what changes first and what lingers.","My face softens first. The wish to explain stays a little longer, then I feel ready to listen.","Which part would you have missed by checking only your chest?"],
      advanced: ["Make a short record of the whole response at three moments. Test whether a single bodily change predicts your next choice.","I track (face, wish) around the return to care. (tight, explain) → (soft, explain) → (soft, listen). A soft face alone leaves two possible wishes.","Revisit the experience through your posture. Can you recover the same sequence or only part of it?"],
      transfer: ["During a moment of quiet affection, return to the heart and then include your resting hands and your intention.","I feel quiet affection, heavy hands and a wish to stay.","My hands relax further, but my thought and wish to stay are unchanged.","I track (hands, wish). (heavy, stay) → (relaxed, stay) shows that my intention survived the change in sensation."],
      skill: "Move from the heart to the whole experience and back. Carry one detail through the return, then see how posture, thought and the response available to you fit together.",
      walk: [
        "A restless moment",
        "As you attend to any love in the heart, allow a restless feeling to be part of your experience.",
        ["Find care in the heart if you can. Widen to include your stance and thoughts.","Return to the heart and widen once more. Which response comes to mind?","I sense care, find myself leaning forward and think “Move.” When I widen again I also feel able to settle back."],
        ["On the first wide view, notice your posture, intention and impulse.","Revisit the heart, then see which parts of the whole experience have changed.","The care stays. My shoulders settle and the urge to get up gives way to a wish to shift my weight."],
        ["Use C for care, R for wanting to rise and S for wanting to shift position. Record the whole experience before and after returning to the heart.","Test whether keeping C requires the same response. Check your posture for evidence.","I move from {C,R} with my body leaning forward to {C,S} as I settle to one side. Care remains compatible with either response."]
      ],
      diagnose: ["A partial easing","You return to the heart and feel calmer. Your shoulders remain raised and your thoughts still race ahead. What has settled?","Everything in me is calm now.","Name the calm near the heart and the raised shoulders together.","One area has settled. The posture and pace of thought still differ from it. Include them on the next wide view.","Mark calm as 1 and unsettled as 0 for heart, shoulders and thoughts. (1,0,0) fails the proposed whole pattern (1,1,1)."],
      apply: ["An impatient thought","When you notice self-criticism, visit the heart, widen, return and widen again. What responses are available?","I hear the thought “Too slow.” I feel a wish to give myself time.","The impatient thought remains. My grip eases and I feel able to let the next breath unfold naturally.","I means impatience and K a kind response. I find I and K together. That challenges my guess that impatience must disappear before I can be kind."]
    }
  };
  if (typeof module === "object" && module.exports) module.exports = lessons;
  else (root.FormShapeLessons ||= Object.create(null)).heart = lessons;
})(globalThis);
