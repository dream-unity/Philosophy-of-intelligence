/**
 * NumberVision v4 — 12-Level Multi-Order Relational Pattern Engine.
 *
 * Orchestrates Levels 1–6 (relational-core.mjs), Levels 7–11 (relational-high.mjs),
 * and Level 12 (relational-apex.mjs). Every level provides >= 1,000 mathematically
 * distinct, uniquely inferable relational patterns verified strictly from visible
 * integers (zero-trust extraction).
 */

import {
  MIN_LEVEL, MAX_LEVEL, LEVEL_RULES, getLevelRule, makeRng, pick, signed, fmtNum, fmtOp, opKey,
  L1_PATTERNS, L2_PATTERNS, L3_PATTERNS, L4_OPS, L5_OPS, L6_PATTERNS,
  extractLevel1, extractLevel2, extractLevel3, extractLevel4, extractLevel5, extractLevel6,
  findInstancesLow, pickFreshLowPattern, buildLureCandidatesLow, l1ShapeDistance,
} from './relational-core.mjs';
import {
  L7_PATTERNS, L8_PATTERNS, L9_PATTERNS, L10_PATTERNS, L11_PATTERNS,
  extractLevel7, extractLevel8, extractLevel9, extractLevel10, extractLevel11,
  findInstancesHigh, pickFreshHighPattern, buildLureCandidatesHigh,
} from './relational-high.mjs';
import {
  L12_PATTERNS, STREAM_LAW_LABELS, SYM_TOKEN_LABELS,
  extractLevel12, produceLevel12, pickFreshLevel12Pattern, buildLureCandidatesL12,
} from './relational-apex.mjs';

export { MIN_LEVEL, MAX_LEVEL, LEVEL_RULES, getLevelRule, makeRng };

export function patternKey(pattern) {
  if (!pattern || !Number.isInteger(pattern.level) || pattern.level < MIN_LEVEL || pattern.level > MAX_LEVEL) {
    throw new TypeError('Relational pattern must declare a valid level (1–12).');
  }
  const lv = pattern.level;
  if (lv === 1) return `nv4:1:shape:${pattern.steps.join(',')}`;
  if (lv === 2) return `nv4:2:cycle-add:${pattern.steps.join(',')}`;
  if (lv === 3 || lv === 4 || lv === 5) return `nv4:${lv}:cycle:${pattern.operations.map(opKey).join('|')}`;
  if (lv === 6) {
    if (pattern.subtype === 'drift') return `nv4:6:drift:${pattern.drift}`;
    if (pattern.subtype === 'scale') return `nv4:6:scale:${opKey(pattern.scale)}`;
    if (pattern.subtype === 'alt-drift') return `nv4:6:alt:${pattern.drifts.join(',')}`;
    return `nv4:6:mix:${pattern.ops.map(opKey).join('|')}`;
  }
  if (lv === 7) return `nv4:7:rec:${pattern.w1},${pattern.w2},${pattern.offset}`;
  if (lv === 8) return `nv4:8:dual:${opKey(pattern.streamA)}|${opKey(pattern.streamB)}`;
  if (lv === 9) {
    if (pattern.gate === 'sign') return `nv4:9:sign:${pattern.nonNegStep},${pattern.negStep}`;
    if (pattern.gate === 'parity-halve') return `nv4:9:ph:${pattern.evenShift},${pattern.oddStep}`;
    return `nv4:9:pa:${pattern.evenShift},${pattern.oddMul},${pattern.oddShift}`;
  }
  if (lv === 10) {
    if (pattern.topology === 'mutual') {
      return `nv4:10:mut:${pattern.signA},${pattern.signB},${pattern.offsetA},${pattern.offsetB}`;
    }
    return `nv4:10:${pattern.topology}:${pattern.sign},${pattern.offset},${opKey(pattern.driverOp)}`;
  }
  if (lv === 11) {
    if (pattern.subtype === 'dual-drift') return `nv4:11:dd:${pattern.dA},${pattern.dB}`;
    if (pattern.subtype === 'a-drift-b-op') return `nv4:11:ad:${pattern.dA}|${opKey(pattern.opB)}`;
    return `nv4:11:bd:${opKey(pattern.opA)}|${pattern.dB}`;
  }
  // Level 12
  if (pattern.subtype === 'dual-iso') return `nv4:12:dual:${pattern.lawA}|${pattern.lawB}`;
  if (pattern.subtype === 'b-to-a-iso' || pattern.subtype === 'a-to-b-iso') {
    return `nv4:12:${pattern.subtype}:${pattern.sign},${pattern.offsetSign},${pattern.driverLaw}`;
  }
  if (pattern.subtype === 'mutual-iso') {
    return `nv4:12:mut:${pattern.signA},${pattern.signB},${pattern.offsetSignA},${pattern.offsetSignB}`;
  }
  return `nv4:12:cyc:${pattern.tokens.join('|')}`;
}

