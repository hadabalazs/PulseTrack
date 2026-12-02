import { Ruler } from "lucide-react";
import { cn } from "@/lib/utils";
import { useSports } from "@/lib/useSports";
import { METRICS, METRIC_KEYS } from "@/lib/trackingMetrics";
import { ownValue } from "@/lib/objects";

const HINTS = {
  none: "Just tick off sessions.",
  distance: "Metres per session, with distance stats, goals and records.",
  time: "Minutes per session.",
  reps: "Repetitions per session.",
};

/** Default metric for every sport, plus a per-sport choice that overrides it. */
export default function TrackingSettings({ settings, onDefaultChange, onSportChange }) {
  const { sports } = useSports();
  const defaultMetric = settings.trackingMetric;
  const overrides = settings.sportMetrics || {};
  // Sports with their own setting stay listed even if they were removed from the sport list.
  const rows = [...new Set([...sports, ...Object.keys(overrides)])];
  const customised = Object.keys(overrides).length;

  return (
    <div className="rounded-2xl bg-card border p-6 space-y-5">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0"><Ruler className="w-5 h-5 text-primary" /></div>
        <div className="flex-1"><h3 className="font-display font-semibold">Tracking Options</h3><p className="text-sm text-muted-foreground mt-1">Choose what you log for each session.</p></div>
      </div>

      <div className="space-y-2">
        <p id="default-metric-label" className="text-sm font-medium">Default for all sports</p>
        <div role="radiogroup" aria-labelledby="default-metric-label" className="grid grid-cols-4 gap-1 rounded-xl bg-muted p-1">
          {METRIC_KEYS.map(key => (
            <button key={key} type="button" role="radio" aria-checked={defaultMetric === key} onClick={() => onDefaultChange(key)}
              className={cn("min-h-10 rounded-lg text-sm font-medium transition-colors select-none", defaultMetric === key ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground")}>
              {METRICS[key].label}
            </button>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">{HINTS[defaultMetric]}</p>
      </div>

      <div className="space-y-2">
        <div className="flex items-baseline justify-between gap-2">
          <p className="text-sm font-medium">Per sport</p>
          {customised > 0 && <span className="text-xs text-muted-foreground">{customised} set differently</span>}
        </div>
        <p className="text-xs text-muted-foreground">&ldquo;Default&rdquo; follows the choice above. Pick another option to set one sport differently; values you already logged are kept if you switch.</p>
        <ul className="divide-y border rounded-xl">
          {rows.map(sport => {
            const own = ownValue(overrides, sport);
            return (
              <li key={sport} className="flex items-center justify-between gap-3 px-3 py-2">
                <span className={cn("text-sm truncate", own && "font-semibold")}>{sport}</span>
                <select aria-label={`What to log for ${sport}`} value={own || ""} onChange={e => onSportChange(sport, e.target.value || null)}
                  className={cn("shrink-0 w-28 bg-background border rounded-lg px-2 py-2 text-sm", own ? "border-primary/50 text-foreground" : "text-muted-foreground")}>
                  <option value="">Default</option>
                  {METRIC_KEYS.map(key => <option key={key} value={key}>{METRICS[key].label}</option>)}
                </select>
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
