export const NBACK_DOMAINS = Object.freeze([
  { id: 'airway', phase: 'before', label: 'Airway & Breathing', short: 'Airway' },
  { id: 'triage', phase: 'before', label: 'Disaster Triage & Beds', short: 'Triage' },
  { id: 'hemorrhage', phase: 'inside', label: 'Massive Hemorrhage', short: 'Bleed' },
  { id: 'shock', phase: 'inside', label: 'Shock & Code Telemetry', short: 'Shock' },
  { id: 'neuro-tox', phase: 'inside', label: 'Neuro & Tox Emergency', short: 'Neuro/Tox' },
  { id: 'family-ethics', phase: 'after', label: 'Family Talks & Bioethics', short: 'Ethics' },
  { id: 'autopsy-mm', phase: 'after', label: 'M&M Audit & Autopsy', short: 'Autopsy/M&M' },
]);

export const NBACK_DOMAIN_BY_ID = Object.freeze(
  Object.fromEntries(NBACK_DOMAINS.map((d) => [d.id, d]))
);

