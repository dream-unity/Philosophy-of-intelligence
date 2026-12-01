// The number of readings needed to verify a bedside decision after a candidate
// has been located. Discovery, chart reconciliation and elapsed time are separate.
const masks = [0, 1, 2, 3, 4, 5, 6, 7];
const rangesByModel = new WeakMap();
const demands = new WeakMap();
const volumes = new WeakMap();

function partialScoreRanges(model) {
  if (rangesByModel.has(model)) return rangesByModel.get(model);
  const ranges = masks.map(() => new Map());
  const indexed = new Map();
  for (const row of model.rows) {
    const keys = masks.map(mask => row.coordinates.reduce((key, coordinate, field) =>
      key + ((mask & (1 << field)) ? coordinate * model.stride[field] : 0), 0));
    indexed.set(row, keys);
    for (const mask of masks) {
      const key = keys[mask];
      const range = ranges[mask].get(key);
      if (!range) ranges[mask].set(key, [row.score, row.score]);
      else {
        range[0] = Math.min(range[0], row.score);
        range[1] = Math.max(range[1], row.score);
      }
    }
  }
  for (const [row, keys] of indexed) {
    const bounds = keys.map((key, mask) => ranges[mask].get(key));
    const single = [bounds[1],bounds[2],bounds[4]], pair = [bounds[3],bounds[5],bounds[6]];
    // For a given reading count, the strongest lower bound is best for the
    // winner. The tightest upper bound is best for excluding each rival.
    indexed.set(row, {
      lower:[bounds[0][0],Math.max(...single.map(r => r[0])),Math.max(...pair.map(r => r[0])),row.score],
      upper:[bounds[0][1],Math.min(...single.map(r => r[1])),Math.min(...pair.map(r => r[1])),row.score],
      pairHigh:pair.map(r => r[1]),
    });
  }
  rangesByModel.set(model, indexed);
  return indexed;
}

function verificationDemand(version, shortlist, ranges) {
  const winner = version.rows[version.winner];
  const rivals = shortlist.filter(index => index !== version.winner).map(index => ranges.get(version.rows[index]));
  let minimum = Infinity;
  for (const [count, threshold] of ranges.get(winner).lower.entries()) {
    let needed = count;
    for (const rival of rivals) {
      const least = rival.upper.findIndex(bound => bound <= threshold);
      if (least < 0) { needed = Infinity; break; }
      needed += least;
    }
    minimum = Math.min(minimum, needed);
  }
  // Near-rivals still fit the decision after two findings. They matter even
  // in categorical cases where recognising one complete positive chart suffices.
  let nearRivals = 0;
  for (const rival of rivals) {
    for (const high of rival.pairHigh) if (high >= winner.score) nearRivals++;
  }
  return minimum + nearRivals / (3 * rivals.length + 1);
}

function panelDemand(panel, model) {
  if (demands.has(panel)) return demands.get(panel);
  const ranges = partialScoreRanges(model);
  const all = panel.variants[0].rows.map((_, i) => i);
  const meanFor = candidates => panel.variants.reduce((total, version) =>
    total + verificationDemand(version, candidates, ranges), 0) / panel.variants.length;
  const withShortlist = meanFor(panel.shortlist);
  const withoutShortlist = all.length === panel.shortlist.length ? withShortlist : meanFor(all);
  const result = { withShortlist, withoutShortlist };
  demands.set(panel, result);
  return result;
}

function readingVolume(version) {
  if (volumes.has(version)) return volumes.get(version);
  let words = 0, characters = 0;
  for (const row of version.rows) for (const value of row.values) {
    const text = String(value).trim().replace(/\s+/gu, ' ');
    words += text.split(' ').length;
    characters += [...text].length;
  }
  const result = [words, characters];
  volumes.set(version, result);
  return result;
}

// Panel and difficulty are chosen before the uniform winner draw. Require
// every overlapping interval of that draw to fit the version it replaces.
export function fitsWardReadings(candidate, original) {
  const next = candidate.variants, old = original.variants;
  for (let i = 0; i < next.length; i++) {
    const [words, characters] = readingVolume(next[i]);
    const end = Math.ceil((i + 1) * old.length / next.length);
    for (let j = Math.floor(i * old.length / next.length); j < end; j++) {
      const [oldWords, oldCharacters] = readingVolume(old[j]);
      if (words > oldWords || characters > oldCharacters) return false;
    }
  }
  return true;
}

function sharedFindings(a, b) {
  return a.coordinates.reduce((total, value, i) => total + Number(value === b.coordinates[i]), 0);
}

// In a Fellow case, the other wing can supply a clinical comparison: two
// identical measurements can accompany a different patient call when the third changes.
function crossWingContrast(panel, firstWing) {
  const firstWinner = firstWing.rows[firstWing.winner];
  let contrasts = 0;
  for (const version of panel.variants) {
    const winner = version.rows[version.winner];
    if (version.rows.some((row, i) => i !== version.winner && sharedFindings(row, firstWinner) === 2)) contrasts++;
    if (firstWing.rows.some((row, i) => i !== firstWing.winner && sharedFindings(row, winner) === 2)) contrasts++;
  }
  return contrasts / panel.variants.length;
}

function antiShortcutScore(version) {
  const winner = version.rows[version.winner];
  const rivals = version.rows.filter((_, i) => i !== version.winner);
  if (!rivals.length) return 0;
  let score = 0;
  for (let col = 0; col < winner.values.length; col++) {
    const wVal = winner.values[col];
    if (typeof wVal !== 'number') continue;
    if (!rivals.every(r => typeof r.values[col] === 'number')) continue;
    const uniqueMax = rivals.every(r => r.values[col] < wVal);
    const uniqueMin = rivals.every(r => r.values[col] > wVal);
    score += (uniqueMax || uniqueMin) ? -2.2 : 2.2;
  }
  return score;
}

function lurePressure(panel) {
  let total = 0;
  for (const version of panel.variants) {
    const winner = version.rows[version.winner];
    const winScore = winner.score;
    if (!(winScore > 0)) continue;
    const rivals = version.rows.filter((_, i) => i !== version.winner);
    if (!rivals.length) continue;
    let active = 0;
    let runnerUp = -Infinity;
    let nearMisses = 0;
    for (const row of rivals) {
      if (row.score > 0) active++;
      if (row.score > runnerUp) runnerUp = row.score;
      if (sharedFindings(row, winner) >= 2) nearMisses++;
    }
    const activeShare = active / rivals.length;
    const closeness = runnerUp > 0 ? Math.max(0, 1 - (winScore - runnerUp) / winScore) : 0;
    const binaryNearMiss = active === 0 ? 3.5 * (nearMisses / rivals.length) : 0;
    total += 6.0 * activeShare + 3.0 * closeness + binaryNearMiss + antiShortcutScore(version);
  }
  return total / panel.variants.length;
}

export function wardPanelDemand(panel, model, tier, firstWing) {
  const { withShortlist, withoutShortlist } = panelDemand(panel, model);
  const contrast = tier === 3 && firstWing ? crossWingContrast(panel, firstWing) : 0;
  const lure = tier >= 2 ? lurePressure(panel) : 0.65 * lurePressure(panel);
  // Scale full-ward effort by the proportion of patients on the shortlist so
  // that leaving the optional aid off does not swamp the aided comparison.
  const share = panel.shortlist.length / panel.variants[0].rows.length;
  const quality = withShortlist + share * withoutShortlist + 3 * contrast + lure;
  return { withShortlist, withoutShortlist, quality };
}