export function patternsMatch(a, b) {
  if (!a || !b || a.level !== b.level) return false;
  try { return patternKey(a) === patternKey(b); } catch { return false; }
}

export function extractRelationalPattern(terms, level) {
  if (!Number.isInteger(level) || level < MIN_LEVEL || level > MAX_LEVEL) return null;
  if (level === 1) return extractLevel1(terms);
  if (level === 2) return extractLevel2(terms);
  if (level === 3) return extractLevel3(terms);
  if (level === 4) return extractLevel4(terms);
  if (level === 5) return extractLevel5(terms);
  if (level === 6) return extractLevel6(terms);
  if (level === 7) return extractLevel7(terms);
  if (level === 8) return extractLevel8(terms);
  if (level === 9) return extractLevel9(terms);
  if (level === 10) return extractLevel10(terms);
  if (level === 11) return extractLevel11(terms);
  return extractLevel12(terms);
}

const fmtStep0 = d => (d === 0 ? '0' : signed(d));

function fmtRecTerm(w, label, first = false) {
  if (w === 0) return '';
  if (first) {
    if (w === 1) return label;
    if (w === -1) return `−${label}`;
    return `${fmtNum(w)}·${label}`;
  }
  if (w === 1) return ` + ${label}`;
  if (w === -1) return ` − ${label}`;
  return w > 0 ? ` + ${w}·${label}` : ` − ${Math.abs(w)}·${label}`;
}

function fmtOffsetSign(code) {
  if (code === '0') return '';
  return code === '+' ? ' + c' : ' − c';
}

