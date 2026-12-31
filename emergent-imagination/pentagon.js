// Pentagon Advanced. The two attributes use comparable scales, with no fixed
// step size. All deductions use the spoken links, never the requested verdict.
(function(root, factory){
  if (typeof module !== 'undefined' && module.exports) require('./relations.js');
  const api = factory(root.__relationalPremiseCore);
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Pentagon = api;
})(typeof window === 'undefined' ? globalThis : window, core => {
  'use strict';
  const compass = core.DIRECTIONS;
  const pick = (rng, items) => items[Math.floor(rng.next()*items.length)];
  const name = code => core.direction(code).name;
  const opposite = bits => ((bits << 4) & 255) | (bits >> 4);
  const signs = bits => (bits&1?'N':bits&16?'S':'')+(bits&4?'E':bits&64?'W':'');
  function span(first,n) {
    let result=0;
    for(let i=0;i<n;i++) result|=1<<((first+i)&7);
    return result;
  }

  // Bits mark *guaranteed positive* differences, in order:
  // y, x+y, x, x-y, -y, -x-y, -x, y-x. N says only y>0.
  // NE implies y>0 and x>0. NNE adds y>x, while ENE adds x>y.
  const constraints = compass.map(({index:i})=>i%4===0 ? span(i/2,1) : span((i>>1)-1,i%2?4:3));
  const closure = new Int16Array(256).fill(-1);
  closure[0]=0;
  // Two consistent bounds imply all the bounds between them. No feasible
  // difference has strictly positive projection on opposite normals.
  for(let width=1;width<=4;width++) for(let i=0;i<8;i++){
    const bits=span(i,width);
    for(let sub=bits;sub;sub=(sub-1)&bits) if(closure[sub]<0) closure[sub]=bits;
  }
  function exact(bits){
    const index=constraints.indexOf(bits);
    return index===-1?signs(bits):compass[index].code;
  }
  function arc(masks,start,end){
    // Each step may have arbitrary magnitude. Only guarantees common to
    // every link survive along one path.
    let bits=255;
    for(let i=start;i!==end;i=(i+1)%5)bits&=masks[i];
    return bits;
  }
  function relative(masks,start,end){
    if(start===end)return 0;
    const bits=closure[arc(masks,start,end)|opposite(arc(masks,end,start))];
    if(bits<0)throw Error('Contradictory Pentagon.');
    return bits;
  }
  function ring(letters,codes){
    return {pentagon:true,premiseCount:1,directionResolution:16,letters,
      premises:codes.map((relation,i)=>({subject:letters[i],relation,object:letters[(i+1)%5]}))};
  }
  const render = t => t.premises.map(p=>p.subject+' '+name(p.relation)).join(' ')+'.';
  function read(t,bridge){
    if(!t.pentagon||t.letters.length!==5||new Set(t.letters).size!==5||t.premises.length!==5)
      throw Error('Invalid Pentagon.');
    const masks=t.premises.map(({subject,object,relation},i)=>{
      if(subject!==t.letters[i]||object!==t.letters[(i+1)%5])throw Error('Broken Pentagon link.');
      return constraints[core.direction(relation).index];
    });
    const p=t.letters.indexOf(bridge);
    const lead=relative(masks,0,p);
    const paths=[
      {letters:t.letters.slice(0,p+1),bits:arc(masks,0,p)},
      {letters:[t.letters[0],...t.letters.slice(p).reverse()],bits:opposite(arc(masks,p,0))}
    ];
    return {lead,paths};
  }
  function evaluate(before,now){
    const common=before.letters.filter(l=>now.letters.includes(l));
    const bridge=common[0],from=before.letters[0],to=now.letters[0];
    if(common.length!==1||bridge===from||bridge===to)throw Error('Expected one shared non-lead world.');
    const a=read(before,bridge),b=read(now,bridge);
    const result=a.lead&opposite(b.lead),direction=signs(result);
    return {match:direction.length===2,direction,precise:exact(result),bridge,from,to,
      earlierDirection:signs(a.lead),currentDirection:signs(b.lead),
      deductions:[a,b].map(s=>({paths:s.paths,conclusion:exact(s.lead)}))};
  }

  // These are representatives for one octant. Each row has a primary
  // shared-letter slot (zero based). Rotations and reflections cover all
  // octants. No choice of letter or answer ever changes a direction.
  const representatives = [
    'N N NE NNE WSW 3','N N NE WSW NNE 3','N N NW WSW NNE 2',
    'N NE NW WSW NNE 2','N NW NE NNE WSW 3','N NW NE WSW NNE 3',
    'N NW NW WSW NNE 2','NE N NE NNE WSW 3','NE N NE WSW NNE 3',
    'NE N NW WSW NNE 2','ENE SSW SW SE S 2','ENE SSW SW S SE 2',
    'ENE SSW SW S S 2','ENE SSW SW S SW 2','SSW ENE SE SE S 3',
    'SSW ENE SE S SE 3','SSW ENE SE S S 3','SSW ENE SE S SW 3',
    'SSW ENE SE SW S 3','SSW ENE SW SE S 2','SSW ENE SW S SE 2',
    'SSW ENE SW S S 2','SSW ENE SW S SW 2','NW N NE NNE WSW 3',
    'NW N NE WSW NNE 3','NW N NW WSW NNE 2'
  ];
  let cached;
  function catalogue(){
    if(cached)return cached;
    const states=[];
    for(const row of representatives){
      const parts=row.split(' '),p=Number(parts.pop());
      for(const flip of [1,-1])for(const turn of [0,4,8,12]){
        const indices=parts.map(d=>(turn+flip*core.direction(d).index)&15);
        const codes=indices.map(i=>compass[i].code),m=indices.map(i=>constraints[i]);
        const primary=relative(m,0,p);
        const alt=m.map((_,i)=>relative(m,i,5-p));
        const layout=codes.map(d=>d.length).join('');
        const family=+(signs(primary)==='NE'||signs(primary)==='SW');
        const used=indices.reduce((s,i)=>s|1<<i,0);
        states.push({codes,p,primary,alt,layout,family,used});
      }
    }
    for(const a of states){
      a.next=states.filter(b=>{
        if(signs(a.primary&opposite(b.primary)).length!==2)return false;
        // Both alternate slots must yield exactly one axis, with no
        // accidental second diagonal between any pair of non-shared worlds.
        if(signs(a.alt[0]&opposite(b.alt[0])).length!==1)return false;
        if(a.alt.some(u=>b.alt.some(v=>signs(u&opposite(v)).length===2)))return false;
        // Retain only transitions that also admit the counterbalanced
        // pair of layouts with complementary primary positions.
        const beside=s=>(s.codes[0].length===3)===(s.p===2);
        return beside(a)!==beside(b);
      });
    }
    cached=states;
    return states;
  }
  const metadata=new WeakMap();
  const restart=(n,size,i)=>n===1&&size>=10&&i===5;
  // The two schedules use identical direction classes but opposite primary
  // slots. The choice of schedule, every direction, and all coverage checks
  // are independent of every match draw. Even the next round reads only
  // the schedule, never the last answer or the position of the last bridge.
  function plan(rng,n,size,history=[]){
    const all=catalogue();
    const past=history.map(t=>metadata.get(t));
    const side=past[0]?.side??Math.floor(rng.next()*2);
    // A short carried round can have fewer than N items. The new lanes
    // must alternate from the most recently created lane in that case.
    const family=past.length?(n===1?past[0].pair[0].family:1-past.at(-1).pair[0].family):
      Math.floor(rng.next()*2);
    const initial=Math.min(size,10);
    function step(i,prior,source){
      const reset=restart(n,size,i);
      const parent=reset?null:i<n?past.at(i-n):prior[i-n];
      const first=parent?parent.pair[0].next:all.filter(s=>s.family===(family^(reset?1:i%2)));
      const a=pick(source,first);
      const second=parent?parent.pair[1].next:all;
      const b=pick(source,second.filter(s=>s.layout===a.layout&&s.p!==a.p&&s.family===a.family));
      if(!b)throw Error('Missing complementary Pentagon.');
      return {pair:[a,b],side,reset};
    }
    const schedule=[];
    // Give each schedule the entire compass in a normal ten-trial round.
    // Keep custom session lengths lazy: never allocate a session-sized plan.
    let seed=0x251802;
    const fallback={next:()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)};
    for(let attempt=0;attempt<256;attempt++){
      let left=0,right=0;
      for(let i=0;i<initial;i++){
        const state=schedule[i]=step(i,schedule,attempt<32?rng:fallback);
        left|=state.pair[0].used;right|=state.pair[1].used;
      }
      if(initial<10||left===65535&&right===65535)break;
      if(attempt===255)throw Error('Incomplete Pentagon coverage.');
    }
    return function next(i,target,match){
      const state=schedule[i]||(schedule[i]=step(i,schedule,rng));
      return realise(rng,state,target,match);
    };
  }
  function realise(rng,state,target,match){
    const item=state.pair[state.side];
    const slot=s=>match?s.p:5-s.p;
    const old=target&&metadata.get(target);
    const common=target&&target.letters[slot(old.pair[old.side])];
    const pool=core.LETTERS.filter(l=>!target?.letters.includes(l));
    const letters=item.codes.map((_,i)=>target&&i===slot(item)?common:
      pool.splice(Math.floor(rng.next()*pool.length),1)[0]);
    const trial=ring(letters,item.codes);
    if(state.reset)trial.reseed=true;
    metadata.set(trial,state);
    return trial;
  }
  function example(i){
    return i===0?ring([...'KYXFL'],['NE','E','SE','ENE','SSW']):
      ring([...(i===1?'PRHXV':'PRXHV')],['SW','NW','W','WSW','NNE']);
  }
  const api={plan,restart,render,evaluate,example,name};
  if(typeof module!=='undefined'&&module.exports)api.catalogue=catalogue;
  return Object.freeze(api);
});
