import { DIRECTIONS, createMaze, createSession, advanceSession, getRecallTarget, neighbor } from './engine.mjs?v=cv1';

const $ = id => document.getElementById(id);
const LABELS = { N: 'Up', E: 'Right', S: 'Down', W: 'Left' };
const STORAGE_KEY = 'poi.cognivision.session.v1';
const CELL = 44;
const PAD = 14;
let session;
let phase = 'play';
let route = [];
let recall = [];
let activeSlot = 0;
let recallEdits = [];
let feedbackMaze = null;
let dragPointer = null;
let lastPointerPosition = null;
let storageAvailable = true;

const currentMaze = () => phase === 'feedback' ? feedbackMaze : session.maze;
const isSolved = () => phase === 'play' && route.at(-1) === session.maze.end;
const target = () => getRecallTarget(session.history, session.n);
const completeAnswer = () => recall.length === session.level && recall.every(value => DIRECTIONS.includes(value));
const seed = () => globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random()}`;

function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      version: 1, level: session.level, n: session.n, seed: session.seed,
      answers: session.history.map(record => record.answer), phase, route, recall, activeSlot,
    }));
    $('save-status').textContent = 'Progress saved on this device';
    storageAvailable = true;
  } catch {
    storageAvailable = false;
    $('save-status').textContent = 'Progress stays in this tab; saving is unavailable';
  }
}

function validRoute(candidate, maze) {
  if (!maze || !Array.isArray(candidate) || !candidate.length || candidate[0] !== maze.start
      || candidate.length > maze.cells.length || new Set(candidate).size !== candidate.length) return false;
  return candidate.every((cell, index) => Number.isInteger(cell)
    && cell >= 0 && cell < maze.cells.length
    && (!index || DIRECTIONS.some(direction => neighbor(maze, candidate[index - 1], direction) === cell)));
}

function restore() {
  let raw;
  try { raw = localStorage.getItem(STORAGE_KEY); } catch { storageAvailable = false; return false; }
  if (!raw) return false;
  try {
    const saved = JSON.parse(raw);
    if (saved.version !== 1 || typeof saved.seed !== 'string' || saved.seed.length > 160
        || !Array.isArray(saved.answers) || saved.answers.length > 13
        || !['play', 'feedback', 'summary'].includes(saved.phase)) return false;
    let rebuilt = createSession({ level: saved.level, n: saved.n, seed: saved.seed });
    if (saved.answers.length > rebuilt.n + rebuilt.rounds) return false;
    for (const answer of saved.answers) rebuilt = advanceSession(rebuilt, answer);
    if (saved.phase === 'feedback' && !rebuilt.history.length) return false;
    if (saved.phase === 'summary' && !rebuilt.complete) return false;
    session = rebuilt;
    phase = rebuilt.complete && saved.phase === 'play' ? 'summary' : saved.phase;
    feedbackMaze = phase === 'feedback'
      ? createMaze({ level: session.level, seed: `${session.seed}|maze:${session.roundIndex - 1}` }) : null;
    const maze = currentMaze();
    route = maze ? (validRoute(saved.route, maze) ? saved.route : [maze.start]) : [];
    if (phase === 'feedback') route = [...maze.solution];
    recall = Array.isArray(saved.recall) && saved.recall.length === session.level
      && saved.recall.every(value => value === null || DIRECTIONS.includes(value))
      ? saved.recall : Array(session.level).fill(null);
    activeSlot = Number.isInteger(saved.activeSlot) && saved.activeSlot >= 0 && saved.activeSlot < session.level
      ? saved.activeSlot : recall.indexOf(null);
    return true;
  } catch { return false; }
}

function resetInputs() {
  route = session.maze ? [session.maze.start] : [];
  recall = Array(session.level).fill(null);
  recallEdits = [];
  activeSlot = 0;
  feedbackMaze = null;
  dragPointer = null;
}

function startSession(level = 1, n = 1) {
  session = createSession({ level, n, seed: seed() });
  phase = 'play';
  resetInputs();
  render();
  save();
}

function setText(id, value) { $(id).textContent = value; }

function metric(id, value, detail) {
  const small = document.createElement('small');
  small.textContent = detail;
  $(id).replaceChildren(document.createTextNode(value), small);
}

function renderMetrics() {
  const round = phase === 'feedback' ? session.lastResult.roundIndex + 1
    : phase === 'summary' ? session.n + session.rounds : session.roundIndex + 1;
  metric('level-label', `Level ${session.level}`, `${session.level} ${session.level === 1 ? 'fork' : 'forks'}`);
  metric('n-label', `${session.n}-back`, session.n === 1 ? 'previous maze' : `${session.n} mazes earlier`);
  metric('round-label', `Maze ${round}`, `of ${session.n + session.rounds}`);
  metric('score-label', session.score.total ? `${session.score.correct} / ${session.score.total}` : '—',
    session.score.total ? 'patterns recalled' : 'building memory');
  $('session-progress').replaceChildren(...Array.from({ length: session.n + session.rounds }, (_, index) => {
    const segment = document.createElement('span');
    const record = session.history[index];
    segment.className = `progress-segment${record ? record.correct === false ? ' missed' : ' done' : index === session.roundIndex && phase === 'play' ? ' current' : ''}`;
    segment.title = `Maze ${index + 1}: ${record ? record.warmup ? 'warm-up complete' : record.correct ? 'recall correct' : 'recall missed' : 'ahead'}`;
    return segment;
  }));
}

function cellCenter(cell, size) {
  return [PAD + (cell % size + 0.5) * CELL, PAD + (Math.floor(cell / size) + 0.5) * CELL];
}

function renderMaze() {
  const maze = currentMaze();
  if (!maze) return;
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
    const choice = phase === 'feedback' ? maze.decisionCells.indexOf(cell) : -1;
    layers.push(`<circle class="${choice < 0 ? 'maze-fork' : 'maze-decision'}" cx="${cx}" cy="${cy}" r="${choice < 0 ? 4.5 : 11}"/>`);
    if (choice >= 0) layers.push(`<text class="maze-decision-label" x="${cx}" y="${cy}">${choice + 1}</text>`);
  }
  const [sx, sy] = cellCenter(maze.start, maze.size);
  const [ex, ey] = cellCenter(maze.end, maze.size);
  layers.push(`<circle class="maze-start" cx="${sx}" cy="${sy}" r="14"/><text class="maze-start-label" x="${sx}" y="${sy}">IN</text>`);
  layers.push(`<rect class="maze-exit" x="${ex - 14}" y="${ey - 14}" width="28" height="28" rx="5"/><text class="maze-exit-label" x="${ex}" y="${ey}">OUT</text>`);
  const last = route.at(-1);
  if (last !== maze.start && last !== maze.end) {
    const [cx, cy] = cellCenter(last, maze.size);
    layers.push(`<circle class="maze-player" cx="${cx}" cy="${cy}" r="8"/>`);
  }
  const current = route.at(-1);
  const available = DIRECTIONS.filter(direction => neighbor(maze, current, direction) !== null);
  const description = `${maze.size} by ${maze.size} maze. Start: row ${Math.floor(maze.start / maze.size) + 1}, column ${maze.start % maze.size + 1}. Exit: row ${Math.floor(maze.end / maze.size) + 1}, column ${maze.end % maze.size + 1}. Hollow circles mark forks. ${phase === 'feedback' ? 'The solved route is shown with numbered choices.' : 'Trace through open corridors.'}`;
  svg.innerHTML = `<title id="maze-title">Maze ${phase === 'feedback' ? session.lastResult.roundIndex + 1 : session.roundIndex + 1}</title><desc id="maze-description">${description}</desc>${layers.join('')}`;
  setText('position-status', `Row ${Math.floor(current / maze.size) + 1}, column ${current % maze.size + 1}. ${current === maze.end ? 'Exit reached.' : `Open directions: ${available.map(direction => LABELS[direction]).join(', ')}.`}`);
  for (const button of document.querySelectorAll('[data-move]')) button.disabled = phase !== 'play' || !available.includes(button.dataset.move);
  $('undo-route').disabled = phase !== 'play' || route.length <= 1;
  $('reset-route').disabled = phase !== 'play' || route.length <= 1;
}

function renderRecallSlots() {
  $('recall-slots').replaceChildren(...recall.map((value, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = `pattern-slot${value ? ' selected' : ''}${index === activeSlot ? ' current' : ''}`;
    button.dataset.slot = String(index);
    button.setAttribute('aria-label', `Choice ${index + 1}: ${value ? LABELS[value] : 'empty'}. Select to edit.`);
    button.setAttribute('aria-pressed', String(index === activeSlot));
    const number = document.createElement('span');
    number.className = 'slot-number';
    number.textContent = String(index + 1);
    button.append(number, document.createTextNode(value || '·'));
    return button;
  }));
  for (const button of document.querySelectorAll('[data-recall]')) button.disabled = activeSlot < 0 || phase !== 'play';
  $('undo-recall').disabled = !recall.some(Boolean);
  $('clear-recall').disabled = !recall.some(Boolean);
}

function renderPlay() {
  const earlier = target();
  const warmup = !earlier;
  setText('maze-kicker', `Maze ${session.roundIndex + 1} · ${session.level} ${session.level === 1 ? 'fork choice' : 'fork choices'}`);
  setText('maze-heading', isSolved() ? 'Route found.' : 'Find the exit.');
  setText('phase-tag', warmup ? `Warm-up ${session.roundIndex + 1} / ${session.n}` : `${session.n}-back`);
  setText('memory-distance', `${session.n}-back`);
  setText('memory-kicker', warmup ? 'Build your memory' : 'Recall the earlier maze');
  setText('memory-heading', warmup ? 'First, make a memory.' : `Remember maze ${earlier.roundIndex + 1}.`);
  setText('memory-instruction', warmup
    ? `Solve this maze. Remember the ${session.level === 1 ? 'direction you take at its fork' : `${session.level} directions you take at forks`} on the final route.`
    : `Enter its ${session.level === 1 ? 'fork choice' : `${session.level} fork choices`} in order, from start to exit. Keep that earlier pattern in mind while solving this maze.`);
  setText('memory-footnote', warmup
    ? `Recall starts on maze ${session.n + 1}. The first ${session.n === 1 ? 'maze builds' : `${session.n} mazes build`} your memory.`
    : `Recall maze ${earlier.roundIndex + 1}, ${session.n === 1 ? 'one maze' : `${session.n} mazes`} back. You can edit any choice before submitting.`);
  $('warmup-visual').hidden = !warmup;
  $('recall-controls').hidden = warmup;
  if (!warmup) renderRecallSlots();
  const answerReady = warmup || completeAnswer();
  const solved = isSolved();
  $('route-check').classList.toggle('ready', solved);
  $('recall-check').classList.toggle('ready', answerReady);
  setText('route-check-text', solved ? 'Start and exit connected' : 'Connect start to exit');
  setText('recall-check-text', warmup ? 'No recall during warm-up' : `${recall.filter(Boolean).length} of ${session.level} memory choices entered`);
  $('submit-round').disabled = !solved || !answerReady;
  setText('submit-round', warmup ? 'Lock in route' : 'Submit route & recall');
  setText('submission-note', solved && !answerReady ? `Now enter the pattern from maze ${earlier.roundIndex + 1}.` : 'Take your time. There is no timer.');
}

function patternReadout(id, pattern, wrongAnswer = null) {
  $(id).replaceChildren(...pattern.features.map((direction, index) => {
    const chip = document.createElement('span');
    chip.className = `pattern-chip${wrongAnswer && wrongAnswer[index] !== direction ? ' wrong' : ''}`;
    const number = document.createElement('small');
    number.textContent = String(index + 1);
    chip.append(number, document.createTextNode(LABELS[direction]));
    return chip;
  }));
}

function renderFeedback() {
  const result = session.lastResult;
  setText('maze-kicker', `Maze ${result.roundIndex + 1} · solution`);
  setText('maze-heading', 'The choices that got you here.');
  setText('phase-tag', 'Maze solved');
  setText('feedback-kicker', result.warmup ? 'Memory stored' : result.correct ? 'Maze solved · recall correct' : 'Maze solved · recall missed');
  setText('feedback-heading', result.warmup ? 'Keep this pattern.' : result.correct ? 'You kept the thread.' : 'Keep going. A new pattern awaits.');
  setText('feedback-detail', result.warmup
    ? 'The numbered forks show the choices on your final route. Remember them in this order.'
    : result.correct
      ? `You recalled every fork choice from maze ${result.targetRoundIndex + 1}. Now remember the pattern you just solved.`
      : `You recalled ${result.matches} of ${result.total} choices from maze ${result.targetRoundIndex + 1}. Review the answer, then store this new route.`);
  $('feedback-panel').classList.toggle('missed', !result.warmup && !result.correct);
  $('previous-answer').hidden = result.warmup || result.correct;
  if (!result.warmup && !result.correct) {
    setText('previous-answer-label', `Maze ${result.targetRoundIndex + 1} · correct pattern`);
    patternReadout('expected-pattern', result.targetPattern, result.answer);
    setText('answer-note', `You entered: ${result.answer.map(direction => LABELS[direction]).join(', ')}.`);
  }
  setText('encode-label', `Maze ${result.roundIndex + 1} · remember these choices`);
  patternReadout('current-pattern', result.currentPattern);
  const recallRound = result.roundIndex + session.n + 1;
  setText('encode-note', recallRound <= session.n + session.rounds
    ? `You’ll recall this pattern on maze ${recallRound}. Ignore bends; keep only these fork choices.`
    : 'This route completes part of your final memory stream. No later recall is scheduled for it in this session.');
  setText('next-round', session.complete ? 'See session results' : 'Next maze');
}

function renderSummary() {
  const { score, level, n, rounds } = session;
  setText('summary-description', `Level ${level}, ${n}-back. You solved ${n + rounds} mazes and recalled ${score.correct} of ${score.total} complete patterns.`);
  setText('summary-mazes', n + rounds);
  setText('summary-recall', `${score.correct} / ${score.total}`);
  setText('summary-features', `${score.featureMatches} / ${score.featureTotal}`);
  setText('summary-suggestion', level < 6
    ? `Level ${level + 1} adds one more fork choice to every pattern. Your n-back distance stays at ${n}. You can also repeat this level with fresh mazes.`
    : 'You reached the foundation’s longest patterns. Repeat with fresh mazes or change your n-back distance in Settings.');
  $('next-level').hidden = level >= 6;
  setText('next-level', `Try level ${level + 1}`);
}

function render() {
  document.body.dataset.phase = phase;
  $('play-area').hidden = phase === 'summary';
  $('summary-panel').hidden = phase !== 'summary';
  $('feedback-panel').hidden = phase !== 'feedback';
  document.querySelector('.action-panel').hidden = phase !== 'play';
  document.querySelector('.memory-panel').hidden = phase !== 'play';
  document.querySelector('.console').classList.toggle('has-feedback', phase === 'feedback');
  renderMetrics();
  if (phase === 'summary') renderSummary();
  else {
    renderMaze();
    if (phase === 'play') renderPlay();
    else renderFeedback();
  }
  if (!storageAvailable) setText('save-status', 'Progress stays in this tab; saving is unavailable');
}

function move(direction, shouldRender = true) {
  if (phase !== 'play') return false;
  const next = neighbor(session.maze, route.at(-1), direction);
  if (next === null) return false;
  const previous = route.indexOf(next);
  if (previous >= 0) route = route.slice(0, previous + 1);
  else route.push(next);
  if (shouldRender) { renderMaze(); renderPlay(); save(); }
  return true;
}

function undoRoute() {
  if (phase !== 'play' || route.length < 2) return;
  route.pop();
  renderMaze();
  renderPlay();
  save();
}

function pointCell(event) {
  const maze = currentMaze();
  if (!maze) return null;
  const box = $('maze').getBoundingClientRect();
  const extent = maze.size * CELL + PAD * 2;
  const col = Math.floor(((event.clientX - box.left) / box.width * extent - PAD) / CELL);
  const row = Math.floor(((event.clientY - box.top) / box.height * extent - PAD) / CELL);
  return col >= 0 && row >= 0 && col < maze.size && row < maze.size ? row * maze.size + col : null;
}

function traceTo(cell, continuous = false) {
  if (phase !== 'play' || cell === null || cell === route.at(-1)) return;
  const maze = session.maze;
  const last = route.at(-1);
  const dx = cell % maze.size - last % maze.size;
  const dy = Math.floor(cell / maze.size) - Math.floor(last / maze.size);
  if (dx && dy) return;
  const distance = Math.abs(dx || dy);
  if (!continuous && distance > 1) return;
  const direction = dx < 0 ? 'W' : dx > 0 ? 'E' : dy < 0 ? 'N' : 'S';
  let changed = false;
  for (let step = 0; step < distance; step += 1) {
    if (!move(direction, false)) break;
    changed = true;
  }
  if (changed) { renderMaze(); renderPlay(); save(); }
}

for (const button of document.querySelectorAll('[data-move]')) button.addEventListener('click', () => move(button.dataset.move));
$('undo-route').addEventListener('click', undoRoute);
$('reset-route').addEventListener('click', () => {
  if (phase !== 'play') return;
  route = [session.maze.start];
  renderMaze(); renderPlay(); save();
});

const frame = $('maze-frame');
frame.addEventListener('pointerdown', event => {
  if (phase !== 'play' || !event.isPrimary || event.button !== 0) return;
  event.preventDefault();
  frame.focus({ preventScroll: true });
  dragPointer = event.pointerId;
  lastPointerPosition = { clientX: event.clientX, clientY: event.clientY };
  frame.setPointerCapture(event.pointerId);
  traceTo(pointCell(event));
});
frame.addEventListener('pointermove', event => {
  if (event.pointerId !== dragPointer || phase !== 'play') return;
  // Sample the actual finger trace so a fast movement does not skip cells.
  // Each accepted step still passes neighbor(), including across a corner.
  const samples = event.getCoalescedEvents?.() || [];
  for (const point of [...samples, event]) {
    const previous = lastPointerPosition || point;
    const stepSize = $('maze').getBoundingClientRect().width / session.maze.size / 4;
    const count = Math.max(1, Math.ceil(Math.hypot(point.clientX - previous.clientX, point.clientY - previous.clientY) / stepSize));
    for (let step = 1; step <= count; step += 1) traceTo(pointCell({
      clientX: previous.clientX + (point.clientX - previous.clientX) * step / count,
      clientY: previous.clientY + (point.clientY - previous.clientY) * step / count,
    }), true);
    lastPointerPosition = { clientX: point.clientX, clientY: point.clientY };
  }
});
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) frame.addEventListener(type, () => { dragPointer = null; lastPointerPosition = null; });

document.addEventListener('keydown', event => {
  if (phase !== 'play' || event.ctrlKey || event.metaKey || event.altKey
      || document.querySelector('dialog[open]')
      || event.target.closest('input,select,textarea,#recall-controls')
      || (event.target.tagName === 'BUTTON' && !event.target.dataset.move)) return;
  const direction = { ArrowUp: 'N', ArrowRight: 'E', ArrowDown: 'S', ArrowLeft: 'W', w: 'N', d: 'E', s: 'S', a: 'W' }[event.key.length === 1 ? event.key.toLowerCase() : event.key];
  if (direction) { event.preventDefault(); move(direction); }
  if (event.key === 'Backspace') { event.preventDefault(); undoRoute(); }
});

$('recall-slots').addEventListener('click', event => {
  const button = event.target.closest('[data-slot]');
  if (!button || phase !== 'play') return;
  activeSlot = Number(button.dataset.slot);
  renderRecallSlots();
  // Rebuilding the slots must not strand keyboard focus on the document.
  $('recall-slots').querySelector(`[data-slot="${activeSlot}"]`)?.focus({ preventScroll: true });
  save();
});
for (const button of document.querySelectorAll('[data-recall]')) button.addEventListener('click', () => {
  if (phase !== 'play' || !target() || activeSlot < 0) return;
  recallEdits.push({ values: [...recall], slot: activeSlot });
  if (recallEdits.length > 50) recallEdits.shift();
  recall[activeSlot] = button.dataset.recall;
  activeSlot = recall.indexOf(null);
  renderPlay();
  save();
});
$('undo-recall').addEventListener('click', () => {
  if (phase !== 'play') return;
  const previous = recallEdits.pop();
  if (previous) { recall = previous.values; activeSlot = previous.slot; }
  else {
    const last = recall.findLastIndex(Boolean);
    if (last >= 0) { recall[last] = null; activeSlot = last; }
  }
  renderPlay(); save();
});
$('clear-recall').addEventListener('click', () => {
  if (phase !== 'play') return;
  recallEdits.push({ values: [...recall], slot: activeSlot });
  recall = Array(session.level).fill(null);
  activeSlot = 0;
  renderPlay(); save();
});

$('submit-round').addEventListener('click', () => {
  if (phase !== 'play' || !isSolved() || (target() && !completeAnswer())) return;
  feedbackMaze = session.maze;
  session = advanceSession(session, recall);
  phase = 'feedback';
  dragPointer = null;
  render(); save();
  $('feedback-panel').scrollIntoView({ block: 'nearest', behavior: 'instant' });
  $('next-round').focus({ preventScroll: true });
});
$('next-round').addEventListener('click', () => {
  if (phase !== 'feedback') return;
  phase = session.complete ? 'summary' : 'play';
  resetInputs();
  render(); save();
  if (phase === 'play') {
    $('maze-frame').scrollIntoView({ block: 'center', behavior: 'instant' });
    $('maze-frame').focus({ preventScroll: true });
  } else $('summary-panel').scrollIntoView({ block: 'center', behavior: 'instant' });
});

$('help-open').addEventListener('click', () => $('help-dialog').showModal());
$('settings-open').addEventListener('click', () => {
  $('level-select').value = String(session.level);
  $('n-select').value = String(session.n);
  $('settings-dialog').showModal();
});
for (const button of document.querySelectorAll('[data-close]')) button.addEventListener('click', () => $(button.dataset.close).close());
$('settings-form').addEventListener('submit', event => {
  event.preventDefault();
  $('settings-dialog').close();
  startSession(Number($('level-select').value), Number($('n-select').value));
  $('maze-frame').scrollIntoView({ block: 'center', behavior: 'instant' });
  $('maze-frame').focus({ preventScroll: true });
});
$('play-again').addEventListener('click', () => { startSession(session.level, session.n); $('maze-frame').focus({ preventScroll: true }); });
$('next-level').addEventListener('click', () => { if (session.level < 6) { startSession(session.level + 1, session.n); $('maze-frame').focus({ preventScroll: true }); } });

if (restore()) render();
else startSession();
