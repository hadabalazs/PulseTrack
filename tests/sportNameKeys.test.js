import test from 'node:test';
import assert from 'node:assert/strict';
import { ownValue, setOwn } from '../src/lib/objects.js';
import { distanceTiersFor, GENERIC_DISTANCE_TIERS, medalLevels } from '../src/lib/medals/catalog.js';
import { evaluateMedals, groupMedals } from '../src/lib/medals/evaluateMedals.js';
import { medalGuide } from '../src/lib/medals/guide.js';
import { cleanGoalHistories } from '../src/lib/settingsValidation.js';

// Sport names are user text; these are also built-in properties of every plain object.
const AWKWARD = ['constructor', 'toString', 'hasOwnProperty', 'valueOf', '__proto__'];

test('ownValue ignores inherited properties and setOwn stores "__proto__" as a normal key', () => {
  assert.equal(ownValue({}, 'constructor'), undefined);
  assert.equal(ownValue({ constructor: 1 }, 'constructor'), 1);
  assert.equal(ownValue(null, 'x'), undefined);
  const object = setOwn({}, '__proto__', [1]);
  assert.deepEqual(Object.keys(object), ['__proto__']);
  assert.equal(Object.getPrototypeOf(object), Object.prototype);
  assert.deepEqual(JSON.parse(JSON.stringify(object)), JSON.parse('{"__proto__":[1]}'));
});

test('medals work for sports named like object properties', () => {
  for (const sport of AWKWARD) {
    assert.deepEqual(distanceTiersFor(sport), GENERIC_DISTANCE_TIERS, sport);
    const logs = [1, 2, 3].map(i => ({ id: `${sport}-${i}`, date: '2026-10-05', exercise: sport, distance: 5000 }));
    const awards = evaluateMedals(logs, new Date('2026-11-30T23:59:59'));
    assert.ok(awards.some(a => a.definitionId === 'triple-session' && a.scopeKey === `sport:${sport}`), sport);
    assert.ok(awards.some(a => a.definitionId === 'distance-10'), sport);
    groupMedals(awards);
    assert.ok(medalGuide(awards).unlocked > 0, sport);
    assert.deepEqual(medalLevels('distance-10', `sport:${sport}`).map(d => d.value), GENERIC_DISTANCE_TIERS, sport);
  }
});

test('weekly goals keep sports named like object properties', () => {
  const stored = JSON.parse('{"constructor":[{"value":5000,"effectiveFrom":"2026-01-05"}],"__proto__":[{"value":3000,"effectiveFrom":"2026-01-05"}],"toString":4000}');
  const goals = cleanGoalHistories(stored);
  assert.deepEqual(Object.keys(goals).sort(), ['__proto__', 'constructor', 'toString']);
  assert.equal(ownValue(goals, '__proto__')[0].value, 3000);
  assert.equal(ownValue(goals, 'toString')[0].value, 4000);
  assert.equal(Object.getPrototypeOf(goals), Object.prototype);
  assert.equal(ownValue(cleanGoalHistories({}), 'constructor'), undefined);
});
