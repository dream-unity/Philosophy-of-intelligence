(function (start) {
  if (window.FormAssets?.onReady) window.FormAssets.onReady(start);
  else start();
})(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  const C = window.FormShapePractice;
  if (!C || !window.FormGeometry) {
    document.documentElement?.classList.remove('opening-practice');
    $('view-journey').hidden = false;
    $('view-practice').hidden = true;
    const warning = $('module-warning');
    warning.textContent = 'A site module could not load. Reload the page or open the single-file offline edition.';
    warning.hidden = false;
    return;
  }
  const stages = C.STAGES;
  const stageById = id => id === 'open-streaming' ? {id:'open-streaming', name:'Open Streaming'} : stages.find(stage => stage.id === id) || stages[0];
  let practiceLevel = 'beginner';
  let practiceMode = '';
  let training = null;
  let mountedStage = null;
  let currentView = '';
  let practiceStage = 'circle';
  let focusShapePicker = '';
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
    document.body.classList.add('reduced-motion');
  }

  // The landing page has no implicit level. Older shape-first bookmarks
  // still work, using Beginner for the level they did not specify.
  const levels = ['beginner', 'intermediate', 'advanced'];
  function practicePath(mode=practiceMode, id=practiceStage) {
    return '#practice/' + practiceLevel + '/' + (mode || 'signal') + '/' + id;
  }
  function readPractice(parts) {
    const tiered = levels.includes(parts[1]);
    const level = tiered ? parts[1] : 'beginner';
    const stage = stageById(tiered ? parts[3] : parts[1]);
    const mode = parts[2] || '';
    return {level, stage:stage.id, mode:mode === 'signal' ? '' : mode};
  }

  function renderPractice(){
    const root=$('training-root'), openRoot=$('open-streaming-root');
    if(root.hidden)root.hidden=false;
    if(!openRoot.hidden)openRoot.hidden=true;
    if(!window.FormTraining){
      root.innerHTML='<div class="empty-state"><h1>Practice could not load.</h1><p>Reload this page to load the practice files.</p><a class="button secondary" href="#journey">Back to levels</a></div>';
      return;
    }
    if(!training){
      training=window.FormTraining.mount({
        root, level:practiceLevel, stageId:practiceStage, initialExercise:practiceMode,
        onExerciseChange(name){
          practiceMode=name;
          window.history.replaceState(null,'',practicePath());
        },
        onStageChange(id,mode,focus='[data-shape]'){
          const stage=stageById(id);
          // A browser Back from anywhere in a level returns to the level chooser.
          window.history.replaceState(null,'',practicePath(mode,stage.id));
          // Selecting a shape keeps the current view. Focus the stable
          // control before changing the layout, and let setStage finish
          // the outgoing period without rendering a paused screen first.
          if (training && currentView==='practice') {
            const picker=focus && root.querySelector(focus);
            if(picker && document.activeElement!==picker) picker.focus({preventScroll:true});
            practiceStage=stage.id;
            practiceMode=mode;
            renderPractice();
            const current=focus && root.querySelector(focus);
            if(!current) scrollToSection($('view-practice'));
            else if(current!==picker) current.focus({preventScroll:true});
            return;
          }
          focusShapePicker=focus;
          route();
        }
      });
    }else if(mountedStage!==practiceStage || training.level!==practiceLevel){
      training.setStage(practiceStage,practiceMode,practiceLevel);
    }else {
      training.showRoute(practiceMode);
    }
    mountedStage=practiceStage;
    practiceMode=training.routeMode();
  }

  function scrollToSection(element){
    element.focus({preventScroll:true});
    element.scrollIntoView({block:'start',behavior:'instant'});
  }
  function route(){
    // A visitor can already be using the picker when the practice scripts arrive.
    const adoptingPicker=!training && (document.activeElement===$('view-practice') ||
      $('training-root').contains?.(document.activeElement));
    const parts=location.hash.replace(/^#/,'').split('/');
    const requested=parts[0]==='studio'?'practice':parts[0];
    const nextView=requested==='practice'?'practice':'journey';
    const next=parts[0]==='studio'
      ? {level:practiceLevel, stage:practiceStage, mode:practiceMode}
      : readPractice(parts);
    if(training && (nextView!=='practice' || next.stage!==practiceStage || next.level!==practiceLevel)){
      training.closeComparison?.();
      training.pause();
    }
    currentView=nextView;
    if(nextView==='practice'){
      practiceLevel=next.level;
      practiceStage=next.stage;
      practiceMode=next.mode;
      if(parts[0]==='studio')window.history.replaceState(null,'',practicePath());
    }
    // Keep the landing artwork and music mounted. Hide the exercise completely
    // on return, including its shape controls and any paused session.
    $('view-journey').hidden=nextView==='practice';
    $('view-practice').hidden=nextView!=='practice';
    if(nextView==='practice'){
      renderPractice();
      const picker=focusShapePicker && $('training-root').querySelector(focusShapePicker);
      if(picker){
        if(document.activeElement!==picker)picker.focus({preventScroll:true});
      }else if(!adoptingPicker){
        scrollToSection($('view-practice'));
      }
    }else if(parts[0]==='journey'||parts[0]==='stage-path'){
      scrollToSection($('stage-path'));
    }
    focusShapePicker='';
    if(document.title!=='Philosophy of Intelligence') document.title='Philosophy of Intelligence';
  }
  window.addEventListener('hashchange',route);
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&training)training.pause();});
  window.addEventListener('pagehide',()=>{if(training)training.pause();});
  window.addEventListener('beforeunload',event=>{if(training&&training.hasDraft()){event.preventDefault();event.returnValue='';}});
  document.documentElement?.classList.remove('opening-practice');
  const loadingNotice = document.getElementById('practice-loading');
  if (loadingNotice) loadingNotice.hidden = true;
  route();
});
