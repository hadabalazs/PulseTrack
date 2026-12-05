import { useEffect, useRef, useState } from 'react';
import { addDays, format, parseISO } from 'date-fns';
import { CheckCircle2, Plus, Trash2 } from 'lucide-react';
import Modal from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { isWeekExcluded, isWeekExcludedForSportOnly, logWeekKey, weekKey } from '@/lib/excludedWeeks';
import { sessionsForDay } from '@/lib/sessionInteractions';
import { METRICS, formatMetric, metricFor, parseMetricInput } from '@/lib/trackingMetrics';

function Option({ checked, onChange, title, children }) {
  return (
    <label className="flex items-center gap-3 p-4 cursor-pointer">
      <input type="checkbox" className="h-5 w-5 shrink-0 accent-sky-500" checked={checked} onChange={e => onChange(e.target.checked)} />
      <span><span className="font-medium block">{title}</span><span className="text-xs text-muted-foreground">{children}</span></span>
    </label>
  );
}

function SessionOptions({ log, updateLog }) {
  return <>
    <Option title="Highlight Session" checked={!!log.highlighted} onChange={value => updateLog(log.id, { highlighted: value })}>Mark this session with your highlight color.</Option>
    <Option title="Exclude Payment" checked={!!log.excludePayment} onChange={value => updateLog(log.id, { excludePayment: value })}>Keep the workout, exclude its session payment.</Option>
  </>;
}

function MetricField({ log, metric, updateLog }) {
  const { field, label, long, unit } = METRICS[metric];
  return (
    <label className="flex items-center justify-between gap-3 p-4 text-sm font-medium">
      {field === 'reps' ? label : `${label} (${long})`}
      <input type="text" inputMode="numeric" pattern="[0-9]*" autoComplete="off" placeholder={unit}
        value={log[field] != null ? String(log[field]) : ''}
        onChange={e => updateLog(log.id, { [field]: parseMetricInput(e.target.value) })}
        className="w-28 px-3 py-2 text-right rounded-lg border bg-background focus:outline-none focus:ring-1 focus:ring-primary tabular-nums" />
    </label>
  );
}

