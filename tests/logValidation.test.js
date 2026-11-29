import test from 'node:test';
import assert from 'node:assert/strict';
import { isValidLogDate, sanitizeLogs, mergeLogs } from '../src/lib/logValidation.js';

test('isValidLogDate accepts real calendar days only', () => {
  for (const value of ['2026-11-29', '2024-02-29', '2026-11-29T10:00:00.000Z']) assert.equal(isValidLogDate(value), true, value);
  for (const value of ['not-a-date', '2026-02-30', '2025-02-29', '26-11-29', '', null, 20261129, {}]) assert.equal(isValidLogDate(value), false, String(value));
});

test('sanitizeLogs drops entries that would crash date handling and duplicate IDs', () => {
  const input = [
    { id: '1', exercise: 'Running', date: '2026-11-02', distance: 5000 },
    { id: '2', exercise: 'Running', date: 'not-a-date' },
    { id: '3', exercise: { name: 'x' }, date: '2026-11-02' },
    { id: '1', exercise: 'Running', date: '2026-11-03' },
    { exercise: 'Running', date: '2026-11-04' },
    null,
    'text',
    { id: 7, exercise: '  Swimming ', date: '2026-11-05T09:00:00Z', distance: -5 },
  ];
  const { logs, skipped } = sanitizeLogs(input);
  assert.deepEqual(logs.map(l => [l.id, l.exercise, l.date, l.distance]), [['1', 'Running', '2026-11-02', 5000], ['7', 'Swimming', '2026-11-05', null]]);
  assert.equal(skipped, 6);
  assert.deepEqual(sanitizeLogs({ not: 'an array' }), { logs: [], skipped: 0 });
});

test('mergeLogs adds only logs with new IDs and keeps same-day sessions', () => {
  const existing = [{ id: 'a', exercise: 'Swimming', date: '2026-11-02' }];
  const incoming = [{ id: 'a', exercise: 'Swimming', date: '2026-11-02' }, { id: 'b', exercise: 'Swimming', date: '2026-11-02' }];
  const result = mergeLogs(existing, incoming);
  assert.deepEqual(result.logs.map(l => l.id), ['a', 'b']);
  assert.equal(result.added, 1);
  assert.equal(result.skipped, 1);
});
