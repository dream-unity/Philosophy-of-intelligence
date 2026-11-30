// Draw the primary reasoning type independently of patient identities and findings.
import { createRng, shuffle } from './case-layout.js';
import { familiesForTier, FAMILY_BY_REASONING_ID, TIER_BY_ID } from './case-families.js';
import { PHASE_ORDER } from './reasoning-types.js';
import { chooseClinicalForm, clinicalForms, isZeroGrindForm, preferredLoadForContext } from './clinical-forms.js';
import { generateWardCase } from './clinical-board.js';
import { WING_COUPLED_BY_NUMBER, isTier2CoupledEligible } from './wing-coupled.js';

const LEVEL_ROTATION = Object.freeze(['atomic', 'composite', 'meta']);

const COUPLED_RATE_BY_RANK = Object.freeze({
  2: 0.42,
  3: 0.70,
  4: 0.80,
  5: 0.88,
  6: 0.94,
});

/**
 * Synthesize a verified clinical trial for a tier and optional specific reasoning type,
 * family filter, or cognitive level filter.
 */
export function synthesizeTrial({
  tierId = 'super-super-easy',
  seed = Date.now(),
  pinnedReasoningType = null,
  formIndex,
  previousForms = {},
  excludeReasoningType = null,
  excludeFamilyId = null,
  preferredPhase = null,
  preferredLevel = null,
  familyFilter = null,
  levelFilter = null,
  seenTypes = null,
  prevTargetKey = null,
  forceCoupled = false,
} = {}) {
  const tier = TIER_BY_ID[tierId] || TIER_BY_ID['super-super-easy'];
  const rng = createRng(seed);

  let pool;
  if (pinnedReasoningType && FAMILY_BY_REASONING_ID[pinnedReasoningType]) {
    pool = [FAMILY_BY_REASONING_ID[pinnedReasoningType]];
  } else {
    pool = familiesForTier(tier.id);
    if (forceCoupled && tier.rank >= 2) {
      const coupledPool = pool.filter(f => {
        const m = WING_COUPLED_BY_NUMBER[f.number];
        return Boolean(m) && (tier.rank >= 3 || isTier2CoupledEligible(m));
      });
      if (coupledPool.length) pool = coupledPool;
    }
    if (familyFilter && familyFilter !== 'all') {
      const filtered = pool.filter((f) => f.familyId === familyFilter);
      if (filtered.length) pool = filtered;
    }
    if (levelFilter && levelFilter !== 'all') {
      const filtered = pool.filter((f) => f.level === levelFilter);
      if (filtered.length) pool = filtered;
    }
    if (excludeReasoningType && pool.length > 1) {
      pool = pool.filter((f) => f.reasoningType !== excludeReasoningType);
    }
  }

  // Prefer unseen reasoning types first so 80 consecutive questions visit ALL 80 types!
  // Among unseen types, rotate across reasoning families, cognitive levels, trauma phases,
  // and tier-calibrated loadClass (single-step for T1, quant-rel/coupled for T2-T4, zero-grind/coupled for T5-T6).
  const seenSet = seenTypes instanceof Set ? seenTypes : new Set();
  const unseen = pool.filter((f) => !seenSet.has(f.reasoningType));
  const primaryPool = unseen.length ? unseen : pool;
  const preferredLoad = preferredLoadForContext({ tierRank: tier.rank });

  const scoreCandidate = (f) => {
    let score = 0;
    if (excludeFamilyId && f.familyId === excludeFamilyId) score += 8;
    if (preferredLevel && f.level !== preferredLevel) score += 3;
    if (preferredPhase && f.phase !== preferredPhase) score += 2;
    if (preferredLoad) {
      const forms = clinicalForms(f.number) || [];
      const hasCoupled = tier.rank >= 3 && Boolean(WING_COUPLED_BY_NUMBER[f.number]);
      if (preferredLoad === 'single-step') {
        const hasSingle = forms.some(form => form.loadClass === 'single-step');
        const hasZero = forms.some(isZeroGrindForm);
        if (!hasSingle) score += hasZero ? 1.5 : 4;
      } else if (preferredLoad === 'zero-grind') {
        const hasZero = hasCoupled || forms.some(isZeroGrindForm);
        if (!hasZero) score += 4;
        else if (!hasCoupled) score += 0.5;
      } else {
        const hasMatch = hasCoupled || forms.some(form => form.loadClass === preferredLoad);
        if (!hasMatch) score += 1;
      }
    }
    return score;
  };

  const ranked = shuffle(rng, primaryPool).sort((a, b) => scoreCandidate(a) - scoreCandidate(b));

  const family = ranked[0];
  const c = chooseClinicalForm(family.number, rng, formIndex, previousForms[family.reasoningType], { tierRank: tier.rank });
  const rawCoupled = tier.rank >= 2 ? WING_COUPLED_BY_NUMBER[family.number] : null;
  const coupledCandidate = rawCoupled && (tier.rank >= 3 || isTier2CoupledEligible(rawCoupled)) ? rawCoupled : null;
  const coupledProb = COUPLED_RATE_BY_RANK[tier.rank] || 0;
  const useCoupled = Boolean(coupledCandidate)
    && (forceCoupled || (formIndex === undefined && (rng() < coupledProb || (tier.rank >= 5 && c.loadClass === 'single-step'))));
  let trial = generateWardCase(c, family, tier, rng, seed, { coupledModel: useCoupled ? coupledCandidate : null });
  if (trial.targets.join(',') === prevTargetKey) {
    trial = generateWardCase(c, family, tier, rng, seed, { coupledModel: useCoupled ? coupledCandidate : null });
  }
  return trial;
}

