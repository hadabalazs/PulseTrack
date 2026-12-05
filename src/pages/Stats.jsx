import { useState, useMemo, useRef } from "react";
import { useWorkoutLogs } from "@/lib/useWorkoutLogs";
import { useAppSettings } from "@/lib/useAppSettings";
import { enrichLogs } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { BarChart3, TrendingUp, Layers, Calendar, Settings, History, X } from "lucide-react";
import { Link } from "react-router-dom";
import StatsCards from "@/components/stats/StatsCards";
import WorkoutChart from "@/components/stats/WorkoutChart";
import ExerciseBreakdown from "@/components/stats/ExerciseBreakdown";
import MonthlyCalendar from "@/components/stats/MonthlyCalendar";
import RecordHistory from "@/components/stats/RecordHistory";
import DistanceStats from "@/components/stats/DistanceStats";
import SportFilter from "@/components/stats/SportFilter";
import WeeklyGoalCard from "@/components/stats/WeeklyGoalCard";
import RangeSelector from "@/components/stats/RangeSelector";
import LifetimeStatsPanel from "@/components/tracker/LifetimeStatsPanel";
import { useCostTracker } from "@/lib/useCostTracker";
import { scopeForSport } from '@/lib/medals/catalog';
import { useMedals } from '@/lib/useMedals';
import MedalCollection from '@/components/medals/MedalCollection';
import MedalFlow from '@/components/medals/MedalFlow';
import { exclusionsFrom } from '@/lib/excludedWeeks';
import { tracksDistance } from "@/lib/trackingMetrics";
import { ownValue } from "@/lib/objects";
import { selectedSports as chosenSports, toggleSportFilter } from "@/lib/sportFilter";

const chartTypes = [
  { key: "bar", label: "Bar", icon: BarChart3 },
  { key: "line", label: "Line", icon: TrendingUp },
  { key: "area", label: "Area", icon: Layers },
];

