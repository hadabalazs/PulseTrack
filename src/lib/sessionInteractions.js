export function hasEnteredDistance(log, draft) {
  const value = draft === undefined ? log?.distance : draft;
  return value !== null && value !== undefined && String(value).trim() !== '' && Number.isFinite(Number(value));
}

/**
 * What a tap on a tracker day does: add a session to an empty day, remove a single
 * session without a logged value, confirm before removing one with distance, time or reps, and open the
 * session options when the day has several sessions for the sport.
 */
export function sessionTapIntent(log, draft, count = log ? 1 : 0) {
  if (!log) return 'add';
  if (count > 1) return 'options';
  const otherValue = ['minutes', 'reps'].some(field => hasEnteredDistance({ distance: log[field] }));
  return hasEnteredDistance(log, draft) || otherValue ? 'confirm' : 'remove';
}

/** Sessions for one sport on one day, oldest first, so "Session 1" stays stable. */
export function sessionsForDay(logs, exercise, dateKey) {
  return logs
    .filter(log => log.exercise === exercise && typeof log.date === 'string' && log.date.slice(0, 10) === dateKey)
    .sort((a, b) => (a.created_date || '').localeCompare(b.created_date || '') || String(a.id).localeCompare(String(b.id)));
}

export const SESSION_HOLD_MS = 500;
export const SESSION_MOVE_PX = 8;
