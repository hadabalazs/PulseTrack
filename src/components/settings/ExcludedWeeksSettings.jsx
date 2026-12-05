import { addDays, format, parseISO } from "date-fns";
import { CalendarOff, X } from "lucide-react";
import { listExcludedWeeks } from "@/lib/excludedWeeks";

/**
 * Weeks left out of all-time averages. Listed here so a week can be included again
 * even after all of its sessions were removed (then the tracker has no session to open).
 */
export default function ExcludedWeeksSettings({ settings, onRemove }) {
  const rows = listExcludedWeeks(settings);
  return (
    <div className="rounded-2xl bg-card border p-6 space-y-4">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/30 flex items-center justify-center shrink-0"><CalendarOff className="w-5 h-5 text-amber-500" aria-hidden="true" /></div>
        <div className="flex-1">
          <h3 className="font-display font-semibold">Excluded Weeks</h3>
          <p className="text-sm text-muted-foreground mt-1">Each week is left out of that sport's all-time averages. It still counts in totals, bests, charts, streaks and medals. Exclude a week from a session's Options on the tracker.</p>
        </div>
      </div>
      {rows.length ? (
        <ul className="flex flex-wrap gap-1.5">
          {rows.map(({ sport, week }) => {
            const monday = parseISO(week);
            const label = `${format(monday, "MMM d")} – ${format(addDays(monday, 6), "MMM d, yyyy")}`;
            const who = sport ?? "All sports";
            return (
              <li key={`${sport ?? ""}|${week}`} className="flex items-center gap-1 rounded-full bg-muted pl-3 pr-1 py-0.5 text-xs">
                <span><span className="font-semibold">{who}</span> · {label}</span>
                <button type="button" onClick={() => onRemove(sport, week)} aria-label={`Include week of ${label} in ${sport ? `${sport} ` : ""}averages again`}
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
