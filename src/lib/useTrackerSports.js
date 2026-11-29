import { useState, useCallback } from "react";
import { useStorageSync } from "@/lib/useStorageSync";
import { readJSON, writeJSON } from "@/lib/storage";
import { STORAGE_KEYS } from "@/lib/storageKeys";

const KEY = STORAGE_KEYS.trackerSports;
const DEFAULT = [{ id: "primary", sport: "Swimming" }];

function load() {
  const value = readJSON(KEY, DEFAULT);
  const valid = Array.isArray(value) ? value.filter(s => s && typeof s.id === "string" && typeof s.sport === "string" && s.sport) : [];
  return valid.length ? valid : DEFAULT;
}

export function useTrackerSports() {
  const [trackerSports, setTrackerSports] = useState(load);
  useStorageSync(KEY, useCallback(() => setTrackerSports(load()), []));
  const commit = useCallback((change) => {
    setTrackerSports(prev => { const next = change(prev); if (next !== prev) writeJSON(KEY, next); return next; });
  }, []);
  const addTrackerSport = useCallback((sport) => commit(prev => [...prev, { id: crypto?.randomUUID?.() || String(Date.now()), sport }]), [commit]);
  const removeTrackerSport = useCallback((id) => commit(prev => prev.length <= 1 ? prev : prev.filter(s => s.id !== id)), [commit]);
  const updateTrackerSport = useCallback((id, sport) => commit(prev => prev.map(s => s.id === id ? { ...s, sport } : s)), [commit]);
  return { trackerSports, addTrackerSport, removeTrackerSport, updateTrackerSport };
}
