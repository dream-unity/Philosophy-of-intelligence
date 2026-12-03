import {
  ALL_MODES,
  MODE_DISPLAY_NAMES,
  DEFAULT_HOTKEYS,
  AUDIO_OPTIONS,
  COLOR_OPTIONS,
  SHAPE_OPTIONS,
  IMAGE_OPTIONS,
  createDefaultSettings,
  sanitizeSettings,
  isTallyMode,
  generateGameForMode,
  scoreStandardSession,
  scoreTallySession,
  evaluateAutoProgression,
  getActivityDayKey,
  formatPlayTime,
  getMaxTallyWidth,
  getHighlightDurationMs
} from './engine.mjs';
import { shapeLibrary } from './shapes.mjs';
import { QuadBoxScene } from './scene.mjs';
import { QuadAudioPlayer } from './audio.mjs';

const STORAGE_SETTINGS = 'poi-quad-box-settings-v3';
const STORAGE_HISTORY = 'poi-quad-box-history-v3';

const $ = (id) => document.getElementById(id);

function loadJson(key, fallback) {
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function saveJson(key, value) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors
  }
}

function populateSelect(selectEl, options) {
  selectEl.innerHTML = '';
  for (const [val, label] of options) {
    const opt = document.createElement('option');
    opt.value = val;
    opt.textContent = label;
    selectEl.appendChild(opt);
  }
}

