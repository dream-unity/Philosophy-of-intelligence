/* The example reader and the timed exercise share the same situation and link order. */
(function(root){
  'use strict';
  const safe = value => String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const modes = {
    Intuitive:'Picture the scene and follow the relationships in your own words.',
    Symbolic:'Give each part a letter. Say the shortest accurate link aloud or silently.',
    Integrated:'Keep the scene in mind as you name its links in symbols. Switch back to the scene to check them.'
  };
  const steps=['Notice','Hold together','Change','Trace back','Compress','Reopen'];
  const button=(attr,label,css='')=>`<button type="button" ${attr} class="${css}">${safe(label)}</button>`;
  const num=n=>String(n).padStart(2,'0');
  const keyHelp = `<details class="wp-key"><summary>How to read the symbols</summary>
    <p>Read <b>A↑ ⇒ B↓</b> as “A up, B down under this rule”. Give each letter a meaning before using it. Try S for sunlight and W for water left after the same time. Say “S up, W down”.</p>
    <p>↑ rises · ↓ falls · = equal · ≠ different · &lt; less · &gt; greater · ∈ belongs to · ⟂ perpendicular · Δ change · ? unknown.</p>
    <p>A–B joins two parts. AB is shorthand for their link here. → follows a direction or sequence. ↔ and ⇄ connect both ways. ≈ pairs matching roles. ⇒ means “then, under this rule”. The words beside each link define it. A sequence alone cannot prove a cause.</p>
    <p>V marks a vertex, F a face. F1 | F2 marks a shared side. ⇔ switches between readings of one edge. X can stand for a group of links you can reopen.</p>
    </details>`;

  // Reorient an actual mesh edge towards the reader, with its two incident faces above and below.
  function diagram(data, index) {
    const {mesh,edges,key} = data, [a,b]=edges[index];
    const n=data.examples[0].roles.length;
    let xy, labels='', fills='', hidden=()=>false;
    const text=([x,y],s,cls='')=>`<text x="${x}" y="${y}" dy=".34em" class="${cls}" text-anchor="middle">${s}</text>`;
    if(mesh) {
      const unit=v=>v.map(x=>x/Math.hypot(...v));
      const dot=(p,q)=>p.reduce((s,x,i)=>s+x*q[i],0);
      const points=mesh.vertices.map(unit);
      const z=unit(points[a].map((x,k)=>x+points[b][k]));
      const h=unit(points[b].map((x,k)=>x-points[a][k]));
      const v=z.map((_,k)=>z[(k+1)%3]*h[(k+2)%3]-z[(k+2)%3]*h[(k+1)%3]);
      xy=points.map(p=>[140+108*dot(h,p),120+108*dot(v,p)]);
      hidden=([i,j])=>dot(points[i],z)+dot(points[j],z)<0;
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
    const lines=edges.map(([i,j],k)=>{
      const curve=n===2&&edges.length===2?`Q140 ${k?228:12} `:'L';
      return `<path d="M${xy[i]} ${curve}${xy[j]}" class="${k===index?'chosen':hidden([i,j])?'rear':''}"/>`;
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

  function mount({host,stage,pairing,settings,onUpdate}){
    const data=root.FormWaveModels.model(stage.id);
    const {edges,examples,mesh,key,instructions:[pattern,hold,change]}=data;
    const q=s=>host.querySelector(s);
    const area=q('[data-wp]');
    const pick=s=>area.querySelector(s);
    const each=(s,cb)=>area.querySelectorAll(s).forEach(cb);
    const count=edges.length;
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
    const prompt=(inhale)=>{
      const own=!current;
      const title=spoken()?'':(current&&(mesh||count===1)?current.links[current.focus||0][0]:pattern)+'  ·  ';
      const holdCue=spoken()||mesh&&current?pairing.check:hold;
      const inspect=own?pairing.why:current.scene;
      const what=own?change:current.change;
      const trace='Work backwards from one result. Which earlier state is possible? Can a different one fit too?';
      const fold=spoken()?'Give the whole pattern a short name. Which details does that name carry?':
        count===1?'Call the link X. Keep its direction and conditions attached.':'Name one group X and another Y. How would a change in X affect Y?';
      const reopen='Rebuild the links from memory. Check each one, then carry the pattern into another scene.';
      const question=[holdCue,count===1?'Keep both parts and the direction of the link in mind.':'Keep the first link in mind while you add the next. Which can you picture together?','Which links change, which hold and which are still uncertain?',trace,fold,reopen][step];
      return {
        prompt:[inspect,title+holdCue,what,trace,fold,reopen][step],
        cue:inhale?(spoken()?'Let the scene come into view.':'Bring the scene and its letter meanings into view.'):
          step===0&&!spoken()?title+question:step>2?'Try your answer before looking back.':question
      };
    };
    area.innerHTML=`<div class="wp-bar">
      <div class="wp-modes" role="group" aria-label="Wave practice mode">${Object.keys(modes).map(m=>button(`data-wp-mode="${m}"`,m)).join('')}</div>
      ${button('data-wp-open aria-controls="wp-reader" aria-expanded="false"','See 5 worked examples','wp-strong')}
      </div><div class="wp-intro"><p data-wp-intro></p>${keyHelp}</div>
      <section id="wp-reader" aria-label="Worked examples" hidden>
        <div class="wp-head"><div><small>${safe(stage.name)} · ${safe(pairing.name)}</small>
        <h3 tabindex="-1">Five situations</h3></div>${button('data-wp-close','Close ×')}</div>
        <div class="wp-choices" role="group" aria-label="Choose a situation">${examples.map((ex,i)=>button(`data-wp-case="${i}"`,ex.title)).join('')}</div>
        <article data-wp-story></article>
      </section>`;
    const reader=pick('#wp-reader'), open=pick('[data-wp-open]');
    const controls=q('[data-wp-controls]');
    const pad=q('[data-wp-pad]');
    pad.innerHTML=`<summary>Practise with your own symbols</summary>
      <p>Choose your own letters. Write one link, then another. Switch steps to keep the original and the change separate. Notes stay here until you reload or leave the page.</p>
      <div class="wp-tools" role="group" aria-label="Insert a symbol">${['↑','↓','→','⇒','↔','≈','=','≠','Δ','?'].map(s=>button('data-wp-symbol="'+s+'"',s)).join('')}</div>
      <label><span data-wp-note-label></span><textarea rows="3" data-wp-note placeholder="S = sunlight, W = water left. S↑ ⇒ W↓"></textarea></label>
      <details><summary>Compare my six steps</summary><div data-wp-review></div></details>`;
    const note=q('[data-wp-note]');
    function review(){
      q('[data-wp-review]').innerHTML=steps.map((s,i)=>`<p><b>${s}</b> ${safe(notes()[i]||'—')}</p>`).join('');
    }
    note.addEventListener('input',()=>{notes()[step]=note.value;review()});
    pad.querySelectorAll('[data-wp-symbol]').forEach(el=>el.addEventListener('click',()=>{
      note.setRangeText(el.textContent,note.selectionStart,note.selectionEnd,'end');
      notes()[step]=note.value;review();note.focus();
    }));
    function sync(){
      each('[data-wp-mode]',el=>el.setAttribute('aria-pressed',String(el.textContent===mode())));
      pick('[data-wp-intro]').textContent=modes[mode()];
      controls.innerHTML=`<div class="wp-now">${current?safe(current.title):'Your own stream'} · ${step+1}/6 · ${steps[step]}</div>
        <div class="wp-actions">${button('data-wp-back'+(step?'':' disabled'),'Back')}
        ${button('data-wp-next',step===5?'Start again':steps[step+1]+' →','wp-strong')}</div>
        ${current&&step>=2?`<details><summary>Check this step</summary><p>${safe([null,null,current.answer,current.reverse,current.fold,current.fold][step])}</p></details>`:''}
        ${current?button('data-wp-free','Return to my own stream','wp-reset'):''}`;
      q('[data-wp-note-label]').textContent=steps[step];
      note.value=notes()[step];review();
      const move=delta=>{step=(step+delta)%steps.length;sync();onUpdate();q(step&&delta<0?'[data-wp-back]':'[data-wp-next]').focus({preventScroll:true})};
      q('[data-wp-next]').addEventListener('click',()=>move(1));
      q('[data-wp-back]').addEventListener('click',()=>move(-1));
      q('[data-wp-free]')?.addEventListener('click',()=>{current=null;step=0;sync();onUpdate(0);q('[data-wp-next]').focus()});
      q('[data-wp-chair]').hidden=!!current;
      q('[data-wp-whole]').hidden=!current||spoken()||step===5;
      q('[data-wp-whole]').textContent=current?(mesh?'Use each numbered group to inspect ten links. Start with link '+(current.focus+1)+'.':current.links.map(([s])=>s).join('  ·  ')):'';
      q('[data-wp-restore]').hidden=!current||step!==5;
      q('[data-wp-restore]').onclick=()=>{
        q('[data-wave-relationship]').hidden=false;
        q('[data-wp-whole]').hidden=spoken();
        q('[data-wp-restore]').hidden=true;
      };
      q('.wave-chair-study').hidden=!!current;
      q('[data-wave-relationship]').hidden=current?step===5:count>12;
      q('[data-wp-current]').hidden=!current;
      q('[data-wp-current]').textContent=current?current.title:'';
    }

    function drawEdge(){
      const ex=examples[choice],[a,b]=edges[edge];
      const [symbol,plain]=ex.links[edge];
      const box=pick('[data-wp-inspect]');
      box.innerHTML=`<div>${diagram(data,edge)}</div><div class="wp-reading" aria-live="polite">
        <small>Link ${edge+1} of ${count}${mesh?' · Faces '+mesh.borders[edge].join(' & '):''}</small>
        <p>${safe(role(ex,a))} <br>${safe(role(ex,b))}</p>
        ${spoken()?'':`<strong>${safe(symbol)}</strong>`}
        ${mode()==='Symbolic'?`<details><summary>Read aloud</summary>${safe(plain)}</details>`:`<p>${safe(plain)}</p>`}
        </div>`;
      pick('[data-wp-link]').value=String(edge);
      each('[data-wp-jump]',el=>el.setAttribute('aria-pressed',String(+el.dataset.wpJump===edge)));
    }

    function showCase(){
      const ex=examples[choice];
      edge=ex.focus||0;collapsed=false;
      each('[data-wp-case]',el=>el.setAttribute('aria-pressed',String(+el.dataset.wpCase===choice)));
      const list=ex.links.map(([symbol,plain],i)=>{
        const [a,b]=edges[i];
        const body=spoken()?plain:mode()==='Symbolic'?symbol:symbol+' · '+plain;
        return `<li>${button(`data-wp-jump="${i}"`,`${i+1}. ${key(a)}–${key(b)}   ${body}`)}</li>`;
      }).join('');
      pick('[data-wp-story]').innerHTML=`<div class="wp-scene"><small>Situation ${num(choice+1)} / 05</small>
        <h4>${safe(ex.title)}</h4><p>${safe(ex.scene)}</p></div>
        <div data-wp-visible>
        <div data-wp-inspect></div>
        <div class="wp-navigation" ${count===1?'hidden':''}>
          ${button('data-wp-prev aria-label="Previous link"','←')}
          <select data-wp-link aria-label="Inspect a link">${edges.map(([a,b],i)=>`<option value="${i}">${i+1} / ${count} · ${key(a)}–${key(b)}</option>`).join('')}</select>
          ${button('data-wp-forward aria-label="Next link"','→')}
        </div>
        ${!mesh&&count>1?`<div class="wp-roles">${ex.roles.map((_,i)=>`<span>${safe(role(ex,i))}</span>`).join('')}</div>
          ${spoken()?'':`<p class="wp-chain">${safe(ex.links.map(([s])=>s).join('  ·  '))}</p>`}`:''}
        ${count>1?`<details class="wp-register"><summary>${mesh?'All '+ex.roles.length+' roles and '+count+' links':'Read all '+count+' links'}</summary>
          ${mesh?`<div class="wp-roles">${ex.roles.map((_,i)=>`<span>${safe(role(ex,i))}</span>`).join('')}</div>`:''}
          <ul>${list}</ul></details>`:''}
        </div>
        <div class="wp-task"><small>Predict the change</small><p>${safe(ex.change)}</p>
          ${button('data-wp-check aria-expanded="false"','Reveal worked answer')}
          <div data-wp-answer hidden>${[['Trace the effect',ex.answer],['Reason backwards',ex.reverse],['Compress and reopen',ex.fold]].map(([s,t])=>`<h5>${s}</h5><p>${safe(t)}</p>`).join('')}</div>
        </div>
        <div class="wp-foot">${button('data-wp-use','Practise this situation','wp-strong')}${button('data-wp-collapse','Hide links for recall')}${button('data-wp-another','Next situation →')}</div>`;
      drawEdge();
      const choose=i=>{edge=(i+count)%count;drawEdge()};
      pick('[data-wp-prev]').addEventListener('click',()=>choose(edge-1));
      pick('[data-wp-forward]').addEventListener('click',()=>choose(edge+1));
      pick('[data-wp-link]').addEventListener('change',e=>choose(+e.target.value));
      each('[data-wp-jump]',el=>el.addEventListener('click',()=>{
        choose(+el.dataset.wpJump);
        pick('.wp-register').open=false;
        pick('[data-wp-link]').focus({preventScroll:true});
        pick('[data-wp-inspect]').scrollIntoView({block:'center'});
      }));
      const answer=pick('[data-wp-answer]'),check=pick('[data-wp-check]');
      function reveal(show){
        answer.hidden=!show;check.setAttribute('aria-expanded',String(show));
        check.textContent=show?'Hide worked answer':'Reveal worked answer';
      }
      check.addEventListener('click',()=>reveal(answer.hidden));
      const fold=pick('[data-wp-collapse]');
      fold.addEventListener('click',()=>{
        collapsed=!collapsed;
        pick('[data-wp-visible]').hidden=collapsed;
        fold.textContent=collapsed?'Reopen links':'Hide links for recall';
        if(collapsed)reveal(false);
      });
      pick('[data-wp-another]').addEventListener('click',()=>{
        select((choice+1)%examples.length);pick('[data-wp-case="'+choice+'"]').focus();reader.scrollIntoView({block:'start'});
      });
      pick('[data-wp-use]').addEventListener('click',()=>{
        current=ex;step=0;toggle(false);sync();onUpdate(mesh?Math.floor(edge/10):edge);
        q('[data-wp-next]').focus({preventScroll:true});
        q('.wave-header').scrollIntoView({block:'start'});
      });
    }
    function select(i){choice=i;memory.choice=i;showCase()}
    function toggle(show){
      reader.hidden=!show;
      open.setAttribute('aria-expanded',String(show));
      open.textContent=show?'Close examples':'See 5 worked examples';
      if(show){showCase();reader.querySelector('h3').focus({preventScroll:true});reader.scrollIntoView({block:'start'})}
      else open.focus({preventScroll:true});
    }
    open.addEventListener('click',()=>toggle(reader.hidden));
    pick('[data-wp-close]').addEventListener('click',()=>{toggle(false);open.scrollIntoView({block:'nearest'})});
    each('[data-wp-mode]',el=>el.addEventListener('click',()=>{
      settings.mode=el.textContent;sync();if(!reader.hidden)showCase();onUpdate();
    }));
    each('[data-wp-case]',el=>el.addEventListener('click',()=>select(+el.dataset.wpCase)));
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
  root.FormWavePractice={mount};
})(typeof window !== 'undefined' ? window : globalThis);
