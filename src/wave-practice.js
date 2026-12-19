/* The example reader and the timed exercise share the same situation and link order. */
(function(root){
  'use strict';
  const safe = value => String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const modes = {
    Intuitive:'Read each link in words.',
    Symbolic:'Read each link in shorthand. Open “Read aloud” to check it.',
    Integrated:'See the shorthand and its meaning side by side.'
  };
  const steps=['Notice','Hold together','Change','Trace back','Compress','Reopen'];
  const button=(attr,label,css='')=>`<button type="button" ${attr} class="${css}">${safe(label)}</button>`;
  const num=n=>String(n).padStart(2,'0');
  const levels={
    beginner:{
      name:'Beginner', inhale:'Let an image, sound or feeling come to you.',
      seed:'Notice a connection and keep it in mind.',
      compare:'Notice a connection now. How is it like the earlier one? What differs?',
      sample:'Feel the warmth behind a wall. A bell sounds. Now feel warmth beneath fur. On the third exhale you notice that both coverings slow heat loss. The wall stays with the house. The coat moves with the dog.'
    },
    intermediate:{
      name:'Intermediate', inhale:'Find how the parts of this moment relate.',
      seed:'Keep the link and its direction in mind.',
      compare:'Hold the new link and recall the earlier one. Which roles stay the same, change or reverse?',
      sample:'First inhale, thicker wall insulation slows heat loss. Second, the fading sound of a bell draws your attention away. Third, thicker fur slows heat loss. Compare the two coverings on the third exhale. Thickness plays the same role in each, although one covering is built and the other grows.'
    },
    advanced:{
      name:'Advanced', inhale:'Express the present links in symbols. Hold their meanings together.',
      seed:'Keep the expression and its meaning in mind.',
      compare:'Hold both expressions. Form an equation or symbol for what connects them.',
      sample:'Let H and F be the thicknesses of house insulation and fur. L is heat lost in the same time, other conditions fixed in each scene. Breath 1 gives X = (H↑ ⇒ L↓). On breath 2, a bell fades over time, t↑ ⇒ volume↓. Breath 3 gives Y = (F↑ ⇒ L↓). As you exhale, keep X and Y together. Imagine Y = T(X), where T replaces H with F and preserves the direction of change. The losses can differ in size. Test whether T still works on a new scene.'
    }
  };
  const breaths=n=>n+' breath'+(n===1?'':'s');
  const isActive=s=>s.status==='running'||s.status==='paused';
  function returnCue(level,n,s,pacing){
    const lesson=levels[level];
    if(!isActive(s))return `${n}-back · Remember what appears on the first ${n===1?'breath':breaths(n)}. On exhale ${n+1}, compare with breath 1.`;
    if(pacing==='natural')return `Inhale · ${lesson.inhale} Exhale · ${lesson.seed} From breath ${n+1}, go back ${breaths(n)}. ${lesson.compare}`;
    const t=s.breathCycleIndex+1;
    if(s.breathPhase==='inhale')return `Breath ${t} · Inhale · ${lesson.inhale}`;
    if(t<=n)return `Breath ${t} · Exhale · ${lesson.seed} First comparison on breath ${n+1}.`;
    return `Exhale · Compare breath ${t} with breath ${t-n}. ${lesson.compare}`;
  }

  // One present scene per breath. The shape supplies its structure. The lag
  // selects the earlier scene independently of the number of links.
  const shapes={
    circle:'One connection between two things.',
    'half-circle':'Two independent connections between the same two things.',
    triangle:'Three parts, each linked to both others.',
    square:'Two paths with the same start and end.',
    pentagon:'One fixed part seen against its two neighbours, with a path connecting them around the far side.',
    hexagon:'A middle part that passes a change along a six-link loop.',
    heptagon:'One detail held still as its six surrounding parts give it meaning.',
    octagon:'Two tracks with their beginnings and ends aligned. Trace both in the same direction.',
    prism:'Two triangles joined by three corresponding roles.',
    cube:'Two four-part cycles aligned by four pairs of roles.',
    dodecahedron:'A shared boundary and the two pentagons it affects.',
    icosahedron:'One edge seen along its ends and across its two faces.',
    geodesic:'A new midpoint that reveals what two end samples hid.',
    sphere:'A rule for the whole mesh, tested one local patch at a time.'
  };
  function guide(level,stage){
    const lesson=levels[level];
    return `<ol class="wp-guide">
      <li><h3>Stage 1. Establish your baseline</h3>
        <p>Let your own stream unfold. A word, feeling, memory or sound can be enough. If nothing comes readily, imagine a familiar place and wait for one detail to catch your attention.</p></li>
      <li><h3>Stage 2. Notice patterns in the stream</h3>
        <p><strong>${lesson.name} · ${safe(stage.name)}</strong> ${safe(shapes[stage.id])} Use what appears in your own stream. For a demonstration, select <strong>5 interactive Wave examples</strong>, choose a situation and predict the change. Reveal the answer to see how to compare two breaths.</p>
        <p><strong>Inhale.</strong> ${lesson.inhale} <strong>Exhale.</strong> ${lesson.seed} Once you have an earlier breath at the chosen distance, bring that one back too. ${lesson.compare}</p>
        ${level==='advanced'?'<p>Invent your own notation. Let X stand for the earlier structure and Y for the current one. Name the operation that takes X to Y. Try a substitution, a reversal, a change in scale or an equation. Mark any missing information with ?. Reopen both expressions to check your rule.</p><p>As you exhale, keep the earlier and current patterns together while you form the comparison. You can compare those comparisons too. If one pair doubles and another halves, their rules are inverses. In your own shorthand, twice then half gives (2x) ÷ 2 = x.</p>':''}</li>
      <li><h3>Stage 3. Bring in the breath</h3>
        <p><strong>Wave N-back</strong> counts a full inhale and exhale as one breath. At 1-back, compare breath 2 with 1, then 3 with 2. At 2-back, remember the first two scenes. Compare 3 with 1, then 4 with 2. Each intervening breath will get its turn. Compare the relationships even when the objects differ.</p>
        <p><strong>A 2-back example.</strong> ${lesson.sample}</p>
        ${level==='advanced'?`<details class="wp-across"><summary>Compare two N-back distances at once</summary>
          <p>On a new run, imagine three changes. More sunlight, less water left. More rain, more water collected. A wider drain, less water left. Keep the starting amounts and observation times fixed for each comparison.</p>
          <p>Invent a sign for each link. Use +1 when both quantities rise together and −1 when the second falls as the first rises. Your three signs are <strong>s₁ = −1, s₂ = +1, s₃ = −1</strong>.</p>
          <p>On the third exhale, hold the 2-back comparison alongside the 1-back comparison. Multiply the two signs in each pair. Call the result C(n) for a return of n breaths.</p>
          <p><strong>C(2) = s₃ × s₁ = +1</strong> · Sun and drain share a direction.<br>
          <strong>C(1) = s₃ × s₂ = −1</strong> · Drain and rain go opposite ways.</p>
          <p>Now express how those comparisons relate. <strong>C(2) = −C(1)</strong> for these three breaths. Can you change the middle scene so they agree? Try your own notation for what changed. Keep following the selected distance on the guide.</p>
        </details>`:''}
        <p>Tap <strong>Start</strong>. Follow the expanding and contracting guide, or use the bell with eyes closed. Pausing preserves your place. Choosing the paced guide again or changing its timing restarts the breath count at 1. With <strong>My own rhythm</strong>, count your breaths silently. If you lose an earlier link, let it pass and keep the current one.</p></li>
      <li><h3>Stage 4. Build your reasoning through the shapes</h3>
        <p>Learn the structure over several breaths. Hold the links you can, change one part and follow the effects. Could another change have produced the same result? Give a group of links a short name, then reconstruct it. Try what you discovered in a different scene.</p>
        <p><strong>Practise this situation</strong> puts an example on the numbered controls. The six study steps move only when you choose. They never advance the breath count. On larger shapes a group of ten is a page of links. Start with a small patch. <strong>Return to my own stream</strong> restores the reference illustration.</p>
        <p>Work from Circle through Sphere at this level. Move on when you can hold and compare the pattern with ease. You can change how the examples are displayed without changing the exercise.</p></li>
      <li><h3>Stage 5. Add the method of loci</h3>
        <p>To give a link a remembered place, try <strong>Oscillatory Psiduction</strong>. Place the house at a gate and the dog by a bench. Use the route to bring their relationships back. Written returns count saved entries separately from breaths.</p></li>
      </ol>`;
  }
  // Each row pairs the scene and its variation in wave-models. The final two
  // expressions describe the relation between two readings of the same roles.
  const readings={
    circle:[
      ['More sun, less water left.','Less sun, more water left.','The ordering flips for both puddles. More sun still goes with less water.','(↑, ↓)','(↓, ↑)','Y = reverse both arrows in X'],
      ['20 m, 0.12 s.','10 m, 0.06 s.','Halving the distance halves the wait. The delay per metre holds.','(20, 0.12)','(10, 0.06)','Y = X ÷ 2'],
      ['The ticket hides some moonlight.','The ticket hides none.','Their overlap vanishes. Let a be the fraction of the crescent covered at first.','a','0','Y < X'],
      ['Citrus brings back the door.','The door brings back no scent.','One direction works. The reverse has yet to appear.','A → B','B ↛ A','X does not imply B → A'],
      ['11 turns, two songs.','12 turns, three songs.','A single extra turn crosses a threshold. A song comes every fourth turn.','(11, 2)','(12, 3)','Y − X = (1, 1) at this threshold']
    ],
    'half-circle':[
      ['Horn first and softer.','Horn first and louder.','Order holds while loudness reverses. Compare start time and volume in that order.','(<, <)','(<, >)','Y = flip the second comparison in X'],
      ['The globe holds the glowing insect.','It still holds the dark insect.','Containment holds. Illumination stops.','(1, 1)','(1, 0)','Y − X = (0, −1)'],
      ['Right angle, gold above.','Right angle, red above.','Keep the angle, swap the upper thread.','(90°, A)','(90°, B)','Y = swap A and B in X'],
      ['Jade leads by 6 m and is 2 m/s slower.','Jade trails by 2 m and is still 2 m/s slower.','Speed difference holds. In four seconds the lead changes by eight metres.','(6, −2)','(−2, −2)','Y − X = (−8, 0)'],
      ['The portrait shows its owner.','The portrait shows its former owner.','The likeness survives the gift. Ownership changes.','(1, 1)','(1, 0)','Y − X = (0, −1)']
    ],
    triangle:[
      ['Starlight reaches her by reflection and directly.','Only the reflected path reaches her.','Both links through the lake work. The direct view closes. Read AB, BC, CA in order.','(1, 1, 1)','(1, 1, 0)','Y − X = (0, 0, −1)'],
      ['A pull rings the bell and alerts the watching baker.','The baker sees the pull but hears nothing.','Only the middle link breaks. Read pull, alert, sight.','(1, 1, 1)','(1, 0, 1)','Y − X = (0, −1, 0)'],
      ['All three keep sixty beats per minute.','All three keep one hundred and twenty.','Their rates double together. The dancer still faces the singer.','(60, 60, 60)','(120, 120, 120)','Y = 2X'],
      ['Lamp distance d, shadow width w.','Half the distance, twice the width.','Distance times width holds as both change.','(d, w)','(d/2, 2w)','(d/2) × 2w = d × w'],
      ['Card cues tune, tune evokes aunt, aunt signed card.','The same memory returns. The signature is missing.','Two links hold. The third is unknown. Read the three links in order.','(1, 1, 1)','(1, 1, ?)','Y₁ = X₁, Y₂ = X₂, Y₃ = ?']
    ],
    square:[
      ['The warning arrives by light and radio.','Only radio reaches the crew.','The first route fails. The message still arrives.','(1, 1)','(0, 1)','Y − X = (−1, 0)'],
      ['East adds 3 and west adds 2 litres per minute.','East adds 1.5 and west still adds 2.','Only the east contribution halves. The combined rate falls by 1.5.','(3, 2)','(1.5, 2)','sum(Y) − sum(X) = −1.5'],
      ['Hear a voice now and again after 300 ms.','Hear one voice after 500 ms.','The immediate route vanishes and the surviving wait grows.','(0, 300)','(mute, 500)','Y₂ − X₂ = 200 ms'],
      ['Both melody and fox bring back winter.','Only the fox still works from this box.','One route survives. The missing melody could still work elsewhere.','(1, 1)','(0, 1)','Y − X = (−1, 0)'],
      ['Both hands begin at twelve.','The fast hand is back at twelve. The slow one points to three.','Both turn for the same time. The fast hand covers sixty times as many turns.','(0, 0)','(15, ¼)','Y₁ − X₁ = 60 × (Y₂ − X₂)']
    ],
    pentagon:[
      ['Bell below kite, vane above it.','Bell and vane both below the kite.','Only the vane crosses the fixed kite. Compare heights in metres, bell to vane.','(18, 24, 30)','(18, 24, 21)','Y − X = (0, 0, −9)'],
      ['Your tone lies between the bowls.','Your tone lies below both.','The blue note moves past the fixed tone. Read blue, held tone, gold in Hz.','(330, 440, 550)','(495, 440, 550)','Y − X = (165, 0, 0)'],
      ['Midnight lies between departures.','Midnight precedes both departures.','Only silver moves. Read minutes from midnight for silver, parcel and blue.','(−2, 0, 3)','(2, 0, 3)','Y − X = (4, 0, 0)'],
      ['One beam above, one below.','Both beams above the diver.','The beams move equally. Only amber passes the diver. Read depths in cm, blue to amber.','(8, 12, 15)','(4, 12, 11)','Y − X = (−4, 0, −4)'],
      ['Fox between reed and moon.','Fox nearer the lamp than both.','The two sliders move equally in opposite directions. Read reed, fox and moon in metres.','(1, 2, 4)','(2.2, 2, 2.8)','Y − X = (1.2, 0, −1.2)']
    ],
    hexagon:[
      ['Rising heat raises the reading and narrows the blind.','Heat can rise while the sensor and blind stay still.','A frozen sensor cuts the response. Compare the sensor reading and the opening as air warms above the set point. A dash means no change.','(↑, ↓)','(—, —)','Y = suppress both changes in X'],
      ['Imagine a completed delivery and a signed reply.','The letter is still on the sled. No reply yet.','The delay reaches both stages. Waiting leaves the final outcome open.','(1, 1)','(0, 0)','Y − X = (−1, −1) so far'],
      ['Lamp at full power, wall bright.','Same power, dimmer wall.','A darker filter still lowers the reading even when the controller asks for more. Read power and wall brightness.','(P, b)','(P, c)','Y₁ = X₁, Y₂ < X₂'],
      ['Return flow equals drainage.','After the jam, only drainage remains.','The pool changes from steady to falling. Assume a fixed drain rate d. Net flow equals return minus drainage.','(d, d)','(0, d)','net(Y) − net(X) = −d'],
      ['Hand down lifts the nose.','Hand down lowers the nose.','The hand repeats its movement. The lever now transmits the opposite result.','(↓, ↑)','(↓, ↓)','Y = reverse the second arrow in X']
    ],
    heptagon:[
      ['White begins a run.','The same white ends a run.','Swap the outer tiles. The middle stays white while its role reverses.','(blue, white, white)','(white, white, blue)','Y = reverse(X)'],
      ['One knock opens the curtain.','One knock closes it.','The cue stays the same. Its timing in the scene reverses the response.','(knock, open)','(knock, close)','Y₁ = X₁, Y₂ = opposite(X₂)'],
      ['Port means left.','Port means harbour.','The sound holds. The surrounding words choose a different meaning.','(port, left)','(port, harbour)','Y₁ = X₁, Y₂ ≠ X₂'],
      ['Only an east trail meets the dot.','West and east trails meet there.','A start becomes an interior point. Read west then east.','(0, 1)','(1, 1)','Y − X = (1, 0)'],
      ['A beat of silence separates phrases.','That beat falls inside a phrase.','Duration holds. The boundary moves. Read duration and whether the rest separates phrases.','(1, 1)','(1, 0)','Y − X = (0, −1)']
    ],
    octagon:[
      ['All three wind changes follow the forecast directions.','Only the first direction agrees.','One revised forecast changes two adjacent comparisons. Read agreement at each step.','(1, 1, 1)','(1, 0, 0)','Y − X = (0, −1, −1)'],
      ['Only the middle movement differs.','All three movements agree.','The plateau disappears. The final drop stays fixed. Read agreement at each step.','(1, 0, 1)','(1, 1, 1)','Y − X = (0, 1, 0)'],
      ['The first drop alone follows the map.','The first drop alone still agrees.','A recovery becomes a hold. Both disagree with the predicted fall. Read agreement at each step.','(1, 0, 0)','(1, 0, 0)','Y = X despite a changed reading'],
      ['The echo peaks one window after the call.','Both peak in the second window.','Only the echo peak moves. Read the peak windows in order, voice then echo.','(2, 3)','(2, 2)','Y − X = (0, −1)'],
      ['Toy and ferry move in opposite directions.','They move together.','Both centre crossings hold. Reverse every toy position to recover the ferry.','(0, −2, 1, 0)','(0, 2, −1, 0)','Y = −X']
    ],
    prism:[
      ['Clap and laser each return after a wait.','The sound takes twice as long. The light takes the same time.','Keep the three paired roles. Only the sound journey stretches. Read the waits in order.','(s, l)','(2s, l)','Y₁ = 2X₁, Y₂ = X₂'],
      ['Low pairs with indigo, high with gold, middle with rose.','Low still pairs with indigo. High pairs with rose, middle with gold.','Keep the first bridge and exchange the other two.','(D, E, F)','(D, F, E)','Y = swap positions 2 and 3 in X'],
      ['Both travellers gain entry.','Only the raven gains entry.','Both still present a credential. Only the second admission changes.','(1, 1)','(1, 0)','Y − X = (0, −1)'],
      ['The tower image and the map share a scale.','The tower scale doubles. The map scale holds.','The roles still correspond. Their scales in cm per metre now differ.','(1, 1)','(2, 1)','Y₁ ÷ Y₂ = 2 × (X₁ ÷ X₂)'],
      ['Cue, scene and detail all have counterparts.','Cue and scene correspond. The busker fades.','Keep the two clear bridges. Leave the detail pairing unresolved.','(1, 1, 1)','(1, 1, ?)','Y₁ = X₁, Y₂ = X₂, Y₃ = ?']
    ],
    cube:[
      ['Both sensors track a shortfall.','Only the thermometer follows the fall.','The switch rules hold. One sensor stops reporting the drop.','(1, 1)','(1, 0)','Y − X = (0, −1)'],
      ['All four neighbour pairs correspond.','Only blue and arch, gate and oak, still pair up as neighbours.','Two adjacencies survive. Read the four original sides starting at oak to blue.','(1, 1, 1, 1)','(0, 1, 0, 1)','Y − X = (−1, 0, −1, 0)'],
      ['Gardens, station and pier meet verses three, four and one.','They now meet four, one and two.','One delay shifts every subsequent pairing a verse forward around the same cycle.','(3, 4, 1)','(4, 1, 2)','Y = advance X by one, wrapping 4 to 1'],
      ['Both replies reach their initiators.','The drum returns. The brushstroke cannot be seen.','Both outward cues work. Only the second return fails.','(1, 1)','(1, 0)','Y − X = (0, −1)'],
      ['Only the pears can start another round.','Both trees can repeat.','The reset changes the return to the first apple. The order holds. Read apples then pears.','(0, 1)','(1, 1)','Y − X = (1, 0)']
    ],
    dodecahedron:[
      ['Two beds share a divider.','One gains the area the other loses.','The split changes and the total holds. Read the two areas in m².','(a, b)','(a + 0.6, b − 0.6)','sum(Y) = sum(X)'],
      ['Two chambers hold separate stores.','Seven litres leave one and enter the other.','Only the split changes. Read the two volumes in litres.','(a, b)','(a − 7, b + 7)','sum(Y) = sum(X)'],
      ['Sound crosses the boundary both ways.','Neither stage hears the other directly.','One curtain blocks two directions at once.','(1, 1)','(0, 0)','Y − X = (−1, −1)'],
      ['Both galleries read five.','Both readings fall to four and a half.','Dimming a shared source decreases both equally.','(5, 5)','(4.5, 4.5)','Y − X = (−0.5, −0.5)'],
      ['Both panels pass inspection.','Both fail together.','A single shared seal accounts for two failed tests.','(1, 1)','(0, 0)','Y − X = (−1, −1)']
    ],
    icosahedron:[
      ['Beetle along the bar, bird across.','Beetle still along, bird blocked.','The same edge supports two readings. Only the crossing closes.','(1, 1)','(1, 0)','Y − X = (0, −1)'],
      ['Five fields meet at a flag. Two share a line.','The same counts hold after painting.','Colour changes visibility. The two kinds of adjacency are unchanged.','(5, 2)','(5, 2)','Y = X'],
      ['No dark tiles at the pin or along the crease.','Five dark at the pin, two along the crease.','The two touching both ends are among the five at one end. Count dark tiles in each group.','(0, 0)','(5, 2)','Y − X = (5, 2)'],
      ['One ribbon, two signatures copied onto both pages.','Only the second signature changes on both pages.','Each page duplicates the same edit. Let a and b be the old signatures and c the new one.','((a,b), (a,b))','((a,c), (a,c))','Y = replace b by c throughout X'],
      ['A drum reaches five neighbours.','A trio reaches three neighbouring trios.','The same network gives different one-step counts when you read faces in place of vertices.','5','3','Y − X = −2']
    ],
    geodesic:[
      ['End heights agree at 400 m.','The middle is 75 m higher.','The net rise stays zero. The two local changes cancel. Read heights in metres.','(400, 400)','(400, 475, 400)','Y₃ − Y₁ = X₂ − X₁ = 75 − 75'],
      ['Both ends sound at eight.','The middle falls silent.','Endpoints agree in both readings. The extra measurement breaks the constant pattern.','(8, 8)','(8, 0, 8)','Y₂ < min(X)'],
      ['Both end gaps measure six millimetres.','Only the middle gap measures three.','The middle spacing halves, doubling the count of gaps in a fixed length.','(6, 6)','(6, 3, 6)','Y₂ = X₁ ÷ 2'],
      ['Both ends pass at forty percent.','The middle fails at eighty-five percent.','The new maximum crosses the limit. Read transmission in percent.','(40, 40)','(40, 85, 40)','max(X) ≤ 50 < max(Y)'],
      ['Both ends clear the depth requirement.','The midpoint is too shallow.','The new minimum breaks the rule. Read depths in metres.','(9, 9)','(9, 4, 9)','min(Y) < 5 ≤ min(X)']
    ],
    sphere:[
      ['Several beacons first light on the same beat.','Every beacon lights two beats later.','All arrivals shift together. Every difference between neighbours holds. Let i stand for any beacon.','(t₁, …, t₄₂)','(t₁ + 2, …, t₄₂ + 2)','Yᵢ − Xᵢ = 2 for every i'],
      ['Each tank starts with ten litres.','Three tank readings change.','Total water holds for the three and the whole sphere. Read tanks 1, 13 and 3.','(10, 10, 10)','(8, 11, 11)','sum(Y) = sum(X) = 30'],
      ['One duet can use two different notes.','A trio with every pair different needs three.','One triangle defeats the same two-note rule everywhere it appears. Compare minimum notes needed.','2','3','Y = X + 1'],
      ['A direct trip takes one leg.','The detour takes two.','Losing one line lengthens this trip. Every line has a triangular detour, so the whole stays connected.','1','2','Y = X + 1'],
      ['A single walk can leave at most two odd endpoints.','The loom has twelve odd knots.','The loom has ten more odd knots than one walk can accommodate. Compare the limit and the count.','2','12','Y − X = 10']
    ]
  };

  function workedReturn(level,id,index,n){
    const [before,now,insight,x,y,result]=readings[id][index];
    const formal=level==='advanced';
    const action=formal?'Form the symbols as you inhale. Compare both structures as you exhale.':
      level==='intermediate'?'Find each relationship as you inhale. Compare their roles as you exhale.':
      'Let each scene arise as you inhale. Notice the connections as you exhale.';
    const gap=n===1?'':`<p class="wp-gap">${n===2?'On breath 2':'On breaths 2 to '+n}, follow your own stream. Keep ${n===2?'that connection':'those connections'} for later returns.</p>`;
    const key=formal?`<details><summary>Reading X and Y</summary><p>In this comparison X stands for the earlier pattern, Y for the present one. Small numbers below a letter pick a position. Y₂ is the second part of Y. For yes or no questions, 1 means yes, 0 means no and ? means unknown. When you see Y − X, subtract each part in the same position. Try inventing another way to say the same thing.</p></details>`:'';
    return `<section class="wp-return" aria-label="Worked Wave N-back">
      <small>${levels[level].name} · ${n}-back</small>
      <h4>Two moments in your stream</h4>
      <p>${action}</p>
      <p><b>Breath 1</b> · ${safe(before)}${formal?'<strong>X = '+safe(x)+'</strong>':''}</p>
      ${gap}
      <p><b>Breath ${n+1}</b> · ${safe(now)}${formal?'<strong>Y = '+safe(y)+'</strong>':''}</p>
      <p><b>Exhale ${n+1} · Return to breath 1</b><br>${safe(insight)}${formal?'<strong>'+safe(result)+'</strong>':''}</p>
      ${key}<p class="wp-gap">Next, compare breath ${n+2} with breath 2.</p>
    </section>`;
  }
  const keyHelp = `<details class="wp-key"><summary>How to read the symbols</summary>
    <p>Read <b>A↑ ⇒ B↓</b> as “A up, B down under this rule”. Give each letter a meaning before using it. Try S for sunlight and W for water left after the same time. Say “S up, W down”.</p>
    <p>↑ rises · ↓ falls · = equal · ≠ different · &lt; less · &gt; greater · ∈ belongs to · ⟂ perpendicular · Δ change · ? unknown.</p>
    <p>A–B joins two parts. AB is shorthand for their link here. → follows a direction or sequence. ↔ and ⇄ connect both ways. ≈ pairs matching roles. ⇒ means “then, under this rule”. The words beside each link define it. A sequence alone cannot prove a cause.</p>
    <p>V marks a vertex, F a face. F1 | F2 marks a shared side. ⇔ switches between readings of one edge. X can stand for a group of links you can reopen.</p>
    </details>`;

  // Reorient an actual mesh edge towards the reader, with its two incident faces above and below.
  // The two largest shapes share the same topology. Keep a small set of
  // recent projections for the common case of stepping backwards or
  // trying a new situation from the same edge.
  const projections=new WeakMap();
  function diagram(data,index) {
    if(!data.mesh) return drawDiagram(data,index);
    let recent=projections.get(data.mesh);
    if(!recent) projections.set(data.mesh,recent=new Map());
    if(!recent.has(index)){
      if(recent.size>=8) recent.delete(recent.keys().next().value);
      recent.set(index,drawDiagram(data,index));
    }
    return recent.get(index);
  }
  function drawDiagram(data,index) {
    const {mesh,edges,key} = data, [a,b]=edges[index];
    const n=data.examples[0].roles.length;
    let xy, labels='', fills='', hidden=()=>false;
    const text=([x,y],s,cls='')=>`<text x="${x}" y="${y}" dy=".34em" class="${cls}" text-anchor="middle">${s}</text>`;
    if(mesh) {
      const unit=v=>{const length=Math.hypot(...v);return v.map(x=>x/length)};
      const dot=(p,q)=>p[0]*q[0]+p[1]*q[1]+p[2]*q[2];
      const points=mesh.vertices.map(unit);
      const z=unit(points[a].map((x,k)=>x+points[b][k]));
      const h=unit(points[b].map((x,k)=>x-points[a][k]));
      const v=z.map((_,k)=>z[(k+1)%3]*h[(k+2)%3]-z[(k+2)%3]*h[(k+1)%3]);
      xy=points.map(p=>[140+108*dot(h,p),120+108*dot(v,p)]);
      const depths=points.map(p=>dot(p,z));
      hidden=([i,j])=>depths[i]+depths[j]<0;
      mesh.borders[index].forEach((f,j)=>{
        const face=mesh.faces[f-1].map(i=>xy[i]);
        fills+=`<polygon points="${face.join(' ')}" fill="${j?'#dcc18b':'#95bdb5'}" opacity=".72"/>`;
        const center=[0,1].map(k=>face.reduce((s,p)=>s+p[k],0)/face.length);
        labels+=text([center[0],120+Math.sign(center[1]-120)*Math.max(27,Math.abs(center[1]-120))],'F'+f,'face');
      });
    }else if(n===2) xy=[[56,120],[224,120]];
    else {
      const double=edges.length>n, size=double?n/2:n;
      xy=Array.from({length:n},(_,i)=>{
        const t=(i%size)*2*Math.PI/size+(size===4?Math.PI/4:0);
        const r=double&&i>=size?46:100;
        return [140+r*Math.sin(t),120-r*Math.cos(t)];
      });
    }
    const positions=xy.map(point=>point.join(','));
    const lines=edges.map(([i,j],k)=>{
      const curve=n===2&&edges.length===2?`Q140 ${k?228:12} `:'L';
      return `<path d="M${positions[i]} ${curve}${positions[j]}" class="${k===index?'chosen':hidden([i,j])?'rear':''}"/>`;
    });
    const active=lines.splice(index,1)[0];
    xy.forEach(([x,y],i)=>{
      const hit=i===a||i===b;
      if(mesh&&!hit)return;
      const r=mesh?17:14;
      labels+=`<circle cx="${x}" cy="${y}" r="${r}" class="${hit?'hit':''}"/>${text([x,y],key(i),hit?'hit':'')}`;
    });
    return `<svg class="wp-figure" viewBox="0 0 280 240" role="img" aria-label="Link ${index+1} between ${key(a)} and ${key(b)}${mesh?' bordering faces '+mesh.borders[index].join(' and '):''}">${lines.join('')}${fills}${active}${labels}</svg>`;
  }

  // Keep only inert, unfilled templates. Notes, reveal state, events and
  // selections belong to a fresh copy for each practice. No shared live nodes.
  const templates=new Map();
  function fill(container,key,markup) {
    let content=templates.get(key);
    if(!content){
      const template=document.createElement('template');
      if(!template.content){container.innerHTML=markup();return;}
      template.innerHTML=markup();
      content=template.content;
      templates.set(key,content);
    }
    container.appendChild(content.cloneNode(true));
  }

  function mount({host,stage,pairing,settings,onUpdate,level='beginner'}){
    const [pattern,hold,change]=root.FormWaveModels.instructions[stage.id];
    let data,edges,examples,mesh,key;
    // The header can contain hundreds of SVG elements. Reuse the stable
    // controls while the step bar itself changes on each Next / Back.
    const header=host.querySelector('.wave-header');
    const q=s=>host.querySelector(s);
    const area=host.querySelector('[data-wp]');
    const pick=s=>area.querySelector(s);
    const each=(s,cb)=>area.querySelectorAll(s).forEach(cb);
    const count=stage.relationCount;
    const lesson=levels[level];
    const distances=Array.from({length:10},(_,i)=>i+1);
    if(!distances.includes(settings.lag))settings.lag=1;
    const memory=settings.byStage[stage.id] ||= {choice:0,notes:{}};
    let choice=memory.choice, current=null, step=0, edge=0, collapsed=false;
    const notes=()=>memory.notes[current?examples.indexOf(current):'own'] ||= Array(steps.length).fill('');
    const mode=()=>settings.mode;
    const spoken=()=>mode()==='Intuitive';
    const pair=(example,i)=>{
      const [symbol,plain]=example.links[i];
      if(spoken())return plain;
      if(mode()==='Symbolic')return symbol;
      return symbol+' · '+plain;
    };
    const role=(example,i)=>key(i)+' = '+example.roles[i];
    const prompt=(snapshot,pacing)=>{
      lag.disabled=isActive(snapshot);
      const own=!current;
      const title=spoken()?'':(current&&(mesh||count===1)?current.links[current.focus||0][0]:pattern)+'  ·  ';
      const holdCue=spoken()||mesh&&current?pairing.check:hold;
      const focus=own?shapes[stage.id]:current.scene;
      const what=own?change:current.change;
      const trace='Work backwards from one result. Which earlier state is possible? Can a different one fit too?';
      const fold=spoken()?'Give the whole pattern a short name. Which details does that name carry?':
        count===1?'Call the link X. Keep its direction and conditions attached.':'Name one group X and another Y. How would a change in X affect Y?';
      const reopen='Rebuild the links from memory. Check each one, then carry the pattern into another scene.';
      return {
        label:pairing.name,
        prompt:[focus,title+holdCue,what,trace,fold,reopen][step],
        cue:returnCue(level,settings.lag,snapshot,pacing)
      };
    };
    fill(area,'breaths/'+level,()=>`<div class="wp-breaths">
      <label>Wave N-back<select data-wp-lag aria-describedby="wp-distance">${distances.map(n=>`<option value="${n}">${n}-back</option>`).join('')}</select></label>
      <div><p><b>Inhale</b> · ${lesson.inhale}</p>
      <p><b>Exhale</b> · ${lesson.compare}</p>
      <p id="wp-distance" aria-live="polite"></p></div>
      </div>
      <div class="wp-bar">
      <div class="wp-modes" role="group" aria-label="How to display example links">${Object.keys(modes).map(m=>button(`data-wp-mode="${m}"`,m)).join('')}</div>
      ${button('data-wp-open aria-controls="wp-reader" aria-expanded="false"','5 interactive Wave examples','wp-strong')}
      </div><div class="wp-intro"><p data-wp-intro></p>${keyHelp}</div>
      <section id="wp-reader" aria-label="Worked examples" hidden></section>`);
    const reader=pick('#wp-reader'), open=pick('[data-wp-open]');
    const lag=pick('[data-wp-lag]');
    lag.value=String(settings.lag);
    const refreshDistance=()=>{
      const n=settings.lag;
      pick('#wp-distance').textContent=`Go back ${breaths(n)}. Compare breath ${n+1} with 1, then ${n+2} with 2.`;
      const example=pick('[data-wp-comparison]');
      if(example)example.innerHTML=workedReturn(level,stage.id,choice,n);
    };
    refreshDistance();
    lag.addEventListener('change',()=>{
      if(lag.disabled||!distances.includes(+lag.value)){lag.value=String(settings.lag);return;}
      settings.lag=+lag.value;
      refreshDistance();
      onUpdate();
    });
    q('[data-next-step]').setAttribute('aria-live','polite');
    q('[data-next-step]').setAttribute('aria-atomic','true');
    const controls=q('[data-wp-controls]');
    const pad=q('[data-wp-pad]');
    const noteExample={
      beginner:'The wall keeps warmth inside. The coat does too.',
      intermediate:'Both coverings slow heat loss. Only one travels with what it protects.',
      advanced:'S = sunlight, W = water left. S↑ ⇒ W↓'
    }[level];
    fill(pad,'notes/'+level,()=>`<summary>${level==='advanced'?'Practise with your own symbols':'My practice notes'}</summary>
      <p>${level==='advanced'?'After practising, try a line for the earlier pattern X, one for the present pattern Y and one for the rule relating them.':level==='intermediate'?'Name the earlier link and the present link. Explain one change in their roles.':'Write a few words about one connection you remember.'} Switch steps to keep the original and the change separate. Notes stay here until you reload or leave the page.</p>
      <div class="wp-tools" role="group" aria-label="Insert a symbol">${['↑','↓','→','⇒','↔','≈','=','≠','Δ','?',...(level==='advanced'?['X','Y','−','×','÷','₁','₂','₃']:[])].map(s=>button('data-wp-symbol="'+s+'"',s)).join('')}</div>
      <label><span data-wp-note-label></span><textarea rows="3" data-wp-note placeholder="${safe(noteExample)}"></textarea></label>
      <details><summary>Compare my six steps</summary><div data-wp-review>${steps.map(s=>`<p><b>${s}</b> <span>—</span></p>`).join('')}</div></details>`);
    const note=pad.querySelector('[data-wp-note]');
    const reviewArea=pad.querySelector('[data-wp-review]');
    const reviewLines=reviewArea.querySelectorAll('span');
    function review(){
      const draft=notes();
      reviewLines.forEach((el,i)=>{
        const value=draft[i]||'—';
        if (el.textContent!==value) el.textContent=value;
      });
    }
    note.addEventListener('input',()=>{notes()[step]=note.value;review()});
    pad.querySelectorAll('[data-wp-symbol]').forEach(el=>el.addEventListener('click',()=>{
      note.setRangeText(el.textContent,note.selectionStart,note.selectionEnd,'end');
      notes()[step]=note.value;review();note.focus();
    }));
    const chair=q('[data-wp-chair]'), study=host.querySelector('.wave-chair-study');
    const restore=q('[data-wp-restore]'), relation=q('[data-wave-relationship]');
    const whole=q('[data-wp-whole]'), title=q('[data-wp-current]');
    const noteLabel=pad.querySelector('[data-wp-note-label]');
    restore.onclick=()=>{
      relation.hidden=false;
      whole.hidden=spoken();
      restore.hidden=true;
    };
    function sync(){
      each('[data-wp-mode]',el=>el.setAttribute('aria-pressed',String(el.textContent===mode())));
      pick('[data-wp-intro]').textContent='Example display · '+modes[mode()];
      controls.innerHTML=`<div class="wp-now">${current?safe(current.title):'Your own stream'} · ${step+1}/6 · ${steps[step]}</div>
        <div class="wp-actions">${button('data-wp-back'+(step?'':' disabled'),'Back')}
        ${button('data-wp-next',step===5?'Start again':steps[step+1]+' →','wp-strong')}</div>
        ${current&&step>=2?`<details><summary>Check this step</summary><p>${safe([null,null,current.answer,current.reverse,current.fold,current.fold][step])}</p></details>`:''}
        ${current?button('data-wp-free','Return to my own stream','wp-reset'):''}`;
      noteLabel.textContent=steps[step];
      note.value=notes()[step];review();
      const move=delta=>{step=(step+delta)%steps.length;sync();onUpdate();q(step&&delta<0?'[data-wp-back]':'[data-wp-next]').focus({preventScroll:true})};
      controls.querySelector('[data-wp-next]').addEventListener('click',()=>move(1));
      controls.querySelector('[data-wp-back]').addEventListener('click',()=>move(-1));
      controls.querySelector('[data-wp-free]')?.addEventListener('click',()=>{current=null;step=0;sync();onUpdate(0);q('[data-wp-next]').focus()});
      chair.hidden=study.hidden=!!current;
      whole.hidden=!current||spoken()||step===5;
      whole.textContent=current?(mesh?'Use each numbered group to inspect ten links. Start with link '+(current.focus+1)+'.':current.links.map(([s])=>s).join('  ·  ')):'';
      restore.hidden=!current||step!==5;
      relation.hidden=current?step===5:count>12;
      title.hidden=!current;
      title.textContent=current?current.title:'';
    }

    // A free practice only needs the cues. Build the five situations and
    // their (up to 600) worked links on first opening the example reader.
    let jumps,roles,shownEdge,listedCase,listedMode;
    function mountReader(){
      data=root.FormWaveModels.model(stage.id);
      ({edges,examples,mesh,key}=data);
      const labels=`<div class="wp-roles">${examples[0].roles.map(()=>'<span></span>').join('')}</div>`;
      reader.innerHTML=`
        <div class="wp-head"><div><small>${safe(stage.name)} · ${safe(pairing.name)}</small>
        <h3 tabindex="-1">Five situations</h3></div>${button('data-wp-close','Close ×')}</div>
        <div class="wp-choices" role="group" aria-label="Choose a situation">${examples.map((ex,i)=>button(`data-wp-case="${i}"`,ex.title)).join('')}</div>
        <article data-wp-story>
        <div class="wp-scene"><small></small><h4></h4><p></p></div>
        <div data-wp-visible>
        <div data-wp-inspect><div data-wp-figure></div><div class="wp-reading" aria-live="polite"></div></div>
        <div class="wp-navigation" ${count===1?'hidden':''}>
          ${button('data-wp-prev aria-label="Previous link"','←')}
          <select data-wp-link aria-label="Inspect a link">${edges.map(([a,b],i)=>`<option value="${i}">${i+1} / ${count} · ${key(a)}–${key(b)}</option>`).join('')}</select>
          ${button('data-wp-forward aria-label="Next link"','→')}
        </div>
        ${!mesh&&count>1?labels+'<p class="wp-chain"></p>':''}
        ${count>1?`<details class="wp-register"><summary>${mesh?'All '+examples[0].roles.length+' roles and '+count+' links':'Read all '+count+' links'}</summary>
          ${mesh?labels:''}
          <ul>${edges.map((_,i)=>`<li>${button(`data-wp-jump="${i}" aria-pressed="false"`,'')}</li>`).join('')}</ul></details>`:''}
        </div>
        <div class="wp-task"><small>Predict the change</small><p></p>
          ${button('data-wp-check aria-expanded="false"','Reveal worked answer and N-back comparison')}
          <div data-wp-answer hidden></div>
        </div>
        <div class="wp-foot">${button('data-wp-use','Practise this situation','wp-strong')}${button('data-wp-collapse','Hide links for recall')}${button('data-wp-another','Next situation →')}</div>
        </article>`;
      pick('[data-wp-close]').addEventListener('click',()=>{toggle(false);open.scrollIntoView({block:'nearest'})});
      each('[data-wp-case]',el=>el.addEventListener('click',()=>select(+el.dataset.wpCase)));
      jumps=reader.querySelectorAll('[data-wp-jump]');
      roles=pick('.wp-roles')?.querySelectorAll('span');
      const choose=i=>{edge=(i+count)%count;drawEdge()};
      pick('[data-wp-prev]').addEventListener('click',()=>choose(edge-1));
      pick('[data-wp-forward]').addEventListener('click',()=>choose(edge+1));
      pick('[data-wp-link]').addEventListener('change',e=>choose(+e.target.value));
      jumps.forEach(el=>el.addEventListener('click',()=>{
        choose(+el.dataset.wpJump);
        pick('.wp-register').open=false;
        pick('[data-wp-link]').focus({preventScroll:true});
        pick('[data-wp-inspect]').scrollIntoView({block:'center'});
      }));
      pick('[data-wp-check]').addEventListener('click',()=>reveal(pick('[data-wp-answer]').hidden));
      pick('[data-wp-collapse]').addEventListener('click',()=>collapse(!collapsed));
      pick('[data-wp-another]').addEventListener('click',()=>{
        select((choice+1)%examples.length);pick('[data-wp-case="'+choice+'"]').focus({preventScroll:true});reader.scrollIntoView({block:'start'});
      });
      pick('[data-wp-use]').addEventListener('click',()=>{
        current=examples[choice];step=0;toggle(false,false);sync();onUpdate(mesh?Math.floor(edge/10):edge);
        q('[data-wp-next]').focus({preventScroll:true});
        header.scrollIntoView({block:'start'});
      });
    }
    function reveal(show){
      const answer=pick('[data-wp-answer]'), check=pick('[data-wp-check]');
      if (show && !answer.children.length) {
        const ex=examples[choice];
        answer.innerHTML=`<div data-wp-comparison>${workedReturn(level,stage.id,choice,settings.lag)}</div>${[['Trace the effect',ex.answer],['Reason backwards',ex.reverse],['Compress and reopen',ex.fold]].map(([s,t])=>`<h5>${s}</h5><p>${safe(t)}</p>`).join('')}`;
      }
      answer.hidden=!show;check.setAttribute('aria-expanded',String(show));
      check.textContent=show?'Hide worked answer':'Reveal worked answer and N-back comparison';
    }
    function collapse(hide){
      collapsed=hide;
      pick('[data-wp-visible]').hidden=hide;
      pick('[data-wp-collapse]').textContent=hide?'Reopen links':'Hide links for recall';
      if(hide)reveal(false);
    }
    function drawEdge(){
      const ex=examples[choice],[a,b]=edges[edge];
      const [symbol,plain]=ex.links[edge];
      if (shownEdge!==edge) {
        pick('[data-wp-figure]').innerHTML=diagram(data,edge);
        pick('[data-wp-link]').value=String(edge);
        jumps[shownEdge]?.setAttribute('aria-pressed','false');
        jumps[edge]?.setAttribute('aria-pressed','true');
        shownEdge=edge;
      }
      pick('.wp-reading').innerHTML=`
        <small>Link ${edge+1} of ${count}${mesh?' · Faces '+mesh.borders[edge].join(' & '):''}</small>
        <p>${safe(role(ex,a))} <br>${safe(role(ex,b))}</p>
        ${spoken()?'':`<strong>${safe(symbol)}</strong>`}
        ${mode()==='Symbolic'?`<details><summary>Read aloud</summary>${safe(plain)}</details>`:`<p>${safe(plain)}</p>`}`;
    }

    // The topology and controls are the same for all five examples.
    // Update their readings without rebuilding the links or rebinding events.
    function showCase(){
      const ex=examples[choice];
      edge=ex.focus||0;
      each('[data-wp-case]',el=>el.setAttribute('aria-pressed',String(+el.dataset.wpCase===choice)));
      const scene=pick('.wp-scene');
      scene.querySelector('small').textContent='Situation '+num(choice+1)+' / 05';
      scene.querySelector('h4').textContent=ex.title;
      scene.querySelector('p').textContent=ex.scene;
      pick('.wp-task').querySelector('p').textContent=ex.change;
      const chain=pick('.wp-chain');
      if(chain) {
        chain.hidden=spoken();
        chain.textContent=spoken()?'':ex.links.map(([s])=>s).join('  ·  ');
      }
      if(listedCase!==ex) roles?.forEach((label,i)=>{label.textContent=role(ex,i)});
      const list=pick('.wp-register');
      if(list) {
        list.open=false;
        if(listedCase!==ex || listedMode!==mode()) jumps.forEach((el,i)=>{
          const [a,b]=edges[i];
          el.textContent=`${i+1}. ${key(a)}–${key(b)}   ${pair(ex,i)}`;
        });
      }
      listedCase=ex;
      listedMode=mode();
      pick('[data-wp-answer]').textContent='';
      reveal(false);
      collapse(false);
      drawEdge();
    }
    function select(i){choice=i;memory.choice=i;showCase()}
    function toggle(show,restoreFocus=true){
      if (show && !data) mountReader();
      reader.hidden=!show;
      open.setAttribute('aria-expanded',String(show));
      open.textContent=show?'Close examples':'5 interactive Wave examples';
      if(show){showCase();reader.querySelector('h3').focus({preventScroll:true});reader.scrollIntoView({block:'start'})}
      else if(restoreFocus) open.focus({preventScroll:true});
    }
    open.addEventListener('click',()=>toggle(reader.hidden));
    each('[data-wp-mode]',el=>el.addEventListener('click',()=>{
      settings.mode=el.textContent;sync();if(!reader.hidden)showCase();onUpdate();
    }));
    sync();
    return {prompt,register(page){
      if(!current)return null;
      const start=mesh?page*10:page;
      const group=current.links.slice(start,start+(mesh?10:1));
      const [a,b]=edges[start];
      const summary=mesh?'V = vertex · F = face. Open the examples to inspect individual links.':
        role(current,a)+' · '+role(current,b);
      return {summary,lines:group.map((_,i)=>pair(current,start+i))};
    }};
  }
  root.FormWavePractice={mount,guide,workedReturn,returnCue};
})(typeof window !== 'undefined' ? window : globalThis);
