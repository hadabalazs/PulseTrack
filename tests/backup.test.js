import test from 'node:test';
import assert from 'node:assert/strict';
import { buildBackup, parseBackup, planRestore, applyWrites, BACKUP_VERSION } from '../src/lib/backup.js';

const log = (id, date = '2026-11-02', exercise = 'Swimming') => ({ id, exercise, date, distance: null });
const settings = {
  appSettings: { trackDistance: true, excludedWeeks: ['2026-11-23'], weeklyDistanceGoals: { Swimming: [{ value: 5000, effectiveFrom: '2026-11-02' }] } },
  costTracker: { view: 'merged', open: true, sports: [{ id: 'c1', sport: 'Swimming', yearlyCost: '1200', sessionCost: '50', startDate: '2026-01-01', endDate: '2026-12-31', history: [] }] },
  trackerSports: [{ id: 'primary', sport: 'Swimming' }, { id: 't2', sport: 'Padel' }],
  customSports: ['Padel'],
};

test('a full backup round-trips logs and every settings section', () => {
  const file = JSON.parse(JSON.stringify(buildBackup({ logs: [log('a')], ...settings }, new Date('2026-11-30T10:00:00Z'))));
  assert.equal(file.app, 'PulseTrack');
  assert.equal(file.version, BACKUP_VERSION);
  assert.equal(file.exportedAt, '2026-11-30T10:00:00.000Z');
  const parsed = parseBackup(file);
  assert.deepEqual(parsed.logs.map(l => l.id), ['a']);
  assert.deepEqual(parsed.settings, settings);
});

test('old backups (a bare array of logs) still restore, without settings', () => {
  const parsed = parseBackup([log('a'), { id: 'bad', exercise: 'Swimming', date: 'nope' }]);
  assert.equal(parsed.version, 1);
  assert.equal(parsed.settings, null);
  assert.equal(parsed.skipped, 1);
});

test('rejects files that are not backups', () => {
  assert.throws(() => parseBackup({ hello: 'world' }), /isn't a PulseTrack backup/);
  assert.throws(() => parseBackup('text'), /isn't a PulseTrack backup/);
  assert.throws(() => parseBackup([{ id: 'x', exercise: 'Run', date: 'bad' }]), /No valid workouts/);
});

test('malformed settings sections are dropped, valid ones kept', () => {
  const parsed = parseBackup({ logs: [], settings: { appSettings: 'nope', costTracker: { sports: 'x' }, trackerSports: [{ id: 1 }], customSports: ['Padel', 'Running', 5] } });
  assert.deepEqual(parsed.settings, { customSports: ['Padel'] });
});

test('replace restores logs and every settings section in the backup', () => {
  const backup = parseBackup(buildBackup({ logs: [log('a')], ...settings }));
  const { writes, added } = planRestore('replace', backup, { logs: [log('old')], customSports: ['Rowing'] });
  assert.deepEqual(writes.logs.map(l => l.id), ['a']);
  assert.deepEqual(writes.customSports, ['Padel']);
  assert.deepEqual(writes.trackerSports, settings.trackerSports);
  assert.deepEqual(writes.costTracker, settings.costTracker);
  assert.deepEqual(writes.appSettings, settings.appSettings);
  assert.equal(added, 1);
});

test('replace with an old logs-only backup leaves settings untouched', () => {
  const { writes } = planRestore('replace', parseBackup([log('a')]), { logs: [] });
  assert.deepEqual(Object.keys(writes), ['logs']);
});

test('merge adds new logs and combines custom sports and excluded weeks only', () => {
  const backup = parseBackup(buildBackup({ logs: [log('a'), log('b')], ...settings }));
  const current = { logs: [log('a')], customSports: ['Rowing'], appSettings: { trackDistance: false, excludedWeeks: ['2026-11-16'] }, trackerSports: [{ id: 'primary', sport: 'Running' }] };
  const { writes, added, skipped } = planRestore('merge', backup, current);
  assert.deepEqual(writes.logs.map(l => l.id), ['a', 'b']);
  assert.equal(added, 1);
  assert.equal(skipped, 1);
  assert.deepEqual(writes.customSports, ['Rowing', 'Padel']);
  assert.deepEqual(writes.appSettings, { trackDistance: false, excludedWeeks: ['2026-11-16', '2026-11-23'] });
  assert.equal('trackerSports' in writes, false);
  assert.equal('costTracker' in writes, false);
});

function memoryStorage(initial = {}, failOn = null) {
  const data = new Map(Object.entries(initial));
  return {
    data,
    getItem: k => (data.has(k) ? data.get(k) : null),
    setItem: (k, v) => { if (k === failOn) throw new Error('QuotaExceededError'); data.set(k, v); },
    removeItem: k => data.delete(k),
  };
}
const keys = { logs: 'L', appSettings: 'A', customSports: 'C' };

test('applyWrites stores every section when storage accepts them', () => {
  const storage = memoryStorage();
  assert.equal(applyWrites({ logs: [log('a')], customSports: ['Padel'] }, keys, storage), true);
  assert.deepEqual(JSON.parse(storage.data.get('L')).map(l => l.id), ['a']);
  assert.deepEqual(JSON.parse(storage.data.get('C')), ['Padel']);
});

test('applyWrites puts every key back when one write fails', () => {
  const storage = memoryStorage({ L: '"old logs"' }, 'A');
  const ok = applyWrites({ logs: [log('a')], appSettings: { trackDistance: true }, customSports: ['Padel'] }, keys, storage);
  assert.equal(ok, false);
  assert.equal(storage.data.get('L'), '"old logs"');
  assert.equal(storage.data.has('A'), false);
  assert.equal(storage.data.has('C'), false);
});

test('the old crash-screen raw download restores as a full backup', () => {
  const dump = {
    workout_tracker_logs: JSON.stringify([log('a'), log('b', '2026-11-03')]),
    pulsetrack_app_settings: JSON.stringify({ trackDistance: true }),
    pulsetrack_cost_tracker: '{broken json',
    pulsetrack_tracker_sports: null,
    pulsetrack_custom_sports: JSON.stringify(['Padel']),
  };
  const parsed = parseBackup(dump);
  assert.deepEqual(parsed.logs.map(l => l.id), ['a', 'b']);
  assert.deepEqual(parsed.settings, { appSettings: { trackDistance: true }, customSports: ['Padel'] });
});

test('a raw download with damaged workouts is refused instead of restoring nothing', () => {
  assert.throws(() => parseBackup({ workout_tracker_logs: '[{broken' }), /damaged/);
});

test('the recovery backup (full backup plus raw text) restores normally', () => {
  const file = { ...buildBackup({ logs: [log('a')], ...settings }), raw: { workout_tracker_logs: '...' } };
  const parsed = parseBackup(JSON.parse(JSON.stringify(file)));
  assert.deepEqual(parsed.logs.map(l => l.id), ['a']);
  assert.ok(parsed.settings.costTracker);
});
