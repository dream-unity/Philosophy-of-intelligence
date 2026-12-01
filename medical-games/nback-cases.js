// Clinical Rounds N-Back ("Climb the Ladder" — 1-Back to 6-Back):
// Full 80-pattern rotating clinical reasoning engine fused with adaptive N-Back working memory.
// Rotates across ALL 80 reasoning types (#1–#80, 8 families, 3 cognitive levels: Atomic/Composite/Meta)
// spanning Before (triage), Inside (resuscitation), and After (family talks, bioethics & autopsy),
// with varied per-patient emergency countdowns, irreducible 3-line clinical clashes,
// balanced Phase/Target/Domain N-Back channels, and adaptive 1-Back -> 6-Back ladder climbing.

import { createRng, pick, shuffle } from './case-layout.js';
import {
  REASONING_TYPE_LIST,
  getClinicalPhase,
} from './reasoning-types.js';
import { PATIENTS } from './roster.js';
import { NBACK_DOMAINS, NBACK_DOMAIN_BY_ID } from './nback-domains.js';
import { BEDSIDE_ENGINES } from './clinical-round.js';
import { chooseClinicalForm, isZeroGrindForm, preferredLoadForContext } from './clinical-forms.js';
import { NBACK_COUPLED_BY_NUMBER } from './nback-coupled.js';

export const NBACK_LEVELS = Object.freeze([1, 2, 3, 4, 5, 6]);
export const NBACK_PROMOTE_STREAK = 4;
export const NBACK_DEMOTE_MISS_STREAK = 2;

export { NBACK_DOMAINS };

export const NBACK_ENGINES = BEDSIDE_ENGINES;

export const NBACK_CLASH_CAPABLE_IDS = Object.freeze(
  REASONING_TYPE_LIST.map((r) => r.id)
);

const CLASH_CAPABLE_SET = new Set(NBACK_CLASH_CAPABLE_IDS);

// Varied countdown slots for the 3 patients on screen (shuffled independently — zero target leakage)
const TRIAD_COUNTDOWN_SLOTS = Object.freeze([
  { rem: 30, win: 78 }, // Urgent amber (~62% bar)
  { rem: 58, win: 96 }, // Elevated sky (~40% bar)
  { rem: 94, win: 112 }, // Guarded teal (~16% bar)
]);

const PERMS_3 = Object.freeze([
  [0, 1, 2],
  [0, 2, 1],
  [1, 0, 2],
  [1, 2, 0],
  [2, 0, 1],
  [2, 1, 0],
]);

// =========================================================================
// RELATIONAL ISOMORPHISM & IRREDUCIBLE CONTRADICTION SOLVERS (Preserved)
// =========================================================================
function canonicalStmt(s) {
  if (s.op === '>') return `>:${s.a}:${s.b}`;
  if (s.op === '<') return `>:${s.b}:${s.a}`;
  const lo = Math.min(s.a, s.b);
  const hi = Math.max(s.a, s.b);
  return `${s.op}:${lo}:${hi}`;
}

export function isTriadSatisfiable(stmts) {
  for (let v0 = 0; v0 < 3; v0++) {
    for (let v1 = 0; v1 < 3; v1++) {
      for (let v2 = 0; v2 < 3; v2++) {
        const vals = [v0, v1, v2];
        let ok = true;
        for (const s of stmts) {
          const x = vals[s.a];
          const y = vals[s.b];
          if (s.op === '>' && !(x > y)) { ok = false; break; }
          if (s.op === '<' && !(x < y)) { ok = false; break; }
          if (s.op === '=' && !(x === y)) { ok = false; break; }
          if (s.op === '!=' && !(x !== y)) { ok = false; break; }
        }
        if (ok) return true;
      }
    }
  }
  return false;
}

export function isIrreducibleContradiction(stmts) {
  if (isTriadSatisfiable(stmts)) return false;
  for (let skip = 0; skip < stmts.length; skip++) {
    const subset = stmts.filter((_, i) => i !== skip);
    if (!isTriadSatisfiable(subset)) return false;
  }
  return true;
}

export function areTriadsIsomorphic(stmtsA, stmtsB) {
  const setA = new Set(stmtsA.map(canonicalStmt));
  for (const phi of PERMS_3) {
    const mappedB = stmtsB.map((s) => ({
      op: s.op,
      a: phi[s.a],
      b: phi[s.b],
    }));
    const setB = new Set(mappedB.map(canonicalStmt));
    if (setA.size === setB.size && Array.from(setA).every((k) => setB.has(k))) {
      return true;
    }
  }
  return false;
}

