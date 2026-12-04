import { DIRECTIONS, neighbor } from './engine.mjs';
import {
  sanitizeSettings, createSession, recordResponse, finishTrial,
  createClock, clockStep, pauseClock, resumeClock,
} from './nback.mjs?v=cv2';

const $ = id => document.getElementById(id);
const LABELS = { N: 'Up', E: 'Right', S: 'Down', W: 'Left' };
const VERDICTS = { hit: 'Hit', miss: 'Miss', falseAlarm: 'False alarm', correctRejection: 'Correct rejection' };
const STORAGE_KEY = 'poi.cognivision.session.v2';
const SETTINGS_KEY = 'poi.cognivision.settings.v2';
const CELL = 44;
const PAD = 14;
let settings = loadSettings();
let session = null;
let phase = 'ready';
let pausedPhase = 'playing';
let pauseReason = '';
let clock = null;
let route = [];
let stopped = false;
let frameRequest = 0;
let lastCheckpoint = 0;
let dragPointer = null;
let lastPointerPosition = null;
let dockSignature = '';
let storageAvailable = true;

const active = () => phase === 'playing' || phase === 'countdown';
const isSolved = () => Boolean(session?.maze && route.at(-1) === session.maze.end);
const seed = () => globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`;
const setText = (id, value) => { if ($(id).textContent !== String(value)) $(id).textContent = value; };

function loadSettings() {
  try {
    const saved = localStorage.getItem(SETTINGS_KEY);
    if (saved) return sanitizeSettings(JSON.parse(saved));
    // Old direction-entry sessions cannot become match-response sessions. Only
    // their level/distance preferences carry forward; old saves remain intact.
    const old = JSON.parse(localStorage.getItem('poi.cognivision.session.v1') || 'null');
    return sanitizeSettings(old ? { level: old.level, n: old.n } : {});
  } catch { return sanitizeSettings(); }
}

function save() {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    if (!session || phase === 'ready') localStorage.removeItem(STORAGE_KEY);
    else {
      const snapshotClock = clock && active() ? clockStep(clock, performance.now()) : clock;
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        version: 2, settings: session.settings, seed: session.seed, phase, pausedPhase, stopped,
        history: session.history.map(result => ({
          responses: result.responses, responseTimes: result.responseTimes,
          solved: result.solved, elapsedMs: result.elapsedMs,
        })),
        responses: session.responses, responseTimes: session.responseTimes, route,
        clock: snapshotClock && { durationMs: snapshotClock.durationMs, remainingMs: snapshotClock.remainingMs },
      }));
    }
    storageAvailable = true;
    setText('save-status', phase === 'ready' ? 'Settings saved on this device' : 'Progress saved on this device');
  } catch {
    storageAvailable = false;
    setText('save-status', 'Progress stays in this tab; saving is unavailable');
  }
  lastCheckpoint = performance.now();
}

function validRoute(candidate, maze) {
  return Boolean(maze && Array.isArray(candidate) && candidate.length && candidate[0] === maze.start
    && candidate.length <= maze.cells.length && new Set(candidate).size === candidate.length
    && candidate.every((cell, index) => Number.isInteger(cell) && cell >= 0 && cell < maze.cells.length
      && (!index || DIRECTIONS.some(direction => neighbor(maze, candidate[index - 1], direction) === cell))));
}

function replayResponses(rebuilt, record) {
  if (!Array.isArray(record.responses) || record.responses.length !== rebuilt.settings.level
      || record.responses.some(value => typeof value !== 'boolean')
      || !Array.isArray(record.responseTimes) || record.responseTimes.length !== rebuilt.settings.level) throw new Error('Invalid responses');
  for (let index = 0; index < record.responses.length; index += 1) {
    if (!record.responses[index]) continue;
    const elapsed = record.responseTimes[index];
    if (!Number.isFinite(elapsed) || elapsed < 0 || elapsed >= rebuilt.settings.trialTime) throw new Error('Invalid response time');
    rebuilt = recordResponse(rebuilt, index, elapsed);
  }
  return rebuilt;
}

function restore() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw || raw.length > 1500000) return false;
    const saved = JSON.parse(raw);
    if (saved.version !== 2 || typeof saved.seed !== 'string' || saved.seed.length > 160
        || !Array.isArray(saved.history) || !['countdown', 'playing', 'paused', 'summary'].includes(saved.phase)) return false;
    let rebuilt = createSession({ settings: saved.settings, seed: saved.seed });
    if (saved.history.length > rebuilt.settings.numTrials) return false;
    for (const record of saved.history) {
      rebuilt = replayResponses(rebuilt, record);
      rebuilt = finishTrial(rebuilt, { solved: record.solved === true, elapsedMs: record.elapsedMs });
    }
    const mode = saved.phase === 'paused' ? saved.pausedPhase : saved.phase;
    if (saved.phase === 'summary' || rebuilt.complete) {
      if (!rebuilt.complete && !saved.stopped) return false;
      phase = 'summary';
      stopped = !rebuilt.complete;
    } else {
      if (!['playing', 'countdown'].includes(mode) || (mode === 'countdown' && rebuilt.history.length)) return false;
      rebuilt = replayResponses(rebuilt, saved);
      const durationMs = mode === 'countdown' ? rebuilt.settings.countdownMs : rebuilt.settings.trialTime;
      const remainingMs = saved.clock?.remainingMs;
      if (saved.clock?.durationMs !== durationMs || !Number.isFinite(remainingMs) || remainingMs < 0 || remainingMs > durationMs) return false;
      clock = { ...createClock(durationMs, 0), remainingMs, elapsedMs: durationMs - remainingMs,
        deadlineMs: null, paused: true, expired: remainingMs <= 0 };
      phase = 'paused';
      pausedPhase = mode;
      pauseReason = 'Your saved session is paused. Resume with the same time remaining.';
    }
    settings = rebuilt.settings;
    session = rebuilt;
    route = session.maze ? validRoute(saved.route, session.maze) ? saved.route : [session.maze.start] : [];
    return true;
  } catch { return false; }
}

function resetRoute() {
  route = session?.maze ? [session.maze.start] : [];
  dragPointer = null;
  lastPointerPosition = null;
}

function cancelFrame() {
  if (frameRequest) cancelAnimationFrame(frameRequest);
  frameRequest = 0;
}

function revealBoard() {
  const board = $('maze-frame').getBoundingClientRect();
  const availableBottom = $('dock-shell').getBoundingClientRect().top - 12;
  if (board.top < 12 || board.bottom > availableBottom) {
    const top = Math.max(12, (availableBottom - board.height) / 2);
    window.scrollBy({ top: board.top - top, behavior: 'instant' });
  }
}

function scheduleFrame() {
  if (!active() || frameRequest) return;
  frameRequest = requestAnimationFrame(now => {
    frameRequest = 0;
    advanceTime(now);
    paintClock();
    if (active() && now - lastCheckpoint >= 500) save();
    scheduleFrame();
  });
}

function beginTrial() {
  phase = 'playing';
  resetRoute();
  // Generation/render preparation never consumes the next response window.
  clock = createClock(settings.trialTime, performance.now());
  render();
  save();
}

function closeTrial(endSession = false) {
  const trialIndex = session.trialIndex;
  session = finishTrial(session, { solved: isSolved(), expectedTrialIndex: trialIndex,
    elapsedMs: clock?.elapsedMs ?? settings.trialTime });
  resetRoute();
  if (session.complete || endSession) {
    stopped = endSession && !session.complete;
    phase = 'summary';
    clock = null;
    cancelFrame();
    render();
    save();
  } else beginTrial();
}

function advanceTime(now = performance.now()) {
  if (!active() || !clock) return;
  clock = clockStep(clock, now);
  if (!clock.expired) return;
  if (phase === 'countdown') beginTrial();
  else closeTrial();
}

// A late event must not land in the maze which replaced the one the player saw.
function acceptInput() {
  if (phase !== 'playing') return false;
  const trialIndex = session.trialIndex;
  advanceTime();
  return phase === 'playing' && trialIndex === session.trialIndex;
}

function startSession(nextSettings = settings) {
  cancelFrame();
  settings = sanitizeSettings(nextSettings);
  session = createSession({ settings, seed: seed() });
  stopped = false;
  pauseReason = '';
  resetRoute();
  if (settings.countdownMs) {
    phase = 'countdown';
    clock = createClock(settings.countdownMs, performance.now());
    render();
    save();
  } else beginTrial();
  revealBoard();
  scheduleFrame();
}

function startFromSetup() {
  if (!$('setup-form').reportValidity()) return;
  startSession(readSetup());
}

function stopSession() {
  if (!active() && phase !== 'paused') return;
  // Stop closes only the maze already presented. Advancing first at a deadline
  // would create and score an extra maze before the player ever saw it.
  const mode = phase === 'paused' ? pausedPhase : phase;
  if (mode === 'countdown') {
    cancelFrame();
    session = null;
    clock = null;
    phase = 'ready';
    fillSetup();
    render();
    save();
  } else if (mode === 'playing') {
    if (!clock.paused) clock = clockStep(clock, performance.now());
    closeTrial(true);
  }
}

function togglePlay() {
  if (document.querySelector('dialog[open]')) return;
  if (phase === 'ready') startFromSetup();
  else if (phase === 'summary') startSession();
  else stopSession();
}

function pause(reason = 'Resume when you are ready. Your remaining time is preserved.') {
  if (!active()) return;
  // An expired clock remains attached to its current maze while paused. Resume
  // settles that deadline; Stop can still finish just the presented maze.
  clock = pauseClock(clock, performance.now());
  pausedPhase = phase;
  phase = 'paused';
  pauseReason = reason;
  dragPointer = null;
  lastPointerPosition = null;
  cancelFrame();
  render();
  save();
}

function resume() {
  if (phase !== 'paused' || document.querySelector('dialog[open]') || document.hidden) return;
  phase = pausedPhase;
  clock = resumeClock(clock, performance.now());
  advanceTime();
  render();
  save();
  revealBoard();
  scheduleFrame();
}

function metric(id, value, detail) {
  const small = document.createElement('small');
  small.textContent = detail;
  $(id).replaceChildren(document.createTextNode(value), small);
}

function renderMetrics() {
  metric('level-label', `Level ${settings.level}`, `${settings.level} ${settings.level === 1 ? 'fork' : 'forks'}`);
  metric('n-label', `${settings.n}-back`, settings.n === 1 ? 'previous maze' : `${settings.n} mazes earlier`);
  const trial = phase === 'summary' ? session.history.length : session ? session.trialIndex + 1 : 0;
  metric('round-label', trial ? `Maze ${trial}` : 'Ready', `of ${settings.numTrials}`);
  const showScore = session?.history.length && (settings.feedback === 'show' || phase === 'summary');
  metric('score-label', showScore ? `${session.score.accuracy}%` : '—',
    showScore ? `${session.score.hits} hits · ${session.score.misses} misses` : settings.feedback === 'hide' ? 'shown at the end' : 'n-back accuracy');
}

function cellCenter(cell, size) {
  return [PAD + (cell % size + 0.5) * CELL, PAD + (Math.floor(cell / size) + 0.5) * CELL];
}

function renderMaze() {
  const maze = session?.maze;
  if (!maze) {
    $('maze').innerHTML = '<title id="maze-title">Your maze</title><desc id="maze-description">The maze appears when the session starts.</desc>';
    return;
  }
  const extent = maze.size * CELL + PAD * 2;
  const svg = $('maze');
  svg.setAttribute('viewBox', `0 0 ${extent} ${extent}`);
  const layers = [];
  for (let i = 1; i < maze.size; i += 1) {
    const k = PAD + i * CELL;
    layers.push(`<path class="maze-grid" d="M${k} ${PAD}V${extent - PAD}M${PAD} ${k}H${extent - PAD}"/>`);
  }
  if (route.length > 1) layers.push(`<polyline class="maze-route" points="${route.map(cell => cellCenter(cell, maze.size).join(',')).join(' ')}"/>`);
  for (let cell = 0; cell < maze.cells.length; cell += 1) {
    const x = PAD + cell % maze.size * CELL;
    const y = PAD + Math.floor(cell / maze.size) * CELL;
    const walls = maze.cells[cell].walls;
    let d = '';
    if (walls[0]) d += `M${x} ${y}h${CELL}`;
    if (walls[3]) d += `M${x} ${y}v${CELL}`;
    if (cell % maze.size === maze.size - 1 && walls[1]) d += `M${x + CELL} ${y}v${CELL}`;
    if (Math.floor(cell / maze.size) === maze.size - 1 && walls[2]) d += `M${x} ${y + CELL}h${CELL}`;
    if (d) layers.push(`<path class="maze-wall" d="${d}"/>`);
  }
  for (const cell of maze.junctions) {
    const [cx, cy] = cellCenter(cell, maze.size);
    const choice = isSolved() ? maze.decisionCells.indexOf(cell) : -1;
    layers.push(`<circle class="${choice < 0 ? 'maze-fork' : 'maze-decision'}" cx="${cx}" cy="${cy}" r="${choice < 0 ? 4.5 : 11}"/>`);
    if (choice >= 0) layers.push(`<text class="maze-decision-label" x="${cx}" y="${cy}">${choice + 1}</text>`);
  }
  const [sx, sy] = cellCenter(maze.start, maze.size);
  const [ex, ey] = cellCenter(maze.end, maze.size);
  layers.push(`<circle class="maze-start" cx="${sx}" cy="${sy}" r="14"/><text class="maze-start-label" x="${sx}" y="${sy}">IN</text>`);
  layers.push(`<rect class="maze-exit" x="${ex - 14}" y="${ey - 14}" width="28" height="28" rx="5"/><text class="maze-exit-label" x="${ex}" y="${ey}">OUT</text>`);
  const current = route.at(-1);
  if (current !== maze.start && current !== maze.end) {
    const [cx, cy] = cellCenter(current, maze.size);
    layers.push(`<circle class="maze-player" cx="${cx}" cy="${cy}" r="8"/>`);
  }
  const description = `${maze.size} by ${maze.size} maze. Start: row ${Math.floor(maze.start / maze.size) + 1}, column ${maze.start % maze.size + 1}. Exit: row ${Math.floor(maze.end / maze.size) + 1}, column ${maze.end % maze.size + 1}. Hollow circles mark forks. ${isSolved() ? 'The traced route has numbered choices.' : 'Trace through open corridors, or solve the route in your mind.'}`;
  svg.innerHTML = `<title id="maze-title">Maze ${session.trialIndex + 1}</title><desc id="maze-description">${description}</desc>${layers.join('')}`;
  const available = DIRECTIONS.filter(direction => neighbor(maze, current, direction) !== null);
  setText('position-status', phase === 'playing'
    ? `Row ${Math.floor(current / maze.size) + 1}, column ${current % maze.size + 1}. ${isSolved() ? 'Exit reached. Compare the fork directions and respond before time expires.' : `Open directions: ${available.map(direction => LABELS[direction]).join(', ')}.`}`
    : 'Maze controls become available when play resumes.');
  for (const button of document.querySelectorAll('[data-move]')) button.disabled = phase !== 'playing' || !available.includes(button.dataset.move);
  $('undo-route').disabled = phase !== 'playing' || route.length <= 1;
  $('reset-route').disabled = phase !== 'playing' || route.length <= 1;
}

function paintClock() {
  const timed = clock && (active() || phase === 'paused');
  const remaining = timed ? clock.remainingMs : settings.trialTime;
  const duration = timed ? clock.durationMs : settings.trialTime;
  const mode = phase === 'paused' ? pausedPhase : phase;
  setText('timer-label', mode === 'countdown' ? 'Starts in' : phase === 'ready' ? 'Time per maze' : phase === 'paused' ? 'Time remaining · paused' : 'Next maze in');
  setText('time-left', `${(Math.ceil(remaining / 100) / 10).toFixed(1)}s`);
  $('time-progress').value = duration ? remaining / duration : 0;
  $('time-progress').parentElement.classList.toggle('is-urgent', phase === 'playing' && remaining <= Math.min(5000, duration * 0.25));
  setText('cover-countdown', phase === 'countdown' ? Math.max(1, Math.ceil(remaining / 1000)) : '');
}

function renderBoardState() {
  const running = phase === 'playing';
  $('stage-cover').hidden = running;
  $('maze').style.visibility = running ? 'visible' : 'hidden';
  $('cover-resume').hidden = phase !== 'paused';
  setText('phase-tag', phase === 'paused' ? 'Paused' : phase === 'countdown' ? 'Get ready' : phase === 'ready' ? 'Ready'
    : session.trialIndex < settings.n ? `Warm-up ${session.trialIndex + 1} / ${settings.n}` : `${settings.n}-back`);
  setText('maze-kicker', session ? `Maze ${session.trialIndex + 1} · ${settings.level} ${settings.level === 1 ? 'fork choice' : 'fork choices'}` : 'Planning × working memory');
  setText('maze-heading', phase === 'ready' ? 'Find the route. Spot the match.' : phase === 'paused' ? 'Your place is kept.' : isSolved() ? 'Route found. Compare the forks.' : 'Find the exit.');
  if (phase === 'ready') {
    setText('cover-title', 'A route becomes a memory.');
    setText('cover-detail', 'Choose your pace, then press Play. Each maze has its own countdown.');
  } else if (phase === 'countdown') {
    setText('cover-title', 'Get ready.');
    setText('cover-detail', `${settings.trialTime / 1000} seconds per maze. Press a fork’s letter only when its direction matches ${settings.n} ${settings.n === 1 ? 'maze' : 'mazes'} back.`);
  } else if (phase === 'paused') {
    setText('cover-title', 'Session paused.');
    setText('cover-detail', pauseReason);
  }
  if (session) {
    const warmup = session.trialIndex < settings.n;
    setText('match-heading', warmup ? 'Build the first memory.' : 'Same fork. Same direction?');
    setText('match-instruction', warmup
      ? `Remember this maze’s fork directions in order. The first ${settings.n === 1 ? 'maze has' : `${settings.n} mazes have`} no earlier match yet.`
      : `Compare each fork’s direction with the same fork in maze ${session.targetTrialIndex + 1}, exactly ${settings.n} ${settings.n === 1 ? 'maze' : 'mazes'} back.`);
    setText('match-detail', warmup
      ? 'Leave the response buttons untouched during warm-up. A press counts as a false alarm. The timer still advances automatically.'
      : 'If a direction matches, tap that fork’s button or press its letter once. If it differs, leave it untouched. Each fork is scored separately.');
    const result = session.lastResult;
    setText('last-trial-feedback', result && settings.feedback === 'show'
      ? `Maze ${result.trialIndex + 1}: ${result.verdicts.map((verdict, index) => `Fork ${index + 1} — ${VERDICTS[verdict].toLowerCase()}`).join('; ')}.` : '');
  }
  const ruleKey = document.querySelector('.rule-key');
  if (ruleKey) ruleKey.textContent = settings.keybindings[0].toUpperCase();
  paintClock();
}

function renderDock() {
  const signature = `${settings.level}:${settings.keybindings.join('')}`;
  if (signature !== dockSignature) {
    dockSignature = signature;
    $('dock-left').replaceChildren();
    $('dock-right').replaceChildren();
    const left = settings.level <= 3 ? Array.from({ length: Math.ceil(settings.level / 2) }, (_, i) => i) : [0, 1, 4].filter(i => i < settings.level);
    for (let index = 0; index < settings.level; index += 1) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'match-button';
      button.dataset.feature = String(index);
      const label = document.createElement('span');
      label.className = 'match-label';
      const word = document.createElement('span');
      word.className = 'feature-word';
      word.textContent = 'Fork ';
      label.append(word, document.createTextNode(String(index + 1)));
      const key = document.createElement('kbd');
      key.className = 'key-cap';
      key.textContent = settings.keybindings[index].toUpperCase();
      const result = document.createElement('small');
      result.className = 'match-result';
      button.append(label, key, result);
      $(left.includes(index) ? 'dock-left' : 'dock-right').append(button);
    }
  }
  for (const button of document.querySelectorAll('[data-feature]')) {
    const index = Number(button.dataset.feature);
    const pressed = Boolean(session?.responses[index] && phase !== 'summary');
    const feedback = pressed && settings.feedback === 'show';
    const hit = feedback && session.targets[index];
    button.disabled = phase !== 'playing' || pressed;
    button.setAttribute('aria-pressed', String(pressed));
    button.setAttribute('aria-label', `Fork ${index + 1}: match (${settings.keybindings[index].toUpperCase()})${pressed ? ' — response recorded' : ''}`);
    button.classList.toggle('is-pressed', pressed);
    button.classList.toggle('is-hit', Boolean(hit));
    button.classList.toggle('is-false', feedback && !hit);
    button.querySelector('.match-result').textContent = pressed ? feedback ? hit ? 'Hit' : 'False alarm' : 'Recorded' : 'Match';
  }
  setText('play-toggle', phase === 'ready' || phase === 'summary' ? 'Play' : 'Stop');
  $('play-toggle').setAttribute('aria-label', phase === 'ready' || phase === 'summary' ? 'Play session' : 'Stop session');
  const warmup = session && session.trialIndex < settings.n;
  setText('dock-instruction', phase === 'summary' ? 'Session recorded. Play again or change your settings.'
    : phase === 'playing' && warmup ? 'Warm-up: remember the directions. No matches yet.'
    : `Press a fork’s letter only when its direction matches ${settings.n} ${settings.n === 1 ? 'maze' : 'mazes'} back.`);
  setText('dock-status', phase === 'ready' ? 'Choose your settings, then press Play.'
    : phase === 'paused' ? 'Paused · Resume above · Space stops the session'
    : phase === 'countdown' ? 'Get ready · Your first maze appears after the countdown'
    : phase === 'summary' ? `${session.history.length} ${session.history.length === 1 ? 'trial' : 'trials'} recorded`
    : `${session.responses.filter(Boolean).length} of ${settings.level} match responses recorded · Next maze is automatic`);
}

function renderSummary() {
  const { score } = session;
  const solved = session.history.filter(result => result.solved).length;
  document.querySelector('#summary-panel > .eyebrow').textContent = stopped ? 'Session stopped' : 'Session complete';
  setText('summary-heading', stopped ? 'Session stopped. Responses recorded.' : 'A route becomes a memory.');
  setText('summary-description', `Level ${settings.level}, ${settings.n}-back. ${session.history.length} of ${settings.numTrials} mazes presented. ${stopped ? 'The last presented maze is included in your score.' : 'Every response and non-response is included in your score.'}`);
  setText('summary-trials', session.history.length);
  setText('summary-solved', solved);
  setText('summary-accuracy', `${score.accuracy}%`);
  setText('summary-hits', score.hits);
  setText('summary-misses', score.misses);
  setText('summary-false-alarms', score.falseAlarms);
  setText('summary-correct-rejections', score.correctRejections);
  $('feature-results').replaceChildren(...session.perFeature.map((result, index) => {
    const row = document.createElement('tr');
    for (const [column, value] of [index + 1, result.hits, result.misses, result.falseAlarms, result.correctRejections, `${result.accuracy}%`].entries()) {
      const cell = document.createElement(column ? 'td' : 'th');
      if (!column) cell.scope = 'row';
      cell.textContent = String(value);
      row.append(cell);
    }
    return row;
  }));
  setText('summary-suggestion', settings.level < 6
    ? `Level ${settings.level + 1} adds one more fork to compare. Your n-back distance stays at ${settings.n}. You can also repeat this level with fresh mazes.`
    : 'Repeat with fresh mazes, or change your n-back distance and pace in Settings.');
  $('next-level').hidden = settings.level >= 6;
  setText('next-level', `Try level ${settings.level + 1}`);
}

function render() {
  document.body.dataset.phase = phase;
  document.body.dataset.features = settings.level;
  $('play-area').hidden = phase === 'summary';
  $('summary-panel').hidden = phase !== 'summary';
  $('setup-panel').hidden = phase !== 'ready';
  $('match-panel').hidden = phase === 'ready';
  $('pause-toggle').disabled = phase === 'ready' || phase === 'summary';
  setText('pause-toggle', phase === 'paused' ? 'Resume' : 'Pause');
  renderMetrics();
  if (phase === 'summary') renderSummary();
  else { renderMaze(); renderBoardState(); }
  renderDock();
  if (!storageAvailable) setText('save-status', 'Progress stays in this tab; saving is unavailable');
}

function respond(index) {
  if (!acceptInput()) return;
  const next = recordResponse(session, index, clock.elapsedMs);
  if (next === session) return;
  session = next;
  renderDock();
  save();
}

function move(direction, shouldRender = true) {
  if (!acceptInput()) return false;
  const next = neighbor(session.maze, route.at(-1), direction);
  if (next === null) return false;
  const previous = route.indexOf(next);
  if (previous >= 0) route = route.slice(0, previous + 1);
  else route.push(next);
  if (shouldRender) { renderMaze(); renderBoardState(); save(); }
  return true;
}

function undoRoute() {
  if (!acceptInput() || route.length < 2) return;
  route.pop();
  renderMaze(); renderBoardState(); save();
}

function pointCell(event) {
  const maze = session?.maze;
  if (!maze) return null;
  const box = $('maze').getBoundingClientRect();
  const extent = maze.size * CELL + PAD * 2;
  const col = Math.floor(((event.clientX - box.left) / box.width * extent - PAD) / CELL);
  const row = Math.floor(((event.clientY - box.top) / box.height * extent - PAD) / CELL);
  return col >= 0 && row >= 0 && col < maze.size && row < maze.size ? row * maze.size + col : null;
}

function traceTo(cell, continuous = false) {
  if (!acceptInput() || cell === null || cell === route.at(-1)) return;
  const maze = session.maze;
  const trialIndex = session.trialIndex;
  const last = route.at(-1);
  const dx = cell % maze.size - last % maze.size;
  const dy = Math.floor(cell / maze.size) - Math.floor(last / maze.size);
  if (dx && dy) return;
  const distance = Math.abs(dx || dy);
  if (!continuous && distance > 1) return;
  const direction = dx < 0 ? 'W' : dx > 0 ? 'E' : dy < 0 ? 'N' : 'S';
  let changed = false;
  for (let step = 0; step < distance; step += 1) {
    if (session.trialIndex !== trialIndex || !move(direction, false)) break;
    changed = true;
  }
  if (changed) { renderMaze(); renderBoardState(); save(); }
}

function readSetup() {
  return sanitizeSettings({ ...settings, level: $('setup-level').value, n: $('setup-n').value,
    trialTime: Number($('setup-trial-time').value) * 1000, countdownMs: Number($('setup-countdown').value) * 1000,
    numTrials: $('setup-trials').value });
}

function fillSetup() {
  $('setup-level').value = settings.level;
  $('setup-n').value = settings.n;
  $('setup-trial-time').value = settings.trialTime / 1000;
  $('setup-countdown').value = settings.countdownMs / 1000;
  $('setup-trials').value = settings.numTrials;
}

function fillSettings() {
  $('level-select').value = settings.level;
  $('n-select').value = settings.n;
  $('trial-time').value = settings.trialTime / 1000;
  $('countdown-time').value = settings.countdownMs / 1000;
  $('num-trials').value = settings.numTrials;
  $('feedback-select').value = settings.feedback;
  $('keybindings').replaceChildren(...settings.keybindings.map((key, index) => {
    const label = document.createElement('label');
    label.textContent = `Fork ${index + 1}`;
    const input = document.createElement('input');
    input.type = 'text';
    input.maxLength = 1;
    input.pattern = '[A-Za-z0-9]';
    input.required = true;
    input.autocomplete = 'off';
    input.spellcheck = false;
    input.setAttribute('aria-label', `Response key for Fork ${index + 1}`);
    input.dataset.keybinding = index;
    input.dataset.previous = key.toUpperCase();
    input.value = key.toUpperCase();
    label.append(input);
    return label;
  }));
}

for (const button of document.querySelectorAll('[data-move]')) button.addEventListener('click', () => move(button.dataset.move));
$('undo-route').addEventListener('click', undoRoute);
$('reset-route').addEventListener('click', () => {
  if (!acceptInput()) return;
  resetRoute(); renderMaze(); renderBoardState(); save();
});

const frame = $('maze-frame');
frame.addEventListener('pointerdown', event => {
  if (phase !== 'playing' || !event.isPrimary || event.button !== 0) return;
  event.preventDefault();
  frame.focus({ preventScroll: true });
  dragPointer = event.pointerId;
  lastPointerPosition = { clientX: event.clientX, clientY: event.clientY };
  frame.setPointerCapture(event.pointerId);
  traceTo(pointCell(event));
});
frame.addEventListener('pointermove', event => {
  if (event.pointerId !== dragPointer || phase !== 'playing') return;
  const trialIndex = session.trialIndex;
  const samples = event.getCoalescedEvents?.() || [];
  for (const point of [...samples, event]) {
    const previous = lastPointerPosition || point;
    const stepSize = $('maze').getBoundingClientRect().width / session.maze.size / 4;
    const count = Math.max(1, Math.ceil(Math.hypot(point.clientX - previous.clientX, point.clientY - previous.clientY) / stepSize));
    for (let step = 1; step <= count; step += 1) {
      if (phase !== 'playing' || session.trialIndex !== trialIndex) return;
      traceTo(pointCell({
        clientX: previous.clientX + (point.clientX - previous.clientX) * step / count,
        clientY: previous.clientY + (point.clientY - previous.clientY) * step / count,
      }), true);
    }
    lastPointerPosition = { clientX: point.clientX, clientY: point.clientY };
  }
});
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) frame.addEventListener(type, () => { dragPointer = null; lastPointerPosition = null; });

// Pointerdown records at the actual touch/click time, as in N-tropy. Suppress its
// later synthetic click so a press held across the deadline cannot answer twice.
$('response-dock').addEventListener('pointerdown', event => {
  const button = event.target.closest('[data-feature]');
  if (!button || !event.isPrimary || event.button !== 0 || button.disabled) return;
  respond(Number(button.dataset.feature));
});
$('response-dock').addEventListener('click', event => {
  const button = event.target.closest('[data-feature]');
  if (button && event.detail === 0 && !button.disabled) respond(Number(button.dataset.feature));
});

document.addEventListener('keydown', event => {
  if (event.ctrlKey || event.metaKey || event.altKey || document.querySelector('dialog[open]')
      || event.target.closest('input,select,textarea,[contenteditable="true"]')) return;
  const key = event.key.toLowerCase();
  if (key === ' ' && event.target.closest('button')) {
    const matchButton = event.target.closest('[data-feature]');
    if (matchButton) {
      event.preventDefault();
      if (!event.repeat) respond(Number(matchButton.dataset.feature));
    }
    return;
  }
  if (key === ' ' || key === 'escape') {
    event.preventDefault();
    if (event.repeat) return;
    if (key === ' ') togglePlay();
    else stopSession();
    return;
  }
  if (phase !== 'playing') return;
  const feature = settings.keybindings.slice(0, settings.level).indexOf(key);
  if (feature >= 0) {
    event.preventDefault();
    if (!event.repeat) respond(feature);
    return;
  }
  const direction = { ArrowUp: 'N', ArrowRight: 'E', ArrowDown: 'S', ArrowLeft: 'W' }[event.key];
  if (direction) { event.preventDefault(); move(direction); }
  if (event.key === 'Backspace') { event.preventDefault(); undoRoute(); }
});

$('play-toggle').addEventListener('click', togglePlay);
$('pause-toggle').addEventListener('click', () => phase === 'paused' ? resume() : pause());
$('cover-resume').addEventListener('click', resume);
$('setup-form').addEventListener('submit', event => { event.preventDefault(); startFromSetup(); });
$('setup-form').addEventListener('change', () => {
  if (phase !== 'ready' || !$('setup-form').checkValidity()) return;
  settings = readSetup();
  render(); save();
});
$('help-open').addEventListener('click', () => {
  pause('Instructions are closed. Resume when you are ready.');
  $('help-dialog').showModal();
});
$('settings-open').addEventListener('click', () => {
  if (phase === 'ready' && $('setup-form').checkValidity()) settings = readSetup();
  pause('Settings are closed. Resume to keep this session and its remaining time.');
  fillSettings();
  $('settings-dialog').showModal();
});
for (const button of document.querySelectorAll('[data-close]')) button.addEventListener('click', () => $(button.dataset.close).close());
$('keybindings').addEventListener('input', event => {
  const input = event.target.closest('[data-keybinding]');
  if (!input) return;
  const key = input.value.toUpperCase();
  if (!/^[A-Z0-9]$/.test(key)) return;
  const other = [...document.querySelectorAll('[data-keybinding]')].find(field => field !== input && field.value.toUpperCase() === key);
  if (other) { other.value = input.dataset.previous; other.dataset.previous = other.value; }
  input.value = key;
  input.dataset.previous = key;
});
$('settings-form').addEventListener('submit', event => {
  event.preventDefault();
  if (!$('settings-form').reportValidity()) return;
  const next = sanitizeSettings({ level: $('level-select').value, n: $('n-select').value,
    trialTime: Number($('trial-time').value) * 1000, countdownMs: Number($('countdown-time').value) * 1000,
    numTrials: $('num-trials').value, feedback: $('feedback-select').value,
    keybindings: [...document.querySelectorAll('[data-keybinding]')].map(field => field.value) });
  $('settings-dialog').close();
  startSession(next);
});
$('play-again').addEventListener('click', () => startSession());
$('next-level').addEventListener('click', () => {
  if (settings.level < 6) startSession({ ...settings, level: settings.level + 1 });
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden) pause('Paused while you were away. Resume with the same time remaining.');
});
window.addEventListener('pagehide', () => {
  pause('Your saved session is paused. Resume with the same time remaining.');
  save();
});

if (!restore()) {
  session = null;
  clock = null;
  phase = 'ready';
}
fillSetup();
render();
if (phase === 'paused') revealBoard();
save();
