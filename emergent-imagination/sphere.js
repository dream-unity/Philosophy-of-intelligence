// Pentagon Advanced — Sphere. The catalogue stores constraints only.
// Each item contains ten closed loops, resolved bearings in elevation order
// and masks for reversing individual loops (bit 10 reflects elevation).
// A mask is admitted only if all 50 spoken cues remain distinct and cover
// the 16 bearings, 7 elevation levels and both poles after cyclic encoding.
(function(root){
'use strict';
const catalogue=[
["VONFMZMJFODMGYLPWXBLAXLWBUWIXBEHXTIRISQTKQITSCJTFV",[84,61,48,100,32,44,24,15,12,56,66,73,30,38,75,104,76,88,36,20,52,16,96,108,72,112,84,57,106,45,29,3,17,32,55,51,75,21,111,27,59,60,58,107,72,70,1,0,113,0],[0]],
["ZUFCVXVNCUOSCPUGHPSYESHYPWPBRTKMBAFILFMADLZNQJNLQZ",[79,18,9,0,48,68,87,6,49,40,54,64,106,99,93,77,2,57,31,113,42,82,47,86,89,109,33,102,95,112,110,90,78,3,19,23,14,81,91,85,97,108,56,24,52,20,36,80,28,96],[0,16,785,1024,1040,1809]],
["VAZWYUWAYZXGFIAEGQFADSACQPSCRQTOKNQHKQONMKBLJWLVBI",[28,96,22,62,4,34,105,112,79,71,59,53,25,26,20,23,74,35,41,80,92,103,47,60,40,56,58,102,111,73,100,68,30,44,16,32,12,85,88,52,75,15,63,45,113,1,94,69,101,10],[0,1]],
["HDXCILXIDCMDXCIVIDCBSPICGATQYGFNGZKWNROZJREUZPRUBZ",[4,40,20,64,80,48,92,12,8,36,61,52,22,95,89,49,40,23,5,27,113,28,55,6,67,63,108,62,110,24,38,98,112,96,96,41,19,38,93,18,88,90,108,72,44,60,56,76,101,105],[0,128]],
["DAVTOSPVOAUWCYANHYWJFHJIYMIHYJXILZGQIEGRBKTENCTNKE",[64,52,58,56,4,7,8,12,8,76,57,32,31,13,19,35,102,55,92,112,72,100,96,16,60,28,44,88,68,104,85,89,61,5,97,48,63,6,36,39,40,113,24,11,77,79,42,66,59,51],[0,64]],
["PUXKIQXTKAHGTSXNMGZJLZMJGYGMWZCGVBDFREODXEDROTSREO",[112,84,57,106,45,63,72,89,107,85,113,65,67,5,18,61,51,12,44,12,36,96,52,55,80,60,8,5,28,40,35,23,98,59,30,16,32,84,72,100,68,104,108,28,48,82,23,62,85,75],[0]],
["SXMZKBMKXZLMTYNRWTNMVWNJMDOJIWQIFECUCHGFPHFCGAHCRK",[88,72,28,32,12,44,0,4,84,56,83,58,81,28,70,97,109,68,48,52,36,64,100,82,80,103,96,112,35,111,32,105,76,92,89,54,50,75,53,31,16,41,63,73,7,60,113,16,45,29],[0]],
["TQDIWLIQWDPZSVDEUVGSBHFMSROFSHAHOCXYOXHCKJHNWZNEJW",[76,96,100,20,56,24,40,92,64,108,112,88,61,110,33,17,7,21,36,59,68,48,58,60,0,13,12,8,12,72,91,86,31,51,26,44,113,28,9,71,52,53,14,32,45,69,91,33,27,67],[0]],
["DCLAWVACWLZWXBCJGBYWHYRBKEFOTYINTPMUPNMTQPSTNBLSNP",[60,16,96,100,72,104,68,88,44,28,90,81,27,21,65,35,102,55,92,112,57,32,31,13,19,40,113,24,11,77,48,63,6,36,39,25,82,25,110,49,64,52,58,56,4,7,8,12,8,76],[0]],
["OWNGZXGWZNUTESNFKSLEHMCBEJICEMRMYVEPYEMVADQEWZQODW",[68,104,108,28,48,16,32,84,72,100,112,80,53,102,41,25,15,29,44,51,76,56,50,52,8,5,4,0,4,64,21,59,77,99,5,60,61,6,40,37,36,113,20,1,79,79,7,106,55,88],[0,512]],
["JNLQZDLZNQILFMAKMBAFWPBRTESHYPGHPSYOSCPUXVNCUZUFCV",[20,36,80,76,96,64,108,104,24,52,23,47,81,91,39,62,60,32,0,19,110,33,80,68,112,30,82,29,86,92,77,10,57,20,113,55,64,81,99,93,84,59,56,100,40,44,16,9,12,48],[0,4]],
["WBTXZGTZBXAXLTFJQFIVRHIUFOMCHPENYCSKYSNCDNYCBIBYQC",[108,64,92,40,24,56,20,100,96,76,93,30,23,47,85,112,88,61,110,33,17,7,21,36,59,52,53,14,32,45,44,113,28,9,71,83,25,98,47,27,13,12,8,12,72,68,48,58,60,0],[0]],
["NIKOBJUBKHQSWLHVGLMCFLCGMAMEDLRTELMZMYLXPJMXYSXJYM",[17,7,21,36,59,112,88,61,110,33,44,113,28,9,71,52,53,14,32,45,88,62,17,87,82,68,48,58,60,0,13,12,8,12,72,22,54,51,46,47,76,96,100,20,56,24,40,92,64,108],[0]],
["FMVROBVOMRXCRUVPNUZRIAKGRWRKQAEASJHDHYJALTCJUNJTUC",[16,32,92,72,108,76,104,100,20,48,113,24,51,2,79,95,105,91,76,53,44,96,60,57,80,52,8,11,20,40,25,81,25,46,50,72,112,88,107,45,47,44,14,55,56,29,70,29,102,1],[0]],
["PDFSMODSHQXQSNHUSVNQIRNKEZKRENCWBTNGTWNBATJLYVLHJP",[89,55,31,51,26,13,12,8,12,72,68,48,58,60,0,44,113,28,9,71,52,53,14,32,45,42,106,17,90,34,56,20,100,96,76,108,64,92,40,24,33,110,61,88,112,59,36,21,7,17],[0]],
["PLJSKVKGSLRLAHGCQAGLMYQDWNQWYDTFZBDEZUBIXOSRUASUOR",[72,92,101,104,60,16,55,52,0,68,99,26,85,34,62,112,39,37,99,86,59,53,108,76,108,18,106,79,51,25,113,20,57,10,77,63,40,25,11,21,12,40,28,64,80,48,84,4,8,44],[0]],
["DSBEZFBZSECEVNZWVOTIJVHKXQXHPVLVAPXRMGYXUYMXGNBYXE",[104,76,88,36,20,52,16,96,108,72,55,49,8,40,8,113,67,65,15,18,101,30,85,10,80,84,61,48,100,32,44,24,15,12,56,94,105,35,90,3,63,72,89,107,85,112,84,57,106,45],[0]],
["AHUMGSUGHMJMGCUNZILMQTFLXYPFXTDBOEXKVXORWRIOZGIZRO",[0,85,29,105,81,60,0,3,28,32,36,104,52,49,88,64,112,80,99,37,39,36,6,63,48,47,19,46,86,26,87,97,83,68,61,113,16,59,10,71,100,64,84,40,24,56,28,108,96,68],[0]],
["MOHTFNTOFHAGUVTJTUZGEBSTQKLQSWRXLSICLIXSYDPXLHLDNP",[52,88,8,12,32,0,44,16,68,84,53,50,58,81,16,113,73,75,13,26,108,76,108,51,61,57,64,95,109,83,112,84,63,110,43,22,64,29,88,94,48,96,46,104,4,40,28,60,27,44],[0]],
["KERZMTMEJRAXDPRUVSPGWVPHSFVBCIYBIVCQLOCBNOBLCEULKB",[48,96,46,104,4,40,28,60,27,44,55,56,54,103,68,100,112,100,101,42,13,84,91,2,73,84,68,16,44,0,32,12,8,88,52,47,89,31,85,1,113,20,63,14,75,91,101,87,72,49],[0]],
["VYSXMBSMYXOXSYQTIYXKLIZCGWCIGZFDZRANRJEDHUPERKULPR",[12,32,28,72,88,56,84,4,0,44,59,68,85,103,81,65,14,61,24,113,28,19,63,22,95,49,100,50,98,24,42,110,112,96,96,94,23,53,41,17,52,48,68,109,97,80,82,100,64,36],[0]],
["NWQIVRAVKEPUJTVMJVUTOJSLZHSZJLGSJYLCLBXYDXFYBVEYXQ",[59,104,58,106,20,34,110,112,108,108,84,68,16,44,0,32,12,8,88,52,89,19,93,53,77,92,90,104,76,40,56,60,72,111,107,111,6,29,88,17,49,72,87,101,91,75,14,63,20,113],[0]],
["EMVBFYBMFVUQVNZTXZVCGVXCZOAVZILKSZPWKPSJDRHBJXJHMR",[64,108,104,24,52,20,36,80,76,96,83,109,95,64,57,113,28,55,6,67,29,53,58,62,23,76,112,92,111,33,35,32,2,59,60,102,17,26,27,97,56,12,15,24,44,32,100,48,61,84],[0]],
["FCOPHZPCHOWDPQOEOIQDBGKMOJGMLAXTAMYNAYTRSYRATUVAQW",[44,8,4,84,48,80,64,28,40,12,16,55,52,0,68,72,92,101,104,60,5,83,25,62,106,81,103,85,68,59,113,24,61,14,65,82,63,69,27,89,100,112,100,99,46,44,9,58,56,57],[0]],
["AEJQMFMEGJWMNVUINUMVXYOHUZHYBLTBHLYRLSKHCLDSHPADQS",[48,96,46,104,4,40,28,60,27,44,81,10,64,38,93,61,51,108,76,108,26,13,75,73,113,52,88,8,12,32,0,44,16,68,84,53,77,23,87,1,43,110,63,84,112,83,109,95,64,57],[0]],
["RCFWKSEOWCZMCPTHPMTCNPIGXVAGPYBALYGQYAGLUJDRLMJODL",[47,79,21,62,55,57,108,58,106,16,34,102,112,104,104,102,63,87,34,59,51,76,93,111,89,73,6,53,16,113,36,8,12,92,48,80,64,20,40,4,60,56,76,101,105,88,90,108,72,44],[0]],
["VAZWYUWAYZXGFIAEGQFADSACQPSCRQTOKNQHKQONMKBLJWLVBI",[88,48,22,62,9,34,110,112,108,108,59,104,58,106,20,109,87,9,44,81,92,90,104,76,40,56,60,72,111,107,84,68,16,44,0,32,12,8,88,52,75,14,63,20,113,49,72,87,101,91],[0]],
["WOPUVLEDCPJPEKDGKPDEZERXMQRYMEAMFYTSFNIMBNMFIHNVMI",[46,98,112,100,100,53,104,54,102,28,32,4,8,88,60,92,76,16,36,0,31,58,48,24,95,69,2,49,28,113,63,72,89,107,85,71,61,98,27,67,56,52,72,97,101,84,86,104,68,40],[0]],
["KYOGBIGYBOSRBQYDQULNFLWNJALVWJCTMVJZXHPMEMGXPLXMPG",[61,15,102,47,38,113,20,63,14,75,91,101,87,72,49,33,57,6,89,47,32,68,96,82,84,99,103,64,52,48,42,102,112,100,100,51,96,50,98,28,40,4,0,80,60,92,76,24,36,8],[0]],
["TZEUVOEVZUIEBVUGECXWLXEWCKCYDSFCDMSJMANQRPNHQXPHGE",[111,23,94,49,86,40,76,104,90,92,107,111,72,60,56,32,12,8,88,52,84,68,16,44,0,16,51,73,2,91,101,108,112,41,109,44,99,64,80,83,28,35,61,67,5,48,113,28,47,31],[0,1]],
["VEYXQDXFYBCLBXYGSJYLHSZJLOJSLZMJVUTPUJTVRAVKENWQIV",[75,15,63,22,113,49,73,83,101,106,109,38,31,88,33,24,60,72,111,74,92,90,102,95,40,70,35,94,53,77,2,12,8,104,52,84,68,62,44,0,34,105,112,86,71,59,5,26,37,20],[0,1023,2015,2047]],
["VAZWYUWAYZXGFIAEGQFADSACQPSCRQTOKNQHKQONMKBLJWLVBI",[38,96,22,62,5,34,105,112,79,71,59,53,25,26,20,109,74,35,41,83,92,103,47,60,40,56,58,102,111,73,100,68,30,44,16,32,12,85,88,52,75,15,63,45,113,1,94,69,101,10],[0]],
["VEYXQDXFYBCLBXYGSJYLHSZJLOJSLZMJVUTPUJTVRAVKENWQIV",[75,15,63,22,113,49,73,83,101,106,61,38,31,88,17,24,60,72,111,74,92,90,102,95,40,70,35,94,53,77,2,12,8,104,52,84,68,62,44,0,34,105,112,86,71,59,5,26,37,20],[0,1023,2047]],
["XJHMRDRHBJWKPSJLKSZPOAVZIGVXCZTXZVCUQVNZYBMFVEMVBF",[32,87,18,101,84,56,12,15,22,44,102,17,38,27,97,35,0,2,109,73,74,112,92,111,33,47,53,26,62,37,113,13,52,7,66,83,94,71,77,41,20,36,63,76,96,50,108,88,40,4],[0,512,1025]],
["VAZWYUWAYZXGFIAEGQFADSACQPSCRQTOKNQHKQONMKBLJWLVBI",[38,48,22,62,5,34,105,112,79,71,59,53,25,26,20,109,74,35,41,83,92,103,47,60,40,56,58,102,111,73,100,68,30,44,16,32,12,85,88,52,75,15,63,45,113,1,94,69,101,10],[0]]
];
const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const worlds=Object.fromEntries('Linguistic evolution|Botanical branching|Credit expansion|Genetic expression|Emotional contagion|Wildfire propagation|Glacial movement|Habit formation|Ink diffusion|Traffic congestion|Gravitational attraction|Swarm intelligence|Population migration|Neural synchronisation|Ocean circulation|Political polarisation|Quantum uncertainty|Radio transmission|Musical improvisation|Oceanic tides|Urban development|Viral information diffusion|Crystal formation|Molecular resonance|Audience attention|Stellar collapse'.split('|').map((w,i)=>[alphabet[i],w]));
const bearings='N NNE NE ENE E ESE SE SSE S SSW SW WSW W WNW NW NNW'.split(' ');
const labels='north north-northeast northeast east-northeast east east-southeast southeast south-southeast south south-southwest southwest west-southwest west west-northwest northwest north-northwest'.split(' ');
const grades=['steep descending','descending','slight descending','level','slight ascending','ascending','steep ascending'];
const name=c=>c>=112?(c===112?'zenith':'nadir'):labels[c%16]+' '+grades[c>>4];
const short=c=>c>=112?name(c):bearings[c%16]+(c>=64?'+':'')+((c>>4)-3);
function tokens(c){
  return c>=112?[name(c)]:[bearings[c%16],grades[c>>4]];
}
// A half turn preserves abbreviation length. The same rule therefore
// encodes and decodes each entire loop without changing any predecessor.
function resolve(row){
  return row.map((x,i)=>{
    const prev=row[(i+4)%5], keepUp=prev===112||(prev<112&&prev%2===1);
    return x>=112||(x>>4)===3||(x>=64)===keepUp?x:x^8;
  });
}
function ring(letters,raw){
  const premises=raw.map((cue,i)=>({subject:letters[i],object:letters[(i+1)%5],relation:short(cue),cue}));
  return {pentagon:true,sphere:true,letters,premises,premiseCount:1,directionResolution:114};
}
function render(t){return t.premises.map(p=>p.subject+' '+name(p.cue)).join(' ')+'.'}
function read(t){
  const {premises,letters}=t;
  if(!t.sphere||letters.length!==5||new Set(letters).size!==5||premises.length!==5)throw Error('Invalid Sphere trial');
  const raw=premises.map(({subject,object,relation,cue},i)=>{
    if(!alphabet.includes(subject)||subject!==letters[i]||object!==letters[(i+1)%5]||
       !Number.isInteger(cue)||cue<0||cue>=114||relation!==short(cue))throw Error('Broken Sphere link');
    return cue;
  });
  return resolve(raw).map((c,i)=>[letters[i],c,letters[(i+1)%5]]);
}
// All constraints are strict homogeneous linear inequalities. Scores
// can be translated and scaled so x>=0 and sum(x)<=1. Maximise a common
// margin t subject to t <= row.x. A positive optimum is feasibility.
// Start at the zero vertex. Bland's rule avoids cycling at that vertex.
function feasible(rows,n){
  const m=rows.length+1, rhs=n+1;
  const a=rows.map(row=>{
    const line=new Float64Array(rhs+1);
    for(let j=0;j<n;j++)line[j]=-row[j];
    line[n]=1;
    return line;
  });
  const sum=new Float64Array(rhs+1).fill(1);sum[n]=0;
  const objective=new Float64Array(rhs+1);objective[n]=-1;
  a.push(sum,objective);
  const basic=Array.from({length:m},(_,i)=>rhs+i);
  const free=Array.from({length:rhs},(_,i)=>i);
  for(let step=0;step<4096;step++){
    if(objective[rhs]>1e-8)return true;
    let c=-1;
    for(let j=0;j<rhs;j++)if(objective[j]<-1e-9&&(c<0||free[j]<free[c]))c=j;
    if(c<0)return false;
    let u=-1,limit=Infinity;
    for(let i=0;i<m;i++)if(a[i][c]>1e-9){
      const r=a[i][rhs]/a[i][c];
      if(r<limit-1e-10||(Math.abs(r-limit)<1e-10&&basic[i]<basic[u])){u=i;limit=r}
    }
    if(u<0)throw Error('Unbounded Sphere model');
    const pivot=a[u],inv=1/pivot[c];
    pivot[c]=0;
    for(let j=0;j<=rhs;j++)pivot[j]*=inv;
    for(let i=0;i<=m;i++){
      const dest=a[i],v=dest[c];
      if(i===u||Math.abs(v)<1e-12)continue;
      for(let j=0;j<=rhs;j++)dest[j]-=v*pivot[j];
      dest[c]=-v*inv;
    }
    pivot[c]=inv;
    [free[c],basic[u]]=[basic[u],free[c]];
  }
  throw Error('Unresolved Sphere model');
}
function solve(edges,from,to,skip=-1,relax=false){
  const letters=[...new Set(edges.flatMap(([a,c,b])=>[a,b]))],n=3*letters.length;
  const offset=x=>3*letters.indexOf(x);
  function diff(a,b,i,sign){
    const r=new Int8Array(n);r[offset(a)+i]=sign;r[offset(b)+i]=-sign;return r;
  }
  const rows=[];
  function greater(x,y){rows.push(x.map((v,j)=>v-y[j]))}
  edges.forEach(([a,c,b],i)=>{
    if(i===skip)return;
    const d=c<112?bearings[c%16]:'',g=c>=112?(c===112?2:-2):(c>>4)-3;
    const horizontal=[...new Set(d)].map(k=>diff(a,b,'NS'.includes(k)?1:0,'EN'.includes(k)?1:-1));
    rows.push(...horizontal);
    if(d.length===3)greater(horizontal[0],horizontal[1]);
    if(!g)return;
    const z=diff(a,b,2,Math.sign(g));rows.push(z);
    if(!relax)for(const h of horizontal){
      if(Math.abs(g)===1)greater(h,z);
      if(Math.abs(g)===3)greater(z,h);
    }
  });
  if(!feasible(rows,n))throw Error('Inconsistent Sphere clues');
  if(!from)return true;
  // Strict inequalities define an open set. A tie would admit both signs.
  function sign(i,pos,neg){
    const plus=feasible([...rows,diff(from,to,i,1)],n);
    const minus=feasible([...rows,diff(from,to,i,-1)],n);
    if(!plus&&!minus)throw Error('Indeterminate Sphere comparison');
    return plus&&minus?'':plus?pos:neg;
  }
  return sign(1,'N','S')+sign(0,'E','W');
}
function evaluate(before,now){
  const from=before.letters[0],to=now.letters[0];
  const shared=before.letters.filter(l=>now.letters.includes(l));
  if(!shared.length||shared.includes(from)||shared.includes(to))throw Error('Invalid Sphere overlap');
  const edges=read(before).concat(read(now));
  const direction=solve(edges,from,to),match=direction.length===2;
  const result={sphere:true,match,direction,from,to,shared,
    resolved:edges.map(([l,c,r])=>l+' '+short(c)+' '+r)};
  if(match){
    result.withoutGrade=solve(edges,from,to,-1,true);
    result.deletions=edges.map((_,i)=>solve(edges,from,to,i));
  }
  return result;
}
const rand=(rng,n)=>Math.floor(rng.next()*n);
function shuffle(arr,rng){
  for(let i=arr.length-1;i>0;i--){
    const j=rand(rng,i+1);[arr[i],arr[j]]=[arr[j],arr[i]];
  }
  return arr;
}
function build(index,mask=0,turn=0,flip=false,reverse=false,key=alphabet){
  const [names,relations]=catalogue[index],trials=[];
  for(let i=0;i<10;i++){
    let letters=Array.from(names.slice(i*5,i*5+5),l=>key[alphabet.indexOf(l)]);
    const backwards=!!(mask&(1<<i));
    if(backwards)letters=[letters[0],...letters.slice(1).reverse()];
    let row=relations.slice(i*5,i*5+5);
    if(backwards)row.reverse();
    row=row.map(c=>{
      const invert=!!(mask&1024)!==backwards;
      if(c>=112)return invert?225-c:c;
      const grade=invert?6-(c>>4):c>>4;
      return 16*grade+((turn*4+(flip?-c:c)+(backwards?8:0))&15);
    });
    trials.push(ring(letters,resolve(row)));
  }
  return reverse?trials.reverse():trials;
}
// Each tuple is a catalogue index, a valid traversal and its draw weight.
// Pair every traversal with its reverse. Each of the nine positions then
// has 800 diagonals across 1800 draws. No answers enter the solver.
const orders=[[25,"1203456789",1],
[25,"1203456798",1],
[25,"2103456789",1],
[25,"2103456798",1],
[27,"5674321098",1],
[27,"6574321098",1],
[31,"1203456789",1],
[31,"1203546789",1],
[31,"2103456789",1],
[31,"2103546789",1],
[31,"4530129867",1],
[31,"4530129876",1],
[31,"5430129867",1],
[31,"5430129876",1],
[34,"1203456789",1],
[34,"1203546789",1],
[34,"2103456789",1],
[34,"2103546789",1],
[34,"4530129867",1],
[34,"4530129876",1],
[34,"5430129867",1],
[34,"5430129876",1],
[7,"1098765432",1],
[10,"0123456789",2],
[10,"0123456798",2],
[15,"0123456789",1],
[15,"1023456789",1],
[18,"0123475689",1],
[18,"0123476598",1],
[18,"0123478956",1],
[30,"0123456789",1],
[32,"0123456789",1],
[33,"0123456789",1],
[33,"1023456789",1],
[33,"6754321089",1],
[33,"6754321098",1],
[33,"7654321089",1],
[33,"7654321098",1],
[0,"0123456789",1],
[0,"0123456798",1],
[0,"1023456789",1],
[0,"1023456798",1],
[3,"0123456789",1],
[6,"0123456789",1],
[6,"0123456798",1],
[6,"0124356789",1],
[6,"0124356798",1],
[6,"1023456789",1],
[6,"1023456798",1],
[6,"1024356789",1],
[6,"1024356798",1],
[8,"0123456789",1],
[8,"0123456798",1],
[8,"1023456789",1],
[8,"1023456798",1],
[11,"0123456789",1],
[11,"0123456798",1],
[11,"3421098756",1],
[11,"3421098765",1],
[11,"4321098756",1],
[11,"4321098765",1],
[18,"0123456789",1],
[18,"0123465789",1],
[24,"0123456789",1],
[24,"0123456798",1],
[24,"1023456789",1],
[24,"1023456798",1],
[33,"4321098567",1],
[33,"4321098576",1],
[0,"0123456987",1],
[0,"1023456987",4],
[3,"0123456987",1],
[6,"0123456987",2],
[6,"0124356987",1],
[6,"1023456987",2],
[6,"1024356987",2],
[7,"7865432109",3],
[7,"8765432109",1],
[8,"0123456987",1],
[8,"1023456987",3],
[11,"0123456987",1],
[16,"6543201987",1],
[16,"6543210987",1],
[18,"0123465987",1],
[27,"6543210987",1],
[33,"4321098765",2],
[13,"0132965478",1],
[13,"0132968745",1],
[13,"0132968754",1],
[31,"7645301298",1],
[31,"7654301298",1],
[34,"7645301298",1],
[34,"7654301298",1],
[1,"0123456789",4],
[7,"3210987645",1],
[7,"3210987654",1],
[12,"0123456789",1],
[12,"0123498765",1],
[13,"0132987654",1],
[16,"0123456789",1],
[16,"0123456798",1],
[16,"0123489756",1],
[16,"0123489765",1],
[16,"0198765423",1],
[16,"0198765432",1],
[16,"1023456789",1],
[16,"1023456798",1],
[16,"1023489756",1],
[16,"1023489765",1],
[16,"1098765423",1],
[16,"1098765432",1],
[19,"0123456789",1],
[19,"0123456798",1],
[19,"1023456789",1],
[19,"1023456798",1],
[20,"0123456789",2],
[20,"1023456789",2],
[21,"0123456789",1],
[22,"0123456789",2],
[22,"0123456798",2],
[23,"0123456789",1],
[23,"0123456798",1],
[27,"0123456789",1],
[27,"1098765432",1],
[7,"3210987456",3],
[9,"0123645789",8],
[11,"1098765432",3],
[11,"6543210987",3],
[13,"0132987456",1],
[16,"0198432567",2],
[16,"0198432657",2],
[16,"0198756234",2],
[16,"0198765234",2],
[16,"1098432567",2],
[16,"1098432657",2],
[16,"1098756234",2],
[16,"1098765234",2],
[19,"0123456897",4],
[19,"0123456987",4],
[19,"1023456897",4],
[19,"1023456987",4],
[21,"0123456987",8],
[23,"0123456897",6],
[23,"0123456987",1],
[12,"0123654789",1],
[13,"0123456987",1],
[13,"1023456987",1],
[27,"2310987456",1],
[27,"3210987456",1],
[4,"0123456789",10],
[4,"1023456789",10],
[5,"0123456789",7],
[5,"0123546789",7],
[5,"1023456789",7],
[5,"1023546789",7],
[7,"0123456789",4],
[7,"5432109876",4],
[9,"0123456789",10],
[12,"0123654987",7],
[13,"0123456789",1],
[13,"1023456789",1],
[16,"3201984567",3],
[16,"3201987654",3],
[16,"3210984567",3],
[16,"3210987654",3],
[27,"2310987654",4],
[27,"3210987654",4],
[33,"1098765432",4],
[13,"0123457869",11],
[13,"0123457896",11],
[13,"0123547869",3],
[13,"0123547896",1],
[13,"0132874569",11],
[13,"1023457869",11],
[13,"1023457896",11],
[13,"1023547869",11],
[13,"1023547896",11],
[3,"2103456789",4],
[7,"6543210987",3],
[16,"4320198756",1],
[16,"4320198765",1],
[16,"4321098756",1],
[16,"4321098765",1],
[24,"2103456789",4],
[24,"2103456798",4],
[27,"4321098756",2],
[27,"4321098765",2],
[29,"0129876543",1],
[33,"2109876534",2],
[33,"2109876543",1],
[2,"0123456789",7],
[2,"0123546789",7],
[16,"7654320198",3],
[16,"7654321098",3],
[25,"0123456789",6],
[25,"0123456798",6],
[26,"0123456789",10],
[27,"7654321098",4],
[28,"0123456789",10],
[28,"0123456798",10],
[31,"0123456789",1],
[31,"0123546789",1],
[33,"5432109876",4],
[34,"0123456789",1],
[34,"0123546789",1],
[2,"0129876453",26],
[2,"0129876543",26],
[3,"2103456987",26],
[7,"6785432109",17],
[26,"0129876543",36],
[31,"0129876453",11],
[31,"0129876543",4],
[33,"2109876345",53],
[34,"0129876453",11],
[34,"0129876543",11],
[11,"2109876543",3],
[11,"7654321098",3],
[14,"0123456789",12],
[15,"2103456789",6],
[17,"0123456789",12],
[29,"0123456789",8],
[30,"2103456789",7],
[32,"2103456789",8],
[33,"2109854367",3],
[33,"2109857634",3],
[31,"0345678921",12],
[31,"0354678921",27],
[31,"3012987645",12],
[31,"3012987654",12],
[34,"0345678921",12],
[34,"0354678921",20],
[34,"3012987645",12],
[34,"3012987654",12]];
let bag=[];
function deal(rng){
  if(!bag.length){
    for(const [i,path,weight] of orders){
      const back=[...path].reverse().join('');
      for(let j=0;j<weight;j++)bag.push([i,path],[i,back]);
    }
    shuffle(bag,rng);
  }
  return bag.pop();
}
function round(set='random',rng=Math){
  if(rng===Math)rng={next:Math.random};
  if(['A','B','C'].includes(set))return build('ABC'.indexOf(set));
  const [i,path]=deal(rng),forms=catalogue[i][2];
  const loops=build(i,forms[rand(rng,forms.length)],rand(rng,4),!!rand(rng,2),false,shuffle([...alphabet],rng));
  return Array.from(path,n=>loops[+n]);
}
const example=i=>build(2)[i+1];
const api={worlds,alphabet,name,short,tokens,resolve,render,read,round,example,evaluate};
if(typeof module!=='undefined'&&module.exports)module.exports={...api,build,catalogue,solve,orders};
else root.Sphere=api;
})(typeof window!=='undefined'?window:globalThis);
