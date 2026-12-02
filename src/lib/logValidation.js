import { format, isValid, parseISO } from "date-fns";

const isCount = value => typeof value === "number" && Number.isFinite(value) && value >= 0;
const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;

/** A stored log date is valid when it starts with a real calendar day (YYYY-MM-DD). */
export function isValidLogDate(value) {
  if (typeof value !== "string") return false;
  const day = value.slice(0, 10);
  if (!ISO_DAY.test(day)) return false;
  const parsed = parseISO(day);
  return isValid(parsed) && format(parsed, "yyyy-MM-dd") === day;
}

/** Returns a cleaned log, or null when the entry cannot be shown safely. */
export function sanitizeLog(entry) {
  if (!entry || typeof entry !== "object" || Array.isArray(entry)) return null;
  const exercise = typeof entry.exercise === "string" ? entry.exercise.trim() : "";
  if (!exercise || !isValidLogDate(entry.date)) return null;
  if (typeof entry.id !== "string" && typeof entry.id !== "number") return null;
  const id = String(entry.id);
  if (!id) return null;
  const distance = typeof entry.distance === "number" && Number.isFinite(entry.distance) && entry.distance >= 0 ? entry.distance : null;
  const log = { ...entry, id, exercise, date: entry.date.slice(0, 10), distance };
  // Time (minutes) and reps are optional: keep them only when they are real counts.
  for (const field of ["minutes", "reps"]) if (field in log && !isCount(log[field])) delete log[field];
  // created_date only orders sessions on the same day; keep it a string so sorting can't crash.
  if (typeof log.created_date === "number" && Number.isFinite(log.created_date)) log.created_date = new Date(log.created_date).toISOString();
  else if (typeof log.created_date !== "string") delete log.created_date;
  return log;
}

/** Clean a list of logs, dropping invalid entries and duplicate IDs. */
export function sanitizeLogs(value) {
  if (!Array.isArray(value)) return { logs: [], skipped: 0 };
  const ids = new Set();
  const logs = [];
  for (const entry of value) {
    const log = sanitizeLog(entry);
    if (!log || ids.has(log.id)) continue;
    ids.add(log.id);
    logs.push(log);
  }
  return { logs, skipped: value.length - logs.length };
}

/** Merge backup logs into existing logs, skipping any whose ID is already present. */
export function mergeLogs(existing, incoming) {
  const ids = new Set(existing.map(log => log.id));
  const added = [];
  for (const log of incoming) {
    if (ids.has(log.id)) continue;
    ids.add(log.id);
    added.push(log);
  }
  return { logs: [...existing, ...added], added: added.length, skipped: incoming.length - added.length };
}
