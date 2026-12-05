import test from 'node:test';
import assert from 'node:assert/strict';
import { averageSessionsPerWeek, cleanSportWeeks, excludedWeekSet, exclusionsFrom, isWeekExcluded, listExcludedWeeks, logsForAverages, removeExcludedWeek, toggleSportWeek, weekKey } from '../src/lib/excludedWeeks.js';
import { weeklyDistances } from '../src/lib/weeklyDistances.js';
import { planRestore } from '../src/lib/backup.js';

const log = (date) => ({ date });

test('weekKey returns the Monday of a Monday–Sunday week', () => {
  assert.equal(weekKey(new Date(2026, 10, 29)), '2026-11-23');
  assert.equal(weekKey(new Date(2026, 10, 23)), '2026-11-23');
});

test('averageSessionsPerWeek ignores excluded weeks in sessions and weeks', () => {
  const logs = [log('2026-11-02'), log('2026-11-03'), log('2026-11-10'), log('2026-11-10'), log('2026-11-11'), log('2026-11-12')];
  assert.equal(averageSessionsPerWeek(logs), 3);
  assert.equal(averageSessionsPerWeek(logs, new Set(['2026-11-09'])), 2);
  assert.equal(averageSessionsPerWeek(logs, new Set(['2026-11-02', '2026-11-09'])), 0);
  assert.equal(logsForAverages(logs, new Set(['2026-11-02'])).length, 4);
});

test('excludedWeekSet ignores junk', () => {
  assert.deepEqual([...excludedWeekSet(['2026-11-23', 5, 'nope', null])], ['2026-11-23']);
  assert.equal(excludedWeekSet('x').size, 0);
});

const W1 = '2026-11-02', W2 = '2026-11-09';
const mixed = [
  { id: 'r1', exercise: 'Running', date: '2026-11-03' }, { id: 'r2', exercise: 'Running', date: '2026-11-04' },
  { id: 's1', exercise: 'Swimming', date: '2026-11-05' },
  { id: 'r3', exercise: 'Running', date: '2026-11-10' }, { id: 's2', exercise: 'Swimming', date: '2026-11-11' },
];

test('a week excluded for one sport only leaves that sport\'s sessions out of averages', () => {
  const ex = exclusionsFrom({ sportExcludedWeeks: { Running: [W1] } });
  assert.equal(isWeekExcluded(ex, 'Running', W1), true);
  assert.equal(isWeekExcluded(ex, 'Swimming', W1), false);
  assert.deepEqual(logsForAverages(mixed, ex).map(l => l.id), ['s1', 'r3', 's2']);
  // Swimming's week still counts, so both weeks stay: 3 sessions over 2 weeks.
  assert.equal(averageSessionsPerWeek(mixed, ex), 1.5);
  // Filtered to one sport.
  assert.equal(averageSessionsPerWeek(mixed.filter(l => l.exercise === 'Running'), ex), 1);
  assert.equal(averageSessionsPerWeek(mixed.filter(l => l.exercise === 'Swimming'), ex), 1);
});

test('the older all-sports list still excludes the week for every sport', () => {
  const ex = exclusionsFrom({ excludedWeeks: [W1] });
  assert.deepEqual(logsForAverages(mixed, ex).map(l => l.id), ['r3', 's2']);
});

test('toggling a sport week only touches that sport; unticking an all-sports week keeps the others', () => {
  let state = { excludedWeeks: [], sportExcludedWeeks: {} };
  state = toggleSportWeek(state, 'Running', W1);
  assert.deepEqual(state, { excludedWeeks: [], sportExcludedWeeks: { Running: [W1] } });
  state = toggleSportWeek(state, 'Running', W1);
  assert.deepEqual(state, { excludedWeeks: [], sportExcludedWeeks: {} });
  const old = toggleSportWeek({ excludedWeeks: [W1, W2] }, 'Running', W1, ['Running', 'Swimming', 'Yoga']);
  assert.deepEqual(old.excludedWeeks, [W2]);
  assert.deepEqual(old.sportExcludedWeeks, { Swimming: [W1], Yoga: [W1] });
  // Sport names that are object built-ins are stored as ordinary keys.
  const odd = toggleSportWeek({}, '__proto__', W1);
  assert.deepEqual(Object.keys(odd.sportExcludedWeeks), ['__proto__']);
  assert.equal(isWeekExcluded(exclusionsFrom(odd), '__proto__', W1), true);
  assert.equal(isWeekExcluded(exclusionsFrom(odd), 'constructor', W1), false);
});

test('settings list and removal cover both kinds; stored values are cleaned', () => {
  const settings = { excludedWeeks: [W1], sportExcludedWeeks: { Running: [W2, '2026-11-12', 'junk'], Yoga: [], ' ': [W1], Bad: 'x' } };
  assert.deepEqual(cleanSportWeeks(settings.sportExcludedWeeks), { Running: [W2] });
  assert.deepEqual(listExcludedWeeks(settings), [{ sport: 'Running', week: W2 }, { sport: null, week: W1 }]);
  assert.deepEqual(removeExcludedWeek(settings, 'Running', W2), { excludedWeeks: [W1], sportExcludedWeeks: {} });
  assert.deepEqual(removeExcludedWeek(settings, null, W1).excludedWeeks, []);
});

test('weekly distance average drops excluded sports per week, and whole weeks only when every sport is excluded', () => {
  const logs = [
    { exercise: 'Running', date: '2026-11-03', distance: 1000 }, { exercise: 'Swimming', date: '2026-11-04', distance: 500 },
    { exercise: 'Running', date: '2026-11-10', distance: 2000 },
  ];
  const now = new Date(2026, 10, 15);
  const ex = exclusionsFrom({ sportExcludedWeeks: { Running: [W1] } });
  const all = weeklyDistances(logs, now, ex);
  assert.equal(all.total, 3500);
  assert.equal(all.average, (500 + 2000) / 2);
  assert.equal(all.weeks[0].excluded, false);
  const running = weeklyDistances(logs.filter(l => l.exercise === 'Running'), now, ex);
  assert.equal(running.average, 2000);
  assert.equal(running.weeks[0].excluded, true);
});

test('merge restore unions per-sport excluded weeks', () => {
  const backup = { logs: [], skipped: 0, settings: { appSettings: { sportExcludedWeeks: { Running: [W2], Yoga: [W1] } } } };
  const current = { logs: [], appSettings: { excludedWeeks: [], sportExcludedWeeks: { Running: [W1] } } };
  const { writes } = planRestore('merge', backup, current);
  assert.deepEqual(writes.appSettings.sportExcludedWeeks, { Running: [W1, W2], Yoga: [W1] });
});