export function evaluateNBackTruth(current, nBackTrial) {
  const valid = !current.isClash;
  const verdict = current.verdict;
  const verdictName = verdict === 'clash' ? 'Clinical Clash' : current.names[verdict];

  if (!nBackTrial) {
    return {
      isEncoding: true,
      valid,
      verdict,
      verdictName,
      samePhase: null,
      sameTarget: null,
      sameDomain: null,
      nBackRef: null,
    };
  }

  const nBackVerdictName =
    nBackTrial.verdict === 'clash'
      ? 'Clinical Clash'
      : nBackTrial.names[nBackTrial.verdict];

  return {
    isEncoding: false,
    valid,
    verdict,
    verdictName,
    samePhase: current.phase === nBackTrial.phase,
    sameTarget: verdictName === nBackVerdictName,
    sameDomain: current.domain.id === nBackTrial.domain.id,
    nBackRef: {
      index: nBackTrial.index,
      phase: nBackTrial.phase,
      phaseShort: nBackTrial.phaseMeta.shortLabel,
      domainShort: nBackTrial.domain.short,
      domainLabel: nBackTrial.domain.label,
      verdictName: nBackVerdictName,
      reasoningNumber: nBackTrial.reasoningMeta.number,
      reasoningName: nBackTrial.reasoningMeta.name,
    },
  };
}

// =========================================================================
// 80-PATTERN ADAPTIVE CLINICAL N-BACK STREAM
// =========================================================================
export class ClinicalNBackStream {
  constructor(startLevel = 2, seed = 881122, previousTypes = [], previousForms = {}) {
    this.startLevel = Math.max(1, Math.min(6, Math.round(Number(startLevel) || 2)));
    this.level = this.startLevel;
    this.peakLevel = this.level;
    this.climbStreak = 0;
    this.missStreak = 0;

    this.rng = createRng(seed);
    this.history = [];
    this._scoredCount = 0;
    this._phaseHits = 0;
    this._targetHits = 0;
    this._domainHits = 0;
    this.previousForms = { ...previousForms };
    this.bag = [];
    this.lastReasoningId = previousTypes.at(-1) || null;
    if (previousTypes.length) {
      this._refillBag();
      this.bag = this.bag.filter(r => !previousTypes.includes(r.id));
    }
  }

  _balancedProb(hits, total, base = 0.50) {
    if (total < 4) return base;
    const rate = hits / total;
    return Math.max(0.30, Math.min(0.76, base + (0.49 - rate) * 0.9));
  }

  _refillBag() {
    const fresh = shuffle(this.rng, REASONING_TYPE_LIST);
    if (this.lastReasoningId && fresh.length > 1 && fresh[0].id === this.lastReasoningId) {
      const swap = 1 + Math.floor(this.rng() * (fresh.length - 1));
      [fresh[0], fresh[swap]] = [fresh[swap], fresh[0]];
    }
    this.bag = fresh;
  }

  _coupledProb() {
    if (this.level <= 1) return 0.22;
    if (this.level === 2) return 0.40;
    if (this.level === 3) return 0.58;
    if (this.level === 4) return 0.74;
    if (this.level === 5) return 0.88;
    return 0.96;
  }

