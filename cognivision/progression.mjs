// Both CogniVision games use the displayed session accuracy for automatic
// memory-distance changes. Derive from the session's original n, never from
// the already-adjusted preference, so replay and reload cannot apply it twice.
export const MIN_N = 1;
export const MAX_N = 5;

export function getSessionProgression(session, { maxN = MAX_N } = {}) {
  const upperN = Number.isInteger(maxN) && maxN >= MIN_N ? maxN : MAX_N;
  const originalN = session?.settings?.n;
  const previousN = Number.isInteger(originalN) ? Math.max(MIN_N, Math.min(upperN, originalN)) : MIN_N;
  const accuracy = session?.score?.accuracy;
  const eligible = Boolean(session?.complete && Array.isArray(session.history)
    && session.history.length === session.settings?.numTrials && session.history.length > 0
    && Number.isFinite(accuracy) && accuracy >= 0 && accuracy <= 100);
  let nextN = previousN;
  let reason = 'incomplete';
  if (eligible) {
    if (accuracy >= 75) {
      nextN = Math.min(upperN, previousN + 1);
      reason = nextN > previousN ? 'up' : 'maximum';
    } else if (accuracy < 35) {
      nextN = Math.max(MIN_N, previousN - 1);
      reason = nextN < previousN ? 'down' : 'minimum';
    } else reason = 'same';
  }
  const title = `Next session: ${nextN}-back`;
  const detail = reason === 'incomplete'
    ? `This session ended early. Your n-back level stays at ${previousN}-back. Finish a full session for automatic adjustment.`
    : reason === 'up'
      ? `You scored ${accuracy}%. Your n-back level automatically moves up from ${previousN}-back to ${nextN}-back.`
      : reason === 'down'
        ? `You scored ${accuracy}%. Your n-back level automatically moves down from ${previousN}-back to ${nextN}-back.`
        : reason === 'minimum'
          ? `You scored ${accuracy}%. Your n-back level stays at 1-back, the lowest memory distance.`
          : reason === 'maximum'
            ? `You scored ${accuracy}%. Your n-back level stays at ${upperN}-back, the highest memory distance currently available.`
            : `You scored ${accuracy}%. Your n-back level stays at ${previousN}-back. Move up at 75% or higher; move down below 35%.`;
  return { previousN, nextN, accuracy, eligible, reason, title, detail };
}
