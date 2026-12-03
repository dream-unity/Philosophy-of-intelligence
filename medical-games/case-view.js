// Ward record, disputed-chart scratchpad, and three-patient N-back views.
import { PATIENTS, PATIENT_BY_ID } from './roster.js';
import { evalClauseOnWorld } from './case-logic.js';
import { wardCheckContrasts } from './ward-debrief.js';
import { nbackRival } from './clinical-round.js';
import { TOTAL_REASONING_TYPES } from './reasoning-types.js';
import { canSubmitNBack } from './trauma-session.js';
import { TERM_BY_KEY } from './ladder-clinical-lexicon.js';

function esc(str) {
  return String(str)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

function patientName(id) {
  return PATIENT_BY_ID[id]?.name || id;
}

function renderReadings(readings) {
  return readings.map(({id, value}) =>
    `<span class="tm-reading"><span class="tm-pname" data-pid="${esc(id)}">${esc(patientName(id))}</span> <b>${esc(value)}</b></span>`
  ).join(' ');
}

export function applyPatientBoardHighlight(container, highlightedId, ruledOutIds) {
  if (!container) return;
  const ruledSet = ruledOutIds instanceof Set ? ruledOutIds : new Set();
  container.querySelectorAll('.tm-pname[data-pid]').forEach((el) => {
    const pid = el.dataset.pid;
    el.classList.toggle('is-hl', !!highlightedId && pid === highlightedId);
    el.classList.toggle('is-ruled-out', ruledSet.has(pid));
  });
}

function orderRecordIndices(records, sortMode) {
  const entries = records.map((rec, idx) => ({ rec, idx }));
  if (sortMode === 'time') {
    return entries.sort((a, b) => a.rec.timeRank - b.rec.timeRank).map((e) => e.idx);
  }
  if (sortMode === 'wing') {
    return entries.sort((a,b) => a.rec.siteIdx - b.rec.siteIdx || a.rec.timeRank - b.rec.timeRank)
      .map(entry => entry.idx);
  }
  return entries.sort((a,b) => a.rec.filingOrder - b.rec.filingOrder).map(entry => entry.idx);
}

export function renderClinicalDossier(container, {
  trial,
  useShortlist,
  selectedIds,
  debrief,
  isLastCase,
  onNextTrial,
  onHoldToggle,
  onReviewCheck,
  holdDebrief,
  highlightedPatientId = null,
  ruledOutIds = null,
  chartSortMode = 'default',
  onChangeSortMode = null,
  hypothesisFlips = null,
  onToggleHypothesisFlip = null,
  onClearMarks = null,
}) {
  const decisiveSet = new Set(debrief ? trial.explanation.decisiveChannels : []);
  const targetCount = trial.targets.length;
  const remainingSlots = Math.max(0, targetCount - selectedIds.length);
  const hasCrossChecks = trial.crossChecks.length > 0;
  const flipSet = hypothesisFlips instanceof Set ? hypothesisFlips : new Set();
  const hasMarks = (ruledOutIds && ruledOutIds.size > 0) || flipSet.size > 0;

  const slotsHtml = Array.from({ length: targetCount }, (_, i) => {
    const filled = i < selectedIds.length;
    return `<span class="tm-slot ${filled ? 'is-used' : 'is-ready'}" aria-hidden="true">${filled ? '●' : '○'}</span>`;
  }).join('');

  const shortlistHtml =
    useShortlist && trial.tierRank <= 3
      ? `<span class="tm-shortlist-inline" aria-label="Candidate shortlist">
           <span class="tm-meta-label">Shortlist</span>
           <span class="tm-shortlist-names">${trial.shortlist
             .map((id) => `<span class="tm-pname" data-pid="${esc(id)}">${esc(patientName(id))}</span>`)
             .join(' · ')}</span>
         </span>`
      : '';

  const displayOrder = orderRecordIndices(trial.records, chartSortMode);

  const cardsHtml = displayOrder
    .map((idx) => {
      const rec = trial.records[idx];
      const isDecisive = decisiveSet.has(rec.channelId);
      const trueBit = (trial.trueWorldMask >> idx) & 1;
      const isTestingFlip = !debrief && rec.disputed && flipSet.has(idx);

      const resolvedNote =
        debrief && rec.disputed
          ? `<div class="tm-resolved-state ${trueBit === 1 ? 'is-held' : 'is-flipped'}">${
              trueBit === 1 ? '✓ Confirmed as printed' : '↺ Alternate reading held'
            }</div>`
          : '';

      const readings = (debrief ? !trueBit : isTestingFlip) ? rec.alternate : rec.shown;
      const flipBtn =
        !debrief && rec.disputed
          ? `<button type="button" class="tm-flip-btn ${isTestingFlip ? 'is-flipped' : ''}" data-flip-idx="${idx}" aria-pressed="${isTestingFlip ? 'true' : 'false'}" title="Preview alternate reading in your scratchpad">${
              isTestingFlip ? '↺ Alt On' : '? Test Flip'
            }</button>`
          : rec.disputed
            ? `<span class="tm-qmark" title="Disputed chart">?</span>`
            : '';

      const wingClass = rec.siteIdx === 0 ? 'is-wing-a' : 'is-wing-b';

      return `<article class="tm-rec-card ${rec.disputed ? 'is-disputed' : ''} ${isTestingFlip ? 'is-testing-flip' : ''} ${isDecisive ? 'is-decisive' : ''}">
        <div class="tm-rec-head">
          <span class="tm-rec-time tm-tabular">${esc(rec.shortLabel)}</span>
          <span class="tm-rec-site ${wingClass}">${esc(rec.site)}</span>
          <strong class="tm-rec-label">${esc(rec.label)}</strong>
          <span class="tm-rec-metrics">${flipBtn}</span>
        </div>
        <div class="tm-readings">${renderReadings(readings)}</div>
        ${!debrief && rec.disputed ? `<div class="tm-uncertain-note">Disputed</div>` : resolvedNote}
      </article>`;
    })
    .join('');

  const contrasts = debrief && hasCrossChecks ? wardCheckContrasts(trial) : [];
  const crossChecksHtml = hasCrossChecks
    ? `<aside class="tm-crosschecks" aria-label="Chart cross-checks">
         <div class="tm-section-head">
           <span class="tm-meta-label">Cross-Checks</span>
           <span class="tm-meta-sub">${
             debrief
               ? 'Checks on your final chart view'
               : 'Labels: correct or swapped.'
           }</span>
         </div>
         <ul class="tm-cc-list">
           ${trial.crossChecks
             .map((cc, i) => {
               let checkMark = '';
               if (debrief) {
                 const matched = evalClauseOnWorld(cc, debrief.chartMask);
                 const label = matched ? 'Matched your chart view' : 'Contradicted your chart view';
                 checkMark = `<span class="tm-cc-status ${matched ? 'is-ok' : 'is-clash'}" aria-label="${label}" title="${label}">${matched ? '✓' : '✕'}</span>`;
               }
               return `<li class="tm-cc-item">
                 ${checkMark}
                 ${cc.symbol ? `<span class="tm-cc-op">${esc(cc.symbol)}</span>` : ''}
                 ${contrasts[i] ? `<details class="tm-cc-why"><summary class="tm-cc-text">${esc(cc.text)}</summary>
                   <span>${esc(contrasts[i])}</span></details>` : `<span class="tm-cc-text">${esc(cc.text)}</span>`}
               </li>`;
             })
             .join('')}
         </ul>
       </aside>`
    : '';

  // Top Focal Anchor: Active Clinical Directive -> swaps cleanly IN-PLACE to Post-Case Debrief
  let topPanelHtml = '';
  if (!debrief) {
    topPanelHtml = `<section class="tm-order-card" aria-label="Clinical directive">
      <div class="tm-order-main">${esc(trial.order)}</div>
      <div class="tm-order-subrow">
        <span class="tm-order-detail">${esc(trial.detail)}</span>
        ${shortlistHtml}
      </div>
    </section>`;
  } else {
    const outcomeClass = debrief.cleared ? 'is-clear' : 'is-miss';
    const secStr = (debrief.elapsedMs / 1000).toFixed(1);
    const fastCall =
      debrief.cleared && debrief.elapsedMs <= 10500
        ? `<span class="tm-fast-tag">⚡ Fast Call</span>`
        : '';
    const outcomeHeading = debrief.cleared
      ? `Stabilized · ${secStr}s`
      : debrief.reason === 'timeout'
        ? 'Code Blue · Patient Crashed'
        : `Wrong Intervention (${esc(patientName(debrief.wrongId))})`;
    const rivalHtml = debrief.rival
      ? `<div class="tm-debrief-rival"><strong>Why not ${esc(debrief.rival.patientName)}?</strong> ${esc(debrief.rival.reason)}</div>`
      : '';
    const ladderBanner = debrief.ladderEvent
      ? `<span class="tm-ladder-note">${
          debrief.ladderEvent.type === 'promoted'
            ? `▲ Promoted to ${esc(debrief.ladderEvent.tier.label)}`
            : `▼ Stepped down to ${esc(debrief.ladderEvent.tier.label)}`
        }</span>`
      : '';

    const r = trial.reasoningMeta;
    const nextLabel = isLastCase ? 'View Summary (Space)' : 'Next Case (Space)';
    topPanelHtml = `<section class="tm-debrief ${outcomeClass}" aria-live="polite">
      <div class="tm-debrief-top">
        <div class="tm-debrief-headline">
          <strong class="tm-debrief-title">${outcomeHeading}</strong>
          ${fastCall}
          <span class="tm-debrief-targets">Target${trial.targets.length > 1 ? 's' : ''}: <strong>${esc(
            trial.targets.map(patientName).join(', ')
          )}</strong></span>
          ${ladderBanner}
        </div>
        <div class="tm-debrief-actions">
          <button type="button" class="tm-btn tm-btn-ghost tm-btn-compact" data-action="hold-debrief">${
            holdDebrief ? 'Auto-Next Off' : 'Hold'
          }</button>
          <button type="button" class="tm-btn tm-btn-primary tm-btn-compact" data-action="next-trial">${nextLabel}</button>
        </div>
      </div>
      <div class="tm-debrief-cols">
        <div class="tm-debrief-col">
          <div class="tm-debrief-proof">${esc(trial.explanation.proof)}</div>
          ${rivalHtml}
        </div>
        <div class="tm-debrief-col tm-lesson-col">
          <div class="tm-lesson-head tm-debrief-type-badge">#${r.number}/${TOTAL_REASONING_TYPES} ${esc(r.name)} · ${esc(r.levelLabel)} · ${esc(r.familyShort)}</div>
          <div class="tm-lesson-copy">${esc(trial.explanation.term)}</div>
          <div class="tm-lesson-copy"><strong>${esc(r.coreOperation)}</strong> ${trial.explanation.partner ? `Also used: ${esc(trial.explanation.partner)}.` : ''}</div>
        </div>
      </div>
    </section>`;
  }

  const dispatchText = trial.scenario.dispatch
    ? `<span class="tm-dispatch-text">${esc(trial.scenario.dispatch)}</span>`
    : '';

  const sortButtonsHtml = `
    <div class="tm-chart-toolbar" role="toolbar" aria-label="Chart view controls">
      <div class="tm-sort-group" role="group" aria-label="Sort clinical charts">
        <button type="button" class="tm-tool-btn ${chartSortMode === 'default' ? 'is-active' : ''}" data-sort-mode="default" aria-pressed="${chartSortMode === 'default' ? 'true' : 'false'}">Shift</button>
        <button type="button" class="tm-tool-btn ${chartSortMode === 'time' ? 'is-active' : ''}" data-sort-mode="time" aria-pressed="${chartSortMode === 'time' ? 'true' : 'false'}">By Finding</button>
        <button type="button" class="tm-tool-btn ${chartSortMode === 'wing' ? 'is-active' : ''}" data-sort-mode="wing" aria-pressed="${chartSortMode === 'wing' ? 'true' : 'false'}">By Wing</button>
      </div>
      ${
        hasMarks && !debrief
          ? `<button type="button" class="tm-tool-btn tm-tool-clear" data-action="clear-marks">Clear Marks</button>`
          : ''
      }
    </div>
  `;

  container.innerHTML = `
    <div class="tm-dossier-header">
      <div class="tm-dossier-meta">
        <span class="tm-phase-text">${esc(trial.phaseMeta.label)}</span>
        <span class="tm-sep" aria-hidden="true">·</span>
        <span class="tm-scenario-text">${esc(trial.scenario.title)}</span>
        ${dispatchText}
      </div>
      <div class="tm-slots-readout" aria-label="${remainingSlots} of ${targetCount} interventions remaining">
        <span class="tm-meta-label">Actions</span>
        <span class="tm-slots-pips">${slotsHtml}</span>
        <span class="tm-slots-num">${remainingSlots}/${targetCount}</span>
      </div>
    </div>

    ${topPanelHtml}

    <div class="tm-charts-section">
      ${sortButtonsHtml}
      <div class="tm-dossier-body ${hasCrossChecks ? 'has-crosschecks' : ''}">
        <section class="tm-chart-grid" aria-label="Clinical records">
          ${cardsHtml}
        </section>
        ${crossChecksHtml}
      </div>
    </div>
  `;

  applyPatientBoardHighlight(container, highlightedPatientId, ruledOutIds);

  if (debrief && onReviewCheck) {
    container.querySelectorAll('.tm-cc-why').forEach(detail => {
      detail.addEventListener('toggle', () => {
        if (container.contains(detail)) onReviewCheck(Boolean(container.querySelector('.tm-cc-why[open]')));
      });
    });
  }
  const nextBtn = container.querySelector('[data-action="next-trial"]');
  if (nextBtn && onNextTrial) nextBtn.addEventListener('click', onNextTrial);
  const holdBtn = container.querySelector('[data-action="hold-debrief"]');
  if (holdBtn && onHoldToggle) holdBtn.addEventListener('click', onHoldToggle);
  const clearBtn = container.querySelector('[data-action="clear-marks"]');
  if (clearBtn && onClearMarks) clearBtn.addEventListener('click', onClearMarks);

  if (onChangeSortMode) {
    container.querySelectorAll('[data-sort-mode]').forEach((btn) => {
      btn.addEventListener('click', () => onChangeSortMode(btn.dataset.sortMode));
    });
  }
  if (onToggleHypothesisFlip) {
    container.querySelectorAll('[data-flip-idx]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        onToggleHypothesisFlip(Number(btn.dataset.flipIdx));
      });
    });
  }
}

