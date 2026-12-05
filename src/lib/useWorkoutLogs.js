import { useState, useCallback } from "react";
import { useStorageSync } from "@/lib/useStorageSync";
import { readJSON, writeJSON } from "@/lib/storage";
import { sanitizeLogs } from "@/lib/logValidation";
import { STORAGE_KEYS } from "@/lib/storageKeys";

export const LOGS_KEY = STORAGE_KEYS.logs;

/** Load logs, dropping entries that would crash date handling (e.g. from a bad backup). */
export function loadLogs() {
  return sanitizeLogs(readJSON(LOGS_KEY, [])).logs;
}

const newId = () => crypto?.randomUUID?.() || String(Date.now() + Math.random());

export function useWorkoutLogs() {
  const [logs, setLogs] = useState(loadLogs);
  useStorageSync(LOGS_KEY, useCallback(() => setLogs(loadLogs()), []));

  const commit = useCallback((change) => {
    setLogs(prev => {
      const next = change(prev);
      writeJSON(LOGS_KEY, next);
      return next;
    });
  }, []);

  const addLog = useCallback((exercise, date, distance = null) => {
    const newLog = {
      id: newId(), exercise, date,
      distance: distance !== null && distance !== "" ? Number(distance) : null,
      created_date: new Date().toISOString(),
    };
    commit(prev => [...prev, newLog]);
    return newLog.id;
  }, [commit]);

  const updateLog = useCallback((id, fields) => {
    commit(prev => prev.map(l => l.id === id ? { ...l, ...fields } : l));
  }, [commit]);

  const removeLog = useCallback((id) => {
    commit(prev => prev.filter(l => l.id !== id));
  }, [commit]);

  const clearAll = useCallback(() => commit(() => []), [commit]);
  return { logs, addLog, updateLog, removeLog, clearAll };
}
