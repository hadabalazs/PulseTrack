import { format, isValid, parseISO, startOfWeek } from "date-fns";
import { logDate } from "./dates.js";
import { isValidLogDate } from "./logValidation.js";

/** Monday (yyyy-MM-dd) of the Monday–Sunday week containing `date`. */
export function weekKey(date) {
  return format(startOfWeek(date, { weekStartsOn: 1 }), "yyyy-MM-dd");
}

/** Week key for a log, or null when its date is invalid. */
export function logWeekKey(log) {
  const date = logDate(log);
  return isValid(date) ? weekKey(date) : null;
}

/**
 * Normalise the stored list of excluded week keys into a Set of Monday keys.
 * Entries that aren't real calendar days are dropped; any other day becomes its week's Monday.
 */
export function excludedWeekSet(value) {
  if (!Array.isArray(value)) return new Set();
  return new Set(value.filter(isValidLogDate).map(key => weekKey(parseISO(key.slice(0, 10)))));
}

/** Logs that still count towards all-time averages. */
export function logsForAverages(logs, excluded) {
  if (!excluded?.size) return logs;
  return logs.filter(log => !excluded.has(logWeekKey(log)));
}

/** Average sessions per active week, ignoring excluded weeks entirely. */
export function averageSessionsPerWeek(logs, excluded = new Set()) {
  const counted = logsForAverages(logs, excluded);
  const weeks = new Set(counted.map(logWeekKey).filter(Boolean));
  return weeks.size ? counted.length / weeks.size : 0;
}

/** Add or remove a week key, returning a new sorted array for storage. */
export function toggleWeek(list, key) {
  const set = excludedWeekSet(list);
  if (set.has(key)) set.delete(key);
  else set.add(key);
  return [...set].sort();
}
