import { useEffect } from "react";

/** Reload state when another tab changes `key` or clears storage (event.key === null). */
export function useStorageSync(key, reload) {
  useEffect(() => {
    const handler = (e) => { if (e.key === key || e.key === null) reload(); };
    window.addEventListener("storage", handler);
    return () => window.removeEventListener("storage", handler);
  }, [key, reload]);
}