export function describeRelationalPattern(pattern) {
  if (!pattern) return '';
  const lv = pattern.level;
  if (lv === 1) return `Steps: ${pattern.steps.map(fmtStep0).join(', ')}`;
  if (lv === 2) return `${signed(pattern.steps[0])}, ${signed(pattern.steps[1])}`;
  if (lv === 3 || lv === 4 || lv === 5) return pattern.operations.map(fmtOp).join(', ');
  if (lv === 6) {
    if (pattern.subtype === 'drift') return `Step changes by ${signed(pattern.drift)} each jump`;
    if (pattern.subtype === 'scale') return `Step scales by ${fmtOp(pattern.scale)} each jump`;
    if (pattern.subtype === 'alt-drift') return `Step alternates ${signed(pattern.drifts[0])}, ${signed(pattern.drifts[1])}`;
    return `Step meta-cycle: ${pattern.ops.map(fmtOp).join(', ')}`;
  }
  if (lv === 7) {
    const t1 = fmtRecTerm(pattern.w1, 'prev', true);
    const t2 = fmtRecTerm(pattern.w2, 'prior', !t1);
    const off = pattern.offset === 0 ? '' : ` ${pattern.offset > 0 ? '+' : '−'} ${Math.abs(pattern.offset)}`;
    return `next = ${t1}${t2}${off}`;
  }
  if (lv === 8) return `Stream A: ${fmtOp(pattern.streamA)} · Stream B: ${fmtOp(pattern.streamB)}`;
  if (lv === 9) {
    if (pattern.gate === 'sign') return `If ≥ 0: ${signed(pattern.nonNegStep)} · If < 0: ${signed(pattern.negStep)}`;
    if (pattern.gate === 'parity-halve') {
      const sh = pattern.evenShift === 0 ? '' : ` ${pattern.evenShift > 0 ? '+' : '−'} ${Math.abs(pattern.evenShift)}`;
      return `If even: ÷2${sh} · If odd: ${signed(pattern.oddStep)}`;
    }
    const sh = pattern.evenShift === 0 ? '' : ` ${pattern.evenShift > 0 ? '+' : '−'} ${Math.abs(pattern.evenShift)}`;
    const osh = pattern.oddShift > 0 ? `+ ${pattern.oddShift}` : `− ${Math.abs(pattern.oddShift)}`;
    return `If even: ÷2${sh} · If odd: ×3 ${osh}`;
  }
  if (lv === 10) {
    if (pattern.topology === 'b-to-a') {
      const off = pattern.offset === 0 ? '' : ` ${pattern.offset > 0 ? '+' : '−'} ${Math.abs(pattern.offset)}`;
      return `B→A: A' = A ${pattern.sign > 0 ? '+' : '−'} B${off} · B: ${fmtOp(pattern.driverOp)}`;
    }
    if (pattern.topology === 'a-to-b') {
      const off = pattern.offset === 0 ? '' : ` ${pattern.offset > 0 ? '+' : '−'} ${Math.abs(pattern.offset)}`;
      return `A→B: A: ${fmtOp(pattern.driverOp)} · B' = B ${pattern.sign > 0 ? '+' : '−'} A${off}`;
    }
    const oA = pattern.offsetA === 0 ? '' : ` ${pattern.offsetA > 0 ? '+' : '−'} ${Math.abs(pattern.offsetA)}`;
    const oB = pattern.offsetB === 0 ? '' : ` ${pattern.offsetB > 0 ? '+' : '−'} ${Math.abs(pattern.offsetB)}`;
    return `A↔B: A' = A ${pattern.signA > 0 ? '+' : '−'} B${oA} · B' = B ${pattern.signB > 0 ? '+' : '−'} A${oB}`;
  }
  if (lv === 11) {
    if (pattern.subtype === 'dual-drift') {
      return `Stream A: step ${signed(pattern.dA)}/jump · Stream B: step ${signed(pattern.dB)}/jump`;
    }
    if (pattern.subtype === 'a-drift-b-op') {
      return `Stream A: step ${signed(pattern.dA)}/jump · Stream B: ${fmtOp(pattern.opB)}`;
    }
    return `Stream A: ${fmtOp(pattern.opA)} · Stream B: step ${signed(pattern.dB)}/jump`;
  }
  // Level 12
  if (pattern.subtype === 'dual-iso') {
    return `A: ${STREAM_LAW_LABELS[pattern.lawA]} · B: ${STREAM_LAW_LABELS[pattern.lawB]}`;
  }
  if (pattern.subtype === 'b-to-a-iso') {
    return `B→A (${pattern.sign > 0 ? '+B' : '−B'}${fmtOffsetSign(pattern.offsetSign)}) · B: ${STREAM_LAW_LABELS[pattern.driverLaw]}`;
  }
  if (pattern.subtype === 'a-to-b-iso') {
    return `A→B (${pattern.sign > 0 ? '+A' : '−A'}${fmtOffsetSign(pattern.offsetSign)}) · A: ${STREAM_LAW_LABELS[pattern.driverLaw]}`;
  }
  if (pattern.subtype === 'mutual-iso') {
    const aPart = `${pattern.signA > 0 ? '+B' : '−B'}${fmtOffsetSign(pattern.offsetSignA)}`;
    const bPart = `${pattern.signB > 0 ? '+A' : '−A'}${fmtOffsetSign(pattern.offsetSignB)}`;
    return `Mutual A↔B (A': ${aPart} · B': ${bPart})`;
  }
  return `Symbolic cycle: ${pattern.tokens.map(t => SYM_TOKEN_LABELS[t]).join(', ')}`;
}

