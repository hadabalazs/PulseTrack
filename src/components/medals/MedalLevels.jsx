import { Check, Lock } from 'lucide-react';
import { cn } from '@/lib/utils';
import { METAL_LABELS, medalLevels, medalTitle } from '@/lib/medals/catalog';
import MedalPoster from './MedalPoster';

const groupKey = (definitionId, scopeKey) => JSON.stringify([definitionId, scopeKey]);

/**
 * Every level of the medal being viewed, easiest first: what each one takes and
 * whether it has been earned. Earned levels can be opened; locked ones are greyed out.
 */
export default function MedalLevels({ selected, allGroups, onSelect }) {
  const levels = medalLevels(selected.definition.id, selected.scopeKey);
  if (levels.length < 2) return null;
  const counts = new Map(allGroups.map(group => [group.key, group.count]));
  const earnedCount = levels.filter(level => counts.has(groupKey(level.id, selected.scopeKey))).length;
  return (
    <div className="max-w-xl mx-auto mt-5 border-t pt-4">
      <div className="flex items-baseline justify-between gap-2 mb-2">
        <h3 className="text-sm font-semibold">Levels</h3>
        <span className="text-xs text-muted-foreground">{earnedCount} of {levels.length} earned</span>
      </div>
      <ol className="space-y-2">
        {levels.map(level => {
          const key = groupKey(level.id, selected.scopeKey);
          const count = counts.get(key) || 0;
          const current = level.id === selected.definition.id;
          const earned = count > 0;
          const body = <>
            <MedalPoster definition={level} className={cn('w-12 h-12 shrink-0', !earned && 'grayscale opacity-40')} />
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-medium">{medalTitle(level)}</span>
              <span className="block text-xs text-muted-foreground"><span className="font-medium">{METAL_LABELS[level.metal]}</span> · {level.rule}</span>
            </span>
            <span className={cn('shrink-0 flex items-center gap-1 text-xs', earned ? 'text-primary font-medium' : 'text-muted-foreground')}>
              {earned ? <><Check className="w-3.5 h-3.5" aria-hidden="true" />×{count}</> : <><Lock className="w-3.5 h-3.5" aria-hidden="true" />Locked</>}
            </span>
          </>;
          const className = cn('w-full flex items-center gap-3 rounded-xl px-3 py-2 text-left', current ? 'bg-primary/10 ring-1 ring-primary/40' : 'bg-muted/40');
          return (
            <li key={level.id}>
              {earned && !current
                ? <button type="button" className={cn(className, 'hover:bg-muted')} onClick={() => onSelect(key)} aria-label={`${medalTitle(level)}, ${METAL_LABELS[level.metal]}, earned ${count} ${count === 1 ? 'time' : 'times'}. View this level`}>{body}</button>
                : <div className={className} aria-current={current ? 'true' : undefined}>{body}</div>}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
