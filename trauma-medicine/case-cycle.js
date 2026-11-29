// Each mode resumes its type rotation and last clinical form across shifts.
// A new shift starts with a fresh memory window and difficulty.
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

const formsKey = mode => 'trauma_medicine_case_forms_v1_' + mode;

export function readCaseForms(mode) {
  try {
    const saved = JSON.parse(localStorage.getItem(formsKey(mode)) || '{}');
    return Object.fromEntries(Object.entries(saved).filter(([id, index]) =>
      known.has(id) && Number.isInteger(index) && index >= 0));
  } catch {
    return {};
  }
}

export function rememberCase(mode, id, formIndex) {
  const previous = readCaseCycle(mode);
  const seen = previous.length === known.size ? [] : previous;
  if (!seen.includes(id)) seen.push(id);
  try {
    localStorage.setItem(key(mode), JSON.stringify(seen));
    if (known.has(id) && Number.isInteger(formIndex)) {
      const lastForms = readCaseForms(mode);
      lastForms[id] = formIndex;
      localStorage.setItem(formsKey(mode), JSON.stringify(lastForms));
    }
  } catch { /* Storage is optional during a shift. */ }
}
