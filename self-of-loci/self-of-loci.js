(function () {
  'use strict';

  const C = window.SelfLociCore;
  const L = window.SelfLociLearning;
  const CUR = window.SelfLociCurriculum;
  const EX = window.FormExercises;
  const VOICE = window.SelfLociVoice;
  const CRYPTO = window.SelfLociCrypto;

  if (!C || !L || !CUR || !EX) return;

  const $ = id => document.getElementById(id);

  let hadStoredCore = false;
  try {
    hadStoredCore = Boolean(window.localStorage && window.localStorage.getItem(C.STORAGE_KEY));
  } catch (_) {
    hadStoredCore = false;
  }

  const readResult = C.readState(window.localStorage);
  let state = readResult && readResult.state ? readResult.state : C.createState();
  let practice = L.readPractice(window.localStorage, state);

  function buildPalaceFromPreset(preset) {
    const palace = C.createPalace(preset.kind, preset.name);
    palace.stops = preset.stops.map((s, idx) => {
      const stop = C.createStop(s.name || `Landmark ${idx + 1}`);
      stop.cue = s.cue || '';
      stop.event = s.event || '';
      stop.meaning = s.meaning || '';
      stop.action = s.action || '';
      return stop;
    });
    return palace;
  }

  function applyPresetMeta(palace, preset) {
    const pMeta = L.ensurePalaceMeta(practice, palace.id);
    pMeta.purpose = preset.purpose || '';
    pMeta.doorSymbol = preset.doorSymbol || '';
    pMeta.stageTag = preset.stageTag || '';
    const areaDefault = preset.stageTag === 'cbt' ? 'cbt' : '';
    if (areaDefault) {
      palace.stops.forEach(stop => {
        if (L.hasStopContent(stop)) {
          const sMeta = L.ensureStopMeta(practice, stop.id);
          sMeta.identityArea = areaDefault;
          sMeta.kind = 'procedure';
        }
      });
    }
  }

  // First-time visitor: seed open, place-agnostic 5-landmark palace + 10m 5s/5s auto-advancing breath metronome
  if (!hadStoredCore) {
    const starter = CUR.PALACE_PRESETS.find(p => p.id === 'open-palace') || CUR.PALACE_PRESETS[0];
    if (starter) {
      const palace = buildPalaceFromPreset(starter);
      state.palaces = [palace];
      state.activePalaceId = palace.id;
      state.settings.minutes = 10;
      state.settings.rhythm = 'paced';
      state.settings.inhale = 5;
      state.settings.exhale = 5;
      state.settings.mode = 'build';
      state.settings.ambient = false;
      state.settings.frequency = 10;
      state.settings.volume = 0.85;
      practice = L.createPracticeState();
      practice.preferences.masteryStage = 'A';
      applyPresetMeta(palace, starter);
      C.writeState(window.localStorage, state);
      L.writePractice(window.localStorage, practice);
    }
  }

  const audio = new EX.ExerciseAudio({
    frequency: state.settings.frequency || 10,
    bellVolume: state.settings.volume ?? 0.85,
    ambientVolume: practice.preferences.ambientVolume
  });
  const voice = VOICE ? new VOICE.VoiceGuide({
    mode: practice.preferences.voice,
    rate: practice.preferences.voiceRate,
    voiceName: practice.preferences.voiceName,
    onStatus(info) {
      const note = $('voice-status-note');
      if (note && info && info.message) note.textContent = info.message;
    }
  }) : null;

  // Session runtime state (1-to-1 exact breath progression + automatic stage-to-stage continuation)
  let clock = null;
  let rafId = 0;
  let course = [];
  let breathOffset = 0;
  let held = false;
  let exactStageMode = false; // default: 10-min continuous flow that automatically advances A -> B -> C -> D -> E -> Recall -> CBT -> Vipassana
  let autoContinueStages = true;
  let selectedStopId = '';
  let revealed = false;
  let routeCheck = null;
  let lastBreathPhaseIndex = -1;
  let lastBreathCycleIndex = -1;
  let lastStepIndex = -1;
  let bellTimer = 0;

  function activePalace() {
    let found = state.palaces.find(p => p.id === state.activePalaceId);
    if (!found) {
      found = state.palaces[0];
      if (!found) {
        found = C.createPalace('imagined', 'My First Palace');
        state.palaces.push(found);
      }
      state.activePalaceId = found.id;
    }
    return found;
  }

  function activeStop() {
    const palace = activePalace();
    let stop = palace.stops.find(s => s.id === selectedStopId);
    if (!stop) {
      stop = palace.stops[0];
      if (!stop) {
        stop = C.createStop('Landmark 1');
        palace.stops.push(stop);
      }
      selectedStopId = stop.id;
    }
    return stop;
  }

  function saveAll() {
    const r1 = C.writeState(window.localStorage, state);
    const r2 = L.writePractice(window.localStorage, practice);
    const status = $('storage-status');
    if (status) {
      if (!r1.ok) status.textContent = r1.error;
      else if (!r2.ok) status.textContent = r2.error;
      else status.textContent = 'Saved privately in this browser’s local storage only.';
    }
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function formatShortDate(iso) {
    if (!iso) return '';
    try {
      const d = new Date(iso);
      if (Number.isNaN(d.getTime())) return '';
      return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
    } catch (_) {
      return '';
    }
  }

  function isOwnPace() {
    return state.settings.rhythm === 'own';
  }

  function currentStageLabel() {
    if (state.settings.mode === 'build') {
      const s = CUR.STAGES.find(item => item.id === practice.preferences.masteryStage) || CUR.STAGES[0];
      return s.code;
    }
    const m = CUR.MODES.find(item => item.id === state.settings.mode) || CUR.MODES[0];
    return m.label;
  }

  function rebuildCourse(resetBreath) {
    course = CUR.getCourse({
      mode: state.settings.mode,
      stage: practice.preferences.masteryStage
    });
    if (resetBreath) {
      breathOffset = 0;
      lastStepIndex = -1;
    }
  }

  function currentFrame() {
    if (!course.length) rebuildCourse(true);
    return CUR.resolveBreathFrame(course, breathOffset, practice.preferences.cuePace || 1);
  }

  function prefetchUpcomingCues(lookaheadBreaths) {
    if (!voice || practice.preferences.voice === 'off') return;
    const count = Math.max(1, lookaheadBreaths || 4);
    const pace = practice.preferences.cuePace || 1;
    const items = [];
    let simMode = state.settings.mode;
    let simStage = practice.preferences.masteryStage;
    let simCourse = course.length ? course : CUR.getCourse({ mode: simMode, stage: simStage });
    let simOffset = breathOffset;

    for (let i = 0; i < count; i++) {
      let f = CUR.resolveBreathFrame(simCourse, simOffset, pace);
      if (f && f.done && autoContinueStages && !exactStageMode) {
        const next = CUR.nextStageInPath(simMode, simStage);
        if (next) {
          simMode = next.mode;
          simStage = next.stage;
          simCourse = CUR.getCourse({ mode: simMode, stage: simStage });
          simOffset = 0;
          f = CUR.resolveBreathFrame(simCourse, simOffset, pace);
        } else {
          break;
        }
      }
      if (!f || !f.cue) break;
      if (practice.preferences.voice === 'all') {
        items.push({ text: f.cue.inhale, phase: 'inhale' });
        items.push({ text: f.cue.exhale, phase: 'exhale' });
      } else if (practice.preferences.voice === 'stages' && f.cueIndexInStep === 0) {
        items.push({ text: `${f.step.title}. ${f.cue.inhale}`, phase: 'inhale' });
      }
      simOffset += pace;
    }
    if (items.length) voice.prefetch(items);
  }

  function sessionDurationSeconds() {
    const frame = currentFrame();
    const inh = isOwnPace() ? 5 : (state.settings.inhale || 5);
    const exh = isOwnPace() ? 5 : (state.settings.exhale || 5);
    const cycleSec = inh + exh;
    if (exactStageMode && frame) {
      return Math.max(cycleSec, frame.totalBreaths * cycleSec);
    }
    return Math.max(60, (state.settings.minutes || 10) * 60);
  }

  // ---- Native Dialog Helpers ----

  function confirmDialog(title, message, okLabel) {
    return new Promise(resolve => {
      const dialog = $('confirm-dialog');
      if (!dialog || typeof dialog.showModal !== 'function') {
        resolve(true);
        return;
      }
      $('confirm-dialog-title').textContent = title;
      $('confirm-dialog-message').textContent = message;
      $('confirm-dialog-ok').textContent = okLabel || 'Confirm';

      const cleanup = result => {
        $('confirm-dialog-ok').removeEventListener('click', onOk);
        $('confirm-dialog-cancel').removeEventListener('click', onCancel);
        dialog.removeEventListener('cancel', onCancel);
        if (dialog.open) dialog.close();
        resolve(result);
      };
      const onOk = () => cleanup(true);
      const onCancel = e => {
        if (e && e.preventDefault) e.preventDefault();
        cleanup(false);
      };
      $('confirm-dialog-ok').addEventListener('click', onOk);
      $('confirm-dialog-cancel').addEventListener('click', onCancel);
      dialog.addEventListener('cancel', onCancel);
      dialog.showModal();
    });
  }

  function passphraseDialog(title, message, requireConfirm) {
    return new Promise(resolve => {
      const dialog = $('crypto-dialog');
      if (!dialog || typeof dialog.showModal !== 'function') {
        resolve(null);
        return;
      }
      const passInput = $('crypto-passphrase');
      const confirmWrap = $('crypto-confirm-wrap');
      const confirmInput = $('crypto-passphrase-confirm');
      const errEl = $('crypto-dialog-error');
      $('crypto-dialog-title').textContent = title;
      $('crypto-dialog-message').textContent = message;
      passInput.value = '';
      confirmInput.value = '';
      errEl.textContent = '';
      confirmWrap.hidden = !requireConfirm;

      const cleanup = result => {
        $('crypto-dialog-ok').removeEventListener('click', onOk);
        $('crypto-dialog-cancel').removeEventListener('click', onCancel);
        dialog.removeEventListener('cancel', onCancel);
        if (dialog.open) dialog.close();
        resolve(result);
      };
      const onOk = () => {
        const p = passInput.value;
        if (!p || p.length < 6) {
          errEl.textContent = 'Enter a passphrase of at least 6 characters.';
          passInput.focus();
          return;
        }
        if (requireConfirm && p !== confirmInput.value) {
          errEl.textContent = 'Passphrases do not match.';
          confirmInput.focus();
          return;
        }
        cleanup(p);
      };
      const onCancel = e => {
        if (e && e.preventDefault) e.preventDefault();
        cleanup(null);
      };
      $('crypto-dialog-ok').addEventListener('click', onOk);
      $('crypto-dialog-cancel').addEventListener('click', onCancel);
      dialog.addEventListener('cancel', onCancel);
      dialog.showModal();
      passInput.focus();
    });
  }

  // ---- Primary Metronome & Single Large Cue Above Circle ----

  function isPalaceCbt(palace) {
    const pMeta = L.ensurePalaceMeta(practice, palace.id);
    return pMeta.stageTag === 'cbt' || /cbt/i.test(palace.name || '');
  }

  function resolveCueStopIndex(frame) {
    const palace = activePalace();
    const cue = frame && frame.cue;
    if (!cue || cue.stop === undefined || cue.stop === null) return -1;
    if (cue.stop === 'target') {
      const idx = palace.stops.findIndex(s => s.id === activeStop().id);
      return idx >= 0 ? idx : 0;
    }
    if (typeof cue.stop === 'number' && cue.stop >= 0 && cue.stop < palace.stops.length) {
      return cue.stop;
    }
    return -1;
  }

  function renderPrimaryCue(snap) {
    const frame = currentFrame();
    if (!frame) return;
    const cue = frame.cue;
    const stageLabel = currentStageLabel();
    const running = snap && snap.status === 'running';
    const phase = snap && snap.breathPhase;

    const metaEl = $('live-stage-meta');
    const headlineEl = $('live-cue-headline');

    if (running && !isOwnPace()) {
      const breathText = cue.breathOf8
        ? `Breath ${cue.breathOf8} of 8`
        : `Breath ${frame.breathNumber} of ${frame.totalBreaths}`;
      metaEl.textContent = `${stageLabel} · ${frame.step.title} · ${breathText}`;
      headlineEl.textContent = phase === 'exhale' ? cue.exhale : cue.inhale;
    } else if (running && isOwnPace()) {
      metaEl.textContent = `${stageLabel} · Breath ${frame.breathNumber} of ${frame.totalBreaths}`;
      headlineEl.textContent = cue.inhale;
    } else {
      metaEl.textContent = `${stageLabel} · Breath ${frame.breathNumber} of ${frame.totalBreaths} · Press Start`;
      headlineEl.textContent = cue.inhale;
    }
  }

  function updateOrbVisual(snap) {
    const orb = $('breath-orb');
    const label = $('orb-label');
    const detail = $('orb-detail');
    const timeEl = $('session-time');
    const status = $('session-status');
    const progress = $('session-progress');
    const toggleBtn = $('timer-toggle');

    const inh = state.settings.inhale || 5;
    const exh = state.settings.exhale || 5;
    const totalSec = sessionDurationSeconds();

    if (!snap || snap.status === 'idle' || snap.status === 'ended') {
      timeEl.textContent = C.formatTime(totalSec);
      progress.value = 0;
      orb.dataset.phase = 'idle';
      orb.style.setProperty('--breath-scale', '0.78');
      orb.style.setProperty('--breath-duration', '0.45s');
      label.textContent = 'Begin';
      detail.textContent = isOwnPace() ? 'Natural breath' : `${inh}s in · ${exh}s out`;
      status.textContent = isOwnPace() ? 'Ready · Natural' : `Ready · ${inh}s / ${exh}s`;
      toggleBtn.textContent = 'Start';
      return;
    }

    const rem = Math.max(0, Math.ceil(snap.remainingSeconds || 0));
    timeEl.textContent = C.formatTime(rem);
    const pct = snap.duration > 0 ? Math.min(100, Math.max(0, ((snap.duration - snap.remainingSeconds) / snap.duration) * 100)) : 0;
    progress.value = pct;

    if (snap.status === 'paused') {
      orb.dataset.phase = 'paused';
      label.textContent = 'Paused';
      detail.textContent = C.formatTime(rem);
      status.textContent = 'Paused';
      toggleBtn.textContent = 'Resume';
      return;
    }

    if (snap.status === 'completed') {
      orb.dataset.phase = 'completed';
      orb.style.setProperty('--breath-scale', '0.82');
      orb.style.setProperty('--breath-duration', '0.6s');
      label.textContent = 'Done';
      detail.textContent = '0:00';
      status.textContent = 'Complete';
      toggleBtn.textContent = 'Start';
      return;
    }

    toggleBtn.textContent = 'Pause';
    if (isOwnPace()) {
      orb.dataset.phase = 'own';
      orb.style.setProperty('--breath-scale', '0.88');
      orb.style.setProperty('--breath-duration', '1.2s');
      label.textContent = 'Breathe';
      detail.textContent = 'Tap Next when ready';
      status.textContent = 'Natural pace';
      return;
    }

    const inhaling = snap.breathPhase === 'inhale';
    const secLeft = Math.max(1, Math.ceil(snap.breathRemaining || 0));
    orb.dataset.phase = inhaling ? 'inhale' : 'exhale';
    orb.style.setProperty('--breath-scale', inhaling ? '1' : '0.68');
    orb.style.setProperty('--breath-duration', `${inhaling ? inh : exh}s`);
    label.textContent = inhaling ? 'Inhale' : 'Exhale';
    detail.textContent = `${secLeft}s`;
    status.textContent = `${inhaling ? 'Inhale' : 'Exhale'} · ${inh}s / ${exh}s`;
  }

  // ---- Drawer: Mode Bar, Stage Bar, Detailed Guide, Live Route ----

  function renderModeAndStageBar() {
    const modeId = state.settings.mode;
    const modeDef = CUR.MODES.find(m => m.id === modeId) || CUR.MODES[0];

    document.querySelectorAll('#practice-modes button[data-mode]').forEach(btn => {
      btn.setAttribute('aria-selected', btn.dataset.mode === modeId ? 'true' : 'false');
    });

    const stageWrap = $('stage-bar-wrap');
    const modeDesc = $('mode-description');
    if (modeId === 'build') {
      if (stageWrap) stageWrap.hidden = false;
      if (modeDesc) modeDesc.hidden = true;
      const stageId = practice.preferences.masteryStage || 'A';
      const stageDef = CUR.STAGES.find(s => s.id === stageId) || CUR.STAGES[0];
      document.querySelectorAll('#stage-bar button[data-stage]').forEach(btn => {
        btn.setAttribute('aria-selected', btn.dataset.stage === stageId ? 'true' : 'false');
      });
      if ($('stage-summary')) {
        $('stage-summary').textContent = `${stageDef.code} — ${stageDef.summary}`;
      }
    } else {
      if (stageWrap) stageWrap.hidden = true;
      if (modeDesc) {
        modeDesc.hidden = false;
        modeDesc.textContent = modeDef.description;
      }
    }
  }

  function renderDrawerGuide(snap) {
    const frame = currentFrame();
    if (!frame) return;
    const step = frame.step;
    const cue = frame.cue;
    const palace = activePalace();
    const modeId = state.settings.mode;
    const stopIdx = resolveCueStopIndex(frame);
    const concealed = Boolean(cue && cue.concealStops);

    const banner = $('active-location-banner');
    const kicker = $('location-banner-kicker');
    const bannerName = $('location-banner-name');
    const openCbtBtn = $('open-cbt-palace');

    if (banner) {
      banner.dataset.mode = modeId;
      banner.dataset.concealed = concealed ? 'true' : 'false';
    }
    if (openCbtBtn) {
      openCbtBtn.hidden = !(modeId === 'reflect' && !isPalaceCbt(palace));
    }

    if (modeId === 'observe') {
      kicker.textContent = 'Vipassana interval';
      bannerName.textContent = 'Imagery released · Direct bodily awareness';
    } else if (concealed) {
      kicker.textContent = 'Recall from memory';
      bannerName.textContent = stopIdx >= 0
        ? `Landmark ${stopIdx + 1} of ${palace.stops.length} · Recall unaided`
        : 'All labels hidden · Recall unaided';
    } else if (stopIdx >= 0 && palace.stops[stopIdx]) {
      kicker.textContent = `Saved landmark ${stopIdx + 1} of ${palace.stops.length}`;
      bannerName.textContent = palace.stops[stopIdx].name;
    } else {
      kicker.textContent = `Active palace · ${palace.stops.length} landmarks`;
      bannerName.textContent = palace.name;
    }

    const eightBar = $('eight-breath-bar');
    const hasEightBreath = Boolean(cue && cue.breathOf8);
    if (eightBar) {
      eightBar.hidden = !hasEightBreath;
      if (hasEightBreath) {
        $('breath-of-eight-badge').textContent = `Breath ${cue.breathOf8} of 8`;
        const order = ['locate', 'feel', 'bind', 'retrieve'];
        const activePos = order.indexOf(cue.phase);
        eightBar.querySelectorAll('li[data-phase]').forEach(li => {
          const pIdx = order.indexOf(li.dataset.phase);
          if (pIdx === activePos) li.dataset.state = 'active';
          else if (pIdx < activePos) li.dataset.state = 'done';
          else li.dataset.state = 'pending';
        });
      }
    }

    $('step-number').textContent = `Part ${frame.stepIndex + 1} of ${frame.totalSteps}`;
    $('guide-progress').textContent = `Breath ${frame.breathNumber} of ${frame.totalBreaths}`;
    $('step-title').textContent = step.title;
    $('step-prompt').textContent = step.prompt;
    $('step-detail').textContent = step.detail || '';

    const running = snap && snap.status === 'running';
    const phase = snap && snap.breathPhase;
    if (running && !isOwnPace() && phase === 'inhale') {
      $('cue-label').textContent = 'Inhale';
      $('step-cue').textContent = cue.inhale;
    } else if (running && !isOwnPace() && phase === 'exhale') {
      $('cue-label').textContent = 'Exhale';
      $('step-cue').textContent = cue.exhale;
    } else {
      $('cue-label').textContent = 'Inhale → Exhale';
      $('step-cue').textContent = `In: ${cue.inhale}  Out: ${cue.exhale}`;
    }

    const exBox = $('step-example-box');
    const exText = $('step-example');
    if (step.example) {
      exBox.hidden = false;
      exText.textContent = step.example;
    } else {
      exBox.hidden = true;
    }

    const dots = $('step-dots');
    if (dots.childElementCount !== frame.totalSteps) {
      dots.innerHTML = '';
      for (let i = 0; i < frame.totalSteps; i++) {
        const b = document.createElement('button');
        b.type = 'button';
        b.setAttribute('aria-label', `Jump to part ${i + 1}: ${course[i].title}`);
        b.addEventListener('click', () => {
          const slots = CUR.flattenCourse(course);
          const first = slots.find(s => s.stepIndex === i);
          if (first) {
            breathOffset = first.globalIndex * (practice.preferences.cuePace || 1);
            renderAllGuide(clock ? clock.snapshot() : null);
          }
        });
        dots.appendChild(b);
      }
    }
    Array.from(dots.children).forEach((b, i) => {
      b.setAttribute('aria-current', i === frame.stepIndex ? 'step' : 'false');
    });

    const holdBtn = $('guide-hold');
    holdBtn.setAttribute('aria-pressed', held ? 'true' : 'false');
    holdBtn.textContent = held ? 'Resume auto-advance' : 'Hold this breath';

    $('step-prev').disabled = breathOffset <= 0;
    $('step-next').disabled = frame.breathNumber >= frame.totalBreaths;
    $('guide-status').textContent = held
      ? 'Paused on this instruction. Click Resume auto-advance when ready.'
      : `Automatically advances every ${practice.preferences.cuePace || 1} breath${(practice.preferences.cuePace || 1) > 1 ? 's' : ''}.`;

    renderLiveRouteStrip(stopIdx, concealed);
  }

  function renderAllGuide(snap) {
    renderPrimaryCue(snap);
    renderDrawerGuide(snap);
  }

  function renderLiveRouteStrip(activeIdx, concealed) {
    const palace = activePalace();
    const targetStop = activeStop();
    const kindLabel = palace.kind === 'extend' ? 'Extended into imagination' : palace.kind === 'imagined' ? 'Imaginary palace' : 'Familiar place';
    $('live-route-title').textContent = `${palace.name} · ${kindLabel} (${palace.stops.length} landmarks)`;

    const strip = $('live-route-strip');
    strip.innerHTML = '';
    palace.stops.forEach((stop, i) => {
      const li = document.createElement('li');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'live-route-stop';
      btn.dataset.active = i === activeIdx ? 'true' : 'false';
      btn.dataset.target = stop.id === targetStop.id ? 'true' : 'false';
      const label = concealed ? `Landmark ${i + 1} (hidden)` : stop.name;
      const dot = L.hasStopContent(stop) ? '<span class="stop-dot" title="Encoded"></span>' : '';
      btn.innerHTML = `<span class="stop-idx">${i + 1}</span><span>${escapeHtml(label)}</span>${dot}`;
      btn.addEventListener('click', () => {
        selectedStopId = stop.id;
        revealed = false;
        rebuildCourse(false);
        renderAllGuide(clock ? clock.snapshot() : null);
        renderPalace();
      });
      li.appendChild(btn);
      strip.appendChild(li);
    });
  }

  // ---- Automatic Exact Breath-Synced Clock Loop ----

  function pulseBellIcon() {
    const btn = $('quick-bell');
    if (!btn) return;
    btn.classList.remove('is-ringing');
    void btn.offsetWidth;
    btn.classList.add('is-ringing');
    clearTimeout(bellTimer);
    bellTimer = setTimeout(() => btn.classList.remove('is-ringing'), 650);
  }

  function advanceToNextStageAutomatically() {
    const next = CUR.nextStageInPath(state.settings.mode, practice.preferences.masteryStage);
    if (!next) return false;
    state.settings.mode = next.mode;
    practice.preferences.masteryStage = next.stage;
    saveAll();
    renderModeAndStageBar();
    rebuildCourse(true);
    if (practice.preferences.stageChime && state.settings.bell) {
      audio.transition();
    }
    prefetchUpcomingCues(4);
    return true;
  }

  function onClockTick(snap) {
    if (!snap) return;

    if (snap.status === 'running' && !isOwnPace()) {
      const phaseChanged = snap.breathPhaseIndex !== lastBreathPhaseIndex;
      const cycleAdvanced = lastBreathCycleIndex !== -1 && snap.breathCycleIndex > lastBreathCycleIndex;
      let justChangedStage = false;

      if (cycleAdvanced && !held) {
        breathOffset += (snap.breathCycleIndex - lastBreathCycleIndex);
        const frame = currentFrame();
        if (frame && frame.done) {
          if (autoContinueStages && !exactStageMode) {
            if (advanceToNextStageAutomatically()) {
              justChangedStage = true;
            } else {
              breathOffset = 0; // loop gently if full path completes with time left
            }
          }
        }
      }

      if (phaseChanged) {
        lastBreathPhaseIndex = snap.breathPhaseIndex;
        lastBreathCycleIndex = snap.breathCycleIndex;

        if (state.settings.bell) {
          audio.cue(snap.breathPhase === 'inhale', true);
          pulseBellIcon();
        }

        const frame = currentFrame();
        if (frame) {
          const stepChanged = !justChangedStage && lastStepIndex !== -1 && frame.stepIndex !== lastStepIndex;
          if (stepChanged && practice.preferences.stageChime && state.settings.bell) {
            audio.transition();
          }

          if (voice && practice.preferences.voice === 'all') {
            const phase = snap.breathPhase === 'exhale' ? 'exhale' : 'inhale';
            const spoken = phase === 'exhale' ? frame.cue.exhale : frame.cue.inhale;
            voice.announceCue(spoken, phase);
            if (phase === 'inhale') prefetchUpcomingCues(4);
          } else if (voice && practice.preferences.voice === 'stages') {
            if (justChangedStage || stepChanged || lastStepIndex === -1) {
              voice.announceStage(frame.step.title, frame.cue.inhale);
              prefetchUpcomingCues(4);
            }
          }
          lastStepIndex = frame.stepIndex;
        }

        renderAllGuide(snap);
      }
    }

    updateOrbVisual(snap);
  }

  function onSessionComplete() {
    cancelAnimationFrame(rafId);
    rafId = 0;
    audio.complete();
    audio.stop();
    if (voice) {
      if (practice.preferences.voice !== 'off') {
        voice.speak('Well done. Return gently to the room.', { phase: 'exhale' });
      } else {
        voice.stop();
      }
    }
    updateOrbVisual(clock ? clock.snapshot() : null);

    const next = CUR.nextStageInPath(state.settings.mode, practice.preferences.masteryStage);
    const comp = $('session-completion');
    if (comp) {
      comp.hidden = false;
      const stageLabel = currentStageLabel();
      $('completion-heading').textContent = `${stageLabel} complete.`;
      $('live-stage-meta').textContent = `${stageLabel} · Complete`;
      $('live-cue-headline').textContent = next ? 'Well done. Ready for the next stage.' : 'Well done. Return gently to the room.';

      const nextBtn = $('completion-next-stage');
      if (next) {
        nextBtn.hidden = false;
        const nextName = next.mode === 'build'
          ? (CUR.STAGES.find(s => s.id === next.stage)?.shortLabel || `Stage ${next.stage}`)
          : (CUR.MODES.find(m => m.id === next.mode)?.label || 'Next stage');
        nextBtn.textContent = `Start ${nextName}`;
        $('completion-copy').textContent = `Next up: ${nextName}. Press Start when ready, or open your palaces to save a note.`;
      } else {
        nextBtn.hidden = true;
        $('completion-copy').textContent = 'You completed the full cycle. Open your palaces to note any memories or insights.';
      }
    }
  }

  function tickLoop() {
    if (!clock) return;
    const snap = clock.snapshot();
    if (snap.status === 'running') {
      clock.tick();
      rafId = requestAnimationFrame(tickLoop);
    }
  }

  function startSession() {
    $('session-completion').hidden = true;
    rebuildCourse(true);
    held = false;
    lastBreathPhaseIndex = -1;
    lastBreathCycleIndex = 0;
    lastStepIndex = -1;

    if (voice && practice.preferences.voice !== 'off') {
      voice.unlock();
      prefetchUpcomingCues(4);
    }

    const duration = sessionDurationSeconds();
    const inh = isOwnPace() ? 5 : (state.settings.inhale || 5);
    const exh = isOwnPace() ? 5 : (state.settings.exhale || 5);

    clock = new EX.ExerciseClock({
      exercise: 'stream',
      duration,
      inhaleSeconds: inh,
      exhaleSeconds: exh,
      onTick: onClockTick,
      onComplete: onSessionComplete
    });

    audio.start({
      frequency: state.settings.ambient ? (state.settings.frequency || 10) : 0,
      bellVolume: state.settings.bell ? (state.settings.volume ?? 0.85) : 0,
      ambientVolume: state.settings.ambient ? practice.preferences.ambientVolume : 0
    });

    clock.start();
    const snap = clock.snapshot();
    onClockTick(snap);
    if (isOwnPace() && voice && practice.preferences.voice !== 'off') {
      const f = currentFrame();
      if (f) voice.speak(f.cue.inhale, { phase: 'inhale' });
    }
    cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(tickLoop);
  }

  function toggleSession() {
    if (!clock) {
      startSession();
      return;
    }
    const snap = clock.snapshot();
    if (snap.status === 'running') {
      clock.pause();
      cancelAnimationFrame(rafId);
      rafId = 0;
      audio.stop();
      if (voice) voice.stop();
      updateOrbVisual(clock.snapshot());
      renderAllGuide(clock.snapshot());
    } else if (snap.status === 'paused') {
      audio.start({
        frequency: state.settings.ambient ? (state.settings.frequency || 10) : 0,
        bellVolume: state.settings.bell ? (state.settings.volume ?? 0.85) : 0,
        ambientVolume: state.settings.ambient ? practice.preferences.ambientVolume : 0
      });
      clock.resume();
      updateOrbVisual(clock.snapshot());
      renderAllGuide(clock.snapshot());
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(tickLoop);
    } else {
      startSession();
    }
  }

  function endSession() {
    cancelAnimationFrame(rafId);
    rafId = 0;
    if (clock) {
      clock.end();
      clock = null;
    }
    audio.stop();
    if (voice) voice.stop();
    held = false;
    lastBreathPhaseIndex = -1;
    lastBreathCycleIndex = -1;
    $('session-completion').hidden = true;
    rebuildCourse(true);
    updateOrbVisual(null);
    renderAllGuide(null);
  }

  // ---- Rhythm & Audio Controls Sync ----

  function currentRhythmPreset() {
    if (state.settings.rhythm === 'own') return 'own';
    const key = `${state.settings.inhale || 5}-${state.settings.exhale || 5}`;
    return ['4-4', '4-6', '5-5', '6-6'].includes(key) ? key : 'custom';
  }

  function syncSettingsUI() {
    $('session-length').value = exactStageMode ? '0' : String(state.settings.minutes || 10);
    const preset = currentRhythmPreset();
    $('breathing-rhythm').value = preset;
    $('inhale-seconds').value = String(state.settings.inhale || 5);
    $('exhale-seconds').value = String(state.settings.exhale || 5);
    const own = state.settings.rhythm === 'own';
    $('inhale-seconds').disabled = own;
    $('exhale-seconds').disabled = own;
    $('cue-pace').value = String(practice.preferences.cuePace || 1);
    $('auto-advance-stages').checked = autoContinueStages;

    $('bell-enabled').checked = Boolean(state.settings.bell);
    $('stage-chime-enabled').checked = Boolean(practice.preferences.stageChime);
    $('ambient-enabled').checked = Boolean(state.settings.ambient);
    $('ambient-frequency').value = String(state.settings.frequency || 10);
    $('bell-volume').value = String(Math.round((state.settings.volume ?? 0.85) * 100));
    $('ambient-volume').value = String(Math.round((practice.preferences.ambientVolume ?? 0.75) * 100));
    $('voice-mode').value = practice.preferences.voice || 'off';
    $('voice-persona').value = practice.preferences.voiceName || 'Kore';
    $('voice-rate').value = String(Math.round((practice.preferences.voiceRate ?? 0.9) * 100));
    $('quick-voice-toggle').checked = (practice.preferences.voice || 'off') !== 'off';

    $('quick-bell').setAttribute('aria-pressed', state.settings.bell ? 'true' : 'false');
    $('quick-bell-label').textContent = state.settings.bell ? 'Bell on' : 'Bell off';

    const inh = state.settings.inhale || 5;
    const exh = state.settings.exhale || 5;
    const pace = practice.preferences.cuePace || 1;
    const autoText = (!exactStageMode && autoContinueStages) ? ' · auto-advances stages' : '';
    $('rhythm-note').textContent = own
      ? 'Natural breath · advance instructions manually in the panel below'
      : `${inh}s in · ${exh}s out · ${pace} breath${pace > 1 ? 's' : ''} per instruction${autoText}`;
  }

  function applyRhythmSettings() {
    const lengthChoice = Number($('session-length').value);
    if (lengthChoice === 0) {
      exactStageMode = true;
    } else {
      exactStageMode = false;
      state.settings.minutes = Math.max(1, Math.min(60, lengthChoice || 10));
    }

    const choice = $('breathing-rhythm').value;
    let inh = Math.max(2, Math.min(12, Math.round(Number($('inhale-seconds').value) || 5)));
    let exh = Math.max(2, Math.min(12, Math.round(Number($('exhale-seconds').value) || 5)));

    if (choice === '4-4') { inh = 4; exh = 4; }
    else if (choice === '4-6') { inh = 4; exh = 6; }
    else if (choice === '5-5') { inh = 5; exh = 5; }
    else if (choice === '6-6') { inh = 6; exh = 6; }

    state.settings.rhythm = choice === 'own' ? 'own' : 'paced';
    state.settings.inhale = inh;
    state.settings.exhale = exh;
    practice.preferences.cuePace = Math.max(1, Math.min(3, Number($('cue-pace').value) || 1));

    saveAll();
    syncSettingsUI();

    if (clock && clock.snapshot().status === 'running') {
      if (!isOwnPace()) clock.setBreathTiming(inh, exh);
      $('timer-message').textContent = 'Rhythm updated smoothly.';
    } else {
      updateOrbVisual(clock ? clock.snapshot() : null);
      $('timer-message').textContent = 'Rhythm saved.';
    }
    renderAllGuide(clock ? clock.snapshot() : null);
  }

  // ---- Palace, Spatial SVG Map, Route Check, 5-Element Card, Entrance Hall ----

  function renderPresetOptions() {
    const sel = $('preset-select');
    if (!sel || sel.options.length > 0) return;
    CUR.PALACE_PRESETS.forEach(p => {
      const opt = document.createElement('option');
      opt.value = p.id;
      opt.textContent = p.label;
      sel.appendChild(opt);
    });
  }

  function renderDueBanner() {
    const due = L.getDueStops(state.palaces, practice, Date.now());
    const banner = $('due-banner');
    if (!due.length) {
      banner.hidden = true;
      return;
    }
    banner.hidden = false;
    $('due-banner-text').textContent = due.length === 1
      ? `1 memory landmark is due for delayed recall: “${due[0].stopName}” in ${due[0].palaceName}.`
      : `${due.length} memory landmarks are due for delayed recall across your palaces.`;
  }

  function renderSpatialMap(palace) {
    const container = $('palace-map');
    const stops = palace.stops;
    const concealed = Boolean(routeCheck);
    const spacing = 148;
    const padX = 76;
    const width = Math.max(460, padX * 2 + Math.max(0, stops.length - 1) * spacing);
    const height = 116;
    const y = 48;

    const edges = [];
    for (let i = 0; i < stops.length - 1; i++) {
      edges.push(`<line x1="${padX + i * spacing + 20}" y1="${y}" x2="${padX + (i + 1) * spacing - 20}" y2="${y}" stroke="#b9b098" stroke-width="1.5" />`);
    }

    const active = activeStop();
    const nodes = stops.map((stop, i) => {
      const cx = padX + i * spacing;
      const isSelected = stop.id === active.id;
      const hasNote = L.hasStopContent(stop);
      const sMeta = L.ensureStopMeta(practice, stop.id);
      const due = hasNote ? L.describeDueState(sMeta.review, Date.now()) : null;
      const fill = isSelected ? '#eef1e8' : hasNote ? '#f1ebd9' : '#fbf8ef';
      const stroke = isSelected ? '#4f5e4d' : due && due.isDue ? '#8c6b32' : '#756a49';
      const rawName = concealed ? `Landmark ${i + 1}` : stop.name;
      const short = rawName.length > 16 ? `${rawName.slice(0, 15)}…` : rawName;
      const areaLabel = sMeta.identityArea ? sMeta.identityArea : '';
      return `
        <g class="map-node" data-stop-id="${escapeHtml(stop.id)}" tabindex="0" role="button" aria-label="Select landmark ${i + 1}: ${escapeHtml(rawName)}">
          ${isSelected ? `<circle cx="${cx}" cy="${y}" r="24" fill="none" stroke="#4f5e4d" stroke-width="1.5" opacity="0.55" />` : ''}
          <circle cx="${cx}" cy="${y}" r="18" fill="${fill}" stroke="${stroke}" stroke-width="${isSelected ? 2 : 1.5}" />
          <text x="${cx}" y="${y + 5}" text-anchor="middle" font-size="13" font-weight="600" fill="#23211a">${i + 1}</text>
          <text x="${cx}" y="${y + 38}" text-anchor="middle" font-size="12" fill="#23211a">${escapeHtml(short)}</text>
          ${areaLabel ? `<text x="${cx}" y="${y + 54}" text-anchor="middle" font-size="10" fill="#6b6454">${escapeHtml(areaLabel)}</text>` : ''}
        </g>
      `;
    });

    container.innerHTML = `<svg viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="Palace spatial route with ${stops.length} landmarks">${edges.join('')}${nodes.join('')}</svg>`;
    container.querySelectorAll('.map-node').forEach(node => {
      const pick = () => {
        selectedStopId = node.dataset.stopId;
        revealed = false;
        rebuildCourse(false);
        renderAllGuide(clock ? clock.snapshot() : null);
        renderPalace();
      };
      node.addEventListener('click', pick);
      node.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          pick();
        }
      });
    });
  }

  function renderRouteCheck(palace) {
    const panel = $('route-check-panel');
    const toggle = $('toggle-route-check');
    if (!routeCheck) {
      panel.hidden = true;
      toggle.setAttribute('aria-pressed', 'false');
      toggle.textContent = 'Test route from memory';
      return;
    }

    panel.hidden = false;
    toggle.setAttribute('aria-pressed', 'true');
    toggle.textContent = 'Close route test';

    const list = $('route-check-list');
    list.innerHTML = '';
    palace.stops.forEach((stop, i) => {
      const li = document.createElement('li');
      const isRevealed = Boolean(routeCheck.revealed[i]);
      const outcome = routeCheck.outcomes[i] || '';
      li.innerHTML = `
        <span class="route-check-name"><strong>${i + 1}.</strong> ${isRevealed ? escapeHtml(stop.name) : '<em>Recall this landmark in your mind first…</em>'}</span>
        <span class="route-check-btns">
          ${!isRevealed ? `<button type="button" class="button button-compact" data-act="reveal">Reveal</button>` : ''}
          <button type="button" class="button button-compact" data-act="recalled" aria-pressed="${outcome === 'recalled'}">Recalled</button>
          <button type="button" class="button button-compact" data-act="peeked" aria-pressed="${outcome === 'peeked'}">Needed peek</button>
        </span>
      `;
      const revBtn = li.querySelector('[data-act="reveal"]');
      if (revBtn) {
        revBtn.addEventListener('click', () => {
          routeCheck = L.revealRouteStop(routeCheck, i);
          renderRouteCheck(palace);
        });
      }
      li.querySelector('[data-act="recalled"]').addEventListener('click', () => {
        routeCheck = L.revealRouteStop(routeCheck, i);
        routeCheck = L.markRouteStop(routeCheck, i, 'recalled');
        renderRouteCheck(palace);
      });
      li.querySelector('[data-act="peeked"]').addEventListener('click', () => {
        routeCheck = L.revealRouteStop(routeCheck, i);
        routeCheck = L.markRouteStop(routeCheck, i, 'peeked');
        renderRouteCheck(palace);
      });
      list.appendChild(li);
    });

    const passed = L.routeCheckPassed(routeCheck);
    $('route-check-status').textContent = passed
      ? 'All landmarks recalled unaided. Click Mark route verified to record this pass.'
      : 'Walk your palace in order, reveal each landmark to verify, and mark whether you recalled it unaided.';
  }

  function renderPalace() {
    const palace = activePalace();
    const stop = activeStop();
    const pMeta = L.ensurePalaceMeta(practice, palace.id);
    const sMeta = L.ensureStopMeta(practice, stop.id);

    const sel = $('palace-select');
    sel.innerHTML = '';
    state.palaces.forEach(p => {
      const opt = document.createElement('option');
      opt.value = p.id;
      opt.textContent = p.name;
      if (p.id === palace.id) opt.selected = true;
      sel.appendChild(opt);
    });

    $('place-kind').value = palace.kind || 'imagined';

    const kindDesc = palace.kind === 'extend'
      ? 'Extended into imagination — bridge smoothly from a familiar place across a threshold into newly imagined space.'
      : palace.kind === 'imagined'
        ? 'Wholly imaginary palace — keep landmarks vivid, high-contrast, and in one clean order.'
        : 'Familiar known place — warm-up route using effortless spatial memory.';
    $('route-description').textContent = pMeta.purpose ? `${pMeta.purpose} (${kindDesc})` : kindDesc;

    const stats = L.getPalaceStats(palace, practice, Date.now());
    const doorText = pMeta.doorSymbol ? ` · Hub emblem: ${pMeta.doorSymbol}` : '';
    $('palace-stats-line').textContent = `${stats.encoded} of ${stats.totalStops} landmarks encoded · ${stats.dueCount} due for recall · ${pMeta.routeChecksPassed || 0} route checks passed${doorText}`;

    renderDueBanner();
    renderSpatialMap(palace);
    renderRouteCheck(palace);

    const stopsEl = $('palace-stops');
    stopsEl.innerHTML = '';
    palace.stops.forEach((st, i) => {
      const stMeta = L.ensureStopMeta(practice, st.id);
      const hasNote = L.hasStopContent(st);
      const due = hasNote ? L.describeDueState(stMeta.review, Date.now()) : null;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'stop-card';
      btn.setAttribute('aria-pressed', st.id === stop.id ? 'true' : 'false');
      const areaBadge = stMeta.identityArea ? ` · ${stMeta.identityArea}` : '';
      const preview = routeCheck
        ? 'Hidden during route test'
        : (st.cue ? st.cue.slice(0, 62) + (st.cue.length > 62 ? '…' : '') : 'Empty landmark — ready to encode');
      const dueText = due ? due.label : '';
      btn.innerHTML = `
        <span class="stop-card-num">Landmark ${i + 1}${escapeHtml(areaBadge)}</span>
        <strong class="stop-card-name">${routeCheck ? `Landmark ${i + 1}` : escapeHtml(st.name)}</strong>
        <span class="stop-card-preview">${escapeHtml(preview)}</span>
        ${dueText ? `<span class="stop-card-due" data-due="${due.isDue ? 'true' : 'false'}">${escapeHtml(dueText)}</span>` : ''}
      `;
      btn.addEventListener('click', () => {
        selectedStopId = st.id;
        revealed = false;
        rebuildCourse(false);
        renderAllGuide(clock ? clock.snapshot() : null);
        renderPalace();
      });
      stopsEl.appendChild(btn);
    });

    const idx = palace.stops.findIndex(s => s.id === stop.id);
    $('current-stop-label').textContent = `Landmark ${idx + 1} · ${stop.name}`;
    const hasCurrentNote = L.hasStopContent(stop);
    const currentDue = hasCurrentNote ? L.describeDueState(sMeta.review, Date.now()) : null;
    $('stop-review-badge').textContent = currentDue
      ? `${currentDue.label}${sMeta.review.streak ? ` · Streak ${sMeta.review.streak}` : ''}`
      : 'No memory card stored yet on this landmark.';

    const revealBtn = $('reveal-reminder');
    revealBtn.hidden = !hasCurrentNote;
    revealBtn.setAttribute('aria-expanded', revealed ? 'true' : 'false');
    revealBtn.textContent = revealed ? 'Hide stored memory' : 'Reveal stored memory';

    const revealBox = $('memory-reveal');
    const assessBox = $('recall-assess');
    if (hasCurrentNote && revealed) {
      revealBox.hidden = false;
      const rows = [];
      if (sMeta.identityArea) rows.push(['Identity area', sMeta.identityArea]);
      if (sMeta.eventDate) rows.push(['When', sMeta.eventDate]);
      if (sMeta.certainty) rows.push(['Certainty', sMeta.certainty]);
      if (stop.cue) rows.push(['1. Vivid symbol', stop.cue]);
      if (stop.event) rows.push(['2. Real event', stop.event]);
      if (sMeta.feelingThen) rows.push(['3. Felt then', sMeta.feelingThen]);
      if (stop.meaning) rows.push(['4. Meaning today', stop.meaning]);
      if (stop.action) rows.push(['5. Next action', stop.action]);
      if (sMeta.uncertaintyNote) rows.push(['Uncertain / open', sMeta.uncertaintyNote]);
      revealBox.innerHTML = `<dl>${rows.map(([k, v]) => `<dt>${escapeHtml(k)}</dt><dd>${escapeHtml(v)}</dd>`).join('')}</dl>`;

      assessBox.hidden = false;
      const dueStops = L.getDueStops(state.palaces, practice, Date.now()).filter(d => d.stopId !== stop.id);
      $('next-due-stop').hidden = dueStops.length === 0;
    } else {
      revealBox.hidden = true;
      assessBox.hidden = true;
    }

    // 5-Element Memory Card inputs
    $('note-area').value = sMeta.identityArea || '';
    $('note-date').value = sMeta.eventDate || '';
    $('note-certainty').value = sMeta.certainty || '';
    $('note-cue').value = stop.cue || '';
    $('note-event').value = stop.event || '';
    $('note-feeling-then').value = sMeta.feelingThen || '';
    $('note-meaning').value = stop.meaning || '';
    $('note-action').value = stop.action || '';
    $('note-uncertainty').value = sMeta.uncertaintyNote || '';

    // Meaning History
    const mHistory = sMeta.meaningHistory || [];
    $('meaning-history-count').textContent = String(mHistory.length);
    const mList = $('meaning-history-list');
    mList.innerHTML = mHistory.length
      ? mHistory.map(entry => `<li><span class="hist-date">${escapeHtml(formatShortDate(entry.recordedAt))}</span><span>${escapeHtml(entry.text)}</span></li>`).join('')
      : '<li class="micro">Archive your current meaning before revising it to track identity growth over time.</li>';

    // Real-World Action Log
    const aLog = sMeta.actionLog || [];
    const aList = $('action-log-list');
    aList.innerHTML = aLog.length
      ? aLog.map(entry => `<li><span class="hist-date">${escapeHtml(formatShortDate(entry.triedAt))} · ${escapeHtml(entry.status)}</span><span>${escapeHtml(entry.outcome || entry.action)}</span></li>`).join('')
      : '<li class="micro">Log what happened when you tried this action in real life.</li>';

    // Route & Landmark Editor
    $('palace-name').value = palace.name || '';
    $('palace-door-symbol').value = pMeta.doorSymbol || '';
    $('palace-purpose').value = pMeta.purpose || '';

    const editors = $('stop-editors');
    editors.innerHTML = '';
    palace.stops.forEach((st, i) => {
      const row = document.createElement('div');
      row.className = 'stop-editor-row';
      row.innerHTML = `
        <span class="stop-editor-num">${i + 1}</span>
        <input type="text" value="${escapeHtml(st.name)}" aria-label="Landmark ${i + 1} name">
        <button type="button" class="button button-compact" data-move="-1" ${i === 0 ? 'disabled' : ''} title="Move earlier">↑</button>
        <button type="button" class="button button-compact" data-move="1" ${i === palace.stops.length - 1 ? 'disabled' : ''} title="Move later">↓</button>
        <button type="button" class="text-button" data-remove="1" ${palace.stops.length <= 2 ? 'disabled' : ''}>Remove</button>
      `;
      const input = row.querySelector('input');
      input.addEventListener('input', () => {
        st.name = input.value.trim() || `Landmark ${i + 1}`;
        saveAll();
        renderSpatialMap(palace);
        renderAllGuide(clock ? clock.snapshot() : null);
      });
      row.querySelectorAll('[data-move]').forEach(btn => {
        btn.addEventListener('click', () => {
          const dir = Number(btn.dataset.move);
          const target = i + dir;
          if (target < 0 || target >= palace.stops.length) return;
          const [moved] = palace.stops.splice(i, 1);
          palace.stops.splice(target, 0, moved);
          saveAll();
          renderPalace();
          renderAllGuide(clock ? clock.snapshot() : null);
        });
      });
      row.querySelector('[data-remove]').addEventListener('click', () => {
        if (palace.stops.length <= 2) return;
        palace.stops.splice(i, 1);
        if (selectedStopId === st.id) selectedStopId = palace.stops[0].id;
        saveAll();
        renderPalace();
        renderAllGuide(clock ? clock.snapshot() : null);
      });
      editors.appendChild(row);
    });

    $('delete-palace').disabled = state.palaces.length <= 1;

    // Persistent Hub (All Palaces Index)
    $('palace-count').textContent = String(state.palaces.length);
    const idxList = $('palace-index-list');
    idxList.innerHTML = '';
    state.palaces.forEach(p => {
      const meta = L.ensurePalaceMeta(practice, p.id);
      const pStats = L.getPalaceStats(p, practice, Date.now());
      const item = document.createElement('button');
      item.type = 'button';
      item.className = 'palace-door-card';
      item.dataset.active = p.id === palace.id ? 'true' : 'false';
      const emblem = meta.doorSymbol || (p.kind === 'imagined' ? 'Star' : p.kind === 'extend' ? 'Arch' : 'Key');
      item.innerHTML = `
        <span class="door-emblem">${escapeHtml(emblem)}</span>
        <strong>${escapeHtml(p.name)}</strong>
        <span class="micro">${pStats.encoded}/${pStats.totalStops} encoded${pStats.dueCount ? ` · ${pStats.dueCount} due` : ''}</span>
      `;
      item.addEventListener('click', () => {
        state.activePalaceId = p.id;
        selectedStopId = p.stops[0] ? p.stops[0].id : '';
        revealed = false;
        routeCheck = null;
        saveAll();
        rebuildCourse(false);
        renderPalace();
        renderAllGuide(clock ? clock.snapshot() : null);
      });
      idxList.appendChild(item);
    });
  }

  // ---- Event Wiring ----

  function setDrawerOpen(open) {
    const drawer = $('extra-studio-drawer');
    const btn = $('toggle-extra-panel');
    if (!drawer || !btn) return;
    drawer.hidden = !open;
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    btn.textContent = open
      ? 'Hide instructions, stages & palaces'
      : 'Show instructions, stages & palaces';
  }

  $('toggle-extra-panel').addEventListener('click', () => {
    const drawer = $('extra-studio-drawer');
    const willOpen = drawer.hidden;
    setDrawerOpen(willOpen);
    if (willOpen) {
      drawer.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  });

  // Primary metronome controls
  $('breath-orb').addEventListener('click', toggleSession);
  $('timer-toggle').addEventListener('click', toggleSession);
  $('timer-end').addEventListener('click', endSession);

  $('quick-bell').addEventListener('click', () => {
    state.settings.bell = !state.settings.bell;
    saveAll();
    syncSettingsUI();
    if (clock && clock.snapshot().status === 'running') {
      audio.bellVolume = state.settings.bell ? (state.settings.volume ?? 0.85) : 0;
    }
  });

  $('quick-voice-toggle').addEventListener('change', () => {
    const enabled = Boolean($('quick-voice-toggle').checked);
    practice.preferences.voice = enabled ? 'all' : 'off';
    if (voice) {
      if (enabled) voice.unlock();
      voice.configure({
        mode: practice.preferences.voice,
        rate: practice.preferences.voiceRate,
        voiceName: practice.preferences.voiceName
      });
    }
    saveAll();
    syncSettingsUI();
    if (enabled) {
      prefetchUpcomingCues(4);
      const snap = clock ? clock.snapshot() : null;
      if (snap && snap.status === 'running') {
        const f = currentFrame();
        if (f && f.cue) {
          const phase = snap.breathPhase === 'exhale' ? 'exhale' : 'inhale';
          voice.announceCue(phase === 'exhale' ? f.cue.exhale : f.cue.inhale, phase);
        }
      }
    }
  });

  // Completion card actions
  $('completion-next-stage').addEventListener('click', () => {
    if (advanceToNextStageAutomatically()) {
      startSession();
    }
  });
  $('completion-restart').addEventListener('click', () => startSession());
  $('completion-notes').addEventListener('click', () => {
    setDrawerOpen(true);
    const panel = $('notes-panel');
    if (panel) panel.open = true;
    const palaceEl = $('palace');
    if (palaceEl) palaceEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  // Mode & Stage tabs inside drawer
  $('practice-modes').addEventListener('click', e => {
    const btn = e.target.closest('button[data-mode]');
    if (!btn) return;
    state.settings.mode = btn.dataset.mode;
    saveAll();
    renderModeAndStageBar();
    rebuildCourse(true);
    if (!clock || clock.snapshot().status !== 'running') {
      updateOrbVisual(null);
    }
    renderAllGuide(clock ? clock.snapshot() : null);
    prefetchUpcomingCues(4);
  });

  $('stage-bar').addEventListener('click', e => {
    const btn = e.target.closest('button[data-stage]');
    if (!btn) return;
    state.settings.mode = 'build';
    practice.preferences.masteryStage = btn.dataset.stage;
    saveAll();
    renderModeAndStageBar();
    rebuildCourse(true);
    if (!clock || clock.snapshot().status !== 'running') {
      updateOrbVisual(null);
    }
    renderAllGuide(clock ? clock.snapshot() : null);
    prefetchUpcomingCues(4);
  });

  $('auto-advance-stages').addEventListener('change', e => {
    autoContinueStages = Boolean(e.target.checked);
    syncSettingsUI();
  });

  $('open-cbt-palace').addEventListener('click', () => {
    let cbt = state.palaces.find(p => isPalaceCbt(p));
    if (!cbt) {
      const preset = CUR.PALACE_PRESETS.find(p => p.id === 'cbt-palace');
      if (preset) {
        cbt = buildPalaceFromPreset(preset);
        state.palaces.push(cbt);
        applyPresetMeta(cbt, preset);
      }
    }
    if (cbt) {
      state.activePalaceId = cbt.id;
      selectedStopId = cbt.stops[0] ? cbt.stops[0].id : '';
      saveAll();
      rebuildCourse(false);
      renderPalace();
      renderAllGuide(clock ? clock.snapshot() : null);
    }
  });

  // Guide breath steppers inside drawer
  $('step-prev').addEventListener('click', () => {
    const pace = practice.preferences.cuePace || 1;
    breathOffset = Math.max(0, breathOffset - pace);
    renderAllGuide(clock ? clock.snapshot() : null);
    if (isOwnPace() && voice && practice.preferences.voice !== 'off') {
      const f = currentFrame();
      if (f && f.cue) voice.speak(f.cue.inhale, { phase: 'inhale' });
    }
  });
  $('step-next').addEventListener('click', () => {
    const frame = currentFrame();
    const pace = practice.preferences.cuePace || 1;
    if (frame && breathOffset + pace < frame.totalBreaths) {
      breathOffset += pace;
      renderAllGuide(clock ? clock.snapshot() : null);
      if (isOwnPace() && voice && practice.preferences.voice !== 'off') {
        const f = currentFrame();
        if (f && f.cue) voice.speak(f.cue.inhale, { phase: 'inhale' });
        prefetchUpcomingCues(4);
      }
    }
  });
  $('guide-hold').addEventListener('click', () => {
    held = !held;
    renderAllGuide(clock ? clock.snapshot() : null);
  });

  // Rhythm & Sound controls
  $('breathing-rhythm').addEventListener('change', () => {
    const v = $('breathing-rhythm').value;
    if (v === '4-4') { $('inhale-seconds').value = '4'; $('exhale-seconds').value = '4'; }
    else if (v === '4-6') { $('inhale-seconds').value = '4'; $('exhale-seconds').value = '6'; }
    else if (v === '5-5') { $('inhale-seconds').value = '5'; $('exhale-seconds').value = '5'; }
    else if (v === '6-6') { $('inhale-seconds').value = '6'; $('exhale-seconds').value = '6'; }
    const own = v === 'own';
    $('inhale-seconds').disabled = own;
    $('exhale-seconds').disabled = own;
  });

  $('apply-rhythm').addEventListener('click', applyRhythmSettings);
  $('session-length').addEventListener('change', applyRhythmSettings);
  $('cue-pace').addEventListener('change', applyRhythmSettings);

  $('bell-enabled').addEventListener('change', () => {
    state.settings.bell = $('bell-enabled').checked;
    saveAll();
    syncSettingsUI();
    if (clock && clock.snapshot().status === 'running') {
      audio.bellVolume = state.settings.bell ? (state.settings.volume ?? 0.85) : 0;
    }
  });

  $('stage-chime-enabled').addEventListener('change', () => {
    practice.preferences.stageChime = $('stage-chime-enabled').checked;
    saveAll();
  });

  $('ambient-enabled').addEventListener('change', () => {
    state.settings.ambient = $('ambient-enabled').checked;
    saveAll();
    if (clock && clock.snapshot().status === 'running') {
      audio.start({
        frequency: state.settings.ambient ? (state.settings.frequency || 10) : 0,
        bellVolume: state.settings.bell ? (state.settings.volume ?? 0.85) : 0,
        ambientVolume: state.settings.ambient ? practice.preferences.ambientVolume : 0
      });
    }
  });

  $('ambient-frequency').addEventListener('change', () => {
    state.settings.frequency = Number($('ambient-frequency').value) || 10;
    saveAll();
    if (clock && clock.snapshot().status === 'running' && state.settings.ambient) {
      audio.start({
        frequency: state.settings.frequency,
        bellVolume: state.settings.bell ? (state.settings.volume ?? 0.85) : 0,
        ambientVolume: practice.preferences.ambientVolume
      });
    }
  });

  $('bell-volume').addEventListener('input', () => {
    state.settings.volume = Math.max(0, Math.min(1.5, Number($('bell-volume').value) / 100));
    audio.bellVolume = state.settings.bell ? state.settings.volume : 0;
    saveAll();
  });

  $('ambient-volume').addEventListener('input', () => {
    practice.preferences.ambientVolume = Math.max(0, Math.min(1.5, Number($('ambient-volume').value) / 100));
    if (typeof audio.setAmbientVolume === 'function') {
      audio.setAmbientVolume(practice.preferences.ambientVolume);
    }
    saveAll();
  });

  $('voice-mode').addEventListener('change', () => {
    practice.preferences.voice = $('voice-mode').value;
    if (voice) {
      if (practice.preferences.voice !== 'off') voice.unlock();
      voice.configure({
        mode: practice.preferences.voice,
        rate: practice.preferences.voiceRate,
        voiceName: practice.preferences.voiceName
      });
    }
    saveAll();
    syncSettingsUI();
    if (practice.preferences.voice !== 'off') prefetchUpcomingCues(4);
  });

  $('voice-persona').addEventListener('change', () => {
    practice.preferences.voiceName = $('voice-persona').value;
    if (voice) {
      voice.configure({
        mode: practice.preferences.voice,
        rate: practice.preferences.voiceRate,
        voiceName: practice.preferences.voiceName
      });
    }
    saveAll();
    if (practice.preferences.voice !== 'off') prefetchUpcomingCues(4);
  });

  $('voice-rate').addEventListener('input', () => {
    practice.preferences.voiceRate = Math.max(0.75, Math.min(1.15, Number($('voice-rate').value) / 100));
    if (voice) {
      voice.configure({
        mode: practice.preferences.voice,
        rate: practice.preferences.voiceRate,
        voiceName: practice.preferences.voiceName
      });
    }
    saveAll();
  });

  $('test-bell').addEventListener('click', () => {
    audio.start({ frequency: 0, bellVolume: state.settings.volume ?? 0.85, ambientVolume: 0 });
    audio.preview();
  });
  $('test-chime').addEventListener('click', () => {
    audio.start({ frequency: 0, bellVolume: state.settings.volume ?? 0.85, ambientVolume: 0 });
    audio.transition();
  });
  $('test-voice').addEventListener('click', () => {
    if (voice) {
      voice.unlock();
      voice.test();
    }
  });

  // Palace & Memory Card actions
  $('palace-select').addEventListener('change', () => {
    state.activePalaceId = $('palace-select').value;
    const p = activePalace();
    selectedStopId = p.stops[0] ? p.stops[0].id : '';
    revealed = false;
    routeCheck = null;
    saveAll();
    rebuildCourse(false);
    renderPalace();
    renderAllGuide(clock ? clock.snapshot() : null);
  });

  $('place-kind').addEventListener('change', () => {
    activePalace().kind = $('place-kind').value;
    saveAll();
    renderPalace();
    renderAllGuide(clock ? clock.snapshot() : null);
  });

  $('create-from-preset').addEventListener('click', () => {
    const id = $('preset-select').value;
    const preset = CUR.PALACE_PRESETS.find(p => p.id === id);
    if (!preset) return;
    const palace = buildPalaceFromPreset(preset);
    state.palaces.push(palace);
    state.activePalaceId = palace.id;
    selectedStopId = palace.stops[0] ? palace.stops[0].id : '';
    revealed = false;
    routeCheck = null;
    applyPresetMeta(palace, preset);
    saveAll();
    rebuildCourse(false);
    renderPalace();
    renderAllGuide(clock ? clock.snapshot() : null);
  });

  $('new-palace').addEventListener('click', () => {
    const kind = $('place-kind').value || 'imagined';
    const palace = C.createPalace(kind, `Palace ${state.palaces.length + 1}`);
    palace.stops = [
      C.createStop('Landmark 1'),
      C.createStop('Landmark 2'),
      C.createStop('Landmark 3'),
      C.createStop('Landmark 4'),
      C.createStop('Landmark 5')
    ];
    state.palaces.push(palace);
    state.activePalaceId = palace.id;
    selectedStopId = palace.stops[0].id;
    revealed = false;
    routeCheck = null;
    saveAll();
    rebuildCourse(false);
    renderPalace();
    renderAllGuide(clock ? clock.snapshot() : null);
  });

  $('toggle-route-check').addEventListener('click', () => {
    const palace = activePalace();
    routeCheck = routeCheck ? null : L.createRouteCheck(palace.stops);
    renderPalace();
  });

  $('route-check-complete').addEventListener('click', () => {
    const palace = activePalace();
    if (!routeCheck) return;
    const pMeta = L.ensurePalaceMeta(practice, palace.id);
    if (L.routeCheckPassed(routeCheck)) {
      pMeta.routeChecksPassed = (pMeta.routeChecksPassed || 0) + 1;
    }
    routeCheck = null;
    saveAll();
    renderPalace();
  });

  $('start-due-review').addEventListener('click', () => {
    const due = L.getDueStops(state.palaces, practice, Date.now());
    if (!due.length) return;
    state.activePalaceId = due[0].palaceId;
    selectedStopId = due[0].stopId;
    revealed = false;
    state.settings.mode = 'recall';
    saveAll();
    renderModeAndStageBar();
    rebuildCourse(true);
    renderPalace();
    renderAllGuide(clock ? clock.snapshot() : null);
  });

  $('reveal-reminder').addEventListener('click', () => {
    revealed = !revealed;
    $('recall-assess-status').textContent = '';
    renderPalace();
  });

  document.querySelectorAll('#recall-assess [data-outcome]').forEach(btn => {
    btn.addEventListener('click', () => {
      const stop = activeStop();
      const sMeta = L.ensureStopMeta(practice, stop.id);
      const updated = L.recordRecallOutcome(sMeta, btn.dataset.outcome, new Date().toISOString());
      practice.stops[stop.id] = updated;
      saveAll();
      const due = L.describeDueState(updated.review, Date.now());
      $('recall-assess-status').textContent = `Logged. ${due.label}.`;
      renderPalace();
    });
  });

  $('next-due-stop').addEventListener('click', () => {
    const stop = activeStop();
    const due = L.getDueStops(state.palaces, practice, Date.now()).filter(d => d.stopId !== stop.id);
    if (!due.length) return;
    state.activePalaceId = due[0].palaceId;
    selectedStopId = due[0].stopId;
    revealed = false;
    saveAll();
    rebuildCourse(false);
    renderPalace();
    renderAllGuide(clock ? clock.snapshot() : null);
  });

  function bindCardInput(id, setter) {
    const el = $(id);
    if (!el) return;
    const handler = () => {
      setter(el.value);
      saveAll();
      renderSpatialMap(activePalace());
      renderDueBanner();
    };
    el.addEventListener('input', handler);
    el.addEventListener('change', handler);
  }

  bindCardInput('note-area', v => { L.ensureStopMeta(practice, activeStop().id).identityArea = v; });
  bindCardInput('note-date', v => { L.ensureStopMeta(practice, activeStop().id).eventDate = v.trim(); });
  bindCardInput('note-certainty', v => { L.ensureStopMeta(practice, activeStop().id).certainty = v; });
  bindCardInput('note-cue', v => { activeStop().cue = v; });
  bindCardInput('note-event', v => { activeStop().event = v; });
  bindCardInput('note-feeling-then', v => { L.ensureStopMeta(practice, activeStop().id).feelingThen = v; });
  bindCardInput('note-meaning', v => { activeStop().meaning = v; });
  bindCardInput('note-action', v => { activeStop().action = v; });
  bindCardInput('note-uncertainty', v => { L.ensureStopMeta(practice, activeStop().id).uncertaintyNote = v; });

  $('save-meaning-revision').addEventListener('click', () => {
    const stop = activeStop();
    const text = (stop.meaning || '').trim();
    if (!text) return;
    const sMeta = L.ensureStopMeta(practice, stop.id);
    practice.stops[stop.id] = L.addMeaningRevision(sMeta, text, new Date().toISOString());
    saveAll();
    renderPalace();
  });

  $('log-action-outcome').addEventListener('click', () => {
    const stop = activeStop();
    const noteEl = $('action-outcome-note');
    const statusEl = $('action-outcome-status');
    const outcome = noteEl.value.trim();
    if (!outcome && !stop.action) return;
    const sMeta = L.ensureStopMeta(practice, stop.id);
    practice.stops[stop.id] = L.addActionOutcome(sMeta, {
      action: stop.action || outcome,
      status: statusEl.value,
      outcome
    }, new Date().toISOString());
    noteEl.value = '';
    saveAll();
    renderPalace();
  });

  $('clear-reminder').addEventListener('click', async () => {
    const ok = await confirmDialog('Clear this landmark’s card?', 'This removes the stored symbol, event, feelings, meaning, and action for this landmark.', 'Clear card');
    if (!ok) return;
    const stop = activeStop();
    stop.cue = '';
    stop.event = '';
    stop.meaning = '';
    stop.action = '';
    const sMeta = L.ensureStopMeta(practice, stop.id);
    sMeta.feelingThen = '';
    sMeta.uncertaintyNote = '';
    sMeta.eventDate = '';
    sMeta.certainty = '';
    revealed = false;
    saveAll();
    renderPalace();
  });

  $('palace-name').addEventListener('input', () => {
    activePalace().name = $('palace-name').value.trim() || 'Untitled palace';
    saveAll();
    renderPalace();
    renderAllGuide(clock ? clock.snapshot() : null);
  });

  $('palace-door-symbol').addEventListener('input', () => {
    L.ensurePalaceMeta(practice, activePalace().id).doorSymbol = $('palace-door-symbol').value.trim();
    saveAll();
    renderPalace();
  });

  $('palace-purpose').addEventListener('input', () => {
    L.ensurePalaceMeta(practice, activePalace().id).purpose = $('palace-purpose').value.trim();
    saveAll();
    renderPalace();
  });

  $('add-stop').addEventListener('click', () => {
    const palace = activePalace();
    const created = C.createStop(`Landmark ${palace.stops.length + 1}`);
    palace.stops.push(created);
    selectedStopId = created.id;
    saveAll();
    renderPalace();
    renderAllGuide(clock ? clock.snapshot() : null);
  });

  $('delete-palace').addEventListener('click', async () => {
    if (state.palaces.length <= 1) return;
    const palace = activePalace();
    const ok = await confirmDialog(`Delete “${palace.name}”?`, 'All landmarks and memory cards inside this palace will be removed from this browser.', 'Delete palace');
    if (!ok) return;
    state.palaces = state.palaces.filter(p => p.id !== palace.id);
    state.activePalaceId = state.palaces[0].id;
    selectedStopId = state.palaces[0].stops[0] ? state.palaces[0].stops[0].id : '';
    revealed = false;
    routeCheck = null;
    saveAll();
    rebuildCourse(false);
    renderPalace();
    renderAllGuide(clock ? clock.snapshot() : null);
  });

  // Plain & Encrypted Backups
  function downloadJson(content, filename) {
    const blob = new Blob([content], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  $('export-palaces').addEventListener('click', () => {
    const payload = C.normalizeState(state);
    payload.practice = practice;
    downloadJson(JSON.stringify(payload, null, 2), `self-of-loci-backup-${new Date().toISOString().slice(0, 10)}.json`);
    $('backup-status').textContent = 'Downloaded JSON backup.';
  });

  $('export-encrypted').addEventListener('click', async () => {
    if (!CRYPTO || !CRYPTO.isSupported()) {
      $('backup-status').textContent = 'Encrypted backup requires Web Crypto in this browser.';
      return;
    }
    const pass = await passphraseDialog('Encrypt backup', 'Choose a passphrase (at least 6 characters). You will need it to restore this file.', true);
    if (!pass) return;
    try {
      const payload = C.normalizeState(state);
      payload.practice = practice;
      const encrypted = await CRYPTO.encryptBackup(JSON.stringify(payload), pass);
      downloadJson(encrypted, `self-of-loci-encrypted-${new Date().toISOString().slice(0, 10)}.json`);
      $('backup-status').textContent = 'Downloaded AES-256-GCM encrypted backup.';
    } catch (err) {
      $('backup-status').textContent = err && err.message ? err.message : 'Could not encrypt backup.';
    }
  });

  $('import-palaces').addEventListener('click', () => {
    $('import-palaces-input').value = '';
    $('import-palaces-input').click();
  });

  $('import-palaces-input').addEventListener('change', async () => {
    const file = $('import-palaces-input').files && $('import-palaces-input').files[0];
    if (!file) return;
    try {
      let text = await file.text();
      if (CRYPTO && CRYPTO.isEncryptedEnvelope(text)) {
        const pass = await passphraseDialog('Decrypt backup', 'Enter the passphrase used when this backup was created.', false);
        if (!pass) return;
        text = await CRYPTO.decryptBackup(text, pass);
      }
      const parsedCore = C.parseBackup(text);
      const parsedPractice = L.parsePracticeBackup(text, parsedCore);
      state = parsedCore;
      practice = parsedPractice;
      selectedStopId = activePalace().stops[0] ? activePalace().stops[0].id : '';
      revealed = false;
      routeCheck = null;
      saveAll();
      renderModeAndStageBar();
      syncSettingsUI();
      rebuildCourse(true);
      updateOrbVisual(null);
      renderPalace();
      renderAllGuide(null);
      $('backup-status').textContent = `Restored ${state.palaces.length} palace${state.palaces.length === 1 ? '' : 's'} cleanly.`;
    } catch (err) {
      $('backup-status').textContent = err && err.message ? err.message : 'Could not restore backup file.';
    }
  });

  // Keyboard shortcut: Space starts/pauses metronome when not typing in a form field
  window.addEventListener('keydown', e => {
    if (e.code === 'Space' && !e.ctrlKey && !e.metaKey && !e.altKey) {
      const tag = document.activeElement && document.activeElement.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'BUTTON') return;
      e.preventDefault();
      toggleSession();
    }
  });

  // ---- Initial Render ----
  setDrawerOpen(false);
  renderPresetOptions();
  renderModeAndStageBar();
  syncSettingsUI();
  rebuildCourse(true);
  updateOrbVisual(null);
  renderPalace();
  renderAllGuide(null);
})();