/**
 * Stateful 80-type clinical scheduler guaranteeing:
 * 1. Different reasoning type on EVERY consecutive question.
 * 2. Visits ALL 80 reasoning types before repeating any type (full coverage in 80 cases).
 * 3. Cycles cleanly across all 8 reasoning families, 3 cognitive levels (Atomic / Composite / Meta),
 *    and 3 clinical phases (Before / Inside / After).
 */
export class ClinicalDeckScheduler {
  constructor(baseSeed = 424242, { familyFilter = 'all', levelFilter = 'all', previousTypes = [], previousForms = {}, forceCoupled = false } = {}) {
    this.seedCursor = baseSeed >>> 0;
    this.familyFilter = familyFilter;
    this.levelFilter = levelFilter;
    this.forceCoupled = forceCoupled;
    this.lastReasoningType = previousTypes.at(-1) || null;
    this.lastFamilyId = null;
    this.lastTargetKey = null;
    this.seenCycle = new Set(previousTypes);
    this.lastForms = { ...previousForms };
    this.trialIndex = 0;
    this.queuedReasoningType = null;
  }

  queueReasoningType(reasoningTypeId) {
    this.queuedReasoningType = reasoningTypeId;
  }

  nextTrial(tierId) {
    this.seedCursor = (this.seedCursor + 7919) >>> 0;
    const preferredPhase = PHASE_ORDER[this.trialIndex % PHASE_ORDER.length];
    const preferredLevel = LEVEL_ROTATION[this.trialIndex % LEVEL_ROTATION.length];

    // Determine eligible pool size so we reset seenCycle only once all eligible types have been seen
    let eligible = familiesForTier(tierId);
    if (this.familyFilter && this.familyFilter !== 'all') {
      eligible = eligible.filter((f) => f.familyId === this.familyFilter);
    }
    if (this.levelFilter && this.levelFilter !== 'all') {
      eligible = eligible.filter((f) => f.level === this.levelFilter);
    }
    if (this.seenCycle.size >= eligible.length) {
      this.seenCycle.clear();
    }

    const pinned = this.queuedReasoningType;
    this.queuedReasoningType = null;

    const trial = synthesizeTrial({
      tierId,
      seed: this.seedCursor,
      pinnedReasoningType: pinned,
      excludeReasoningType: pinned ? null : this.lastReasoningType,
      excludeFamilyId: pinned ? null : this.lastFamilyId,
      preferredPhase,
      preferredLevel,
      familyFilter: this.familyFilter,
      levelFilter: this.levelFilter,
      seenTypes: this.seenCycle,
      previousForms: this.lastForms,
      prevTargetKey: this.lastTargetKey,
      forceCoupled: this.forceCoupled,
    });

    this.lastReasoningType = trial.reasoningType;
    this.lastFamilyId = trial.reasoningMeta.familyId;
    this.lastTargetKey = trial.targets.join(',');
    this.seenCycle.add(trial.reasoningType);
    this.lastForms[trial.reasoningType] = trial.formIndex;
    this.trialIndex++;
    return trial;
  }
}
