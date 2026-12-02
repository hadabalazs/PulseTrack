import { useMemo } from "react";
import { startOfWeek, format } from "date-fns";
import { logDate } from "@/lib/dates";
import { recordStreaks } from "@/lib/recordStreaks";
import { averageSessionsPerWeek } from "@/lib/excludedWeeks";
import { bestSession, formatMetric, metricFor } from "@/lib/trackingMetrics";
import { Trophy, Flame, TrendingUp, Calendar, Medal } from "lucide-react";

const NO_WEEKS = new Set();

/** With a sport selected (`sport`), the top-exercise card becomes that sport's best session. */
export default function StatsCards({ logs, excludedWeeks = NO_WEEKS, sport = null, tracking = null }) {
  const totalWorkouts = logs.length;
  const streaks = recordStreaks(logs);

  const { totalWeeks, avgPerWeek, topExercise } = useMemo(() => {
    const weeks = new Set();
    logs.forEach((l) => {
      const monday = startOfWeek(logDate(l), { weekStartsOn: 1 });
      weeks.add(format(monday, "yyyy-MM-dd"));
    });
    const tw = weeks.size;
    const avg = averageSessionsPerWeek(logs, excludedWeeks).toFixed(1);

    const exerciseCounts = Object.create(null); // keyed by sport name
    logs.forEach((l) => {
      exerciseCounts[l.exercise] = (exerciseCounts[l.exercise] || 0) + 1;
    });
    const top = Object.entries(exerciseCounts).sort((a, b) => b[1] - a[1])[0];

    return { totalWeeks: tw, avgPerWeek: avg, topExercise: top };
  }, [logs, excludedWeeks]);
  const best = useMemo(() => (sport ? bestSession(logs, metricFor(tracking, sport)) : null), [logs, sport, tracking]);

  const cards = [
    { label: "Total Workouts", value: totalWorkouts, icon: Trophy, color: "text-primary bg-primary/10" },
    { label: "Active Weeks", value: totalWeeks, icon: Calendar, color: "text-accent bg-accent/10" },
    { label: "Avg / Week", value: avgPerWeek, icon: TrendingUp, color: "text-purple-500 bg-purple-50" },
    sport
      ? { label: best?.metric === "reps" ? "Best Session" : "Longest Session", value: best ? formatMetric(best.metric, best.value) : "—", icon: Medal, color: "text-amber-500 bg-amber-500/10" }
      : { label: "Top Exercise", value: topExercise?.[0] || "—", icon: Flame, color: "text-chart-5 bg-red-50" },
    { label: "Record Daily Streak", value: `${streaks.daily} ${streaks.daily === 1 ? "day" : "days"}`, icon: Flame, color: "text-orange-500 bg-orange-500/10" },
    { label: "Record Weekly Streak", value: `${streaks.weekly} ${streaks.weekly === 1 ? "week" : "weeks"}`, icon: Calendar, color: "text-blue-500 bg-blue-500/10" },
  ];

  return (
    <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
      {cards.map((card) => (
        <div key={card.label} className="rounded-2xl bg-card border p-5">
          <div className={`w-9 h-9 rounded-xl flex items-center justify-center mb-3 ${card.color}`}>
            <card.icon className="w-4 h-4" />
          </div>
          <p className="font-display text-2xl font-bold">{card.value}</p>
          <p className="text-xs text-muted-foreground mt-1">{card.label}</p>
        </div>
      ))}
    </div>
  );
}
