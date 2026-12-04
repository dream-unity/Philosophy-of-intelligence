(function () {
  'use strict';

  const C = window.SelfLociCore;
  const D = window.SelfLociContent;
  const G = window.FormGeometry;
  const E = window.FormExercises;
  const $ = id => document.getElementById(id);
  const escape = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
  const put = (id, value) => { const node = $(id); if (node.textContent !== String(value)) node.textContent = value; };
  const option = (value, label) => '<option value="' + escape(value) + '">' + escape(label) + '</option>';

  if (!C || !D || !G || !E) {
    put('timer-message', 'The practice could not load. Please refresh this page to try again.');
    return;
  }

  let storage = null;
  try { storage = window.localStorage; } catch (_) { /* A usable practice remains available without storage. */ }
  const loaded = C.readState(storage);
  let state = loaded.state;
  let savingBlocked = Boolean(loaded.error);
  let stepIndex = 0;
  let stopIndex = 0;
  let focus = 0;
  let focusBase = 0;
  let guidance = state.settings.mode === 'observe' ? 'signal' : 'loci';
  let memoryRevealed = false;
  let previousRecall = false;
  let clock = null;
  let snapshot = null;
  let ticker = null;
  let lastSoundPhase = null;
  let lastVisualPhase = null;
  let counted = false;
  let previewTimer = null;
  let soundAvailable = true;
  const presetVolumes = new Map([[state.settings.frequency, state.settings.volume]]);
  const audio = new E.ExerciseAudio({ onError: () => {
    soundAvailable = false;
    put('timer-message', 'Sound is unavailable in this browser right now. The visual metronome is still running; you can try Test bell again.');
  } });
  const testAudio = new E.ExerciseAudio({ onError: () => {
    put('timer-message', 'The test bell could not play. You can continue with the visual rhythm.');
  } });

  const currentPalace = () => state.palaces.find(p => p.id === state.activePalaceId) || state.palaces[0];
  const currentStop = () => currentPalace().stops[stopIndex] || currentPalace().stops[0];
  const currentMode = () => D.modes.find(mode => mode.id === state.settings.mode);
  const currentStep = () => currentMode().steps[stepIndex];
  const currentRoute = () => D.routes.find(route => route.id === currentPalace().kind);
  const shapeIndex = () => G.STAGE_IDS.indexOf(state.settings.shape);
  const isActive = () => snapshot && (snapshot.status === 'running' || snapshot.status === 'paused');
  const isRunning = () => snapshot && snapshot.status === 'running';
  const isRecall = () => state.settings.mode === 'recall' || (state.settings.mode === 'build' && currentStep().id === 'recall');
  const hasNote = stop => ['cue', 'event', 'meaning', 'action'].some(key => stop[key].trim());

  function save(message) {
    if (savingBlocked) {
      put('save-status', 'This copy is kept for this visit only. Download a backup before leaving. Restore a backup or reload to use saved notes.');
      $('save-status').classList.add('storage-error');
      return;
    }
    const result = C.writeState(storage, state);
    $('save-status').classList.toggle('storage-error', !result.ok);
    put('save-status', result.ok ? (message || 'Saved in this browser. Download a backup to keep a separate copy.') : 'These changes could not be saved in this browser. Download a backup before leaving.');
  }

  function renderModes() {
    $('practice-modes').innerHTML = D.modes.map((mode, index) => '<button type="button" data-mode="' + mode.id + '" aria-pressed="' + (mode.id === state.settings.mode) + '"><span class="mode-number">0' + (index + 1) + '</span>' + escape(mode.label) + '</button>').join('');
    put('mode-description', currentMode().description);
  }

  function renderStep(moveFocus) {
    const mode = currentMode();
    stepIndex = Math.min(stepIndex, mode.steps.length - 1);
    const step = currentStep();
    const route = currentRoute();
    put('step-number', 'Step ' + (stepIndex + 1) + ' of ' + mode.steps.length + ' · ' + mode.label);
    put('step-title', step.title);
    put('step-prompt', step.id === 'encode' && mode.id === 'build' ? 'Place a reminder at ' + currentStop().name + '.' : step.prompt);
    put('step-detail', mode.id === 'build' && step.id === 'place' ? route.placePrompt : mode.id === 'build' && step.id === 'route' ? route.routePrompt : step.detail);
    $('step-example').parentElement.hidden = !step.example;
    put('step-example', step.example || '');
    $('step-example').parentElement.open = false;
    $('step-dots').innerHTML = mode.steps.map((item, index) => '<button type="button" data-step="' + index + '" aria-label="Step ' + (index + 1) + ': ' + escape(item.title) + '" title="' + escape(item.title) + '"' + (index === stepIndex ? ' aria-current="step"' : '') + '></button>').join('');
    $('previous-step').disabled = stepIndex === 0;
    put('next-step', stepIndex === mode.steps.length - 1 ? 'Finish practice →' : 'Next step →');
    renderCue();
    renderMemory();
    if (moveFocus) $('step-title').focus({ preventScroll: true });
  }

  function renderCue() {
    const step = currentStep();
    const paced = state.settings.rhythm === 'paced';
    const running = isRunning();
    const phase = running && paced ? snapshot.breathPhase : 'own';
    put('cue-label', running && paced ? (phase === 'inhale' ? 'As you breathe in' : 'As you breathe out') : 'At your pace');
    put('step-cue', step[phase]);
  }

  function labelPoint(index, count, svg) {
    const id = state.settings.shape;
    if (id === 'circle') return [50, 16];
    if (id === 'half-circle') return index === 0 ? [50, 17] : [50, 69];
    // Intersect a ray with the actual projected edges, as the original Signal
    // controller does. The 12% inset leaves room for readable labels.
    const lines = [...svg.matchAll(/<line x1="([\d.-]+)" y1="([\d.-]+)" x2="([\d.-]+)" y2="([\d.-]+)"/g)].map(match => match.slice(1).map(Number));
    const angle = -Math.PI / 2 + Math.PI * 2 * index / count;
    const dx = Math.cos(angle), dy = Math.sin(angle);
    let far = 0;
    for (const [x1, y1, x2, y2] of lines) {
      const ex = x2 - x1, ey = y2 - y1, denominator = dx * ey - dy * ex;
      if (Math.abs(denominator) < 1e-7) continue;
      const x = x1 - 120, y = y1 - 120;
      const distance = (x * ey - y * ex) / denominator;
      const along = (x * dy - y * dx) / denominator;
      if (distance > far && along >= -0.001 && along <= 1.001) far = distance;
    }
    // At higher levels, place numbered controls around the silhouette so the
    // dense mesh remains legible; the selected label appears in the side panel.
    const radius = count > 8 ? 110 : (far || 86);
    return [12 + (120 + dx * radius - 24) / 192 * 76, 12 + (120 + dy * radius - 24) / 192 * 76];
  }

  function renderShape() {
    const index = shapeIndex();
    focus = C.focusIndex(index, focus, 0);
    const shape = D.shapes[index];
    $('shape-select').value = shape.id;
    $('shape-picker').querySelectorAll('[data-shape]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.shape === shape.id)));
    // The shared renderer adds a decorative, scaled drafting plate at 320px.
    // Keep the unscaled geometry used by the practice; SVG stays sharp when
    // CSS expands it, and the labels remain on the actual projected outline.
    const svg = G.shapeSVG(shape.id, { size: 300, color: '#4b5143', label: shape.name, animated: false });
    $('shape-art').innerHTML = svg;
    $('shape-art').querySelector('svg').setAttribute('viewBox', '24 24 192 192');
    const dimensions = E.BODY_STEPS.slice(0, index + 1);
    $('shape-labels').innerHTML = dimensions.map((dimension, i) => {
      const point = labelPoint(i, dimensions.length, svg);
      return '<button type="button" class="shape-label' + (dimensions.length > 8 ? ' numbered' : '') + '" data-focus="' + i + '" style="left:' + point[0].toFixed(2) + '%;top:' + point[1].toFixed(2) + '%" aria-label="' + escape(dimension.label) + '" title="' + escape(dimension.label) + '" aria-pressed="' + (focus === i) + '">' + (dimensions.length > 8 ? i + 1 : escape(dimension.label)) + '</button>';
    }).join('');
    $('dimension-select').innerHTML = dimensions.map((dimension, i) => option(i, (i + 1) + '. ' + dimension.label)).join('');
    put('shape-caption', String(index + 1).padStart(2, '0') + ' / ' + shape.name);
    put('shape-count', dimensions.length + (dimensions.length === 1 ? ' quality to explore' : ' qualities to explore'));
    $('original-practice-link').href = '../#practice/' + shape.id;
    renderDimension();
  }

  function renderDimension() {
    const shape = D.shapes[focus];
    const original = E.BODY_STEPS[focus];
    put('dimension-pair', shape.name + ' · ' + String(focus + 1).padStart(2, '0'));
    put('dimension-title', original.label);
    put('dimension-prompt', guidance === 'loci' ? shape.practice : original.prompt);
    $('dimension-questions').hidden = guidance !== 'signal';
    $('dimension-questions').innerHTML = guidance === 'signal' ? original.questions.map(question => '<li>' + escape(question) + '</li>').join('') : '';
    put('dimension-pairing', guidance === 'loci' ? shape.pairing : original.pairing);
    put('dimension-example', 'Example · ' + (guidance === 'loci' ? shape.example : original.example));
    $('dimension-select').value = String(focus);
    $('shape-labels').querySelectorAll('[data-focus]').forEach(button => button.setAttribute('aria-pressed', String(Number(button.dataset.focus) === focus)));
    $('loci-guidance').setAttribute('aria-pressed', String(guidance === 'loci'));
    $('signal-guidance').setAttribute('aria-pressed', String(guidance === 'signal'));
  }

  function selectFocus(value) {
    focus = C.focusIndex(shapeIndex(), value, 0);
    focusBase = focus - (snapshot ? snapshot.breathCycleIndex : 0);
    renderDimension();
  }

  function selectShape(id) {
    if (!G.STAGE_IDS.includes(id)) return;
    state.settings.shape = id;
    focus = C.focusIndex(shapeIndex(), focus, 0);
    focusBase = focus - (snapshot ? snapshot.breathCycleIndex : 0);
    renderShape();
    save();
  }

  function rhythmValue() {
    if (state.settings.rhythm === 'natural') return 'natural';
    const pair = state.settings.inhale + '-' + state.settings.exhale;
    return ['5-5', '4-6', '4-4'].includes(pair) ? pair : 'custom';
  }

  function renderSettings() {
    const s = state.settings;
    if (!$('session-length').querySelector('option[value="' + s.minutes + '"]')) $('session-length').insertAdjacentHTML('beforeend', option(s.minutes, s.minutes + ' minutes'));
    $('session-length').value = String(s.minutes);
    $('breathing-rhythm').value = rhythmValue();
    $('inhale-seconds').value = s.inhale;
    $('exhale-seconds').value = s.exhale;
    $('inhale-seconds').disabled = s.rhythm === 'natural';
    $('exhale-seconds').disabled = s.rhythm === 'natural';
    $('cycle-focus').checked = s.cycleFocus;
    $('cycle-focus').disabled = s.rhythm === 'natural';
    put('rhythm-note', s.rhythm === 'natural' ? 'Your own rhythm: select each quality when you are ready.' : s.cycleFocus ? 'The shape stays still. Your attention moves gently around it.' : 'Your chosen quality stays in focus until you select another.');
    $('bell-enabled').checked = s.bell;
    $('ambient-enabled').checked = s.ambient;
    $('ambient-frequency').value = String(s.frequency);
    $('bell-volume').value = String(s.volume);
    put('volume-output', Math.round(s.volume * 100) + '%');
    put('quick-bell', s.bell ? 'Bell on' : 'Bell off');
    $('quick-bell').setAttribute('aria-pressed', String(s.bell));
    if (!isActive()) put('session-time', C.formatTime(s.minutes * 60));
    renderCue();
  }

  function clearPreview() {
    if (previewTimer !== null) window.clearTimeout(previewTimer);
    previewTimer = null;
    testAudio.stop();
  }

  function startAudio() {
    clearPreview();
    const s = state.settings;
    if (!s.bell && !s.ambient) { audio.stop(); return; }
    soundAvailable = true;
    const started = audio.start({ frequency: s.ambient ? s.frequency : 0, bellVolume: s.bell ? s.volume : 0 });
    if (!started) {
      soundAvailable = false;
      put('timer-message', 'Sound is unavailable in this browser. You can continue with the visual metronome.');
    }
  }

  function onTick(next) {
    snapshot = next;
    const running = next.status === 'running';
    const paced = state.settings.rhythm === 'paced';
    const paused = next.status === 'paused';
    put('session-status', running ? 'Practising' : paused ? 'Paused' : next.status === 'completed' ? 'Time complete' : next.status === 'ended' ? 'Ended' : 'Ready');
    put('session-time', C.formatTime(Math.ceil(next.remainingSeconds)));
    $('session-progress').value = next.progress;
    $('session-length').disabled = running || paused;
    $('timer-end').disabled = !running && !paused;
    put('timer-toggle', running ? 'Pause' : paused ? 'Resume' : 'Start');
    put('orb-label', running ? (paced ? (next.breathPhase === 'inhale' ? 'Breathe in' : 'Breathe out') : 'Breathe') : paused ? 'Resume' : next.status === 'idle' ? 'Begin' : 'Begin again');
    put('orb-detail', running ? (paced ? Math.max(1, Math.ceil(next.breathRemaining)) + ' seconds' : 'at your own pace') : paused ? 'when you are ready' : 'your practice');
    $('breath-orb').setAttribute('aria-label', running ? 'Pause breathing metronome' : paused ? 'Resume breathing metronome' : 'Start breathing metronome');
    const scale = paced && (running || paused) ? 1 + 0.16 * (next.breathPhase === 'inhale' ? next.breathProgress : 1 - next.breathProgress) : 1;
    $('breath-orb').style.setProperty('--breath-scale', scale.toFixed(4));
    if (running && paced && state.settings.cycleFocus) {
      const nextFocus = C.focusIndex(shapeIndex(), focusBase, next.breathCycleIndex);
      if (focus !== nextFocus) { focus = nextFocus; renderDimension(); }
    }
    const phaseKey = next.status + '-' + (paced ? next.breathPhaseIndex : 'natural');
    if (phaseKey !== lastVisualPhase) { lastVisualPhase = phaseKey; renderCue(); }
    if (running && next.breathPhaseIndex !== lastSoundPhase) {
      lastSoundPhase = next.breathPhaseIndex;
      if (paced && state.settings.bell && soundAvailable && previewTimer === null) audio.cue(next.breathPhase === 'inhale');
    }
  }

  function stopTicker() {
    if (ticker !== null) window.clearInterval(ticker);
    ticker = null;
  }

  function startTicker() {
    stopTicker();
    ticker = window.setInterval(() => clock && clock.tick(), 50);
  }

  function timerComplete() {
    stopTicker();
    clearPreview();
    if (state.settings.bell && soundAvailable) audio.complete(); else audio.stop();
    put('timer-message', 'Your interval has finished. Finish here or start another interval; your current step and palace stop are still here.');
    $('session-length').disabled = false;
  }

  function toggleTimer() {
    $('completion').hidden = true;
    if (isRunning()) {
      clock.pause(); stopTicker(); clearPreview(); audio.stop();
      put('timer-message', 'Paused. Your step, location and breathing phase are kept for when you resume.');
      return;
    }
    if (snapshot && snapshot.status === 'paused') {
      startAudio(); clock.resume(); startTicker();
    } else {
      focusBase = focus;
      lastSoundPhase = null;
      lastVisualPhase = null;
      clock = new E.ExerciseClock({ exercise: 'body', duration: state.settings.minutes * 60, inhaleSeconds: state.settings.inhale, exhaleSeconds: state.settings.exhale, onTick, onComplete: timerComplete });
      startAudio(); clock.start(); startTicker();
    }
    if (soundAvailable) put('timer-message', state.settings.rhythm === 'natural' ? 'The timer is running. Breathe naturally and select a quality when you are ready.' : 'Follow the rhythm comfortably. Use Next step when you are ready; your palace stops stay under your control.');
  }

  function endTimer() {
    stopTicker(); clearPreview();
    if (clock) clock.end();
    audio.stop();
    $('session-length').disabled = false;
  }

  function setTiming(inhale, exhale, rhythm) {
    if (!E.validBreathTiming(inhale, exhale) || inhale > 30 || exhale > 30) {
      put('timer-message', 'Choose a comfortable duration between 0.1 and 30 seconds for each part of the breath.');
      renderSettings();
      return;
    }
    const changed = inhale !== state.settings.inhale || exhale !== state.settings.exhale;
    const rhythmChanged = rhythm !== state.settings.rhythm;
    state.settings.inhale = inhale;
    state.settings.exhale = exhale;
    state.settings.rhythm = rhythm;
    if (clock && (changed || rhythmChanged)) {
      focusBase = focus;
      if (changed) clock.setBreathTiming(inhale, exhale);
      else clock.restartBreath();
    }
    lastVisualPhase = null;
    renderSettings();
    if (snapshot) onTick(snapshot);
    save();
    put('timer-message', rhythm === 'natural' ? 'Use your own breathing rhythm. The timer continues; choose qualities manually.' : 'Rhythm updated. The next cycle begins with an inhale; your practice step and palace stop stay in place.');
  }

  function changeSound() {
    renderSettings(); save();
    if (isRunning()) {
      startAudio();
    } else { clearPreview(); audio.stop(); }
  }

  function renderPalaceList() {
    $('palace-select').innerHTML = state.palaces.map(palace => option(palace.id, palace.name)).join('');
    $('palace-select').value = currentPalace().id;
  }

  function renderStops() {
    const palace = currentPalace();
    stopIndex = Math.min(stopIndex, palace.stops.length - 1);
    $('palace-stops').innerHTML = palace.stops.map((stop, index) => '<button type="button" class="palace-stop" data-stop="' + index + '" aria-pressed="' + (index === stopIndex) + '" aria-label="Stop ' + (index + 1) + ': ' + escape(stop.name) + '"><span class="stop-number">' + String(index + 1).padStart(2, '0') + '</span><span class="stop-title">' + escape(stop.name) + '</span>' + (hasNote(stop) ? '<span class="stop-mark" aria-label="Has a saved reminder">◦</span>' : '') + '</button>').join('');
    put('current-stop-label', 'Stop ' + (stopIndex + 1) + ' of ' + palace.stops.length + ' · ' + currentStop().name);
  }

  function renderMemory() {
    const stop = currentStop();
    const recall = isRecall();
    if (recall !== previousRecall) { memoryRevealed = false; $('notes-panel').open = false; }
    previousRecall = recall;
    $('recall-instruction').hidden = !recall;
    $('reveal-reminder').hidden = !recall;
    put('reveal-reminder', memoryRevealed ? 'Hide reminder' : 'Reveal reminder');
    $('notes-panel').hidden = recall && !memoryRevealed;
    $('memory-reveal').hidden = !recall || !memoryRevealed;
    for (const key of ['cue', 'event', 'meaning', 'action']) $('note-' + key).value = stop[key];
    renderRevealedMemory();
  }

  function renderRevealedMemory() {
    const stop = currentStop();
    if (isRecall() && memoryRevealed) {
      if (!hasNote(stop)) {
        $('memory-reveal').innerHTML = '<p>No written reminder at this stop yet. You can keep the practice in your mind or add a note below.</p>';
      } else {
        const entries = [['event', 'The event'], ['meaning', 'Meaning today'], ['action', 'Next action']];
        $('memory-reveal').innerHTML = '<h3>' + escape(stop.cue || 'Your reminder') + '</h3><dl>' + entries.filter(([key]) => stop[key]).map(([key, label]) => '<dt>' + label + '</dt><dd>' + escape(stop[key]) + '</dd>').join('') + '</dl>';
      }
    }
  }

  function renderRouteEditors() {
    $('palace-name').value = currentPalace().name;
    $('stop-editors').innerHTML = currentPalace().stops.map((stop, index) => '<div class="stop-editor"><label for="stop-name-' + index + '">Stop ' + (index + 1) + '<input id="stop-name-' + index + '" data-stop-name="' + index + '" type="text" maxlength="120" value="' + escape(stop.name) + '"></label><button type="button" data-remove-stop="' + index + '" aria-label="Remove stop ' + (index + 1) + '" title="Remove this stop"' + (currentPalace().stops.length === 1 ? ' disabled' : '') + '>×</button></div>').join('');
    $('add-stop').disabled = currentPalace().stops.length >= C.LIMITS.stops;
    $('new-palace').disabled = state.palaces.length >= C.LIMITS.palaces;
  }

  function renderPalace() {
    renderPalaceList();
    $('place-kind').value = currentPalace().kind;
    put('route-description', currentRoute().description);
    renderStops(); renderMemory(); renderRouteEditors();
  }

  function chooseMode(id) {
    if (!D.modes.some(mode => mode.id === id)) return;
    state.settings.mode = id;
    guidance = id === 'observe' ? 'signal' : 'loci';
    stepIndex = 0; memoryRevealed = false; counted = false;
    $('completion').hidden = true;
    renderModes(); renderDimension(); renderStep(true); save();
  }

  function finishPractice() {
    endTimer();
    if (!counted) { state.sessions++; state.lastPractised = new Date().toISOString(); counted = true; save(); }
    const messages = {
      build: 'You have reached the end of the guide. If you placed a memory, revisit its location next time. Choose one manageable action to carry into your day.',
      recall: 'Notice what you could retrieve and what you might revisit. Keep the event separate from its meaning today, and choose a response that fits your situation.',
      observe: 'Return to the room around you. You can remember the observation skill without needing to preserve or change the feeling you just noticed.',
      reflect: 'Keep the interpretation that best fits the available evidence, and choose a useful response. You can revise it when more information arrives.'
    };
    put('completion-message', messages[state.settings.mode]);
    $('completion').hidden = false;
    $('completion-title').focus();
    put('timer-message', 'Practice finished. Your palace and any notes remain available below.');
  }

  function moveStep(index) {
    stepIndex = Math.max(0, Math.min(currentMode().steps.length - 1, index));
    memoryRevealed = false;
    $('completion').hidden = true;
    renderStep(true);
  }

  function downloadBackup() {
    const backup = JSON.stringify(C.normalizeState(state), null, 2);
    const url = URL.createObjectURL(new Blob([backup], { type: 'application/json' }));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'self-of-loci-' + new Date().toISOString().slice(0, 10) + '.json';
    document.body.appendChild(anchor); anchor.click(); anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function restoreBackup(file) {
    if (!file) return;
    try {
      if (file.size > C.LIMITS.storedCharacters * 4) throw new Error('This file is too large.');
      const restored = C.parseBackup(await file.text());
      if (!window.confirm('Restore ' + restored.palaces.length + ' palace(s) from this backup? This replaces the palaces currently open here. Download your current backup first if you want to keep both.')) return;
      endTimer(); clock = null; snapshot = null;
      state = restored; savingBlocked = false;
      stepIndex = 0; stopIndex = 0; focus = 0; focusBase = 0; counted = false; memoryRevealed = false;
      renderModes(); renderSettings(); renderShape(); renderPalace(); renderStep(false);
      resetTimerDisplay(); save('Backup restored and saved in this browser.');
      $('completion').hidden = true;
    } catch (error) {
      put('save-status', 'Could not restore the backup. ' + (error instanceof SyntaxError ? 'Choose a valid Self of Loci JSON file.' : error.message));
      $('save-status').classList.add('storage-error');
    } finally { $('import-file').value = ''; }
  }

  function resetTimerDisplay() {
    put('session-status', 'Ready');
    put('session-time', C.formatTime(state.settings.minutes * 60));
    put('timer-toggle', 'Start');
    put('orb-label', 'Begin'); put('orb-detail', 'your practice');
    $('breath-orb').setAttribute('aria-label', 'Start breathing metronome');
    $('breath-orb').style.setProperty('--breath-scale', '1');
    $('session-progress').value = 0;
    $('timer-end').disabled = true; $('session-length').disabled = false;
    renderCue();
  }

  $('shape-select').innerHTML = D.shapes.map(shape => option(shape.id, shape.name)).join('');
  $('shape-picker').innerHTML = D.shapes.map((shape, index) => '<button type="button" class="shape-choice" data-shape="' + shape.id + '" aria-label="' + escape(shape.name) + '" title="' + escape(shape.name) + '" aria-pressed="false">' + G.miniIcon(shape.id, 36) + '<span aria-hidden="true">' + String(index + 1).padStart(2, '0') + '</span></button>').join('');
  $('shape-reference').innerHTML = D.shapes.map(shape => '<div><span>' + escape(shape.name) + '</span><span>' + escape(shape.dimension) + '</span></div>').join('');
  $('place-kind').innerHTML = D.routes.map(route => option(route.id, route.label)).join('');
  renderModes(); renderSettings(); renderShape(); renderPalace(); renderStep(false);
  if (loaded.error) {
    put('save-status', 'Saved notes could not be loaded. This visit will not overwrite them. Download any new notes before leaving, or restore a backup.');
    $('save-status').classList.add('storage-error');
  }

  $('practice-modes').addEventListener('click', event => { const button = event.target.closest('[data-mode]'); if (button) chooseMode(button.dataset.mode); });
  $('shape-select').addEventListener('change', event => selectShape(event.target.value));
  $('shape-picker').addEventListener('click', event => { const button = event.target.closest('[data-shape]'); if (button) selectShape(button.dataset.shape); });
  $('shape-labels').addEventListener('click', event => { const button = event.target.closest('[data-focus]'); if (button) selectFocus(Number(button.dataset.focus)); });
  $('dimension-select').addEventListener('change', event => selectFocus(Number(event.target.value)));
  $('loci-guidance').addEventListener('click', () => { guidance = 'loci'; renderDimension(); });
  $('signal-guidance').addEventListener('click', () => { guidance = 'signal'; renderDimension(); });
  $('cycle-focus').addEventListener('change', event => {
    state.settings.cycleFocus = event.target.checked;
    focusBase = focus - (snapshot ? snapshot.breathCycleIndex : 0);
    renderSettings(); save();
  });
  $('step-dots').addEventListener('click', event => { const button = event.target.closest('[data-step]'); if (button) moveStep(Number(button.dataset.step)); });
  $('previous-step').addEventListener('click', () => moveStep(stepIndex - 1));
  $('next-step').addEventListener('click', () => stepIndex === currentMode().steps.length - 1 ? finishPractice() : moveStep(stepIndex + 1));
  $('breath-orb').addEventListener('click', toggleTimer);
  $('timer-toggle').addEventListener('click', toggleTimer);
  $('timer-end').addEventListener('click', () => { endTimer(); put('timer-message', 'Interval ended. You can continue the guide at your own pace or start a new interval.'); });
  $('session-length').addEventListener('change', event => {
    state.settings.minutes = Number(event.target.value);
    if (!isActive()) { clock = null; snapshot = null; resetTimerDisplay(); }
    save();
  });
  $('breathing-rhythm').addEventListener('change', event => {
    const value = event.target.value;
    if (value === 'natural' || value === 'custom') setTiming(state.settings.inhale, state.settings.exhale, value === 'natural' ? 'natural' : 'paced');
    else { const parts = value.split('-').map(Number); setTiming(parts[0], parts[1], 'paced'); }
    if (value === 'custom') { $('breathing-rhythm').value = 'custom'; $('inhale-seconds').focus(); }
  });
  for (const id of ['inhale-seconds', 'exhale-seconds']) $(id).addEventListener('change', () => setTiming(Number($('inhale-seconds').value), Number($('exhale-seconds').value), 'paced'));
  $('bell-enabled').addEventListener('change', event => { state.settings.bell = event.target.checked; changeSound(); });
  $('quick-bell').addEventListener('click', () => { state.settings.bell = !state.settings.bell; changeSound(); });
  $('ambient-enabled').addEventListener('change', event => {
    state.settings.ambient = event.target.checked;
    if (state.settings.ambient && !state.settings.frequency) state.settings.frequency = 8;
    changeSound();
  });
  $('ambient-frequency').addEventListener('change', event => {
    presetVolumes.set(state.settings.frequency, state.settings.volume);
    state.settings.frequency = Number(event.target.value);
    state.settings.ambient = state.settings.frequency !== 0;
    state.settings.volume = presetVolumes.has(state.settings.frequency) ? presetVolumes.get(state.settings.frequency) : state.settings.frequency > 0 && state.settings.frequency < 5 ? 0.48 : 1;
    changeSound();
  });
  $('bell-volume').addEventListener('input', event => {
    state.settings.volume = Number(event.target.value);
    presetVolumes.set(state.settings.frequency, state.settings.volume);
    put('volume-output', Math.round(state.settings.volume * 100) + '%');
    audio.bellVolume = state.settings.bell ? state.settings.volume : 0;
  });
  $('bell-volume').addEventListener('change', () => save());
  $('test-bell').addEventListener('click', () => {
    clearPreview();
    if (state.settings.volume <= 0) { put('timer-message', 'Bell volume is at zero. Raise it to hear a test.'); return; }
    if (testAudio.start({ frequency: 0, bellVolume: state.settings.volume })) {
      testAudio.preview();
      put('timer-message', 'Playing the inhale and exhale bells. Adjust the volume to suit your surroundings.');
      previewTimer = window.setTimeout(() => { previewTimer = null; testAudio.stop(); }, 4500);
    } else put('timer-message', 'Sound could not start. The visual practice remains available.');
  });
  $('palace-select').addEventListener('change', event => {
    state.activePalaceId = event.target.value; stopIndex = 0; memoryRevealed = false;
    $('notes-panel').open = false; renderPalace(); renderStep(false); save();
  });
  $('place-kind').addEventListener('change', event => { currentPalace().kind = event.target.value; put('route-description', currentRoute().description); renderStep(false); save(); });
  $('new-palace').addEventListener('click', () => {
    if (state.palaces.length >= C.LIMITS.palaces) return;
    const kind = currentPalace().kind;
    const palace = C.createPalace(kind, (kind === 'imagined' ? 'Imagined palace ' : kind === 'extend' ? 'Extended place ' : 'My place ') + (state.palaces.length + 1));
    state.palaces.push(palace); state.activePalaceId = palace.id; stopIndex = 0; memoryRevealed = false;
    chooseMode('build'); renderPalace();
    $('palace-name').closest('details').open = true;
    $('palace-name').focus(); $('palace-name').select(); save();
  });
  $('palace-stops').addEventListener('click', event => {
    const button = event.target.closest('[data-stop]');
    if (!button) return;
    stopIndex = Number(button.dataset.stop); memoryRevealed = false; $('notes-panel').open = false;
    renderStops(); renderMemory(); renderStep(false);
  });
  $('reveal-reminder').addEventListener('click', () => { memoryRevealed = !memoryRevealed; renderMemory(); });
  for (const key of ['cue', 'event', 'meaning', 'action']) $('note-' + key).addEventListener('input', event => {
    currentStop()[key] = event.target.value;
    renderStops(); renderRevealedMemory(); save();
  });
  $('clear-reminder').addEventListener('click', () => {
    if (!hasNote(currentStop()) || !window.confirm('Clear the written reminder at this stop? The location stays in your route.')) return;
    for (const key of ['cue', 'event', 'meaning', 'action']) currentStop()[key] = '';
    renderStops(); renderMemory(); save();
  });
  $('palace-name').addEventListener('input', event => {
    currentPalace().name = event.target.value.trim() || 'Untitled palace';
    renderPalaceList(); save();
  });
  $('stop-editors').addEventListener('input', event => {
    if (!event.target.matches('[data-stop-name]')) return;
    const index = Number(event.target.dataset.stopName);
    currentPalace().stops[index].name = event.target.value.trim() || 'Stop ' + (index + 1);
    renderStops();
    if (currentStep().id === 'encode') put('step-prompt', 'Place a reminder at ' + currentStop().name + '.');
    save();
  });
  $('stop-editors').addEventListener('click', event => {
    const button = event.target.closest('[data-remove-stop]');
    if (!button || currentPalace().stops.length === 1) return;
    const index = Number(button.dataset.removeStop);
    if (hasNote(currentPalace().stops[index]) && !window.confirm('Remove this stop and its written reminder?')) return;
    const activeId = currentStop().id;
    currentPalace().stops.splice(index, 1);
    stopIndex = Math.max(0, currentPalace().stops.findIndex(stop => stop.id === activeId));
    memoryRevealed = false; renderPalace(); renderStep(false); save();
  });
  $('add-stop').addEventListener('click', () => {
    if (currentPalace().stops.length >= C.LIMITS.stops) return;
    currentPalace().stops.push(C.createStop('Stop ' + (currentPalace().stops.length + 1)));
    renderStops(); renderRouteEditors(); save();
    const input = $('stop-name-' + (currentPalace().stops.length - 1)); input.focus(); input.select();
  });
  $('delete-palace').addEventListener('click', () => {
    if (!window.confirm('Remove “' + currentPalace().name + '” and its reminders? Download a backup first if you want to keep it.')) return;
    state.palaces = state.palaces.filter(palace => palace.id !== state.activePalaceId);
    if (!state.palaces.length) state.palaces.push(C.createPalace());
    state.activePalaceId = state.palaces[0].id; stopIndex = 0; memoryRevealed = false;
    renderPalace(); renderStep(false); save();
  });
  $('practice-again').addEventListener('click', () => { counted = false; moveStep(0); $('practice').scrollIntoView({ block: 'start', behavior: 'smooth' }); });
  $('recall-next').addEventListener('click', () => { chooseMode('recall'); $('practice').scrollIntoView({ block: 'start', behavior: 'smooth' }); });
  $('export-notes').addEventListener('click', downloadBackup);
  $('import-notes').addEventListener('click', () => $('import-file').click());
  $('import-file').addEventListener('change', event => restoreBackup(event.target.files[0]));
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) return;
    clearPreview(); audio.stop();
    if (isRunning()) {
      clock.pause(); stopTicker();
      put('timer-message', 'Paused while this page was out of view. Resume when you are ready.');
    }
  });
  window.addEventListener('pagehide', () => { stopTicker(); clearPreview(); audio.destroy(); testAudio.destroy(); });
  window.addEventListener('storage', event => {
    if (event.key !== C.STORAGE_KEY || event.storageArea !== storage) return;
    savingBlocked = true;
    $('save-status').classList.add('storage-error');
    put('save-status', 'Another tab changed the saved notes. Download this copy if needed, then reload to use the latest saved version. This tab will not overwrite it.');
  });
})();
