// A spoken ring closes from its last world to its first. Each diagonal
// specifies two strict orders. No distances or point coordinates are used.
(function(root, factory){
  if (typeof module !== 'undefined' && module.exports) require('./relations.js');
  const api = factory(root.__relationalPremiseCore);
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Pentagon = api;
})(typeof window === 'undefined' ? globalThis : window, core => {
  'use strict';
  const names = {NE:'northeast', NW:'northwest', SE:'southeast', SW:'southwest',
    N:'north', S:'south', E:'east', W:'west'};
  const diagonals = ['NE','NW','SE','SW'];
  const slots = [2,3]; // Neither lead can be adjacent to the shared world.
  const pick = (rng, items) => items[Math.floor(rng.next()*items.length)];
  const word = ([v,h]) => (v>0?'N':v<0?'S':'')+(h>0?'E':h<0?'W':'');
  const combine = (a,b) => a.map((v,i)=>v*b[i]<0?v:0);

  function ring(letters, codes) {
    return {pentagon:true, premiseCount:1, directionResolution:4, letters,
      premises:codes.map((relation,i)=>({subject:letters[i], relation, object:letters[(i+1)%5]}))};
  }
  function render(trial) {
    return trial.premises.map(p=>p.subject+' '+names[p.relation]).join(' ')+'.';
  }
  // Follow the actual spoken comparisons in each order. Review never
  // consults generation flags. A path can go round either side of a ring.
  function evaluate(before, now) {
    for (const t of [before,now]) {
      if (!t.pentagon || t.letters.length!==5 || new Set(t.letters).size!==5 ||
          t.premises.length!==5 || t.premises.some((p,i)=>!diagonals.includes(p.relation) ||
          p.subject!==t.letters[i] || p.object!==t.letters[(i+1)%5])) throw Error('Invalid Pentagon.');
    }
    const common = before.letters.filter(l=>now.letters.includes(l));
    const bridge = common[0], from = before.letters[0], to = now.letters[0];
    if (common.length!==1 || bridge===from || bridge===to) throw Error('Expected one shared non-lead world.');
    const edges = [...before.premises,...now.premises];
    const axes = ['N','E'].map((positive,k)=>{
      const next = new Map();
      for (const {subject:a,relation,object:b} of edges) {
        const [high,low] = relation[k]===positive?[a,b]:[b,a];
        if (!next.has(high)) next.set(high,[]);
        next.get(high).push(low);
      }
      function path(a,b,seen=[]) {
        if (seen.includes(a)) throw Error('Contradictory Pentagon.');
        if (a===b) return [b];
        for (const n of next.get(a)||[]) {
          const rest = path(n,b,[...seen,a]);
          if (rest) return [a,...rest];
        }
      }
      // A directed cycle is possible only within a single ring.
      for (const t of [before,now]) {
        if (t.premises.every(p=>p.relation[k]===t.premises[0].relation[k])) throw Error('Contradictory Pentagon.');
      }
      const sign = a=>path(a,bridge)?1:path(bridge,a)?-1:0;
      const forward = path(from,to), backward = path(to,from);
      return {value:forward?1:backward?-1:0, path:forward||backward?.reverse()||[],
        earlier:sign(from), current:sign(to)};
    });
    const direction = word(axes.map(a=>a.value));
    return {match:direction.length===2, direction, bridge, from, to,
      earlierDirection:word(axes.map(a=>a.earlier)), currentDirection:word(axes.map(a=>a.current)),
      vertical:axes[0].path, horizontal:axes[1].path};
  }

  // For each axis the two simple paths to a pivot run in opposite senses
  // around the ring. A path proves an order only when every step agrees.
  function describe(codes,pivot) {
    const paths=[];
    const ranks = codes.map((_,i)=>{
      if (i===pivot) return [0,0];
      const rotated = codes.slice(i).concat(codes.slice(0,i));
      const cut = (pivot-i+5)%5;
      return ['N','E'].map((positive,k)=>{
        const signs = rotated.map(d=>d[k]===positive?1:-1);
        const front = signs.slice(0,cut).every(s=>s===signs[0]);
        const back = signs.slice(cut).every(s=>s===signs[cut]);
        if (i===0) paths.push(Number(front)-Number(back));
        return front?signs[0]:back?-signs[cut]:0;
      });
    });
    // Exactly one path per axis, on complementary arcs, makes all five
    // edges indispensable to the diagonal.
    return {codes,pivot,lead:ranks[0],ranks,strong:paths[0]*paths[1]===-1};
  }
  function miss(a,b) {
    if (word(combine(a.lead,b.lead)).length!==1) return false;
    // Reject incidental full diagonals elsewhere between the two worlds.
    return !a.ranks.some(u=>b.ranks.some(v=>u[0]*v[0]<0 && u[1]*v[1]<0));
  }
  let bank;
  function templates() {
    if (bank) return bank;
    const strong=[];
    for (let n=0;n<1024;n++) {
      const codes = Array.from({length:5},(_,i)=>diagonals[(n>>(2*i))&3]);
      if ([0,1].some(k=>codes.every(d=>d[k]===codes[0][k]))) continue;
      const [a,b] = slots.map(i=>describe(codes,i));
      a.other=b; b.other=a;
      for (const option of [a,b]) if (option.strong) strong.push(option);
    }
    // Keep only states that can sustain either answer indefinitely, even
    // with 0% or 100% match probability. No run-time rejection loop.
    const playable = strong.filter(a=>strong.some(b=>miss(a,b)));
    const opposed = a=>a.codes[a.pivot-1].split('').every((d,k)=>d!==a.codes[a.pivot][k]);
    // Even when a pivot lacks a same-side successor, the same ring
    // remains playable if its other interior slot can serve next time.
    const extra = strong.filter(b=>!playable.includes(b) && playable.includes(b.other));
    const byCode = new Map();
    for (const a of playable) {
      const id = a.codes.join('');
      if (!byCode.has(id)) byCode.set(id,[]);
      byCode.get(id).push(a);
      // Vary the links adjacent to the bridge on both verdicts. A player
      // must look beyond those four words to distinguish paired examples.
      a.special = extra.filter(b=>combine(a.lead,b.lead).every(Boolean) && b.codes.some(d=>!a.codes.includes(d)));
      a.opposed = opposed(a);
      a.specialMiss = a.opposed ? playable.map(b=>b.other).filter(b=>b.codes[b.pivot-1]===b.codes[b.pivot] && miss(a,b)) : [];
      a.reverse = a.codes[a.other.pivot]===a.codes[a.other.pivot-1] ? playable.filter(b=>opposed(b) && b.codes.some(d=>!a.codes.includes(d)) &&
       (a.other.strong?combine(a.other.lead,b.lead).every(Boolean):miss(a.other,b))) : [];
      a.hits=[]; a.hard=[]; a.swap=[[],[]]; a.earlierSwap=[];
      for (const b of playable) {
        if (miss(a,b)) a.hard.push(b);
        if (!combine(a.lead,b.lead).every(Boolean)) continue;
        if (b.codes.some(d=>!a.codes.includes(d))) a.hits.push(b);
        if (miss(a.other,b)) a.earlierSwap.push(b);
        if (miss(a,b.other)) a.swap[Number(b.other.lead.every(Boolean))].push(b);
      }
      if (a.opposed && (!a.special.length || !a.specialMiss.length)) throw Error('Missing paired Pentagon cases.');
      if (!a.hits.length || !a.hard.length || a.swap.some(pool=>!pool.length)) {
        throw Error('Incomplete Pentagon transition table.');
      }
    }
    return bank={playable,byCode};
  }
  function letters(rng,excluded=[],shared=null) {
    const pool = core.LETTERS.filter(l=>!excluded.includes(l));
    return Array.from({length:5},(_,i)=>i===shared?.pivot?shared.letter:
      pool.splice(Math.floor(rng.next()*pool.length),1)[0]);
  }
  function warmup(rng) {
    return ring(letters(rng),pick(rng,templates().playable).codes);
  }
  function generate(rng,target,match) {
    const {byCode} = templates();
    const options = byCode.get(target.premises.map(p=>p.relation).join(''));
    if (!options) throw Error('Start with a generated Pentagon.');
    const fresh = options.filter(x=>x.pivot!==target.incoming);
    const a = pick(rng,fresh.length?fresh:options);
    let source=a, b;
    // Half the draws use direct contrasts. When both ends can change,
    // favour swapping the earlier pivot to balance the two ends overall.
    if (rng.next()<.5) {
      // The very same five directions give opposite verdicts when the
      // two interior worlds trade places. Mix incomplete and same-side lures.
      // Vary which ring supplies the decisive comparison. The earlier
      // prompt stays untouched. Only the choice of shared letter changes.
      if (a.earlierSwap.length && rng.next()<.90) {
        b = pick(rng,a.earlierSwap);
        if (!match) source=a.other;
      } else {
        b = pick(rng,pick(rng,a.swap));
        if (!match) b=b.other;
      }
    } else {
      // Two full local proofs can still leave one axis unresolved. These
      // misses break predictable alternation of the inferred directions.
      const choices = match?a.hits:a.hard;
      const flexible = choices.filter(x=>byCode.get(x.codes.join('')).length>1);
      if (a.reverse.length && a.other.strong===match) {
        source=a.other;
        b=pick(rng,a.reverse);
      } else if (a.opposed) b=pick(rng,match ? a.special : a.specialMiss);
      else b=pick(rng,flexible.length && rng.next()<.5?flexible:choices);
    }
    const bridge = target.letters[source.pivot];
    const trial = ring(letters(rng,target.letters,{letter:bridge,pivot:b.pivot}),b.codes);
    trial.incoming=b.pivot;
    const proof=evaluate(target,trial);
    if (proof.match!==match || !proof.direction) throw Error('Invalid Pentagon transition.');
    return trial;
  }
  function example(i) {
    return i===0?ring([...'KYNFL'],['NE','SE','NW','NE','NW']):
      ring([...(i===1?'PRNHV':'PRHNV')],['NE','NW','SE','NE','NE']);
  }
  return Object.freeze({warmup,generate,evaluate,render,example,name:code=>names[code]});
});
