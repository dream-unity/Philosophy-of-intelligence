import {
  MODALITIES,
  MODES,
  DEFAULT_KEYBINDINGS,
  createDefaultSettings,
  sanitizeSettings,
  getModeDescriptor,
  getActiveModalities,
  generateSequence,
  evaluateTrial,
  summarizeSession,
  applyAutoProgression
} from './engine.mjs';
import { NtropyScene } from './scene.mjs?v=quick1';
import { shapeLibrary } from './shapes.mjs';
import { NtropyAudioEngine } from './audio.mjs';

const STORAGE_SETTINGS = 'poi-ntropy-settings-v3';
const STORAGE_HISTORY = 'poi-ntropy-history-v1';
const STORAGE_PROGRESS = 'poi-ntropy-progress-v1';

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

function formatDuration(ms) {
  const totalSec = Math.max(0, Math.round(ms / 1000));
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

function formatDate(ts) {
  const d = new Date(ts);
  const mon = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${mon}/${day} ${hh}:${mm}`;
}

function initApp() {
  let settings = sanitizeSettings(loadJson(STORAGE_SETTINGS, createDefaultSettings()));
  const rawHistory = loadJson(STORAGE_HISTORY, []);
  let history = Array.isArray(rawHistory) ? rawHistory : [];
  let progressState = loadJson(STORAGE_PROGRESS, { winStreak: 0, loseStreak: 0 });

  const stage = new NtropyScene($('canvas-mount'));
  const audio = new NtropyAudioEngine();

  shapeLibrary.load().catch(() => {});
  let preparedPack;

  let playing = false;
  let sequence = [];
  let responseLog = [];
  let trialIndex = -1;
  let sessionStartMs = 0;
  let trialTimerId = 0;
  let hideTimerId = 0;
  let flashTimerId = 0;
  let listeningKeyMod = null;

  const sidebar = $('settings-drawer');
  const sidebarToggle = $('sidebar-toggle');
  const playBtn = $('play-btn');
  const counterEl = $('trial-counter');
  const counterWrap = $('trial-counter-wrap');
  const headerN = $('header-n');
  const headerMode = $('header-mode');

  const matchButtons = {
    position: $('btn-position'),
    color: $('btn-color'),
    shape: $('btn-shape'),
    audio: $('btn-audio')
  };

  function isMobileViewport() {
    return window.innerWidth <= 820;
  }

  function persistSettings() {
    settings = sanitizeSettings(settings);
    saveJson(STORAGE_SETTINGS, settings);
  }

  function clearButtonStates() {
    for (const m of MODALITIES) {
      matchButtons[m].classList.remove('is-pressed', 'is-hit', 'is-miss', 'is-false');
    }
  }

  function getShapeButtonLabel() {
    const isImage = settings.imageMode !== 'off';
    if (settings.cubeVisuals === 'video') {
      return isImage ? 'Film' : 'Scene';
    }
    return isImage ? 'Image' : 'Shape';
  }

  function syncUI() {
    document.documentElement.dataset.theme = settings.theme;
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      themeMeta.setAttribute('content', settings.theme === 'dark' ? '#0d1018' : '#f8f5ee');
    }
    $('theme-icon-moon').toggleAttribute('hidden', settings.theme === 'dark');
    $('theme-icon-sun').toggleAttribute('hidden', settings.theme !== 'dark');

    stage.configure({
      theme: settings.theme,
      mode: settings.mode,
      grid: settings.grid,
      rotationSpeed: settings.rotationSpeed,
      rotationChaos: settings.rotationChaos,
      morphEnabled: settings.morphEnabled,
      morphSpeed: settings.morphSpeed,
      morphFx: settings.morphFx,
      cubeVisuals: settings.cubeVisuals,
      isMobile: isMobileViewport()
    });

    const modeDesc = getModeDescriptor(settings.mode);
    headerN.textContent = settings.mode === 'driftN'
      ? `N \u2264 ${settings.nBack}`
      : (settings.variableN ? 'N = Var' : `N = ${settings.nBack}`);
    headerMode.textContent = modeDesc.label;
    $('mode-label').textContent = modeDesc.label;

    const isCustom = settings.mode === 'custom1' || settings.mode === 'custom2';
    $('custom-modalities-box').hidden = !isCustom;
    if (isCustom) {
      const cfg = settings.customModalities[settings.mode];
      for (const m of MODALITIES) {
        const cb = sidebar.querySelector(`input[data-custom-mod="${m}"]`);
        if (cb) cb.checked = Boolean(cfg[m]);
      }
    }

    $('label-shape').textContent = getShapeButtonLabel();
    const active = new Set(getActiveModalities(settings));
    if (active.has('audio') && preparedPack !== settings.audioSet) {
      preparedPack = settings.audioSet;
      audio.preloadPack(preparedPack);
    }
    for (const m of MODALITIES) {
      matchButtons[m].hidden = !active.has(m);
      const keyLabel = (settings.keybindings[m] || DEFAULT_KEYBINDINGS[m]).toUpperCase();
      $(`key-${m}`).textContent = keyLabel;
      $(`help-key-${m}`).textContent = keyLabel;
      $(`rebind-${m}`).textContent = listeningKeyMod === m ? 'Press key...' : keyLabel;
      $(`rebind-${m}`).classList.toggle('is-listening', listeningKeyMod === m);
    }

    $('set-nback').value = String(settings.nBack);
    $('val-nback').textContent = String(settings.nBack);
    $('var-n-toggle').setAttribute('aria-pressed', String(settings.variableN));
    $('variable-n-panel').hidden = !settings.variableN || settings.mode === 'driftN';
    for (const m of MODALITIES) {
      const slider = sidebar.querySelector(`input[data-mod-n="${m}"]`);
      if (slider) slider.value = String(settings.perModalityN[m]);
      $(`val-n-${m}`).textContent = String(settings.perModalityN[m]);
    }

    $('set-trial-time').value = String(settings.trialTime);
    $('val-trial-time').textContent = `${settings.trialTime}ms`;
    $('set-num-trials').value = String(settings.numTrials);
    $('set-match-chance').value = String(settings.matchChance);
    $('val-match-chance').textContent = `${settings.matchChance}%`;
    $('set-interference').value = String(settings.interference);
    $('val-interference').textContent = `${settings.interference}%`;

    $('set-grid').value = settings.grid;
    $('set-morph-enabled').checked = settings.morphEnabled;
    $('morph-controls-group').classList.toggle('is-disabled', !settings.morphEnabled || settings.grid === 'static2D');
    $('set-morph-speed').value = String(settings.morphSpeed);
    $('val-morph-speed').textContent = String(settings.morphSpeed);
    $('set-morph-fx').value = settings.morphFx;
    $('set-cube-visuals').value = settings.cubeVisuals;

    $('set-audio').value = settings.audioSet;
    $('set-audio-mix').value = settings.audioMixMode;
    $('set-voice-volume').value = String(settings.voiceVolume);
    $('val-voice-volume').textContent = `${settings.voiceVolume}%`;
    audio.configure({
      audioMixMode: settings.audioMixMode,
      voiceVolume: settings.voiceVolume
    });
    $('set-color').value = settings.colorStyle;
    $('set-shape').value = settings.shapeStyle;
    $('set-image').value = settings.imageMode;
    $('set-feedback').value = settings.feedback;
    $('set-rotation').value = String(settings.rotationSpeed);
    $('set-rotation-num').value = String(settings.rotationSpeed);
    $('set-rotation-chaos').value = String(settings.rotationChaos);
    $('val-rotation-chaos').textContent = `${settings.rotationChaos}%`;

    $('set-autoprog').checked = settings.autoProgression;
    $('autoprog-group').classList.toggle('is-disabled', !settings.autoProgression);
    $('set-win-thresh').value = String(settings.winThreshold);
    $('val-win-thresh').textContent = `${settings.winThreshold}%`;
    $('set-win-after').value = String(settings.winAfter);
    $('val-win-after').textContent = `${settings.winAfter} in a row`;
    $('set-lose-thresh').value = String(settings.loseThreshold);
    $('val-lose-thresh').textContent = `${settings.loseThreshold}%`;
    $('set-lose-after').value = String(settings.loseAfter);
    $('val-lose-after').textContent = `${settings.loseAfter} in a row`;

    const hideCounter = settings.feedback === 'hide' || settings.feedback === 'hideCounter';
    counterWrap.hidden = hideCounter;
    if (!playing) {
      counterEl.textContent = String(settings.numTrials);
    }

    sidebar.querySelectorAll('input[type="range"]').forEach((slider) => {
      const min = Number(slider.min || 0);
      const max = Number(slider.max || 100);
      const val = Number(slider.value || min);
      const pct = max > min ? ((val - min) / (max - min)) * 100 : 0;
      slider.style.setProperty('--pct', `${Math.max(0, Math.min(100, pct)).toFixed(2)}%`);
    });
  }

  function closeAllModals() {
    for (const id of ['help-modal', 'stats-modal', 'keybindings-modal', 'results-modal']) {
      const dlg = $(id);
      if (dlg?.open) dlg.close();
    }
    listeningKeyMod = null;
  }

  function setSidebarOpen(open) {
    sidebar.hidden = !open;
    sidebarToggle.setAttribute('aria-expanded', String(open));
  }

  function clearTimers() {
    clearTimeout(trialTimerId);
    clearTimeout(hideTimerId);
    clearTimeout(flashTimerId);
  }

  function finishSession(cancelled) {
    clearTimers();
    audio.stop();
    stage.clearStimulus();
    clearButtonStates();

    const completedTrials = cancelled ? Math.max(0, trialIndex + 1) : sequence.length;
    const elapsedMs = performance.now() - sessionStartMs;
    playing = false;
    stage.lockRenderer = false;
    document.body.dataset.state = 'results';
    playBtn.textContent = 'Play';
    playBtn.dataset.start = 'true';

    if (completedTrials > 0) {
      const summary = summarizeSession(sequence, responseLog, settings, {
        cancelled,
        elapsedMs,
        completedTrials
      });

      const prog = applyAutoProgression(settings, progressState, summary.total.accuracy, cancelled);
      progressState = prog.progressState;
      saveJson(STORAGE_PROGRESS, progressState);

      if (prog.nextN !== settings.nBack) {
        settings.nBack = prog.nextN;
        persistSettings();
      }

      history.unshift(summary);
      if (history.length > 200) history = history.slice(0, 200);
      saveJson(STORAGE_HISTORY, history);

      syncUI();
      showResultsModal(summary, prog);
    } else {
      document.body.dataset.state = 'idle';
      syncUI();
    }
  }

  function showResultsModal(summary, prog) {
    $('results-title').textContent = summary.cancelled ? 'Session Stopped' : 'Session Complete';
    $('results-accuracy').textContent = `${summary.total.accuracy}%`;
    $('results-meta').textContent = `${summary.gameLabel} · ${summary.completedTrials}/${summary.totalTrials} trials · ${formatDuration(summary.elapsedMs)}`;

    const progEl = $('results-progression');
    if (prog.outcome === 'level-up') {
      progEl.textContent = `Auto progression: N advanced from ${prog.previousN} to ${prog.nextN}.`;
    } else if (prog.outcome === 'level-down') {
      progEl.textContent = `Auto progression: N stepped down from ${prog.previousN} to ${prog.nextN}.`;
    } else if (prog.outcome === 'win-progress') {
      progEl.textContent = `Win streak: ${prog.progressState.winStreak}/${settings.winAfter} toward N = ${Math.min(12, settings.nBack + 1)}.`;
    } else if (prog.outcome === 'lose-progress') {
      progEl.textContent = `Low-score streak: ${prog.progressState.loseStreak}/${settings.loseAfter}.`;
    } else {
      progEl.textContent = '';
    }

    const tbody = $('results-tbody');
    tbody.innerHTML = '';
    const labels = {
      position: 'Position',
      color: 'Color',
      shape: getShapeButtonLabel(),
      audio: 'Audio'
    };
    for (const m of MODALITIES) {
      const stat = summary.perModality[m];
      if (!stat.active) continue;
      const tr = document.createElement('tr');
      tr.innerHTML = `<td>${labels[m]}</td><td>${stat.hits}</td><td>${stat.misses}</td><td>${stat.falseAlarms}</td><td>${stat.accuracy}%</td>`;
      tbody.appendChild(tr);
    }

    const dlg = $('results-modal');
    if (!dlg.open) dlg.showModal();
  }

  function evaluateEndOfCurrentTrial() {
    if (trialIndex < 0 || trialIndex >= sequence.length) return;
    if (settings.feedback === 'hide') return;
    const active = getActiveModalities(settings);
    const evals = evaluateTrial(sequence[trialIndex], responseLog[trialIndex] || {}, active);
    let anyMiss = false;
    for (const m of active) {
      if (evals[m] === 'miss') {
        matchButtons[m].classList.add('is-miss');
        anyMiss = true;
      }
    }
    if (anyMiss) {
      flashTimerId = window.setTimeout(() => {
        for (const m of active) matchButtons[m].classList.remove('is-miss');
      }, 260);
    }
  }

  function runNextTrial() {
    if (!playing) return;
    if (trialIndex >= 0) {
      evaluateEndOfCurrentTrial();
    }

    trialIndex++;
    if (trialIndex >= sequence.length) {
      finishSession(false);
      return;
    }

    clearButtonStates();
    const trial = sequence[trialIndex];
    const nextTrial = sequence[trialIndex + 1] || null;
    const activeSet = new Set(getActiveModalities(settings));
    const remaining = sequence.length - trialIndex;
    counterEl.textContent = String(remaining);

    stage.renderTrial({
      trial,
      nextTrial,
      highlight: true,
      flash: true,
      trialIndex
    });

    if (activeSet.has('audio') && trial.audio) {
      audio.speakToken(settings.audioSet, trial.audio);
    }

    const showDuration = Math.min(1300, Math.max(500, Math.round(settings.trialTime * 0.48)));
    hideTimerId = window.setTimeout(() => {
      if (!playing) return;
      stage.clearStimulus();
    }, showDuration);

    trialTimerId = window.setTimeout(() => {
      runNextTrial();
    }, settings.trialTime);
  }

  function startSession() {
    closeAllModals();
    setSidebarOpen(false);
    clearTimers();
    audio.stop();
    audio.configure({
      audioMixMode: settings.audioMixMode,
      voiceVolume: settings.voiceVolume
    });
    audio.startSessionAudio();
    if (getActiveModalities(settings).includes('audio')) audio.preloadPack(settings.audioSet);
    clearButtonStates();

    sequence = generateSequence(settings);
    responseLog = sequence.map(() => ({}));
    trialIndex = -1;
    sessionStartMs = performance.now();
    playing = true;

    document.body.dataset.state = 'playing';
    playBtn.textContent = 'Stop';
    delete playBtn.dataset.start;
    playBtn.blur();
    counterEl.textContent = String(sequence.length);

    // Hold the first trial for a pending 3D view. Never swap canvases
    // mid-round. A failed or slow download uses the classic CSS display.
    const round = sequence;
    const begin = () => {
      if (!playing || sequence !== round || stage.lockRenderer) return;
      clearTimeout(trialTimerId);
      stage.lockRenderer = true;
      const elapsed = performance.now() - sessionStartMs;
      sessionStartMs += Math.max(0, elapsed - 220);
      trialTimerId = window.setTimeout(runNextTrial, Math.max(0, 220 - elapsed));
    };
    if (stage.wantsMorph && stage.morphPending) {
      trialTimerId = window.setTimeout(begin, 2000);
      stage.morphPending.then(begin);
    } else begin();
  }

  function handleModalityPress(modality) {
    if (!playing || trialIndex < 0 || trialIndex >= sequence.length) return;
    const active = getActiveModalities(settings);
    if (!active.includes(modality)) return;

    const current = responseLog[trialIndex];
    if (current[modality]) return;
    current[modality] = true;

    const btn = matchButtons[modality];
    const isHit = Boolean(sequence[trialIndex].targets[modality]);

    if (settings.feedback !== 'hide') {
      btn.classList.add(isHit ? 'is-hit' : 'is-false');
      audio.playFeedbackCue(isHit ? 'hit' : 'miss');
    } else {
      btn.classList.add('is-pressed');
    }
  }

  function cycleMode(dir) {
    if (playing) return;
    const idx = MODES.findIndex((m) => m.id === settings.mode);
    const nextIdx = (idx + dir + MODES.length) % MODES.length;
    settings.mode = MODES[nextIdx].id;
    persistSettings();
    syncUI();
  }

  function renderStatsModal() {
    const showCancelled = $('show-cancelled').checked;
    const rows = history.filter((item) => showCancelled || !item.cancelled);
    const tbody = $('stats-tbody');
    tbody.innerHTML = '';

    if (!rows.length) {
      tbody.innerHTML = '<tr><td colspan="8" class="nt-stats-empty">No completed sessions recorded yet.</td></tr>';
    } else {
      for (const item of rows.slice(0, 60)) {
        const fmt = (m) => (item.perModality?.[m]?.active ? `${item.perModality[m].accuracy}%` : '—');
        const tr = document.createElement('tr');
        const tag = item.cancelled ? ' (stopped)' : '';
        tr.innerHTML = `
          <td>${formatDate(item.timestamp)}</td>
          <td>${item.gameLabel}${tag}</td>
          <td>${item.total.accuracy}%</td>
          <td>${fmt('position')}</td>
          <td>${fmt('audio')}</td>
          <td>${fmt('color')}</td>
          <td>${fmt('shape')}</td>
          <td>${formatDuration(item.elapsedMs)}</td>
        `;
        tbody.appendChild(tr);
      }
    }

    renderProgressChart(rows);
  }

  function renderProgressChart(rows) {
    const wrap = $('progress-chart-wrap');
    const ordered = [...rows].reverse().slice(-30);
    if (ordered.length === 0) {
      wrap.innerHTML = '<p class="nt-note">Complete a session to plot your accuracy curve.</p>';
      return;
    }

    const w = 760;
    const h = 250;
    const padL = 44;
    const padR = 24;
    const padT = 20;
    const padB = 34;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;

    const xAt = (i) => padL + (ordered.length === 1 ? plotW / 2 : (i / (ordered.length - 1)) * plotW);
    const yAt = (pct) => padT + plotH - (Math.max(0, Math.min(100, pct)) / 100) * plotH;

    const points = ordered.map((r, i) => `${xAt(i).toFixed(1)},${yAt(r.total.accuracy).toFixed(1)}`).join(' ');
    const areaPoints = `${xAt(0).toFixed(1)},${(padT + plotH).toFixed(1)} ${points} ${xAt(ordered.length - 1).toFixed(1)},${(padT + plotH).toFixed(1)}`;
    const dots = ordered
      .map((r, i) => `<circle cx="${xAt(i).toFixed(1)}" cy="${yAt(r.total.accuracy).toFixed(1)}" r="4" fill="var(--accent)"><title>${r.gameLabel}: ${r.total.accuracy}%</title></circle>`)
      .join('');

    const gridLines = [0, 25, 50, 75, 100]
      .map((pct) => {
        const y = yAt(pct).toFixed(1);
        return `<line x1="${padL}" y1="${y}" x2="${w - padR}" y2="${y}" stroke="var(--hairline)" stroke-dasharray="2 4" /><text x="${padL - 8}" y="${Number(y) + 4}" text-anchor="end" fill="var(--muted)" font-size="11">${pct}%</text>`;
      })
      .join('');

    wrap.innerHTML = `
      <svg class="nt-chart-svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="Session accuracy history chart">
        <defs>
          <linearGradient id="nt-area-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="var(--accent)" stop-opacity="0.24" />
            <stop offset="100%" stop-color="var(--accent)" stop-opacity="0" />
          </linearGradient>
        </defs>
        ${gridLines}
        <polygon fill="url(#nt-area-grad)" points="${areaPoints}" />
        <polyline fill="none" stroke="var(--accent)" stroke-width="2" points="${points}" />
        ${dots}
        <text x="${w / 2}" y="${h - 8}" text-anchor="middle" fill="var(--muted)" font-size="11">Last ${ordered.length} session${ordered.length === 1 ? '' : 's'} (Total Accuracy)</text>
      </svg>
    `;
  }

  // --- Event Listeners ---
  sidebarToggle.addEventListener('click', () => {
    setSidebarOpen(sidebar.hidden);
  });

  $('theme-toggle').addEventListener('click', () => {
    settings.theme = settings.theme === 'dark' ? 'light' : 'dark';
    persistSettings();
    syncUI();
  });

  $('mode-prev').addEventListener('click', () => cycleMode(-1));
  $('mode-next').addEventListener('click', () => cycleMode(1));
  $('mode-label').addEventListener('click', () => cycleMode(1));

  sidebar.querySelectorAll('input[data-custom-mod]').forEach((cb) => {
    cb.addEventListener('change', () => {
      const m = cb.dataset.customMod;
      const modeKey = settings.mode;
      if (modeKey !== 'custom1' && modeKey !== 'custom2') return;
      const next = { ...settings.customModalities[modeKey], [m]: cb.checked };
      if (!MODALITIES.some((k) => next[k])) {
        cb.checked = true;
        return;
      }
      settings.customModalities[modeKey] = next;
      persistSettings();
      syncUI();
    });
  });

  $('set-nback').addEventListener('input', (e) => {
    settings.nBack = Number(e.target.value);
    if (!settings.variableN) {
      for (const m of MODALITIES) settings.perModalityN[m] = settings.nBack;
    }
    persistSettings();
    syncUI();
  });

  $('var-n-toggle').addEventListener('click', () => {
    settings.variableN = !settings.variableN;
    persistSettings();
    syncUI();
  });

  $('var-n-sync').addEventListener('click', () => {
    for (const m of MODALITIES) settings.perModalityN[m] = settings.nBack;
    persistSettings();
    syncUI();
  });

  sidebar.querySelectorAll('input[data-mod-n]').forEach((slider) => {
    slider.addEventListener('input', () => {
      settings.perModalityN[slider.dataset.modN] = Number(slider.value);
      persistSettings();
      syncUI();
    });
  });

  $('set-trial-time').addEventListener('input', (e) => {
    settings.trialTime = Number(e.target.value);
    persistSettings();
    syncUI();
  });

  $('set-num-trials').addEventListener('change', (e) => {
    settings.numTrials = Number(e.target.value);
    persistSettings();
    syncUI();
  });

  $('set-match-chance').addEventListener('input', (e) => {
    settings.matchChance = Number(e.target.value);
    persistSettings();
    syncUI();
  });

  $('set-interference').addEventListener('input', (e) => {
    settings.interference = Number(e.target.value);
    persistSettings();
    syncUI();
  });

  $('set-grid').addEventListener('change', (e) => {
    settings.grid = e.target.value;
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

  $('set-cube-visuals').addEventListener('change', (e) => {
    settings.cubeVisuals = e.target.value;
    persistSettings();
    syncUI();
  });

  $('set-audio').addEventListener('change', (e) => {
    settings.audioSet = e.target.value;
    persistSettings();
    syncUI();
  });

  $('set-audio-mix').addEventListener('change', (e) => {
    settings.audioMixMode = e.target.value;
    persistSettings();
    syncUI();
  });

  $('set-voice-volume').addEventListener('input', (e) => {
    settings.voiceVolume = Number(e.target.value);
    persistSettings();
    syncUI();
  });

  $('set-color').addEventListener('change', (e) => {
    settings.colorStyle = e.target.value;
    persistSettings();
    syncUI();
  });

  $('set-shape').addEventListener('change', (e) => {
    settings.shapeStyle = e.target.value;
    persistSettings();
    syncUI();
  });

  $('set-image').addEventListener('change', (e) => {
    settings.imageMode = e.target.value;
    persistSettings();
    syncUI();
  });

  $('set-feedback').addEventListener('change', (e) => {
    settings.feedback = e.target.value;
    persistSettings();
    syncUI();
  });

  $('set-rotation').addEventListener('input', (e) => {
    settings.rotationSpeed = Number(e.target.value);
    persistSettings();
    syncUI();
  });

  $('set-rotation-num').addEventListener('change', (e) => {
    settings.rotationSpeed = Number(e.target.value);
    persistSettings();
    syncUI();
  });

  $('set-rotation-chaos').addEventListener('input', (e) => {
    settings.rotationChaos = Number(e.target.value);
    persistSettings();
    syncUI();
  });

  $('set-autoprog').addEventListener('change', (e) => {
    settings.autoProgression = e.target.checked;
    persistSettings();
    syncUI();
  });

  $('set-win-thresh').addEventListener('input', (e) => {
    settings.winThreshold = Number(e.target.value);
    persistSettings();
    syncUI();
  });

  $('set-win-after').addEventListener('input', (e) => {
    settings.winAfter = Number(e.target.value);
    persistSettings();
    syncUI();
  });

  $('set-lose-thresh').addEventListener('input', (e) => {
    settings.loseThreshold = Number(e.target.value);
    persistSettings();
    syncUI();
  });

  $('set-lose-after').addEventListener('input', (e) => {
    settings.loseAfter = Number(e.target.value);
    persistSettings();
    syncUI();
  });

  playBtn.addEventListener('click', () => {
    if (playing) finishSession(true);
    else startSession();
  });

  $('results-play-again').addEventListener('click', () => {
    startSession();
  });

  for (const m of MODALITIES) {
    matchButtons[m].addEventListener('pointerdown', (e) => {
      e.preventDefault();
      handleModalityPress(m);
    });
  }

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
      if (btn.dataset.closeModal === 'results-modal' && !playing) {
        document.body.dataset.state = 'idle';
      }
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
    progressState = { winStreak: 0, loseStreak: 0 };
    persistSettings();
    saveJson(STORAGE_HISTORY, history);
    saveJson(STORAGE_PROGRESS, progressState);
    syncUI();
    $('reset-status').textContent = 'All settings and session history have been cleared.';
  });

  document.querySelectorAll('[data-rebind]').forEach((btn) => {
    btn.addEventListener('click', () => {
      listeningKeyMod = btn.dataset.rebind;
      syncUI();
    });
  });

  $('reset-keybindings').addEventListener('click', () => {
    settings.keybindings = { ...DEFAULT_KEYBINDINGS };
    listeningKeyMod = null;
    persistSettings();
    syncUI();
  });

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;

    if (listeningKeyMod) {
      e.preventDefault();
      if (e.key === 'Escape') {
        listeningKeyMod = null;
        syncUI();
        return;
      }
      const key = e.key.toLowerCase();
      if (key.length === 1 && /[a-z0-9]/.test(key)) {
        for (const m of MODALITIES) {
          if (m !== listeningKeyMod && settings.keybindings[m] === key) {
            settings.keybindings[m] = settings.keybindings[listeningKeyMod];
          }
        }
        settings.keybindings[listeningKeyMod] = key;
        listeningKeyMod = null;
        persistSettings();
        syncUI();
      }
      return;
    }

    const tag = document.activeElement?.tagName;
    const isInputFocused = tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA';
    const anyModalOpen = ['help-modal', 'stats-modal', 'keybindings-modal', 'results-modal'].some((id) => $(id)?.open);

    if (e.key === 'Escape') {
      if (anyModalOpen) {
        closeAllModals();
        if (!playing) document.body.dataset.state = 'idle';
        return;
      }
      if (playing) {
        e.preventDefault();
        finishSession(true);
        return;
      }
      if (!sidebar.hidden) {
        setSidebarOpen(false);
      }
      return;
    }

    if (isInputFocused || anyModalOpen) return;

    if (e.code === 'Space') {
      e.preventDefault();
      if (playing) finishSession(true);
      else startSession();
      return;
    }

    if (e.key === 'PageDown') {
      e.preventDefault();
      cycleMode(1);
      return;
    }

    if (e.key === 'PageUp') {
      e.preventDefault();
      cycleMode(-1);
      return;
    }

    if (playing) {
      const k = e.key.toLowerCase();
      for (const m of MODALITIES) {
        if (settings.keybindings[m] === k) {
          e.preventDefault();
          handleModalityPress(m);
          return;
        }
      }
    }
  });

  window.addEventListener('resize', () => {
    syncUI();
  });

  window.addEventListener('beforeunload', () => {
    stage.lockRenderer = true;
    clearTimers();
    audio.stop();
    if (stage.morphStage) stage.morphStage.dispose();
  });

  window.__ntropyDebug = {
    getSettings: () => ({ ...settings }),
    getAudioDiagnostics: () => audio.getDiagnostics(),
    setTheme: (theme) => {
      settings.theme = theme === 'light' ? 'light' : 'dark';
      persistSettings();
      syncUI();
    },
    setSidebarOpen,
    getMorphSnapshot: () => stage.getMorphSnapshot(),
    setMorphTime: (sec) => stage.setMorphTimeOverride(sec),
    setRotation: (speed, chaos) => {
      if (speed !== undefined) settings.rotationSpeed = Number(speed);
      if (chaos !== undefined) settings.rotationChaos = Number(chaos);
      persistSettings();
      syncUI();
    },
    previewStimulus: ({ position = '1-1-1', color = 'cyan', shape = 'crescent', image = null } = {}) => {
      stage.renderTrial({
        trial: { position, color, shape, image },
        highlight: true,
        flash: false,
        trialIndex: 0
      });
    },
    clearStimulus: () => stage.clearStimulus()
  };

  syncUI();
  const params = new URLSearchParams(window.location.search);
  if (params.get('autostart') === '1') {
    startSession();
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initApp, { once: true });
} else {
  initApp();
}
