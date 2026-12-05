import { sanitizeLogs, mergeLogs } from "./logValidation.js";
import { normalizeCustomSports } from "./sports.js";
import { cleanSportWeeks, excludedWeekSet } from "./excludedWeeks.js";
import { ownValue, setOwn } from "./objects.js";
import { cleanCostTracker } from "./settingsValidation.js";
import { STORAGE_KEYS } from "./storageKeys.js";

export const BACKUP_VERSION = 2;

const isObject = value => !!value && typeof value === "object" && !Array.isArray(value);

/**
 * Full backup: workout logs plus every setting.
 * `data` holds the parsed values of each storage section (see STORAGE_KEYS).
 */
export function buildBackup({ logs = [], appSettings = null, costTracker = null, trackerSports = null, customSports = null }, now = new Date()) {
  return {
    app: "PulseTrack",
    version: BACKUP_VERSION,
    exportedAt: now.toISOString(),
    logs,
    settings: { appSettings, costTracker, trackerSports, customSports },
  };
}

/** Keep only settings sections with the expected shape; loaders normalise the details. */
function cleanSettings(settings) {
  if (!isObject(settings)) return null;
  const out = {};
  if (isObject(settings.appSettings)) out.appSettings = settings.appSettings;
  if (isObject(settings.costTracker) && Array.isArray(settings.costTracker.sports)) out.costTracker = cleanCostTracker(settings.costTracker);
  if (Array.isArray(settings.trackerSports)) {
    const rows = settings.trackerSports.filter(s => isObject(s) && typeof s.id === "string" && typeof s.sport === "string" && s.sport);
    if (rows.length) out.trackerSports = rows;
  }
  if (Array.isArray(settings.customSports)) out.customSports = normalizeCustomSports(settings.customSports);
  return Object.keys(out).length ? out : null;
}

/**
 * The crash screen's "Download my data" file from earlier versions: an object of raw
 * localStorage strings keyed by storage key. Turn it into a full backup when it has logs.
 */
function fromRawStorageDump(parsed) {
  if (!isObject(parsed) || !(STORAGE_KEYS.logs in parsed)) return null;
  const sections = {};
  for (const [section, key] of Object.entries(STORAGE_KEYS)) {
    const raw = parsed[key];
    if (typeof raw !== "string") { sections[section] = Array.isArray(raw) || isObject(raw) ? raw : null; continue; }
    try { sections[section] = JSON.parse(raw); } catch { sections[section] = null; }
  }
  if (!Array.isArray(sections.logs)) {
    if (parsed[STORAGE_KEYS.logs] == null) sections.logs = [];
    else throw new Error("The workouts in this file are damaged and can't be restored.");
  }
  return buildBackup(sections);
}

/**
 * Read a backup file's parsed JSON. Accepts the original format (a bare array of
 * logs, logs only) and the full format ({ app, version, logs, settings }).
 * Throws an Error with a user-facing message when the file isn't a backup.
 */
export function parseBackup(parsed) {
  parsed = fromRawStorageDump(parsed) || parsed;
  let rawLogs, settings = null, version = 1;
  if (Array.isArray(parsed)) rawLogs = parsed;
  else if (isObject(parsed) && Array.isArray(parsed.logs)) {
    rawLogs = parsed.logs;
    settings = cleanSettings(parsed.settings);
    version = Number(parsed.version) || 2;
    if (version > BACKUP_VERSION) {
      throw new Error("This backup was made by a newer version of PulseTrack. Update the app (refresh it), then try again.");
    }
  } else {
    throw new Error("This file isn't a PulseTrack backup.");
  }
  const { logs, skipped } = sanitizeLogs(rawLogs);
  if (rawLogs.length > 0 && logs.length === 0) {
    throw new Error("No valid workouts found. Each entry needs an id, a sport name and a YYYY-MM-DD date.");
  }
  return { logs, skipped, settings, version };
}

/**
 * Work out what to store for a restore.
 * - replace: logs are replaced; every settings section in the backup replaces the current one.
 * - merge: logs with new IDs are added; custom sports and excluded weeks are combined;
 *   other settings stay as they are on this device.
 * Returns { writes: { [section]: value }, added, skipped } where sections match STORAGE_KEYS names.
 */
export function planRestore(mode, backup, current) {
  const writes = {};
  const settings = backup.settings || {};
  if (mode === "replace") {
    writes.logs = backup.logs;
    for (const [section, value] of Object.entries(settings)) writes[section] = value;
    return { writes, added: backup.logs.length, skipped: 0 };
  }
  const merged = mergeLogs(current.logs || [], backup.logs);
  writes.logs = merged.logs;
  if (settings.customSports) {
    writes.customSports = normalizeCustomSports([...(current.customSports || []), ...settings.customSports]);
  }
  // Excluded weeks are unioned: the all-sports list and each sport's own list.
  const incomingWeeks = excludedWeekSet(settings.appSettings?.excludedWeeks);
  const incomingBySport = cleanSportWeeks(settings.appSettings?.sportExcludedWeeks);
  if (incomingWeeks.size || Object.keys(incomingBySport).length) {
    const appSettings = isObject(current.appSettings) ? current.appSettings : {};
    const weeks = new Set([...excludedWeekSet(appSettings.excludedWeeks), ...incomingWeeks]);
    const bySport = cleanSportWeeks(appSettings.sportExcludedWeeks);
    for (const [sport, list] of Object.entries(incomingBySport)) setOwn(bySport, sport, [...new Set([...(ownValue(bySport, sport) || []), ...list])].sort());
    writes.appSettings = { ...appSettings, excludedWeeks: [...weeks].sort(), ...(Object.keys(bySport).length ? { sportExcludedWeeks: bySport } : {}) };
  }
  return { writes, added: merged.added, skipped: merged.skipped };
}

/**
 * Store every planned write, all or nothing. `keys` maps section names to storage keys
 * (STORAGE_KEYS). If any write fails (storage full, blocked), every key is put back the
 * way it was, so a failed restore never leaves new workouts with old settings.
 * Returns true when everything was saved.
 */
export function applyWrites(writes, keys, storage) {
  const sections = Object.keys(writes);
  const previous = new Map();
  try {
    for (const section of sections) previous.set(section, storage.getItem(keys[section]));
    for (const section of sections) storage.setItem(keys[section], JSON.stringify(writes[section]));
    return true;
  } catch {
    for (const [section, raw] of previous) {
      try {
        if (raw === null) storage.removeItem(keys[section]);
        else storage.setItem(keys[section], raw);
      } catch { /* best effort: the old value was already there, so this rarely fails */ }
    }
    return false;
  }
}
