import { addWeeks, endOfDay, format, isValid, startOfWeek } from "date-fns";
import { logDate } from "./dates.js";
import { NO_EXCLUSIONS, isWeekExcluded } from "./excludedWeeks.js";

// Calendar weeks include gaps and the current partial week in the average.
// Excluded weeks stay in `weeks`, `total` and `best`, but not in `average`. Exclusions are per
// sport: a sport's excluded sessions leave the average, and a week leaves it entirely only when it
// is excluded for every sport in `logs` (a bare Set of week keys excludes weeks for all sports).
export function weeklyDistances(logs, now = new Date(), excluded = NO_EXCLUSIONS) {
  const totals = new Map();
  const averaged = new Map();
  const sports = new Set();
  const today = endOfDay(now);
  for (const log of logs) {
    if (!Number.isFinite(log.distance) || log.distance <= 0) continue;
    const date = logDate(log);
    if (!isValid(date) || date > today) continue;
    const key = format(startOfWeek(date, { weekStartsOn: 1 }), "yyyy-MM-dd");
    totals.set(key, (totals.get(key) || 0) + log.distance);
    sports.add(log.exercise);
    if (!isWeekExcluded(excluded, log.exercise, key)) averaged.set(key, (averaged.get(key) || 0) + log.distance);
  }
  const keys = [...totals.keys()].sort();
  if (!keys.length) return { weeks: [], total: 0, average: 0, best: 0, averagedWeeks: 0 };
  const weeks = [];
  const current = startOfWeek(now, { weekStartsOn: 1 });
  for (let date = logDate({ date: keys[0] }); date <= current; date = addWeeks(date, 1)) {
    const key = format(date, "yyyy-MM-dd");
    const fully = [...sports].every(sport => isWeekExcluded(excluded, sport, key));
    weeks.push({ key, date, total: totals.get(key) || 0, averaged: averaged.get(key) || 0, excluded: fully });
  }
  const total = weeks.reduce((sum, week) => sum + week.total, 0);
  const counted = weeks.filter(week => !week.excluded);
  const countedTotal = counted.reduce((sum, week) => sum + week.averaged, 0);
  return {
    weeks, total,
    average: counted.length ? countedTotal / counted.length : 0,
    averagedWeeks: counted.length,
    best: Math.max(...weeks.map(week => week.total)),
  };
}
