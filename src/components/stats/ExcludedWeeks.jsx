import { addDays, format, parseISO } from "date-fns";
import { CalendarOff, X } from "lucide-react";

/**
 * Weeks left out of all-time averages. Listed here so a week can be included again
 * even after all of its sessions were removed (then the tracker has no session to open).
 */
export default function ExcludedWeeks({ weeks = [], onRemove }) {
  if (!weeks.length) return null;
  return (
    <section className="rounded-2xl border bg-card px-4 py-3 space-y-2" aria-labelledby="excluded-weeks-heading">
      <h3 id="excluded-weeks-heading" className="flex items-center gap-2 text-xs font-semibold text-muted-foreground">
        <CalendarOff className="w-3.5 h-3.5" aria-hidden="true" />
        Excluded from all-time averages · still counted in totals, bests and charts
      </h3>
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
    </section>
  );
}
