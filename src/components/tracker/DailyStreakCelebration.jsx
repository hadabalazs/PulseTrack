import { useState } from "react";
import { parseISO } from "date-fns";
import { useToday } from "@/hooks/useToday";
import { Flame, X } from "lucide-react";
import { currentDailyStreak } from "@/lib/currentDailyStreak";

export default function DailyStreakCelebration({ logs, sport }) {
  const todayKey = useToday();
  const [dismissed, setDismissed] = useState("");

  const days = currentDailyStreak(logs, sport, parseISO(todayKey));
  const key = `${sport}:${todayKey}:${days}`;
  if (days < 2 || dismissed === key) return null;

  return (
    <div role="status" aria-label={`${sport} daily streak celebration`} className="flex items-center gap-3 rounded-2xl border border-orange-500/30 bg-orange-500/10 p-3 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-top-2">
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-orange-500/15 text-orange-500"><Flame className="h-6 w-6" aria-hidden="true" /></div>
      <div className="min-w-0 flex-1">
        <p className="font-display font-bold"><span aria-hidden="true">🎉 </span>{days} days in a row!</p>
        <p className="text-xs text-muted-foreground mt-1 break-words">{sport} streak · Keep it going!</p>
      </div>
      <button type="button" aria-label={`Dismiss ${sport} streak celebration`} onClick={() => setDismissed(key)} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-muted-foreground hover:bg-orange-500/10 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
        <X className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
}
