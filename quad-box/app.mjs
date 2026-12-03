import {
  MODALITIES,
  MODES,
  DEFAULT_KEYBINDINGS,
  createDefaultSettings,
  sanitizeSettings,
  getActiveModalities,
  generateSequence,
  evaluateTrial,
  summarizeSession,
  applyAutoProgression
} from './engine.mjs';
import { QuadBoxStage } from './scene3d.mjs';
import { QuadAudioEngine } from './audio.mjs';

const STORAGE_SETTINGS = 'poi-quadbox-settings-v1';
const STORAGE_HISTORY = 'poi-quadbox-history-v1';
const STORAGE_PROGRESS = 'poi-quadbox-progress-v1';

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
  let history = Array.isArray(loadJson(STORAGE_HISTORY, [])) ? loadJson(STORAGE_HISTORY, []) : [];
  let progressState = loadJson(STORAGE_PROGRESS, { winStreak: 0, loseStreak: 0 });

  const stage = new QuadBoxStage($('canvas-mount'));
  const audio = new QuadAudioEngine();

  // Active session runtime state
  let playing = false;
  let sequence = [];
  let responseLog = [];
  let trialIndex = -1;
  let sessionStartMs = 0;
  let trialTimerId = 0;
  let hideTimerId = 0;
  let flashTimerId = 0;
  let listeningKeyMod = null;

  // DOM references
  const sidebar = $('settings-drawer');
  const sidebarToggle = $('sidebar-toggle');
  const playBtn = $('play-btn');
  const counterEl = $('trial-counter');
  const headerN = $('header-n');
  const headerMode = $('header-mode');

  const matchButtons = {
    position: $('btn-position'),
    color: $('btn-color'),
    shape: $('btn-shape'),
    audio: $('btn-audio')
  };

  function persistSettings() {
    settings = sanitizeSettings(settings);
    saveJson(STORAGE_SETTINGS, settings);
  }

  function clearButtonStates() {
    for (const m of MODALITIES) {
      matchButtons[m].classList.remove('is-pressed', 'is-hit', 'is-miss', 'is-false');
    }
  }

  function syncUI() {
    document.documentElement.dataset.theme = settings.theme;
    $('theme-icon-moon').hidden = settings.theme === 'light';
    $('theme-icon-sun').hidden = settings.theme !== 'light';
    stage.setTheme(settings.theme);
    stage.setGridMode(settings.grid);
    stage.setRotationSpeed(settings.rotationSpeed);

    headerN.textContent = settings.variableN ? 'N = VAR' : `N = ${settings.nBack}`;
    headerMode.textContent = settings.mode;
    $('mode-label').textContent = settings.mode;

    // Custom modalities box
    const isCustom = settings.mode === 'CUSTOM A' || settings.mode === 'CUSTOM B';
    $('custom-modalities-box').hidden = !isCustom;
    if (isCustom) {
      const cfg = settings.customModalities[settings.mode];
      for (const m of MODALITIES) {
        const cb = sidebar.querySelector(`input[data-custom-mod="${m}"]`);
        if (cb) cb.checked = Boolean(cfg[m]);
      }
    }

    // Active flank buttons
    const active = new Set(getActiveModalities(settings));
    for (const m of MODALITIES) {
      matchButtons[m].hidden = !active.has(m);
      const keyLabel = (settings.keybindings[m] || DEFAULT_KEYBINDINGS[m]).toUpperCase();
      $(`key-${m}`).textContent = keyLabel;
      $(`help-key-${m}`).textContent = keyLabel;
      $(`rebind-${m}`).textContent = listeningKeyMod === m ? 'Press key...' : keyLabel;
      $(`rebind-${m}`).classList.toggle('is-listening', listeningKeyMod === m);
    }

    // Sliders & inputs
    $('set-nback').value = String(settings.nBack);
    $('val-nback').textContent = String(settings.nBack);
    $('var-n-toggle').setAttribute('aria-pressed', String(settings.variableN));
    $('variable-n-panel').hidden = !settings.variableN;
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
    $('set-audio').value = settings.audioSet;
    $('set-color').value = settings.colorStyle;
    $('set-shape').value = settings.shapeStyle;
    $('set-feedback').value = settings.feedback;
    $('set-rotation').value = String(settings.rotationSpeed);
    $('set-rotation-num').value = String(settings.rotationSpeed);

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

    // Trial counter visibility & value
    const hideCounter = settings.feedback === 'Hide' || settings.feedback === 'Hide counter only';
    counterEl.hidden = hideCounter;
    if (!playing) {
      counterEl.textContent = String(settings.numTrials);
    }

    // Update filled track percentage on all settings range sliders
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
    stage.hideStimulus();
    clearButtonStates();

    const completedTrials = cancelled ? Math.max(0, trialIndex + 1) : sequence.length;
    const elapsedMs = performance.now() - sessionStartMs;
    playing = false;
    document.body.dataset.state = 'results';
    playBtn.textContent = 'Play';
    playBtn.dataset.start = 'true';

    // Only log & show summary if at least 1 trial ran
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
    const labels = { position: 'Position', color: 'Color', shape: 'Shape', audio: 'Audio' };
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
    if (settings.feedback === 'Hide') return;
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
    const activeSet = new Set(getActiveModalities(settings));
    const remaining = sequence.length - trialIndex;
    counterEl.textContent = String(remaining);

    // Show visual cube stimulus if any visual modality (or position) is active
    const hasVisual = activeSet.has('position') || activeSet.has('color') || activeSet.has('shape');
    if (hasVisual) {
      stage.showStimulus({
        positionIndex: trial.position,
        colorStyle: settings.colorStyle,
        colorIndex: trial.color,
        shapeStyle: settings.shapeStyle,
        shapeIndex: trial.shape,
        colorActive: activeSet.has('color'),
        shapeActive: activeSet.has('shape')
      });
    }

    // Play audio stimulus
    if (activeSet.has('audio') && trial.audio >= 0) {
      audio.speakToken(settings.audioSet, trial.audio);
    }

    // Stimulus visible duration (~42% of trial time, clamped between 450ms and 1100ms)
    const showDuration = Math.min(1100, Math.max(450, Math.round(settings.trialTime * 0.44)));
    hideTimerId = window.setTimeout(() => {
      stage.hideStimulus();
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

    // Brief 250ms beat before first cube appears
    trialTimerId = window.setTimeout(() => {
      runNextTrial();
    }, 250);
  }

  function handleModalityPress(modality) {
    if (!playing || trialIndex < 0 || trialIndex >= sequence.length) return;
    const active = getActiveModalities(settings);
    if (!active.includes(modality)) return;

    const current = responseLog[trialIndex];
    if (current[modality]) return; // Already locked for this trial
    current[modality] = true;

    const btn = matchButtons[modality];
    const isHit = Boolean(sequence[trialIndex].targets[modality]);

    if (settings.feedback !== 'Hide') {
      btn.classList.add(isHit ? 'is-hit' : 'is-false');
      audio.playFeedbackCue(isHit ? 'hit' : 'miss');
    } else {
      btn.classList.add('is-pressed');
    }
  }

  function cycleMode(dir) {
    if (playing) return;
    const idx = MODES.indexOf(settings.mode);
    settings.mode = MODES[(idx + dir + MODES.length) % MODES.length];
    persistSettings();
    syncUI();
  }

  function renderStatsModal() {
    const showCancelled = $('show-cancelled').checked;
    const rows = history.filter((item) => showCancelled || !item.cancelled);
    const tbody = $('stats-tbody');
    tbody.innerHTML = '';

    if (!rows.length) {
      tbody.innerHTML = '<tr><td colspan="8" class="qb-stats-empty">No completed games recorded yet.</td></tr>';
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
      wrap.innerHTML = '<p class="qb-note">Complete a game to plot your accuracy and N-back progression.</p>';
      return;
    }

    const w = 780;
    const h = 260;
    const padL = 44;
    const padR = 24;
    const padT = 20;
    const padB = 34;
    const plotW = w - padL - padR;
    const plotH = h - padT - padB;

    const xAt = (i) => padL + (ordered.length === 1 ? plotW / 2 : (i / (ordered.length - 1)) * plotW);
    const yAt = (pct) => padT + plotH - (Math.max(0, Math.min(100, pct)) / 100) * plotH;

    const points = ordered.map((r, i) => `${xAt(i).toFixed(1)},${yAt(r.total.accuracy).toFixed(1)}`).join(' ');
    const dots = ordered
      .map((r, i) => `<circle cx="${xAt(i).toFixed(1)}" cy="${yAt(r.total.accuracy).toFixed(1)}" r="4.5" fill="var(--accent-hover)"><title>${r.gameLabel}: ${r.total.accuracy}%</title></circle>`)
      .join('');

    const gridLines = [0, 25, 50, 75, 100]
      .map((pct) => {
        const y = yAt(pct).toFixed(1);
        return `<line x1="${padL}" y1="${y}" x2="${w - padR}" y2="${y}" stroke="var(--hairline)" stroke-dasharray="3 3" /><text x="${padL - 8}" y="${Number(y) + 4}" text-anchor="end" fill="var(--muted)" font-size="11">${pct}%</text>`;
      })
      .join('');

    wrap.innerHTML = `
      <svg class="qb-chart-svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="Session accuracy history chart">
        ${gridLines}
        <polyline fill="none" stroke="var(--text)" stroke-width="2.2" points="${points}" />
        ${dots}
        <text x="${w / 2}" y="${h - 8}" text-anchor="middle" fill="var(--muted)" font-size="11">Last ${ordered.length} session${ordered.length === 1 ? '' : 's'} (Total Accuracy %)</text>
      </svg>
    `;
  }

  // --- Wire Event Listeners ---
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
      if (modeKey !== 'CUSTOM A' && modeKey !== 'CUSTOM B') return;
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

  $('set-audio').addEventListener('change', (e) => {
    settings.audioSet = e.target.value;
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
      if (btn.dataset.closeModal === 'results-modal' && !playing) {
        document.body.dataset.state = 'idle';
      }
      syncUI();
    });
  });

  // Tab switching for Help & Stats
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
    $('reset-status').textContent = 'All settings and game history have been reset.';
  });

  // Keybinding customization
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

  // Global keyboard controls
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
        // Swap if another modality already uses this key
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

  window.addEventListener('beforeunload', () => {
    clearTimers();
    audio.stop();
    stage.dispose();
  });

  // Initial sync & optional ?autostart=1 support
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
