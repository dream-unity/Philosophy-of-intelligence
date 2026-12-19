// A guide, a five-case workbook and an explicitly separate comparison.
// Reading never writes to the practice store or advances the breathing clock.
(function(root){
  'use strict';
  const paths={
    guide:'M12 6Q7 2 2 4v15q5-2 10 1 5-3 10-1V4Q17 2 12 6v14M5 8l4 1m-4 3 4 1m6-4 4-1m-4 5 4-1',
    cases:'M8 3h12v15H8zM4 7v14h12M11 7h6m-6 4h6m-6 4h3',
    compare:'M3 6h18M3 12h18M3 18h18M6 4l2 2-2 2-2-2zM12 10l2 2-2 2-2-2zM18 16l2 2-2 2-2-2z'
  };
  function icon(name) {
    return '<svg aria-hidden="true" viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[name]+'"></path></svg>';
  }
  const labels=['Follow a model','Work step by step','Find the mistake','Try it yourself','Use it elsewhere'];
  const levels=['beginner','intermediate','advanced'];

  // Only the requested reading leaves this function. No other level is
  // inserted into the practice page, including its collapsed answers.
  function read(row,index,tier) {
    const i=levels.indexOf(tier);
    const [action,answer,check]=row[tier];
    const {walk,diagnose,transfer,apply}=row;
    switch(index) {
      case 0:return {title:row.focus,scene:row.setup,steps:[action],answer,check};
      case 1:return {title:walk[0],scene:walk[1],steps:walk[2+i].slice(0,2),answer:walk[2+i][2]};
      case 2:return {title:diagnose[0],scene:diagnose[1],claim:diagnose[2],answer:diagnose[3+i]};
      case 3:return {title:'A fresh situation',scene:transfer[0],answer:transfer[1+i]};
      case 4:return {title:apply[0],scene:apply[1],answer:apply[2+i]};
    }
  }

  function bind({host,box,level,levelNames,stage,shapePicker,anchor,options,esc,status}) {
    const q=s=>box.querySelector(s);
    const guide=q('.practice-guide'), turn=q('[data-guided-turn]');
    const book=q('.level-examples'), content=q('[data-lesson-content]');
    const cases=q('[data-open-cases]'), compare=q('[data-open-comparison]');
    const dialog=q('.lesson-comparison'), table=q('[data-comparison-content]');
    const track=box.dataset.shapeLessons;
    root.FormAssets?.prepareLesson?.(track);
    const lesson=tier=>root.FormPracticeLevels.teaching({...options,level:tier});
    const mine=lesson(level);
    const context={
      stream:'Use the distance printed in each rehearsal. For your own distance, use the interactive Wave examples below the lesson.',
      body:'The timer begins with Awareness. Try this when you reach '+anchor+'.',
      transmutation:'To follow a named sequence, use Set a personal order. Tap any selected triangle to remove it, then choose the qualities in order.',
      open:'Let the next event arrive in its own time. These are possible paths, not a sequence to force.',
      frequency:'Assign each felt quality its own position. Keep that position for the rest of the example.',
      heart:'A faint feeling or no distinct sensation is a valid observation.',
      encode:'Use a single spot you can revisit. The pencil demonstration is a separate practice.',
      connect:'Begin with a place you already know. Let it prompt recall before moving on.',
      combined:'Keep the new entry at its own spot as you revisit what was there before.'
    }[track];
    let row, loading=false, current=0, compared=0, opener;
    const focus=(element,block='start')=>{
      element.focus({preventScroll:true});
      element.scrollIntoView({block,behavior:'instant'});
    };
    // Opening at the foot of a phone screen should reveal the lesson,
    // without moving the strip when the start of the text is in view.
    function revealStart(){
      const bounds=cases.getBoundingClientRect?.();
      if(bounds && (bounds.bottom>root.innerHeight-220 || bounds.top<0))
        cases.scrollIntoView({block:'start',behavior:'instant'});
    }
    function showBook(open) {
      book.hidden=!open;
      cases.setAttribute('aria-expanded',String(open));
      if(open)guide.open=false;
    }
    function exit() {
      showBook(false);
      guide.open=false;
      const active=['running','paused'].includes(status());
      const selector=track!=='transmutation'?'[data-start-orb]':active?'[data-pause]':'[data-start-toolbar]';
      focus(host.querySelector(selector),'center');
    }
    function writeGuide() {
      q('[data-shape-skill]').textContent=row.skill;
      const first=read(row,0,level);
      turn.innerHTML=`<section class="task-example">
        <span class="book-kicker">Guided turn · 1 of 5</span>
        <h4>${esc(first.title)}</h4>
        <p>${esc(first.scene)}</p><p>${esc(first.steps[0])}</p>
        <details><summary>Check your response</summary>
          <p class="lesson-response">${esc(first.answer)}</p><p>${esc(first.check)}</p>
        </details></section>`;
    }
    function picker(active) {
      return `<div class="case-list" role="group" aria-label="Choose an example">${labels.map((label,i)=>
        `<button type="button" data-case-index="${i}" aria-pressed="${active===i}" aria-label="Example ${i+1} · ${label}" title="${label}">0${i+1}</button>`).join('')}</div>`;
    }
    function scene(page) {
      return `<h4>${esc(page.title)}</h4><p class="lesson-scene">${esc(page.scene)}</p>`+
        (page.claim?`<blockquote><strong>Claim to check</strong>${esc(page.claim)}</blockquote>`:'');
    }
    function steps(page) {
      if (!page.steps) return '';
      return page.steps.map((step,i)=>`<p class="case-step"><strong>${i?'Then':'Start'}</strong> ${esc(step)}</p>`).join('');
    }
    function bindPicker(el,select) {
      el.querySelectorAll('[data-case-index]').forEach(button=>button.addEventListener('click',()=>{
        select(Number(button.dataset.caseIndex));
      }));
    }
    function drawBook(align=false) {
      const page=read(row,current,level);
      const question=page.claim?'Which detail makes the claim unreliable? How would you correct it?':mine.operation;
      content.innerHTML=`<article class="lesson-spread" tabindex="-1">
        <header class="case-heading">
          <div><span class="book-kicker">${esc(levelNames[level])} · ${esc(stage.name)}</span>
            <h3>Five examples</h3></div>${picker(current)}
        </header>
        <p class="lesson-note">${esc(context)}</p>
        <div class="case-page">
          <span class="book-kicker" role="status">0${current+1} · ${labels[current]}</span>
          ${scene(page)}
          ${steps(page)||`<p>${esc(question)}</p>`}
          <details class="lesson-reveal"${current===0?' open':''}>
            <summary>${page.claim?'See the correction':current===0?'Worked response':'See one possible response'}</summary>
            <p class="lesson-response">${esc(page.answer)}</p>
            <p class="lesson-check"><strong>Check yourself</strong>${esc(page.check||mine.test)}</p>
          </details>
        </div>
        <div class="case-browse">
          <button class="text-button" type="button" data-case-prev ${current===0?'disabled':''}>← Previous</button>
          <button type="button" class="text-button" data-case-compare>Compare levels</button>
          ${current<4?'<button class="text-button" type="button" data-case-next>Next →</button>':'<button class="text-button" type="button" data-case-again>Restart ↺</button>'}
        </div>
        <div class="lesson-links">
          <button type="button" class="text-button" data-lessons-shapes>↑ Choose a shape</button>
          <button type="button" class="text-button" data-return-case>Return to practice ↓</button>
        </div>
      </article>`;
      const select=i=>{ current=i; drawBook(true); };
      bindPicker(content,select);
      q('[data-case-prev]').addEventListener('click',()=>select(current-1));
      q('[data-case-next]')?.addEventListener('click',()=>select(current+1));
      q('[data-case-again]')?.addEventListener('click',()=>select(0));
      q('[data-case-compare]').addEventListener('click',()=>openComparison(q('[data-case-compare]')));
      q('[data-lessons-shapes]').addEventListener('click',()=>focus(shapePicker,'center'));
      q('[data-return-case]').addEventListener('click',exit);
      if(align)focus(content.querySelector('article'));
    }

    // Build comparisons on explicit request, in their own modal. Changing
    // example here never changes the case or answer disclosure behind it.
    function drawComparison() {
      table.innerHTML=`<article class="lesson-spread">
        <div class="level-overview" role="group" aria-label="Jump to a worked response">
          ${levels.map(tier=>`<button type="button" data-jump-level="${tier}" ${tier===level?'aria-current="true"':''}>
            <span>${levelNames[tier]}${tier===level?'<small>Your level</small>':''}</span><span>${esc(lesson(tier).skill)}</span><span aria-hidden="true">↓</span>
          </button>`).join('')}
        </div>
        <div class="case-heading"><span class="book-kicker">Same situation · 0${compared+1} / 05</span>${picker(compared)}</div>
        ${scene(read(row,compared,level))}
        ${levels.map(tier=>{
          const {skill,operation,test}=lesson(tier);
          const page=read(row,compared,tier);
          const selected=tier===level;
          return `<section tabindex="-1" class="level-reading${selected?' selected-reading':''}" data-reading="${tier}">
            <div><h5>${levelNames[tier]}</h5>${selected?'<small>Your level</small>':''}</div>
            <div><strong>${esc(skill)}</strong>
              ${steps(page)||`<p>${esc(operation)}</p>`}
              <p class="lesson-response">${esc(page.answer)}</p>
              <p class="lesson-check"><strong>Check</strong> ${esc(page.check||test)}</p>
            </div></section>`;
        }).join('')}
        <button class="text-button" type="button" data-finish-comparison>← Back to ${esc(levelNames[level])} practice</button>
      </article>`;
      table.querySelectorAll('[data-jump-level]').forEach(button=>{
        button.addEventListener('click',()=>{
          const target=table.querySelector('[data-reading="'+button.dataset.jumpLevel+'"]');
          target.focus({preventScroll:true});
          table.scrollTop+=target.getBoundingClientRect().top-table.getBoundingClientRect().top;
        });
      });
      bindPicker(table,i=>{
        compared=i; drawComparison();
        table.querySelector('[data-case-index="'+i+'"]').focus({preventScroll:true});
      });
      table.querySelector('[data-finish-comparison]').addEventListener('click',closeComparison);
      table.scrollTop=0;
    }
    const visible=()=>guide.open||!book.hidden||dialog.open;
    function present() {
      if(guide.open&&!turn.querySelector('h4'))writeGuide();
      if(!book.hidden&&!content.querySelector('article'))drawBook();
      if(dialog.open)drawComparison();
    }
    async function load() {
      if(loading||!visible())return;
      if(row){present();return;}
      const targets=[turn,content,table];
      loading=true;
      try {
        if(!root.FormShapeLessons?.[track]){
          for(const el of targets)el.innerHTML='<p role="status">Opening examples…</p>';
          await root.FormAssets.loadLessons(track);
        }
        if(host.querySelector('[data-shape-lessons]')!==box)return;
        row=root.FormShapeLessons[track][stage.id];
        if(!row)throw Error('Missing lesson');
      } catch(error) {
        if(host.querySelector('[data-shape-lessons]')!==box)return;
        for(const el of targets){
          el.innerHTML='<p role="status">The examples could not load. Practice is still available.</p><button type="button" class="text-button" data-lessons-retry>Try again</button>';
          el.querySelector('[data-lessons-retry]').addEventListener('click',load);
        }
        return;
      } finally { loading=false; }
      present();
    }
    function openComparison(button) {
      opener=button;
      compared=book.hidden?0:current;
      if(dialog.showModal)dialog.showModal();
      else dialog.open=true;
      load();
    }
    function clearComparison(){
      if(dialog.open)return;
      table.innerHTML='';
      opener?.focus({preventScroll:true});
      opener=null;
    }
    function closeComparison(){
      if(dialog.close)dialog.close();
      else dialog.open=false;
      clearComparison();
    }
    function openCases(n,scroll) {
      showBook(true);
      if(current!==n){ current=n;content.innerHTML=''; }
      load();
      if(scroll)focus(cases);
      else revealStart();
    }
    dialog.addEventListener('close',clearComparison);
    q('[data-close-comparison]').addEventListener('click',closeComparison);
    q('[data-compare-top]').addEventListener('click',()=>{
      table.scrollTop=0;
      table.querySelector('[data-jump-level="'+level+'"]')?.focus({preventScroll:true});
    });
    compare.addEventListener('click',()=>openComparison(compare));
    cases.addEventListener('click',()=>book.hidden?openCases(current,false):showBook(false));
    q('[data-next-rehearsal]').addEventListener('click',()=>openCases(1,true));
    q('[data-lessons-practice]').addEventListener('click',exit);
    host.querySelector('[data-review-examples]').addEventListener('click',()=>openCases(current,true));
    guide.addEventListener('toggle',()=>{
      if(guide.open){showBook(false);load();revealStart();}
    });
    if(guide.open)load();
  }
  root.FormLessonBook={bind,read,icon};
})(globalThis);
