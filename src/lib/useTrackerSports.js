import { useState, useCallback } from "react";
import { useStorageSync } from "@/lib/useStorageSync";
import { readJSON, writeJSON } from "@/lib/storage";
import { STORAGE_KEYS } from "@/lib/storageKeys";
import { cleanTrackerSports, removeTrackerRow, setTrackerFlag } from "@/lib/trackerSports";

const KEY = STORAGE_KEYS.trackerSports;
const DEFAULT = [{ id: "primary", sport: "Swimming" }];

function load() {
  return cleanTrackerSports(readJSON(KEY, DEFAULT), DEFAULT);
}

// Tracker rows only. Removing or hiding a row leaves its logged sessions untouched.
export function useTrackerSports() {
  const [trackerSports, setTrackerSports] = useState(load);
  useStorageSync(KEY, useCallback(() => setTrackerSports(load()), []));
  const commit = useCallback((change) => {
    setTrackerSports(prev => { const next = change(prev); if (next !== prev) writeJSON(KEY, next); return next; });
  }, []);
  const addTrackerSport = useCallback((sport) => commit(prev => [...prev, { id: crypto?.randomUUID?.() || String(Date.now()), sport }]), [commit]);
  const removeTrackerSport = useCallback((id) => commit(prev => removeTrackerRow(prev, id)), [commit]);
  const updateTrackerSport = useCallback((id, sport) => commit(prev => prev.map(s => s.id === id ? { ...s, sport } : s)), [commit]);
  const setTrackerSportHidden = useCallback((id, hidden) => commit(prev => setTrackerFlag(prev, id, "hidden", hidden)), [commit]);
  const setTrackerSportCollapsed = useCallback((id, collapsed) => commit(prev => setTrackerFlag(prev, id, "collapsed", collapsed)), [commit]);
  return { trackerSports, addTrackerSport, removeTrackerSport, updateTrackerSport, setTrackerSportHidden, setTrackerSportCollapsed };
}
