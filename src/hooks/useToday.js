import { useEffect, useState } from "react";
import { format } from "date-fns";

const todayKey = () => format(new Date(), "yyyy-MM-dd");

/**
 * Today's local date as yyyy-MM-dd. Updates just after midnight and when the
 * tab regains focus, so date-based UI never goes stale in a long-lived PWA.
 */
export function useToday() {
  const [today, setToday] = useState(todayKey);
  useEffect(() => {
    let timer;
    const refresh = () => {
      clearTimeout(timer);
      const now = new Date();
      setToday(todayKey());
      const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      timer = setTimeout(refresh, midnight.getTime() - now.getTime() + 100);
    };
    refresh();
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, []);
  return today;
}
