import { useMemo, useState, useCallback } from "react";
import { Plus, MoveHorizontal, Eye } from "lucide-react";
import { useWorkoutLogs } from "@/lib/useWorkoutLogs";
import { useTrackerSports } from "@/lib/useTrackerSports";
import { useAppSettings } from "@/lib/useAppSettings";
import { useSelectedWeek } from "@/lib/selectedWeekStore";
import { enrichLogs } from "@/lib/dates";
import { useIsMobile } from "@/hooks/use-mobile";
import WeekNavigator from "@/components/tracker/WeekNavigator";
import SwipeableWeek from "@/components/tracker/SwipeableWeek";
import SportTrackerRow from "@/components/tracker/SportTrackerRow";
import CostTracker from "@/components/tracker/CostTracker";
import { useSports } from "@/lib/useSports";
import { useMedals } from '@/lib/useMedals';
import SessionDialog from '@/components/tracker/SessionDialog';
import MedalFlow from '@/components/medals/MedalFlow';
import { metricFor } from "@/lib/trackingMetrics";
import { exclusionsFrom } from '@/lib/excludedWeeks';
import { hiddenTrackerSports, visibleTrackerSports } from "@/lib/trackerSports";
import { toast } from "@/components/ui/use-toast";

export default function WeeklyTracker() {
  const { sports } = useSports();
  const [currentWeekStart, setCurrentWeekStart] = useSelectedWeek();
  const { logs: rawLogs, addLog, updateLog, removeLog } = useWorkoutLogs();
  const { trackerSports, addTrackerSport, removeTrackerSport, updateTrackerSport, setTrackerSportHidden, setTrackerSportCollapsed } = useTrackerSports();
  const visible = visibleTrackerSports(trackerSports);
  const hidden = hiddenTrackerSports(trackerSports);
  const { appSettings, toggleExcludedWeek } = useAppSettings();
  const excludedWeeks = useMemo(() => exclusionsFrom(appSettings), [appSettings]);
  const isMobile = useIsMobile();
  const [sessionTarget, setSessionTarget] = useState(null);
  const [medalTarget, setMedalTarget] = useState(null);
  const closeSession = useCallback(() => setSessionTarget(null), []);
  const closeMedals = useCallback(() => setMedalTarget(null), []);
  const medals = useMedals(rawLogs);

  const logs = useMemo(() => enrichLogs(rawLogs), [rawLogs]);

  const handleRemove = useCallback((id) => {
    const row = trackerSports.find(s => s.id === id);
    removeTrackerSport(id);
    if (!row) return;
    const note = toast({ title: `${row.sport} removed from the tracker`, description: "Its sessions stay in your history, stats and medals. Add the sport again to see them here." });
    setTimeout(note.dismiss, 5000);
  }, [trackerSports, removeTrackerSport]);
  const handleHide = useCallback((id) => setTrackerSportHidden(id, true), [setTrackerSportHidden]);

  const handleAddSport = () => {
    const used = new Set(trackerSports.map(s => s.sport));
    addTrackerSport(sports.find(e => !used.has(e)) || sports[0]);
  };

  return (
    <div className="space-y-4">
      <WeekNavigator currentWeekStart={currentWeekStart} onWeekChange={setCurrentWeekStart} />

      <SwipeableWeek currentWeekStart={currentWeekStart} onWeekChange={setCurrentWeekStart} disabled={!!sessionTarget || !!medalTarget}>
        {({ dragX, phase }) => (
          <div className="space-y-4">
            {visible.map((ts, idx) => (
              <SportTrackerRow
                key={ts.id}
                trackerSport={ts}
                logs={logs}
                addLog={addLog}
                removeLog={removeLog}
                updateLog={updateLog}
                currentWeekStart={currentWeekStart}
                onSportChange={updateTrackerSport}
                onRemove={handleRemove}
                canRemove={visible.length > 1}
                onHide={visible.length > 1 ? handleHide : undefined}
                collapsed={!!ts.collapsed}
                onToggleCollapsed={setTrackerSportCollapsed}
                isPrimary={idx === 0}
                metric={metricFor(appSettings, ts.sport)}
                showSessionHighlights={appSettings.showSessionHighlights}
                sessionHighlightColor={appSettings.sessionHighlightColor}
                onSessionIntent={setSessionTarget}
                medals={medals}
                excludedWeeks={excludedWeeks}
                onOpenMedals={setMedalTarget}
                dragX={dragX}
                phase={phase}
              />
            ))}
          </div>
        )}
      </SwipeableWeek>

      {isMobile && (
        <div className="flex items-center justify-center gap-1.5 text-[11px] text-muted-foreground">
          <MoveHorizontal className="w-3.5 h-3.5" />
          <span>Swipe left or right to change week</span>
        </div>
      )}

      {hidden.length > 0 && (
        <div className="rounded-2xl border bg-card px-4 py-3 space-y-2">
          <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">Hidden sports</p>
          <div className="flex flex-wrap gap-2">
            {hidden.map(ts => (
              <button key={ts.id} type="button" onClick={() => setTrackerSportHidden(ts.id, false)} aria-label={`Show ${ts.sport} on the tracker`}
                className="inline-flex items-center gap-1.5 min-h-9 px-3 rounded-xl border bg-background text-sm font-medium text-muted-foreground hover:text-foreground hover:border-primary/30 transition-colors select-none">
                <Eye className="w-3.5 h-3.5" />{ts.sport}
              </button>
            ))}
          </div>
          <p className="text-[11px] text-muted-foreground">Tap a sport to show it again. Hidden sports still count in stats and medals.</p>
        </div>
      )}

      <button type="button" onClick={handleAddSport} className="w-full flex items-center justify-center gap-2 py-3 rounded-2xl border border-dashed text-sm font-medium text-muted-foreground hover:text-foreground hover:border-primary/40 transition-colors select-none">
        <Plus className="w-4 h-4" />Add sport
      </button>

      <CostTracker logs={logs} />
      <SessionDialog target={sessionTarget} logs={rawLogs} onClose={closeSession} onOptions={setSessionTarget} updateLog={updateLog} removeLog={removeLog} addLog={addLog} tracking={appSettings} excludedWeeks={excludedWeeks} onToggleExcludedWeek={toggleExcludedWeek} />
      {medalTarget && <MedalFlow target={medalTarget} awards={medals} onClose={closeMedals} />}
    </div>
  );
}