function formatHistoryDate(ts) {
  const d = new Date(ts);
  const mon = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${mon}/${day} ${hh}:${mm}`;
}

function formatDurationShort(ms) {
  const sec = Math.max(0, Math.round(ms / 1000));
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

function initApp() {
  let settings = sanitizeSettings(loadJson(STORAGE_SETTINGS, createDefaultSettings()));
  let history = Array.isArray(loadJson(STORAGE_HISTORY, [])) ? loadJson(STORAGE_HISTORY, []) : [];

  // Load local SVG shape library immediately
  shapeLibrary.load();

  const scene = new QuadBoxScene($('scene-mount'));
  const audio = new QuadAudioPlayer();

  // Populate dropdowns
  populateSelect($('set-audio'), AUDIO_OPTIONS);
  populateSelect($('set-color'), COLOR_OPTIONS);
  populateSelect($('set-shape'), SHAPE_OPTIONS);
  populateSelect($('set-image'), IMAGE_OPTIONS);

  // Runtime state
  let isPlaying = false;
  let isMobile = window.innerWidth * 1.13 < window.innerHeight;
  let previewGame = null;
  let activeTrials = [];
  let activeMeta = null;
  let activeResponses = [];
  let trialIndex = 0;
  let sessionStartMs = 0;
  let cancellers = [];
  let feedbackTimers = [];
  let listeningKeyMod = null;
  let lastCompletedGame = findRecentCompletedGame();

  // DOM references
  const topbar = document.querySelector('.qb-topbar');
  const sidebar = $('settings-drawer');
  const sidebarToggle = $('sidebar-toggle');
  const modePill = $('mode-pill');
  const modeDropdown = $('mode-dropdown');
  const varNPopup = $('var-n-popup');
  const varNToggle = $('var-n-toggle');

  const btnMap = {
    position: $('btn-position'),
    color: $('btn-color'),
    shape: $('btn-shape'),
    audio: $('btn-audio')
  };

  function getGs() {
    return settings.gameSettings[settings.mode];
  }

  function findRecentCompletedGame() {
    const cutoff = Date.now() - 120 * 60 * 1000;
    for (const item of history) {
      if (item.status === 'tombstone') continue;
      if (item.timestamp >= cutoff) {
        return item.status === 'completed' ? item : null;
      }
      break;
    }
    return null;
  }

  function computeTodayPlayTimeSeconds() {
    const todayKey = getActivityDayKey(Date.now());
    let totalMs = 0;
    for (const item of history) {
      if (item.status === 'tombstone') continue;
      if (getActivityDayKey(item.timestamp) !== todayKey) continue;
      if (item.start && item.timestamp > item.start) {
        totalMs += Math.min(3600000, item.timestamp - item.start);
      } else if (item.completedTrials && item.trialTime) {
        totalMs += item.completedTrials * item.trialTime;
      }
    }
    return Math.round(totalMs / 1000);
  }

  function persistSettings() {
    settings = sanitizeSettings(settings);
    saveJson(STORAGE_SETTINGS, settings);
  }

  function persistHistory() {
    if (history.length > 500) history = history.slice(0, 500);
    saveJson(STORAGE_HISTORY, history);
  }

  function refreshPreviewGame() {
    if (isPlaying) return;
    previewGame = generateGameForMode(getGs(), settings.mode);
  }

  function clearFeedbackTimers() {
    feedbackTimers.forEach((id) => clearTimeout(id));
    feedbackTimers = [];
  }

  function clearAllButtonFeedback() {
    clearFeedbackTimers();
    for (const key of Object.keys(btnMap)) {
      btnMap[key].classList.remove('fb-success', 'fb-failure', 'fb-late-failure');
    }
    $('tally-keys').querySelectorAll('.qb-tally-btn').forEach((b) => {
      b.classList.remove('fb-success', 'fb-failure');
    });
  }

  function applyStandardFeedback(updates) {
    if (settings.feedback === 'hide') return;
    let hasLateFailure = false;
    for (const [mod, state] of Object.entries(updates)) {
      const btnKey = mod === 'image' ? 'shape' : mod;
      const btn = btnMap[btnKey];
      if (!btn) continue;
      btn.classList.remove('fb-success', 'fb-failure', 'fb-late-failure');
      if (state === 'success') btn.classList.add('fb-success');
      else if (state === 'failure') btn.classList.add('fb-failure');
      else if (state === 'late-failure') {
        btn.classList.add('fb-late-failure');
        hasLateFailure = true;
      }
    }
    if (hasLateFailure) {
      const id = window.setTimeout(() => {
        for (const key of Object.keys(btnMap)) {
          btnMap[key].classList.remove('fb-late-failure');
        }
      }, 500);
      feedbackTimers.push(id);
    }
  }

  function applyTallyFeedback(updates) {
    if (settings.feedback === 'hide') return;
    for (const [countStr, state] of Object.entries(updates)) {
      const btn = $('tally-keys').querySelector(`[data-count="${countStr}"]`);
      if (!btn) continue;
      btn.classList.remove('fb-success', 'fb-failure');
      if (state === 'success') btn.classList.add('fb-success');
      else if (state === 'failure') btn.classList.add('fb-failure');
    }
    const id = window.setTimeout(() => {
      $('tally-keys').querySelectorAll('.qb-tally-btn').forEach((b) => {
        b.classList.remove('fb-success', 'fb-failure');
      });
    }, 2000);
    feedbackTimers.push(id);
  }

  async function flashAutoProgressionHeader(kind) {
    const cls = kind === 'advance' ? 'advance' : 'fallback';
    for (let i = 0; i < 4; i++) {
      topbar.classList.add(cls);
      await new Promise((r) => setTimeout(r, 500));
      topbar.classList.remove(cls);
      await new Promise((r) => setTimeout(r, 500));
    }
  }

  function renderModeDropdown() {
    modeDropdown.innerHTML = '';
    for (const mode of ALL_MODES) {
      const cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.className = 'qb-mode-dd-check';
      cb.checked = settings.enabledModes.includes(mode);
      cb.setAttribute('aria-label', `Enable ${MODE_DISPLAY_NAMES[mode]}`);
      cb.addEventListener('click', (e) => {
        e.stopPropagation();
        if (settings.enabledModes.includes(mode)) {
          if (settings.enabledModes.length <= 1) {
            cb.checked = true;
            return;
          }
          settings.enabledModes = settings.enabledModes.filter((m) => m !== mode);
        } else {
          settings.enabledModes = [...settings.enabledModes, mode];
        }
        persistSettings();
      });

      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `qb-mode-dd-item mode-bg-${mode}`;
      btn.textContent = MODE_DISPLAY_NAMES[mode];
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        if (isPlaying) return;
        settings.mode = mode;
        persistSettings();
        modeDropdown.hidden = true;
        modePill.setAttribute('aria-expanded', 'false');
        refreshPreviewGame();
        syncUI();
      });

      modeDropdown.appendChild(cb);
      modeDropdown.appendChild(btn);
    }
  }

  function renderWidthSequenceInputs(gs) {
    const container = $('row-pos-width-seq');
    container.innerHTML = '';
    for (let i = 0; i < gs.nBack; i++) {
      const row = document.createElement('label');
      row.className = 'qb-width-seq-item';
      const val = gs.positionWidthSequence[i] ?? 1;
      row.innerHTML = `<span>#${i + 1}:</span><input type="range" min="1" max="4" step="1" value="${val}" data-wseq-idx="${i}" /><output>${val}</output>`;
      const slider = row.querySelector('input');
      const out = row.querySelector('output');
      slider.addEventListener('input', () => {
        const nextVal = Number(slider.value);
        gs.positionWidthSequence[i] = nextVal;
        out.textContent = String(nextVal);
        persistSettings();
        refreshPreviewGame();
        syncUI();
      });
      container.appendChild(row);
    }
  }

  function renderTallyButtons(maxCount) {
    const wrap = $('tally-keys');
    wrap.innerHTML = '';
    for (let c = 0; c <= maxCount; c++) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'qb-tally-btn';
      btn.dataset.count = String(c);
      btn.textContent = String(c);
      btn.tabIndex = -1;
      btn.addEventListener('pointerdown', (e) => {
        e.preventDefault();
        handleTallyInput(c);
      });
      wrap.appendChild(btn);
    }
  }

  function updateRangeFills() {
    sidebar.querySelectorAll('input[type="range"]').forEach((slider) => {
      const min = Number(slider.min || 0);
      const max = Number(slider.max || 100);
      const val = Number(slider.value || min);
      const pct = max > min ? ((val - min) / (max - min)) * 100 : 0;
      slider.style.setProperty('--pct', `${Math.max(0, Math.min(100, pct)).toFixed(2)}%`);
    });
  }

  function syncUI() {
    const gs = getGs();
    const mode = settings.mode;
    const tally = isTallyMode(mode);
    const meta = isPlaying ? activeMeta : previewGame?.meta;

    // Theme & responsive body class
    document.documentElement.dataset.theme = settings.theme;
    document.body.classList.toggle('dark', settings.theme === 'dark');
    document.body.classList.toggle('light', settings.theme === 'light');
    document.body.classList.toggle('is-mobile', isMobile);
    $('theme-icon-moon').hidden = settings.theme === 'light';
    $('theme-icon-sun').hidden = settings.theme !== 'light';

    // Configure Morphing WebGL 3D / Classic CSS 3D / 2D / Visual Crank / Audio Tally scene
    scene.configure({
      theme: settings.theme,
      mode,
      grid: gs.grid,
      rotationSpeed: settings.rotationSpeed,
      morphEnabled: settings.morphEnabled,
      morphSpeed: settings.morphSpeed,
      morphFx: settings.morphFx,
      isMobile
    });

    // Topbar center
    $('header-n').textContent = `N = ${gs.nBack}`;
    const showW = mode === 'tally';
    $('header-w').hidden = !showW;
    if (showW) {
      const wLabel = gs.enablePositionWidthSequence
        ? gs.positionWidthSequence.slice(0, gs.nBack).join(',')
        : String(gs.positionWidth);
      $('header-w').textContent = `W = ${wLabel}`;
    }
    const titleLower = (meta?.title || mode).toLowerCase();
    const displayTitle = titleLower.startsWith('tally ')
      ? 'TALLY'
      : titleLower.startsWith('vtally ')
        ? 'VTALLY'
        : titleLower.startsWith('atally ')
          ? 'ATALLY'
          : titleLower.toUpperCase();
    $('header-title').textContent = displayTitle;

    // Topbar Today & Last stats
    const todaySec = computeTodayPlayTimeSeconds();
    const todayEl = $('header-today');
    todayEl.hidden = isPlaying || isMobile || todaySec <= 0;
    if (!todayEl.hidden) todayEl.textContent = `Today: ${formatPlayTime(todaySec)}`;

    const lastEl = $('header-last');
    const mobileLastEl = $('header-mobile-last');
    const hasLast = Boolean(lastCompletedGame && lastCompletedGame.total);
    lastEl.hidden = isPlaying || isMobile || !hasLast;
    mobileLastEl.hidden = !isMobile || !hasLast;
    if (hasLast) {
      const pct = Math.round(lastCompletedGame.total.percent * 100);
      const avgText = lastCompletedGame.total.averageTrialTime
        ? ` (${(lastCompletedGame.total.averageTrialTime / 1000).toFixed(2)}s/t)`
        : '';
      lastEl.textContent = `Last: ${pct}%${avgText}`;
      mobileLastEl.textContent = `${pct}%${avgText}`;
    }

    // Mode pill color & label
    modePill.className = `qb-mode-pill mode-bg-${mode}`;
    $('mode-label').textContent = MODE_DISPLAY_NAMES[mode];
    $('tally-info-inline').hidden = !tally;
    $('atally-info-extra').hidden = mode !== 'atally';

    // N-back & Variable N-Back popup
    $('set-nback').value = String(gs.nBack);
    $('val-nback').textContent = String(gs.nBack);
    $('var-n-wrap').hidden = tally;
    const isVarN = gs.rules === 'variable';
    $('set-var-n').checked = isVarN;
    $('var-n-dot').hidden = !isVarN;

    // Trial time (hidden in tally modes)
    $('row-trial-time').hidden = tally;
    $('set-trial-time').value = String(gs.trialTime);
    $('val-trial-time').textContent = `${gs.trialTime}ms`;

    // Num trials, Match chance, Interference
    $('set-num-trials').value = String(gs.numTrials);
    $('set-match-chance').value = String(gs.matchChance);
    $('val-match-chance').textContent = `${gs.matchChance}%`;
    $('set-interference').value = String(gs.interference);
    $('val-interference').textContent = `${gs.interference}%`;

    // Grid
    $('row-grid').hidden = mode === 'vtally' || mode === 'atally';
    $('set-grid').value = gs.grid;

    // Tally width controls
    const showTallyWidth = mode === 'tally' || mode === 'vtally';
    $('row-tally-width').hidden = !showTallyWidth;
    if (showTallyWidth) {
      $('set-width-seq-enable').checked = gs.enablePositionWidthSequence;
      $('row-pos-width').hidden = gs.enablePositionWidthSequence;
      $('set-pos-width').value = String(gs.positionWidth);
      $('val-pos-width').textContent = String(gs.positionWidth);
      $('row-pos-width-seq').hidden = !gs.enablePositionWidthSequence;
      if (gs.enablePositionWidthSequence) renderWidthSequenceInputs(gs);
    }

    // Modality toggles & selects per mode
    const isCustom = mode === 'custom' || mode === 'customB';
    const showAudioRow = mode !== 'vtally';
    const showAudioToggle = isCustom || mode === 'tally';
    $('row-audio').hidden = !showAudioRow;
    $('row-audio').classList.toggle('has-toggle', showAudioToggle);
    $('chk-audio').hidden = !showAudioToggle;
    $('chk-audio').checked = gs.enableAudio;
    $('set-audio').value = gs.audioSource;

    const showColorRow = mode === 'quad' || isCustom || mode === 'vtally';
    const showColorToggle = isCustom || mode === 'vtally';
    $('row-color').hidden = !showColorRow;
    $('row-color').classList.toggle('has-toggle', showColorToggle);
    $('chk-color').hidden = !showColorToggle;
    $('chk-color').checked = gs.enableColor;
    $('set-color').value = gs.colorSource;

    const showShapeRow = mode === 'quad' || isCustom || mode === 'vtally';
    const showShapeToggle = isCustom || mode === 'vtally';
    $('row-shape').hidden = !showShapeRow;
    $('row-shape').classList.toggle('has-toggle', showShapeToggle);
    $('chk-shape').hidden = !showShapeToggle;
    $('chk-shape').checked = gs.enableShape;
    $('set-shape').value = gs.shapeSource;

    const showImageRow = isCustom || mode === 'vtally';
    $('row-image').hidden = !showImageRow;
    $('row-image').classList.toggle('has-toggle', showImageRow);
    $('chk-image').checked = gs.enableImage;
    $('set-image').value = gs.imageSource;

    // Feedback, Rotation speed, and Morphing grid controls
    $('set-feedback').value = settings.feedback;
    $('row-rotation').hidden = mode === 'vtally' || mode === 'atally';
    $('set-rotation').value = String(settings.rotationSpeed);
    $('set-rotation-num').value = String(settings.rotationSpeed);

    const showMorphControls = mode !== 'vtally' && mode !== 'atally' && gs.grid !== 'static2D';
    $('row-morph-section').hidden = !showMorphControls;
    $('set-morph-enabled').checked = settings.morphEnabled;
    $('morph-group').classList.toggle('is-disabled', !settings.morphEnabled);
    $('set-morph-speed').value = String(settings.morphSpeed);
    $('val-morph-speed').textContent = String(settings.morphSpeed);
    $('set-morph-fx').value = settings.morphFx;

    // Auto progression (hidden in tally modes)
    $('row-autoprog-section').hidden = tally;
    $('set-autoprog').checked = settings.enableAutoProgression;
    $('autoprog-group').classList.toggle('is-disabled', !settings.enableAutoProgression);
    $('set-win-thresh').value = String(settings.successCriteria);
    $('val-win-thresh').textContent = `${settings.successCriteria}%`;
    $('set-win-after').value = String(settings.successComboRequired);
    $('val-win-after').textContent = `${settings.successComboRequired} in a row`;
    $('set-lose-thresh').value = String(settings.failureCriteria);
    $('val-lose-thresh').textContent = `${settings.failureCriteria}%`;
    $('set-lose-after').value = String(settings.failureComboRequired);
    $('val-lose-after').textContent = `${settings.failureComboRequired} in a row`;

    // Standard vs Tally HUD
    $('standard-hud').hidden = tally;
    $('tally-hud').hidden = !tally;

    // Play / Stop buttons
    const playLabel = isPlaying ? 'Stop' : 'Play';
    $('play-btn').textContent = playLabel;
    $('tally-play-btn').textContent = playLabel;

    // Standard modality flank buttons + post-game inline scores
    const useImage = gs.enableImage;
    btnMap.color.hidden = useImage;
    btnMap.color.disabled = !gs.enableColor || useImage;
    btnMap.position.disabled = false;
    $('label-shape').textContent = useImage ? 'Image' : 'Shape';
    btnMap.shape.dataset.modality = useImage ? 'image' : 'shape';
    btnMap.shape.disabled = useImage ? false : !gs.enableShape;
    btnMap.audio.disabled = !gs.enableAudio;

    // Hotkey labels
    for (const k of ['position', 'color', 'shape', 'audio']) {
      const hk = (settings.hotkeys[k] || DEFAULT_HOTKEYS[k]).toUpperCase();
      $(`key-${k}`).textContent = hk;
      $(`help-key-${k}`).textContent = hk;
      $(`rebind-${k}`).textContent = listeningKeyMod === k ? '...' : hk;
      $(`rebind-${k}`).classList.toggle('is-listening', listeningKeyMod === k);
    }

    // Inline post-game scores right inside flank buttons (only when idle & completed game exists)
    const scores = !isPlaying && lastCompletedGame?.scores ? lastCompletedGame.scores : null;
    for (const [btnKey, scoreKey] of [
      ['position', 'position'],
      ['color', 'color'],
      ['shape', useImage ? 'image' : 'shape'],
      ['audio', 'audio']
    ]) {
      const el = $(`score-${btnKey}`);
      const sc = scores?.[scoreKey];
      if (sc && sc.possible !== undefined) {
        const pct = Math.round(sc.percent * 100);
        el.innerHTML = `<span>${sc.hits}/${sc.possible}</span><span>${pct}%</span>`;
      } else {
        el.innerHTML = '';
      }
    }

    // Tally buttons
    if (tally) {
      const maxCount = meta?.tags?.length ?? getMaxTallyWidth(gs);
      if ($('tally-keys').children.length !== maxCount + 1) {
        renderTallyButtons(maxCount);
      }
    }

    // Trial counter display (exact feedback visibility rule: only shown when feedback === 'show')
    const showCounter = settings.feedback === 'show';
    const remaining = isPlaying
      ? Math.max(0, activeTrials.length - trialIndex)
      : (previewGame?.trials?.length ?? gs.numTrials);
    const counterText = showCounter ? String(remaining) : '';
    $('desktop-counter').textContent = counterText;
    $('mobile-counter').textContent = counterText;
    $('tally-counter').textContent = counterText;

    updateRangeFills();
  }

  function setSidebarOpen(open) {
    sidebar.hidden = !open;
    sidebarToggle.setAttribute('aria-expanded', String(open));
    $('sidebar-icon-closed').hidden = open;
    $('sidebar-icon-open').hidden = !open;
    if (!open) {
      modeDropdown.hidden = true;
      varNPopup.hidden = true;
    }
  }

  function closeAllModals() {
    for (const id of ['help-modal', 'stats-modal', 'keybindings-modal', 'tally-info-modal']) {
      const dlg = $(id);
      if (dlg?.open) dlg.close();
    }
    listeningKeyMod = null;
  }

  // Cancellable promise helpers (matching Quad Box's exact z/V cancellation pattern)
  function waitCancelable(ms) {
    let timerId;
    let rejectFn;
    const promise = new Promise((resolve, reject) => {
      rejectFn = reject;
      timerId = window.setTimeout(() => {
        timerId = undefined;
        resolve();
      }, ms);
    });
    const cancel = () => {
      if (timerId !== undefined) {
        clearTimeout(timerId);
        timerId = undefined;
        rejectFn(new Error('Game cancelled'));
      }
    };
    cancellers.push(cancel);
    return promise;
  }

  function wrapCancelable(innerPromise) {
    let cancelFn;
    const promise = new Promise((resolve, reject) => {
      cancelFn = () => reject(new Error('Game cancelled'));
      innerPromise.then(resolve, reject);
    });
    cancellers.push(cancelFn);
    return promise;
  }

  function cancelPendingWaits() {
    const list = cancellers;
    cancellers = [];
    for (const fn of list) {
      try { fn(); } catch { /* ignore */ }
    }
  }

  function checkLateFailuresForCurrentTrial() {
    if (!activeMeta || trialIndex >= activeTrials.length) return;
    const trial = activeTrials[trialIndex];
    const resp = activeResponses[trialIndex];
    const updates = {};
    for (const tag of activeMeta.tags) {
      if (trial.matches.includes(tag) && !(tag in resp)) {
        resp[tag] = false;
        updates[tag] = 'late-failure';
      } else {
        updates[tag] = 'blank';
      }
    }
    applyStandardFeedback(updates);
  }

  async function runStandardTrial(index) {
    if (!isPlaying) return;
    if (index >= activeTrials.length) {
      await waitCancelable(700);
      await stopSession('completed');
      return;
    }

    trialIndex = index;
    const trial = activeTrials[index];
    const nextTrial = index < activeTrials.length - 1 ? activeTrials[index + 1] : null;
    syncUI();

    // INSTANTLY show cube stimulus (highlight = true)
    scene.renderTrial({ trial, nextTrial, highlight: true, flash: false, trialIndex: index });

    const gs = getGs();
    const audioDone = trial.audio ? wrapCancelable(audio.play(trial.audio)) : Promise.resolve();
    const hideDelay = getHighlightDurationMs(gs.trialTime);
    const hideDone = waitCancelable(hideDelay).then(() => {
      // INSTANTLY vanish cube stimulus (highlight = false -> display: none)
      scene.renderTrial({ trial, nextTrial, highlight: false, flash: false, trialIndex: index });
    });
    const trialDone = waitCancelable(gs.trialTime);

    await Promise.all([audioDone, hideDone, trialDone]);
    checkLateFailuresForCurrentTrial();
    await runStandardTrial(index + 1);
  }

  async function flashTallyStimulus(trial, nextTrial, index) {
    scene.renderTrial({ trial, nextTrial, highlight: true, flash: true, trialIndex: index });
    try {
      await waitCancelable(350);
    } catch {
      return;
    }
    scene.renderTrial({ trial, nextTrial, highlight: true, flash: false, trialIndex: index });
  }

  function presentTallyTrial(index) {
    cancelPendingWaits();
    if (index >= activeTrials.length) {
      stopSession('completed');
      return;
    }
    trialIndex = index;
    const trial = activeTrials[index];
    const nextTrial = index < activeTrials.length - 1 ? activeTrials[index + 1] : null;
    syncUI();
    flashTallyStimulus(trial, nextTrial, index);
    if (trial.audio) {
      audio.play(trial.audio);
    }
  }

  function handleStandardInput(modality) {
    if (!isPlaying || !activeMeta) return;
    if (trialIndex < activeMeta.nBack) return;
    const trial = activeTrials[trialIndex];
    const resp = activeResponses[trialIndex];
    if (!trial || !resp || !(modality in trial) || modality in resp) return;

    const isMatch = trial.matches.includes(modality);
    resp[modality] = isMatch;
    applyStandardFeedback({ [modality]: isMatch ? 'success' : 'failure' });
  }

  function handleTallyInput(count) {
    if (!isPlaying || !activeMeta) return;
    if (trialIndex >= activeResponses.length) return;
    if (activeResponses[trialIndex].success !== undefined) return;

    if (trialIndex < activeMeta.nBack) {
      presentTallyTrial(trialIndex + 1);
      return;
    }

    clearAllButtonFeedback();
    const actualCount = activeTrials[trialIndex].matches.length;
    const success = count === actualCount;
    activeResponses[trialIndex] = { success, count: actualCount };

    if (success) {
      applyTallyFeedback({ [count]: 'success' });
    } else {
      applyTallyFeedback({ [count]: 'failure', [actualCount]: 'success' });
    }
    presentTallyTrial(trialIndex + 1);
  }

  async function startSession() {
    if (isPlaying) return;
    closeAllModals();
    setSidebarOpen(false);
    clearAllButtonFeedback();
    audio.stopAll();
    cancelPendingWaits();

    await shapeLibrary.load();

    const gs = getGs();
    const game = previewGame || generateGameForMode(gs, settings.mode);
    activeTrials = structuredClone(game.trials);
    activeMeta = { ...game.meta };
    activeResponses = activeTrials.map(() => ({}));
    trialIndex = 0;
    sessionStartMs = Date.now();
    isPlaying = true;
    document.body.dataset.state = 'playing';

    if (gs.enableAudio || settings.mode === 'atally') {
      audio.cacheAudioSource(gs.audioSource);
    }

    syncUI();

    if (isTallyMode(settings.mode)) {
      presentTallyTrial(0);
      return;
    }

    // Standard N-back: preload trial 0, wait exact 700ms pause before trial 0 appears
    scene.renderTrial({ trial: {}, nextTrial: activeTrials[0], highlight: false, flash: false });
    try {
      await waitCancelable(700);
      await runStandardTrial(0);
    } catch (err) {
      if (err?.message !== 'Game cancelled') throw err;
    }
  }

  async function stopSession(status) {
    if (!isPlaying) return;
    const endedAt = Date.now();
    const meta = activeMeta;
    const responses = status === 'completed' ? activeResponses : activeResponses.slice(0, trialIndex);
    const completedCount = status === 'completed' ? activeTrials.length : trialIndex;
    const tally = isTallyMode(settings.mode);

    isPlaying = false;
    document.body.dataset.state = 'idle';
    cancelPendingWaits();
    audio.stopAll();
    scene.clearStimulus();
    clearAllButtonFeedback();

    // Only record if more than nBack trials occurred (exact Quad Box rule)
    if (meta && completedCount > meta.nBack) {
      const record = tally
        ? scoreTallySession(meta, responses, status, { start: sessionStartMs, timestamp: endedAt })
        : scoreStandardSession(meta, responses, status, { start: sessionStartMs, timestamp: endedAt });

      history.unshift(record);
      persistHistory();
      lastCompletedGame = status === 'completed' ? record : null;

      if (status === 'completed' && !tally) {
        const prog = evaluateAutoProgression(settings, meta, history);
        if (prog.action !== 'none' && prog.nextN !== getGs().nBack) {
          getGs().nBack = prog.nextN;
          persistSettings();
          history.unshift({ ...meta, status: 'tombstone', timestamp: Date.now() });
          persistHistory();
          flashAutoProgressionHeader(prog.action);
        }
      }
    }

    activeTrials = [];
    activeMeta = null;
    activeResponses = [];
    trialIndex = 0;
    refreshPreviewGame();
    syncUI();
  }

  function cycleEnabledMode(dir) {
    if (isPlaying) return;
    const enabled = [...settings.enabledModes].sort((a, b) => ALL_MODES.indexOf(a) - ALL_MODES.indexOf(b));
    if (enabled.length <= 1) return;
    let idx = enabled.indexOf(settings.mode);
    if (idx === -1) idx = 0;
    else idx = (idx + dir + enabled.length) % enabled.length;
    settings.mode = enabled[idx];
    persistSettings();
    refreshPreviewGame();
    syncUI();
  }

  // --- Stats Table, Progress Chart & Activity Heatmap ---
  function renderStatsModal() {
    const showCancelled = $('show-cancelled').checked;
    const visible = history.filter((g) => {
      if (g.status === 'tombstone') return false;
      return showCancelled || g.status === 'completed';
    });

    const tbody = $('stats-tbody');
    tbody.innerHTML = '';
    if (!visible.length) {
      tbody.innerHTML = '<tr><td colspan="9" class="qb-stats-empty">No games recorded yet.</td></tr>';
    } else {
      for (const item of visible.slice(0, 80)) {
        const pctOf = (k) => {
          const s = item.scores?.[k];
          return s && s.possible !== undefined ? `${Math.round(s.percent * 100)}%` : '—';
        };
        const totalPct = item.total ? `${Math.round(item.total.percent * 100)}%` : '—';
        const durMs = item.start && item.timestamp > item.start
          ? item.timestamp - item.start
          : (item.completedTrials || 0) * (item.trialTime || 2500);
        const label = `${item.nBack}-back ${(item.title || '').toUpperCase()}${item.status === 'cancelled' ? ' (cancelled)' : ''}`;
        const tr = document.createElement('tr');
        tr.innerHTML = `
          <td>${formatHistoryDate(item.timestamp)}</td>
          <td>${label}</td>
          <td>${totalPct}</td>
          <td>${pctOf('position')}</td>
          <td>${pctOf('audio')}</td>
          <td>${pctOf('color')}</td>
          <td>${pctOf('shape')}</td>
          <td>${pctOf('image')}</td>
          <td>${formatDurationShort(durMs)}</td>
        `;
        tbody.appendChild(tr);
      }
    }

    renderProgressChart(visible);
    renderActivityGraph();
  }

  function renderProgressChart(rows) {
    const wrap = $('progress-chart-wrap');
    const ordered = [...rows].reverse().slice(-30);
    if (!ordered.length) {
      wrap.innerHTML = '<p class="qb-note">Complete a game to plot your N-back level and accuracy history.</p>';
      return;
    }

    const w = 820;
    const h = 230;
    const padL = 44;
    const padR = 44;
    const padT = 18;
    const padB = 30;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;

    const xAt = (i) => padL + (ordered.length === 1 ? plotW / 2 : (i / (ordered.length - 1)) * plotW);
    const yAcc = (pct) => padT + plotH - (Math.max(0, Math.min(100, pct)) / 100) * plotH;
    const maxN = Math.max(4, ...ordered.map((r) => r.nBack || 2));
    const yN = (n) => padT + plotH - ((n - 1) / Math.max(1, maxN - 1)) * plotH;

    const gridLines = [0, 25, 50, 75, 100].map((pct) => {
      const y = yAcc(pct).toFixed(1);
      return `<line x1="${padL}" y1="${y}" x2="${w - padR}" y2="${y}" stroke="var(--hairline)" stroke-dasharray="3 3"/><text x="${padL - 8}" y="${Number(y) + 4}" text-anchor="end" fill="var(--muted)" font-size="11">${pct}%</text>`;
    }).join('');

    const accPoints = ordered.map((r, i) => `${xAt(i).toFixed(1)},${yAcc((r.total?.percent ?? 0) * 100).toFixed(1)}`).join(' ');
    const nPoints = ordered.map((r, i) => `${xAt(i).toFixed(1)},${yN(r.nBack || 2).toFixed(1)}`).join(' ');

    const accDots = ordered.map((r, i) => {
      const pct = Math.round((r.total?.percent ?? 0) * 100);
      return `<circle cx="${xAt(i).toFixed(1)}" cy="${yAcc(pct).toFixed(1)}" r="4" fill="#38bdf8"><title>${r.nBack}-back ${(r.title || '').toUpperCase()}: ${pct}%</title></circle>`;
    }).join('');

    const nDots = ordered.map((r, i) => {
      return `<circle cx="${xAt(i).toFixed(1)}" cy="${yN(r.nBack || 2).toFixed(1)}" r="3.5" fill="#fb7185"><title>N = ${r.nBack}</title></circle>`;
    }).join('');

    wrap.innerHTML = `
      <svg class="qb-chart-svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="Accuracy and N-back progress chart">
        ${gridLines}
        <polyline fill="none" stroke="#38bdf8" stroke-width="2" points="${accPoints}" />
        <polyline fill="none" stroke="#fb7185" stroke-width="1.8" stroke-dasharray="4 3" points="${nPoints}" />
        ${accDots}
        ${nDots}
        <text x="${padL}" y="${h - 6}" fill="#38bdf8" font-size="11">● Accuracy (%)</text>
        <text x="${padL + 118}" y="${h - 6}" fill="#fb7185" font-size="11">● N-Back (1–${maxN})</text>
      </svg>
    `;
  }

  function renderActivityGraph() {
    const wrap = $('activity-graph-wrap');
    const counts = new Map();
    for (const item of history) {
      if (item.status === 'tombstone') continue;
      const key = getActivityDayKey(item.timestamp);
      counts.set(key, (counts.get(key) || 0) + 1);
    }

    const days = 84;
    const today = new Date();
    today.setHours(12, 0, 0, 0);
    const cells = [];
    for (let offset = days - 1; offset >= 0; offset--) {
      const d = new Date(today.getTime() - offset * 86400000);
      const key = getActivityDayKey(d.getTime());
      const count = counts.get(key) || 0;
      const level = count === 0 ? 0 : count === 1 ? 1 : count <= 3 ? 2 : count <= 6 ? 3 : 4;
      cells.push(`<div class="qb-activity-cell" data-level="${level}" title="${key}: ${count} game${count === 1 ? '' : 's'}"></div>`);
    }
    wrap.innerHTML = `<p class="qb-activity-title">Recent Activity (last ${days} days)</p><div class="qb-activity-grid">${cells.join('')}</div>`;
  }

  // --- Wire UI Events ---
  sidebarToggle.addEventListener('click', (e) => {
    e.stopPropagation();
    setSidebarOpen(sidebar.hidden);
  });

  // Click outside closes sidebar, mode dropdown, and variable N-back popup
  document.addEventListener('click', (e) => {
    if (!modeDropdown.hidden && !e.target.closest('.qb-mode-pill-wrap')) {
      modeDropdown.hidden = true;
      modePill.setAttribute('aria-expanded', 'false');
    }
    if (!varNPopup.hidden && !e.target.closest('#var-n-wrap')) {
      varNPopup.hidden = true;
      varNToggle.setAttribute('aria-expanded', 'false');
    }
    if (!sidebar.hidden && !sidebar.contains(e.target) && !sidebarToggle.contains(e.target)) {
      const anyModalOpen = ['help-modal', 'stats-modal', 'keybindings-modal', 'tally-info-modal'].some((id) => $(id)?.open);
      if (!anyModalOpen) setSidebarOpen(false);
    }
  });

  $('theme-toggle').addEventListener('click', () => {
    settings.theme = settings.theme === 'dark' ? 'light' : 'dark';
    persistSettings();
    syncUI();
  });

  $('mode-prev').addEventListener('click', () => cycleEnabledMode(-1));
  $('mode-next').addEventListener('click', () => cycleEnabledMode(1));
  modePill.addEventListener('click', (e) => {
    e.stopPropagation();
    const opening = modeDropdown.hidden;
    if (opening) renderModeDropdown();
    modeDropdown.hidden = !opening;
    modePill.setAttribute('aria-expanded', String(opening));
  });

  $('tally-info-inline').addEventListener('click', (e) => {
    e.stopPropagation();
    $('tally-info-modal').showModal();
  });

  varNToggle.addEventListener('click', (e) => {
    e.stopPropagation();
    const opening = varNPopup.hidden;
    varNPopup.hidden = !opening;
    varNToggle.setAttribute('aria-expanded', String(opening));
  });

  $('set-var-n').addEventListener('change', (e) => {
    getGs().rules = e.target.checked ? 'variable' : 'none';
    persistSettings();
    refreshPreviewGame();
    syncUI();
  });

  $('set-nback').addEventListener('input', (e) => {
    getGs().nBack = Number(e.target.value);
    persistSettings();
    refreshPreviewGame();
    syncUI();
  });

  $('set-trial-time').addEventListener('input', (e) => {
    getGs().trialTime = Number(e.target.value);
    persistSettings();
    refreshPreviewGame();
    syncUI();
  });

  $('set-num-trials').addEventListener('input', (e) => {
    const val = Number(e.target.value);
    if (Number.isFinite(val) && val >= 10 && val <= 999) {
      getGs().numTrials = Math.round(val);
      persistSettings();
      refreshPreviewGame();
      syncUI();
    }
  });

  $('set-num-trials').addEventListener('change', (e) => {
    getGs().numTrials = Number(e.target.value);
    persistSettings();
    refreshPreviewGame();
    syncUI();
  });

  $('set-match-chance').addEventListener('input', (e) => {
    getGs().matchChance = Number(e.target.value);
    persistSettings();
    refreshPreviewGame();
    syncUI();
  });

  $('set-interference').addEventListener('input', (e) => {
    getGs().interference = Number(e.target.value);
    persistSettings();
    refreshPreviewGame();
    syncUI();
  });

  $('set-grid').addEventListener('change', (e) => {
    getGs().grid = e.target.value;
    persistSettings();
    refreshPreviewGame();
    syncUI();
  });

  $('set-width-seq-enable').addEventListener('change', (e) => {
    getGs().enablePositionWidthSequence = e.target.checked;
    persistSettings();
    refreshPreviewGame();
    syncUI();
  });

  $('set-pos-width').addEventListener('input', (e) => {
    getGs().positionWidth = Number(e.target.value);
    persistSettings();
    refreshPreviewGame();
    syncUI();
  });

  $('chk-audio').addEventListener('change', (e) => {
    getGs().enableAudio = e.target.checked;
    persistSettings();
    refreshPreviewGame();
    syncUI();
  });

  $('set-audio').addEventListener('change', (e) => {
    getGs().audioSource = e.target.value;
    persistSettings();
    refreshPreviewGame();
    syncUI();
  });

  $('chk-color').addEventListener('change', (e) => {
    const gs = getGs();
    gs.enableColor = e.target.checked;
    if (gs.enableColor) gs.enableImage = false;
    persistSettings();
    refreshPreviewGame();
    syncUI();
  });

  $('set-color').addEventListener('change', (e) => {
    getGs().colorSource = e.target.value;
    persistSettings();
    refreshPreviewGame();
    syncUI();
  });

  $('chk-shape').addEventListener('change', (e) => {
    const gs = getGs();
    gs.enableShape = e.target.checked;
    if (gs.enableShape) gs.enableImage = false;
    persistSettings();
    refreshPreviewGame();
    syncUI();
  });

  $('set-shape').addEventListener('change', (e) => {
    getGs().shapeSource = e.target.value;
    persistSettings();
    refreshPreviewGame();
    syncUI();
  });

  $('chk-image').addEventListener('change', (e) => {
    const gs = getGs();
    gs.enableImage = e.target.checked;
    if (gs.enableImage) {
      gs.enableColor = false;
      gs.enableShape = false;
    }
    persistSettings();
    refreshPreviewGame();
    syncUI();
  });

  $('set-image').addEventListener('change', (e) => {
    getGs().imageSource = e.target.value;
    persistSettings();
    refreshPreviewGame();
    syncUI();
  });

  $('set-feedback').addEventListener('change', (e) => {
    settings.feedback = e.target.value;
    persistSettings();
    clearAllButtonFeedback();
    syncUI();
  });

  $('set-rotation').addEventListener('input', (e) => {
    settings.rotationSpeed = Number(e.target.value);
    persistSettings();
    syncUI();
  });

  $('set-rotation-num').addEventListener('input', (e) => {
    settings.rotationSpeed = Number(e.target.value);
    persistSettings();
    syncUI();
  });

  $('set-morph-enabled').addEventListener('change', (e) => {
    settings.morphEnabled = e.target.checked;
    persistSettings();
    syncUI();
  });

  $('set-morph-speed').addEventListener('input', (e) => {
    settings.morphSpeed = Number(e.target.value);
    persistSettings();
    syncUI();
  });

  $('set-morph-fx').addEventListener('change', (e) => {
    settings.morphFx = e.target.value;
    persistSettings();
    syncUI();
  });

  $('set-autoprog').addEventListener('change', (e) => {
    settings.enableAutoProgression = e.target.checked;
    persistSettings();
    syncUI();
  });

  $('set-win-thresh').addEventListener('input', (e) => {
    settings.successCriteria = Number(e.target.value);
    if (settings.failureCriteria > settings.successCriteria) {
      settings.failureCriteria = settings.successCriteria;
    }
    persistSettings();
    syncUI();
  });

  $('set-win-after').addEventListener('input', (e) => {
    settings.successComboRequired = Number(e.target.value);
    persistSettings();
    syncUI();
  });

  $('set-lose-thresh').addEventListener('input', (e) => {
    settings.failureCriteria = Number(e.target.value);
    if (settings.successCriteria < settings.failureCriteria) {
      settings.successCriteria = settings.failureCriteria;
    }
    persistSettings();
    syncUI();
  });

  $('set-lose-after').addEventListener('input', (e) => {
    settings.failureComboRequired = Number(e.target.value);
    persistSettings();
    syncUI();
  });

  // Play / Stop controls (prevent Space/Enter double-trigger when focused)
  for (const id of ['play-btn', 'tally-play-btn']) {
    const el = $(id);
    el.addEventListener('click', () => {
      if (isPlaying) stopSession('cancelled');
      else startSession();
    });
    el.addEventListener('keydown', (e) => e.preventDefault());
    el.addEventListener('keyup', (e) => e.preventDefault());
  }

  // Stimulus match buttons (click + touch-slide support matching Quad Box)
  for (const btn of Object.values(btnMap)) {
    btn.addEventListener('click', () => {
      handleStandardInput(btn.dataset.modality);
    });
  }

  const handleTouchHit = (touches) => {
    for (const touch of touches) {
      const el = document.elementFromPoint(touch.clientX, touch.clientY);
      const btn = el?.closest?.('.stimulus-button');
      if (btn && !btn.disabled) {
        handleStandardInput(btn.dataset.modality);
      }
    }
  };
  document.addEventListener('touchstart', (e) => handleTouchHit(e.changedTouches), { passive: true });
  document.addEventListener('touchmove', (e) => handleTouchHit(e.touches), { passive: true });

  // Modals & Tabs
  $('help-btn').addEventListener('click', () => {
    $('reset-status').textContent = '';
    $('help-modal').showModal();
  });

  $('stats-btn').addEventListener('click', () => {
    renderStatsModal();
    $('stats-modal').showModal();
  });

  $('show-cancelled').addEventListener('change', renderStatsModal);

  $('keybindings-open').addEventListener('click', () => {
    listeningKeyMod = null;
    syncUI();
    $('keybindings-modal').showModal();
  });

  document.querySelectorAll('[data-close-modal]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const dlg = $(btn.dataset.closeModal);
      if (dlg?.open) dlg.close();
      listeningKeyMod = null;
      syncUI();
    });
  });

  function bindTabPair(tabA, panelA, tabB, panelB) {
    const activate = (isA) => {
      tabA.classList.toggle('is-active', isA);
      tabA.setAttribute('aria-selected', String(isA));
      panelA.hidden = !isA;
      tabB.classList.toggle('is-active', !isA);
      tabB.setAttribute('aria-selected', String(!isA));
      panelB.hidden = isA;
    };
    tabA.addEventListener('click', () => activate(true));
    tabB.addEventListener('click', () => activate(false));
  }
  bindTabPair($('tab-howto'), $('panel-howto'), $('tab-reset'), $('panel-reset'));
  bindTabPair($('tab-recent'), $('panel-recent'), $('tab-chart'), $('panel-chart'));

  $('reset-app-btn').addEventListener('click', () => {
    settings = createDefaultSettings();
    history = [];
    lastCompletedGame = null;
    persistSettings();
    persistHistory();
    refreshPreviewGame();
    syncUI();
    $('reset-status').textContent = 'All settings and game history have been reset.';
  });

  document.querySelectorAll('[data-rebind]').forEach((btn) => {
    btn.addEventListener('click', () => {
      listeningKeyMod = btn.dataset.rebind;
      syncUI();
    });
  });

  $('reset-keybindings').addEventListener('click', () => {
    settings.hotkeys = { ...DEFAULT_HOTKEYS };
    listeningKeyMod = null;
    persistSettings();
    syncUI();
  });

  // Global keyboard shortcuts (exact Quad Box mapping)
  document.addEventListener('keydown', (e) => {
    if (e.repeat) return;

    if (listeningKeyMod) {
      e.preventDefault();
      if (e.key === 'Escape') {
        listeningKeyMod = null;
        syncUI();
        return;
      }
      const key = e.key.toUpperCase();
      if (key.length === 1 && /[A-Z0-9]/.test(key)) {
        for (const k of ['position', 'color', 'shape', 'audio']) {
          if (k !== listeningKeyMod && settings.hotkeys[k] === key) {
            settings.hotkeys[k] = settings.hotkeys[listeningKeyMod];
          }
        }
        settings.hotkeys[listeningKeyMod] = key;
        listeningKeyMod = null;
        persistSettings();
        syncUI();
      }
      return;
    }

    const tag = document.activeElement?.tagName;
    const isInputFocused = tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA';
    const anyModalOpen = ['help-modal', 'stats-modal', 'keybindings-modal', 'tally-info-modal'].some((id) => $(id)?.open);

    if (e.code === 'Escape') {
      if (anyModalOpen) {
        closeAllModals();
        return;
      }
      if (isPlaying) {
        e.preventDefault();
        stopSession('cancelled');
        return;
      }
      if (!sidebar.hidden) setSidebarOpen(false);
      return;
    }

    if (isInputFocused || anyModalOpen) return;

    if (e.code === 'Space') {
      e.preventDefault();
      if (!isPlaying) startSession();
      return;
    }

    if (e.code === 'PageDown') {
      e.preventDefault();
      cycleEnabledMode(1);
      return;
    }

    if (e.code === 'PageUp') {
      e.preventDefault();
      cycleEnabledMode(-1);
      return;
    }

    if (isPlaying) {
      if (isTallyMode(settings.mode)) {
        const maxCount = activeMeta?.tags?.length ?? 0;
        if (/^[0-9]$/.test(e.key)) {
          const val = Number(e.key);
          if (val >= 0 && val <= maxCount) {
            e.preventDefault();
            handleTallyInput(val);
          }
        }
      } else {
        const upper = e.key.toUpperCase();
        for (const [field, hotkey] of Object.entries(settings.hotkeys)) {
          if (hotkey.toUpperCase() === upper) {
            e.preventDefault();
            handleStandardInput(field);
            if (field === 'shape') handleStandardInput('image');
          }
        }
      }
    }
  });

  const handleResize = () => {
    const nextMobile = window.innerWidth * 1.13 < window.innerHeight;
    if (nextMobile !== isMobile) {
      isMobile = nextMobile;
      syncUI();
    }
  };
  window.addEventListener('resize', handleResize);
  window.addEventListener('orientationchange', handleResize);

  window.addEventListener('beforeunload', () => {
    cancelPendingWaits();
    audio.stopAll();
  });

  // Initial sync & optional ?autostart=1 / ?morphTime=sec support
  refreshPreviewGame();
  syncUI();
  const params = new URLSearchParams(window.location.search);
  if (params.has('morphTime')) {
    const mt = Number(params.get('morphTime'));
    if (Number.isFinite(mt)) scene.setMorphTimeOverride(mt);
  }
  window.__quadBoxDebug = {
    setMorphTime: (sec) => scene.setMorphTimeOverride(sec),
    getMorphSnapshot: () => scene.getMorphSnapshot(),
    startSession,
    stopSession: () => stopSession('cancelled')
  };
  if (params.get('autostart') === '1') {
    startSession();
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initApp, { once: true });
} else {
  initApp();
}