export function inspectRelationalSeries(terms, level) {
  const pattern = extractRelationalPattern(terms, level);
  if (!pattern) return null;
  const label = describeRelationalPattern(pattern);
  const steps = [];
  if (level <= 5) {
    for (let i = 0; i < terms.length - 1; i += 1) {
      const opText = level === 1 ? fmtStep0(pattern.steps[i])
        : level === 2 ? signed(pattern.steps[i % 2])
        : fmtOp(pattern.operations[i % pattern.operations.length]);
      steps.push(`${fmtNum(terms[i])} → ${fmtNum(terms[i + 1])} (${opText})`);
    }
    return { pattern, label, steps };
  }
  if (level === 6) {
    const diffs = terms.slice(0, -1).map((v, i) => terms[i + 1] - v);
    steps.push(`1st gaps: ${diffs.map(signed).join(', ')}`);
    steps.push(`Meta-law: ${label}`);
    return { pattern, label, steps };
  }
  if (level === 7) {
    for (let i = 2; i < terms.length; i += 1) {
      steps.push(`(${fmtNum(terms[i - 2])}, ${fmtNum(terms[i - 1])}) → ${fmtNum(terms[i])}`);
    }
    return { pattern, label, steps };
  }
  if (level === 8 || level === 10 || level === 11 || (level === 12 && pattern.subtype !== 'cycle-iso')) {
    const a = terms.filter((_, i) => i % 2 === 0);
    const b = terms.filter((_, i) => i % 2 === 1);
    steps.push(`Stream A (odd): ${a.map(fmtNum).join(', ')}`);
    steps.push(`Stream B (even): ${b.map(fmtNum).join(', ')}`);
    return { pattern, label, steps, streams: { a, b } };
  }
  if (level === 9) {
    for (let i = 0; i < terms.length - 1; i += 1) {
      const cond = pattern.gate === 'sign'
        ? (terms[i] >= 0 ? '≥0' : '<0')
        : (Math.abs(terms[i]) % 2 === 0 ? 'even' : 'odd');
      steps.push(`${fmtNum(terms[i])} [${cond}] → ${fmtNum(terms[i + 1])}`);
    }
    return { pattern, label, steps };
  }
  // Level 12 cycle-iso
  steps.push(`4-step symbolic architecture: ${pattern.tokens.map(t => SYM_TOKEN_LABELS[t]).join(' → ')}`);
  return { pattern, label, steps };
}

export function getLevelCatalogueCount(level) {
  if (level === 1) return L1_PATTERNS.length;
  if (level === 2) return L2_PATTERNS.length;
  if (level === 3) return L3_PATTERNS.length;
  if (level === 4) return L4_OPS.length ** 3 - L4_OPS.length; // primitive 3-cycles (> 39,000)
  if (level === 5) return L5_OPS.length ** 4 - L5_OPS.length ** 2; // primitive 4-cycles (> 610,000)
  if (level === 6) return L6_PATTERNS.length;
  if (level === 7) return L7_PATTERNS.length;
  if (level === 8) return L8_PATTERNS.length;
  if (level === 9) return L9_PATTERNS.length;
  if (level === 10) return L10_PATTERNS.length;
  if (level === 11) return L11_PATTERNS.length;
  if (level === 12) return L12_PATTERNS.length;
  return 0;
}

export function getLevelCatalogueSample(level) {
  if (level === 1) return L1_PATTERNS;
  if (level === 2) return L2_PATTERNS;
  if (level === 3) return L3_PATTERNS;
  if (level === 6) return L6_PATTERNS;
  if (level === 7) return L7_PATTERNS;
  if (level === 8) return L8_PATTERNS;
  if (level === 9) return L9_PATTERNS;
  if (level === 10) return L10_PATTERNS;
  if (level === 11) return L11_PATTERNS;
  if (level === 12) return L12_PATTERNS;
  return null;
}

function findInstance(pattern, rng, avoidTerms = null) {
  const key = patternKey(pattern);
  if (pattern.level <= 6) return findInstancesLow(pattern, key, rng, avoidTerms);
  if (pattern.level <= 11) return findInstancesHigh(pattern, key, rng, avoidTerms);
  return produceLevel12(pattern, rng, avoidTerms);
}

function pickFreshPattern(level, rng) {
  if (level <= 6) return pickFreshLowPattern(level, rng);
  if (level <= 11) return pickFreshHighPattern(level, rng);
  return pickFreshLevel12Pattern(rng);
}

function buildLures(level, avoidPattern, rng, lureSlot) {
  if (level <= 6) return buildLureCandidatesLow(level, avoidPattern, rng, lureSlot);
  if (level <= 11) return buildLureCandidatesHigh(level, avoidPattern, rng, lureSlot);
  return buildLureCandidatesL12(avoidPattern, rng, lureSlot);
}

// ============================================================================
// Main v4 Series Generator
// ============================================================================

