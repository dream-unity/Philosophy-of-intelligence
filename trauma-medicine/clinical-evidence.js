// Patients are drawn from the findings and scoring rule printed for this case.
import { cases01 } from './clinical-cases-01.js';
import { cases28 } from './clinical-cases-28.js';
import { cases54 } from './clinical-cases-54.js';
import { createRng, pick, shuffle } from './case-layout.js';
import { fitsWardReadings, wardPanelDemand } from './ward-comparison.js';

export const CLINICAL_CASES = new Map([...cases01, ...cases28, ...cases54].map(c => [c.number, { ...c, formIndex: 0 }]));

export const WARD_PANEL_SLOTS = 24;
const RECENT_PANELS_PER_CASE = 8;
const FIELDS = [0, 1, 2];
const models = new WeakMap();

function clinicalModel(c) {
  if (models.has(c)) return models.get(c);
  const stride = [c.values[1].length * c.values[2].length, c.values[2].length, 1];
  const grid = [];
  for (const [i, a] of c.values[0].entries()) {
    for (const [j, b] of c.values[1].entries()) {
      for (const [k, d] of c.values[2].entries()) {
        const values = [a, b, d];
        const valid = !c.valid || c.valid(...values);
        const score = valid ? Number(c.score(...values)) : NaN;
        if (valid && !Number.isFinite(score)) throw new Error('Invalid clinical score for ' + c.title);
        grid.push({ id: grid.length, coordinates: [i, j, k], values, score });
      }
    }
  }
  const rows = grid.filter(row => Number.isFinite(row.score));
  const domains = c.values.map(values => values.map((_, i) => i));
  const model = { grid, rows, stride, domains, decks: new Map() };
  models.set(c, model);
  return model;
}

export function clinicalProfiles(c) {
  return clinicalModel(c).rows;
}

// Keep every observation on this chart exactly once. Can one of the other patients
// take the lead if only these labels are reassigned? Reserve their reading, then
// match all other patients to available readings with strictly lower scores.
function assignChart(scores, winner, reading) {
  const limit = scores[winner][reading];
  if (!Number.isFinite(limit)) return null;
  const n = scores.length;
  const occupant = Array(n).fill(-1);
  const labels = Array(n);
  const visited = Array(n).fill(-1);

  function findReading(patient, turn) {
    for (let i = 0; i < n; i++) {
      if (i === reading || visited[i] === turn || !(scores[patient][i] < limit)) continue;
      visited[i] = turn;
      if (occupant[i] !== -1 && !findReading(occupant[i], turn)) continue;
      occupant[i] = patient;
      labels[patient] = i;
      return true;
    }
    return false;
  }

  for (let i = 0; i < n; i++) {
    if (i !== winner && !findReading(i, i)) return null;
  }
  labels[winner] = reading;
  return labels;
}

function alternativesByField(model, rows, winner, rng) {
  const indices = rows.map((_, i) => i);
  return FIELDS.map(f => {
    const scores = rows.map(row => rows.map(source => {
      const delta = source.coordinates[f] - row.coordinates[f];
      return model.grid[row.id + delta * model.stride[f]].score;
    }));
    const alternatives = [];
    for (const rival of shuffle(rng, indices)) {
      if (rival === winner) continue;
      for (const reading of shuffle(rng, indices)) {
        const labels = assignChart(scores, rival, reading);
        if (labels) {
          alternatives.push({ rival, labels });
          break;
        }
      }
    }
    return alternatives;
  });
}

const shortlistMasks = new Map();
function candidateMasks(size, count) {
  const key = size + '/' + count;
  if (!shortlistMasks.has(key)) {
    const masks = [];
    for (let mask = 1; mask < (1 << size); mask++) {
      let bits = mask, n = 0;
      while (bits) { bits &= bits - 1; n++; }
      if (n === count) masks.push(mask);
    }
    shortlistMasks.set(key, masks);
  }
  return shortlistMasks.get(key);
}

function usableShortlist(variants, masks) {
  const requirements = variants.flatMap(v => v.alternatives.map(options =>
    options.reduce((bits, option) => bits | (1 << option.rival), 0)));
  return masks.find(mask => requirements.every(rivals => rivals & mask));
}

function clinicalPivots(model) {
  if (!model.pivots) {
    // A plausible answer must be sensitive to each finding in isolation.
    model.pivots = model.rows.filter(row => FIELDS.every(f => model.rows.some(other =>
      other.score < row.score && row.coordinates.every((value, i) => i === f || value === other.coordinates[i])
    )));
  }
  return model.pivots;
}

export function wardPivotProfiles(c) {
  return clinicalPivots(clinicalModel(c));
}

