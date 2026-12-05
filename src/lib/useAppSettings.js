import { useState, useCallback } from "react";
import { startOfWeek, format } from "date-fns";
import { useStorageSync } from "@/lib/useStorageSync";
import { readJSON, writeJSON } from "@/lib/storage";
import { cleanSportWeeks, excludedWeekSet, removeExcludedWeek as removeWeek, toggleSportWeek } from "@/lib/excludedWeeks";
import { STORAGE_KEYS } from "@/lib/storageKeys";
import { cleanGoalHistories } from "@/lib/settingsValidation";
import { ownValue, setOwn } from "@/lib/objects";
import { cleanTracking, withSportMetric } from "@/lib/trackingMetrics";

const SETTINGS_KEY = STORAGE_KEYS.appSettings;
const DEFAULTS = {
  // What sessions log: "none" | "distance" | "time" | "reps", plus per-sport overrides.
  trackingMetric: "none",
  sportMetrics: {},
  showSessionHighlights: true,
  sessionHighlightColor: "#3b82f6",
  statsSportFilter: "all",
  weeklyDistanceGoals: {},
  workoutsChartRange: "12w",
  distanceChartRange: "12w",
  // Monday keys (yyyy-MM-dd) of weeks left out of all-time averages. `excludedWeeks` is the
  // older all-sports list; new exclusions are per sport in `sportExcludedWeeks`.
  excludedWeeks: [],
  sportExcludedWeeks: {},
};

function load() {
  const parsed = readJSON(SETTINGS_KEY, null);
  if (!parsed || typeof parsed !== "object") return DEFAULTS;
  // Older settings stored `trackDistance: boolean`; cleanTracking turns it into trackingMetric.
  const { trackDistance: _legacy, ...rest } = parsed;
  return {
    ...DEFAULTS, ...rest,
    ...cleanTracking(parsed),
    weeklyDistanceGoals: cleanGoalHistories(parsed.weeklyDistanceGoals),
    excludedWeeks: [...excludedWeekSet(parsed.excludedWeeks)].sort(),
    sportExcludedWeeks: cleanSportWeeks(parsed.sportExcludedWeeks),
    sessionHighlightColor: /^#[0-9a-f]{6}$/i.test(parsed.sessionHighlightColor) ? parsed.sessionHighlightColor : DEFAULTS.sessionHighlightColor,
    statsSportFilter: typeof parsed.statsSportFilter === "string" ? parsed.statsSportFilter : DEFAULTS.statsSportFilter,
  };
}
function save(d) { writeJSON(SETTINGS_KEY, d); }

const ISO_DAY = /^\d{4}-\d{2}-\d{2}$/;

export function goalForWeek(history, weekDate) {
  if (!history || history.length === 0) return 0;
  const weekKey = format(startOfWeek(weekDate, { weekStartsOn: 1 }), "yyyy-MM-dd");
  const match = history.find(h => ISO_DAY.test(h.effectiveFrom) && h.effectiveFrom <= weekKey);
  return match ? match.value : 0;
}

export function currentGoal(history) {
  return goalForWeek(history, new Date());
}

export function useAppSettings() {
  const [appSettings, setAppSettings] = useState(() => load());
  useStorageSync(SETTINGS_KEY, useCallback(() => setAppSettings(load()), []));

  const updateSetting = useCallback((key, value) => {
    setAppSettings(prev => {
      const next = { ...prev, [key]: typeof value === "function" ? value(prev[key]) : value };
      save(next); return next;
    });
  }, []);

  const setWeeklyGoal = useCallback((sportKey, metres) => {
    setAppSettings(prev => {
      const goals = { ...(prev.weeklyDistanceGoals || {}) };
      const thisWeekKey = format(startOfWeek(new Date(), { weekStartsOn: 1 }), "yyyy-MM-dd");
      const existing = ownValue(goals, sportKey) || [];
      const withoutThisWeek = existing.filter(h => h.effectiveFrom !== thisWeekKey);
      const newValue = metres == null || metres <= 0 ? null : metres;
      const nextHistory = newValue == null
        ? withoutThisWeek
        : [{ value: newValue, effectiveFrom: thisWeekKey }, ...withoutThisWeek]
            .sort((a, b) => b.effectiveFrom.localeCompare(a.effectiveFrom));
      if (nextHistory.length === 0) delete goals[sportKey];
      else setOwn(goals, sportKey, nextHistory);
      const next = { ...prev, weeklyDistanceGoals: goals };
      save(next);
      return next;
    });
  }, []);

  /** Exclude or include one sport's week; `otherSports` keeps an older all-sports exclusion for the rest. */
  const toggleExcludedWeek = useCallback((sport, weekKey, otherSports = []) => {
    setAppSettings(prev => {
      const next = { ...prev, ...toggleSportWeek(prev, sport, weekKey, otherSports) };
      save(next);
      return next;
    });
  }, []);

  /** Include a week again (sport null = the all-sports entry). */
  const removeExcludedWeek = useCallback((sport, weekKey) => {
    setAppSettings(prev => {
      const next = { ...prev, ...removeWeek(prev, sport, weekKey) };
      save(next);
      return next;
    });
  }, []);

  /** Give one sport its own metric, or pass null to make it follow the default again. */
  const setSportMetric = useCallback((sport, metric) => {
    setAppSettings(prev => {
      const next = { ...prev, sportMetrics: withSportMetric(prev.sportMetrics, sport, metric) };
      save(next);
      return next;
    });
  }, []);

  return { appSettings, updateSetting, setWeeklyGoal, toggleExcludedWeek, removeExcludedWeek, setSportMetric };
}