  _drawCase(anchor, formIndex) {
    if (!this.bag.length) this._refillBag();
    const preferredLoad = preferredLoadForContext({ nbackLevel: this.level });
    const chooseForm = type => chooseClinicalForm(type.number, this.rng, formIndex, this.previousForms[type.id], { nbackLevel: this.level });
    const coupledFor = type => (formIndex === undefined ? NBACK_COUPLED_BY_NUMBER[type.number] || null : null);
    const pickCoupled = (type, candidate) => {
      const m = coupledFor(type);
      if (!m) return null;
      if (this.level >= 4 && candidate?.loadClass === 'single-step') return m;
      return this.rng() < this._coupledProb() ? m : null;
    };
    // Keep loadFit strictly <= 1.0 so it acts as a tie-breaker and NEVER overrides
    // Phase/Domain N-Back memory-lock balance (which carry +4.0 each).
    const loadFit = (candidate, hasCoupled) => {
      if (preferredLoad === 'single-step') return candidate.loadClass === 'single-step' ? 0.9 : isZeroGrindForm(candidate) ? 0.5 : 0;
      if (preferredLoad === 'zero-grind') return (hasCoupled ? 0.5 : 0) + (isZeroGrindForm(candidate) ? 0.45 : candidate.loadClass === 'single-step' ? 0.25 : 0);
      if (preferredLoad === 'quant-rel') return (hasCoupled ? 0.45 : 0) + (candidate.loadClass === 'quant-rel' ? 0.45 : 0.2);
      return 0;
    };

    if (!anchor) {
      let index = 0;
      let form = chooseForm(this.bag[0]);
      let bestFit = -1;
      for (let i = 0; i < this.bag.length; i++) {
        const candidate = chooseForm(this.bag[i]);
        const fit = loadFit(candidate, Boolean(coupledFor(this.bag[i])));
        if (fit > bestFit) {
          index = i;
          form = candidate;
          bestFit = fit;
          if (fit >= 0.9) break;
        }
      }
      const chosenType = this.bag.splice(index, 1)[0];
      return { type: chosenType, form, coupledModel: pickCoupled(chosenType, form) };
    }
    // Ask for each memory comparison independently. The phase of a type and
    // the domain of the clinical form (or peer-coupled model) actually played determine the locks.
    const matchPhase = this.rng() < this._balancedProb(this._phaseHits, this._scoredCount, 0.50);
    const matchDomain = this.rng() < this._balancedProb(this._domainHits, this._scoredCount, 0.56);
    const preferClashCase = anchor.isClash && this.rng() < 0.65;
    const wantCoupled = this.rng() < this._coupledProb();
    let index = 0, best = -1, form, chosenCoupled = null;
    for (let i = 0; i < this.bag.length; i++) {
      const type = this.bag[i];
      if (type.id === this.lastReasoningId && this.bag.length > 1) continue;
      const candidate = chooseForm(type);
      const coupled = (wantCoupled || (this.level >= 4 && candidate.loadClass === 'single-step')) ? coupledFor(type) : null;
      const effDomain = coupled ? coupled.domain : candidate.domain;
      const samePhase = type.phase === anchor.phase;
      const sameDomain = effDomain === anchor.domain.id;
      const loadBonus = loadFit(candidate, Boolean(coupled));
      const score = (samePhase === matchPhase ? 4 : 0)
        + (sameDomain === matchDomain ? 4 : 0)
        + (preferClashCase && CLASH_CAPABLE_SET.has(type.id) ? 1.5 : 0)
        + loadBonus;
      if (score > best) { index = i; best = score; form = candidate; chosenCoupled = coupled; }
      if (best >= 8.9 + (preferClashCase ? 1.5 : 0)) break;
    }
    return { type: this.bag.splice(index, 1)[0], form, coupledModel: chosenCoupled };
  }

  recordRoundResult(perfect) {
    let ladderEvent = null;
    if (perfect) {
      this.climbStreak++;
      this.missStreak = 0;
      if (this.climbStreak >= NBACK_PROMOTE_STREAK && this.level < 6) {
        this.level++;
        this.climbStreak = 0;
        this.peakLevel = Math.max(this.peakLevel, this.level);
        ladderEvent = { type: 'promoted', level: this.level };
      }
    } else {
      this.missStreak++;
      this.climbStreak = 0;
      if (this.missStreak >= NBACK_DEMOTE_MISS_STREAK && this.level > 1) {
        this.level--;
        this.missStreak = 0;
        ladderEvent = { type: 'demoted', level: this.level };
      }
    }
    return ladderEvent;
  }

  progressText() {
    if (this.level >= 6) {
      return `Peak 6-Back · ${this.climbStreak} streak`;
    }
    return `${this.climbStreak}/${NBACK_PROMOTE_STREAK} to ${this.level + 1}-Back`;
  }

