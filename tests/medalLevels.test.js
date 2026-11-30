import test from 'node:test';
import assert from 'node:assert/strict';
import { MEDAL_CATALOG, medalLevels, posterPath, MEDAL_RENDER_VARIANTS } from '../src/lib/medals/catalog.js';

test('a medal lists its sibling levels easiest first, with their metals', () => {
  assert.deepEqual(medalLevels('streak-daily-7', 'all').map(d => [d.id, d.metal]),
    [['streak-daily-3', 'bronze'], ['streak-daily-7', 'silver'], ['streak-daily-14', 'gold'], ['streak-daily-30', 'platinum']]);
  assert.deepEqual(medalLevels('active-50', 'all').map(d => d.value), [1, 10, 25, 50, 100, 250, 500, 1000]);
  assert.deepEqual(medalLevels('week-5', 'sport:Running').map(d => d.id), ['week-3', 'week-5']);
});

test('distance levels follow the sport, with that sport\'s metals', () => {
  assert.deepEqual(medalLevels('distance-25', 'sport:Swimming').map(d => [d.value, d.metal]),
    [[5, 'bronze'], [25, 'silver'], [100, 'gold'], [250, 'platinum']]);
  assert.deepEqual(medalLevels('distance-100', 'sport:Cycling').map(d => d.value), [100, 500, 1000, 5000]);
});

test('one-off medals have a single level and unknown ids have none', () => {
  assert.deepEqual(medalLevels('earth-day', 'all').map(d => d.id), ['earth-day']);
  assert.deepEqual(medalLevels('nope', 'all'), []);
});

test('every level of every medal has a pre-rendered poster', () => {
  const posters = new Set(MEDAL_RENDER_VARIANTS.map(posterPath));
  const scopes = ['all', 'sport:Running', 'sport:Walking', 'sport:Cycling', 'sport:Swimming'];
  for (const definition of MEDAL_CATALOG) for (const scope of scopes) {
    if (definition.recipe === 'distance' && scope === 'all') continue;
    for (const level of medalLevels(definition.id, scope)) assert.ok(posters.has(posterPath(level)), `${posterPath(level)} missing`);
  }
});