// A third or fourth patient can often be the clinical answer on exactly the same
// display pattern. Bind their readings to a plausible profile, then use the
// remaining meanings once each so the table retains the same equality relations.
function additionalVariant(model, rows, winner, shortlist, rng) {
  for (let attempt = 0; attempt < 14; attempt++) {
    const pivot = pick(rng, clinicalPivots(model));
    const meanings = model.domains.map((indices, f) => {
      const shuffled = shuffle(rng, indices);
      const source = rows[winner].coordinates[f];
      const destination = shuffled.indexOf(pivot.coordinates[f]);
      [shuffled[source], shuffled[destination]] = [shuffled[destination], shuffled[source]];
      return shuffled;
    });
    const mapped = rows.map(row => model.grid[FIELDS.reduce(
      (id, f) => id + meanings[f][row.coordinates[f]] * model.stride[f], 0)]);
    if (mapped.some((row, i) => i !== winner && !(row.score < pivot.score))) continue;
    const alternatives = alternativesByField(model, mapped, winner, rng);
    if (alternatives.every(options => options.some(option => shortlist.includes(option.rival)))) {
      return { rows: mapped, winner, alternatives };
    }
  }
  return null;
}

function matchedPanels(model, size, shortlistSize, rng) {
  const pivots = clinicalPivots(model);
  if (!pivots.length) return null;
  const first = pick(rng, pivots);
  const second = pick(rng, model.rows.filter(row => row.score < first.score));

  // Exchange the two patients' meanings in each finding, everywhere on the chart.
  // This bijection preserves every repetition and every equality between patients,
  // but changes which of the two patients fits the clinical rule.
  function exchange(row) {
    let id = row.id;
    for (const f of FIELDS) {
      const value = row.coordinates[f], a = first.coordinates[f], b = second.coordinates[f];
      if (value === a) id += (b - a) * model.stride[f];
      else if (value === b) id += (a - b) * model.stride[f];
    }
    return model.grid[id];
  }

  const eligible = model.rows.filter(row => row.score < first.score && exchange(row).score < first.score);
  if (eligible.length < size - 2) return null;
  const masks = shuffle(rng, candidateMasks(size, shortlistSize).filter(mask => (mask & 3) === 3));
  for (let attempt = 0; attempt < 8; attempt++) {
    const rows = [first, second, ...shuffle(rng, eligible).slice(0, size - 2)];
    const variants = [rows, rows.map(exchange)].map((version, winner) => ({
      rows: version, winner, alternatives: alternativesByField(model, version, winner, rng),
    }));
    const mask = usableShortlist(variants, masks);
    if (!mask) continue;
    const shortlist = rows.flatMap((_, i) => mask & (1 << i) ? [i] : []);
    for (const patient of shortlist.slice(2)) {
      const extra = additionalVariant(model, rows, patient, shortlist, rng);
      if (extra) variants.push(extra);
    }
    let pending = 0;
    const choices = variants.map(version => {
      const witnesses = version.alternatives.map(options => {
        const viable = options.filter(option => mask & (1 << option.rival));
        pending += viable.length;
        return viable[0];
      });
      return { rows: version.rows, winner: version.winner, witnesses };
    });
    return { variants: choices, shortlist, ambiguity: pending / choices.length };
  }
  return null;
}

// Lazy slots make a seed reproducible irrespective of which other shifts were played.
// Reuse a validated pair on later visits; names and chart presentation vary each time.
function wardPanelSlot(c, size, shortlistSize, slot) {
  const model = clinicalModel(c);
  const key = [size, shortlistSize, slot].join('/');
  const recent = model.decks.get(key);
  if (recent) {
    model.decks.delete(key);
    model.decks.set(key, recent);
    return recent;
  }
  const seed = 71333 * c.number + 5171 * size + 211 * shortlistSize + 9587 * slot;
  const rng = createRng(seed);
  const reserve = slot < WARD_PANEL_SLOTS;
  for (let attempt = 0; attempt < (reserve ? 4096 : 48); attempt++) {
    const panel = matchedPanels(model, size, shortlistSize, rng);
    if (panel) {
      // Old slots reproduce from their seeds. Retaining only recent panels bounds
      // memory as a long mobile session rotates through additional tiers and cases.
      if (model.decks.size === RECENT_PANELS_PER_CASE) model.decks.delete(model.decks.keys().next().value);
      model.decks.set(key, panel);
      return panel;
    }
  }
  if (!reserve) return null;
  throw new Error('No counterbalanced ' + size + '-patient panel for ' + c.title);
}

function chooseByAmbiguity(left, right, harder) {
  if (left.ambiguity === right.ambiguity) return left;
  return (left.ambiguity > right.ambiguity) === harder ? left : right;
}