  nextTrial({ forcedReasoningId = null, formIndex } = {}) {
    const idx = this.history.length;
    const nBack = idx >= this.level ? this.history[idx - this.level] : null;

    let reasoningMeta, c, coupledModel = null;
    if (forcedReasoningId) {
      reasoningMeta =
        REASONING_TYPE_LIST.find((r) => r.id === forcedReasoningId) || REASONING_TYPE_LIST[0];
      if (!this.bag.length) this._refillBag();
      this.bag = this.bag.filter(r => r.id !== reasoningMeta.id);
      c = chooseClinicalForm(reasoningMeta.number, this.rng, formIndex, this.previousForms[reasoningMeta.id], { nbackLevel: this.level });
      if (formIndex === undefined && NBACK_COUPLED_BY_NUMBER[reasoningMeta.number] && (this.rng() < this._coupledProb() || (this.level >= 4 && c.loadClass === 'single-step'))) {
        coupledModel = NBACK_COUPLED_BY_NUMBER[reasoningMeta.number];
      }
    } else {
      ({ type: reasoningMeta, form: c, coupledModel } = this._drawCase(nBack, formIndex));
    }

    const phase = reasoningMeta.phase;
    const phaseMeta = getClinicalPhase(phase);
    const domain = NBACK_DOMAIN_BY_ID[coupledModel ? coupledModel.domain : c.domain];

    // Follow a small cohort across shifts in attention. Which names return is
    // decided before looking at the anchor's verdict, on matches and misses.
    let chosenPatients;
    if (nBack) {
      const previous = PATIENTS.filter(p => nBack.names.includes(p.name));
      const carry = shuffle(this.rng, previous).slice(0, this.rng() < 0.35 ? 2 : 3);
      if (carry.length < 3) carry.push(pick(this.rng, PATIENTS.filter(p => !nBack.names.includes(p.name))));
      chosenPatients = shuffle(this.rng, carry);
    } else {
      chosenPatients = shuffle(this.rng, PATIENTS).slice(0, 3);
    }
    const names = chosenPatients.map(p => p.name);
    const oldTarget = nBack && !nBack.isClash ? names.indexOf(nBack.names[nBack.verdict]) : -1;
    const slots = [0, 1, 2];
    const winIdx = oldTarget < 0 ? pick(this.rng, slots) : this.rng() < this._balancedProb(this._targetHits, this._scoredCount, 0.67)
      ? oldTarget : pick(this.rng, slots.filter(i => i !== oldTarget));
    const clashCapable = CLASH_CAPABLE_SET.has(reasoningMeta.id);
    const anchorWasClash = Boolean(nBack && nBack.isClash);
    const handoffBase = [0, 0.34, 0.46, 0.58, 0.70, 0.80, 0.88][Math.min(6, Math.max(1, this.level))];
    const useHandoff = clashCapable && (anchorWasClash ? this.rng() < 0.78 : this.rng() < handoffBase);
    const allowClash = useHandoff && (anchorWasClash ? this.rng() < 0.54 : this.rng() < 0.28);
    const generated = NBACK_ENGINES[reasoningMeta.id]({
      rng: this.rng, names, winIdx, domain, formIndex: c.formIndex, level: this.level,
      useHandoff, allowClash, coupledModel,
    });

    // Build 3 live patient cards with varied, zero-leakage emergency countdowns
    const slotOrder = shuffle(this.rng, TRIAD_COUNTDOWN_SLOTS);
    const depthScale = 1.12 + (this.level - 1) * 0.08;
    const patients = chosenPatients.map((p, i) => {
      const slot = slotOrder[i];
      const jitter = Math.round((this.rng() - 0.5) * 6);
      const remSec = Math.max(24, Math.round(slot.rem * depthScale) + jitter);
      const winSec = Math.max(remSec + 10, Math.round(slot.win * depthScale));
      const progress = Math.max(0.08, Math.min(0.72, 1 - remSec / winSec));
      return {
        index: i,
        id: p.id,
        name: p.name,
        accent: p.accent,
        condition: domain.short,
        bpm: Math.round((p.baseBpm || 88) + progress * 44),
        remSec,
        winSec,
        progress,
      };
    });

    const trial = {
      index: idx + 1,
      level: this.level,
      phase,
      phaseMeta,
      domain,
      reasoningType: reasoningMeta.id,
      formIndex: generated.formIndex,
      nbackCoupledId: generated.nbackCoupledId || null,
      coupledBedsideWinner: generated.coupledBedsideWinner || null,
      rowReasons: generated.rowReasons || null,
      loadClass: generated.nbackCoupledId ? 'peer-coupled' : c.loadClass,
      reasoningMeta,
      names,
      patients,
      title: generated.title, fields: generated.fields, entries: generated.entries,
      handoff: generated.handoff, excludedPatient: generated.excludedPatient,
      exclusionText: generated.exclusionText || null,
      exclusionDetail: generated.exclusionDetail || null,
      exclusionInferred: Boolean(generated.exclusionInferred),
      links: generated.links,
      directive: generated.directive,
      lines: generated.lines,
      verdict: generated.verdict,
      isClash: !!generated.isClash,
      explanation: {
        proof: generated.proof,
        term: generated.term || c.term,
        rival: generated.rival,
        partner: generated.partner,
      },
      historyTrail: this.history.slice(-6).map((h) => ({
        index: h.index,
        perfect: h.resultPerfect ?? null,
      })),
    };

    trial.truth = evaluateNBackTruth(trial, nBack);
    if (!trial.truth.isEncoding) {
      this._scoredCount++;
      if (trial.truth.samePhase) this._phaseHits++;
      if (trial.truth.sameTarget) this._targetHits++;
      if (trial.truth.sameDomain) this._domainHits++;
    }

    this.previousForms[reasoningMeta.id] = trial.formIndex;
    this.lastReasoningId = reasoningMeta.id;
    this.history.push(trial);
    return trial;
  }
}
