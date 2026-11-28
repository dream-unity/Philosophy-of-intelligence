// A 20-case shift is one part of a full rotation. Only the type rotation carries
// across shifts. Each shift starts with its own memory window and difficulty.
import { REASONING_TYPE_LIST } from './reasoning-types.js';

const known = new Set(REASONING_TYPE_LIST.map(r => r.id));
const key = mode => 'trauma_medicine_case_cycle_v1_' + mode;

export function readCaseCycle(mode) {
  try {
    const ids = JSON.parse(localStorage.getItem(key(mode)) || '[]');
    if (!Array.isArray(ids)) return [];
    return [...new Set(ids.filter(id => known.has(id)))];
  } catch {
    return [];
  }
}

export function rememberCase(mode, id) {
  const previous = readCaseCycle(mode);
  const seen = previous.length === known.size ? [] : previous;
  if (!seen.includes(id)) seen.push(id);
  try {
    localStorage.setItem(key(mode), JSON.stringify(seen));
  } catch { /* Storage is optional during a shift. */ }
}