export function drawWardPanel(c, rng, size, shortlistSize, harder, tier, firstWing) {
  const model = clinicalModel(c);
  const first = rng(), second = rng();
  const left = wardPanelSlot(c, size, shortlistSize, Math.floor(first * WARD_PANEL_SLOTS));
  const right = wardPanelSlot(c, size, shortlistSize, Math.floor(second * WARD_PANEL_SLOTS));
  const original = chooseByAmbiguity(left, right, harder);
  if (!tier) return original;

  // The same two draws still establish the released item’s reading budget.
  // Independent sub-seeds widen the supply of layouts without advancing the
  // live stream that assigns patients, times, shortlists and chart labels.
  const variantsRng = createRng((first * 0x100000000) ^ (second * 0x7fffffff) ^ (tier * 8191));
  let best = original;
  const baseline = wardPanelDemand(best, model, tier, firstWing);
  let demand = baseline;
  const attempts = [0, 1, 3, 10, 5, 6, 6][tier];
  for (let i = 0; i < attempts; i++) {
    const slot = WARD_PANEL_SLOTS + Math.floor(variantsRng() * 65536);
    const candidate = wardPanelSlot(c, size, shortlistSize, slot);
    if (!candidate || !fitsWardReadings(candidate, original)) continue;
    const next = wardPanelDemand(candidate, model, tier, firstWing);
    // Cap the Intern change in either aid state. Resident and up must clear
    // both original thresholds before a candidate can win on overall quality.
    const aided = next.withShortlist - baseline.withShortlist;
    const unaided = next.withoutShortlist - baseline.withoutShortlist;
    const fitsTier = tier === 1
      ? Math.abs(aided) <= 1 && Math.abs(unaided) <= 1
      : aided >= 0 && unaided >= 0 && next.quality >= demand.quality;
    if (fitsTier) {
      best = candidate;
      demand = next;
    }
  }
  return best;
}

// Five labels have only 120 possible filings. Inspect the actual observations so
// repeated values cannot make nominally different arrangements count twice.
function permutations(items) {
  if (!items.length) return [[]];
  return items.flatMap((item, i) => permutations(items.filter((_, j) => j !== i)).map(tail => [item, ...tail]));
}
const wingOrders = permutations([0, 1, 2, 3, 4]);
export const wardLabelOrders = wingOrders;
const disputeOptions = new WeakMap();

function uniqueWinner(model, rows, shifts) {
  let best = -Infinity, winner = -1;
  for (let i = 0; i < rows.length; i++) {
    let id = rows[i].id;
    for (const delta of shifts) id += delta[i];
    const score = model.grid[id].score;
    if (!Number.isFinite(score)) return -1;
    if (score > best) { best = score; winner = i; }
    else if (score === best) winner = -1;
  }
  return winner;
}

function wingFilings(model, version) {
  if (disputeOptions.has(version)) return disputeOptions.get(version);
  const { rows, winner } = version;
  const options = FIELDS.map(f => {
    const seen = new Set(), usable = [];
    for (const order of wingOrders) {
      const values = order.map(i => rows[i].coordinates[f]);
      const key = values.join('/');
      if (seen.has(key)) continue;
      seen.add(key);
      const shift = values.map((v, i) => (v - rows[i].coordinates[f]) * model.stride[f]);
      const alternateWinner = uniqueWinner(model, rows, [shift]);
      if (alternateWinner >= 0 && alternateWinner !== winner) usable.push({ order, shift });
    }
    return usable;
  });
  disputeOptions.set(version, options);
  return options;
}

function filingQuality(model, version, fields, filings) {
  const states = 1 << fields.length;
  const winners = Array.from({ length: states }, (_, mask) => {
    const shifts = fields.flatMap((f, i) => mask & (1 << i) ? [filings[f].shift] : []);
    return uniqueWinner(model, version.rows, shifts);
  });
  // The same changed reading can matter differently when another chart has also
  // been corrected. Count a dependency only between two unambiguous clinical calls.
  const meaningful = fields.filter((_, i) => winners.some((a, mask) => {
    const b = winners[mask ^ (1 << i)];
    return a >= 0 && b >= 0 && a !== b;
  })).length;
  const distinct = winners.filter(w => w >= 0 && w !== version.winner).length;
  const full = winners.at(-1);
  const changedInAll = version.rows.filter((_, i) => fields.every(f => filings[f].shift[i] !== 0)).length;
  return Number(full >= 0 && full !== version.winner) * 100 + meaningful * 10 + distinct + Number(changedInAll !== 1);
}

export function disputedWardFilings(c, version, fields, rng) {
  const model = clinicalModel(c);
  const options = wingFilings(model, version);
  if (fields.length === 1) {
    const f = fields[0];
    return { [f]: pick(rng, options[f]).order };
  }

  let best, bestQuality = -1;
  function consider(filings) {
    const quality = filingQuality(model, version, fields, filings);
    if (quality > bestQuality) { best = filings; bestQuality = quality; }
  }

  // A real mix-up can move the same packet of records to another bay, or only
  // some labels can be wrong. Include both mechanisms in the disputed alternatives.
  for (const order of shuffle(rng, wingOrders)) {
    const filings = Object.fromEntries(fields.map(f => [f, { order, shift: order.map((j, i) =>
      (version.rows[j].coordinates[f] - version.rows[i].coordinates[f]) * model.stride[f]) }]));
    if (fields.every(f => filings[f].shift.some(delta => delta !== 0))) consider(filings);
  }
  for (let attempt = 0; attempt < 24; attempt++) {
    const filings = Object.fromEntries(fields.map(f => [f, pick(rng, options[f])]));
    consider(filings);
  }
  return Object.fromEntries(fields.map(f => [f, best[f].order]));
}
