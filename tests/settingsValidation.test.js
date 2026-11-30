import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanGoalHistories, cleanCostTracker } from '../src/lib/settingsValidation.js';
import { excludedWeekSet } from '../src/lib/excludedWeeks.js';
import { sanitizeLog } from '../src/lib/logValidation.js';
import { sessionsForDay } from '../src/lib/sessionInteractions.js';
import { parseBackup } from '../src/lib/backup.js';

test('excluded weeks drop impossible dates and snap other days to Monday', () => {
  assert.deepEqual([...excludedWeekSet(['2026-13-45', '2026-11-16', '2026-11-19', 'nope', 7, null])], ['2026-11-16']);
});

test('goal histories keep valid entries newest first and migrate old numbers', () => {
  const goals = cleanGoalHistories({
    Swimming: [null, { value: 'x', effectiveFrom: '2026-11-02' }, { value: 3000, effectiveFrom: '2026-02-30' },
      { value: 4000, effectiveFrom: '2026-10-05' }, { value: 5000, effectiveFrom: '2026-11-02' }],
    Running: 10000,
    Cycling: -5,
    Padel: 'junk',
  });
  assert.deepEqual(goals, {
    Swimming: [{ value: 5000, effectiveFrom: '2026-11-02' }, { value: 4000, effectiveFrom: '2026-10-05' }],
    Running: [{ value: 10000, effectiveFrom: '2000-01-03' }],
  });
  assert.deepEqual(cleanGoalHistories(null), {});
});

test('created_date that is not a string can no longer break same-day sorting', () => {
  const a = sanitizeLog({ id: 'a', exercise: 'Swimming', date: '2026-11-02', created_date: 5 });
  const b = sanitizeLog({ id: 'b', exercise: 'Swimming', date: '2026-11-02', created_date: { bad: true } });
  assert.equal(typeof a.created_date, 'string');
  assert.equal('created_date' in b, false);
  assert.deepEqual(sessionsForDay([a, b], 'Swimming', '2026-11-02').map(l => l.id), ['b', 'a']);
});

test('cost tracker drops broken entries and makes history safe to show', () => {
  const cleaned = cleanCostTracker({
    view: 'weird', open: 'yes',
    sports: [
      null,
      { sport: 'Swimming' },
      { id: 'c1', sport: 'Swimming', yearlyCost: 1200, sessionCost: '50', startDate: '2026-01-01', endDate: 'garbage',
        history: [null, { startDate: 'garbage', endDate: '2025-12-31', totalSpent: '9', sessionCount: 4 }, { archivedId: 'h2', startDate: '2025-01-01' }] },
      { id: 'c1', sport: 'Duplicate' },
    ],
  });
  assert.equal(cleaned.view, 'merged');
  assert.equal(cleaned.open, false);
  assert.equal(cleaned.sports.length, 1);
  const [entry] = cleaned.sports;
  assert.equal(entry.yearlyCost, '1200');
  assert.equal(entry.startDate, '2026-01-01');
  assert.equal(entry.endDate, '');
  assert.deepEqual(entry.history.map(h => [h.archivedId, h.startDate, h.endDate, h.totalSpent, h.sessionCount]),
    [['legacy-0', '', '2025-12-31', 0, 4], ['h2', '2025-01-01', '', 0, 0]]);
  assert.equal(cleanCostTracker('nope'), null);
});

test('backups from a newer app version are refused with a clear message', () => {
  assert.throws(() => parseBackup({ app: 'PulseTrack', version: 3, logs: [] }), /newer version/);
  assert.equal(parseBackup({ app: 'PulseTrack', version: 2, logs: [] }).version, 2);
});
