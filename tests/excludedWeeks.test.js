import test from 'node:test';
import assert from 'node:assert/strict';
import { averageSessionsPerWeek, excludedWeekSet, logsForAverages, toggleWeek, weekKey } from '../src/lib/excludedWeeks.js';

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

test('toggleWeek adds and removes keys; excludedWeekSet ignores junk', () => {
  assert.deepEqual(toggleWeek([], '2026-11-23'), ['2026-11-23']);
  assert.deepEqual(toggleWeek(['2026-11-23', '2026-11-16'], '2026-11-23'), ['2026-11-16']);
  assert.deepEqual([...excludedWeekSet(['2026-11-23', 5, 'nope', null])], ['2026-11-23']);
  assert.equal(excludedWeekSet('x').size, 0);
});
