import test from 'node:test';
import { existsSync } from 'node:fs';
import assert from 'node:assert/strict';
import { MEDAL_CATALOG, medalLevels, posterPath, MEDAL_RENDER_VARIANTS } from '../src/lib/medals/catalog.js';

test('a medal lists its sibling levels easiest first, with their metals', () => {
  assert.deepEqual(medalLevels('streak-daily-7', 'all').map(d => [d.id, d.metal]),
    [['streak-daily-3', 'bronze'], ['streak-daily-7', 'silver'], ['streak-daily-14', 'gold'], ['streak-daily-30', 'platinum']]);
  assert.deepEqual(medalLevels('active-50', 'all').map(d => d.value), [1, 10, 25, 50, 100, 250, 500, 1000]);
  assert.deepEqual(medalLevels('week-5', 'sport:Running').map(d => d.id), ['week-3', 'week-5', 'week-6', 'week-7']);
  assert.deepEqual(medalLevels('month-perfect', 'all').map(d => [d.id, d.metal]), [['month-12', 'bronze'], ['month-16', 'silver'], ['month-20', 'gold'], ['month-perfect', 'platinum']]);
  assert.deepEqual(medalLevels('streak-weekly-4', 'all').map(d => d.metal), ['bronze', 'silver', 'gold', 'platinum', 'diamond']);
  assert.deepEqual(medalLevels('triple-session', 'sport:Swimming').map(d => [d.id, d.metal]), [['double-session', 'gold'], ['triple-session', 'platinum'], ['five-session', 'diamond']]);
  assert.deepEqual(medalLevels('football-25', 'sport:Football').map(d => d.id), ['football-10', 'football-25', 'football-50', 'football-100']);
});

test('distance levels follow the sport, with that sport\'s metals', () => {
  assert.deepEqual(medalLevels('distance-25', 'sport:Swimming').map(d => [d.value, d.metal]),
    [[5, 'bronze'], [25, 'silver'], [100, 'gold'], [250, 'platinum'], [500, 'diamond']]);
  assert.deepEqual(medalLevels('distance-100', 'sport:Cycling').map(d => d.value), [100, 500, 1000, 5000, 10000]);
  assert.deepEqual(medalLevels('distance-50', 'sport:Football').map(d => [d.value, d.metal]), [[10, 'bronze'], [50, 'silver'], [100, 'gold'], [500, 'platinum'], [1000, 'diamond']]);
  assert.deepEqual(medalLevels('distance-10', 'sport:Yoga').map(d => d.value), [10, 50, 100, 500, 1000]);
});

test('one-off medals have a single level and unknown ids have none', () => {
  assert.deepEqual(medalLevels('earth-day', 'all').map(d => d.id), ['earth-day']);
  assert.deepEqual(medalLevels('nope', 'all'), []);
});

test('every level of every medal has a pre-rendered poster', () => {
  for (const definition of MEDAL_RENDER_VARIANTS) assert.ok(existsSync(new URL(`../public${posterPath(definition)}`, import.meta.url)), `${posterPath(definition)} missing on disk`);
  const posters = new Set(MEDAL_RENDER_VARIANTS.map(posterPath));
  const scopes = ['all', 'sport:Running', 'sport:Walking', 'sport:Cycling', 'sport:Swimming', 'sport:Football', 'sport:Yoga'];
  for (const definition of MEDAL_CATALOG) for (const scope of scopes) {
    if (definition.recipe === 'distance' && scope === 'all') continue;
    for (const level of medalLevels(definition.id, scope)) {
      assert.ok(posters.has(posterPath(level)), `${posterPath(level)} not rendered`);
      assert.ok(existsSync(new URL(`../public${posterPath(level)}`, import.meta.url)), `${posterPath(level)} missing on disk (npm run render:medals)`);
    }
  }
});