function formatNbCountdown(sec) {
  const s = Math.max(0, Math.ceil(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${String(rem).padStart(2, '0')}`;
}

export function renderNBackView(container, {
  trial,
  answers,
  debrief,
  climbProgress,
  isLastCase = false,
  holdDebrief = false,
  onChooseVerdict,
  onChooseLock,
  onSubmit,
  onNextRound,
  onHoldToggle,
}) {
  const isEncoding = trial.truth.isEncoding;
  const anchorRound = trial.index - trial.level;

  // Memory-Depth Ribbon: shows logged rounds with accuracy dots and highlights the N-Back Echo Target
  const ribbonSlots = [];
  const trail = trial.historyTrail || [];
  for (const prev of trail) {
    const isAnchor = !isEncoding && prev.index === anchorRound;
    const statusDot =
      prev.perfect === true
        ? '<span class="tm-nb-dot is-ok">✓</span>'
        : prev.perfect === false
          ? '<span class="tm-nb-dot is-miss">✕</span>'
          : '';
    ribbonSlots.push(
      `<div class="tm-nb-slot ${isAnchor ? 'is-anchor' : ''}">
         <span>#${prev.index}</span>${statusDot}${
           isAnchor ? `<span class="tm-nb-slot-label">${trial.level}-Back Echo</span>` : ''
         }
       </div>`
    );
  }
  ribbonSlots.push(
    `<div class="tm-nb-slot is-current">
       <span>#${trial.index}</span>
       <span class="tm-nb-slot-label">${isEncoding ? `Encode ${trial.index}/${trial.level}` : 'Current'}</span>
     </div>`
  );

  // 3 Live Bedside Patient Cards (individualized varied countdowns + real conditions + click-to-call)
  const bayCardsHtml = trial.patients
    .map((pt, i) => {
      const isSelected = answers.verdict === i;
      let stateClass = '';
      let badgeText = formatNbCountdown(pt.remSec);
      let badgeClass = pt.remSec <= 15 ? 'is-crit' : pt.remSec <= 38 ? 'is-warn' : '';

      if (debrief) {
        if (trial.verdict === i) {
          stateClass = debrief.verdictCorrect ? 'is-saved' : 'is-target';
          badgeText = debrief.verdictCorrect ? '✓ SAVED' : '◎ TARGET';
          badgeClass = 'is-target';
        } else if (answers.verdict === i && trial.verdict !== i) {
          stateClass = 'is-wrong';
          badgeText = '✕ WRONG';
          badgeClass = 'is-crit';
        } else if (trial.isClash) {
          stateClass = 'is-clash';
          badgeText = '⚡ CLASH';
          badgeClass = 'is-warn';
        } else {
          stateClass = 'is-dim';
        }
      } else if (isSelected) {
        stateClass = 'is-picked';
      }

      const barPct = Math.round(pt.progress * 100);
      const barTone = pt.remSec <= 15 ? 'is-crit' : pt.remSec <= 38 ? 'is-warn' : 'is-ok';

      return `<button type="button" class="tm-nb-bay ${stateClass}" data-nb-verdict="${i}" ${debrief ? 'disabled' : ''}>
        <div class="tm-nb-bay-top">
          <span class="tm-nb-bay-id">
            <span class="tm-key-cap">${i + 1}</span>
            <strong>${esc(pt.name)}</strong>
          </span>
          <span class="tm-nb-bay-clock tm-tabular ${badgeClass}" data-nb-clock="${i}">${esc(badgeText)}</span>
        </div>
        <div class="tm-nb-bay-mid">
          <span class="tm-nb-bay-cond">${esc(pt.condition)}</span>
          <span class="tm-nb-bay-bpm tm-tabular">${pt.bpm} BPM</span>
        </div>
        <div class="tm-nb-bar-track">
          <div class="tm-nb-bar-fill ${barTone}" data-nb-bar="${i}" style="width:${barPct}%"></div>
          <span class="tm-nb-bar-tick" aria-hidden="true"></span>
        </div>
      </button>`;
    })
    .join('');

  // Bottom Decision Console -> swaps cleanly IN-PLACE to Post-Round Clinical Debrief
  let consoleHtml = '';

  if (!debrief) {
    const verdictButtonsHtml = `
      <div class="tm-nb-verdict-row" role="group" aria-label="Bedside clinical call">
        ${trial.patients
          .map(
            (pt, i) => `<button type="button" class="tm-nb-choice ${answers.verdict === i ? 'is-selected' : ''}" data-nb-verdict="${i}" aria-pressed="${answers.verdict === i ? 'true' : 'false'}">
              <span class="tm-key-cap">${i + 1}</span>
              <span>${esc(pt.name)}</span>
            </button>`
          )
          .join('')}
        <button type="button" class="tm-nb-choice tm-nb-clash-btn ${answers.verdict === 'clash' ? 'is-selected' : ''}" data-nb-verdict="clash" aria-pressed="${answers.verdict === 'clash' ? 'true' : 'false'}">
          <span class="tm-key-cap">4</span>
          <span>Clinical Clash</span>
        </button>
      </div>
    `;

    const lockBtn = (field, val, label, keyHint) => {
      const active = answers[field] === val;
      return `<button type="button" class="tm-nb-lock-btn ${active ? 'is-selected' : ''}" data-nb-lock="${field}" data-nb-val="${val}" aria-pressed="${active ? 'true' : 'false'}">
        <span class="tm-key-cap">${keyHint}</span>
        <span>${esc(label)}</span>
      </button>`;
    };

    const locksHtml = isEncoding
      ? `<div class="tm-nb-enc-banner">
           Encoding round <strong>${trial.index} of ${trial.level}</strong> — remember this round's <strong>Phase (${esc(trial.phaseMeta.shortLabel)})</strong>, <strong>Target Call</strong>, and <strong>Domain (${esc(trial.domain.short)})</strong> for future ${trial.level}-back matches.
         </div>`
      : `<div class="tm-nb-locks-grid" aria-label="N-Back comparisons against round ${anchorRound}">
           <div class="tm-nb-lock-card">
             <span class="tm-nb-lock-q">Same Phase as #${anchorRound}?</span>
             <div class="tm-nb-pair">
               ${lockBtn('samePhase', true, 'Same', 'A')}
               ${lockBtn('samePhase', false, 'Diff', 'S')}
             </div>
           </div>
           <div class="tm-nb-lock-card">
             <span class="tm-nb-lock-q">Same Target as #${anchorRound}?</span>
             <div class="tm-nb-pair">
               ${lockBtn('sameTarget', true, 'Same', 'D')}
               ${lockBtn('sameTarget', false, 'Diff', 'F')}
             </div>
           </div>
           <div class="tm-nb-lock-card">
             <span class="tm-nb-lock-q">Same Domain as #${anchorRound}?</span>
             <div class="tm-nb-pair">
               ${lockBtn('sameDomain', true, 'Same', 'H')}
               ${lockBtn('sameDomain', false, 'Diff', 'J')}
             </div>
           </div>
         </div>`;

    const canSubmit = canSubmitNBack(trial, answers);
    consoleHtml = `
      <section class="tm-nb-console" aria-label="Clinical decision console">
        ${verdictButtonsHtml}
        ${locksHtml}
        <div class="tm-nb-footer">
          <span class="tm-nb-keys-hint">${
            isEncoding
              ? 'Keys: 1–3 Patient · 4 Clash · Space Submit'
              : 'Keys: 1–4 Call · A/S Phase · D/F Target · H/J Domain · Space Submit'
          }</span>
          <button type="button" class="tm-btn tm-btn-primary tm-nb-submit" data-nb-submit="true" ${canSubmit ? '' : 'disabled'}>
            ${isEncoding ? 'Confirm Call (Space)' : 'Submit Round (Space)'}
          </button>
        </div>
      </section>
    `;
  } else {
    const r = trial.reasoningMeta;
    const outcomeClass = debrief.perfect ? 'is-clear' : 'is-miss';
    const secStr = (debrief.elapsedMs / 1000).toFixed(1);
    const titleText = debrief.timedOut
      ? 'Code Blue · Patient Crashed'
      : debrief.perfect
        ? `Perfect Call · ${debrief.correct}/${debrief.total} · ${secStr}s`
        : `Round Result · ${debrief.correct}/${debrief.total}`;
    const ladderBanner = debrief.ladderEvent
      ? `<span class="tm-ladder-note">${
          debrief.ladderEvent.type === 'promoted'
            ? `▲ Climbed to ${debrief.ladderEvent.level}-Back!`
            : `▼ Stepped to ${debrief.ladderEvent.level}-Back`
        }</span>`
      : '';

    const echoChipsHtml = trial.truth.nBackRef
      ? `<div class="tm-nb-echo-chips">
           <span class="tm-nb-echo-label">vs #${trial.truth.nBackRef.index}:</span>
           <span class="tm-nb-chip ${debrief.checks.samePhase ? 'is-ok' : 'is-miss'}">Phase ${esc(trial.truth.nBackRef.phaseShort)} ${debrief.checks.samePhase ? '✓' : '✕'}</span>
           <span class="tm-nb-chip ${debrief.checks.sameTarget ? 'is-ok' : 'is-miss'}">Target ${esc(trial.truth.nBackRef.verdictName)} ${debrief.checks.sameTarget ? '✓' : '✕'}</span>
           <span class="tm-nb-chip ${debrief.checks.sameDomain ? 'is-ok' : 'is-miss'}">Domain ${esc(trial.truth.nBackRef.domainShort)} ${debrief.checks.sameDomain ? '✓' : '✕'}</span>
         </div>`
      : '';

    const nextLabel = isLastCase ? 'View Summary (Space)' : 'Next Round (Space)';

    consoleHtml = `
      <section class="tm-debrief tm-nb-debrief ${outcomeClass}" aria-live="polite">
        <div class="tm-debrief-top">
          <div class="tm-debrief-headline">
            <strong class="tm-debrief-title">${esc(titleText)}</strong>
            <span class="tm-debrief-targets">Call: <strong>${esc(trial.truth.verdictName)}</strong></span>
            ${ladderBanner}
          </div>
          <div class="tm-debrief-actions">
            <button type="button" class="tm-btn tm-btn-ghost tm-btn-compact" data-nb-hold="true">${
              holdDebrief ? 'Auto-Next Off' : 'Hold'
            }</button>
            <button type="button" class="tm-btn tm-btn-primary tm-btn-compact" data-nb-next="true">${nextLabel}</button>
          </div>
        </div>
        <div class="tm-debrief-cols">
          <div class="tm-debrief-col">
            <div class="tm-debrief-proof">${esc(trial.explanation.proof)}</div>
            <div class="tm-debrief-rival">${esc(nbackRival(trial, answers.verdict))}</div>
            ${echoChipsHtml}
          </div>
          <div class="tm-debrief-col tm-lesson-col">
            <div class="tm-lesson-head tm-debrief-type-badge">#${r.number}/${TOTAL_REASONING_TYPES} ${esc(r.name)} · ${esc(r.levelLabel)} · ${esc(r.familyShort)}</div>
            <div class="tm-lesson-copy">${esc(trial.explanation.term)}</div>
            <div class="tm-lesson-copy"><strong>${esc(r.coreOperation)}</strong> ${trial.explanation.partner ? `Also used: ${esc(trial.explanation.partner)}.` : ''}</div>
          </div>
        </div>
      </section>
    `;
  }

  container.innerHTML = `
    <div class="tm-nb-shell">
      <div class="tm-dossier-header">
        <div class="tm-dossier-meta">
          <span class="tm-phase-text">${esc(trial.phaseMeta.label)}</span>
          <span class="tm-sep" aria-hidden="true">·</span>
          <span class="tm-scenario-text">${esc(trial.title)}</span>
        </div>
        <div class="tm-slots-readout">
          <span class="tm-nb-climb-tag">${esc(climbProgress || `${trial.level}-Back`)}</span>
          <span class="tm-sep" aria-hidden="true">·</span>
          <span class="tm-slots-num">Round #${trial.index}</span>
        </div>
      </div>

      <div class="tm-nb-ribbon" aria-label="Working memory window">${ribbonSlots.join('')}</div>

      <section class="tm-nb-bay-grid" aria-label="Three active trauma bays">
        ${bayCardsHtml}
      </section>

      <section class="tm-nb-briefing" aria-label="Clinical case briefing">
        <div class="tm-nb-directive">${esc(trial.directive)}${trial.excludedPatient ? ` <strong>${esc(trial.exclusionText || `Handoff excluded ${trial.excludedPatient}.`)}</strong>` : ''}</div>
        <div class="tm-case-table-wrap"><table class="tm-case-table">
          <thead><tr><th scope="col">Patient</th>
            ${trial.fields.map(f => `<th scope="col">${esc(f)}</th>`).join('')}
            ${trial.handoff ? '<th scope="col" class="tm-case-handoff">Handoffs (Call = selected patient)</th>' : ''}
          </tr></thead>
          <tbody>${trial.entries.map(r => `<tr><th scope="row">${esc(r.label)}</th>
            ${r.values.map(v => `<td>${esc(v)}</td>`).join('')}
            ${trial.handoff ? `<td class="tm-case-handoff">${esc(r.report)}</td>` : ''}</tr>`).join('')}</tbody>
        </table></div>
      </section>

      ${consoleHtml}
    </div>
  `;

  if (!debrief) {
    container.querySelectorAll('[data-nb-verdict]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const raw = btn.dataset.nbVerdict;
        const val = raw === 'clash' ? 'clash' : Number(raw);
        if (onChooseVerdict) onChooseVerdict(val);
      });
    });
    container.querySelectorAll('[data-nb-lock]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const field = btn.dataset.nbLock;
        const val = btn.dataset.nbVal === 'true';
        if (onChooseLock) onChooseLock(field, val);
      });
    });
    const submitBtn = container.querySelector('[data-nb-submit="true"]');
    if (submitBtn && onSubmit) submitBtn.addEventListener('click', onSubmit);
  } else {
    const nextBtn = container.querySelector('[data-nb-next="true"]');
    if (nextBtn && onNextRound) nextBtn.addEventListener('click', onNextRound);
    const holdBtn = container.querySelector('[data-nb-hold="true"]');
    if (holdBtn && onHoldToggle) holdBtn.addEventListener('click', onHoldToggle);
  }
}

// ============================================================================
// CLIMB THE LADDER — Ontological Worlds Clinical N-Back View (Friend or Foe technique)
// Supports customizable premises per trial K in [1..6] with zero intro banner.
// ============================================================================

export const LADDER_LINE_KEYS = Object.freeze([
  ['A', 'S'], // Line 1
  ['D', 'F'], // Line 2
  ['H', 'J'], // Line 3
  ['Q', 'W'], // Line 4
  ['E', 'R'], // Line 5
  ['T', 'Y'], // Line 6
]);

export const LADDER_LOGIC_KEYS = Object.freeze(['K', 'L']);
export const LADDER_ALL_KEYS = Object.freeze(['Space', 'N']);

const CLINICAL_TERM_KEYS = Object.keys(TERM_BY_KEY).sort((a, b) => b.length - a.length);
const PATIENT_ID_BY_NAME = Object.freeze(Object.fromEntries(PATIENTS.map((p) => [p.name, p.id])));

function highlightLadderTokens(text, patients) {
  const html = esc(text);
  const patientSet = new Set(patients);
  const tokens = [...new Set([...patients, ...CLINICAL_TERM_KEYS])].sort((a, b) => b.length - a.length);
  if (!tokens.length) return html;
  const pattern = new RegExp(`\\b(${tokens.map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})\\b`, 'g');
  return html.replace(pattern, (match) => {
    if (patientSet.has(match)) {
      const pid = PATIENT_ID_BY_NAME[match];
      const attr = pid ? ` data-pid="${esc(pid)}"` : '';
      return `<span class="tm-ladder-patient tm-pname"${attr}>${match}</span>`;
    }
    const info = TERM_BY_KEY[match];
    if (info) {
      const cls = info.polarity === 1 ? 'tm-ladder-pos' : 'tm-ladder-neg';
      const prefix = info.polarity === 1 ? 'Truth (+)' : 'False (−)';
      return `<span class="${cls}" title="${prefix}: ${esc(info.gloss)}">${match}</span>`;
    }
    return match;
  });
}

export function renderLadderNBackView(container, {
  trial,
  patient,
  condition,
  baseBpm = 90,
  timerSec = 12,
  onChoice,
  onAdvance,
}) {
  const nb = trial.nback;
  const k = nb.premiseCount;
  const isTimed = timerSec > 0;
  const phaseTag = nb.isEncoding
    ? `HOLD · MEMORIZE FOR ${nb.nBack}-BACK`
    : `COMPARE VS CASE #${nb.refNumber}`;

  const monitorHtml = `
    <div
      class="tm-ladder-monitor ${isTimed ? '' : 'is-untimed'} ${nb.isEncoding ? 'is-hold' : ''}"
      data-ladder-monitor="true"
      data-urgency="steady"
      data-outcome=""
      aria-label="Patient telemetry monitor"
    >
      <div class="tm-lm-patient">
        <div class="tm-lm-identity">
          <span class="tm-lm-name">${esc(patient ? patient.name : 'Patient')}</span>
          <span class="tm-lm-cond">${esc(condition || 'Acute Trauma')}</span>
        </div>
        <div class="tm-lm-phase" data-ladder-status="true">${esc(phaseTag)}</div>
      </div>

      <div class="tm-lm-ecg-wrap" aria-hidden="true">
        <canvas class="tm-lm-ecg" data-ladder-ecg="true"></canvas>
      </div>

      <div class="tm-lm-vitals">
        <span class="tm-lm-bpm tm-tabular" data-ladder-bpm="true">${baseBpm} BPM</span>
        ${
          isTimed
            ? `<span class="tm-lm-countdown tm-tabular" data-ladder-countdown="true">${timerSec.toFixed(1)} s</span>`
            : `<span class="tm-lm-untimed" data-ladder-countdown="true">Untimed</span>`
        }
      </div>

      ${
        isTimed
          ? `<div class="tm-lm-bar-track" aria-hidden="true"><div class="tm-lm-bar-fill" data-ladder-bar="true" style="width: 100%"></div></div>`
          : ''
      }
    </div>
  `;

  const statementsHtml = nb.statements
    .map((stmt, idx) => `
      <li class="tm-ladder-stmt">
        <span class="tm-ladder-idx">${idx + 1}.</span>
        <span class="tm-ladder-text">${highlightLadderTokens(stmt.text, nb.patients)}</span>
      </li>
    `)
    .join('');

  let actionHtml = '';
  if (nb.isEncoding) {
    if (isTimed) {
      actionHtml = `
        <div class="tm-ladder-hold-note" data-ladder-hold-note="true">
          Memorize this case — advancing automatically when the countdown ends.
        </div>
      `;
    } else {
      actionHtml = `
        <button type="button" class="tm-ladder-next-btn" data-ladder-next="true">
          Next
        </button>
      `;
    }
  } else {
    actionHtml = `
      <div class="tm-ladder-binary" role="group" aria-label="Does this case semantically match ${nb.nBack} cases back?">
        <button
          type="button"
          class="tm-ladder-binary-btn is-match"
          data-ladder-choice="match"
        >
          <span class="tm-ladder-binary-label">Match</span>
          <kbd class="tm-ladder-key">A</kbd>
        </button>
        <button
          type="button"
          class="tm-ladder-binary-btn is-nomatch"
          data-ladder-choice="nomatch"
        >
          <span class="tm-ladder-binary-label">No Match</span>
          <kbd class="tm-ladder-key">S</kbd>
        </button>
      </div>
    `;
  }

  const gl = nb.glossary || { pos: [], neg: [] };
  const glossaryParts = [];
  if (gl.pos.length) {
    glossaryParts.push(
      `<span class="tm-ladder-gl-pos"><b>+</b> ${gl.pos.map((t) => `<strong>${esc(t.text)}</strong> (${esc(t.gloss)})`).join(', ')}</span>`
    );
  }
  if (gl.neg.length) {
    glossaryParts.push(
      `<span class="tm-ladder-gl-neg"><b>−</b> ${gl.neg.map((t) => `<strong>${esc(t.text)}</strong> (${esc(t.gloss)})`).join(', ')}</span>`
    );
  }
  const rPrimary = nb.reasoningType;
  const rPartner = nb.partnerType;
  const typeTag = rPrimary
    ? `#${rPrimary.number}/${TOTAL_REASONING_TYPES} ${esc(rPrimary.shortName || rPrimary.name)}${
        rPartner ? ` + #${rPartner.number} ${esc(rPartner.shortName || rPartner.name)}` : ''
      }${nb.lexicon ? ` · ${esc(nb.lexicon.label)}` : ''}`
    : '';

  const footerHtml =
    glossaryParts.length || typeTag
      ? `<footer class="tm-ladder-footer" aria-label="On-the-fly clinical key and reasoning type">
          ${glossaryParts.length ? `<div class="tm-ladder-glossary">${glossaryParts.join('<span class="tm-ladder-gl-sep" aria-hidden="true">·</span>')}</div>` : ''}
          ${typeTag ? `<div class="tm-ladder-type-line">${typeTag}</div>` : ''}
        </footer>`
      : '';

  container.innerHTML = `
    <div class="tm-ladder-case" data-premises="${k}">
      ${monitorHtml}
      <ol class="tm-ladder-statements">
        ${statementsHtml}
      </ol>
      ${actionHtml}
      ${footerHtml}
    </div>
  `;

  if (nb.isEncoding && !isTimed) {
    const nextBtn = container.querySelector('[data-ladder-next="true"]');
    if (nextBtn && onAdvance) {
      nextBtn.addEventListener('click', onAdvance);
    }
  } else if (!nb.isEncoding) {
    container.querySelectorAll('[data-ladder-choice]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const choseMatch = btn.dataset.ladderChoice === 'match';
        if (onChoice) onChoice(choseMatch);
      });
    });
  }
}

