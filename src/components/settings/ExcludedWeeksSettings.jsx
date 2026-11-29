import { addDays, format, parseISO } from "date-fns";
import { CalendarOff, X } from "lucide-react";

/**
 * Weeks left out of all-time averages. Listed here so a week can be included again
 * even after all of its sessions were removed (then the tracker has no session to open).
 */
export default function ExcludedWeeksSettings({ weeks = [], onRemove }) {
  return (
    <div className="rounded-2xl bg-card border p-6 space-y-4">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/30 flex items-center justify-center shrink-0"><CalendarOff className="w-5 h-5 text-amber-500" aria-hidden="true" /></div>
        <div className="flex-1">
          <h3 className="font-display font-semibold">Excluded Weeks</h3>
          <p className="text-sm text-muted-foreground mt-1">These weeks are left out of all-time averages. They still count in totals, bests, charts, streaks and medals. Exclude a week from a session's Options on the tracker.</p>
        </div>
      </div>
      {weeks.length ? (
        <ul className="flex flex-wrap gap-1.5">
          {[...weeks].sort().reverse().map(key => {
            const monday = parseISO(key);
            const label = `${format(monday, "MMM d")} – ${format(addDays(monday, 6), "MMM d, yyyy")}`;
            return (
              <li key={key} className="flex items-center gap-1 rounded-full bg-muted pl-3 pr-1 py-0.5 text-xs">
                {label}
                <button type="button" onClick={() => onRemove(key)} aria-label={`Include week of ${label} in averages again`}
                  className="h-7 w-7 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-background">
                  <X className="w-3.5 h-3.5" />
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">No weeks excluded.</p>
      )}
    </div>
  );
}
