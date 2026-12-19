/* Worked Wave situations. A link records one claim, not necessarily a causal arrow. */
(function (root) {
  'use strict';

  // Only static geometry and worked examples are shared between levels.
  // Notes, choices and session state always stay with the active practice.
  function immutable(value) {
    if (value && typeof value==='object' && !Object.isFrozen(value)) {
      for (const child of Array.isArray(value) ? value : Object.values(value)) immutable(child);
      Object.freeze(value);
    }
    return value;
  }
  const meshes=new Map(), models=new Map();
  function meshData(id) {
    const shape=id==='sphere'?'geodesic':id;
    if (meshes.has(shape)) return meshes.get(shape);
    const mesh=root.FormGeometry.meshFor(shape);
    // Index each face once, in the same order as the live edge register.
    const width=mesh.vertices.length;
    const key=(a,b)=>a<b?a*width+b:b*width+a;
    const adjacent=new Map();
    mesh.faces.forEach((face,i)=>face.forEach((a,j)=>{
      const edge=key(a,face[(j+1)%face.length]);
      const pair=adjacent.get(edge);
      if (pair) pair.push(i+1);
      else adjacent.set(edge,[i+1]);
    }));
    const borders=mesh.edges.map(([a,b])=>adjacent.get(key(a,b)));
    const result=immutable({...mesh,borders});
    meshes.set(shape,result);
    return result;
  }
  const vertex = i => 'V'+(i+1);
  function architecture(m) {
    // p and q are the two *faces*, not the endpoints of their shared edge.
    const cases = [
      ['The floating greenhouse','bed','divider',
       'A garden raft has twelve planting beds. Slide one straight divider parallel towards {q}, keeping its ends on rails. Only those two beds trade area.',
       'The area swept out measures 0.6 m². Which bed gains it?',
       '{p} +0.6 m², {q} −0.6 m². The growing area of the raft stays fixed.',
       'A larger {p} alone cannot tell you which of its five dividers moved.',
       'X = combined area of {p} and {q}. Open X to recover two opposite changes.'],
      ['Twelve rooms of rain','cistern','sluice',
       'Rain drums on a roof with twelve collecting chambers. While the sky clears, every sluice is shut. Only the one between {p} and {q} opens.',
       'Seven litres flow from {p} into {q} before it shuts. What can a third chamber gain?',
       '{p} −7 L, {q} +7 L. All other stores stay fixed because their sluices stayed shut.',
       'A fall of 7 L in {p} would also fit a leak. Check whether the gain in {q} matches.',
       'X = total water on the roof. From X alone you cannot recover the split. Reopen the ledger at the sluice.'],
      ['A theatre in the round','stage','curtain',
       'Twelve small stages share acoustic curtains. For each rehearsal, sound reaches a neighbour directly only through an open curtain. Ignore echoes and indirect paths.',
       'A duet is audible across {p} and {q}. Drop their shared curtain. Which two listening positions lose a direct sound?',
       '{p} ⇄ {q} becomes silent both ways. Each stage still has its four other open sides.',
       'Silence on one side could mean a singer stopped. Test the opposite direction with a clap.',
       'X = one two-way listening boundary. Unpack X as two listening tests on one physical edge.'],
      ['The amber hour','gallery','lamp',
       'A pendant hangs above every shared wall of a night museum. Each casts one measured unit onto each adjacent gallery. All pendants are on.',
       'Dim the lamp shared by {p} and {q} to half. Which readings move together?',
       '{p} and {q} both fall from 5 to 4.5 units. The same lamp reaches both floors. The other ten readings hold.',
       'Under a single-lamp fault, those two drops identify their unique common wall. Multiple faults weaken the inference.',
       'X = the two readings coupled by one lamp. Compare this shared loss with a divider that transfers area.'],
      ['Frost on the observatory','panel','seal',
       'A dome has twelve glass panels. A panel passes inspection exactly when all five of its seals hold. Every seal is initially sound.',
       'Frost cracks only the seal between {p} and {q}. Count the failed panels and the repairs needed.',
       'One seal fails ⇒ two panels fail. Repair that single seal and both pass again.',
       'Exactly these two failed panels with one faulty seal identify their common edge. A corner touches three panels.',
       'X = all five checks on {p}. Y = all five on {q}. Expand both and find the check counted twice.']
    ];
    return cases.map(([title,region,piece,scene,change,answer,reverse,fold],i) => {
      const focus = [0,6,13,21,28][i];
      const [p,q] = m.borders[focus].map(n=>'F'+n);
      const fill = s => s.replaceAll('{p}',p).replaceAll('{q}',q);
      return {title,focus,scene:`Each F is a ${region}. ${fill(scene)}`,
        change:fill(change),answer:fill(answer),reverse:fill(reverse),fold:fill(fold),
        roles:m.vertices.map((_,j)=>'Junction '+(j+1)),
        links:m.edges.map(([a,b],j)=>{
          const [x,y] = m.borders[j];
          return [`${vertex(a)}–${vertex(b)} · F${x} | F${y}`,`One ${piece} couples ${region} F${x} to ${region} F${y}. Trace the other four sides of each pentagon.`];
        })};
    });
  }

  function duality(m) {
    const cases = [
      ['The glass aviary','post','pane','bar',
       'A bird flies between triangular enclosures through a hatch in each bar. A beetle can walk the length of every bar.',
       'Close just this hatch. Which direct trip disappears?',
       '{p} ⇄ {q} closes to the bird. The beetle can still walk {a}–{b} along the intact bar.',
       'A bird taking a detour does not prove a broken bar. Check the hatch separately.'],
      ['Night on the ice','flag','ice field','line',
       'Skaters follow lines between flags. Surveyors list which triangular ice fields share a line. Touching at a flag alone does not count.',
       'Paint this one line gold. Can two fields meeting only at {a} both claim its full length?',
       'Only {p} and {q} share the full gold line. Five fields meet at {a}, but just two run along {a}–{b}.',
       'Find the common side of the two gold fields to locate both flags. One flag alone leaves five possible lines.'],
      ['The paper planet','pin','tile','crease',
       'A lantern has a light at each pin. One lamp inside each tile lights only when all three corner pins are on. All pins start on.',
       'Switch off {a}. How many tiles go dark? How many of those also touch {b}?',
       'Five tiles go dark around {a}. Only {p} and {q} also include {b}, the other end of this crease.',
       'The complete ring of five failed tiles identifies its central pin under the single-fault rule. Two dark tiles alone leave both endpoints possible.'],
      ['Messages in the margins','scribe','page','ribbon',
       'Two scribes sign each connecting ribbon. Its neighbouring pages each receive a copy of both signatures. Follow only the chosen ribbon.',
       'Replace the signature at {b} on this ribbon. Which copies must be reprinted?',
       'One signature changes on {a}–{b}. Two page copies, {p} and {q}, must change. The other signature holds.',
       'The two page numbers locate one ribbon. Without reading a copy they cannot tell which signer changed.'],
      ['The drum constellation','drum','trio','string',
       'At each beat a drum can pass a rhythm to neighbours by a string. Alternatively, whole trios can trade a rhythm across a shared side.',
       'Starting at {a}, how many drums are one step away? Starting at {p}, how many trios?',
       'Five drums surround {a}, including {b}. Three trios border {p}, including {q}. Both readings use the same 30 strings.',
       'A three-neighbour rhythm identifies a trio in this intact model. It cannot identify the particular trio.']
    ];
    return cases.map(([title,node,face,edge,scene,change,answer,reverse],i)=>{
      const focus=[2,7,12,18,26][i];
      const [a,b]=m.edges[focus].map(vertex),[p,q]=m.borders[focus].map(n=>'F'+n);
      const fill=s=>s.replaceAll('{a}',a).replaceAll('{b}',b).replaceAll('{p}',p).replaceAll('{q}',q);
      return {title,focus,scene:`V marks a ${node}. F marks ${/^[aeiou]/.test(face)?'an':'a'} ${face}. ${scene}`,
        change:fill(change),answer:fill(answer),reverse:fill(reverse),
        fold:`X = edge ${focus+1}. Read X as ${a}–${b} along the ${edge}, then ${p}–${q} across it. Switch back without changing the edge.`,
        roles:m.vertices.map((_,j)=>node+' '+(j+1)),
        links:m.edges.map(([a,b],j)=>{
          const [x,y]=m.borders[j];
          return [`${vertex(a)}–${vertex(b)} ⇔ F${x}–F${y}`,`Follow the ${edge} between two ${node} positions, then cross it between ${face} F${x} and ${face} F${y}.`];
        })};
    });
  }

  // A large mesh has 120 links per situation. Build only the situation
  // being read. The cached rows are immutable just like the smaller sets.
  function detailedCase(fields,buildLinks) {
    let links;
    Object.freeze(fields.roles);
    return Object.freeze({...fields,get links(){
      return links ||= immutable(buildLinks());
    }});
  }

  function resolution(m) {
    // The first twelve samples are original corners. Each added vertex bisects one old edge.
    const cases = [
      ['A ridge in the fog','altitude','m',400,475,
       'Two trail markers are level. A hiker assumes the path was flat.',
       'How much ascent and descent does the middle marker prove?',
       'At least 75 m up and 75 m down. Equal end heights gave zero net rise, hiding the climb.',
       'A higher midpoint rules out a flat walk. It need not be the summit.'],
      ['The missing beat','drum volume','units',8,0,
       'A sound designer samples a travelling beat at three points along a dome. Both end microphones read eight.',
       'Can you draw a continuous band of constant volume through all three microphones?',
       '8 → 0 → 8. The middle microphone breaks the constant band. The two local changes have opposite signs.',
       'One zero cannot distinguish a silent spot from a failed microphone. Swap microphones to test it.'],
      ['The silk sail','thread spacing','mm',6,3,
       'A silk canopy looks evenly woven when you inspect only the original corners.',
       'At the added sample, what happens to the number of equal gaps that fit into 12 mm?',
       'Spacing halves from 6 to 3 mm. At that local spacing, 12 mm fits four gaps instead of two. Both end samples are unchanged.',
       'Four equal gaps across 12 mm give 3 mm per gap. That local measurement says nothing about unmeasured cloth.'],
      ['The lighthouse lens','light transmitted','%',40,85,
       'A glass dome is tested with a uniform beam. The coating passes at a sample if transmission is at most 50%. The two ends pass.',
       'Does the extra measurement overturn the pass for this strip?',
       '40% → 85% → 40%. One reading exceeds 50%, so the strip fails the all-samples test even though both ends pass.',
       'Failure alone does not locate the defect. The sample address distinguishes this spot from another.'],
      ['The midnight ferry','water depth','m',9,4,
       'A miniature ocean chart has two depth marks of 9 m. A toy ferry needs a depth of at least 5 m along the entire arc.',
       'Which reading settles whether this particular arc works?',
       '9 → 4 → 9 m. The midpoint is 1 m too shallow. A single failed point rules out this arc.',
       'Three deep samples would still leave unsampled gaps. They could not guarantee the entire arc.']
    ];
    return cases.map(([title,metric,unit,base,peak,story,change,answer,reverse],i)=>{
      const mid=[12,18,24,31,40][i];
      const ends=m.edges.filter(e=>e.includes(mid)).flat().filter(v=>v<12);
      const focus=m.edges.findIndex(e=>e.includes(mid)&&e.includes(ends[0]));
      const values=m.vertices.map((_,k)=>k===mid?peak:base);
      const [a,b]=ends.map(vertex);
      return detailedCase({title,focus,scene:`${story} Trace ${a}–${vertex(mid)}–${b}. V1–V12 are original corners. V13–V42 are added midpoint samples of ${metric}. The two ends read ${base} ${unit} and the midpoint reads ${peak} ${unit}.`,
        roles:values.map(v=>v+' '+unit), change,answer,reverse,
        fold:`X = ${a}–${b} at the coarse scale. Open X at ${vertex(mid)} and reconstruct both changes. Find all six links touching that midpoint.`,
      },()=>m.edges.map(([a,b])=>[`${vertex(a)} ${values[a]===values[b]?'=':values[a]>values[b]?'>':'<'} ${vertex(b)}`,
          `${metric} at ${vertex(a)} is ${values[a]} ${unit} and at ${vertex(b)} is ${values[b]} ${unit}. ${a<12||b<12?'This is half an original edge.':'This joins two midpoints inside an original triangle.'}`]));
    });
  }

  function wholeness(m) {
    // Distances are computed on the actual graph. Use one pulse per link per round.
    const times = [0];
    for (let t=0; times.filter(Number.isFinite).length < m.vertices.length; t++) {
      for (const [a,b] of m.edges) {
        if (times[a]===t && times[b]===undefined) times[b]=t+1;
        if (times[b]===t && times[a]===undefined) times[a]=t+1;
      }
    }
    const last = Math.max(...times);
    const cases = [
      ['The travelling dawn','beacon',
       'One beacon, V1, lights at beat zero. Each lit beacon stays lit and reaches every neighbour on the next beat. The numbers give the first beat each lights.',
       'If V1 starts two beats late, when is the entire globe lit? What stays fixed?',
       `The last light shifts from beat ${last} to beat ${last+2}. Every arrival shifts by two. All neighbour differences remain unchanged.`,
       'A common delay is consistent with a late start. A shifted recording clock would look the same.',
       'Group the lights by first beat. Expand one group and trace a shortest route to V1 by stepping down one beat each time.',
       i=>'beat '+times[i],(a,b)=>[`|t${a+1} − t${b+1}| = ${Math.abs(times[a]-times[b])}`,'These neighbours light at most one beat apart.']],
      ['A planet of fountains','tank',
       'There are 42 tanks, each holding 10 L. Every tube moves water only between its two ends. No water leaves the globe.',
       'Pump 2 L from V1 to V13, then 1 L from V13 to V3. Which readings change? Check the whole.',
       'V1 = 8, V13 = 11, V3 = 11 litres. The other 39 stay at 10. Every loss meets a gain, so the total stays 420 L.',
       '420 L alone cannot identify the route. Even a different sequence of transfers can end with these readings.',
       'X = total water. Expand X into the three changed readings and 39 unchanged ones. Repeat the argument for any tube.',
       ()=> '10 L', (a,b)=>[`Δ${vertex(a)} + Δ${vertex(b)} = 0`,'For a transfer on just this tube, the changes at its ends cancel.']],
      ['The choir of two colours','voice',
       'A conductor offers just two notes, low or high. Every singer must differ from every neighbour. Try to extend the rule from a single duet to the whole sphere.',
       'Set V1 low and V14 high. Can V13 satisfy both of them?',
       'V13 must be high beside V1 and low beside V14. One triangle already rules out the two-note rule for the whole choir.',
       'Failure somewhere does not locate the conflict. Trace any of the 80 triangles to find a concrete witness.',
       'X = three pairwise differences around one triangle. Expand the last edge that makes two notes insufficient.',
       ()=> 'low or high', (a,b)=>[`${vertex(a)} ≠ ${vertex(b)}`,'These two voices must differ. Test this proposed rule on either adjoining triangle.']],
      ['A night train around the sky','station',
       'Every line has tracks in both directions. Stations exchange messages along any sequence of open lines. Initially the whole network is connected.',
       'Close only the line V1–V13. Does a single closure anywhere on this globe split the timetable into two networks?',
       'V1 → V14 → V13 still works. Every line belongs to a triangle, so a single missing line always has a two-leg detour.',
       'A connected timetable does not imply every direct line is open. Ask about one-hop travel to test that.',
       'Replace each closed direct link in a route by its detour. Explain why the guarantee needs just one closure at a time.',
       ()=> 'open', (a,b)=>[`${vertex(a)} ⇄ ${vertex(b)}`,'Both directions are available before the closure. Either adjoining triangle offers a detour.']],
      ['The constellation loom','knot',
       'A weaver must follow each strand exactly once in one continuous walk. At each knot count strands, including the ones on the far side.',
       'Could a different starting knot allow a single walk to cover all 120 strands?',
       'No. Twelve knots have five strands and thirty have six. Arriving and leaving use pairs. At most two odd knots can be endpoints, leaving ten unpaired.',
       'An even total of 120 strands tells you nothing about the parity at individual knots. Count locally to test the whole.',
       'X = 12 × 5 + 30 × 6 = 240 strand ends. Pair the ends locally and locate the twelve leftovers.',
       i=>i<12?'5 strands':'6 strands', (a,b)=>[`${vertex(a)}–${vertex(b)}`,'One strand contributes one end at each knot. Count both ends once.']]
    ];
    return cases.map(([title,noun,scene,change,answer,reverse,fold,role,link],i)=>detailedCase({
      title,scene,change,answer,reverse,fold,focus:[0,0,1,0,61][i],
      roles:m.vertices.map((_,k)=>noun+' · '+role(k)),
    },()=>m.edges.map(([a,b])=>link(a,b))));
  }

  function flatEdges(n,count) {
    if(n===2) return Array.from({length:count},()=>[0,1]);
    const ring=(start,length)=>Array.from({length},(_,j)=>[start+j,start+(j+1)%length]);
    if(n===count) return ring(0,n);
    return [...ring(0,n/2),...ring(n/2,n/2),...Array.from({length:n/2},(_,j)=>[j,j+n/2])];
  }

  const instructions = {
    circle:['A → B','Name one link between A and B. Try S↑ ⇒ W↓ for sunlight and water left after equal time in matching puddles.','Change A. Predict B, or say what you still need to know.'],
    'half-circle':['A r B · A s B','Hold A and B fixed. Let r and s name different relations.','Can s change while r survives? Rephrasing r still gives one link.'],
    triangle:['AB · BC · CA','Keep all three pairs present. What connects C back to A?','Remove B. Which part of the A–C relationship still holds?'],
    square:['A–B–C · A–D–C','Keep both routes from A to C in view.','Block B. Test the route through D without moving either end.'],
    pentagon:['B–A–E · B–C–D–E','Fix A. Compare it with B and E, then close the far side.','Change one neighbour. Which comparison survives the change?'],
    hexagon:['A–B–C–D · A–F–E–D','Trace all six links. Choose one middle role and name its two neighbours.','Change that mediator. Follow the effect on each side and check the other path.'],
    heptagon:['A–B–C–D–E–F–G–A','Keep one detail at A fixed. Follow the six parts that frame it.','Change its context. What new reading fits the same A?'],
    octagon:['A–B–C–D · H–G–F–E','Align the starts A and H and the ends D and E. Compare the two tracks.','Shift one turning point. Trace where the tracks agree and where they diverge.'],
    prism:['ABC ≈ DEF','Form two triangles. Pair A with D, B with E and C with F.','Change one role. Do all three bridges still match the same order?'],
    cube:['ABCD ≈ EFGH','Close both squares and match A/E, B/F, C/G and D/H.','Test the links on both sides of one changed pair. Which matches hold?'],
    dodecahedron:['F1 | F2','Trace a shared edge and the two pentagons it touches.','Change that boundary once. Predict both outcomes without counting it twice.'],
    icosahedron:['V1–V2 ⇔ F1–F2','Read one edge along its ends, then across its two faces.','Switch from vertices to faces. Check which parts remain adjacent.'],
    geodesic:['V1–V13–V3','Compare two original corners. Add the sample halfway along their arc.','What possibility does the extra sample rule out? Check the neighbouring triangles.'],
    sphere:['X = whole mesh','Choose a rule for the entire mesh. Hold it as X and open one local patch.','Test X at a distant patch. Find a counterexample or explain why the rule holds everywhere.']
  };
  const makers={dodecahedron:architecture,icosahedron:duality,geodesic:resolution,sphere:wholeness};
  function model(id) {
    if (models.has(id)) return models.get(id);
    const mesh=makers[id]?meshData(id):null;
    const examples=mesh?makers[id](mesh):root.FormWaveExamples[id];
    const edges=mesh?mesh.edges:flatEdges(examples[0].roles.length,examples[0].links.length);
    const result=immutable({examples,mesh,edges,key:i=>mesh?vertex(i):String.fromCharCode(65+i),instructions:instructions[id]});
    models.set(id,result);
    return result;
  }
  root.FormWaveModels={model, meshData, instructions:immutable(instructions)};
})(typeof window !== 'undefined' ? window : globalThis);
