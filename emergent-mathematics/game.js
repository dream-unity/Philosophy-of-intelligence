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
  const CONTENT_REVISION = '2026-12-05.8';
  const MODES = ['arrange', 'select', 'complete', 'solve'];
  const ALL_MODES = ['arrange', 'select', 'complete', 'critique', 'counterexample', 'synthesize', 'proof', 'synoptic', 'mindseye', 'solve'];
  const NAMES = { arrange: 'Order all the steps', select: 'Choose the right steps', complete: 'Fill a missing value', critique: 'Spot the flaw', counterexample: 'Disprove by counterexample', synthesize: 'Shape a model to fit', proof: 'Construct a proof', synoptic: 'Multi-part investigation', mindseye: 'Visualise in your mind’s eye', solve: 'Solve without cards' };
  const SHORT = { arrange: 'Order', select: 'Choose', complete: 'Complete', critique: 'Critique', counterexample: 'Disprove', synthesize: 'Synthesise', proof: 'Proof', synoptic: 'Multi-part', mindseye: 'Mind’s eye', solve: 'Independent' };
  const COPY = {
    arrange: 'Use every card. Tap the steps in a valid order: a step must follow the information it needs.',
    select: 'Some cards contain mistakes. Choose only the correct steps and arrange them into a valid explanation.',
    complete: 'Choose the correct steps, arrange them, and calculate the missing value. Leave the incorrect cards behind. Later calculations show the operation until you finish.',
    critique: 'One step in this proposed solution contains a mathematical flaw. Select the flawed line and diagnose why it fails.',
    counterexample: 'Test the false mathematical conjecture below by constructing concrete numbers that obey its premise yet break its conclusion.',
    synthesize: 'Tune the parameters (or drag force vectors directly on the canvas) until your live model satisfies every constraint simultaneously.',
    proof: 'Select a mathematically airtight statement for each logical stage of the proof. Watch out for circular reasoning and skipped base cases.',
    synoptic: 'Work through linked stages (a) → (b) → (c). Later parts recognise Error-Carried-Forward (ECF) method marks if your formula is sound for your earlier answer.',
    mindseye: 'The animated graph is veiled. Read the model equations, form a clear picture in your mind, commit your three predictions, and lift the veil to test them.',
    solve: 'Build your own solution on paper or below. Verify your algebraic derivation chain if you wish, enter your answers, then compare your method.'
  };
  const esc = text => String(text ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const mathHTML = text => Engine.formatMathHTML ? Engine.formatMathHTML(text) : esc(text);
  const topic = id => Content.TOPICS.find(t => t.id === id);
  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const defaults = () => ({ version: 1, settings: { course:'mathematics',route:'math-all',section:'9709-1.1',variant:'auto',mixedReview:false,topic: 'quadratic', support: 'auto', level: 2, length: 6, autoplay: !reducedMotion, readouts: true, speed: 1 }, stats: {}, recent: [], session: [], notebook: [], diagnostics: [], active: null });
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
  let solutionTab = 'steps';
  let selectedDagNode = null;
  let activeVariation = null;
  let variationOptions = [];
  let variationState = { selected: null, committed: false, value: null, active: false };
  let equationsHidden = false;
  let activeInstrument = 'none';
  let flawChallenge = null;
  let critiqueChoice = { line: null, reason: null };
  let counterexampleChallenge = null;
  let counterexampleInputs = {};
  let inverseChallenge = null;
  let inverseValues = {};
  let proofChallenge = null;
  let proofSelections = {};
  let proofAudit = null;
  let synopticInvestigation = null;
  let synopticInputs = {};
  let synopticAudit = null;
  let mindsEyeChallenge = null;
  let mindsEyeAnswers = { shape: null, landmarkU: 0.5, midSign: null };
  let mindsEyeResult = null;
  let pinnedStepFocus = null;
  let activeBridge = null;
  let bridgeChoice = null;
  let progressView = 'list';
  let selectedConceptNode = null;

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
      if ([...ALL_MODES, 'auto'].includes(s.support)) blank.settings.support = s.support;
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
      if (Array.isArray(saved.notebook)) blank.notebook = saved.notebook.map(Curriculum.safeNotebookEntry).filter(Boolean).slice(0, 120);
      if (Array.isArray(saved.diagnostics)) blank.diagnostics = saved.diagnostics.map(Curriculum.safeDiagnosticEntry).filter(Boolean).slice(-200);
      if (saved.active && saved.active.contentRevision === CONTENT_REVISION && topic(saved.active.topicId) && Number.isFinite(saved.active.seed) && ALL_MODES.includes(saved.active.mode) && [1,2,3].includes(saved.active.level)) blank.active = saved.active;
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
    updateNotebookBadge();
    updateDueShortcut();
  }
  function updateNotebookBadge(){
    const count = state.notebook.length;
    const badge = $('notebook-count');
    if(!badge) return;
    badge.textContent = String(count);
    badge.hidden = !count;
  }
  function updateDueShortcut(){
    const btn = $('due-revisit-btn');
    if(!btn) return;
    const due = Curriculum.dueReviewsFor(Content, state.stats, state.settings.course, state.settings.route, undefined, state.diagnostics);
    btn.hidden = !due.length;
    if(due.length) btn.textContent = 'Due for revisit (' + due.length + ')';
  }
  function logDiagnostic(code){
    if(!code || !current || !problem) return;
    const entry = Curriculum.safeDiagnosticEntry({
      code,
      topicId: current.topicId,
      sectionId: current.sectionId || problem.sectionId || '',
      course: problem.course || state.settings.course,
      mode: current.mode,
      date: new Date().toISOString()
    });
    if(!entry) return;
    state.diagnostics.push(entry);
    if(state.diagnostics.length > 200) state.diagnostics = state.diagnostics.slice(-200);
    updateDueShortcut();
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
  function syncEquationsVisibility(){
    $('givens').hidden = equationsHidden;
    $('assumptions-details').hidden = equationsHidden;
    $('model-blind-note').hidden = !equationsHidden;
    const btn = $('toggle-equations-btn');
    if(btn){
      btn.setAttribute('aria-pressed', String(equationsHidden));
      btn.textContent = equationsHidden ? 'Reveal model equations' : 'Hide equations · observe first';
    }
  }
  function renderInstrumentBar(){
    const bar = $('instrument-bar');
    if(!bar || !problem) return;
    if((current?.mode === 'synthesize' || current?.mode === 'mindseye') && !current?.settled){ bar.hidden = true; return; }
    const list = window.EMScene.availableInstruments ? window.EMScene.availableInstruments(problem) : [];
    bar.hidden = !list.length;
    if(!list.length) return;
    if(activeInstrument !== 'none' && !list.some(i => i.id === activeInstrument)) activeInstrument = 'none';
    const tabs = [{ id: 'none', label: 'Off' }, ...list];
    $('instrument-tabs').innerHTML = tabs.map(t => '<button type="button" role="tab" class="inst-tab' + (activeInstrument === t.id ? ' active' : '') + '" aria-selected="' + String(activeInstrument === t.id) + '" data-instrument="' + esc(t.id) + '">' + esc(t.label) + '</button>').join('');
    const activeMeta = list.find(i => i.id === activeInstrument) || null;
    $('instrument-controls').hidden = !activeMeta;
    const isSketch = activeInstrument === 'sketch-deriv';
    const isMatrix = activeInstrument === 'matrix';
    $('instrument-slider-wrap').hidden = !activeMeta || isSketch;
    $('instrument-sketch-actions').hidden = !isSketch;
    $('instrument-matrix-actions').hidden = !isMatrix;
    if(activeMeta){
      $('instrument-param-label').textContent = activeMeta.paramLabel;
      const st = scene ? scene.getState() : null;
      const curParam = st ? Math.round((st.instrument?.param ?? 0.5) * 100) : 50;
      $('instrument-slider').value = String(curParam);
      $('instrument-readout').textContent = st?.instrumentReadout?.summary || activeMeta.description;
      if(isSketch){
        $('sketch-check-btn').disabled = !(st && st.sketchCount >= 4);
      }
    }
  }
  function checkDerivativeSketch(){
    if(!scene || !problem) return;
    const pts = scene.getSketchPoints ? scene.getSketchPoints() : [];
    const result = Engine.gradeDerivativeSketch(pts, problem);
    if(result.enoughData) scene.revealSketch?.(result);
    $('instrument-readout').textContent = result.message;
    announce(result.message);
  }
  function renderCritique(){
    if(!problem) return;
    if(!flawChallenge) flawChallenge = Engine.buildFlawChallenge(problem, current.seed);
    if(!flawChallenge) return;
    $('critique-lines').innerHTML = flawChallenge.lines.map(line => {
      const sel = critiqueChoice.line === line.index;
      const isFlawedReveal = current.settled && line.index === flawChallenge.flawedIndex;
      let cls = 'critique-line';
      if(sel) cls += ' selected';
      if(isFlawedReveal) cls += ' flawed-reveal';
      return '<li><button type="button" class="' + cls + '" data-critique-line="' + line.index + '"' + (current.settled ? ' disabled' : '') + ' aria-pressed="' + String(sel) + '"><span class="order-number">' + (line.index + 1) + '.</span><span class="math">' + esc(line.math) + '</span></button></li>';
    }).join('');
    $('critique-reasons').innerHTML = flawChallenge.reasonOptions.map(opt => {
      const sel = critiqueChoice.reason === opt.id;
      let cls = 'prediction-option';
      if(sel) cls += ' selected';
      if(current.settled){
        if(opt.id === flawChallenge.correctReasonId) cls += ' correct';
        else if(sel) cls += ' wrong';
      }
      return '<button type="button" class="' + cls + '" role="radio" aria-checked="' + String(sel) + '" data-critique-reason="' + esc(opt.id) + '"' + (current.settled ? ' disabled' : '') + '><span class="prediction-radio" aria-hidden="true"></span><span>' + esc(opt.label) + '</span></button>';
    }).join('');
    const repair = $('critique-repair');
    if(current.settled){
      repair.hidden = false;
      repair.innerHTML = '<strong>Repaired step ' + (flawChallenge.flawedIndex + 1) + '</strong><div class="repair-math">' + esc(flawChallenge.repairedStep.math) + '</div><p>' + esc(flawChallenge.repairedStep.explanation) + '</p>';
    } else {
      repair.hidden = true;
      repair.innerHTML = '';
    }
  }
  function renderCounterexample(){
    if(!problem) return;
    if(!counterexampleChallenge) counterexampleChallenge = Engine.buildCounterexampleChallenge(problem, current.seed);
    if(!counterexampleChallenge) return;
    $('counterexample-title').textContent = counterexampleChallenge.title;
    $('counterexample-claim').textContent = counterexampleChallenge.claim;
    $('counterexample-premise').textContent = counterexampleChallenge.premise;
    $('counterexample-fields').innerHTML = counterexampleChallenge.fields.map(f => '<div class="answer-field"><label for="ce-' + esc(f.id) + '">' + esc(f.label) + '</label><div class="answer-input-wrap"><input id="ce-' + esc(f.id) + '" data-ce-field="' + esc(f.id) + '" type="text" autocomplete="off" spellcheck="false" placeholder="' + esc(f.placeholder || 'Enter a value') + '" value="' + esc(counterexampleInputs[f.id] || '') + '"' + (current.settled ? ' readonly' : '') + '></div></div>').join('');
    const thm = $('counterexample-theorem');
    if(current.settled){
      thm.hidden = false;
      thm.innerHTML = '<strong>The true mathematical principle</strong><p>' + esc(counterexampleChallenge.repairedTheorem) + '</p>';
    } else {
      thm.hidden = true;
      thm.innerHTML = '';
    }
  }
  function syncSynthesisCanvas(){
    if(!scene) return;
    if(current?.mode !== 'synthesize' || !inverseChallenge){
      scene.setSynthesisOverlay(null);
      return;
    }
    const ch = inverseChallenge;
    const v = inverseValues;
    if(ch.kind === 'force-equilibrium' && ch.evaluateForce){
      scene.setSynthesisOverlay({
        kind: 'force-equilibrium',
        force: ch.evaluateForce(v),
        onForceDrag: (which, mag, deg) => {
          if(current.settled) return;
          if(which === 'f1'){ inverseValues.f1 = mag; inverseValues.a1 = deg; }
          else { inverseValues.f2 = mag; inverseValues.a2 = deg; }
          updateSynthesizeLive();
        }
      });
    } else if(ch.kind === 'matrix-fit' && ch.evaluateMatrix){
      scene.setSynthesisOverlay({
        kind: 'matrix-fit',
        matrix: ch.evaluateMatrix(v)
      });
    } else if(ch.kind === 'curve-fit' && ch.evaluateCurve){
      scene.setSynthesisOverlay({
        kind: 'curve-fit',
        domain: ch.domain,
        fn: ch.evaluateCurve(v),
        targetPins: ch.targetPins || []
      });
    }
  }
  function updateSynthesizeLive(){
    if(!inverseChallenge) return;
    const evalRes = Engine.verifyInverseModel(inverseChallenge, inverseValues);
    $('synth-formula').innerHTML = mathHTML(evalRes.formula || '');
    for(const p of inverseChallenge.params){
      const val = inverseValues[p.id];
      const inp = $('synth-slider-' + p.id);
      const out = $('synth-val-' + p.id);
      if(inp && Number(inp.value) !== val) inp.value = String(val);
      if(out) out.textContent = formatParamValue(val, p.unit);
    }
    $('synth-constraints').innerHTML = evalRes.results.map(r => '<li class="synth-constraint ' + (r.met ? 'met' : 'unmet') + '"><div class="synth-constraint-main"><span class="synth-constraint-status" aria-hidden="true">' + (r.met ? '✓' : '○') + '</span><span class="synth-constraint-label">' + esc(r.label) + '</span></div><span class="synth-constraint-vals">' + esc(r.actual) + ' / ' + esc(r.target) + '</span></li>').join('');
    syncSynthesisCanvas();
  }
  function renderSynthesize(){
    if(!problem) return;
    if(!inverseChallenge){
      inverseChallenge = Engine.buildInverseChallenge(problem, current.seed);
      inverseValues = {};
      if(inverseChallenge){
        for(const p of inverseChallenge.params) inverseValues[p.id] = p.initial;
      }
    }
    if(!inverseChallenge) return;
    $('synth-title').textContent = inverseChallenge.title;
    $('synth-prompt').textContent = inverseChallenge.prompt;
    $('synth-sliders').innerHTML = inverseChallenge.params.map(p => '<div class="synth-slider-row"><div class="synth-slider-head"><label for="synth-slider-' + esc(p.id) + '">' + esc(p.label) + '</label><output id="synth-val-' + esc(p.id) + '" for="synth-slider-' + esc(p.id) + '">' + esc(formatParamValue(inverseValues[p.id], p.unit)) + '</output></div><input id="synth-slider-' + esc(p.id) + '" data-synth-param="' + esc(p.id) + '" type="range" min="' + esc(p.min) + '" max="' + esc(p.max) + '" step="' + esc(p.step) + '" value="' + esc(inverseValues[p.id]) + '"' + (current.settled ? ' disabled' : '') + '></div>').join('');
    const ins = $('synth-insight');
    if(current.settled){
      ins.hidden = false;
      ins.innerHTML = '<strong>Why this model works</strong><p>' + esc(inverseChallenge.insight) + '</p>';
    } else {
      ins.hidden = true;
      ins.innerHTML = '';
    }
    updateSynthesizeLive();
  }
  function renderProof(){
    if(!problem) return;
    if(!proofChallenge) proofChallenge = Engine.buildProofChallenge(problem, current.seed);
    if(!proofChallenge) return;
    $('proof-arch').textContent = proofChallenge.architecture;
    $('proof-title').textContent = proofChallenge.title;
    $('proof-claim').innerHTML = mathHTML(proofChallenge.claim);
    const auditMap = new Map((proofAudit?.results || []).map(r => [r.slotId, r]));
    $('proof-slots').innerHTML = proofChallenge.slots.map(slot => {
      const chosenId = proofSelections[slot.id] || null;
      const a = auditMap.get(slot.id) || null;
      let slotCls = 'proof-slot';
      let badge = chosenId ? 'Selected' : 'Choose statement';
      if(current.settled){ slotCls += ' slot-ok'; badge = '✓ Verified'; }
      else if(a){ slotCls += a.ok ? ' slot-ok' : ' slot-error'; badge = a.ok ? '✓ Sound' : '✕ Flaw detected'; }
      const optsHtml = slot.options.map(opt => {
        const sel = chosenId === opt.id;
        let cls = 'proof-opt-btn';
        if(sel) cls += ' selected';
        if(current.settled){
          if(opt.id === 'ok') cls += ' correct';
          else if(sel) cls += ' wrong';
        } else if(a && sel){
          cls += a.ok ? ' correct' : ' wrong';
        }
        return '<button type="button" class="' + cls + '" role="radio" aria-checked="' + String(sel) + '" data-proof-slot="' + esc(slot.id) + '" data-proof-opt="' + esc(opt.id) + '"' + (current.settled ? ' disabled' : '') + '><span class="prediction-radio" aria-hidden="true"></span><span>' + mathHTML(opt.text) + '</span></button>';
      }).join('');
      const fbHtml = (!current.settled && a && !a.ok) ? '<p class="proof-slot-feedback">' + esc(a.feedback) + '</p>' : '';
      return '<div class="' + slotCls + '"><div class="proof-slot-head"><span class="proof-slot-role">' + esc(slot.role) + '</span><span class="proof-slot-badge">' + esc(badge) + '</span></div><div class="proof-opt-list" role="radiogroup" aria-label="' + esc(slot.role) + '">' + optsHtml + '</div>' + fbHtml + '</div>';
    }).join('');
    const qed = $('proof-qed');
    if(current.settled){
      qed.hidden = false;
      qed.innerHTML = '<strong>Q.E.D. · Proof summary</strong><p>' + mathHTML(proofChallenge.qedSummary) + '</p>';
    } else {
      qed.hidden = true;
      qed.innerHTML = '';
    }
  }
  function renderSynoptic(){
    if(!problem) return;
    if(!synopticInvestigation){
      synopticInvestigation = Engine.buildSynopticInvestigation(problem, current.seed);
      synopticInputs = {};
      synopticAudit = null;
    }
    if(!synopticInvestigation) return;
    $('syn-title').textContent = synopticInvestigation.title;
    $('syn-context').innerHTML = mathHTML(synopticInvestigation.context);
    const auditMap = new Map((synopticAudit?.parts || []).map(p => [p.id, p]));
    $('syn-parts').innerHTML = synopticInvestigation.parts.map(part => {
      const a = auditMap.get(part.id) || null;
      let cls = 'syn-part';
      let badge = 'Enter value';
      if(current.settled && (!a || a.status === 'exact')){ cls += ' part-exact'; badge = '✓ Exact'; }
      else if(a){
        if(a.status === 'exact'){ cls += ' part-exact'; badge = '✓ Exact'; }
        else if(a.status === 'ecf'){ cls += ' part-ecf'; badge = '◐ Method mark (ECF)'; }
        else { cls += ' part-wrong'; badge = '✕ Check'; }
      }
      const fbHtml = a ? '<p class="syn-part-feedback">' + mathHTML(a.message) + '</p>' : (current.settled ? '<p class="syn-part-feedback">' + mathHTML(part.explanation) + '</p>' : '');
      return '<div class="' + cls + '"><div class="syn-part-head"><span class="syn-part-label">' + esc(part.label) + '</span><span class="syn-part-badge">' + esc(badge) + '</span></div><p class="syn-part-prompt">' + mathHTML(part.prompt) + '</p><div class="syn-input-row"><input type="text" autocomplete="off" spellcheck="false" data-syn-part="' + esc(part.id) + '" aria-label="' + esc(part.label) + ' answer" placeholder="Number or expression" value="' + esc(synopticInputs[part.id] || '') + '"' + (current.settled ? ' readonly' : '') + '>' + (part.unit ? '<span class="syn-unit">' + esc(part.unit) + '</span>' : '') + '</div>' + fbHtml + '</div>';
    }).join('');
    const ins = $('syn-insight');
    if(current.settled){
      ins.hidden = false;
      ins.innerHTML = '<strong>Linked chain summary</strong><p>' + synopticInvestigation.parts.map(p => '<strong>' + esc(p.label) + ':</strong> ' + mathHTML(p.explanation)).join('<br>') + '</p>';
    } else {
      ins.hidden = true;
      ins.innerHTML = '';
    }
  }
  function syncMindsEyeVeil(){
    if(!scene || current?.mode !== 'mindseye' || !mindsEyeChallenge) return;
    if(current.settled){
      scene.setVeil(null);
      return;
    }
    const ch = mindsEyeChallenge;
    const u = Number.isFinite(mindsEyeAnswers.landmarkU) ? mindsEyeAnswers.landmarkU : 0.5;
    const predX = ch.xMin + u * (ch.xMax - ch.xMin);
    const xShort = (ch.xLabel || 'x').split(' ')[0];
    scene.setVeil({
      active: true,
      predU: u,
      prompt: 'Read the model equations on the left, form a mental image, and commit your 3 forecasts.',
      predText: 'Mental mark: ' + xShort + ' ≈ ' + predX.toFixed(2)
    });
  }
  function renderMindsEye(){
    if(!problem) return;
    if(!mindsEyeChallenge){
      mindsEyeChallenge = Engine.buildMindsEyeChallenge(problem, current.seed);
      mindsEyeAnswers = { shape: null, landmarkU: 0.5, midSign: null };
      mindsEyeResult = null;
    }
    const ch = mindsEyeChallenge;
    const xShort = (ch.xLabel || 'x').split(' ')[0];
    $('me-landmark-prompt').textContent = '2 · Where does ' + ch.landmarkDesc + ' occur along ' + (ch.xLabel || 'x') + '?';
    const u = Number.isFinite(mindsEyeAnswers.landmarkU) ? mindsEyeAnswers.landmarkU : 0.5;
    const predX = ch.xMin + u * (ch.xMax - ch.xMin);
    $('me-landmark-slider').value = String(Math.round(u * 100));
    $('me-landmark-slider').disabled = !!current.settled;
    $('me-landmark-val').textContent = xShort + ' = ' + predX.toFixed(2) + ' (range ' + ch.xMin.toFixed(1) + ' to ' + ch.xMax.toFixed(1) + ')';
    $('me-mid-label').textContent = '3 · Direction of change at midpoint ' + xShort + ' = ' + ch.midX;

    $('me-shapes').innerHTML = ch.shapeOptions.map(opt => {
      const sel = mindsEyeAnswers.shape === opt.id;
      let cls = 'prediction-option';
      if(sel) cls += ' selected';
      if(current.settled){
        if(opt.id === ch.trueShape) cls += ' correct';
        else if(sel) cls += ' wrong';
      }
      return '<button type="button" class="' + cls + '" role="radio" aria-checked="' + String(sel) + '" data-me-shape="' + esc(opt.id) + '"' + (current.settled ? ' disabled' : '') + '><span class="prediction-radio" aria-hidden="true"></span><span>' + esc(opt.label) + '</span></button>';
    }).join('');

    const midOpts = [
      { id: 'rising', label: 'Rising (positive gradient f′ > 0)' },
      { id: 'flat', label: 'Momentarily flat (turning / stationary, f′ ≈ 0)' },
      { id: 'falling', label: 'Falling (negative gradient f′ < 0)' }
    ];
    $('me-mid-signs').innerHTML = midOpts.map(opt => {
      const sel = mindsEyeAnswers.midSign === opt.id;
      let cls = 'prediction-option';
      if(sel) cls += ' selected';
      if(current.settled){
        if(opt.id === ch.trueMidSign) cls += ' correct';
        else if(sel) cls += ' wrong';
      }
      return '<button type="button" class="' + cls + '" role="radio" aria-checked="' + String(sel) + '" data-me-mid="' + esc(opt.id) + '"' + (current.settled ? ' disabled' : '') + '><span class="prediction-radio" aria-hidden="true"></span><span>' + esc(opt.label) + '</span></button>';
    }).join('');

    const sum = $('me-summary');
    if(current.settled){
      const r = mindsEyeResult;
      sum.hidden = false;
      sum.innerHTML = '<strong>Veil lifted · Mental model vs. reality</strong>'
        + (r ? '<ul class="me-result-list">'
          + '<li class="me-result-row ' + (r.shapeOk ? 'hit' : 'miss') + '">' + (r.shapeOk ? '✓' : '✕') + ' Global shape: ' + esc(ch.shapeOptions.find(o => o.id === ch.trueShape)?.label || ch.trueShape) + '</li>'
          + '<li class="me-result-row ' + (r.landmarkOk ? 'hit' : 'miss') + '">' + (r.landmarkOk ? '✓' : '✕') + ' Landmark location: your mental mark ' + esc(String(r.predX)) + ' vs true ' + esc(String(r.trueX)) + '</li>'
          + '<li class="me-result-row ' + (r.midOk ? 'hit' : 'miss') + '">' + (r.midOk ? '✓' : '✕') + ' Midpoint slope at ' + esc(String(ch.midX)) + ': ' + esc(ch.trueMidSign) + ' (f′ ≈ ' + esc(String(ch.midSlope)) + ')</li>'
          + '</ul>' : '<p>True landmark sits at ' + esc(String(ch.trueLandmarkX)) + ' with midpoint gradient ' + esc(ch.trueMidSign) + ' (' + esc(String(ch.midSlope)) + ').</p>');
    } else {
      sum.hidden = true;
      sum.innerHTML = '';
    }
    syncMindsEyeVeil();
  }
  function updateSymbolicPreview(){
    const input = $('symbolic-input');
    const box = $('symbolic-preview');
    if(!input || !box) return;
    const lines = input.value.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
    if(!lines.length){
      box.hidden = true;
      box.innerHTML = '';
      return;
    }
    box.hidden = false;
    box.innerHTML = '<span class="symbolic-preview-label">Live typeset preview</span><div class="symbolic-preview-lines">' + lines.map(l => '<div>' + mathHTML(l) + '</div>').join('') + '</div>';
  }
  function focusStepOnCanvas(step, pin = false){
    if(!scene || !problem || !step || current?.mode === 'synthesize') return null;
    const cue = Engine.extractStepVisualCue(step, problem);
    if(pin){
      if(pinnedStepFocus && pinnedStepFocus.id === step.id){
        pinnedStepFocus = null;
        scene.setStepFocus(null);
      } else if(cue){
        pinnedStepFocus = { id: step.id, cue };
        scene.setPlaying(false);
        scene.setStepFocus(cue);
      }
      document.querySelectorAll('#solution-steps li[data-step-id]').forEach(li => {
        li.classList.toggle('step-pinned', Boolean(pinnedStepFocus && li.dataset.stepId === pinnedStepFocus.id));
      });
    } else if(cue){
      scene.setStepFocus(cue);
    }
    return cue;
  }
  function clearTransientStepFocus(){
    if(!scene || current?.mode === 'synthesize') return;
    scene.setStepFocus(pinnedStepFocus ? pinnedStepFocus.cue : null);
  }
  function runSymbolicCheck(){
    if(!problem) return;
    const input = $('symbolic-input');
    const out = $('symbolic-result');
    const audit = $('derivation-audit');
    const raw = (input?.value || '').trim();
    const lines = raw.split(/\r?\n/).map(s => s.trim()).filter(Boolean);
    if(!lines.length){
      out.hidden = false;
      out.className = 'symbolic-result warn';
      out.textContent = 'Enter one algebraic line or a multi-line derivation (one step per line) to verify it.';
      audit.hidden = true;
      audit.innerHTML = '';
      return;
    }
    if(lines.length === 1){
      const res = Engine.verifyWorkingLine(lines[0], problem);
      out.hidden = false;
      out.className = 'symbolic-result ' + (res.ok ? 'ok' : 'warn');
      out.textContent = res.message;
      audit.hidden = true;
      audit.innerHTML = '';
      announce(res.message);
      return;
    }
    const chain = Engine.verifyDerivationChain(lines, problem);
    out.hidden = false;
    out.className = 'symbolic-result ' + (chain.ok && !chain.hasWarnings ? 'ok' : 'warn');
    out.textContent = chain.summary;
    const glyph = { ok: '✓', warn: '⚠', error: '✕' };
    audit.hidden = false;
    audit.innerHTML = chain.steps.map(st => {
      const cue = Engine.extractStepVisualCue({ math: st.line, explanation: st.message }, problem);
      return '<li class="audit-step ' + esc(st.status) + (cue ? ' step-focusable' : '') + '" data-audit-line="' + esc(st.line) + '"><div class="audit-step-head"><span class="audit-line-math">' + (st.index + 1) + '. ' + esc(st.line) + '</span><span class="audit-status">' + (glyph[st.status] || '·') + ' ' + esc(st.badge) + '</span></div><p>' + esc(st.message) + '</p></li>';
    }).join('');
    for(const st of chain.steps) if(st.errorCode) logDiagnostic(st.errorCode);
    announce(chain.summary);
  }
  function renderScenario(play = true) {
    summaryVisible = false;
    invalidStep = null;
    solutionTab = 'steps';
    selectedDagNode = null;
    activeVariation = null;
    variationOptions = [];
    variationState = { selected: null, committed: false, value: null, active: false };
    equationsHidden = false;
    activeInstrument = 'none';
    flawChallenge = null;
    critiqueChoice = { line: null, reason: null };
    counterexampleChallenge = null;
    counterexampleInputs = {};
    inverseChallenge = null;
    inverseValues = {};
    proofChallenge = null;
    proofSelections = {};
    proofAudit = null;
    synopticInvestigation = null;
    synopticInputs = {};
    synopticAudit = null;
    mindsEyeChallenge = null;
    mindsEyeAnswers = { shape: null, landmarkU: 0.5, midSign: null };
    mindsEyeResult = null;
    pinnedStepFocus = null;
    activeBridge = null;
    bridgeChoice = null;
    $('game-grid').hidden = false;
    $('session-summary').hidden = true;
    const meta = topic(current.topicId);
    $('scenario-title').textContent = current.mixedReview&&!current.settled?'A mathematical investigation':problem.title;
    $('scenario-story').textContent = problem.story;
    $('topic-tag').textContent = current.mixedReview&&!current.settled?'Independent review':(meta.course==='further'?'Further · ':'')+meta.group + ' · ' + (Content.SECTIONS.find(s=>s.id===problem.sectionId)?.component||meta.component);
    $('givens').innerHTML = problem.givens.map(x => '<li>' + mathHTML(x) + '</li>').join('');
    $('assumptions').textContent = problem.assumptions;
    syncEquationsVisibility();
    $('normal-reference').hidden=meta.group!=='Statistics';$('normal-reference-input').value='';$('normal-reference-output').textContent='';
    $('question').textContent = problem.question;
    $('question-type').textContent=prettyVariant(problem.variantId)+' · '+(Content.SECTIONS.find(s=>s.id===problem.sectionId)?.label||meta.label);
    $('question-type').hidden=current.mixedReview&&!current.settled;
    $('answer-instruction').textContent = current.mode === 'solve' ? 'Calculate the answers and compare your method after checking.' : current.mode === 'critique' ? 'Inspect each proposed step carefully, locate the flaw, and identify why it fails.' : current.mode === 'counterexample' ? 'Construct a concrete counterexample that obeys the premise yet falsifies the claim.' : current.mode === 'synthesize' ? 'Adjust the parameters until every constraint turns green on the live canvas.' : current.mode === 'proof' ? 'Assemble each logical link of the proof from premise to Q.E.D.' : current.mode === 'synoptic' ? 'Solve parts (a), (b), and (c) in sequence. Downstream formulas receive Error-Carried-Forward credit.' : current.mode === 'mindseye' ? 'Predict shape, landmark position, and midpoint slope while the graph is veiled, then unveil.' : 'Build a valid chain of reasoning. Take as long as you need.';
    $('mode-tag').textContent = SHORT[current.mode];
    $('mode-instructions').textContent = COPY[current.mode]+(current.mode==='complete'&&problem.concealWorkedValues?' Worked numerical calculations are hidden; use the model and the operation descriptions to calculate the blank.':'');
    $('reasoning-title').textContent = current.mode === 'solve' ? 'Let your own method emerge.' : current.mode === 'critique' ? 'Audit the mathematical reasoning.' : current.mode === 'counterexample' ? 'Disprove the false conjecture.' : current.mode === 'synthesize' ? 'Shape a mathematical model to fit.' : current.mode === 'proof' ? 'Construct a formal proof.' : current.mode === 'synoptic' ? 'Follow a linked multi-part investigation.' : current.mode === 'mindseye' ? 'Visualise in your mind’s eye.' : 'Make the reasoning emerge.';
    $('cards-workspace').hidden = ['solve', 'critique', 'counterexample', 'synthesize', 'proof', 'synoptic', 'mindseye'].includes(current.mode);
    $('critique-workspace').hidden = current.mode !== 'critique';
    $('counterexample-workspace').hidden = current.mode !== 'counterexample';
    $('synthesize-workspace').hidden = current.mode !== 'synthesize';
    $('proof-workspace').hidden = current.mode !== 'proof';
    $('synoptic-workspace').hidden = current.mode !== 'synoptic';
    $('mindseye-workspace').hidden = current.mode !== 'mindseye';
    $('independent-workspace').hidden = current.mode !== 'solve';
    $('symbolic-input').value = '';
    updateSymbolicPreview();
    $('symbolic-result').hidden = true;
    $('derivation-audit').hidden = true;
    $('derivation-audit').innerHTML = '';
    $('worked-solution').hidden = !current.settled;
    $('variation-lab').hidden = true;
    $('variation-reflection').value = '';
    $('notebook-save-status').textContent = '';
    setSolutionTab('steps', false);
    $('support-notice').hidden = true;
    $('feedback').hidden = true;
    $('feedback').className = 'feedback';
    $('scene').setAttribute('aria-label', (current.mixedReview&&!current.settled?'Mathematical investigation':problem.title) + '. ' + problem.story + ' Graph: ' + problem.scene.xLabel + ' against ' + problem.scene.yLabel + '. Read the model above for all required quantities.');
    renderSceneLegend(false);
    $('live-readouts').hidden = !state.settings.readouts||!!(problem.scene.concealReadouts&&!current.settled)||(current.mode==='mindseye'&&!current.settled);
    renderPrerequisites();
    if (current.mode === 'solve') renderAnswerFields();
    else if (current.mode === 'critique') renderCritique();
    else if (current.mode === 'counterexample') renderCounterexample();
    else if (current.mode === 'synthesize') renderSynthesize();
    else if (current.mode === 'proof') renderProof();
    else if (current.mode === 'synoptic') renderSynoptic();
    else if (current.mode === 'mindseye') renderMindsEye();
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
      scene.setPlaying(play && state.settings.autoplay && !current.settled && current.mode !== 'synthesize' && current.mode !== 'mindseye');
      if (current.mode === 'synthesize') syncSynthesisCanvas();
      if (current.mode === 'mindseye') syncMindsEyeVeil();
    }
    renderInstrumentBar();
    save();
  }
  function renderSceneLegend(withPerturbed){
    const baseItems = (problem.scene.curves || []).map(c => '<span class="legend-item" style="--legend-color:' + ({mint:'#9cdec3',gold:'#e7bb74',blue:'#91c6ef'}[c.color] || '#9cdec3') + '">' + esc(c.label) + '</span>');
    if (withPerturbed) baseItems.push('<span class="legend-item" style="--legend-color:#e7bb74">Perturbed model</span>');
    $('scene-legend').innerHTML = baseItems.join('');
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
    if (!isGap(step)) return '<span class="' + (hidden.has(step.id) ? 'operation-text' : 'math') + '">' + (hidden.has(step.id) ? esc(displayedStepText(step, hidden)) : mathHTML(displayedStepText(step, hidden))) + '</span>';
    const g = step.gap;
    return '<span class="math">' + mathHTML(g.before) + (inSequence ? '<input class="gap-input" data-gap="' + esc(step.id) + '" aria-label="Missing value for ' + esc(g.before + g.after) + '" type="text" autocomplete="off" spellcheck="false" placeholder="?" value="' + esc(current.gapValues[step.id] || '') + '"' + (current.settled ? ' disabled' : '') + '>' : '<span class="gap-placeholder">?</span>') + mathHTML(g.after) + '</span>';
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
      const critique=current.mode==='critique';
      const counterex=current.mode==='counterexample';
      const synth=current.mode==='synthesize';
      const proofMode=current.mode==='proof';
      const synMode=current.mode==='synoptic';
      const meMode=current.mode==='mindseye';
      const skipped=current.outcome==='skipped';
      if(meMode && mindsEyeResult){
        const kind = mindsEyeResult.ok ? 'success' : 'hint';
        const title = mindsEyeResult.score === 3 ? 'Sharp Mind’s Eye (3/3) — veil lifted!' : mindsEyeResult.ok ? 'Strong mental forecast (' + mindsEyeResult.score + '/3) — veil lifted.' : 'Useful surprise (' + mindsEyeResult.score + '/3) — compare with the live graph.';
        showFeedback(kind, title, mindsEyeResult.message, '<p class="microcopy">The blue dashed marker shows your mental landmark alongside the true gold landmark.</p>');
        return;
      }
      const title=skipped?'Scenario skipped.':current.outcome==='reviewed'?'Worked solution revealed.':current.outcome==='written'?'Numerical checks correct. Review your argument.':independent?'Your numerical answers are correct.':critique?'You spotted and diagnosed the flaw.':counterex?'Counterexample verified — conjecture disproved.':synth?'Model synthesised — all constraints locked in.':proofMode?'Q.E.D. — proof verified.':synMode?'All linked parts exact!':'Your reasoning holds together.';
      const body=skipped?'This scenario was recorded as skipped. You can review the worked reasoning below before trying fresh values.':current.outcome==='reviewed'?'Follow each operation and connect it back to the moving model. This scenario is recorded as reviewed.':current.outcome==='written'?'This proof or interpretation is not automatically marked. Compare your written argument with every review criterion below; this is recorded separately from independent numerical success.':independent?'Now compare your written method with the solution below. A correct number alone does not verify every step.':critique?'Compare the repaired step with the full worked reasoning below, then test a perturbation on the graph.':counterex?'A single concrete contradiction refutes a universal claim. Read the repaired principle above and explore the worked model below.':synth?'Every geometric and physical constraint is met simultaneously. Read why the parameters decouple above, then inspect the worked model below.':proofMode?'Every logical stage from premise to conclusion holds without circularity or gaps. Review the proof summary above and explore the worked steps below.':synMode?'Every linked stage carried cleanly without error propagation. Explore the worked model and perturbation lab below.':'Each step follows the information it needs. Other orders can also be valid when the steps are independent.';
      showFeedback(skipped?'hint':'success',title,body,'<p class="microcopy">'+esc(current.outcome==='clean'?'First attempt, no hints.':current.outcome==='assisted'?'Solved after practice or a hint.':'You can try the same topic with fresh values next.')+'</p>');
    } else if(current.feedback) showFeedback(current.feedback.kind,current.feedback.title,current.feedback.body);
  }
  function hint() {
    if(current.settled) return;
    current.hinted=true;
    let text = problem.hint;
    if(current.mode === 'critique' && flawChallenge){
      text = current.hintCount
        ? 'Look closely at step ' + (flawChallenge.flawedIndex + 1) + ' — test it against the model givens and the preceding line.'
        : 'Check whether every algebraic operation, sign, and formula matches the model givens. Only one step breaks the chain.';
    } else if(current.mode === 'counterexample' && counterexampleChallenge){
      text = counterexampleChallenge.coincidenceHint || 'Avoid 0, 1, or symmetric boundary values where false formulas often agree by coincidence.';
    } else if(current.mode === 'synthesize' && inverseChallenge){
      const res = Engine.verifyInverseModel(inverseChallenge, inverseValues);
      const miss = res.results.find(r => !r.met);
      text = miss ? 'Lock one independent feature first: ' + miss.label + ' (currently ' + miss.actual + ', target ' + miss.target + ').' : inverseChallenge.insight;
    } else if(current.mode === 'proof' && proofChallenge){
      const nextUnfilled = proofChallenge.slots.find(sl => proofSelections[sl.id] !== 'ok');
      text = nextUnfilled
        ? 'Focus on ' + nextUnfilled.role + ': make sure it uses only the stated premise or previous verified lines — never assume the conclusion.'
        : 'Every slot looks strong! Click Check proof to verify your full logical chain.';
    } else if(current.mode === 'synoptic' && synopticInvestigation){
      const firstUnsolved = synopticInvestigation.parts.find(p => {
        const audited = synopticAudit?.parts?.find(a => a.id === p.id);
        return !audited || audited.status !== 'exact';
      }) || synopticInvestigation.parts[0];
      text = firstUnsolved.label + ': ' + firstUnsolved.hint;
    } else if(current.mode === 'mindseye' && mindsEyeChallenge){
      text = 'Check the leading sign and derivative of the equations on the left: evaluate mentally at the start, midpoint (' + mindsEyeChallenge.midX + '), and end of the domain to locate ' + mindsEyeChallenge.landmarkDesc + '.';
    } else {
      const selected = new Set(current.order);
      const next = problem.steps.find(s=>!selected.has(s.id) && s.requires.every(id=>selected.has(id)));
      if(current.hintCount && next && current.mode!=='solve') text=next.explanation;
    }
    current.hintCount=(current.hintCount||0)+1;
    current.feedback={kind:'hint',title:current.hintCount>1?'Think about this relationship.':'A nudge in the right direction.',body:text};
    restoreFeedback(); save(); announce(text);
  }
  function readInputs() {
    for(const el of document.querySelectorAll('[data-answer]')) current.inputs[Number(el.dataset.answer)] = el.value;
    for(const el of document.querySelectorAll('[data-gap]')) current.gapValues[el.dataset.gap] = el.value;
    for(const el of document.querySelectorAll('[data-ce-field]')) counterexampleInputs[el.dataset.ceField] = el.value;
    for(const el of document.querySelectorAll('[data-syn-part]')) synopticInputs[el.dataset.synPart] = el.value;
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
    }else if(current.mode==='critique'){
      if(critiqueChoice.line === null){
        showFeedback('hint','Select the flawed step.','Tap the line in the proposed solution that contains a mathematical error.');
        save(); return;
      }
      if(!critiqueChoice.reason){
        showFeedback('hint','Select why the step fails.','Choose the diagnosis that explains the mathematical flaw in that line.');
        save(); return;
      }
      result = Engine.checkFlawChoice(flawChallenge, critiqueChoice.line, critiqueChoice.reason);
    }else if(current.mode==='counterexample'){
      result = Engine.verifyCounterexample(counterexampleChallenge, counterexampleInputs);
      if(result.kind === 'incomplete'){
        showFeedback('hint','Complete your counterexample values.',result.message);
        const empty = [...document.querySelectorAll('[data-ce-field]')].find(e=>Engine.parseNumber(e.value)===null); if(empty) empty.focus();
        save(); return;
      }
    }else if(current.mode==='synthesize'){
      result = Engine.verifyInverseModel(inverseChallenge, inverseValues);
    }else if(current.mode==='proof'){
      result = Engine.verifyProofBuilder(proofChallenge, proofSelections);
      if(result.kind === 'incomplete'){
        showFeedback('hint','Complete every stage of the proof.',result.message);
        save(); return;
      }
      proofAudit = result;
    }else if(current.mode==='synoptic'){
      result = Engine.verifySynopticInvestigation(synopticInvestigation, synopticInputs);
      if(result.kind === 'incomplete'){
        showFeedback('hint','Complete every linked part.',result.message);
        const empty = [...document.querySelectorAll('[data-syn-part]')].find(e=>Engine.parseNumber(e.value)===null); if(empty) empty.focus();
        save(); return;
      }
      synopticAudit = result;
    }else if(current.mode==='mindseye'){
      result = Engine.verifyMindsEye(mindsEyeChallenge, mindsEyeAnswers);
      if(result.kind === 'incomplete'){
        showFeedback('hint','Commit all three predictions first.',result.message);
        save(); return;
      }
      mindsEyeResult = result;
      current.attempts++;
      if(!result.ok && result.errorCode) logDiagnostic(result.errorCode);
      settle(result.ok ? (current.attempts===1&&!current.hinted&&!current.revealed?'clean':'assisted') : 'reviewed');
      scene?.setVeil(null);
      scene?.setReveal(true);
      scene?.setStepFocus({ kind: 'point', x: result.trueX, y: result.trueY, compareX: result.predX, label: 'True landmark (' + result.trueX + ')' });
      scene?.setPlaying(true);
      $('live-readouts').hidden = !state.settings.readouts;
      renderMindsEye();
      renderSolution();
      restoreFeedback();
      syncActions();
      renderInstrumentBar();
      announce(result.message);
      $('next-scenario').focus({preventScroll:true});
      save();
      return;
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
      if(current.mode==='solve')renderAnswerFields();
      else if(current.mode==='critique')renderCritique();
      else if(current.mode==='counterexample')renderCounterexample();
      else if(current.mode==='synthesize')renderSynthesize();
      else if(current.mode==='proof')renderProof();
      else if(current.mode==='synoptic')renderSynoptic();
      else renderCards();
      scene?.setReveal(true);$('live-readouts').hidden=!state.settings.readouts;
      announce(current.mode==='solve'?'The numerical answers are correct. Compare your working below.':current.mode==='critique'?'Flaw identified and diagnosed. Compare the repaired reasoning below.':current.mode==='counterexample'?'Counterexample verified and conjecture disproved.':current.mode==='synthesize'?'Model synthesised! Every constraint is satisfied.':current.mode==='proof'?'Q.E.D. Your proof is logically airtight.':current.mode==='synoptic'?'All linked parts exact!':'Correct. Your reasoning holds together.');
      const next=$('next-scenario');next.focus({preventScroll:true});
    }else{
      invalidStep=result.stepId||null;
      if(current.mode==='solve'){
        for(const r of result.results || []) if(!r.ok && r.errorCode) logDiagnostic(r.errorCode);
      } else if(result.errorCode) {
        logDiagnostic(result.errorCode);
      }
      const body=current.mode==='solve'?result.results.filter(r=>!r.ok).map((r)=>r.message).join(' '):result.message;
      const errTitle = current.mode==='solve'?'Revisit your calculation.':current.mode==='critique'?'Re-examine the proposed steps.':current.mode==='counterexample'?'Not a counterexample yet.':current.mode==='synthesize'?'Keep shaping your model.':current.mode==='proof'?'There is a logical flaw in your proof.':current.mode==='synoptic'?(result.ecfCount>0?'Error-Carried-Forward method marks awarded!':'Revisit your linked parts.'):'There is a relationship to revisit.';
      current.feedback={kind:current.mode==='synoptic'&&result.ecfCount>0?'hint':'error',title:errTitle,body};
      if(current.mode==='critique')renderCritique();
      else if(current.mode==='counterexample')renderCounterexample();
      else if(current.mode==='synthesize')renderSynthesize();
      else if(current.mode==='proof')renderProof();
      else if(current.mode==='synoptic')renderSynoptic();
      else if(current.mode!=='solve')renderCards();
      restoreFeedback();announce(body);
    }
    save();
  }
  function settle(outcome) {
    if(current.settled)return;
    current.settled=true;current.outcome=outcome;
    const s=statsFor(current.topicId);s.attempted++;s[outcome]++;
    if(outcome==='clean' && Object.prototype.hasOwnProperty.call(s.cleanByMode, current.mode)) s.cleanByMode[current.mode]++;
    const date=new Date().toISOString();
    const record={variant:problem.variantId,seed:current.seed,level:current.level,mode:current.mode,outcome,date,day:Curriculum.calendarDay(date),objectives:problem.objectives||[],methodReview:null,mixedReview:!!current.mixedReview};
    s.records.push(record);s.records=Curriculum.trimRecords(topic(current.topicId),s.records);
    state.session.push({...record,topicId:current.topicId,title:problem.title,course:problem.course});
    state.session=state.session.slice(-100);
    updateSession();save();
  }
  function reveal() {
    if(!current.settled){current.revealed=true;settle('reviewed');}
    if(current.mode==='mindseye'){
      scene?.setVeil(null);
      scene?.setPlaying(true);
    }
    renderSolution();restoreFeedback();syncActions();
    if(current.mode==='solve')renderAnswerFields();
    else if(current.mode==='critique')renderCritique();
    else if(current.mode==='counterexample')renderCounterexample();
    else if(current.mode==='synthesize')renderSynthesize();
    else if(current.mode==='proof')renderProof();
    else if(current.mode==='synoptic')renderSynoptic();
    else if(current.mode==='mindseye')renderMindsEye();
    else renderCards();
    renderInstrumentBar();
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
    $('solution-steps').innerHTML=problem.steps.map(s=>{
      const cue = Engine.extractStepVisualCue(s, problem);
      return '<li data-step-id="'+esc(s.id)+'"'+(cue?' class="step-focusable" tabindex="0"':'')+'><div class="solution-math">'+mathHTML(s.math)+'</div><p class="solution-explanation">'+esc(s.explanation)+'</p>'+(cue?'<span class="step-cue-tag">↗ '+esc(cue.label)+' · hover or click to focus graph</span>':'')+'</li>';
    }).join('');
    $('insight').textContent=problem.insight;
    $('transfer').textContent=problem.transfer;
    const answerBlock = document.createElement('div');answerBlock.className='solution-answer';
    answerBlock.innerHTML='<strong>Answer</strong><p>'+problem.answers.map(a=>esc(a.label)+': '+esc(formatAnswer(a.value,a.precision))+' '+esc(a.unit)).join('<br>')+'</p>';
    const old=$('solution-steps-panel').querySelector('.solution-answer');if(old)old.remove();
    $('solution-steps').after(answerBlock);
    renderDependencyMap();
    renderRepresentationBridge();
    renderMethodReview();
    renderVariationLab();
  }
  function setSolutionTab(tab, redraw = true){
    solutionTab = tab === 'dag' ? 'dag' : tab === 'bridge' ? 'bridge' : 'steps';
    const isSteps = solutionTab === 'steps';
    const isDag = solutionTab === 'dag';
    const isBridge = solutionTab === 'bridge';
    $('tab-steps').classList.toggle('active', isSteps);
    $('tab-steps').setAttribute('aria-selected', String(isSteps));
    $('tab-dag').classList.toggle('active', isDag);
    $('tab-dag').setAttribute('aria-selected', String(isDag));
    $('tab-bridge').classList.toggle('active', isBridge);
    $('tab-bridge').setAttribute('aria-selected', String(isBridge));
    $('solution-steps-panel').hidden = !isSteps;
    $('solution-dag-panel').hidden = !isDag;
    $('solution-bridge-panel').hidden = !isBridge;
    if (isDag && redraw && problem) renderDependencyMap();
    if (isBridge && redraw && problem) renderRepresentationBridge();
  }
  function renderRepresentationBridge(){
    if(!problem) return;
    if(!activeBridge) activeBridge = Engine.buildRepresentationBridge(problem, current.seed);
    $('tab-bridge').hidden = !activeBridge;
    if(!activeBridge){
      $('solution-bridge-panel').hidden = true;
      return;
    }
    $('bridge-intro').textContent = activeBridge.prompt;
    const fmt = v => Number.isFinite(v) ? Number(v.toFixed(3)).toString().replace(/-/g, '−') : '—';
    $('bridge-table-wrap').innerHTML = '<table class="bridge-table"><thead><tr><th>' + esc(activeBridge.xLabel) + '</th><th>' + esc(activeBridge.yLabel) + '</th>' + (activeBridge.discrete ? '' : '<th>Local slope f′</th>') + '</tr></thead><tbody>' + activeBridge.rows.map(r => '<tr><td>' + esc(fmt(r.x)) + '</td><td>' + esc(fmt(r.y)) + '</td>' + (activeBridge.discrete ? '' : '<td>' + esc(fmt(r.slope)) + '</td>') + '</tr>').join('') + '</tbody></table>';
    $('bridge-choices').innerHTML = activeBridge.options.map(opt => {
      const sel = bridgeChoice === opt.id;
      let cls = 'prediction-option';
      if(sel) cls += ' selected';
      if(bridgeChoice){
        if(opt.id === activeBridge.correctId) cls += ' correct';
        else if(sel) cls += ' wrong';
      }
      return '<button type="button" class="' + cls + '" role="radio" aria-checked="' + String(sel) + '" data-bridge-opt="' + esc(opt.id) + '"><span class="prediction-radio" aria-hidden="true"></span><span>' + esc(opt.label) + '</span></button>';
    }).join('');
    const verdict = $('bridge-verdict');
    if(bridgeChoice){
      const matched = bridgeChoice === activeBridge.correctId;
      verdict.hidden = false;
      verdict.className = 'prediction-verdict' + (matched ? '' : ' mismatch');
      verdict.textContent = (matched ? 'Exact representation match. ' : 'Re-check the tabular differences Δy: ') + activeBridge.explanation;
    } else {
      verdict.hidden = true;
      verdict.textContent = '';
    }
  }
  function collectLineage(nodes, startId, key){
    const map = new Map(nodes.map(n => [n.id, n]));
    const visited = new Set();
    const stack = [...(map.get(startId)?.[key] || [])];
    while(stack.length){
      const id = stack.pop();
      if(visited.has(id)) continue;
      visited.add(id);
      for(const nextId of (map.get(id)?.[key] || [])) stack.push(nextId);
    }
    return visited;
  }
  function renderDependencyMap(){
    if(!problem) return;
    const graph = Engine.buildDependencyGraph(problem);
    $('dag-intro').textContent = graph.hasParallelBranches
      ? 'Arrows show which earlier results each step requires. This reasoning has parallel branches — steps in the same row are independent and valid in either order.'
      : 'Arrows show how each step builds on the previous result in a strict logical chain. Select any step to inspect its prerequisites and consequences.';
    const maxCols = Math.max(1, ...graph.layers.map(l => l.length));
    const nodeW = maxCols === 1 ? 340 : Math.max(168, Math.min(232, Math.floor(540 / maxCols)));
    const gapX = 22, nodeH = 52, gapY = 36, padX = 18, padY = 16;
    const svgW = Math.max(380, maxCols * nodeW + (maxCols - 1) * gapX + padX * 2);
    const svgH = Math.max(110, graph.layers.length * nodeH + Math.max(0, graph.layers.length - 1) * gapY + padY * 2);
    const pos = new Map();
    graph.layers.forEach((layer, rowIdx) => {
      const rowW = layer.length * nodeW + Math.max(0, layer.length - 1) * gapX;
      const startX = (svgW - rowW) / 2;
      const y = padY + rowIdx * (nodeH + gapY);
      layer.forEach((node, colIdx) => {
        pos.set(node.id, { x: startX + colIdx * (nodeW + gapX), y });
      });
    });
    const upSet = selectedDagNode ? collectLineage(graph.nodes, selectedDagNode, 'requires') : new Set();
    const downSet = selectedDagNode ? collectLineage(graph.nodes, selectedDagNode, 'dependents') : new Set();
    const activeSet = selectedDagNode ? new Set([selectedDagNode, ...upSet, ...downSet]) : null;
    const edgesSvg = graph.edges.map(edge => {
      const a = pos.get(edge.from), b = pos.get(edge.to);
      if (!a || !b) return '';
      const x1 = a.x + nodeW / 2, y1 = a.y + nodeH;
      const x2 = b.x + nodeW / 2, y2 = b.y - 2;
      const midY = (y1 + y2) / 2;
      let cls = 'dag-edge';
      let marker = 'url(#dag-arrow)';
      if (selectedDagNode) {
        if ((edge.to === selectedDagNode || upSet.has(edge.to)) && upSet.has(edge.from)) { cls += ' upstream'; marker = 'url(#dag-arrow-up)'; }
        else if ((edge.from === selectedDagNode || downSet.has(edge.from)) && downSet.has(edge.to)) { cls += ' downstream'; marker = 'url(#dag-arrow-down)'; }
        else cls += ' dim';
      }
      return '<path class="' + cls + '" d="M' + x1.toFixed(1) + ' ' + y1.toFixed(1) + ' C' + x1.toFixed(1) + ' ' + midY.toFixed(1) + ' ' + x2.toFixed(1) + ' ' + midY.toFixed(1) + ' ' + x2.toFixed(1) + ' ' + y2.toFixed(1) + '" marker-end="' + marker + '"/>';
    }).join('');
    const maxChars = Math.max(18, Math.floor((nodeW - 24) / 7.2));
    const nodesSvg = graph.nodes.map(node => {
      const p = pos.get(node.id);
      let cls = 'dag-node';
      if (selectedDagNode) {
        if (node.id === selectedDagNode) cls += ' selected';
        else if (upSet.has(node.id)) cls += ' upstream';
        else if (downSet.has(node.id)) cls += ' downstream';
        else if (!activeSet.has(node.id)) cls += ' dim';
      }
      const label = node.math.length > maxChars ? node.math.slice(0, maxChars - 1) + '…' : node.math;
      return '<g class="' + cls + '" data-dag-node="' + esc(node.id) + '" role="button" tabindex="0" aria-label="Step ' + (node.index + 1) + ': ' + esc(node.math) + '"><rect x="' + p.x.toFixed(1) + '" y="' + p.y.toFixed(1) + '" width="' + nodeW + '" height="' + nodeH + '"/><text class="dag-badge" x="' + (p.x + 11).toFixed(1) + '" y="' + (p.y + 18).toFixed(1) + '">STEP ' + (node.index + 1) + '</text><text x="' + (p.x + 11).toFixed(1) + '" y="' + (p.y + 38).toFixed(1) + '">' + esc(label) + '</text></g>';
    }).join('');
    $('dag-canvas').innerHTML = '<svg class="dag-svg" viewBox="0 0 ' + svgW + ' ' + svgH + '" role="img" aria-label="Dependency graph of mathematical steps"><defs><marker id="dag-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M1 1l8 4-8 4z" fill="#6b8a6f"/></marker><marker id="dag-arrow-up" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M1 1l8 4-8 4z" fill="#9cdec3"/></marker><marker id="dag-arrow-down" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M1 1l8 4-8 4z" fill="#e7bb74"/></marker></defs>' + edgesSvg + nodesSvg + '</svg>';
    const detail = $('dag-detail');
    const chosen = selectedDagNode ? graph.nodes.find(n => n.id === selectedDagNode) : null;
    if (!chosen) {
      detail.textContent = 'Select any step in the map to highlight its prerequisites (mint) and consequences (gold).';
    } else {
      const byId = new Map(graph.nodes.map(n => [n.id, n]));
      const reqText = chosen.requires.length ? chosen.requires.map(id => 'Step ' + (byId.get(id).index + 1)).join(', ') : 'None (independent starting step)';
      const depText = chosen.dependents.length ? chosen.dependents.map(id => 'Step ' + (byId.get(id).index + 1)).join(', ') : 'Final conclusion';
      detail.innerHTML = '<strong>Step ' + (chosen.index + 1) + ': ' + esc(chosen.math) + '</strong><span>' + esc(chosen.explanation) + '</span><div class="dag-relations">Requires: ' + esc(reqText) + ' · Feeds into: ' + esc(depText) + '</div>';
    }
  }
  function formatParamValue(val, unit){
    const num = Number(val);
    const text = Number.isInteger(num) ? String(num) : Number(num.toFixed(2)).toString();
    return text.replace(/-/g, '−') + (unit ? ' ' + unit : '');
  }
  function renderVariationLab(){
    const lab = $('variation-lab');
    activeVariation = problem?.variation || Engine.buildDomainVariation(problem);
    if (!activeVariation) { lab.hidden = true; return; }
    lab.hidden = false;
    $('variation-title').textContent = activeVariation.title;
    $('variation-prompt').textContent = activeVariation.prompt;
    if (!variationOptions.length) {
      variationOptions = Engine.shuffle(activeVariation.predictionOptions || [], current.seed + 313);
    }
    $('prediction-choices').innerHTML = variationOptions.map(opt => {
      const sel = variationState.selected === opt.id;
      let cls = 'prediction-option';
      if (sel) cls += ' selected';
      if (variationState.committed) {
        if (opt.id === activeVariation.correctPrediction) cls += ' correct';
        else if (sel) cls += ' wrong';
      }
      return '<button type="button" class="' + cls + '" role="radio" aria-checked="' + String(sel) + '" data-predict="' + esc(opt.id) + '"' + (variationState.committed ? ' disabled' : '') + '><span class="prediction-radio" aria-hidden="true"></span><span>' + esc(opt.label) + '</span></button>';
    }).join('');
    $('commit-prediction').disabled = !variationState.selected || variationState.committed;
    $('commit-prediction').hidden = variationState.committed;
    $('variation-result').hidden = !variationState.committed;
    $('variation-reset').hidden = !variationState.active;
    if (variationState.committed) {
      const p = activeVariation.parameter;
      const slider = $('variation-slider');
      slider.min = String(p.min);
      slider.max = String(p.max);
      slider.step = String(p.step);
      if (variationState.value === null) variationState.value = p.test;
      slider.value = String(variationState.value);
      $('variation-param-label').textContent = p.label;
      $('variation-param-value').textContent = formatParamValue(variationState.value, p.unit);
    }
  }
  function commitPrediction(){
    if (!activeVariation || !variationState.selected || variationState.committed) return;
    variationState.committed = true;
    variationState.active = true;
    variationState.value = activeVariation.parameter.test;
    const matched = variationState.selected === activeVariation.correctPrediction;
    const verdict = $('prediction-verdict');
    verdict.className = 'prediction-verdict' + (matched ? '' : ' mismatch');
    verdict.textContent = matched
      ? 'Your prediction matched the mathematics. Drag the parameter slider to test other values directly on the graph.'
      : 'A useful surprise — compare the dashed original model with the gold perturbed curve on the graph, then adjust the slider to feel why.';
    renderVariationLab();
    applyVariation(variationState.value);
    announce(matched ? 'Prediction matched. Perturbed model overlaid on graph.' : 'Model updated on graph. Compare the gold curve with the original.');
  }
  function applyVariation(val){
    if (!activeVariation) return;
    variationState.value = val;
    variationState.active = Math.abs(val - activeVariation.parameter.base) > 1e-9;
    $('variation-param-value').textContent = formatParamValue(val, activeVariation.parameter.unit);
    $('variation-reset').hidden = !variationState.active;
    const res = activeVariation.evaluate(val);
    if (scene) {
      scene.setSynthesisOverlay(null);
      scene.setPlaying(false);
      if (scene.getState().progress < 0.08) scene.seek(1);
      scene.setComparison(variationState.active ? res : null);
    }
    renderSceneLegend(variationState.active);
    const metrics = Array.isArray(res?.metrics) ? res.metrics : [];
    $('variation-metrics').innerHTML = metrics.map(m => '<div class="metric-card"><span>' + esc(m.label) + '</span><div class="metric-values"><span class="metric-base">' + esc(m.base) + '</span><span class="metric-arrow" aria-hidden="true">→</span><span class="metric-new">' + esc(m.perturbed) + '</span></div></div>').join('');
    $('variation-explain').textContent = typeof activeVariation.explain === 'function' ? activeVariation.explain(val) : '';
  }
  function resetVariation(){
    if (!activeVariation) return;
    const baseVal = activeVariation.parameter.base;
    $('variation-slider').value = String(baseVal);
    variationState.value = baseVal;
    variationState.active = false;
    $('variation-param-value').textContent = formatParamValue(baseVal, activeVariation.parameter.unit);
    $('variation-reset').hidden = true;
    scene?.setComparison(null);
    renderSceneLegend(false);
    applyVariation(baseVal);
    announce('Graph restored to the original model.');
  }
  function saveToNotebook(){
    if (!problem || !current) return;
    const reflection = ($('variation-reflection')?.value || '').trim();
    const id = 'nb-' + current.topicId + '-' + current.seed;
    const entry = Curriculum.safeNotebookEntry({
      id,
      topicId: current.topicId,
      sectionId: current.sectionId || problem.sectionId || '',
      course: problem.course || state.settings.course,
      title: problem.title,
      question: problem.question,
      givens: problem.givens,
      working: current.notes || '',
      reflection,
      insight: problem.insight,
      mode: current.mode,
      outcome: current.outcome || 'reviewed',
      methodReview: current.methodReview,
      date: new Date().toISOString()
    });
    if (!entry) return;
    state.notebook = [entry, ...state.notebook.filter(x => x.id !== id)].slice(0, 120);
    updateNotebookBadge();
    save();
    $('notebook-save-status').textContent = 'Saved to your Notebook (' + state.notebook.length + ' ' + (state.notebook.length === 1 ? 'entry' : 'entries') + '). Open Notebook in the top bar anytime to review or export.';
    announce('Scenario saved to your solution notebook.');
  }
  function renderNotebook(){
    const q = ($('notebook-search')?.value || '').trim().toLowerCase();
    const items = state.notebook.filter(e => {
      if (!q) return true;
      return [e.title, e.question, e.working, e.reflection, e.insight, topic(e.topicId)?.label || ''].join(' ').toLowerCase().includes(q);
    });
    $('export-notebook-md').disabled = !state.notebook.length;
    if (!items.length) {
      $('notebook-list').innerHTML = '<p class="catalogue-empty">' + (state.notebook.length ? 'No notebook entries match that search.' : 'No entries saved yet. After solving or reviewing any scenario, click “Save to notebook” to preserve your working, what-if reflection, and key insight.') + '</p>';
      return;
    }
    const outcomes = { clean: 'First try · no hints', assisted: 'Solved with practice', reviewed: 'Solution reviewed', skipped: 'Skipped', written: 'Written work' };
    $('notebook-list').innerHTML = items.map(e => '<article class="notebook-entry"><div class="notebook-entry-head"><div><h3>' + esc(e.title) + '</h3><div class="notebook-meta">' + esc(e.day) + ' · ' + esc(topic(e.topicId)?.label || e.topicId) + ' · ' + esc(SHORT[e.mode] || e.mode) + ' · ' + esc(outcomes[e.outcome] || e.outcome) + '</div></div></div><p class="notebook-question">' + esc(e.question) + '</p>' + (e.working ? '<div class="notebook-block"><strong>Your working:</strong>\n' + esc(e.working) + '</div>' : '') + (e.reflection ? '<div class="notebook-block reflection"><strong>What-if reflection:</strong> ' + esc(e.reflection) + '</div>' : '') + (e.insight ? '<div class="notebook-block"><strong>The connection:</strong> ' + esc(e.insight) + '</div>' : '') + '<div class="notebook-entry-actions"><button type="button" class="secondary-button" data-nb-practice="' + esc(e.topicId) + '" data-nb-section="' + esc(e.sectionId || topic(e.topicId)?.section || '') + '">Practise a fresh case</button><button type="button" class="text-button" data-nb-delete="' + esc(e.id) + '">Delete entry</button></div></article>').join('');
  }
  function exportNotebookMarkdown(){
    const md = Curriculum.formatNotebookMarkdown(state.notebook);
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'emergent-mathematics-notebook-' + new Date().toISOString().slice(0, 10) + '.md';
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    announce('Your Markdown notebook portfolio is ready.');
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
    $('check-answer').textContent=current.mode==='solve'?'Check my answers':current.mode==='critique'?'Check critique':current.mode==='counterexample'?'Check counterexample':current.mode==='synthesize'?'Check my model':current.mode==='proof'?'Check proof':current.mode==='synoptic'?'Check parts':current.mode==='mindseye'?'Lift veil & test mind’s eye':'Check reasoning';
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
    updateDueShortcut();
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
    const veiled = Boolean(frame.hasVeil || (current.mode === 'mindseye' && !current.settled));
    $('live-readouts').hidden = veiled || !state.settings.readouts || !!(problem.scene.concealReadouts && !current.settled);
    const pb = document.querySelector('.playback');
    if(pb) pb.hidden = veiled;
    if(frame.instrumentReadout && activeInstrument !== 'none'){
      $('instrument-param-value').textContent = frame.instrumentReadout.paramText || '';
      $('instrument-readout').textContent = frame.instrumentReadout.summary || '';
    }
    if(activeInstrument === 'sketch-deriv'){
      $('sketch-check-btn').disabled = !(frame.sketchCount >= 4);
    }
    if(activeInstrument === 'matrix' && $('matrix-reset-btn')){
      $('matrix-reset-btn').disabled = !frame.hasCustomMatrix;
    }
  }
  function openDialog(id){
    scene?.setPlaying(false);lastFocus=document.activeElement;
    const dialog=$(id);if(!dialog.open)dialog.showModal();
  }
  function closeDialog(dialog){dialog.close();if(lastFocus&&document.contains(lastFocus))lastFocus.focus({preventScroll:true});}
  function openProgress(){catalogueCourse=state.settings.course;$('catalogue-course').value=catalogueCourse;renderProgress();openDialog('progress-dialog');}
  function setProgressView(view){
    progressView = view === 'map' ? 'map' : 'list';
    const isMap = progressView === 'map';
    $('tab-prog-list').classList.toggle('active', !isMap);
    $('tab-prog-list').setAttribute('aria-selected', String(!isMap));
    $('tab-prog-map').classList.toggle('active', isMap);
    $('tab-prog-map').setAttribute('aria-selected', String(isMap));
    $('concept-map-panel').hidden = !isMap;
    $('topic-catalogue').hidden = isMap;
    if(isMap) renderConceptMap();
  }
  function renderConceptMap(){
    const graph = Curriculum.buildConceptGraph(Content, state.stats, state.diagnostics, catalogueCourse);
    const visibleNodes = filter === 'All' ? graph.nodes : graph.nodes.filter(n => n.group === filter);
    const visSet = new Set(visibleNodes.map(n => n.id));
    const layers = [];
    const byLayer = new Map();
    for(const n of visibleNodes){
      const arr = byLayer.get(n.layer) || [];
      arr.push(n);
      byLayer.set(n.layer, arr);
    }
    for(const k of [...byLayer.keys()].sort((a,b)=>a-b)) layers.push(byLayer.get(k));
    if(!layers.length){
      $('concept-map-canvas').innerHTML = '<p class="catalogue-empty">No subjects in this area for the selected course.</p>';
      return;
    }
    const MAX_COLS = 5;
    const nodeW = 142, gapX = 12, nodeH = 46, subGapY = 14, layerGapY = 36, padX = 14, padY = 16;
    const rowCols = Math.min(MAX_COLS, Math.max(1, ...layers.map(l => l.length)));
    const svgW = Math.max(560, rowCols * nodeW + Math.max(0, rowCols - 1) * gapX + padX * 2);
    const pos = new Map();
    let curY = padY;
    layers.forEach((layer, layerIdx) => {
      if (layerIdx > 0) curY += layerGapY;
      for (let offset = 0; offset < layer.length; offset += MAX_COLS) {
        const chunk = layer.slice(offset, offset + MAX_COLS);
        const rowW = chunk.length * nodeW + Math.max(0, chunk.length - 1) * gapX;
        const startX = (svgW - rowW) / 2;
        chunk.forEach((n, colIdx) => pos.set(n.id, { x: startX + colIdx * (nodeW + gapX), y: curY }));
        curY += nodeH + (offset + MAX_COLS < layer.length ? subGapY : 0);
      }
    });
    const svgH = Math.max(150, curY + padY);
    const nodeById = new Map(graph.nodes.map(n => [n.id, n]));
    const upSet = selectedConceptNode && visSet.has(selectedConceptNode) ? collectLineage(graph.nodes, selectedConceptNode, 'prerequisites') : new Set();
    const downSet = selectedConceptNode && visSet.has(selectedConceptNode) ? collectLineage(graph.nodes, selectedConceptNode, 'dependents') : new Set();
    const activeSet = selectedConceptNode && visSet.has(selectedConceptNode) ? new Set([selectedConceptNode, ...upSet, ...downSet]) : null;
    const edgesSvg = graph.edges.filter(e => visSet.has(e.from) && visSet.has(e.to)).map(e => {
      const a = pos.get(e.from), b = pos.get(e.to);
      if(!a || !b) return '';
      const x1 = a.x + nodeW / 2, y1 = a.y + nodeH;
      const x2 = b.x + nodeW / 2, y2 = b.y - 2;
      const midY = (y1 + y2) / 2;
      let cls = 'concept-edge';
      if(activeSet){
        if((e.to === selectedConceptNode || upSet.has(e.to)) && upSet.has(e.from)) cls += ' upstream';
        else if((e.from === selectedConceptNode || downSet.has(e.from)) && downSet.has(e.to)) cls += ' downstream';
        else cls += ' dim';
      }
      return '<path class="' + cls + '" d="M' + x1.toFixed(1) + ' ' + y1.toFixed(1) + ' C' + x1.toFixed(1) + ' ' + midY.toFixed(1) + ' ' + x2.toFixed(1) + ' ' + midY.toFixed(1) + ' ' + x2.toFixed(1) + ' ' + y2.toFixed(1) + '"/>';
    }).join('');
    const glyph = { strong: '✓', practised: '●', bridge: '▲', unexplored: '○' };
    const maxChars = 19;
    const nodesSvg = visibleNodes.map(n => {
      const p = pos.get(n.id);
      let cls = 'concept-node ' + n.status;
      if(activeSet){
        if(n.id === selectedConceptNode) cls += ' selected';
        else if(upSet.has(n.id)) cls += ' upstream';
        else if(downSet.has(n.id)) cls += ' downstream';
        else cls += ' dim';
      }
      const lbl = n.label.length > maxChars ? n.label.slice(0, maxChars - 1) + '…' : n.label;
      return '<g class="' + cls + '" data-concept-node="' + esc(n.id) + '" role="button" tabindex="0" aria-label="' + esc(n.shortCode + ' ' + n.label + ' (' + n.status + ')') + '"><rect x="' + p.x.toFixed(1) + '" y="' + p.y.toFixed(1) + '" width="' + nodeW + '" height="' + nodeH + '"/><text class="concept-code" x="' + (p.x + 9).toFixed(1) + '" y="' + (p.y + 16).toFixed(1) + '">' + (glyph[n.status] || '○') + ' ' + esc(n.shortCode) + ' · ' + esc(n.component) + '</text><text x="' + (p.x + 9).toFixed(1) + '" y="' + (p.y + 34).toFixed(1) + '">' + esc(lbl) + '</text></g>';
    }).join('');
    $('concept-map-canvas').innerHTML = '<svg class="concept-map-svg" width="' + svgW + '" height="' + svgH + '" viewBox="0 0 ' + svgW + ' ' + svgH + '" role="img" aria-label="Prerequisite concept graph">' + edgesSvg + nodesSvg + '</svg>';
    const detail = $('concept-map-detail');
    const chosen = selectedConceptNode ? nodeById.get(selectedConceptNode) : null;
    if(!chosen || !visSet.has(chosen.id)){
      detail.textContent = 'Select any subject node to inspect its foundational prerequisites (mint), unlocked downstream topics (gold), and targeted practice.';
    } else {
      const reqNames = chosen.prerequisites.map(id => nodeById.get(id)?.label || id);
      const depNames = chosen.dependents.map(id => nodeById.get(id)?.label || id);
      const firstPrereq = chosen.prerequisites[0] ? nodeById.get(chosen.prerequisites[0]) : null;
      const bridgeNote = chosen.bridgeFor.length
        ? ' Recurring errors detected in downstream topic(s): ' + chosen.bridgeFor.map(id => nodeById.get(id)?.label || id).join(', ') + ' — strengthening this foundation helps repair them.'
        : chosen.diagnosticCount >= 2
          ? ' ' + chosen.diagnosticCount + ' recurring error patterns logged here.'
          : '';
      detail.innerHTML = '<strong>' + esc(chosen.shortCode + ' · ' + chosen.label) + ' (' + esc(Curriculum.COMPONENTS[chosen.component] || chosen.component) + ')</strong><span>' + chosen.attempted + ' scenarios explored · ' + chosen.independent + ' independent first-try checks.' + esc(bridgeNote) + '</span><div class="dag-relations">Builds on: ' + esc(reqNames.length ? reqNames.join(', ') : 'Foundational entry point') + ' · Unlocks: ' + esc(depNames.length ? depNames.join(', ') : 'Advanced endpoint') + '</div><div class="concept-detail-actions"><button type="button" class="secondary-button" data-concept-practice="' + esc(chosen.id) + '">Practise this subject</button>' + (firstPrereq ? '<button type="button" class="quiet-button" data-concept-practice="' + esc(firstPrereq.id) + '">Bridge: ' + esc(firstPrereq.label) + '</button>' : '') + '</div>';
    }
  }
  function renderProgress(){
    const topics=Content.TOPICS.filter(t=>t.course===catalogueCourse),stats=topics.map(t=>statsFor(t.id));
    const sections=Curriculum.sectionsFor(Content,catalogueCourse,catalogueCourse==='further'?'further-all':'math-all');
    const due=Curriculum.dueReviewsFor(Content,state.stats,catalogueCourse,catalogueCourse==='further'?'further-all':'math-all',undefined,state.diagnostics);
    const duePanel=$('due-review-panel');
    duePanel.hidden=!due.length;
    if(due.length){
      $('due-review-list').innerHTML=due.slice(0,8).map(item=>'<div class="due-review-item"><div><strong>'+esc(item.label)+'</strong><span>'+esc(item.reason)+' · last practised '+esc(item.lastDay)+'</span></div><button type="button" data-due-topic="'+esc(item.topicId)+'" data-due-section="'+esc(item.section)+'">Revisit now</button></div>').join('');
    }
    const diagSummary = Curriculum.summarizeDiagnostics(state.diagnostics, Content, catalogueCourse);
    const diagPanel = $('diagnostics-panel');
    if(diagPanel){
      diagPanel.hidden = !diagSummary.length;
      if(diagSummary.length){
        $('diagnostics-list').innerHTML = diagSummary.slice(0, 5).map(d => {
          const target = d.topics[0];
          const sec = target ? (topic(target.topicId)?.section || '') : '';
          const bridge = target ? Curriculum.findFoundationBridge(Content, target.topicId, state.diagnostics) : null;
          return '<div class="diagnostic-card"><div class="diagnostic-card-body"><div class="diagnostic-card-head"><strong>' + esc(d.label) + '</strong><span class="diagnostic-count">' + d.count + ' ' + (d.count === 1 ? 'occurrence' : 'occurrences') + '</span></div><p>' + esc(d.guidance) + (target ? ' Most recent: ' + esc(target.label) + '.' : '') + '</p></div><div class="diagnostic-card-actions">' + (target ? '<button type="button" data-diag-topic="' + esc(target.topicId) + '" data-diag-section="' + esc(sec) + '">Targeted revisit</button>' : '') + (bridge ? '<button type="button" class="bridge-btn" data-diag-topic="' + esc(bridge.bridgeTopicId || 'mix') + '" data-diag-section="' + esc(bridge.bridgeSection) + '">Foundation bridge: ' + esc(bridge.bridgeLabel) + '</button>' : '') + '</div></div>';
        }).join('');
      }
    }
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
    if(progressView === 'map') renderConceptMap();
  }
  function exportProgress(){
    const data={format:'Emergent Mathematics practice record',version:2,contentRevision:CONTENT_REVISION,exportedAt:new Date().toISOString(),settings:state.settings,sources:Content.SOURCES,topics:Content.TOPICS.map(t=>({id:t.id,topic:t.label,course:t.course,group:t.group,section:t.section,alsoSections:t.alsoSections||[],syllabus:t.syllabus,...statsFor(t.id)})),session:state.session,notebook:state.notebook,diagnostics:state.diagnostics};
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
  $('notebook-open').addEventListener('click',()=>{renderNotebook();openDialog('notebook-dialog');});
  $('notebook-search').addEventListener('input',renderNotebook);
  $('export-notebook-md').addEventListener('click',exportNotebookMarkdown);
  $('notebook-list').addEventListener('click',e=>{
    const del=e.target.closest('[data-nb-delete]');
    if(del){
      state.notebook=state.notebook.filter(x=>x.id!==del.dataset.nbDelete);
      updateNotebookBadge();renderNotebook();save();announce('Notebook entry removed.');return;
    }
    const prac=e.target.closest('[data-nb-practice]');
    if(prac){
      closeDialog($('notebook-dialog'));
      chooseSection(prac.dataset.nbSection||topic(prac.dataset.nbPractice)?.section,prac.dataset.nbPractice);
      $('scenario-title').scrollIntoView({block:'start'});
    }
  });
  $('due-revisit-btn').addEventListener('click',openProgress);
  $('due-review-list').addEventListener('click',e=>{
    const btn=e.target.closest('[data-due-topic]');if(!btn)return;
    closeDialog($('progress-dialog'));
    chooseSection(btn.dataset.dueSection,btn.dataset.dueTopic);
    $('scenario-title').scrollIntoView({block:'start'});
  });
  $('diagnostics-list').addEventListener('click',e=>{
    const btn=e.target.closest('[data-diag-topic]');if(!btn)return;
    closeDialog($('progress-dialog'));
    chooseSection(btn.dataset.diagSection||topic(btn.dataset.diagTopic)?.section,btn.dataset.diagTopic);
    $('scenario-title').scrollIntoView({block:'start'});
  });
  $('toggle-equations-btn').addEventListener('click',()=>{
    equationsHidden = !equationsHidden;
    syncEquationsVisibility();
    announce(equationsHidden ? 'Model equations hidden for visual discovery.' : 'Model equations shown.');
  });
  $('instrument-tabs').addEventListener('click',e=>{
    const btn = e.target.closest('[data-instrument]');if(!btn)return;
    activeInstrument = btn.dataset.instrument;
    renderInstrumentBar();
    if(scene){
      scene.setPlaying(false);
      if(activeInstrument !== 'none' && scene.getState().progress < 0.08) scene.seek(0.45);
      scene.setInstrument({ mode: activeInstrument, param: Number($('instrument-slider').value) / 100 });
    }
    announce(activeInstrument === 'none' ? 'Visual instrument turned off.' : 'Visual instrument active: ' + btn.textContent + '.');
  });
  $('instrument-slider').addEventListener('input',e=>{
    if(!scene || activeInstrument === 'none') return;
    scene.setPlaying(false);
    scene.setInstrument({ mode: activeInstrument, param: Number(e.target.value) / 100 });
  });
  $('sketch-check-btn').addEventListener('click',checkDerivativeSketch);
  $('sketch-clear-btn').addEventListener('click',()=>{
    scene?.clearSketch?.();
    renderInstrumentBar();
    announce('Derivative sketch cleared.');
  });
  $('matrix-reset-btn').addEventListener('click',()=>{
    scene?.resetMatrixBasis?.();
    renderInstrumentBar();
    announce('Matrix basis vectors reset to slider transform.');
  });
  $('critique-lines').addEventListener('click',e=>{
    const btn = e.target.closest('[data-critique-line]');if(!btn || current.settled)return;
    critiqueChoice.line = Number(btn.dataset.critiqueLine);
    current.feedback = null; $('feedback').hidden = true;
    renderCritique();
  });
  $('critique-reasons').addEventListener('click',e=>{
    const btn = e.target.closest('[data-critique-reason]');if(!btn || current.settled)return;
    critiqueChoice.reason = btn.dataset.critiqueReason;
    current.feedback = null; $('feedback').hidden = true;
    renderCritique();
  });
  $('counterexample-workspace').addEventListener('input',e=>{
    if(e.target.matches('[data-ce-field]')){
      counterexampleInputs[e.target.dataset.ceField] = e.target.value;
    }
  });
  $('counterexample-workspace').addEventListener('keydown',e=>{
    if(e.key==='Enter' && e.target.matches('[data-ce-field]')){e.preventDefault();check();}
  });
  $('synthesize-workspace').addEventListener('input',e=>{
    if(e.target.matches('[data-synth-param]') && !current.settled){
      inverseValues[e.target.dataset.synthParam] = Number(e.target.value);
      current.feedback = null; $('feedback').hidden = true;
      updateSynthesizeLive();
    }
  });
  $('proof-workspace').addEventListener('click',e=>{
    const btn = e.target.closest('[data-proof-slot]');if(!btn || current.settled)return;
    proofSelections[btn.dataset.proofSlot] = btn.dataset.proofOpt;
    proofAudit = null;
    current.feedback = null; $('feedback').hidden = true;
    renderProof();
  });
  $('synoptic-workspace').addEventListener('input',e=>{
    if(e.target.matches('[data-syn-part]')){
      synopticInputs[e.target.dataset.synPart] = e.target.value;
    }
  });
  $('synoptic-workspace').addEventListener('keydown',e=>{
    if(e.key==='Enter' && e.target.matches('[data-syn-part]')){e.preventDefault();check();}
  });
  $('mindseye-workspace').addEventListener('click',e=>{
    if(current.settled) return;
    const shapeBtn = e.target.closest('[data-me-shape]');
    if(shapeBtn){
      mindsEyeAnswers.shape = shapeBtn.dataset.meShape;
      current.feedback = null; $('feedback').hidden = true;
      renderMindsEye();
      return;
    }
    const midBtn = e.target.closest('[data-me-mid]');
    if(midBtn){
      mindsEyeAnswers.midSign = midBtn.dataset.meMid;
      current.feedback = null; $('feedback').hidden = true;
      renderMindsEye();
    }
  });
  $('me-landmark-slider').addEventListener('input',e=>{
    if(current.settled || !mindsEyeChallenge) return;
    const u = Number(e.target.value) / 100;
    mindsEyeAnswers.landmarkU = u;
    const ch = mindsEyeChallenge;
    const predX = ch.xMin + u * (ch.xMax - ch.xMin);
    const xShort = (ch.xLabel || 'x').split(' ')[0];
    $('me-landmark-val').textContent = xShort + ' = ' + predX.toFixed(2) + ' (range ' + ch.xMin.toFixed(1) + ' to ' + ch.xMax.toFixed(1) + ')';
    syncMindsEyeVeil();
  });
  $('math-keypad').addEventListener('click',e=>{
    const btn = e.target.closest('.math-key-btn'); if(!btn) return;
    const input = $('symbolic-input'); if(!input) return;
    const ins = btn.dataset.insert || '';
    const back = Number(btn.dataset.back || 0);
    const start = input.selectionStart ?? input.value.length;
    const end = input.selectionEnd ?? input.value.length;
    input.value = input.value.slice(0, start) + ins + input.value.slice(end);
    const pos = Math.max(0, start + ins.length - back);
    input.focus();
    input.setSelectionRange(pos, pos);
    updateSymbolicPreview();
  });
  $('symbolic-input').addEventListener('input',updateSymbolicPreview);
  $('solution-steps').addEventListener('mouseover',e=>{
    const li = e.target.closest('li[data-step-id]');if(!li || !problem)return;
    const step = problem.steps.find(s => s.id === li.dataset.stepId);
    if(step) focusStepOnCanvas(step, false);
  });
  $('solution-steps').addEventListener('focusin',e=>{
    const li = e.target.closest('li[data-step-id]');if(!li || !problem)return;
    const step = problem.steps.find(s => s.id === li.dataset.stepId);
    if(step) focusStepOnCanvas(step, false);
  });
  $('solution-steps').addEventListener('mouseleave',clearTransientStepFocus);
  $('solution-steps').addEventListener('focusout',clearTransientStepFocus);
  $('solution-steps').addEventListener('click',e=>{
    const li = e.target.closest('li[data-step-id]');if(!li || !problem)return;
    const step = problem.steps.find(s => s.id === li.dataset.stepId);
    if(step) focusStepOnCanvas(step, true);
  });
  $('solution-steps').addEventListener('keydown',e=>{
    if(e.key !== 'Enter' && e.key !== ' ') return;
    const li = e.target.closest('li[data-step-id]');if(!li || !problem)return;
    e.preventDefault();
    const step = problem.steps.find(s => s.id === li.dataset.stepId);
    if(step) focusStepOnCanvas(step, true);
  });
  $('step-sequence').addEventListener('mouseover',e=>{
    const li = e.target.closest('li[data-step]');if(!li || !problem)return;
    const step = problem.steps.find(s => s.id === li.dataset.step);
    if(step) focusStepOnCanvas(step, false);
  });
  $('step-sequence').addEventListener('mouseleave',clearTransientStepFocus);
  $('derivation-audit').addEventListener('mouseover',e=>{
    const li = e.target.closest('li[data-audit-line]');if(!li || !problem)return;
    focusStepOnCanvas({ id: 'audit-' + li.dataset.auditLine, math: li.dataset.auditLine, explanation: '' }, false);
  });
  $('derivation-audit').addEventListener('mouseleave',clearTransientStepFocus);
  $('symbolic-check-btn').addEventListener('click',runSymbolicCheck);
  $('symbolic-input').addEventListener('keydown',e=>{
    if(e.key==='Enter' && (e.ctrlKey || e.metaKey)){e.preventDefault();runSymbolicCheck();}
  });
  $('tab-steps').addEventListener('click',()=>setSolutionTab('steps'));
  $('tab-dag').addEventListener('click',()=>setSolutionTab('dag'));
  $('tab-bridge').addEventListener('click',()=>setSolutionTab('bridge'));
  $('bridge-choices').addEventListener('click',e=>{
    const btn = e.target.closest('[data-bridge-opt]');if(!btn || !activeBridge)return;
    bridgeChoice = btn.dataset.bridgeOpt;
    renderRepresentationBridge();
    announce(bridgeChoice === activeBridge.correctId ? 'Representation match confirmed.' : 'Compare the tabular differences with the profile.');
  });
  $('bridge-focus-btn').addEventListener('click',()=>{
    if(!scene || !activeBridge) return;
    scene.setPlaying(false);
    scene.seek(activeBridge.highlightU);
    const list = window.EMScene.availableInstruments ? window.EMScene.availableInstruments(problem) : [];
    if(list.some(i => i.id === 'secant')){
      activeInstrument = 'secant';
      renderInstrumentBar();
      scene.setInstrument({ mode: 'secant', param: 0.25 });
    }
    announce('Graph centred on the steepest tabular interval.');
  });
  $('tab-prog-list').addEventListener('click',()=>setProgressView('list'));
  $('tab-prog-map').addEventListener('click',()=>setProgressView('map'));
  $('concept-map-canvas').addEventListener('click',e=>{
    const node = e.target.closest('[data-concept-node]');if(!node)return;
    selectedConceptNode = selectedConceptNode === node.dataset.conceptNode ? null : node.dataset.conceptNode;
    renderConceptMap();
  });
  $('concept-map-canvas').addEventListener('keydown',e=>{
    if(e.key!=='Enter' && e.key!==' ')return;
    const node = e.target.closest('[data-concept-node]');if(!node)return;
    e.preventDefault();
    selectedConceptNode = selectedConceptNode === node.dataset.conceptNode ? null : node.dataset.conceptNode;
    renderConceptMap();
  });
  $('concept-map-detail').addEventListener('click',e=>{
    const btn = e.target.closest('[data-concept-practice]');if(!btn)return;
    closeDialog($('progress-dialog'));
    chooseSection(btn.dataset.conceptPractice);
    $('scenario-title').scrollIntoView({block:'start'});
  });
  $('dag-canvas').addEventListener('click',e=>{
    const node=e.target.closest('[data-dag-node]');if(!node)return;
    selectedDagNode=selectedDagNode===node.dataset.dagNode?null:node.dataset.dagNode;
    renderDependencyMap();
    const step = selectedDagNode ? problem?.steps.find(s => s.id === selectedDagNode) : null;
    if(step) focusStepOnCanvas(step, true);
    else { pinnedStepFocus = null; scene?.setStepFocus(null); }
  });
  $('dag-canvas').addEventListener('mouseover',e=>{
    const node=e.target.closest('[data-dag-node]');if(!node || !problem)return;
    const step = problem.steps.find(s => s.id === node.dataset.dagNode);
    if(step) focusStepOnCanvas(step, false);
  });
  $('dag-canvas').addEventListener('mouseleave',clearTransientStepFocus);
  $('dag-canvas').addEventListener('keydown',e=>{
    if(e.key!=='Enter'&&e.key!==' ')return;
    const node=e.target.closest('[data-dag-node]');if(!node)return;
    e.preventDefault();
    selectedDagNode=selectedDagNode===node.dataset.dagNode?null:node.dataset.dagNode;
    renderDependencyMap();
    const step = selectedDagNode ? problem?.steps.find(s => s.id === selectedDagNode) : null;
    if(step) focusStepOnCanvas(step, true);
    else { pinnedStepFocus = null; scene?.setStepFocus(null); }
  });
  $('prediction-choices').addEventListener('click',e=>{
    const btn=e.target.closest('[data-predict]');if(!btn||variationState.committed)return;
    variationState.selected=btn.dataset.predict;
    renderVariationLab();
  });
  $('commit-prediction').addEventListener('click',commitPrediction);
  $('variation-slider').addEventListener('input',e=>applyVariation(Number(e.target.value)));
  $('variation-reset').addEventListener('click',resetVariation);
  $('save-notebook-btn').addEventListener('click',saveToNotebook);
  $('transfer-solve-btn').addEventListener('click',()=>{
    if(!current)return;
    state.settings.section=current.sectionId||topic(current.topicId)?.section||state.settings.section;
    state.settings.topic=current.topicId;
    state.settings.support='solve';
    state.settings.variant='auto';
    state.settings.mixedReview=false;
    setupSelectors();createScenario();renderScenario();
    $('scenario-title').scrollIntoView({block:'start'});
    announce('Fresh related problem ready in independent mode. Apply what you noticed.');
  });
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
    state.stats={};state.session=[];state.recent=[];state.diagnostics=[];storageAvailable=true;$('storage-note').hidden=true;
    updateDueShortcut();
    closeDialog($('confirm-dialog'));createScenario();renderScenario(false);renderProgress();announce('Emergent Mathematics progress reset.');
  });
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape')return;
    if(e.target.matches('input,textarea,select,button')||document.querySelector('dialog[open]'))return;
    if(e.code==='Space'&&!summaryVisible&&!(current?.mode==='mindseye'&&!current?.settled)){e.preventDefault();scene?.setPlaying(!scene.getState().playing);}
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
