import test from 'node:test';
import assert from 'node:assert/strict';
import { MEDAL_CATALOG } from '../src/lib/medals/catalog.js';
import { evaluateMedals } from '../src/lib/medals/evaluateMedals.js';
import { medalGuide } from '../src/lib/medals/guide.js';

const ids = guide => guide.sections.flatMap(s => s.series.flatMap(e => e.levels.map(l => l.definition.id)));

test('the guide lists every medal in the catalog', () => {
  const guide = medalGuide([]);
  const listed = new Set(ids(guide));
  for (const definition of MEDAL_CATALOG) assert.ok(listed.has(definition.id), `${definition.id} missing from the guide`);
  assert.equal(guide.unlocked, 0);
  assert.equal(guide.total, ids(guide).length);
});

test('distance ladders are shown per sport, with a general one for other sports', () => {
  const distance = medalGuide([]).sections.find(s => s.id === 'distance');
  assert.deepEqual(distance.series.map(e => e.label), ['Running', 'Walking', 'Cycling', 'Swimming', 'Every other sport']);
  assert.deepEqual(distance.series.at(-1).levels.map(l => [l.definition.value, l.definition.metal]), [[10, 'bronze'], [50, 'silver'], [100, 'gold'], [500, 'platinum'], [1000, 'diamond']]);
});

test('earned counts come from the right scopes', () => {
  const now = new Date(2026, 11, 31, 12);
  const logs = [
    { id: 'a', date: '2026-10-05', exercise: 'Football', distance: 6000 }, { id: 'b', date: '2026-10-05', exercise: 'Football', distance: 6000 },
    { id: 'c', date: '2026-10-06', exercise: 'Yoga' }, { id: 'd', date: '2026-10-06', exercise: 'Yoga' },
    { id: 'e', date: '2026-10-06', exercise: 'Running', distance: 5000 },
  ];
  const guide = medalGuide(evaluateMedals(logs, now));
  const level = id => guide.sections.flatMap(s => s.series.flatMap(e => e.levels)).find(l => l.definition.id === id);
  const count = (sectionId, label, id) => guide.sections.find(s => s.id === sectionId).series.find(e => e.label === label).levels.find(l => l.definition.id === id).count;
  assert.equal(level('double-session').count, 2);
  assert.equal(level('multi-sport-day').count, 1);
  assert.equal(level('active-1').count, 1);
  assert.equal(count('distance', 'Every other sport', 'distance-10'), 1);
  assert.equal(count('distance', 'Running', 'distance-25'), 0);
  assert.ok(guide.unlocked > 0 && guide.unlocked < guide.total);
});
