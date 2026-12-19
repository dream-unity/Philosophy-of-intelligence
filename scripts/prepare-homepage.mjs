import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

// Keep a cached page paired with the versions of its scripts and styles it uses.
function versionAssets(html, directory) {
  return html.replace(/(<(?:link|script|img)\b[^>]*\b(?:href|src)=")([^"?#]+\.(?:css|js|svg|webp))(?:\?[^"#]*)?("[^>]*>)/g,
    (match, open, asset, close) => {
      const assetPath = asset.startsWith('/') ? resolve(root, asset.slice(1)) : resolve(directory, asset);
      if (!existsSync(assetPath)) return match;
      const version = createHash('sha256').update(readFileSync(assetPath)).digest('hex').slice(0, 12);
      return `${open}${asset}?v=${version}${close}`;
    });
}

// Keep the small landing list identical to the full gazetteer used after a map pick.
function openingPlaces(directory){
  const runtime={window:{}};
  runInNewContext(readFileSync(resolve(directory,'navigation.js'),'utf8'),runtime);
  const nav=runtime.window.EarthNavigation;
  const pins=nav.featured().map(place=>({place,featured:true}));
  pins.push({place:{name:'Stone Town',lat:-6.1622,lon:39.1922},featured:false});
  return JSON.stringify(pins.map(pin=>({...pin,story:nav.scenario(pin.place)}))).replaceAll('<','\\u003c');
}

// Keep the initial controls and the fully loaded practice UI identical.
// The template is inert until a level is chosen. Its IDs have a separate
// prefix so later drawings in the exercise can start at geometry 1.
export function practiceNavigation() {
  const runtime = {};
  for (const file of ['geometry', 'shape-practice', 'training']) {
    runInNewContext(readFileSync(resolve(root, 'src', file + '.js'), 'utf8'), runtime);
  }
  const stages = runtime.FormShapePractice.STAGES;
  const icons = stages.map(stage => runtime.FormGeometry.miniIcon(stage.id, 54)
    .replace(/form-geometry-(?=\d)/g, 'picker-geometry-'));
  return runtime.FormTraining.navigationHTML(stages, icons);
}

// The three level links are native HTML. Shapes belong to the selected task.
export function preparePracticeHome() {
  const path = resolve(root, 'index.html');
  const html = readFileSync(path, 'utf8').replace(
    /(<template id="practice-navigation" data-online-only>)[\s\S]*?<\/template>/,
    (_, tag) => tag + '<div data-practice-surface>' + practiceNavigation() + '</div></template>'
  );
  const page = versionAssets(html, root);
  writeFileSync(path, page);

  // Reuse the exact requests the page makes. Installing unversioned copies
  // forces a second download and leaves first-time offline opens mismatched.
  const files = new Map(Array.from(page.matchAll(/(?:src|href)="([^"?]+)(\?v=[a-f0-9]{12})"/g),
    ([, file, version]) => ['/' + file, version]));
  const worker = resolve(root, 'sw.js');
  const source = readFileSync(worker, 'utf8').replace(/const PRECACHE_URLS = \[[\s\S]*?\];/, list =>
    list.replace(/'(\/[^'?]*)(?:\?v=[a-f0-9]{12})?'/g, (_, file) => "'" + file + (files.get(file) || '') + "'"));
  const release = createHash('sha256').update(page).digest('hex').slice(0, 12);
  writeFileSync(worker, source.replace(/const CACHE_NAME = '[^']+';/, "const CACHE_NAME = 'poi-app-v12-" + release + "';"));
}

export function prepareHomepage() {
  preparePracticeHome();
  const gameDirectory = resolve(root, 'common-earth');
  const gameEntry = resolve(gameDirectory, 'index.html');
  // The renderer has its own script hash. Keep unchanged geography cached across renderer releases.
  const atlasHash = createHash('sha256');
  const cellFiles = readdirSync(resolve(gameDirectory, 'regions')).filter(name => name.endsWith('.bin')).sort();
  for (const asset of ['regions.js', 'earth-cells-v1.bin', 'earth-chart.webp', 'earth-index.png', ...cellFiles.map(name => 'regions/' + name)].sort()) {
    atlasHash.update(asset).update(readFileSync(resolve(gameDirectory, asset)));
  }
  const game = readFileSync(gameEntry, 'utf8').replace(/data-atlas-version="[^"]*"/, 'data-atlas-version="' + atlasHash.digest('hex').slice(0, 12) + '"');
  const withPlaces=game.replace(/(<script id="earth-opening-places"[^>]*>)[\s\S]*?(<\/script>)/,
    (_,open,close)=>open+openingPlaces(gameDirectory)+close);
  writeFileSync(gameEntry, versionAssets(withPlaces, gameDirectory));
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  prepareHomepage();
  console.log('Prepared the practice levels and versioned application assets.');
}
