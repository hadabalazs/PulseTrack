import { format, isValid, parseISO, startOfWeek } from "date-fns";
import { logDate } from "./dates.js";
import { isValidLogDate } from "./logValidation.js";
import { ownValue, setOwn } from "./objects.js";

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

/**
 * Weeks left out of averages. `all` holds weeks excluded for every sport (the older,
 * app-wide setting); `bySport` holds weeks excluded for one sport only.
 */
export const NO_EXCLUSIONS = Object.freeze({ all: new Set(), bySport: new Map() });

/** Build exclusions from stored settings: `excludedWeeks` (all sports) and `sportExcludedWeeks`. */
export function exclusionsFrom(settings) {
  const bySport = new Map();
  for (const [sport, weeks] of Object.entries(cleanSportWeeks(settings?.sportExcludedWeeks))) bySport.set(sport, new Set(weeks));
  return { all: excludedWeekSet(settings?.excludedWeeks), bySport };
}

// A bare Set of week keys (older callers and tests) means "excluded for every sport".
const asExclusions = value => (value instanceof Set ? { all: value, bySport: new Map() } : value || NO_EXCLUSIONS);

/** Whether `weekKey` is left out of `sport`'s averages. */
export function isWeekExcluded(excluded, sport, key) {
  const ex = asExclusions(excluded);
  return ex.all.has(key) || !!ex.bySport.get(sport)?.has(key);
}

/** Whether a week is excluded for this sport only (not through the all-sports setting). */
export function isWeekExcludedForSportOnly(excluded, sport, key) {
  return !!asExclusions(excluded).bySport.get(sport)?.has(key);
}

/** Logs that still count towards all-time averages: a log is dropped when its week is excluded for its sport. */
export function logsForAverages(logs, excluded) {
  const ex = asExclusions(excluded);
  if (!ex.all.size && !ex.bySport.size) return logs;
  return logs.filter(log => !isWeekExcluded(ex, log.exercise, logWeekKey(log)));
}

/** Average sessions per active week, ignoring excluded weeks entirely. */
export function averageSessionsPerWeek(logs, excluded = NO_EXCLUSIONS) {
  const counted = logsForAverages(logs, excluded);
  const weeks = new Set(counted.map(logWeekKey).filter(Boolean));
  return weeks.size ? counted.length / weeks.size : 0;
}

/** Stored per-sport weeks, cleaned: { [sport]: sorted Monday keys }, empty lists dropped. */
export function cleanSportWeeks(value) {
  const out = {};
  if (!value || typeof value !== "object" || Array.isArray(value)) return out;
  for (const [sport, weeks] of Object.entries(value)) {
    const set = excludedWeekSet(weeks);
    if (sport.trim() && set.size) setOwn(out, sport, [...set].sort());
  }
  return out;
}

/**
 * Exclude or include one sport's week. Returns the new { excludedWeeks, sportExcludedWeeks }.
 * If the week was excluded for all sports (older setting), including it for this sport keeps
 * it excluded for `otherSports` (the other sports logged that week) one by one.
 */
export function toggleSportWeek({ excludedWeeks, sportExcludedWeeks }, sport, key, otherSports = []) {
  const all = excludedWeekSet(excludedWeeks);
  const bySport = cleanSportWeeks(sportExcludedWeeks);
  const set = new Set(ownValue(bySport, sport) || []);
  if (all.has(key)) {
    all.delete(key);
    for (const other of otherSports) if (other !== sport) setOwn(bySport, other, [...new Set([...(ownValue(bySport, other) || []), key])].sort());
    set.delete(key);
  } else if (set.has(key)) set.delete(key);
  else set.add(key);
  if (set.size) setOwn(bySport, sport, [...set].sort());
  else delete bySport[sport];
  return { excludedWeeks: [...all].sort(), sportExcludedWeeks: bySport };
}

/** Include a week again: for one sport, or with sport null, the all-sports entry. */
export function removeExcludedWeek({ excludedWeeks, sportExcludedWeeks }, sport, key) {
  const bySport = cleanSportWeeks(sportExcludedWeeks);
  if (sport == null) return { excludedWeeks: [...excludedWeekSet(excludedWeeks)].filter(week => week !== key).sort(), sportExcludedWeeks: bySport };
  const rest = (ownValue(bySport, sport) || []).filter(week => week !== key);
  if (rest.length) setOwn(bySport, sport, rest);
  else delete bySport[sport];
  return { excludedWeeks: [...excludedWeekSet(excludedWeeks)].sort(), sportExcludedWeeks: bySport };
}

/** Every excluded week as { sport (null = all sports), week }, newest first, for listing in Settings. */
export function listExcludedWeeks(settings) {
  const ex = exclusionsFrom(settings);
  const rows = [...ex.all].map(week => ({ sport: null, week }));
  for (const [sport, weeks] of ex.bySport) for (const week of weeks) rows.push({ sport, week });
  return rows.sort((a, b) => b.week.localeCompare(a.week) || (a.sport ?? "").localeCompare(b.sport ?? ""));
}