export function createRelationalSeries({
  level = 1,
  seed = 'numbervision-v4',
  matchPattern = null,
  avoidPattern = null,
  sourceSeries = null,
  nearMiss = false,
  lureSlot = 0,
  excludedPatternKeys = [],
} = {}) {
  if (!Number.isInteger(level) || level < MIN_LEVEL || level > MAX_LEVEL) {
    throw new RangeError(`Pattern level must be from ${MIN_LEVEL} to ${MAX_LEVEL}.`);
  }
  if (!Array.isArray(excludedPatternKeys) || excludedPatternKeys.some(k => typeof k !== 'string')) {
    throw new TypeError('Excluded pattern identities must be an array of keys.');
  }

  const sessionSeed = String(seed);
  const rng = makeRng(`${sessionSeed}|nv4`);

  if (sourceSeries) {
    const expectedRef = matchPattern || avoidPattern;
    if (expectedRef && (!Array.isArray(sourceSeries.terms)
        || !patternsMatch(extractRelationalPattern(sourceSeries.terms, level), expectedRef))) {
      throw new TypeError('The source series must visibly contain the referenced pattern.');
    }
  }

  // 1. Intentional Match
  if (matchPattern) {
    if (matchPattern.level !== level) throw new TypeError('Matching pattern must belong to the selected level.');
    patternKey(matchPattern);
    if (avoidPattern && patternsMatch(matchPattern, avoidPattern)) {
      throw new TypeError('A series cannot both match and avoid the same pattern.');
    }
    const inst = findInstance(matchPattern, rng, sourceSeries?.terms || null);
    if (!inst) throw new TypeError('This pattern cannot be instantiated with varied bounded integers.');
    return {
      level, seed: sessionSeed, terms: inst.terms, pattern: extractRelationalPattern(inst.terms, level),
      nextValue: inst.nextValue,
      generation: {
        method: level === 12 ? 'same-structure-new-params' : 'same-rule-new-start',
        ...(sourceSeries ? { sourceSeed: sourceSeries.seed } : {}),
      },
    };
  }

  // 2. Non-Match (Targeted Lure or Fresh)
  const avoidKey = avoidPattern ? patternKey(avoidPattern) : null;
  const fullExcluded = new Set(excludedPatternKeys);
  if (avoidKey) fullExcluded.add(avoidKey);
  const recentExcluded = new Set(excludedPatternKeys.slice(-Math.min(8, Math.max(3, excludedPatternKeys.length))));
  if (avoidKey) recentExcluded.add(avoidKey);

  // 2a. Targeted Lure (high-contrast on L1, adversarial on L2–L12)
  if (nearMiss && avoidPattern && avoidPattern.level === level) {
    const lureGroups = buildLures(level, avoidPattern, rng, lureSlot);
    for (const strict of [true, false]) {
      const excl = strict ? fullExcluded : recentExcluded;
      for (const group of lureGroups) {
        const valid = group.candidates.filter(cand => {
          const k = patternKey(cand);
          return k !== avoidKey && !excl.has(k);
        });
        if (!valid.length) continue;
        for (let attempt = 0; attempt < Math.min(16, valid.length * 2); attempt += 1) {
          const chosen = valid.length === 1 ? valid[0] : pick(valid, rng);
          const inst = findInstance(chosen, rng, sourceSeries?.terms || null);
          if (inst) {
            return {
              level, seed: sessionSeed, terms: inst.terms, pattern: extractRelationalPattern(inst.terms, level),
              nextValue: inst.nextValue,
              generation: { method: group.method, ...(sourceSeries ? { sourceSeed: sourceSeries.seed } : {}) },
            };
          }
        }
      }
    }
  }

  // 2b. Fresh Non-Match Pattern
  for (const strict of [true, false]) {
    const excl = strict ? fullExcluded : recentExcluded;
    for (let attempt = 0; attempt < 180; attempt += 1) {
      const cand = pickFreshPattern(level, rng);
      if (!cand) continue;
      const k = patternKey(cand);
      if (k === avoidKey || excl.has(k)) continue;
      // On Level 1, keep fresh non-matches clearly distinct from the avoided shape for 5-year-old clarity
      if (level === 1 && avoidPattern && attempt < 90) {
        const { sum, dirDiffs } = l1ShapeDistance(cand, avoidPattern);
        if (sum < 4 || dirDiffs < 2) continue;
      }
      const inst = findInstance(cand, rng, sourceSeries?.terms || null);
      if (inst) {
        return {
          level, seed: sessionSeed, terms: inst.terms, pattern: extractRelationalPattern(inst.terms, level),
          nextValue: inst.nextValue,
          generation: { method: 'fresh-pattern' },
        };
      }
    }
  }

  throw new Error(`Unable to generate a bounded relational series for level ${level}.`);
}