export default function Stats() {
  const [chartType, setChartType] = useState("bar");
  const [view, setView] = useState("chart");
  const [lifetimeCostOpen, setLifetimeCostOpen] = useState(false);
  const { logs: rawLogs } = useWorkoutLogs();
  const [medalTarget, setMedalTarget] = useState(null);
  const filterRef = useRef(null);
  const medals = useMedals(rawLogs);
  const { appSettings, updateSetting, setWeeklyGoal } = useAppSettings();
  const { settings: costSettings } = useCostTracker();

  const logs = useMemo(() => enrichLogs(rawLogs), [rawLogs]);
  const excludedWeeks = useMemo(() => exclusionsFrom(appSettings), [appSettings]);
  const hasArchivedHistory = costSettings.sports.some(s => (s.history || []).length > 0);

  const allSports = useMemo(() => Array.from(new Set(logs.map(l => l.exercise))).sort(), [logs]);

  const selected = useMemo(() => chosenSports(appSettings.statsSportFilter, allSports), [appSettings.statsSportFilter, allSports]);
  const isFiltered = selected.length > 0;
  // One sport gets its own goal, best session and medals; several sports are combined.
  const singleSport = selected.length === 1 ? selected[0] : null;

  const filteredLogs = useMemo(() => {
    if (!isFiltered) return logs;
    const set = new Set(selected);
    return logs.filter(l => set.has(l.exercise));
  }, [logs, selected, isFiltered]);

  const medalAwards = useMemo(() => {
    if (selected.length < 2) return medals;
    const scopes = new Set(selected.map(scopeForSport));
    return medals.filter(a => scopes.has(a.scopeKey));
  }, [medals, selected]);
  const medalScope = singleSport ? scopeForSport(singleSport) : isFiltered ? '' : 'all';

  const showDistance = isFiltered ? selected.some(s => tracksDistance(appSettings, s)) : tracksDistance(appSettings);
  const goalKey = singleSport || "all";
  const goalHistory = ownValue(appSettings.weeklyDistanceGoals, goalKey) || [];

  return (
    <div className="space-y-6">
      <div>
      <div className="flex items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-bold tracking-tight shrink-0">Statistics</h1>
        <div ref={filterRef} className="flex items-center gap-1.5 min-w-0">
          <SportFilter sports={allSports} selected={selected}
            onToggle={(sport) => updateSetting("statsSportFilter", prev => toggleSportFilter(prev, sport, allSports))}
            onAll={() => updateSetting("statsSportFilter", "all")} />
          {isFiltered && (
            <button type="button" onClick={() => {
              updateSetting("statsSportFilter", "all");
              // This button disappears; keep keyboard focus on the filter.
              requestAnimationFrame(() => filterRef.current?.querySelector("button")?.focus());
            }} aria-label="Clear filter" title="Clear filter"
              className="h-9 w-9 shrink-0 rounded-xl border bg-card flex items-center justify-center text-muted-foreground hover:text-foreground hover:border-primary/30 select-none"><X className="w-4 h-4" /></button>
          )}
        </div>
      </div>
      <p className="text-sm text-muted-foreground mt-1 truncate">
        {singleSport ? `Showing ${singleSport} only` : isFiltered ? `Showing ${selected.join(", ")}` : "Your workout history at a glance"}
      </p>
      </div>

      <StatsCards logs={filteredLogs} excludedWeeks={excludedWeeks} sport={singleSport} tracking={appSettings} />
      <MedalCollection awards={medalAwards} scope={medalScope} onOpen={setMedalTarget} />
      {medalTarget && <MedalFlow target={medalTarget} awards={medals} onClose={() => setMedalTarget(null)} />}

      <div className="rounded-2xl bg-card border p-6 space-y-5">
        <div className="flex items-center justify-between">
          <h3 className="font-display font-semibold">{view === "chart" ? "Workouts per Week" : "Monthly Calendar"}</h3>
          <div className="flex items-center gap-1 bg-muted rounded-xl p-1">
            <button onClick={() => setView("chart")} className={cn("flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all select-none", view === "chart" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}>Chart</button>
            <button onClick={() => setView("calendar")} className={cn("flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all select-none", view === "calendar" ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}><Calendar className="w-3.5 h-3.5" />Month</button>
          </div>
        </div>
        {view === "chart" ? (
          <>
            <div className="flex items-center gap-1 bg-muted rounded-xl p-1 w-fit">
              {chartTypes.map(ct => (
                <button key={ct.key} onClick={() => setChartType(ct.key)} className={cn("flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all select-none", chartType === ct.key ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}>
                  <ct.icon className="w-3.5 h-3.5" />{ct.label}
                </button>
              ))}
            </div>
            <WorkoutChart logs={filteredLogs} chartType={chartType} selectedSports={selected} allSports={allSports} range={appSettings.workoutsChartRange} />
            <RangeSelector value={appSettings.workoutsChartRange} onChange={(v) => updateSetting("workoutsChartRange", v)} />
          </>
        ) : (
          <MonthlyCalendar logs={filteredLogs} />
        )}
      </div>

      {/* A goal belongs to one sport or to all sports, so it is hidden for a mix of sports. */}
      {showDistance && selected.length < 2 && (
        <WeeklyGoalCard
          logs={filteredLogs}
          sportKey={goalKey}
          goalHistory={goalHistory}
          onSaveGoal={(metres) => setWeeklyGoal(goalKey, metres)}
          isFiltered={isFiltered}
        />
      )}

      {!singleSport && (
        <div className="rounded-2xl bg-card border p-6 space-y-5">
          <h3 className="font-display font-semibold">Exercise Breakdown</h3>
          <ExerciseBreakdown logs={filteredLogs} />
        </div>
      )}

      {showDistance && (
        <DistanceStats logs={filteredLogs} excludedWeeks={excludedWeeks} weeklyRange={appSettings.distanceChartRange} onWeeklyRangeChange={(v) => updateSetting("distanceChartRange", v)} />
      )}

      {showDistance && (
        <>
          <RecordHistory logs={filteredLogs} />
          <RecordHistory logs={filteredLogs} weekly />
        </>
      )}

      {hasArchivedHistory && (
        <div className="space-y-2">
          <button type="button" onClick={() => setLifetimeCostOpen(v => !v)}
            className="flex items-center justify-center gap-2 w-full py-3.5 rounded-2xl border bg-card text-sm font-medium text-muted-foreground hover:text-foreground hover:border-primary/30 transition-colors select-none">
            <History className="w-4 h-4" />
            {lifetimeCostOpen ? "Hide Lifetime Cost Stats" : "Lifetime Cost Stats"}
          </button>
          {lifetimeCostOpen && <LifetimeStatsPanel sports={costSettings.sports} />}
        </div>
      )}

      <Link to="/settings" className="flex items-center justify-center gap-2 w-full py-3.5 rounded-2xl border bg-card text-sm font-medium text-muted-foreground hover:text-foreground hover:border-primary/30 transition-colors select-none">
        <Settings className="w-4 h-4" />Settings
      </Link>
    </div>
  );
}
