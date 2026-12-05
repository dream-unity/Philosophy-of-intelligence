(function () {
  'use strict';
  const $ = id => document.getElementById(id);
  if (!window.EMContent || !window.EMKit || !window.EMEngine || !window.EMScene || !window.EMCurriculum || !window.EMCurriculum.EXPECTED_SECTIONS.every(id=>window.EMContent.SECTIONS.some(s=>s.id===id))) {
    $('load-error').hidden = false;
    $('game-grid').hidden = true;
    return;
  }
  const Content = window.EMContent, Engine = window.EMEngine, Curriculum = window.EMCurriculum;
  const KEY = 'poi.emergent-mathematics.v1';
  const CONTENT_REVISION = '2026-12-05.3';
  const MODES = ['arrange', 'select', 'complete', 'solve'];
  const NAMES = { arrange: 'Order all the steps', select: 'Choose the right steps', complete: 'Fill a missing value', solve: 'Solve without cards' };
  const SHORT = { arrange: 'Order', select: 'Choose', complete: 'Complete', solve: 'Independent' };
  const COPY = {
    arrange: 'Use every card. Tap the steps in a valid order: a step must follow the information it needs.',
    select: 'Some cards contain mistakes. Choose only the correct steps and arrange them into a valid explanation.',
    complete: 'Choose the correct steps, arrange them, and calculate the missing value. Leave the incorrect cards behind. Later calculations show the operation until you finish.',
    solve: 'Build your own solution on paper or below. Enter your answers, then compare your method with the worked reasoning.'
  };
  const esc = text => String(text ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const topic = id => Content.TOPICS.find(t => t.id === id);
  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const defaults = () => ({ version: 1, settings: { course:'mathematics',route:'math-all',section:'9709-1.1',variant:'auto',mixedReview:false,topic: 'quadratic', support: 'auto', level: 2, length: 6, autoplay: !reducedMotion, readouts: true, speed: 1 }, stats: {}, recent: [], session: [], active: null });
  let storageAvailable = true;
  let state = load();
  let current = null;
  let problem = null;
  let scene = null;
  let topicBag = [];
  let lastTopic = null;
  let filter = 'All';
  let catalogueCourse = state.settings.course;
  let invalidStep = null;
  let currentDrag = null;
  let saveTimer = null;
  let summaryVisible = false;
  let lastFocus = null;

  function load() {
    const blank = defaults();
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return blank;
      const saved = JSON.parse(raw);
      if (!saved || saved.version !== 1 || typeof saved.settings !== 'object') throw new Error('Unknown record');
      const s = saved.settings;
      if (topic(s.topic) || ['mix', 'mix-Pure', 'mix-Mechanics', 'mix-Statistics'].includes(s.topic)) blank.settings.topic = s.topic;
      if(Curriculum.COURSES[s.course])blank.settings.course=s.course;
      else if(topic(s.topic))blank.settings.course=topic(s.topic).course;
      const fallbackRoute=blank.settings.course==='further'?'further-all':'math-all';
      blank.settings.route=Curriculum.route(s.route)?.course===blank.settings.course?s.route:fallbackRoute;
      if(s.section==='all'||Content.SECTIONS.some(x=>x.id===s.section&&x.course===blank.settings.course))blank.settings.section=s.section;
      else if(topic(s.topic))blank.settings.section=topic(s.topic).section;
      if(s.variant==='auto'||topic(s.topic)?.variants?.includes(s.variant))blank.settings.variant=s.variant;
      blank.settings.mixedReview=s.mixedReview===true&&s.topic==='mix'&&s.section==='all'&&s.support==='solve';
      if ([...MODES, 'auto'].includes(s.support)) blank.settings.support = s.support;
      if ([1, 2, 3].includes(Number(s.level))) blank.settings.level = Number(s.level);
      if ([0, 4, 6, 10].includes(Number(s.length))) blank.settings.length = Number(s.length);
      if (typeof s.autoplay === 'boolean') blank.settings.autoplay = s.autoplay;
      if (typeof s.readouts === 'boolean') blank.settings.readouts = s.readouts;
      if ([0.5, 1, 1.5, 2].includes(Number(s.speed))) blank.settings.speed = Number(s.speed);
      if (saved.stats && typeof saved.stats === 'object') {
        for (const t of Content.TOPICS) {
          const from = saved.stats[t.id];
          if (!from || typeof from !== 'object') continue;
          const to = freshStats();
          for (const key of ['attempted', 'clean', 'assisted', 'reviewed', 'skipped','written']) if (Number.isSafeInteger(from[key]) && from[key] >= 0) to[key] = from[key];
          for (const m of MODES) if (Number.isSafeInteger(from.cleanByMode?.[m]) && from.cleanByMode[m] >= 0) to.cleanByMode[m] = from.cleanByMode[m];
          if(Array.isArray(from.records))to.records=Curriculum.trimRecords(t,from.records.map(Curriculum.safeRecord).filter(Boolean));
          blank.stats[t.id] = to;
        }
      }
      if (Array.isArray(saved.session)) blank.session = saved.session.filter(x => x && topic(x.topicId) && ['clean','assisted','reviewed','skipped','written'].includes(x.outcome)).slice(-100);
      if (Array.isArray(saved.recent)) blank.recent = saved.recent.filter(x => typeof x === 'string').slice(-60);
      if (saved.active && saved.active.contentRevision === CONTENT_REVISION && topic(saved.active.topicId) && Number.isFinite(saved.active.seed) && MODES.includes(saved.active.mode) && [1,2,3].includes(saved.active.level)) blank.active = saved.active;
      return blank;
    } catch (_) {
      storageAvailable = false;
      return blank;
    }
  }
  function freshStats() { return Curriculum.emptyEvidence(); }
  function statsFor(id) { return state.stats[id] || (state.stats[id] = freshStats()); }
  function save() {
    if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; }
    if (!storageAvailable) { $('storage-note').hidden = false; return; }
    state.active = current;
    try { localStorage.setItem(KEY, JSON.stringify(state)); }
    catch (_) { storageAvailable = false; $('storage-note').hidden = false; }
  }
  function queueSave() { clearTimeout(saveTimer); saveTimer = setTimeout(save, 220); }
  function announce(message) { $('announcer').textContent = message; }
  function randomSeed() {
    try { return crypto.getRandomValues(new Uint32Array(1))[0]; }
    catch (_) { return (Date.now() ^ Math.floor(Math.random() * 0xffffffff)) >>> 0; }
  }
  function autoMode(id) {
    const meta=topic(id);
    return Curriculum.supportFor({...meta,variants:eligibleVariants(meta)},statsFor(id),state.settings.level);
  }
  function eligibleVariants(meta){return Curriculum.variantsFor(Content,meta,state.settings.course,state.settings.route,state.settings.section);}
  function availableTopics(){return Curriculum.topicsFor(Content,state.settings.course,state.settings.route,state.settings.section);}
  function selectedTopic() {
    const selected = state.settings.topic;
    if (availableTopics().some(t=>t.id===selected)) return selected;
    const group = selected.startsWith('mix-') ? selected.slice(4) : null;
    let choices = availableTopics().filter(t => !group || t.group === group).map(t => t.id);
    if(!choices.length)choices=availableTopics().map(t=>t.id);
    if(!choices.length)throw new Error('No exercises in the selected course route.');
    if (!topicBag.length || topicBag.some(id => !choices.includes(id))) {
      topicBag = Engine.shuffle(choices, randomSeed());
      if (topicBag.length > 1 && topicBag[topicBag.length - 1] === lastTopic) [topicBag[0],topicBag[topicBag.length - 1]] = [topicBag[topicBag.length - 1],topicBag[0]];
    }
    return topicBag.pop();
  }
  function createScenario() {
    const topicId = selectedTopic();
    const mode = state.settings.support === 'auto' ? autoMode(topicId) : state.settings.support;
    const meta={...topic(topicId),variants:eligibleVariants(topic(topicId))};
    const variantId=meta.variants.includes(state.settings.variant)?state.settings.variant:Curriculum.nextVariant(meta,statsFor(topicId),Math.random,mode,state.settings.level);
    let candidate, seed, fingerprint;
    for (let i = 0; i < 30; i++) {
      seed = randomSeed();
      candidate = Content.generate(topicId, state.settings.level, seed,variantId);
      const allowedSections=Curriculum.sectionsFor(Content,state.settings.course,state.settings.route).map(s=>s.id);
      const variantSections=meta.variantSections?.[variantId]||Curriculum.sectionIds(meta);
      candidate.sectionId=variantSections.includes(state.settings.section)?state.settings.section:variantSections.find(id=>allowedSections.includes(id));
      fingerprint = topicId + '|' + candidate.givens.join('|') + '|' + candidate.question;
      if (!state.recent.includes(fingerprint)) break;
    }
    state.recent.push(fingerprint);
    state.recent = state.recent.slice(-60);
    const gapOptions = candidate.steps.filter(s => s.gap);
    const gapStep = mode === 'complete' ? gapOptions[seed % gapOptions.length] : null;
    const answer = {
      contentRevision: CONTENT_REVISION, topicId, variantId, sectionId:candidate.sectionId, mode, seed, level: state.settings.level, order: [], gapValues: {}, inputs: [], notes: '',methodReview:null,mixedReview:state.settings.mixedReview,
      attempts: 0, hinted: false, revealed: false, settled: false, outcome: null,
      gapStepId: gapStep ? gapStep.id : null, position: 0, feedback: null
    };
    current = answer; problem = candidate; lastTopic = topicId;
  }
  function restoreScenario(saved) {
    current = saved;
    problem = Content.generate(saved.topicId, saved.level, saved.seed,saved.variantId);
    if(Curriculum.sectionIds(topic(saved.topicId)).includes(saved.sectionId))problem.sectionId=saved.sectionId;
    const all = [...problem.steps, ...problem.distractors].map(s => s.id);
    current.order = Array.isArray(current.order) ? current.order.filter((id,i,a) => all.includes(id) && a.indexOf(id) === i) : [];
    current.gapValues = current.gapValues && typeof current.gapValues === 'object' ? current.gapValues : {};
    current.inputs = Array.isArray(current.inputs) ? current.inputs.map(v => String(v).slice(0,240)) : [];
    current.notes = typeof current.notes === 'string' ? current.notes.slice(0,10000) : '';
    current.attempts = Number.isSafeInteger(current.attempts) && current.attempts >= 0 ? current.attempts : 0;
    current.position = Math.max(0, Math.min(1, Number(current.position) || 0));
    if (current.mode === 'complete' && !problem.steps.find(s => s.id === current.gapStepId && s.gap)) current.gapStepId = problem.steps.find(s => s.gap)?.id || null;
    if (!['clean','assisted','reviewed','skipped','written'].includes(current.outcome)) { current.outcome = null; current.settled = false; }
    if(!['checked','revisit'].includes(current.methodReview))current.methodReview=null;
    lastTopic = saved.topicId;
  }
  function setupSelectors() {
    $('course-select').value=state.settings.course;
    const routes=Curriculum.ROUTES.filter(r=>r.course===state.settings.course);
    if(!routes.some(r=>r.id===state.settings.route))state.settings.route=state.settings.course==='further'?'further-all':'math-all';
    $('route-select').innerHTML=routes.map(r=>'<option value="'+esc(r.id)+'">'+esc(r.label)+'</option>').join('');
    $('route-select').value=state.settings.route;
    $('route-note').textContent=Curriculum.route(state.settings.route).note;
    const sections=Curriculum.sectionsFor(Content,state.settings.course,state.settings.route);
    if(!sections.some(s=>s.id===state.settings.section))state.settings.section='all';
    $('section-select').innerHTML='<option value="all">Mix all subjects in this route</option>'+Curriculum.route(state.settings.route).components.map(component=>'<optgroup label="'+esc(Curriculum.COMPONENTS[component])+'">'+sections.filter(s=>s.component===component).map(s=>'<option value="'+esc(s.id)+'">'+esc(s.id.split('-')[1]+' · '+s.label)+'</option>').join('')+'</optgroup>').join('');
    $('section-select').value=state.settings.section;
    const choices=availableTopics();
    if(!choices.some(t=>t.id===state.settings.topic))state.settings.topic='mix';
    let html = '<option value="mix">Mix exercises in this selection</option>';
    for (const group of ['Pure', 'Mechanics', 'Statistics']) {const groupTopics=choices.filter(t=>t.group===group);if(groupTopics.length)html += '<optgroup label="' + group + '">' + groupTopics.map(t => '<option value="' + esc(t.id) + '">' + esc(t.label) + '</option>').join('') + '</optgroup>';}
    $('topic-select').innerHTML = html;
    $('topic-select').value = state.settings.topic;
    $('support-select').value = state.settings.support;
    $('complexity-select').value = String(state.settings.level);
    $('session-length').value = String(state.settings.length);
    $('autoplay-toggle').checked = state.settings.autoplay;
    $('readouts-toggle').checked = state.settings.readouts;
    $('animation-speed').value = String(state.settings.speed);
    const variants=topic(state.settings.topic)?eligibleVariants(topic(state.settings.topic)):[];
    if(!variants.includes(state.settings.variant))state.settings.variant='auto';
    $('variant-select').innerHTML='<option value="auto">Rotate different question types</option>'+variants.map(v=>'<option value="'+esc(v)+'">'+esc(prettyVariant(v))+'</option>').join('');
    $('variant-select').value=state.settings.variant;
    $('variant-select').disabled=!variants.length;
    $('course-context').textContent=(state.settings.mixedReview?'Independent mixed review · ':'')+Curriculum.route(state.settings.route).label+' · '+sections.length+' syllabus subjects · Cambridge '+Curriculum.COURSES[state.settings.course].code+' (2026–2027)';
  }
  function prettyVariant(value){return String(value).replace(/([a-z])([A-Z])/g,'$1 $2').replace(/[_-]/g,' ').replace(/^./,s=>s.toUpperCase());}
  function renderPrerequisites(){
    const section=Content.SECTIONS.find(s=>s.id===problem.sectionId);
    const prior=(section?.prerequisites||[]).map(id=>Content.SECTIONS.find(s=>s.id===id)).filter(Boolean);
    const box=$('prerequisite-note');box.hidden=!prior.length&&current.mode!=='solve';
    box.innerHTML=(prior.length?'<strong>Useful preparation:</strong> '+prior.map(s=>'<button type="button" data-prerequisite="'+esc(s.id)+'">'+esc(s.label)+'</button>').join('')+'<span> You can explore this exercise at any time.</span>':'')+(current.mode==='solve'&&problem.assessment==='written'?'<p>This question includes a proof or interpretation. Its numerical checks are automatic; your written argument needs review against the criteria.</p>':'');
    if(!box.textContent.trim())box.hidden=true;
    if(current.mixedReview&&!current.settled)box.hidden=true;
  }
  function renderScenario(play = true) {
    summaryVisible = false;
    invalidStep = null;
    $('game-grid').hidden = false;
    $('session-summary').hidden = true;
    const meta = topic(current.topicId);
    $('scenario-title').textContent = current.mixedReview&&!current.settled?'A mathematical investigation':problem.title;
    $('scenario-story').textContent = problem.story;
    $('topic-tag').textContent = current.mixedReview&&!current.settled?'Independent review':(meta.course==='further'?'Further · ':'')+meta.group + ' · ' + (Content.SECTIONS.find(s=>s.id===problem.sectionId)?.component||meta.component);
    $('givens').innerHTML = problem.givens.map(x => '<li>' + esc(x) + '</li>').join('');
    $('assumptions').textContent = problem.assumptions;
    $('normal-reference').hidden=meta.group!=='Statistics';$('normal-reference-input').value='';$('normal-reference-output').textContent='';
    $('question').textContent = problem.question;
    $('question-type').textContent=prettyVariant(problem.variantId)+' · '+(Content.SECTIONS.find(s=>s.id===problem.sectionId)?.label||meta.label);
    $('question-type').hidden=current.mixedReview&&!current.settled;
    $('answer-instruction').textContent = current.mode === 'solve' ? 'Calculate the answers and compare your method after checking.' : 'Build a valid chain of reasoning. Take as long as you need.';
    $('mode-tag').textContent = SHORT[current.mode];
    $('mode-instructions').textContent = COPY[current.mode]+(current.mode==='complete'&&problem.concealWorkedValues?' Worked numerical calculations are hidden; use the model and the operation descriptions to calculate the blank.':'');
    $('reasoning-title').textContent = current.mode === 'solve' ? 'Let your own method emerge.' : 'Make the reasoning emerge.';
    $('cards-workspace').hidden = current.mode === 'solve';
    $('independent-workspace').hidden = current.mode !== 'solve';
    $('worked-solution').hidden = !current.settled;
    $('support-notice').hidden = true;
    $('feedback').hidden = true;
    $('feedback').className = 'feedback';
    $('scene').setAttribute('aria-label', (current.mixedReview&&!current.settled?'Mathematical investigation':problem.title) + '. ' + problem.story + ' Graph: ' + problem.scene.xLabel + ' against ' + problem.scene.yLabel + '. Read the model above for all required quantities.');
    $('scene-legend').innerHTML = (problem.scene.curves || []).map(c => '<span class="legend-item" style="--legend-color:' + ({mint:'#9cdec3',gold:'#e7bb74',blue:'#91c6ef'}[c.color] || '#9cdec3') + '">' + esc(c.label) + '</span>').join('');
    $('live-readouts').hidden = !state.settings.readouts||!!(problem.scene.concealReadouts&&!current.settled);
    renderPrerequisites();
    if (current.mode === 'solve') renderAnswerFields();
    else renderCards();
    if (current.settled) { renderSolution(); restoreFeedback(); }
    else if (current.feedback) restoreFeedback();
    syncActions();
    updateSession();
    if (scene) {
      const savedPosition = current.position || 0;
      scene.setProblem(problem);
      scene.setReveal(current.settled);
      scene.setSpeed(state.settings.speed);
      scene.seek(savedPosition);
      scene.setPlaying(play && state.settings.autoplay && !current.settled);
    }
    save();
  }
  function allCards() {
    return Engine.shuffleSteps(problem, current.seed + 9481, current.mode !== 'arrange');
  }
  function isGap(step) { return current.mode === 'complete' && !current.settled && step.id === current.gapStepId; }
  function concealedCalculations() {
    const hidden = new Set();
    if (current.mode !== 'complete' || current.settled || !current.gapStepId) return hidden;
    if(problem.concealWorkedValues){for(const step of problem.steps)if(step.id!==current.gapStepId)hidden.add(step.id);return hidden;}
    // Follow the actual dependency graph, not the canonical display order.
    // The bounded walk also handles a valid alternative ordering of the steps.
    for (let pass = 0; pass < problem.steps.length; pass++) {
      let changed = false;
      for (const step of problem.steps) {
        if (step.id === current.gapStepId || hidden.has(step.id)) continue;
        if (step.requires.some(id => id === current.gapStepId || hidden.has(id))) {
          hidden.add(step.id); changed = true;
        }
      }
      if (!changed) break;
    }
    return hidden;
  }
  function displayedStepText(step, hidden) { return hidden.has(step.id) ? problem.concealWorkedValues?Engine.gapOperationText(step,problem.steps.find(s=>s.id===current.gapStepId)?.gap):step.explanation : step.math; }
  function cardMath(step, inSequence, hidden) {
    if (!isGap(step)) return '<span class="' + (hidden.has(step.id) ? 'operation-text' : 'math') + '">' + esc(displayedStepText(step, hidden)) + '</span>';
    const g = step.gap;
    return '<span class="math">' + esc(g.before) + (inSequence ? '<input class="gap-input" data-gap="' + esc(step.id) + '" aria-label="Missing value for ' + esc(g.before + g.after) + '" type="text" autocomplete="off" spellcheck="false" placeholder="?" value="' + esc(current.gapValues[step.id] || '') + '"' + (current.settled ? ' disabled' : '') + '>' : '<span class="gap-placeholder">?</span>') + esc(g.after) + '</span>';
  }
  function renderCards(focusKey) {
    const hidden = concealedCalculations();
    const bank = allCards().filter(s => !current.order.includes(s.id));
    $('step-bank').innerHTML = bank.length ? bank.map(s => '<button type="button" class="step-card" data-add="' + esc(s.id) + '" draggable="' + !current.settled + '"' + (current.settled ? ' disabled' : '') + ' aria-label="Add step: ' + esc(isGap(s) ? s.gap.before + 'missing value' + s.gap.after : displayedStepText(s,hidden)) + '">' + cardMath(s,false,hidden) + '<span class="card-plus" aria-hidden="true">+</span></button>').join('') : '<p class="bank-empty">All cards placed.<br>Check how your steps depend on one another.</p>';
    $('bank-count').textContent = bank.length + ' available';
    const map = new Map([...problem.steps,...problem.distractors].map(s=>[s.id,s]));
    $('step-sequence').innerHTML = current.order.map((id, i) => {
      const s=map.get(id); if (!s) return '';
      return '<li class="ordered-step' + (invalidStep === id ? ' invalid' : '') + '" data-step="' + esc(id) + '" draggable="' + !current.settled + '"><div class="ordered-main"><span class="order-number">' + (i+1) + '.</span>' + cardMath(s,true,hidden) + '</div>' + (isGap(s) && !current.settled ? '<p class="gap-help">Use '+(s.gap.precision ?? 2)+' decimal places or a more precise expression.</p>' : '') + '<div class="step-controls"><button type="button" data-move="' + esc(id) + '" data-direction="-1" aria-label="Move step ' + (i+1) + ' earlier"' + (i===0 || current.settled ? ' disabled' : '') + '>Earlier</button><button type="button" data-move="' + esc(id) + '" data-direction="1" aria-label="Move step ' + (i+1) + ' later"' + (i===current.order.length-1 || current.settled ? ' disabled' : '') + '>Later</button><button type="button" data-remove="' + esc(id) + '" aria-label="Remove step ' + (i+1) + '"' + (current.settled ? ' disabled' : '') + '>Remove</button></div></li>';
    }).join('');
    $('empty-sequence').hidden = current.order.length > 0;
    $('sequence-count').textContent = current.order.length + ' / ' + problem.steps.length;
    $('clear-sequence').disabled = !current.order.length || current.settled;
    if (focusKey) {
      const f = [...document.querySelectorAll('[data-add],[data-remove],[data-move]')].find(el => el.dataset.remove === focusKey || el.dataset.add === focusKey);
      if(f) f.focus({preventScroll:true});
    }
  }
  function renderAnswerFields() {
    $('working-notes').value = current.notes;
    $('working-notes').readOnly = !!current.settled;
    $('answer-fields').innerHTML = problem.answers.map((a,i)=>'<div class="answer-field"><label for="answer-' + i + '">' + esc(a.label) + '</label><div class="answer-input-wrap"><input id="answer-' + i + '" data-answer="' + i + '" type="text" autocomplete="off" spellcheck="false" placeholder="Your answer" value="' + esc(current.inputs[i] || '') + '"' + (current.settled?' readonly':'') + '><span>' + esc(a.unit) + '</span></div><p class="precision-note">' + (a.precision===0?'Give an integer.':a.precision + ' decimal places, or a more precise value.') + '</p></div>').join('');
  }
  function changeOrder(fn, message, focusKey) {
    if(current.settled) return;
    fn(); invalidStep=null; current.feedback=null; $('feedback').hidden=true;
    renderCards(focusKey); save(); announce(message);
  }
  function showFeedback(kind,title,body,extra='') {
    const f=$('feedback'); f.hidden=false; f.className='feedback' + (kind==='error'?' error':kind==='hint'?' hint':'');
    f.innerHTML='<strong>'+esc(title)+'</strong><p>'+esc(body)+'</p>'+extra;
  }
  function restoreFeedback() {
    if(current.settled){
      const independent=current.mode==='solve';
      const skipped=current.outcome==='skipped';
      const title=skipped?'Scenario skipped.':current.outcome==='reviewed'?'Worked solution revealed.':current.outcome==='written'?'Numerical checks correct. Review your argument.':independent?'Your numerical answers are correct.':'Your reasoning holds together.';
      const body=skipped?'This scenario was recorded as skipped. You can review the worked reasoning below before trying fresh values.':current.outcome==='reviewed'?'Follow each operation and connect it back to the moving model. This scenario is recorded as reviewed.':current.outcome==='written'?'This proof or interpretation is not automatically marked. Compare your written argument with every review criterion below; this is recorded separately from independent numerical success.':independent?'Now compare your written method with the solution below. A correct number alone does not verify every step.':'Each step follows the information it needs. Other orders can also be valid when the steps are independent.';
      showFeedback(skipped?'hint':'success',title,body,'<p class="microcopy">'+esc(current.outcome==='clean'?'First attempt, no hints.':current.outcome==='assisted'?'Solved after practice or a hint.':'You can try the same topic with fresh values next.')+'</p>');
    } else if(current.feedback) showFeedback(current.feedback.kind,current.feedback.title,current.feedback.body);
  }
  function hint() {
    if(current.settled) return;
    current.hinted=true;
    const selected = new Set(current.order);
    const next = problem.steps.find(s=>!selected.has(s.id) && s.requires.every(id=>selected.has(id)));
    let text = problem.hint;
    if(current.hintCount && next && current.mode!=='solve') text=next.explanation;
    current.hintCount=(current.hintCount||0)+1;
    current.feedback={kind:'hint',title:current.hintCount>1?'Think about this relationship.':'A nudge in the right direction.',body:text};
    restoreFeedback(); save(); announce(text);
  }
  function readInputs() {
    for(const el of document.querySelectorAll('[data-answer]')) current.inputs[Number(el.dataset.answer)] = el.value;
    for(const el of document.querySelectorAll('[data-gap]')) current.gapValues[el.dataset.gap] = el.value;
    if(current.mode==='solve') current.notes=$('working-notes').value;
  }
  function check() {
    if(current.settled) return;
    readInputs();
    let result;
    if(current.mode==='solve'){
      if(problem.answers.some((a,i)=>Engine.parseNumber(current.inputs[i]||'')===null)){
        showFeedback('hint','Complete your numerical answers.','Enter a number or a mathematical expression in every answer box. Keep units in your working.');
        const empty = [...document.querySelectorAll('[data-answer]')].find(e=>Engine.parseNumber(e.value)===null); if(empty) empty.focus();
        save(); return;
      }
      result=Engine.checkAnswers(problem,current.inputs);
    }else{
      if(current.order.length < problem.steps.length){
        showFeedback('hint','Your explanation needs more steps.','Build a sequence using '+problem.steps.length+' correct cards, then check the relationships between them.');save();return;
      }
      if(current.mode==='complete' && current.gapStepId && current.order.includes(current.gapStepId) && Engine.parseNumber(current.gapValues[current.gapStepId]||'')===null){
        showFeedback('hint','Calculate the missing value.','Fill the blank in your reasoning with a number or expression before checking.');
        const input=document.querySelector('[data-gap]');if(input)input.focus();save();return;
      }
      result=Engine.validateOrder(problem,current.order,current.gapValues,{gapStepId:current.mode==='complete'?current.gapStepId:null});
    }
    current.attempts++;
    if(result.ok){
      settle(current.mode==='solve'&&problem.assessment==='written'?'written':current.attempts===1&&!current.hinted&&!current.revealed?'clean':'assisted');
      renderSolution();restoreFeedback();syncActions();
      if(current.mode==='solve')renderAnswerFields();else renderCards();
      scene?.setReveal(true);$('live-readouts').hidden=!state.settings.readouts;
      announce(current.mode==='solve'?'The numerical answers are correct. Compare your working below.':'Correct. Your reasoning holds together.');
      const next=$('next-scenario');next.focus({preventScroll:true});
    }else{
      invalidStep=result.stepId||null;
      const body=current.mode==='solve'?result.results.filter(r=>!r.ok).map((r)=>r.message).join(' '):result.message;
      current.feedback={kind:'error',title:current.mode==='solve'?'Revisit your calculation.':'There is a relationship to revisit.',body};
      if(current.mode!=='solve')renderCards();
      restoreFeedback();announce(body);
    }
    save();
  }
  function settle(outcome) {
    if(current.settled)return;
    current.settled=true;current.outcome=outcome;
    const s=statsFor(current.topicId);s.attempted++;s[outcome]++;
    if(outcome==='clean')s.cleanByMode[current.mode]++;
    const date=new Date().toISOString();
    const record={variant:problem.variantId,seed:current.seed,level:current.level,mode:current.mode,outcome,date,day:Curriculum.calendarDay(date),objectives:problem.objectives||[],methodReview:null,mixedReview:!!current.mixedReview};
    s.records.push(record);s.records=Curriculum.trimRecords(topic(current.topicId),s.records);
    state.session.push({...record,topicId:current.topicId,title:problem.title,course:problem.course});
    state.session=state.session.slice(-100);
    updateSession();save();
  }
  function reveal() {
    if(!current.settled){current.revealed=true;settle('reviewed');}
    renderSolution();restoreFeedback();syncActions();
    if(current.mode==='solve')renderAnswerFields();else renderCards();
    scene?.setReveal(true);$('live-readouts').hidden=!state.settings.readouts;save();announce('Worked solution shown. This is recorded as reviewed.');
  }
  function formatAnswer(value, precision) {
    return Number.isFinite(value)?value.toFixed(precision??2).replace(/-/g,'−'):'—';
  }
  function renderSolution() {
    $('worked-solution').hidden=false;
    $('scenario-title').textContent=problem.title;$('question-type').hidden=false;
    const meta=topic(current.topicId);$('topic-tag').textContent=(meta.course==='further'?'Further · ':'')+meta.group+' · '+(Content.SECTIONS.find(s=>s.id===problem.sectionId)?.component||meta.component);
    renderPrerequisites();
    $('solution-steps').innerHTML=problem.steps.map(s=>'<li><div class="solution-math">'+esc(s.math)+'</div><p class="solution-explanation">'+esc(s.explanation)+'</p></li>').join('');
    $('insight').textContent=problem.insight;
    $('transfer').textContent=problem.transfer;
    const answerBlock = document.createElement('div');answerBlock.className='solution-answer';
    answerBlock.innerHTML='<strong>Answer</strong><p>'+problem.answers.map(a=>esc(a.label)+': '+esc(formatAnswer(a.value,a.precision))+' '+esc(a.unit)).join('<br>')+'</p>';
    const old=$('worked-solution').querySelector('.solution-answer');if(old)old.remove();
    $('solution-steps').after(answerBlock);
    renderMethodReview();
  }
  function renderMethodReview(){
    const box=$('method-review');box.hidden=current.mode!=='solve'&&!(problem.rubric?.length);
    if(box.hidden)return;
    $('method-review-intro').textContent=problem.assessment==='written'?'A numerical check does not establish this argument. Compare your work with each criterion; a tutor can check any part you are unsure about.':'Compare your own method with these criteria. A different valid method is welcome.';
    const criteria=problem.rubric?.length?problem.rubric:['State the relationship or theorem you use and why its conditions hold.','Show the intermediate calculations, including domains, signs and units where relevant.','Check that your result answers the stated question and follows the required precision.'];
    $('method-rubric').innerHTML=criteria.map(x=>'<li>'+esc(x)+'</li>').join('');
    $('method-review-status').textContent=current.methodReview==='checked'?'Recorded as self-reviewed. This is separate from automatic numerical checks.':current.methodReview==='revisit'?'Marked for another look. Choose fresh values or revisit the prerequisite material.':'Your written method has not yet been self-reviewed.';
    $('method-checked').disabled=current.methodReview==='checked';$('method-revisit').disabled=current.methodReview==='revisit';
  }
  function reviewMethod(value){
    if(!current.settled)return;current.methodReview=value;
    const records=statsFor(current.topicId).records;
    const matching=r=>r.seed===current.seed&&r.variant===problem.variantId&&r.mode===current.mode;
    const record=[...records].reverse().find(matching);if(record)record.methodReview=value;
    const session=[...state.session].reverse().find(r=>r.topicId===current.topicId&&matching(r));if(session)session.methodReview=value;
    renderMethodReview();save();announce(value==='checked'?'Written work recorded as self-reviewed.':'Marked to revisit.');
  }
  function syncActions(){
    $('check-answer').hidden=current.settled;
    $('check-answer').textContent=current.mode==='solve'?'Check my answers':'Check reasoning';
    $('next-scenario').hidden=!current.settled;
    $('next-scenario').textContent=state.settings.length&&state.session.length>=state.settings.length?'See session review':'Next scenario';
    $('hint-button').hidden=current.settled;
    $('reveal-button').hidden=current.settled;
    $('skip-button').hidden=current.settled;
  }
  function updateSession(){
    const n=state.session.length+(current?.settled?0:1),total=state.settings.length;
    $('session-label').innerHTML=(total?'Scenario '+Math.min(n,total)+' <span>/ '+total+'</span>':'Open practice <span>· '+state.session.length+' explored</span>');
    $('session-dots').innerHTML=total?Array.from({length:total},(_,i)=>'<span class="'+(state.session[i]?(state.session[i].outcome==='clean'||state.session[i].outcome==='assisted'?'solved':'reviewed'):(i===state.session.length?'current':''))+'"></span>').join(''):'';
    $('session-dots').setAttribute('aria-label',state.session.length+' scenarios explored'+(total?' of '+total:''));
  }
  function next(skip=false){
    if(skip&&!current.settled)settle('skipped');
    if(state.settings.length&&state.session.length>=state.settings.length){showSummary();return;}
    const previousMode=current.mode, previousTopic=current.topicId;
    createScenario();renderScenario();
    if(state.settings.support==='auto'&&current.topicId===previousTopic&&MODES.indexOf(current.mode)>MODES.indexOf(previousMode)){
      $('support-notice').hidden=false;$('support-notice').textContent='Your varied first-attempt practice suggests trying less support: '+NAMES[current.mode].toLowerCase()+'. You can change this above at any time.';
    }
    if(window.innerWidth<961)$('scenario-title').scrollIntoView({block:'start',behavior:'auto'});
    announce((current.mixedReview?'New independent mixed-review scenario.':'New scenario. '+problem.title+'. ')+NAMES[current.mode]+'.');
  }
  function showSummary(){
    summaryVisible=true;scene?.setPlaying(false);$('game-grid').hidden=true;$('session-summary').hidden=false;
    const records=state.session,clean=records.filter(r=>r.outcome==='clean').length,assisted=records.filter(r=>r.outcome==='assisted').length;
    const labels={clean:'First try · no hints',assisted:'Solved with practice',reviewed:'Solution reviewed',skipped:'Skipped',written:'Written argument needs review'};
    $('session-summary').innerHTML='<span class="eyebrow">Pause. Notice what you understand.</span><h2>Your session, made visible.</h2><p>You explored '+records.length+' mathematical scenarios. Keep what clicked, and revisit the relationships that still need time.</p><div class="summary-stats"><div><strong>'+clean+'</strong><span>First attempt, no hints</span></div><div><strong>'+assisted+'</strong><span>Solved after practice</span></div><div><strong>'+(records.length-clean-assisted)+'</strong><span>Reviewed, skipped or written work</span></div></div><ul class="summary-history">'+records.map(r=>'<li>'+esc(topic(r.topicId)?.label||r.title)+'<span>'+esc(r.outcome==='written'&&r.methodReview==='checked'?'Written argument self-reviewed':r.outcome==='written'&&r.methodReview==='revisit'?'Written argument to revisit':labels[r.outcome])+'<br>'+esc(NAMES[r.mode])+'</span></li>').join('')+'</ul><p class="summary-note">A correct sequence is one step toward understanding. Test your progress with unfamiliar written questions and your own explanations.</p><div class="primary-actions"><button type="button" class="primary-button" id="new-session">Start another session</button><button type="button" class="secondary-button" id="review-topics">Choose a topic</button></div>';
    $('new-session').addEventListener('click',()=>{state.session=[];createScenario();renderScenario();$('scenario-title').scrollIntoView({block:'start'});});
    $('review-topics').addEventListener('click',()=>openProgress());
    $('session-summary').focus();save();
  }
  function changePractice(){
    topicBag=[];
    if(state.settings.section!=='all'||state.settings.topic!=='mix'||state.settings.support!=='solve')state.settings.mixedReview=false;
    setupSelectors();
    if(summaryVisible||(state.settings.length&&state.session.length>=state.settings.length))state.session=[];
    createScenario();renderScenario();
    announce('New practice settings applied. '+(current.mixedReview?'Independent mixed review.':problem.title+'.'));
  }
  function onFrame(frame){
    if(!problem||!current)return;
    current.position=frame.progress;
    $('timeline').value=String(Math.round(frame.progress*1000));
    const xl=problem.scene.xLabel||'';
    const units=xl.match(/\(([^)]+)\)/)?.[1]||'';
    const parameter=/Time/i.test(xl)?'t':xl==='x'?'x':/Input/.test(xl)?'x':'';
    const graphX=Number.isFinite(frame.graphX)?frame.graphX:frame.time;
    const independentScan=typeof frame.parameterLabel==='string'&&frame.parameterLabel.length>0&&Number.isFinite(frame.parameterValue);
    const value=independentScan?frame.parameterValue:graphX;
    const val=Number.isFinite(value)?value.toFixed(2):'0.00';
    const readout=$('time-readout');
    readout.textContent=independentScan?frame.parameterLabel+' = '+val:(parameter?parameter+' = ':'')+val+(units?' '+units:'');
    if(independentScan){
      readout.title='Independent path parameters; matching values do not mean the markers meet';
      readout.setAttribute('aria-label',readout.title);
    }else{
      readout.title=xl;
      readout.removeAttribute('aria-label');
    }
    $('play-label').textContent=frame.playing?'Pause':frame.progress>=1?'Play again':'Play';
    $('play-pause').setAttribute('aria-label',frame.playing?'Pause animation':'Play animation');
    $('play-icon').setAttribute('d',frame.playing?'M6 4v12M14 4v12':'M6 3l10 7-10 7z');
    const readouts=Array.isArray(frame.readouts)?frame.readouts:[];
    $('live-readouts').innerHTML=readouts.slice(0,3).map(r=>'<span>'+esc(r.label)+'<strong>'+esc(typeof r.value==='number'?(Number.isFinite(r.value)?Number(r.value.toFixed(2)):'undefined'):r.value)+' '+esc(r.unit||'')+'</strong></span>').join('');
    $('live-readouts').hidden=!state.settings.readouts||!!(problem.scene.concealReadouts&&!current.settled);
  }
  function openDialog(id){
    scene?.setPlaying(false);lastFocus=document.activeElement;
    const dialog=$(id);if(!dialog.open)dialog.showModal();
  }
  function closeDialog(dialog){dialog.close();if(lastFocus&&document.contains(lastFocus))lastFocus.focus({preventScroll:true});}
  function openProgress(){catalogueCourse=state.settings.course;$('catalogue-course').value=catalogueCourse;renderProgress();openDialog('progress-dialog');}
  function renderProgress(){
    const topics=Content.TOPICS.filter(t=>t.course===catalogueCourse),stats=topics.map(t=>statsFor(t.id));
    const sections=Curriculum.sectionsFor(Content,catalogueCourse,catalogueCourse==='further'?'further-all':'math-all');
    const attempted=stats.reduce((a,s)=>a+s.attempted,0),independent=stats.reduce((a,s)=>a+s.cleanByMode.solve,0);
    const totalObjectives=sections.reduce((n,s)=>n+s.objectives.length,0),mapped=sections.reduce((n,s)=>n+Curriculum.coverage(Content,s).mapped,0);
    $('progress-overview').innerHTML='<div><strong>'+attempted+'</strong><span>'+esc(Curriculum.COURSES[catalogueCourse].name)+' scenarios explored</span></div><div><strong>'+independent+'</strong><span>Independent numerical successes, first try</span></div><div><strong>'+mapped+' / '+totalObjectives+'</strong><span>Mapped learning objectives with practice</span></div>';
    const query=$('catalogue-search').value.trim().toLowerCase();
    const visible=sections.filter(section=>{
      const mapped=Curriculum.coverage(Content,section);
      const area=mapped.families[0]?.group||'Pure';
      const text=[section.id,section.label,Curriculum.COMPONENTS[section.component],...section.objectives.map(o=>o.text),...mapped.families.map(t=>t.label)].join(' ').toLowerCase();
      return (filter==='All'||area===filter)&&(!query||text.includes(query));
    });
    $('topic-catalogue').innerHTML=visible.map(section=>{
      const c=Curriculum.coverage(Content,section),practised=c.families.filter(t=>statsFor(t.id).attempted).length;
      return '<details class="curriculum-section"'+(query||section.id===state.settings.section?' open':'')+'><summary><strong>'+esc(section.id.split('-')[1]+' · '+section.label)+'</strong><span>'+esc(Curriculum.COMPONENTS[section.component])+' · '+c.variants+' question types · '+practised+' / '+c.families.length+' exercises explored</span></summary><div class="curriculum-content"><h3>Learning objectives</h3><ul class="objective-list">'+c.objectives.map(objective=>{
        const available=c.families.filter(t=>t.objectives?.includes(objective.id));
        const evidence=Curriculum.objectiveEvidence(state.stats,objective.id);
        return '<li>'+esc(objective.text)+'<span class="objective-evidence'+(!available.length?' objective-unavailable':'')+'">'+(available.length?'Practice available · '+esc(evidence.status):'Practice not yet mapped')+(evidence.attempts?' · '+evidence.attempts+' attempts':'')+(evidence.independent?' · '+evidence.variants+' independently checked question types':'')+'</span></li>';
      }).join('')+'</ul><h3>Choose an exercise</h3><div class="section-exercises">'+c.families.map(t=>{
        const s=statsFor(t.id),variants=Curriculum.variantsFor(Content,t,catalogueCourse,catalogueCourse==='further'?'further-all':'math-all',section.id),mode=Curriculum.supportFor({...t,variants},s,state.settings.level);
        return '<article class="topic-entry"><span class="topic-meta">'+variants.length+' question '+(variants.length===1?'type':'types')+'</span><h3>'+esc(t.label)+'</h3><p>'+esc(t.summary)+'</p><span class="topic-record">'+(s.attempted?s.clean+' first-try successes · '+s.attempted+' explored':'Not explored yet')+'<br>Suggested support: '+esc(SHORT[mode].toLowerCase())+'</span><button type="button" data-topic="'+esc(t.id)+'" data-section="'+esc(section.id)+'">Practise this exercise</button></article>';
      }).join('')+'</div></div></details>';
    }).join('')||'<p class="catalogue-empty">No subjects match this search. Try a broader term or select All topics.</p>';
  }
  function exportProgress(){
    const data={format:'Emergent Mathematics practice record',version:2,contentRevision:CONTENT_REVISION,exportedAt:new Date().toISOString(),settings:state.settings,sources:Content.SOURCES,topics:Content.TOPICS.map(t=>({id:t.id,topic:t.label,course:t.course,group:t.group,section:t.section,alsoSections:t.alsoSections||[],syllabus:t.syllabus,...statsFor(t.id)})),session:state.session};
    const blob=new Blob([JSON.stringify(data,null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');
    a.href=url;a.download='emergent-mathematics-progress-'+new Date().toISOString().slice(0,10)+'.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
    announce('Your progress download is ready.');
  }
  function exportCurriculum(){
    const rows=[['Course','Component','Section','Learning objective','Objective ID','Exercise families','Question types','Your practice evidence']];
    for(const s of Content.SECTIONS)for(const objective of s.objectives){
      const mapped=Curriculum.coverage(Content,s).families.filter(t=>t.objectives?.includes(objective.id));
      const variantCount=mapped.reduce((n,t)=>n+Curriculum.variantsFor(Content,t,s.course,s.course==='further'?'further-all':'math-all',s.id).filter(v=>t.variantObjectives?.[v]?.includes(objective.id)).length,0);
      rows.push([Curriculum.COURSES[s.course].name,Curriculum.COMPONENTS[s.component],s.id,objective.text,objective.id,mapped.map(t=>t.label).join('; '),variantCount,Curriculum.objectiveEvidence(state.stats,objective.id).status]);
    }
    const quote=value=>'"'+String(value).replace(/"/g,'""')+'"';
    const blob=new Blob(['\ufeff'+rows.map(r=>r.map(quote).join(',')).join('\r\n')],{type:'text/csv;charset=utf-8'}),url=URL.createObjectURL(blob),a=document.createElement('a');
    a.href=url;a.download='emergent-mathematics-syllabus-checklist.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);announce('The syllabus checklist is ready.');
  }
  function chooseSection(id,topicId='mix'){
    const section=Content.SECTIONS.find(s=>s.id===id);if(!section)return;
    state.settings.route=Curriculum.routeForSection(Content,state.settings.route,id);state.settings.course=section.course;state.settings.section=id;state.settings.topic=topicId;state.settings.variant='auto';changePractice();
  }

  $('step-bank').addEventListener('click',e=>{
    const btn=e.target.closest('[data-add]');if(!btn)return;const id=btn.dataset.add;
    changeOrder(()=>{if(!current.order.includes(id))current.order.push(id);},'Step added to position '+(current.order.length+1)+'.',id);
  });
  $('step-sequence').addEventListener('click',e=>{
    const remove=e.target.closest('[data-remove]');if(remove){const id=remove.dataset.remove;changeOrder(()=>{current.order=current.order.filter(x=>x!==id);},'Step returned to the bank.',id);return;}
    const move=e.target.closest('[data-move]');if(move){const id=move.dataset.move,i=current.order.indexOf(id),j=i+Number(move.dataset.direction);if(j<0||j>=current.order.length)return;changeOrder(()=>{[current.order[i],current.order[j]]=[current.order[j],current.order[i]];},'Step moved to position '+(j+1)+'.',id);}
  });
  $('clear-sequence').addEventListener('click',()=>changeOrder(()=>{current.order=[];},'Sequence cleared. The cards are available again.'));
  $('step-sequence').addEventListener('input',e=>{if(e.target.matches('[data-gap]')){current.gapValues[e.target.dataset.gap]=e.target.value;queueSave();}});
  $('independent-workspace').addEventListener('input',()=>{readInputs();queueSave();});
  $('independent-workspace').addEventListener('submit',e=>{e.preventDefault();check();});
  $('cards-workspace').addEventListener('dragstart',e=>{
    const card=e.target.closest('[data-add],[data-step]');if(!card||current.settled||e.target.matches('input')){e.preventDefault();return;}
    currentDrag=card.dataset.add||card.dataset.step;e.dataTransfer.setData('text/plain',currentDrag);e.dataTransfer.effectAllowed='move';
  });
  $('cards-workspace').addEventListener('dragend',()=>{currentDrag=null;document.querySelectorAll('.drag-over').forEach(e=>e.classList.remove('drag-over'));});
  const seqSection=document.querySelector('.sequence-section');
  seqSection.addEventListener('dragover',e=>{if(!currentDrag||current.settled)return;e.preventDefault();seqSection.classList.add('drag-over');});
  seqSection.addEventListener('dragleave',e=>{if(!seqSection.contains(e.relatedTarget))seqSection.classList.remove('drag-over');});
  seqSection.addEventListener('drop',e=>{
    if(!currentDrag||current.settled)return;e.preventDefault();const id=currentDrag;const target=e.target.closest('[data-step]')?.dataset.step;
    changeOrder(()=>{current.order=current.order.filter(x=>x!==id);let i=target?current.order.indexOf(target):-1;if(i<0)i=current.order.length;current.order.splice(i,0,id);},'Step placed in your reasoning.',id);
    currentDrag=null;seqSection.classList.remove('drag-over');
  });
  $('step-bank').addEventListener('dragover',e=>{if(currentDrag)e.preventDefault();});
  $('step-bank').addEventListener('drop',e=>{if(!currentDrag||current.settled)return;e.preventDefault();const id=currentDrag;changeOrder(()=>{current.order=current.order.filter(x=>x!==id);},'Step returned to the bank.',id);currentDrag=null;});
  $('check-answer').addEventListener('click',check);
  $('hint-button').addEventListener('click',hint);
  $('reveal-button').addEventListener('click',reveal);
  $('next-scenario').addEventListener('click',()=>next());
  $('skip-button').addEventListener('click',()=>next(true));
  $('course-select').addEventListener('change',e=>{state.settings.course=e.target.value;state.settings.route=e.target.value==='further'?'further-all':'math-all';state.settings.section='all';state.settings.topic='mix';state.settings.variant='auto';changePractice();});
  $('section-select').addEventListener('change',e=>{state.settings.section=e.target.value;state.settings.topic='mix';state.settings.variant='auto';changePractice();});
  $('route-select').addEventListener('change',e=>{state.settings.route=e.target.value;state.settings.section='all';state.settings.topic='mix';state.settings.variant='auto';changePractice();});
  $('variant-select').addEventListener('change',e=>{state.settings.variant=e.target.value;changePractice();});
  $('topic-select').addEventListener('change',e=>{state.settings.topic=e.target.value;state.settings.variant='auto';changePractice();});
  $('support-select').addEventListener('change',e=>{state.settings.support=e.target.value;changePractice();});
  $('complexity-select').addEventListener('change',e=>{state.settings.level=Number(e.target.value);changePractice();});
  $('session-length').addEventListener('change',e=>{state.settings.length=Number(e.target.value);updateSession();if(current)syncActions();save();});
  $('autoplay-toggle').addEventListener('change',e=>{state.settings.autoplay=e.target.checked;save();});
  $('readouts-toggle').addEventListener('change',e=>{state.settings.readouts=e.target.checked;$('live-readouts').hidden=!e.target.checked||!!(problem?.scene.concealReadouts&&!current?.settled);save();});
  $('animation-speed').addEventListener('change',e=>{state.settings.speed=Number(e.target.value);scene?.setSpeed(state.settings.speed);save();});
  $('play-pause').addEventListener('click',()=>{if(scene)scene.setPlaying(!scene.getState().playing);});
  $('replay').addEventListener('click',()=>{scene?.seek(0);scene?.setPlaying(true);});
  $('timeline').addEventListener('input',e=>{scene?.setPlaying(false);scene?.seek(Number(e.target.value)/1000);queueSave();});
  $('help-open').addEventListener('click',()=>openDialog('help-dialog'));
  $('settings-open').addEventListener('click',()=>openDialog('settings-dialog'));
  $('course-settings').addEventListener('click',()=>openDialog('settings-dialog'));
  $('mixed-review').addEventListener('click',()=>{state.settings.section='all';state.settings.topic='mix';state.settings.support='solve';state.settings.variant='auto';state.settings.mixedReview=true;changePractice();announce('Independent mixed review. Choose your own method; subject labels appear after checking.');});
  $('method-checked').addEventListener('click',()=>reviewMethod('checked'));
  $('method-revisit').addEventListener('click',()=>reviewMethod('revisit'));
  $('catalogue-course').addEventListener('change',e=>{catalogueCourse=e.target.value;renderProgress();});
  $('catalogue-search').addEventListener('input',renderProgress);
  $('prerequisite-note').addEventListener('click',e=>{const button=e.target.closest('[data-prerequisite]');if(button)chooseSection(button.dataset.prerequisite);});
  $('progress-open').addEventListener('click',openProgress);
  $('coverage-open').addEventListener('click',()=>{openProgress();$('progress-dialog').querySelector('.syllabus-note').open=true;});
  document.querySelectorAll('[data-close]').forEach(button=>button.addEventListener('click',()=>closeDialog(button.closest('dialog'))));
  document.querySelectorAll('dialog').forEach(dialog=>{
    dialog.addEventListener('click',e=>{if(e.target===dialog){const b=dialog.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)closeDialog(dialog);}});
    dialog.addEventListener('close',()=>{if(!document.querySelector('dialog[open]')&&lastFocus&&document.contains(lastFocus))lastFocus.focus({preventScroll:true});});
  });
  document.querySelectorAll('[data-filter]').forEach(button=>button.addEventListener('click',()=>{
    filter=button.dataset.filter;document.querySelectorAll('[data-filter]').forEach(b=>{b.classList.toggle('active',b===button);b.setAttribute('aria-pressed',String(b===button));});renderProgress();
  }));
  $('topic-catalogue').addEventListener('click',e=>{
    const b=e.target.closest('[data-topic]');if(!b)return;closeDialog($('progress-dialog'));chooseSection(b.dataset.section,b.dataset.topic);$('scenario-title').scrollIntoView({block:'start'});
  });
  $('export-progress').addEventListener('click',exportProgress);
  $('export-curriculum').addEventListener('click',exportCurriculum);
  $('normal-reference-mode').addEventListener('change',()=>{$('normal-reference-label').textContent=$('normal-reference-mode').value==='inverse'?'Left-tail probability p':'Standardised value z';$('normal-reference-output').textContent='';});
  $('normal-reference-form').addEventListener('submit',e=>{
    e.preventDefault();const n=Engine.parseNumber($('normal-reference-input').value),mode=$('normal-reference-mode').value,out=$('normal-reference-output');
    if(n===null){out.textContent='Enter a finite number or mathematical expression.';return;}
    if(mode==='inverse'&&!(n>0&&n<1)){out.textContent='Enter a probability strictly between 0 and 1.';return;}
    const value=mode==='inverse'?window.EMKit.inverseNormal(n):mode==='upper'?window.EMKit.normalCDF(-n):window.EMKit.normalCDF(n);
    out.textContent=(mode==='inverse'?'z ≈ ':mode==='upper'?'P(Z > z) ≈ ':'Φ(z) ≈ ')+(Math.abs(value)>0&&Math.abs(value)<.000001?value.toExponential(8):value.toFixed(8));
  });
  $('reset-progress').addEventListener('click',()=>openDialog('confirm-dialog'));
  $('confirm-reset').addEventListener('click',()=>{
    state.stats={};state.session=[];state.recent=[];storageAvailable=true;$('storage-note').hidden=true;
    closeDialog($('confirm-dialog'));createScenario();renderScenario(false);renderProgress();announce('Emergent Mathematics progress reset.');
  });
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape')return;
    if(e.target.matches('input,textarea,select,button')||document.querySelector('dialog[open]'))return;
    if(e.code==='Space'&&!summaryVisible){e.preventDefault();scene?.setPlaying(!scene.getState().playing);}
  });
  document.addEventListener('visibilitychange',()=>{if(document.hidden){scene?.setPlaying(false);save();}});
  window.addEventListener('pagehide',save);

  setupSelectors();
  try {
    scene=window.EMScene.create($('scene'),onFrame);
    if(state.active)restoreScenario(state.active);else createScenario();
    renderScenario(!state.active);
    if(state.settings.length&&state.session.length>=state.settings.length&&current.settled)showSummary();
  } catch(error) {
    console.error('Emergent Mathematics could not initialise:',error);
    $('load-error').hidden=false;$('game-grid').hidden=true;
  }
  if(!storageAvailable)$('storage-note').hidden=false;
})();
