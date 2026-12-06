import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { appendFileSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, extname, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

export const SOURCE_REPOSITORY = 'dream-unity/Emergent-mathematics';
export const SITE_REPOSITORY = 'dream-unity/Philosophy-of-intelligence';
export const DESTINATION = 'emergentmathematics';
export const MANIFEST = '.github/emergent-mathematics-source.json';
const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const commitPattern = /^[a-f0-9]{40}$/;
const allowedExtensions = new Set(['.html', '.css', '.js', '.mjs', '.svg', '.png', '.jpg', '.jpeg', '.webp', '.avif', '.gif', '.ico', '.json', '.csv', '.md', '.txt', '.woff', '.woff2', '.mp3', '.ogg', '.wav', '.mp4', '.webm']);
const hash = bytes => createHash('sha256').update(bytes).digest('hex');

function assertCommit(commit) {
  if (!commitPattern.test(commit || '')) throw new Error('An exact 40-character upstream commit SHA is required.');
}

// The publisher treats the imported release as data. It never runs source
// repository code and validates every path before replacing this one route.
export function readStaticRelease(directory) {
  const root = resolve(directory);
  const rootStat = lstatSync(root);
  if (!rootStat.isDirectory() || rootStat.isSymbolicLink()) throw new Error('Release must be a regular directory.');
  const files = new Map();
  let totalBytes = 0;
  function visit(current) {
    for (const name of readdirSync(current).sort()) {
      if (!/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(name) || name === 'CNAME') throw new Error(`Disallowed release path: ${name}`);
      const absolute = join(current, name);
      const path = relative(root, absolute).split(sep).join('/');
      const stat = lstatSync(absolute);
      if (stat.isSymbolicLink()) throw new Error(`Release contains a symlink: ${path}`);
      if (stat.isDirectory()) visit(absolute);
      else if (stat.isFile()) {
        if (!allowedExtensions.has(extname(name).toLowerCase())) throw new Error(`Disallowed release file: ${path}`);
        if (stat.size > 8 * 1024 * 1024 || (totalBytes += stat.size) > 32 * 1024 * 1024 || files.size >= 1000) throw new Error('Release exceeds the static import limits.');
        files.set(path, readFileSync(absolute));
      } else throw new Error(`Release contains a special file: ${path}`);
    }
  }
  visit(root);
  if (!files.has('index.html') || !files.has('icon.svg')) throw new Error('Release is missing index.html or icon.svg.');
  const html = files.get('index.html').toString('utf8');
  if (!/<meta\b[^>]*name="robots"[^>]*content="noindex, nofollow"/i.test(html)) throw new Error('The game must retain its noindex, nofollow metadata.');
  const base = new URL(`https://www.philosophyofintelligence.life/${DESTINATION}/`);
  let scriptCount = 0;
  for (const tag of html.matchAll(/<(?:script|link|img|source|audio|video)\b[^>]*>/gi)) {
    for (const attribute of tag[0].matchAll(/\b(?:src|href|poster)="([^"]+)"/g)) {
      const reference = attribute[1];
      if (/^(?:data:|#)/i.test(reference)) continue;
      const url = new URL(reference, base);
      if (url.origin !== base.origin || !url.pathname.startsWith(base.pathname)) throw new Error(`Page asset escapes the game route: ${reference}`);
      const path = decodeURIComponent(url.pathname.slice(base.pathname.length));
      if (!files.has(path)) throw new Error(`Missing game asset: ${reference}`);
      if (/^<script/i.test(tag[0])) scriptCount += 1;
    }
  }
  if (!scriptCount) throw new Error('Release contains no application script.');
  return files;
}

export function releaseManifest(commit, files) {
  assertCommit(commit);
  return {
    repository: SOURCE_REPOSITORY,
    branch: 'main',
    commit,
    sourceDirectory: 'emergent-mathematics',
    destinationDirectory: DESTINATION,
    files: Object.fromEntries([...files].map(([path, bytes]) => [path, hash(bytes)]))
  };
}

export function needsImport(root, commit) {
  assertCommit(commit);
  try {
    const manifest = JSON.parse(readFileSync(join(root, MANIFEST), 'utf8'));
    if (manifest.repository !== SOURCE_REPOSITORY || manifest.commit !== commit) return true;
    const files = readStaticRelease(join(root, DESTINATION));
    return JSON.stringify(releaseManifest(commit, files)) !== JSON.stringify(manifest);
  } catch {
    return true;
  }
}

export function syncRelease(source, commit, root = projectRoot) {
  assertCommit(commit);
  root = resolve(root);
  source = resolve(source);
  const target = join(root, DESTINATION);
  if (source === target || source.startsWith(target + sep) || target.startsWith(source + sep)) throw new Error('Source and destination must be separate directories.');
  if (existsSync(target) && (!lstatSync(target).isDirectory() || lstatSync(target).isSymbolicLink())) throw new Error('Managed destination is not a regular directory.');
  const files = readStaticRelease(source);
  const manifest = releaseManifest(commit, files);
  mkdirSync(join(root, '.github'), { recursive: true });
  const temporary = mkdtempSync(join(root, '.emergent-sync-'));
  const staged = join(temporary, 'release');
  const previous = join(temporary, 'previous');
  mkdirSync(staged);
  try {
    for (const [path, bytes] of files) {
      mkdirSync(dirname(join(staged, path)), { recursive: true });
      writeFileSync(join(staged, path), bytes);
    }
    if (existsSync(target)) renameSync(target, previous);
    try { renameSync(staged, target); }
    catch (error) {
      if (existsSync(previous)) renameSync(previous, target);
      throw error;
    }
    writeFileSync(join(root, MANIFEST), JSON.stringify(manifest, null, 2) + '\n');
  } finally {
    rmSync(temporary, { recursive: true, force: true });
  }
  return manifest;
}

// Check publication even when source is unchanged: an earlier import commit
// may have succeeded while its Pages request failed. An older active build
// must not suppress the new revision; GitHub queues the new request for us.
export function shouldRequestPagesBuild(build, head) {
  assertCommit(head);
  return !(build?.commit === head && ['built', 'queued', 'building'].includes(build.status));
}

export async function ensurePagesBuild(head, token, fetcher = fetch) {
  assertCommit(head);
  if (!token) throw new Error('The publish job needs its repository-scoped GitHub token.');
  const endpoint = `https://api.github.com/repos/${SITE_REPOSITORY}/pages/builds`;
  const headers = { Accept: 'application/vnd.github+json', Authorization: `Bearer ${token}`, 'X-GitHub-Api-Version': '2022-11-28' };
  const latest = await fetcher(endpoint + '/latest', { headers });
  let build = null;
  if (latest.ok) build = await latest.json();
  else if (latest.status !== 404) throw new Error(`Cannot inspect Pages build (HTTP ${latest.status}).`);
  if (!shouldRequestPagesBuild(build, head)) return { requested: false, status: build.status, commit: build.commit };
  const response = await fetcher(endpoint, { method: 'POST', headers });
  if (!response.ok) throw new Error(`Cannot request Pages build (HTTP ${response.status}); the next sync run will retry.`);
  return { requested: true, ...(await response.json()) };
}

async function main() {
  const [command, argument, commit] = process.argv.slice(2);
  if (command === 'detect') {
    const output = execFileSync('git', ['ls-remote', '--exit-code', `https://github.com/${SOURCE_REPOSITORY}.git`, 'refs/heads/main'], { encoding: 'utf8', env: { ...process.env, GIT_TERMINAL_PROMPT: '0' } }).trim();
    const match = /^([a-f0-9]{40})\s+refs\/heads\/main$/.exec(output);
    if (!match) throw new Error('Could not resolve the upstream main branch to one commit.');
    const sha = match[1];
    const text = `sha=${sha}\nchanged=${needsImport(projectRoot, sha)}\n`;
    if (!process.env.GITHUB_OUTPUT) throw new Error('GITHUB_OUTPUT is not set.');
    appendFileSync(process.env.GITHUB_OUTPUT, text);
    console.log(text.trim());
  } else if (command === 'validate') {
    if (!argument) throw new Error('Supply a static release directory.');
    console.log(`Validated ${readStaticRelease(argument).size} static game files.`);
  } else if (command === 'sync') {
    if (!argument) throw new Error('Supply a static release directory.');
    const manifest = syncRelease(argument, commit);
    console.log(`Imported ${Object.keys(manifest.files).length} files from ${SOURCE_REPOSITORY}@${commit}.`);
  } else if (command === 'pages') {
    if (process.env.GITHUB_REPOSITORY !== SITE_REPOSITORY) throw new Error('Pages publication is restricted to the existing website repository.');
    const head = execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
    console.log(JSON.stringify(await ensurePagesBuild(head, process.env.GH_TOKEN)));
  } else throw new Error('Usage: sync-emergent-mathematics.mjs detect | validate <release-directory> | sync <release-directory> <commit> | pages');
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch(error => { console.error(error.message); process.exitCode = 1; });
}
