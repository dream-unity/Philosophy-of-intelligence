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
      const stop = C.createStop(s.name || `Stop ${idx + 1}`);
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
    const areaDefault = preset.stageTag === 'cbt' ? 'cbt' : preset.stageTag === 'A' ? 'drill' : '';
    if (areaDefault) {
      palace.stops.forEach(stop => {
        if (L.hasStopContent(stop)) {
          const sMeta = L.ensureStopMeta(practice, stop.id);
          sMeta.identityArea = areaDefault;
          if (preset.stageTag === 'cbt') sMeta.kind = 'procedure';
        }
      });
    }
  }

  // First-time visitor: seed Stage A 5-stop Familiar Route + 5s/5s standard breath metronome
  if (!hadStoredCore) {
    const starter = CUR.PALACE_PRESETS.find(p => p.id === 'familiar-5') || CUR.PALACE_PRESETS[0];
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
    rate: practice.preferences.voiceRate
  }) : null;

  // Session runtime state (1-to-1 exact breath progression)
  let clock = null;
  let rafId = 0;
  let course = [];
  let breathOffset = 0;
  let held = false;
  let exactStageMode = true; // default: timer matches exact breath count of active stage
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
        found = C.createPalace('familiar', 'My Familiar Route');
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
        stop = C.createStop('Front door');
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
    const palace = activePalace();
    const stop = activeStop();
    course = CUR.getCourse({
      mode: state.settings.mode,
      stage: practice.preferences.masteryStage,
      stops: palace.stops,
      targetStopName: stop.name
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
        const pass = passInput.value;
        if (!pass || pass.length < 4) {
          errEl.textContent = 'Enter a passphrase of at least 4 characters.';
          passInput.focus();
          return;
        }
        if (requireConfirm && pass !== confirmInput.value) {
          errEl.textContent = 'Passphrases do not match.';
          confirmInput.focus();
          return;
        }
        cleanup(pass);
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

  // ---- Primary Metronome + Large Single Cue Above Circle ----

  function resolveCueStopIndex(frame) {
    const palace = activePalace();
    const cue = frame && frame.cue;
    if (!cue) return -1;
    if (cue.stop === 'target') {
      const idx = palace.stops.findIndex(s => s.id === activeStop().id);
      return idx >= 0 ? idx : 0;
    }
    if (typeof cue.stop === 'number' && cue.stop >= 0 && cue.stop < palace.stops.length) {
      return cue.stop;
    }
    return -1;
  }

  function isPalaceCbt(palace) {
    const pMeta = L.ensurePalaceMeta(practice, palace.id);
    return pMeta.stageTag === 'cbt' || /cbt/i.test(palace.name);
  }

  function renderPrimaryCue(snap) {
    const frame = currentFrame();
    if (!frame) return;
    const cue = frame.cue;
    const step = frame.step;
    const running = snap && snap.status === 'running';
    const paused = snap && snap.status === 'paused';
    const phase = snap && snap.breathPhase;

    // Tiny quiet meta line above the big instruction
    const stageTag = currentStageLabel();
    if (running || paused) {
      $('live-stage-meta').textContent = `${stageTag} · ${step.title} · Breath ${frame.breathNumber} of ${frame.totalBreaths}`;
    } else {
      $('live-stage-meta').textContent = `${stageTag} · ${frame.totalBreaths} breaths · Press Start`;
    }

    // ONE crystal-clear, 7-year-old-simple instruction right above the circle
    let headline = cue.inhale;
    if (running && !isOwnPace()) {
      headline = phase === 'exhale' ? cue.exhale : cue.inhale;
    } else if (paused && !isOwnPace()) {
      headline = phase === 'exhale' ? cue.exhale : cue.inhale;
    } else if (isOwnPace()) {
      headline = cue.own || cue.inhale;
    }
    $('live-cue-headline').textContent = headline;
  }

  function updateOrbVisual(snap) {
    const orb = $('breath-orb');
    const label = $('orb-label');
    const detail = $('orb-detail');
    const status = $('session-status');
    const timeEl = $('session-time');
    const progress = $('session-progress');
    const toggleBtn = $('timer-toggle');

    const totalSec = sessionDurationSeconds();
    const inh = state.settings.inhale || 5;
    const exh = state.settings.exhale || 5;

    if (!snap || snap.status === 'idle') {
      orb.dataset.phase = 'idle';
      orb.style.setProperty('--breath-scale', '0.78');
      orb.style.setProperty('--breath-duration', '0.45s');
      label.textContent = 'Begin';
      detail.textContent = isOwnPace() ? 'Natural breath' : `${inh}s in · ${exh}s out`;
      status.textContent = isOwnPace() ? 'Ready · Own pace' : `Ready · ${inh}s / ${exh}s`;
      timeEl.textContent = C.formatTime(totalSec);
      progress.value = 0;
      toggleBtn.textContent = 'Start';
      return;
    }

    const remaining = Math.ceil(snap.remainingSeconds ?? totalSec);
    timeEl.textContent = C.formatTime(remaining);
    progress.value = Math.round((snap.progress || 0) * 100);

    if (snap.status === 'paused') {
      orb.dataset.phase = 'paused';
      orb.style.setProperty('--breath-duration', '0.35s');
      label.textContent = 'Paused';
      detail.textContent = C.formatTime(remaining) + ' left';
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

    // Location banner inside drawer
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
        ? `Stop ${stopIdx + 1} of ${palace.stops.length} · Name hidden`
        : 'All stop labels hidden · Recall unaided';
    } else if (stopIdx >= 0 && palace.stops[stopIdx]) {
      kicker.textContent = `Active stop ${stopIdx + 1} of ${palace.stops.length}`;
      bannerName.textContent = palace.stops[stopIdx].name;
    } else {
      kicker.textContent = `Active palace · ${palace.stops.length} stops`;
      bannerName.textContent = palace.name;
    }

    // 8-Breath tracker inside drawer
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

    // Part jump dots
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
    const kindLabel = palace.kind === 'extend' ? 'Extended annex' : palace.kind === 'imagined' ? 'Imaginary palace' : 'Familiar place';
    $('live-route-title').textContent = `${palace.name} · ${kindLabel} (${palace.stops.length} stops)`;

    const strip = $('live-route-strip');
    strip.innerHTML = '';
    palace.stops.forEach((stop, i) => {
      const li = document.createElement('li');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'live-route-stop';
      btn.dataset.active = i === activeIdx ? 'true' : 'false';
      btn.dataset.target = stop.id === targetStop.id ? 'true' : 'false';
      const label = concealed ? `Stop ${i + 1} (hidden)` : stop.name;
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
    if (voice && practice.preferences.voice !== 'off') {
      const f = currentFrame();
      voice.announceStage(currentStageLabel(), f ? f.cue.inhale : '');
    }
    return true;
  }

  function onClockTick(snap) {
    if (!snap) return;

    if (snap.status === 'running' && !isOwnPace()) {
      const phaseChanged = snap.breathPhaseIndex !== lastBreathPhaseIndex;
      const cycleAdvanced = lastBreathCycleIndex !== -1 && snap.breathCycleIndex > lastBreathCycleIndex;

      if (cycleAdvanced && !held) {
        breathOffset += (snap.breathCycleIndex - lastBreathCycleIndex);
        const frame = currentFrame();
        if (frame && frame.done) {
          if (autoContinueStages && !exactStageMode) {
            if (!advanceToNextStageAutomatically()) {
              breathOffset = 0; // loop gently if full path finished with time left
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
          if (lastStepIndex !== -1 && frame.stepIndex !== lastStepIndex) {
            if (practice.preferences.stageChime && state.settings.bell) {
              audio.transition();
            }
            if (voice && practice.preferences.voice !== 'off') {
              voice.announceStage(frame.step.title, frame.cue.inhale);
            }
          } else if (voice && practice.preferences.voice === 'all') {
            const spoken = snap.breathPhase === 'exhale' ? frame.cue.exhale : frame.cue.inhale;
            voice.announceCue(spoken);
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
    if (voice) voice.stop();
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
    lastStepIndex = 0;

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
    if (voice && practice.preferences.voice !== 'off') {
      const f = currentFrame();
      if (f) voice.announceStage(f.step.title, f.cue.inhale);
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
    $('voice-rate').value = String(Math.round((practice.preferences.voiceRate ?? 0.9) * 100));

    $('quick-bell').setAttribute('aria-pressed', state.settings.bell ? 'true' : 'false');
    $('quick-bell-label').textContent = state.settings.bell ? 'Bell on' : 'Bell off';

    const inh = state.settings.inhale || 5;
    const exh = state.settings.exhale || 5;
    const pace = practice.preferences.cuePace || 1;
    $('rhythm-note').textContent = own
      ? 'Natural breath · advance instructions manually in the panel below'
      : `${inh}s in · ${exh}s out · ${pace} breath${pace > 1 ? 's' : ''} per instruction`;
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
    const due = L.getDueStops(state, practice, Date.now());
    const banner = $('due-banner');
    if (!due.length) {
      banner.hidden = true;
      return;
    }
    banner.hidden = false;
    $('due-banner-text').textContent = due.length === 1
      ? `1 memory stop is due for delayed recall: “${due[0].stop.name}” in ${due[0].palace.name}.`
      : `${due.length} memory stops are due for delayed recall across your palaces.`;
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
      const x1 = padX + i * spacing;
      const x2 = padX + (i + 1) * spacing;
      const isInventedEdge = palace.kind === 'extend' && i >= Math.floor(stops.length / 2) - 1;
      edges.push(`<line class="route-edge${isInventedEdge ? ' route-edge-invented' : ''}" x1="${x1 + 20}" y1="${y}" x2="${x2 - 20}" y2="${y}" />`);
    }

    const nodes = stops.map((stop, i) => {
      const cx = padX + i * spacing;
      const sMeta = L.ensureStopMeta(practice, stop.id);
      const filled = L.hasStopContent(stop);
      const dueState = filled ? L.describeDueState(sMeta.review, Date.now()) : { status: 'empty', label: '' };
      const selected = stop.id === activeStop().id;
      const showLabel = !concealed || (routeCheck && routeCheck.revealed[i]);
      const shortName = showLabel
        ? (stop.name.length > 18 ? stop.name.slice(0, 17) + '…' : stop.name)
        : `Stop ${i + 1} (?)`;
      const statusText = !showLabel ? 'hidden'
        : dueState.status === 'due' ? 'due now'
          : filled ? (sMeta.identityArea || 'encoded')
            : 'empty';

      return `
        <g class="route-node" data-stop-id="${escapeHtml(stop.id)}" data-selected="${selected}" data-filled="${filled}" data-due="${dueState.status === 'due'}" tabindex="0" role="button" aria-label="Stop ${i + 1}: ${escapeHtml(showLabel ? stop.name : 'hidden')}">
          <circle class="route-node-ring" cx="${cx}" cy="${y}" r="22"></circle>
          <circle class="route-node-circle" cx="${cx}" cy="${y}" r="17"></circle>
          <text class="route-node-num" x="${cx}" y="${y}">${i + 1}</text>
          <text class="route-node-label" x="${cx}" y="${y + 34}">${escapeHtml(shortName)}</text>
          <text class="route-node-status" x="${cx}" y="${y + 50}">${escapeHtml(statusText)}</text>
        </g>`;
    });

    container.innerHTML = `<svg viewBox="0 0 ${width} ${height}" role="img" aria-label="Ordered spatial route for ${escapeHtml(palace.name)}">${edges.join('')}${nodes.join('')}</svg>`;

    container.querySelectorAll('.route-node').forEach(node => {
      const select = () => {
        selectedStopId = node.dataset.stopId;
        revealed = false;
        rebuildCourse(false);
        renderAllGuide(clock ? clock.snapshot() : null);
        renderPalace();
      };
      node.addEventListener('click', select);
      node.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          select();
        }
      });
    });
  }

  function renderRouteCheck(palace) {
    const panel = $('route-check-panel');
    const toggleBtn = $('toggle-route-check');
    if (!routeCheck) {
      panel.hidden = true;
      toggleBtn.setAttribute('aria-pressed', 'false');
      toggleBtn.textContent = 'Test route from memory';
      return;
    }

    panel.hidden = false;
    toggleBtn.setAttribute('aria-pressed', 'true');
    toggleBtn.textContent = 'Exit route test';

    const list = $('route-check-list');
    list.innerHTML = '';
    palace.stops.forEach((stop, i) => {
      const li = document.createElement('li');
      const isRevealed = routeCheck.revealed[i];
      const mark = routeCheck.checked[i];

      const label = document.createElement('span');
      label.className = 'route-check-item-label';
      label.textContent = isRevealed
        ? `${i + 1}. ${stop.name}${mark ? (mark === 'recalled' ? ' ✓' : ' (peeked)') : ''}`
        : `${i + 1}. [Recall this spot first]`;

      const actions = document.createElement('div');
      actions.className = 'route-check-item-actions';

      if (!isRevealed) {
        const revBtn = document.createElement('button');
        revBtn.type = 'button';
        revBtn.className = 'button button-compact';
        revBtn.textContent = 'Reveal';
        revBtn.addEventListener('click', () => {
          routeCheck = L.revealRouteStop(routeCheck, i);
          renderPalace();
        });
        actions.appendChild(revBtn);
      } else {
        const okBtn = document.createElement('button');
        okBtn.type = 'button';
        okBtn.className = 'button button-compact' + (mark === 'recalled' ? ' primary' : '');
        okBtn.textContent = 'Recalled';
        okBtn.addEventListener('click', () => {
          routeCheck = L.markRouteStop(routeCheck, i, 'recalled');
          renderPalace();
        });
        const peekBtn = document.createElement('button');
        peekBtn.type = 'button';
        peekBtn.className = 'button button-compact';
        peekBtn.textContent = 'Peeked';
        peekBtn.addEventListener('click', () => {
          routeCheck = L.markRouteStop(routeCheck, i, 'peeked');
          renderPalace();
        });
        actions.appendChild(okBtn);
        actions.appendChild(peekBtn);
      }

      li.appendChild(label);
      li.appendChild(actions);
      list.appendChild(li);
    });

    $('route-check-complete').disabled = !routeCheck.completed;
    $('route-check-status').textContent = routeCheck.completed
      ? (L.routeCheckPassed(routeCheck)
        ? 'All stops recalled cleanly in order! Mark verified to log this check.'
        : 'Route walk finished. Walk any peeked stops once more on the breath.')
      : 'Picture each stop in order before revealing it, then mark Recalled or Peeked.';
  }

  function renderStopCards(palace) {
    const wrap = $('palace-stops');
    wrap.innerHTML = '';
    const concealed = Boolean(routeCheck);
    palace.stops.forEach((stop, i) => {
      const sMeta = L.ensureStopMeta(practice, stop.id);
      const filled = L.hasStopContent(stop);
      const due = filled ? L.describeDueState(sMeta.review, Date.now()) : null;

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'palace-stop';
      btn.setAttribute('aria-pressed', stop.id === activeStop().id ? 'true' : 'false');
      const nameText = concealed && !routeCheck.revealed[i] ? `Stop ${i + 1} (hidden)` : stop.name;
      const cuePreview = concealed ? 'Route check active'
        : stop.cue ? (stop.cue.length > 48 ? stop.cue.slice(0, 47) + '…' : stop.cue)
          : (filled ? 'Memory encoded' : 'Empty stop');
      const statusBadge = due && due.status === 'due' ? ' · Due' : sMeta.identityArea ? ` · ${sMeta.identityArea}` : '';

      btn.innerHTML = `
        <span class="stop-index">Stop ${i + 1}${escapeHtml(statusBadge)}</span>
        <strong class="stop-name">${escapeHtml(nameText)}</strong>
        <span class="stop-preview">${escapeHtml(cuePreview)}</span>`;
      btn.addEventListener('click', () => {
        selectedStopId = stop.id;
        revealed = false;
        rebuildCourse(false);
        renderAllGuide(clock ? clock.snapshot() : null);
        renderPalace();
      });
      wrap.appendChild(btn);
    });
  }

  function renderSelectedStopDetails(palace, stop) {
    const idx = palace.stops.findIndex(s => s.id === stop.id);
    const sMeta = L.ensureStopMeta(practice, stop.id);
    const filled = L.hasStopContent(stop);
    const due = filled ? L.describeDueState(sMeta.review, Date.now()) : null;

    $('current-stop-label').textContent = `Stop ${idx + 1} · ${stop.name}`;
    $('stop-review-badge').textContent = due
      ? `${due.label}${sMeta.review.attempts ? ` · ${sMeta.review.attempts} recall checks` : ''}`
      : 'No memory encoded at this stop yet.';

    const revBtn = $('reveal-reminder');
    revBtn.setAttribute('aria-expanded', revealed ? 'true' : 'false');
    revBtn.textContent = revealed ? 'Hide stored memory' : 'Reveal stored memory';
    revBtn.disabled = !filled;

    const revealBox = $('memory-reveal');
    const assessBox = $('recall-assess');
    if (revealed && filled) {
      revealBox.hidden = false;
      const rows = [];
      if (sMeta.identityArea) rows.push(['Identity area', sMeta.identityArea]);
      if (stop.cue) rows.push(['Mnemonic symbol', stop.cue]);
      if (stop.event) rows.push(['Real event', stop.event]);
      if (sMeta.feelingThen) rows.push(['Feeling then', sMeta.feelingThen]);
      if (stop.meaning) rows.push(['Grounded meaning', stop.meaning]);
      if (stop.action) rows.push(['Next action', stop.action]);
      if (sMeta.uncertaintyNote) rows.push(['Uncertain / open', sMeta.uncertaintyNote]);
      revealBox.innerHTML = `<dl>${rows.map(([k, v]) => `<dt>${escapeHtml(k)}</dt><dd>${escapeHtml(v)}</dd>`).join('')}</dl>`;

      assessBox.hidden = false;
      const dueStops = L.getDueStops(state, practice, Date.now()).filter(d => d.stop.id !== stop.id);
      $('next-due-stop').hidden = dueStops.length === 0;
    } else {
      revealBox.hidden = true;
      assessBox.hidden = true;
    }

    $('note-area').value = sMeta.identityArea || '';
    $('note-date').value = sMeta.eventDate || '';
    $('note-certainty').value = sMeta.certainty || '';
    $('note-cue').value = stop.cue || '';
    $('note-event').value = stop.event || '';
    $('note-feeling-then').value = sMeta.feelingThen || '';
    $('note-meaning').value = stop.meaning || '';
    $('note-action').value = stop.action || '';
    $('note-uncertainty').value = sMeta.uncertaintyNote || '';

    $('meaning-history-count').textContent = String(sMeta.meaningHistory.length);
    const mhList = $('meaning-history-list');
    mhList.innerHTML = sMeta.meaningHistory.length
      ? sMeta.meaningHistory.slice().reverse().map(item =>
        `<li><time>${escapeHtml(formatShortDate(item.recordedAt) || 'Earlier')}</time>${escapeHtml(item.text)}</li>`
      ).join('')
      : '<li class="micro">No archived meanings yet.</li>';

    const alList = $('action-log-list');
    alList.innerHTML = sMeta.actionLog.length
      ? sMeta.actionLog.slice().reverse().map(item =>
        `<li><span class="history-meta">${escapeHtml(item.status.toUpperCase())} · ${escapeHtml(formatShortDate(item.triedAt))}</span>${escapeHtml(item.outcome || item.action)}</li>`
      ).join('')
      : '<li class="micro">No real-world outcomes logged yet.</li>';
  }

  function renderRouteEditor(palace) {
    const pMeta = L.ensurePalaceMeta(practice, palace.id);
    $('palace-name').value = palace.name;
    $('palace-door-symbol').value = pMeta.doorSymbol || '';
    $('palace-purpose').value = pMeta.purpose || '';

    const list = $('stop-editors');
    list.innerHTML = '';
    palace.stops.forEach((stop, i) => {
      const row = document.createElement('div');
      row.className = 'stop-editor';

      const input = document.createElement('input');
      input.type = 'text';
      input.value = stop.name;
      input.setAttribute('aria-label', `Stop ${i + 1} name`);
      input.addEventListener('input', () => {
        stop.name = input.value.trim() || `Stop ${i + 1}`;
        saveAll();
        rebuildCourse(false);
        renderAllGuide(clock ? clock.snapshot() : null);
        renderSpatialMap(palace);
        renderStopCards(palace);
        $('current-stop-label').textContent = `Stop ${palace.stops.findIndex(s => s.id === activeStop().id) + 1} · ${activeStop().name}`;
      });

      const actions = document.createElement('div');
      actions.className = 'stop-editor-actions';

      const up = document.createElement('button');
      up.type = 'button';
      up.className = 'text-button';
      up.textContent = 'Up';
      up.disabled = i === 0;
      up.addEventListener('click', () => {
        const tmp = palace.stops[i - 1];
        palace.stops[i - 1] = stop;
        palace.stops[i] = tmp;
        saveAll();
        rebuildCourse(false);
        renderAllGuide(clock ? clock.snapshot() : null);
        renderPalace();
      });

      const down = document.createElement('button');
      down.type = 'button';
      down.className = 'text-button';
      down.textContent = 'Down';
      down.disabled = i === palace.stops.length - 1;
      down.addEventListener('click', () => {
        const tmp = palace.stops[i + 1];
        palace.stops[i + 1] = stop;
        palace.stops[i] = tmp;
        saveAll();
        rebuildCourse(false);
        renderAllGuide(clock ? clock.snapshot() : null);
        renderPalace();
      });

      const remove = document.createElement('button');
      remove.type = 'button';
      remove.className = 'text-button';
      remove.textContent = 'Remove';
      remove.disabled = palace.stops.length <= 2;
      remove.addEventListener('click', () => {
        palace.stops.splice(i, 1);
        delete practice.stops[stop.id];
        if (selectedStopId === stop.id) selectedStopId = palace.stops[0].id;
        saveAll();
        rebuildCourse(false);
        renderAllGuide(clock ? clock.snapshot() : null);
        renderPalace();
      });

      actions.append(up, down, remove);
      row.append(input, actions);
      list.appendChild(row);
    });

    $('delete-palace').disabled = state.palaces.length <= 1;
  }

  function renderEntranceHall() {
    $('palace-count').textContent = String(state.palaces.length);
    const container = $('palace-index-list');
    container.innerHTML = '';
    const now = Date.now();

    state.palaces.forEach(p => {
      const pMeta = L.ensurePalaceMeta(practice, p.id);
      const stats = L.getPalaceStats(p, practice, now);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'palace-index-row';
      btn.dataset.active = p.id === state.activePalaceId ? 'true' : 'false';

      const emblem = pMeta.doorSymbol ? `Door · ${pMeta.doorSymbol}` : (pMeta.stageTag ? `Stage ${pMeta.stageTag.toUpperCase()}` : p.kind);
      const kindText = p.kind === 'extend' ? 'Extended annex' : p.kind === 'imagined' ? 'Imaginary palace' : 'Familiar place';

      btn.innerHTML = `
        <div class="palace-door-top">
          <span class="palace-door-name">${escapeHtml(p.name)}</span>
          <span class="palace-door-emblem">${escapeHtml(emblem)}</span>
        </div>
        <span class="palace-door-purpose">${escapeHtml(pMeta.purpose || kindText)}</span>
        <span class="palace-door-stats">${stats.encoded}/${stats.totalStops} encoded · ${stats.dueCount} due · ${stats.routeChecks} route checks</span>`;

      btn.addEventListener('click', () => {
        state.activePalaceId = p.id;
        selectedStopId = p.stops[0] ? p.stops[0].id : '';
        revealed = false;
        routeCheck = null;
        saveAll();
        rebuildCourse(true);
        updateOrbVisual(clock ? clock.snapshot() : null);
        renderAllGuide(clock ? clock.snapshot() : null);
        renderPalace();
      });
      container.appendChild(btn);
    });
  }

  function renderPalace() {
    const palace = activePalace();
    const stop = activeStop();
    const pMeta = L.ensurePalaceMeta(practice, palace.id);
    const stats = L.getPalaceStats(palace, practice, Date.now());

    renderPresetOptions();
    renderDueBanner();

    const sel = $('palace-select');
    sel.innerHTML = '';
    state.palaces.forEach(p => {
      const opt = document.createElement('option');
      opt.value = p.id;
      opt.textContent = p.name;
      sel.appendChild(opt);
    });
    sel.value = palace.id;
    $('place-kind').value = palace.kind;

    const kindDesc = palace.kind === 'familiar'
      ? 'Familiar place — minimal effort so attention stays on vivid images and memories.'
      : palace.kind === 'extend'
        ? 'Extended annex — starts in a familiar room and opens into invented stops.'
        : 'Wholly imaginary palace — anchored by its named door in your Entrance Hall.';
    $('route-description').textContent = pMeta.purpose ? `${pMeta.purpose} (${kindDesc})` : kindDesc;
    $('palace-stats-line').textContent = `${stats.encoded} of ${stats.totalStops} stops encoded · ${stats.dueCount} due for delayed recall · ${stats.routeChecks} route checks passed${pMeta.doorSymbol ? ` · Entrance Hall door: ${pMeta.doorSymbol}` : ''}`;

    renderSpatialMap(palace);
    renderRouteCheck(palace);
    renderStopCards(palace);
    renderSelectedStopDetails(palace, stop);
    renderRouteEditor(palace);
    renderEntranceHall();
  }

  // ---- Reveal Extra Panel Button ----

  function setDrawerOpen(open, scrollIntoView) {
    const drawer = $('extra-studio-drawer');
    const btn = $('toggle-extra-panel');
    if (!drawer || !btn) return;
    drawer.hidden = !open;
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    btn.textContent = open
      ? 'Hide instructions, stages & palaces'
      : 'Show instructions, stages & palaces';
    if (open && scrollIntoView) {
      drawer.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  $('toggle-extra-panel').addEventListener('click', () => {
    const isOpen = !$('extra-studio-drawer').hidden;
    setDrawerOpen(!isOpen, !isOpen);
  });

  // ---- Event Wiring ----

  $('auto-advance-stages').addEventListener('change', () => {
    autoContinueStages = $('auto-advance-stages').checked;
  });

  document.querySelectorAll('#practice-modes button[data-mode]').forEach(btn => {
    btn.addEventListener('click', () => {
      state.settings.mode = btn.dataset.mode;
      saveAll();
      renderModeAndStageBar();
      rebuildCourse(true);
      updateOrbVisual(clock ? clock.snapshot() : null);
      renderAllGuide(clock ? clock.snapshot() : null);
    });
  });

  document.querySelectorAll('#stage-bar button[data-stage]').forEach(btn => {
    btn.addEventListener('click', () => {
      practice.preferences.masteryStage = btn.dataset.stage;
      saveAll();
      renderModeAndStageBar();
      rebuildCourse(true);
      updateOrbVisual(clock ? clock.snapshot() : null);
      renderAllGuide(clock ? clock.snapshot() : null);
    });
  });

  $('open-cbt-palace').addEventListener('click', () => {
    let existing = state.palaces.find(p => isPalaceCbt(p));
    if (!existing) {
      const preset = CUR.PALACE_PRESETS.find(p => p.id === 'cbt-palace');
      if (preset) {
        existing = buildPalaceFromPreset(preset);
        state.palaces.push(existing);
        applyPresetMeta(existing, preset);
      }
    }
    if (existing) {
      state.activePalaceId = existing.id;
      selectedStopId = existing.stops[0].id;
      revealed = false;
      routeCheck = null;
      saveAll();
      rebuildCourse(true);
      updateOrbVisual(clock ? clock.snapshot() : null);
      renderAllGuide(clock ? clock.snapshot() : null);
      renderPalace();
    }
  });

  // Manual breath step override inside drawer
  $('step-prev').addEventListener('click', () => {
    const pace = practice.preferences.cuePace || 1;
    breathOffset = Math.max(0, breathOffset - pace);
    renderAllGuide(clock ? clock.snapshot() : null);
  });

  $('step-next').addEventListener('click', () => {
    const frame = currentFrame();
    const pace = practice.preferences.cuePace || 1;
    if (frame && breathOffset + pace < frame.totalBreaths) {
      breathOffset += pace;
    }
    renderAllGuide(clock ? clock.snapshot() : null);
  });

  $('guide-hold').addEventListener('click', () => {
    held = !held;
    renderAllGuide(clock ? clock.snapshot() : null);
  });

  // Metronome & Completion controls
  $('breath-orb').addEventListener('click', toggleSession);
  $('timer-toggle').addEventListener('click', toggleSession);
  $('timer-end').addEventListener('click', endSession);
  $('completion-restart').addEventListener('click', startSession);

  $('completion-next-stage').addEventListener('click', () => {
    if (advanceToNextStageAutomatically()) {
      startSession();
    }
  });

  $('completion-notes').addEventListener('click', () => {
    setDrawerOpen(true, false);
    const palaceSec = $('palace');
    if (palaceSec) palaceSec.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  $('quick-bell').addEventListener('click', () => {
    state.settings.bell = !state.settings.bell;
    $('bell-enabled').checked = state.settings.bell;
    audio.bellVolume = state.settings.bell ? (state.settings.volume ?? 0.85) : 0;
    saveAll();
    syncSettingsUI();
    if (state.settings.bell) {
      audio.preview();
      pulseBellIcon();
    }
  });

  $('breathing-rhythm').addEventListener('change', () => {
    const val = $('breathing-rhythm').value;
    if (val === '4-4') { $('inhale-seconds').value = '4'; $('exhale-seconds').value = '4'; }
    else if (val === '4-6') { $('inhale-seconds').value = '4'; $('exhale-seconds').value = '6'; }
    else if (val === '5-5') { $('inhale-seconds').value = '5'; $('exhale-seconds').value = '5'; }
    else if (val === '6-6') { $('inhale-seconds').value = '6'; $('exhale-seconds').value = '6'; }
    const own = val === 'own';
    $('inhale-seconds').disabled = own;
    $('exhale-seconds').disabled = own;
  });

  $('apply-rhythm').addEventListener('click', applyRhythmSettings);

  // Audio & voice controls
  $('bell-enabled').addEventListener('change', () => {
    state.settings.bell = $('bell-enabled').checked;
    audio.bellVolume = state.settings.bell ? (state.settings.volume ?? 0.85) : 0;
    saveAll();
    syncSettingsUI();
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
    state.settings.volume = (Number($('bell-volume').value) || 0) / 100;
    audio.bellVolume = state.settings.bell ? state.settings.volume : 0;
    saveAll();
  });

  $('ambient-volume').addEventListener('input', () => {
    const val = (Number($('ambient-volume').value) || 0) / 100;
    practice.preferences.ambientVolume = val;
    audio.setAmbientVolume(val);
    saveAll();
  });

  $('voice-mode').addEventListener('change', () => {
    practice.preferences.voice = $('voice-mode').value;
    if (voice) voice.configure({ mode: practice.preferences.voice, rate: practice.preferences.voiceRate });
    saveAll();
  });

  $('voice-rate').addEventListener('input', () => {
    practice.preferences.voiceRate = (Number($('voice-rate').value) || 90) / 100;
    if (voice) voice.configure({ mode: practice.preferences.voice, rate: practice.preferences.voiceRate });
    saveAll();
  });

  $('test-bell').addEventListener('click', () => {
    audio.bellVolume = state.settings.volume ?? 0.85;
    audio.preview();
    pulseBellIcon();
  });

  $('test-chime').addEventListener('click', () => {
    audio.bellVolume = state.settings.volume ?? 0.85;
    audio.transition();
  });

  $('test-voice').addEventListener('click', () => {
    if (voice) {
      voice.configure({ mode: 'all', rate: practice.preferences.voiceRate });
      voice.test();
      voice.configure({ mode: practice.preferences.voice, rate: practice.preferences.voiceRate });
    }
  });

  // Palace controls & templates
  $('palace-select').addEventListener('change', () => {
    state.activePalaceId = $('palace-select').value;
    selectedStopId = activePalace().stops[0].id;
    revealed = false;
    routeCheck = null;
    saveAll();
    rebuildCourse(true);
    updateOrbVisual(clock ? clock.snapshot() : null);
    renderAllGuide(clock ? clock.snapshot() : null);
    renderPalace();
  });

  $('place-kind').addEventListener('change', () => {
    activePalace().kind = $('place-kind').value;
    saveAll();
    renderPalace();
    renderAllGuide(clock ? clock.snapshot() : null);
  });

  $('create-from-preset').addEventListener('click', () => {
    const presetId = $('preset-select').value;
    const preset = CUR.PALACE_PRESETS.find(p => p.id === presetId);
    if (!preset) return;
    const palace = buildPalaceFromPreset(preset);
    state.palaces.push(palace);
    state.activePalaceId = palace.id;
    selectedStopId = palace.stops[0].id;
    revealed = false;
    routeCheck = null;
    applyPresetMeta(palace, preset);

    if (preset.stageTag === 'cbt') {
      state.settings.mode = 'reflect';
    } else if (['A', 'B', 'C', 'D', 'E'].includes(preset.stageTag)) {
      state.settings.mode = 'build';
      practice.preferences.masteryStage = preset.stageTag;
    }

    saveAll();
    renderModeAndStageBar();
    rebuildCourse(true);
    updateOrbVisual(clock ? clock.snapshot() : null);
    renderAllGuide(clock ? clock.snapshot() : null);
    renderPalace();
  });

  $('new-palace').addEventListener('click', () => {
    const num = state.palaces.length + 1;
    const palace = C.createPalace('imagined', `Imaginary Palace ${num}`);
    palace.stops = [
      C.createStop('Entrance'),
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
    const pMeta = L.ensurePalaceMeta(practice, palace.id);
    pMeta.stageTag = 'E';
    pMeta.doorSymbol = `Door ${num}`;
    pMeta.purpose = 'Fresh imaginary palace anchored in the Entrance Hall.';
    saveAll();
    rebuildCourse(true);
    updateOrbVisual(clock ? clock.snapshot() : null);
    renderAllGuide(clock ? clock.snapshot() : null);
    renderPalace();
  });

  $('start-due-review').addEventListener('click', () => {
    const due = L.getDueStops(state, practice, Date.now());
    if (!due.length) return;
    state.activePalaceId = due[0].palace.id;
    selectedStopId = due[0].stop.id;
    revealed = false;
    state.settings.mode = 'recall';
    saveAll();
    renderModeAndStageBar();
    rebuildCourse(true);
    updateOrbVisual(clock ? clock.snapshot() : null);
    renderAllGuide(clock ? clock.snapshot() : null);
    renderPalace();
  });

  $('toggle-route-check').addEventListener('click', () => {
    routeCheck = routeCheck ? null : L.createRouteCheck(activePalace());
    renderPalace();
  });

  $('route-check-complete').addEventListener('click', () => {
    if (!routeCheck || !routeCheck.completed) return;
    const palace = activePalace();
    const pMeta = L.ensurePalaceMeta(practice, palace.id);
    if (L.routeCheckPassed(routeCheck)) {
      pMeta.routeChecks += 1;
      pMeta.lastRouteCheckAt = new Date().toISOString();
    }
    routeCheck = null;
    saveAll();
    renderPalace();
  });

  $('reveal-reminder').addEventListener('click', () => {
    revealed = !revealed;
    renderPalace();
  });

  document.querySelectorAll('#recall-assess button[data-outcome]').forEach(btn => {
    btn.addEventListener('click', () => {
      const stop = activeStop();
      const sMeta = L.ensureStopMeta(practice, stop.id);
      sMeta.review = L.recordRecallOutcome(sMeta.review, btn.dataset.outcome, Date.now());
      saveAll();
      const desc = L.describeDueState(sMeta.review, Date.now());
      $('recall-assess-status').textContent = `Logged “${btn.textContent}”. ${desc.label}.`;
      renderPalace();
    });
  });

  $('next-due-stop').addEventListener('click', () => {
    const stop = activeStop();
    const due = L.getDueStops(state, practice, Date.now()).filter(d => d.stop.id !== stop.id);
    if (!due.length) return;
    state.activePalaceId = due[0].palace.id;
    selectedStopId = due[0].stop.id;
    revealed = false;
    saveAll();
    rebuildCourse(true);
    renderAllGuide(clock ? clock.snapshot() : null);
    renderPalace();
  });

  // 5-Element Emotional Memory Card listeners
  function bindStopField(id, setter) {
    const el = $(id);
    if (!el) return;
    const eventName = el.tagName === 'SELECT' ? 'change' : 'input';
    el.addEventListener(eventName, () => {
      setter(activeStop(), L.ensureStopMeta(practice, activeStop().id), el.value);
      saveAll();
      renderSpatialMap(activePalace());
      renderStopCards(activePalace());
      renderLiveRouteStrip(resolveCueStopIndex(currentFrame()), Boolean(currentFrame()?.cue?.concealStops));
      renderEntranceHall();
      renderDueBanner();
    });
  }

  bindStopField('note-area', (_, meta, val) => { meta.identityArea = val; });
  bindStopField('note-date', (_, meta, val) => { meta.eventDate = val; });
  bindStopField('note-certainty', (_, meta, val) => { meta.certainty = val; });
  bindStopField('note-cue', (stop, _, val) => { stop.cue = val; });
  bindStopField('note-event', (stop, _, val) => { stop.event = val; });
  bindStopField('note-feeling-then', (_, meta, val) => { meta.feelingThen = val; });
  bindStopField('note-meaning', (stop, _, val) => { stop.meaning = val; });
  bindStopField('note-action', (stop, _, val) => { stop.action = val; });
  bindStopField('note-uncertainty', (_, meta, val) => { meta.uncertaintyNote = val; });

  $('save-meaning-revision').addEventListener('click', () => {
    const stop = activeStop();
    const text = (stop.meaning || '').trim();
    if (!text) return;
    const sMeta = L.ensureStopMeta(practice, stop.id);
    L.addMeaningRevision(sMeta, text, Date.now());
    saveAll();
    renderSelectedStopDetails(activePalace(), stop);
  });

  $('log-action-outcome').addEventListener('click', () => {
    const stop = activeStop();
    const noteEl = $('action-outcome-note');
    const statusEl = $('action-outcome-status');
    const outcome = noteEl.value.trim();
    if (!outcome) return;
    const sMeta = L.ensureStopMeta(practice, stop.id);
    L.addActionOutcome(sMeta, {
      action: stop.action || '',
      outcome,
      status: statusEl.value
    }, Date.now());
    noteEl.value = '';
    saveAll();
    renderSelectedStopDetails(activePalace(), stop);
  });

  $('clear-reminder').addEventListener('click', async () => {
    const stop = activeStop();
    const ok = await confirmDialog('Clear this stop’s card?', `This removes the symbol, event, feeling, meaning, and action saved at “${stop.name}”.`, 'Clear stop');
    if (!ok) return;
    stop.cue = '';
    stop.event = '';
    stop.meaning = '';
    stop.action = '';
    practice.stops[stop.id] = L.createStopMeta();
    revealed = false;
    saveAll();
    renderPalace();
  });

  $('palace-name').addEventListener('input', () => {
    activePalace().name = $('palace-name').value.trim() || 'Untitled Palace';
    saveAll();
    renderPalace();
    renderAllGuide(clock ? clock.snapshot() : null);
  });

  $('palace-door-symbol').addEventListener('input', () => {
    L.ensurePalaceMeta(practice, activePalace().id).doorSymbol = $('palace-door-symbol').value.trim();
    saveAll();
    renderEntranceHall();
  });

  $('palace-purpose').addEventListener('input', () => {
    L.ensurePalaceMeta(practice, activePalace().id).purpose = $('palace-purpose').value.trim();
    saveAll();
    renderEntranceHall();
  });

  $('add-stop').addEventListener('click', () => {
    const palace = activePalace();
    const stop = C.createStop(`Stop ${palace.stops.length + 1}`);
    palace.stops.push(stop);
    selectedStopId = stop.id;
    saveAll();
    rebuildCourse(false);
    updateOrbVisual(clock ? clock.snapshot() : null);
    renderAllGuide(clock ? clock.snapshot() : null);
    renderPalace();
  });

  $('delete-palace').addEventListener('click', async () => {
    if (state.palaces.length <= 1) return;
    const palace = activePalace();
    const ok = await confirmDialog('Delete this palace?', `Remove “${palace.name}” and all of its saved stops from this device?`, 'Delete palace');
    if (!ok) return;
    palace.stops.forEach(s => { delete practice.stops[s.id]; });
    delete practice.palaces[palace.id];
    state.palaces = state.palaces.filter(p => p.id !== palace.id);
    state.activePalaceId = state.palaces[0].id;
    selectedStopId = state.palaces[0].stops[0].id;
    revealed = false;
    routeCheck = null;
    saveAll();
    rebuildCourse(true);
    updateOrbVisual(clock ? clock.snapshot() : null);
    renderAllGuide(clock ? clock.snapshot() : null);
    renderPalace();
  });

  // Plain & Encrypted Backups
  function downloadJson(filename, text) {
    const blob = new Blob([text], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function buildBackupPayload() {
    return JSON.stringify({
      version: 2,
      exportedAt: new Date().toISOString(),
      palaces: state.palaces,
      activePalaceId: state.activePalaceId,
      settings: state.settings,
      practice
    }, null, 2);
  }

  $('export-palaces').addEventListener('click', () => {
    downloadJson(`self-of-loci-backup-${new Date().toISOString().slice(0, 10)}.json`, buildBackupPayload());
    $('backup-status').textContent = 'Downloaded unencrypted JSON backup.';
  });

  $('export-encrypted').addEventListener('click', async () => {
    if (!CRYPTO || !CRYPTO.isSupported()) {
      $('backup-status').textContent = 'Web Crypto encryption is unavailable in this browser context.';
      return;
    }
    const pass = await passphraseDialog('Create encrypted backup', 'Choose a passphrase to encrypt your memory palaces locally (PBKDF2-SHA256 + AES-256-GCM).', true);
    if (!pass) return;
    try {
      const envelope = await CRYPTO.encryptBackup(buildBackupPayload(), pass);
      downloadJson(`self-of-loci-encrypted-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(envelope, null, 2));
      $('backup-status').textContent = 'Downloaded AES-256-GCM encrypted backup.';
    } catch (_) {
      $('backup-status').textContent = 'Could not encrypt backup.';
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
      let parsed = null;
      try { parsed = JSON.parse(text); } catch (_) { parsed = null; }
      if (CRYPTO && parsed && CRYPTO.isEncryptedEnvelope(parsed)) {
        const pass = await passphraseDialog('Decrypt backup', 'Enter the passphrase used when this encrypted backup was created.', false);
        if (!pass) return;
        text = await CRYPTO.decryptBackup(parsed, pass);
      }
      const nextCore = C.parseBackup(text);
      if (!nextCore) {
        $('backup-status').textContent = 'That file is not a valid Self of Loci backup.';
        return;
      }
      state = nextCore;
      practice = L.parsePracticeBackup(text, state);
      selectedStopId = activePalace().stops[0].id;
      revealed = false;
      routeCheck = null;
      saveAll();
      syncSettingsUI();
      renderModeAndStageBar();
      rebuildCourse(true);
      updateOrbVisual(null);
      renderAllGuide(null);
      renderPalace();
      $('backup-status').textContent = `Restored ${state.palaces.length} palace${state.palaces.length === 1 ? '' : 's'} from backup.`;
    } catch (_) {
      $('backup-status').textContent = 'Could not decrypt or parse that backup file. Check the passphrase and try again.';
    }
  });

  // Initial mount: serene metronome-only view with drawer collapsed
  setDrawerOpen(false, false);
  syncSettingsUI();
  renderModeAndStageBar();
  rebuildCourse(true);
  updateOrbVisual(null);
  renderAllGuide(null);
  renderPalace();
})();