export default function SessionDialog({ target, logs, onClose, onOptions, updateLog, removeLog, addLog, tracking, excludedWeeks, onToggleExcludedWeek }) {
  const cancelRef = useRef(null);
  const [added, setAdded] = useState(null); // { id, number } of the session just added here
  const log = logs.find(entry => entry.id === target?.id);
  const confirming = target?.mode === 'confirm';
  useEffect(() => { if (target && !log) onClose(); }, [target, log, onClose]);
  useEffect(() => { if (confirming) cancelRef.current?.focus(); }, [confirming]);
  // Forget the "added" note when the dialog closes or moves to another day.
  const dayId = log ? `${log.exercise}|${log.date.slice(0, 10)}` : null;
  useEffect(() => { setAdded(null); }, [dayId]);
  useEffect(() => {
    if (!added) return;
    document.getElementById(`session-${added.id}`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    const timer = setTimeout(() => setAdded(null), 4000);
    return () => clearTimeout(timer);
  }, [added]);
  if (!log) return null;
  const dateKey = log.date.slice(0, 10);
  const day = parseISO(dateKey);
  const sessions = sessionsForDay(logs, log.exercise, dateKey);
  const multiple = sessions.length > 1;
  const week = weekKey(day);
  const monday = parseISO(week);
  const weekLabel = `${format(monday, 'MMM d')} – ${format(addDays(monday, 6), 'MMM d')}`;
  const metric = metricFor(tracking, log.exercise);
  const field = METRICS[metric].field;
  const total = field ? sessions.reduce((sum, s) => sum + (s[field] || 0), 0) : 0;
  const shown = multiple ? (total || null) : (field ? log[field] : null);
  const description = `${log.exercise} · ${format(day, 'EEEE, MMMM d, yyyy')}${multiple ? ` · ${sessions.length} sessions` : ''}${shown != null ? ` · ${formatMetric(metric, shown)}` : ''}`;

  // Keep the dialog open on a remaining session after removing one.
  const addSession = () => {
    const id = addLog(log.exercise, dateKey);
    setAdded({ id, number: sessions.length + 1 });
  };

  const removeSession = (id) => {
    const next = sessions.find(s => s.id !== id);
    if (next && id === target.id) onOptions({ ...target, id: next.id, mode: 'options' });
    removeLog(id);
  };

  return <Modal open onClose={onClose} title={confirming ? 'Do you want to uncheck the session?' : 'Session options'} description={description} returnFocus={target.origin} initialFocus={confirming ? cancelRef : undefined}>
    {confirming ? <>
      <p className="text-sm text-muted-foreground mb-5">Unchecking removes this session and the distance, time or reps logged for it.</p>
      <div className="grid grid-cols-3 gap-2">
        <button type="button" className="rounded-xl px-3 py-3 bg-destructive text-destructive-foreground font-medium" onClick={() => { removeLog(log.id); onClose(); }}>Yes</button>
        <button type="button" ref={cancelRef} className="rounded-xl border px-3 py-3 font-medium hover:bg-muted" onClick={onClose}>Cancel</button>
        <button type="button" className="rounded-xl border px-3 py-3 font-medium hover:bg-muted" onClick={() => onOptions({ ...target, mode: 'options' })}>Options</button>
      </div>
    </> : <>
      {addLog && (
        <button type="button" onClick={addSession}
          className="mb-3 w-full min-h-12 flex items-center justify-center gap-2.5 px-4 py-3 rounded-xl border border-primary/30 bg-primary/10 text-sm font-semibold text-primary shadow-sm transition hover:bg-primary/15 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
          <span className="w-6 h-6 shrink-0 rounded-full bg-primary text-primary-foreground flex items-center justify-center" aria-hidden="true"><Plus className="w-4 h-4" strokeWidth={2.5} /></span>
          <span>Add another {log.exercise} session this day</span>
        </button>
      )}
      <p role="status" aria-live="polite" className={added ? 'mb-3 flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-sm font-medium text-emerald-700 dark:text-emerald-300' : 'sr-only'}>
        {added && <><CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />Session {added.number} added for {log.exercise} on {format(day, 'EEE, MMM d')}.</>}
      </p>
      {multiple ? (
        <div className="space-y-3">
          {sessions.map((session, index) => (
            <section key={session.id} id={`session-${session.id}`} aria-label={`Session ${index + 1}`}
              className={cn('border rounded-2xl overflow-hidden transition-shadow', added?.id === session.id && 'ring-2 ring-emerald-500 border-emerald-500')}>
              <div className="flex items-center justify-between px-4 py-2 bg-muted/40">
                <h3 className="text-sm font-semibold">Session {index + 1}</h3>
                <button type="button" onClick={() => removeSession(session.id)} aria-label={`Remove session ${index + 1}`}
                  className="h-9 px-2 -mr-2 rounded-lg flex items-center gap-1.5 text-xs text-muted-foreground hover:text-destructive hover:bg-destructive/10">
                  <Trash2 className="w-3.5 h-3.5" />Remove
                </button>
              </div>
              <div className="divide-y">
                {field && <MetricField log={session} metric={metric} updateLog={updateLog} />}
                <SessionOptions log={session} updateLog={updateLog} />
              </div>
            </section>
          ))}
        </div>
      ) : (
        <div className="divide-y border rounded-2xl overflow-hidden"><SessionOptions log={log} updateLog={updateLog} /></div>
      )}
      {onToggleExcludedWeek && (
        <div className="mt-3 border rounded-2xl overflow-hidden">
          <Option title={`Exclude Week from ${log.exercise} Averages`} checked={isWeekExcluded(excludedWeeks, log.exercise, week)}
            onChange={() => onToggleExcludedWeek(log.exercise, week, [...new Set(logs.filter(l => logWeekKey(l) === week).map(l => l.exercise))])}>
            Week of {weekLabel}, {log.exercise} only. Still shown in stats, but left out of {log.exercise} all-time averages.
            {isWeekExcluded(excludedWeeks, log.exercise, week) && !isWeekExcludedForSportOnly(excludedWeeks, log.exercise, week) && ' Currently excluded for all sports (older setting); unticking includes it for this sport only.'}
          </Option>
        </div>
      )}
      <p className="text-xs text-muted-foreground mt-3">Changes save automatically.</p>
      <button type="button" className="mt-5 w-full py-3 rounded-xl bg-primary text-primary-foreground font-medium" onClick={onClose}>Done</button>
    </>}
  </Modal>;
}
