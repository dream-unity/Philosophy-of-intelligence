// Three findings describe one patient. Foils are drawn from real, scored alternatives
// in the case's own vocabulary, so changing a finding can change the clinical call.
import { cases01 } from './clinical-cases-01.js';
import { cases28 } from './clinical-cases-28.js';
import { cases54 } from './clinical-cases-54.js';
import { pick, shuffle } from './case-layout.js';

export const CLINICAL_CASES = new Map([...cases01, ...cases28, ...cases54].map(c => [c.number, c]));
const profiles = new WeakMap();

function caseProfiles(c) {
  if (profiles.has(c)) return profiles.get(c);
  const rows = [];
  for (const a of c.values[0]) {
    for (const b of c.values[1]) {
      for (const d of c.values[2]) {
        const values = [a, b, d];
        if (c.valid && !c.valid(...values)) continue;
        const score = Number(c.score(...values));
        if (!Number.isFinite(score)) throw new Error('Invalid clinical score for ' + c.title);
        rows.push({ values, score });
      }
    }
  }
  const choices = [];
  for (const winner of rows) {
    const weaker = rows.filter(p => p.score < winner.score);
    const foils = winner.values.map((_, i) => weaker.filter(p =>
      p.values.every((v, j) => j === i || v === winner.values[j])
    ));
    if (foils.every(options => options.length)) choices.push({ winner, foils, weaker });
  }
  if (!choices.length) throw new Error('No three independently decisive findings for ' + c.title);
  const result = { rows, choices };
  profiles.set(c, result);
  return result;
}

export function drawGroup(c, rng, size, closeRivals = true) {
  const { winner, foils, weaker } = pick(rng, caseProfiles(c).choices);
  const rivals = foils.map(options => {
    if (!closeRivals) return pick(rng, options);
    const nearest = Math.max(...options.map(p => p.score));
    return pick(rng, options.filter(p => p.score === nearest));
  });
  const rows = [winner, ...rivals];
  while (rows.length < size) {
    const unused = weaker.filter(p => !rows.includes(p));
    rows.push(pick(rng, unused.length ? unused : weaker));
  }
  return { rows };
}

// With one column hidden, each patient has a range of possible scores. A
// rival must be able to win outright under some completion of the missing
// column, even when the player knows the other two columns and the full rule.
const triads = new WeakMap();

function anotherPatientCanWin(ranges) {
  return ranges.some(([_, high], i) => i > 0 &&
    ranges.every(([low], j) => j === i || high > low));
}

function eligibleTriads(c) {
  const { rows, choices } = caseProfiles(c);
  const fields = [0, 1, 2];
  const possibleScores = new Map(rows.map(row => {
    const ranges = fields.map(hidden => {
      const compatible = rows.filter(other =>
        other.values.every((value, i) => i === hidden || value === row.values[i]));
      const scores = compatible.map(other => other.score);
      return [Math.min(...scores), Math.max(...scores)];
    });
    return [row, ranges];
  }));

  const candidates = [];
  for (const { winner, weaker } of choices) {
    for (let i = 0; i < weaker.length; i++) {
      for (let j = 0; j < i; j++) {
        const panel = [winner, weaker[i], weaker[j]];
        if (fields.some(f => panel.every(row => row.values[f] === winner.values[f]))) continue;
        if (fields.every(f => anotherPatientCanWin(panel.map(row => possibleScores.get(row)[f])))) {
          candidates.push(panel);
        }
      }
    }
  }
  if (!candidates.length) throw new Error('No panel requires all three findings for ' + c.title);
  triads.set(c, candidates);
  return candidates;
}

export function drawTriad(c, rng) {
  return pick(rng, triads.get(c) || eligibleTriads(c));
}
