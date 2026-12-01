import { useMemo, useState } from "react";
import { addDays, format } from "date-fns";
import { ChevronRight, Trophy } from "lucide-react";
import Modal from "@/components/ui/dialog";
import { distanceRecords, latestRecords, weeklyDistanceRecords } from "@/lib/distanceRecords";
import { logDate } from "@/lib/dates";

const metres = value => `${value.toLocaleString()} m`;
const SHOWN = 5;

function RecordList({ records, best, weekly, label }) {
  return (
    <ol className="space-y-3" aria-label={label}>
      {records.map(record => (
        <li key={record.id} className="space-y-1.5">
          <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
            <span className="text-muted-foreground">{weekly ? `${format(logDate(record), "d MMM yyyy")} – ${format(addDays(logDate(record), 6), "d MMM yyyy")}` : format(logDate(record), "d MMM yyyy")}</span>
            <span className="font-semibold tabular-nums">{metres(record.distance)}</span>
          </div>
          <div className="h-3 rounded-full bg-muted overflow-hidden" aria-hidden="true">
            <div className="h-full rounded-full bg-gradient-to-r from-amber-400 to-amber-500" style={{ width: `${record.distance / best * 100}%` }} />
          </div>
          <p className="text-[10px] text-muted-foreground">{record.previous === 0 ? "First record" : `+${metres(record.improvement)} from previous record`}</p>
        </li>
      ))}
    </ol>
  );
}

export default function RecordHistory({ logs, weekly = false }) {
  const headingId = weekly ? "weekly-record-history-heading" : "record-history-heading";
  const title = weekly ? "Weekly Distance Records" : "Distance Records";
  const [opened, setOpened] = useState(null); // { sport, origin }
  const groups = useMemo(() => {
    const bySport = new Map();
    (weekly ? weeklyDistanceRecords(logs) : distanceRecords(logs)).forEach(record => {
      if (!bySport.has(record.exercise)) bySport.set(record.exercise, []);
      bySport.get(record.exercise).push(record);
    });
    return [...bySport.entries()].sort(([a], [b]) => a.localeCompare(b));
  }, [logs, weekly]);
  // If the open sport loses its records (deleted, filtered out), the dialog simply closes.
  const open = opened ? groups.find(([sport]) => sport === opened.sport) : null;
  const listLabel = sport => `${sport}${weekly ? " weekly" : ""} record distances, oldest first`;

  return (
    <section className="rounded-2xl bg-card border p-6 space-y-5" aria-labelledby={headingId}>
      <div className="space-y-1">
        <h3 id={headingId} className="flex items-center gap-2 font-display font-semibold">
          <Trophy className="w-5 h-5 text-amber-500" />{title}
        </h3>
        <p className="text-xs text-muted-foreground">{weekly ? "Monday–Sunday totals for each sport, including the current week so far." : "All-time personal bests for each sport."} Gold marks a new record; matching it doesn’t count.</p>
      </div>
      {groups.length === 0 && <p className="text-sm text-muted-foreground">Log a distance to set your first record.</p>}
      {groups.map(([sport, records]) => {
        const best = records[records.length - 1].distance;
        const { shown, hidden } = latestRecords(records, SHOWN);
        return (
          <div key={sport} className="space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-1">
              <h4 className="text-sm font-semibold">{sport}</h4>
              <span className="text-xs text-muted-foreground">{records.length} record{records.length !== 1 ? "s" : ""} · Best {metres(best)}</span>
            </div>
            {hidden > 0 && <p className="text-[11px] text-muted-foreground">Latest {SHOWN} of {records.length}</p>}
            <RecordList records={shown} best={best} weekly={weekly} label={hidden > 0 ? `${sport}${weekly ? " weekly" : ""} latest ${SHOWN} record distances, oldest first` : listLabel(sport)} />
            {hidden > 0 && (
              <button type="button" onClick={e => setOpened({ sport, origin: e.currentTarget })}
                className="w-full min-h-10 flex items-center justify-center gap-1 rounded-xl border text-xs font-medium text-primary hover:bg-primary/10 select-none">
                See all {records.length} records<ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        );
      })}
      {open && (
        <Modal open onClose={() => setOpened(null)} returnFocus={opened.origin} title={`${open[0]} · ${title}`}
          description={`${open[1].length} records, oldest first · Best ${metres(open[1][open[1].length - 1].distance)}`}>
          <RecordList records={open[1]} best={open[1][open[1].length - 1].distance} weekly={weekly} label={listLabel(open[0])} />
        </Modal>
      )}
    </section>
  );
}
