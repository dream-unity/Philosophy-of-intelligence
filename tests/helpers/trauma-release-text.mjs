// Measure the player-visible item with deterministic patient, clock and history
// state. The build command for the 9bd1236 snapshot is at the bottom of this file.
import { createHash } from 'node:crypto';
import { readFile, readdir, rename, rm, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import metrics from './trauma-item-metrics.cjs';

const { measure, container, seedFor, renderedText } = metrics;
export const revision = '9bd1236d57fd4266a4e9a7004c4bffbc208f9eee';
const fixtureURL = new URL('../fixtures/trauma-item-text-9bd1236.json', import.meta.url);
export const dimensions = ['words', 'characters'];
export const modelKey = c => createHash('sha256').update(JSON.stringify([c.values, String(c.score), String(c.valid)])).digest('hex').slice(0, 20);

// Every tag boundary counts as a single space, like the earlier text budget.
function visible(html) {
  return html.replace(/<[^>]+>/gu, ' ').replaceAll('&lt;', '<').replaceAll('&gt;', '>')
    .replaceAll('&quot;', '"').replaceAll('&amp;', '&').replace(/\s+/gu, ' ').trim();
}

async function loadGame(root) {
  const directory = pathToFileURL(resolve(root, 'trauma-medicine') + '/');
  const files = ['clinical-forms', 'reasoning-types', 'case-families', 'case-decks', 'case-layout', 'clinical-evidence',
    'clinical-triads', 'clinical-board', 'case-logic', 'nback-cases', 'nback-domains', 'case-view', 'roster'];
  const game = Object.assign({}, ...await Promise.all(files.map(file => import(new URL(file + '.js', directory)))));
  const names = game.PATIENTS.map(patient => patient.name);
  const pattern = new RegExp('\\b(?:' + names.map(n => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')\\b', 'gu');
  // Comparing alternate draws should neither cost nor earn a character for
  // naming Hana rather than Gideon. Every printed name still counts, including
  // new corroborating witnesses. Price new occurrences at the longest roster name.
  const longest = names.reduce((a,b) => [...a].length >= [...b].length ? a : b);
  game.cost = text => measure([text.replace(pattern, longest)]);
  return game;
}

// The fingerprints preserve the ordered reading-cost schedule of the released
// random sampler. An unchanged maximum alone cannot show that short draws
// still fit their individual predecessors after reweighting or a bank edit.
function panelCosts(game, item) {
  const cache = new WeakMap();
  const width = rows => {
    if (!cache.has(rows)) cache.set(rows, measure(rows.flatMap(row => row.values)));
    return cache.get(rows);
  };
  const lohi = panels => {
    const bounds = [Infinity,Infinity,0,0];
    for (const rows of panels) for (let m=0; m<2; m++) {
      const value = width(rows)[m];
      bounds[m] = Math.min(bounds[m], value);
      bounds[2+m] = Math.max(bounds[2+m], value);
    }
    return bounds;
  };
  const key = data => createHash('sha256').update(JSON.stringify(data)).digest('hex').slice(0,20);
  const bounds = [], source = [];
  for (const [size, shortlist] of [[10,4],[5,3],[5,5]]) {
    const panels = [], schedule = [];
    for (let slot=0; slot<game.WARD_PANEL_SLOTS; slot++) {
      // Without a rank the production selector returns the established source,
      // even in versions which subsequently upgrade its clinical challenge.
      const bank = game.drawWardPanel(item, () => (slot+.5)/game.WARD_PANEL_SLOTS, size, shortlist, false);
      const rows = bank.variants.map(v => v.rows);
      panels.push(...rows);
      schedule.push([bank.ambiguity, rows.map(width)]);
    }
    bounds.push(lohi(panels));
    source.push(key(schedule));
  }
  const deck = game.triadDeck(item), panels = new Set(), schedule = [];
  for (const group of deck) {
    const slots = new Map();
    for (const role of group.roles) {
      if (slots.has(role)) continue;
      const ordinary = group.choices.get(role), advanced = group.advanced.get(role).panels;
      ordinary.forEach(rows => panels.add(rows));
      advanced.forEach(rows => panels.add(rows));
      slots.set(role,[ordinary.map(width),advanced.map(width)]);
    }
    schedule.push([group.maxDeepFraction,group.roles,[...slots]]);
  }
  source.push(key(schedule));
  bounds.push(lohi(panels));
  return {bounds, source};
}

function lengths(game, html, ward) {
  const brief = ward ? [renderedText(html, 'span', 'tm-scenario-text'), renderedText(html, 'section', 'tm-order-card'),
    renderedText(html, 'section', 'tm-chart-grid'), renderedText(html, 'aside', 'tm-crosschecks', true)]
    : [renderedText(html, 'span', 'tm-scenario-text'), renderedText(html, 'section', 'tm-nb-briefing')];
  return [...game.cost(brief.join(' ')), ...game.cost(visible(html))];
}

export function wardClauseSets(game, item, count) {
  if (!count) return [[]];
  const { formatWardCheck } = game;
  const opts = { aIdx:0, bIdx:1, cIdx:2 };
  // Cost each whole clause, including the space between consecutive rules.
  const cost = (parts,m) => game.cost(parts.flatMap(r => [r.symbol,r.text]).join(' '))[m];
  const sets = [];
  if (game.WARD_RELATION_SHAPES) {
    if (count === 1) {
      const roster = [...game.PATIENTS].sort((a,b) => [...b.name].length - [...a.name].length);
      const [patient, peer] = roster.map(p => p.id);
      for (const value of item.values.flat()) sets.push([formatWardCheck({ ...opts, opId:'observation', relation:'value', patient, value })]);
      for (const relation of ['more','same','different']) sets.push([formatWardCheck({ ...opts, opId:'observation', relation, patient, peer })]);
    } else {
      const ops = [['eq','neq'], ['odd','even'], ['mostCorrect','mostSwapped']];
      for (const shape of game.WARD_RELATION_SHAPES[count]) {
        for (let m=0; m<2; m++) for (const direction of [-1,1]) {
          const forms = ops.map((codes,i) => codes.map(opId => formatWardCheck({ ...opts, cIdx:i ? 2 : undefined, opId }))
            .sort((a,b) => direction * (cost([a],m) - cost([b],m))));
          sets.push(shape.flatMap((n,i) => Array(n).fill(forms[i][0])));
        }
      }
    }
  } else {
    const ids = count === 1 ? ['eq','neq'] : ['eq','neq','imp','or','nand'];
    const distinct = count === 1 ? 1 : count === 3 ? 2 : 3;
    for (let m=0; m<2; m++) for (const direction of [-1,1]) {
      const order = (a,b) => direction * (cost([a],m) - cost([b],m));
      const clauses = ids.map(opId => {
        const forms=[];
        for (const aNeg of [false,true]) for (const bNeg of [false,true]) {
          forms.push(formatWardCheck({aIdx:0,bIdx:1,opId,aNeg,bNeg}, count===1));
        }
        return forms.sort(order)[0];
      }).sort(order);
      sets.push([...clauses.slice(0,distinct), ...Array(count-distinct).fill(clauses[0])]);
    }
  }
  return sets;
}

function clauseRange(game, item, count) {
  const sets = wardClauseSets(game,item,count);
  const values = [0,1].map(m => sets.map(set => game.cost(set.flatMap(check => [check.symbol, check.text]).join(' '))[m]));
  return [Math.min(...values[0]),Math.min(...values[1]),Math.max(...values[0]),Math.max(...values[1])];
}

function wardCases(game, type, item, formIndex, draw, frames, marked, verifyMaskEquivalence) {
  const samples = [];
  for (const tier of game.DIFFICULTY_TIERS) {
    const seed = seedFor(type.number, draw);
    const trial = game.synthesizeTrial({ seed, tierId: tier.id, pinnedReasoningType: type.id, formIndex });
    if (trial.order !== item.question) throw new Error('Incorrect ward form: ' + type.id);
    const disputed = trial.records.filter(record => record.disputed).map(record => record.index);
    const firstScreen = samples.length;
    const controls = tier.rank <= 3 ? [[false,0],[true,0]] : Array.from({length: disputed.length + 1}, (_,i) => [false,i]);
    for (const [useShortlist, count] of controls) {
      const out = container();
      game.renderClinicalDossier(out, { trial, selectedIds: [], useShortlist, hypothesisFlips:new Set(disputed.slice(0,count)) });
      samples.push(lengths(game, out.innerHTML, true));
      if (draw === 0) {
        const clean = list => list.map(row => ({ ...row, value:'x' }));
        const records = trial.records.map(r => ({...r, shown:clean(r.shown), alternate:clean(r.alternate)}));
        const crossChecks = trial.crossChecks.map(c => ({...c, symbol:'', text:'x'}));
        game.renderClinicalDossier(out, { trial:{...trial,records,crossChecks}, selectedIds:[], useShortlist,
          hypothesisFlips:new Set(disputed.slice(0,count)) });
        frames.push(lengths(game, out.innerHTML, true));
      }
    }
    if (draw === 0) {
      const out = container();
      // The release showed the same text length for all masks of a given size:
      // flipping changes label assignment, not the multiset of chart readings.
      // Check every other arrangement as well, rather than assuming that a new
      // mark or feedback label has remained invariant in the candidate renderer.
      for (let mask = 1; mask < (1 << disputed.length); mask++) {
        const flips = disputed.filter((_, i) => mask & (1 << i));
        if (mask === (1 << flips.length) - 1) continue; // prefix was already measured
        game.renderClinicalDossier(out, {trial, selectedIds:[], hypothesisFlips:new Set(flips)});
        const size = lengths(game,out.innerHTML,true);
        const bound = samples[firstScreen + flips.length];
        if (verifyMaskEquivalence && size.some((value, i) => value !== bound[i])) {
          throw new Error('Historical chart masks have different costs at ' + type.id + ', tier ' + tier.rank);
        }
        size.forEach((v,i) => { bound[i] = Math.max(bound[i],v); });
      }
      // Sorted charts, a manually marked patient and a partially entered
      // two-patient decision reveal the remaining active ward controls.
      const markedId = trial.records[0].shown[0].id;
      game.renderClinicalDossier(out, {trial, selectedIds:tier.rank < 3 ? [] : [trial.targets[0]],
        ruledOutIds:new Set([markedId]), highlightedPatientId:markedId, chartSortMode:tier.rank % 2 ? 'wing' : 'time'});
      marked.push(lengths(game,out.innerHTML,true));
    }
  }
  return samples;
}

function nbackCases(game, type, item, formIndex, draw, frames) {
  const seed = seedFor(type.number, draw), level = 1 + draw % 6;
  const stream = new game.ClinicalNBackStream(level, seed);
  const first = stream.nextTrial({ forcedReasoningId: type.id, formIndex });
  const formats = game.NBACK_CLASH_CAPABLE_IDS.includes(type.id) ? ['plain','agree','clash'] : ['plain'];
  const samples = [];
  // Hold roster, displayed vital signs, patient timers, depth, round and history
  // constant across releases. Genuine content and all answer controls stay live.
  const roster = game.PATIENTS.slice(draw % 6, draw % 6 + 3);
  const names = roster.map(p => p.name);
  const patients = first.patients.map((p,i) => ({ ...p, name:names[i], id:roster[i].id, bpm:90+i, remSec:40+i }));
  for (const format of formats) {
    const round = game.NBACK_ENGINES[type.id]({rng:game.createRng(seed), names, winIdx:draw % 3, level,
      allowClash:format === 'clash', useHandoff:format !== 'plain', formIndex});
    if (round.directive !== item.question) throw new Error('Incorrect N-back form: ' + type.id);
    for (const isEncoding of [true, false]) {
      const trial = {...first, ...round, names, patients, index:isEncoding ? 1 : level+1,
        truth:{...first.truth,isEncoding}, historyTrail:isEncoding ? [] : [{index:1,perfect:true}]};
      const out = container();
      game.renderNBackView(out, {trial, answers:{verdict:isEncoding ? null : 0, samePhase:true, sameTarget:false, sameDomain:true}});
      samples.push(lengths(game, out.innerHTML, false));
      const entries = trial.entries.map(e => ({...e, values:e.values.map(() => 'x')}));
      game.renderNBackView(out, {trial:{...trial,entries}, answers:{verdict:isEncoding ? null : 0,
        samePhase:true, sameTarget:false, sameDomain:true}});
      frames.push(lengths(game, out.innerHTML, false));
    }
  }
  return samples;
}

export async function captureRelease(root, { include = () => true, wardDraws = 3, nbackDraws = 6, verifyMaskEquivalence = false } = {}) {
  const game = await loadGame(root);
  const forms = [];
  for (const type of game.REASONING_TYPE_LIST) {
    for (const [formIndex,item] of game.clinicalForms(type.number).entries()) {
      if (!include(type.number, formIndex)) continue;
      const samples = [], frames = [], marked = [];
      for (let i=0; i < wardDraws; i++) samples.push(...wardCases(game,type,item,formIndex,i,frames,marked,verifyMaskEquivalence));
      for (let i=0; i < nbackDraws; i++) samples.push(...nbackCases(game,type,item,formIndex,i,frames));
      forms.push({ number:type.number, formIndex, model:modelKey(item), question:item.question, title:item.title,
        fields:item.fields, values:item.values, domain:game.NBACK_DOMAIN_BY_ID?.[item.domain]?.short ?? item.domain,
        ...panelCosts(game,item), checks:[1,3,6].map(n => clauseRange(game,item,n)), frames, samples, marked });
    }
  }
  return {revision, wardDraws, nbackDraws, newChecks:Boolean(game.WARD_RELATION_SHAPES), forms};
}

export function sampleLabels(row, wardDraws, nbackDraws) {
  const labels = [];
  for (let draw=0; draw < wardDraws; draw++) for (let tier=1; tier<=6; tier++) {
    if (tier<=3) for (const shortlist of ['off','on']) labels.push('ward-'+tier+' shortlist-'+shortlist+' draw-'+draw);
    else for (let flips=0; flips<=[1,3,6][tier-4]; flips++) labels.push('ward-'+tier+' flips-'+flips+' draw-'+draw);
  }
  const nbackFormats = (row.samples.length - labels.length)/(2*nbackDraws);
  for (let draw=0; draw < nbackDraws; draw++) for (const format of ['plain','agree','clash'].slice(0,nbackFormats)) {
    for (const state of ['encode','recall']) labels.push('nback-'+format+' '+state+' draw-'+draw);
  }
  return labels;
}

// Create an empty /tmp/original, then export the pinned code without changing
// either checkout: git archive 9bd1236 trauma-medicine | tar -x -C /tmp/original
// node tests/helpers/trauma-release-text.mjs /tmp/original [--write]
// The default is read-only verification. Normal tests use the stored snapshot.
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  if (!process.argv[2]) throw new Error('Pass the checkout or exported directory for ' + revision);
  const directory = resolve(process.argv[2], 'trauma-medicine');
  const files = (await readdir(directory)).filter(name => name.endsWith('.js')).sort();
  const hash = createHash('sha256');
  for (const file of files) hash.update(file + '\0').update(await readFile(resolve(directory, file))).update('\0');
  if (hash.digest('hex') !== 'f4d649d48fe59f0bb2cf7dd311ce35bc073cb875b0b1cc7abcea3b9a65ded8cd') {
    throw new Error('The clinical sources are not the frozen ' + revision + ' tree.');
  }
  const result = await captureRelease(process.argv[2], {verifyMaskEquivalence:true});
  const compact = result.forms.map(form => {
    const table = [], index = new Map();
    const encode = rows => rows.map(row => {
      const key = row.join(',');
      if (!index.has(key)) { index.set(key,table.length); table.push(row); }
      return index.get(key);
    });
    return {...form, frames:encode(form.frames), samples:encode(form.samples), marked:encode(form.marked), table};
  });
  const encoded = '{\n  "revision": "'+revision+'",\n  "wardDraws": '+result.wardDraws+',\n  "nbackDraws": '+result.nbackDraws+
    ',\n  "forms": [\n    '+compact.map(f=>JSON.stringify(f)).join(',\n    ')+'\n  ]\n}\n';
  if (process.argv[3] === '--write') {
    const temporary = new URL('./.trauma-release-' + process.pid + '.json', fixtureURL);
    try {
      await writeFile(temporary, encoded, {flag:'wx'});
      await rename(temporary, fixtureURL);
    } finally {
      await rm(temporary, {force:true});
    }
  } else if (encoded !== await readFile(fixtureURL, 'utf8')) {
    throw new Error('Snapshot does not match ' + revision);
  }
  const paired = result.forms.reduce((sum, form) => sum + form.samples.length, 0);
  const marked = result.forms.reduce((sum, form) => sum + form.marked.length, 0);
  const otherMasks = result.forms.length * ((2**3-4) + (2**6-7));
  console.log('Verified ' + result.forms.length + ' forms, ' + paired + ' paired state classes, '
    + otherMasks + ' additional flip masks and ' + marked + ' marked/chart-sort states.');
}
