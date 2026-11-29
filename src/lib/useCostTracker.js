import { useState, useCallback } from "react";
import { addYears, format } from "date-fns";
import { useStorageSync } from "@/lib/useStorageSync";
import { readJSON, writeJSON } from "@/lib/storage";
import { STORAGE_KEYS } from "@/lib/storageKeys";

const COST_KEY = STORAGE_KEYS.costTracker;
const DEFAULT_SETTINGS = { view: "merged", sports: [], open: false };

function load() {
  const value = readJSON(COST_KEY, null);
  if (!value || typeof value !== "object") return DEFAULT_SETTINGS;
  return { ...DEFAULT_SETTINGS, ...value, sports: Array.isArray(value.sports) ? value.sports : [] };
}
function save(d) { writeJSON(COST_KEY, d); }

/** Local-calendar dates for a new one-year subscription period starting today. */
export function freshPeriod(now = new Date()) {
  return { startDate: format(now, "yyyy-MM-dd"), endDate: format(addYears(now, 1), "yyyy-MM-dd") };
}

function freshEntry(sport, startDate, endDate) {
  return {
    id: crypto?.randomUUID?.() || String(Date.now() + Math.random()),
    sport, sessionCost: "", yearlyCost: "", startDate, endDate, history: [],
  };
}

export function useCostTracker() {
  const [settings, setSettings] = useState(() => load());
  useStorageSync(COST_KEY, useCallback(() => setSettings(load()), []));

  const update = useCallback((updater) => {
    setSettings(prev => {
      const next = typeof updater === "function" ? updater(prev) : { ...prev, ...updater };
      save(next);
      return next;
    });
  }, []);

  const addSport = useCallback((sport) => {
    const { startDate, endDate } = freshPeriod();
    update(prev => ({ ...prev, sports: [...prev.sports, freshEntry(sport, startDate, endDate)] }));
  }, [update]);

  const removeSport = useCallback((id) => {
    update(prev => ({ ...prev, sports: prev.sports.filter(s => s.id !== id) }));
  }, [update]);

  const updateSport = useCallback((id, fields) => {
    update(prev => ({ ...prev, sports: prev.sports.map(s => s.id === id ? { ...s, ...fields, history: s.history || [] } : s) }));
  }, [update]);

  const setView = useCallback((view) => { update(prev => ({ ...prev, view })); }, [update]);
  const setOpen = useCallback((open) => { update(prev => ({ ...prev, open: typeof open === "function" ? open(prev.open) : open })); }, [update]);

  const archiveAndRenew = useCallback((id, snapshot, nextDates) => {
    update(prev => ({
      ...prev,
      sports: prev.sports.map(s => {
        if (s.id !== id) return s;
        const archived = {
          archivedId: crypto?.randomUUID?.() || String(Date.now() + Math.random()),
          sport: s.sport, sessionCost: s.sessionCost, yearlyCost: s.yearlyCost,
          startDate: s.startDate, endDate: s.endDate,
          archivedAt: new Date().toISOString(),
          ...snapshot,
        };
        return {
          ...s, sessionCost: "", yearlyCost: "",
          startDate: nextDates.startDate, endDate: nextDates.endDate,
          history: [archived, ...(s.history || [])],
        };
      }),
    }));
  }, [update]);

  const deleteHistoryEntry = useCallback((sportId, archivedId) => {
    update(prev => ({
      ...prev,
      sports: prev.sports.map(s =>
        s.id === sportId ? { ...s, history: (s.history || []).filter(h => h.archivedId !== archivedId) } : s
      ),
    }));
  }, [update]);

  return { settings, addSport, removeSport, updateSport, setView, setOpen, archiveAndRenew, deleteHistoryEntry };
}
