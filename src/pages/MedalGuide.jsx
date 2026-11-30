import { useMemo } from "react";
import { Award, Check, Lock } from "lucide-react";
import { cn } from "@/lib/utils";
import { useWorkoutLogs } from "@/lib/useWorkoutLogs";
import { useMedals } from "@/lib/useMedals";
import { medalGuide } from "@/lib/medals/guide";
import { METAL_LABELS, medalTitle } from "@/lib/medals/catalog";
import MedalPoster from "@/components/medals/MedalPoster";

function LevelTile({ definition, count }) {
  const earned = count > 0;
  return (
    <li className={cn("rounded-xl border p-2 text-center flex flex-col items-center gap-1", earned ? "bg-primary/5 border-primary/30" : "bg-muted/30")}>
      <MedalPoster definition={definition} className={cn("w-16 h-16 sm:w-20 sm:h-20", !earned && "grayscale opacity-40")} />
      <span className="text-xs font-semibold leading-tight">{medalTitle(definition)}</span>
      <span className="text-[11px] text-muted-foreground leading-snug">{definition.rule}</span>
      <span className="mt-auto pt-1 flex items-center gap-1 text-[11px]">
        <span className="text-muted-foreground">{METAL_LABELS[definition.metal]}</span>
        {earned
          ? <span className="flex items-center gap-0.5 text-primary font-medium"><Check className="w-3 h-3" aria-hidden="true" />×{count}</span>
          : <span className="flex items-center gap-0.5 text-muted-foreground"><Lock className="w-3 h-3" aria-hidden="true" />Locked</span>}
      </span>
    </li>
  );
}

/** Every medal PulseTrack awards, with what each takes and whether it has been earned on this device. */
export default function MedalGuide() {
  const { logs } = useWorkoutLogs();
  const awards = useMedals(logs);
  const { sections, unlocked, total } = useMemo(() => medalGuide(awards), [awards]);
  const percent = total ? Math.round((unlocked / total) * 100) : 0;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight flex items-center gap-2"><Award className="w-6 h-6 text-primary" />All medals</h1>
        <p className="text-sm text-muted-foreground mt-1">Every medal you can unlock, what it takes, and which ones you have. Bronze → Silver → Gold → Platinum → Diamond.</p>
        <div className="mt-3 flex items-center gap-3">
          <div className="h-2 flex-1 rounded-full bg-muted overflow-hidden" role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={unlocked} aria-label="Medals unlocked">
            <div className="h-full bg-primary rounded-full" style={{ width: `${percent}%` }} />
          </div>
          <span className="text-sm font-medium tabular-nums">{unlocked} / {total} unlocked</span>
        </div>
      </div>

      {sections.map(section => (
        <section key={section.id} className="rounded-2xl bg-card border p-4 sm:p-6 space-y-4" aria-labelledby={`medals-${section.id}`}>
          <div>
            <h2 id={`medals-${section.id}`} className="font-display text-lg font-bold">{section.title}</h2>
            {section.note && <p className="text-xs text-muted-foreground mt-0.5">{section.note}</p>}
          </div>
          {section.series.map((entry, index) => (
            <div key={index} className="space-y-2">
              {entry.label && <h3 className="text-sm font-semibold">{entry.label}</h3>}
              <ol className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-2">
                {entry.levels.map(level => <LevelTile key={level.definition.id} {...level} />)}
              </ol>
            </div>
          ))}
        </section>
      ))}

      <p className="text-xs text-muted-foreground text-center">Activity and streak medals are also awarded for each sport separately; see the medal collection for those.</p>
    </div>
  );
}
