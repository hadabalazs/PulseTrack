import test from 'node:test';
import assert from 'node:assert/strict';
import { bestSession, cleanTracking, formatMetric, hasMetricValue, metricFor, parseMetricInput, tracksDistance, withSportMetric } from '../src/lib/trackingMetrics.js';
import { sanitizeLog } from '../src/lib/logValidation.js';
import { sessionTapIntent } from '../src/lib/sessionInteractions.js';

test('old trackDistance settings become the default metric', () => {
  assert.deepEqual(cleanTracking({ trackDistance: true }), { trackingMetric: 'distance', sportMetrics: {} });
  assert.deepEqual(cleanTracking({ trackDistance: false }), { trackingMetric: 'none', sportMetrics: {} });
  assert.deepEqual(cleanTracking(null), { trackingMetric: 'none', sportMetrics: {} });
  // A newer trackingMetric wins over the legacy flag.
  assert.equal(cleanTracking({ trackDistance: true, trackingMetric: 'reps' }).trackingMetric, 'reps');
});

test('unknown metrics and bad per-sport entries are dropped', () => {
  const { trackingMetric, sportMetrics } = cleanTracking({ trackingMetric: 'weight', sportMetrics: { Yoga: 'time', Running: 'speed', ' ': 'reps', constructor: 'reps' } });
  assert.equal(trackingMetric, 'none');
  assert.deepEqual(Object.entries(sportMetrics), [['Yoga', 'time'], ['constructor', 'reps']]);
  assert.deepEqual(cleanTracking({ sportMetrics: ['time'] }).sportMetrics, {});
});

test('a sport uses its own metric, otherwise the default', () => {
  const settings = { trackingMetric: 'distance', sportMetrics: withSportMetric({}, 'Weight Training', 'reps') };
  assert.equal(metricFor(settings, 'Running'), 'distance');
  assert.equal(metricFor(settings, 'Weight Training'), 'reps');
  // Built-in object properties are not sport settings.
  assert.equal(metricFor(settings, 'toString'), 'distance');
  assert.equal(metricFor({}, 'Running'), 'none');
  const cleared = withSportMetric(settings.sportMetrics, 'Weight Training', null);
  assert.deepEqual(cleared, {});
  assert.equal(metricFor({ trackingMetric: 'time', sportMetrics: withSportMetric({}, '__proto__', 'reps') }, '__proto__'), 'reps');
});

test('distance stats show when any sport logs distance', () => {
  assert.equal(tracksDistance({ trackingMetric: 'distance', sportMetrics: {} }), true);
  assert.equal(tracksDistance({ trackingMetric: 'time', sportMetrics: { Running: 'distance' } }), true);
  assert.equal(tracksDistance({ trackingMetric: 'time', sportMetrics: { Yoga: 'reps' } }), false);
  // Filtered to one sport: only that sport's metric counts.
  const mixed = { trackingMetric: 'distance', sportMetrics: { Yoga: 'time' } };
  assert.equal(tracksDistance(mixed, 'Running'), true);
  assert.equal(tracksDistance(mixed, 'Yoga'), false);
  assert.equal(tracksDistance({ trackingMetric: 'none', sportMetrics: { Running: 'distance' } }, 'Running'), true);
});

test('typed values become whole numbers or null', () => {
  assert.equal(parseMetricInput('45'), 45);
  assert.equal(parseMetricInput('1,200 m'), 1200);
  assert.equal(parseMetricInput(''), null);
  assert.equal(parseMetricInput('abc'), null);
  assert.equal(parseMetricInput('99999999999999999999'), null);
  assert.equal(formatMetric('time', 45), '45 min');
  assert.equal(formatMetric('reps', 1200), `${(1200).toLocaleString()} reps`);
  assert.equal(formatMetric('none', 5), '');
});

test('time and reps are kept on logs only when they are real counts', () => {
  const base = { id: '1', exercise: 'Yoga', date: '2026-12-01' };
  assert.deepEqual(sanitizeLog({ ...base, minutes: 45, reps: 0 }), { ...base, distance: null, minutes: 45, reps: 0 });
  const bad = sanitizeLog({ ...base, minutes: '45', reps: -3 });
  assert.equal('minutes' in bad, false);
  assert.equal('reps' in bad, false);
  assert.equal(hasMetricValue(sanitizeLog({ ...base, minutes: 10 })), true);
  assert.equal(hasMetricValue(sanitizeLog(base)), false);
});

test('unchecking a session with time or reps asks first', () => {
  assert.equal(sessionTapIntent({ distance: null, minutes: 30 }), 'confirm');
  assert.equal(sessionTapIntent({ distance: null, reps: 12 }), 'confirm');
  assert.equal(sessionTapIntent({ distance: null, minutes: null }), 'remove');
});

test('best session uses the sport\'s metric, or any logged metric when it logs none', () => {
  const logs = [{ id: 'a', distance: 5000, minutes: 30 }, { id: 'b', distance: 8000, minutes: 25 }, { id: 'c', distance: null, minutes: 50 }];
  assert.deepEqual(bestSession(logs, 'distance'), { metric: 'distance', value: 8000, log: logs[1] });
  assert.equal(bestSession(logs, 'time').value, 50);
  assert.equal(bestSession(logs, 'reps'), null);
  assert.equal(bestSession(logs, 'none').metric, 'distance');
  assert.deepEqual(bestSession([{ id: 'r', reps: 12 }], 'none'), { metric: 'reps', value: 12, log: { id: 'r', reps: 12 } });
  assert.equal(bestSession([], 'distance'), null);
});
