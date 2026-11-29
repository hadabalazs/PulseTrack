import test from 'node:test';
import assert from 'node:assert/strict';
import { hasEnteredDistance, sessionTapIntent, sessionsForDay } from '../src/lib/sessionInteractions.js';
test('only an unchecked day adds; completed distance sessions always require confirmation',()=>{
  assert.equal(sessionTapIntent(null),'add');assert.equal(sessionTapIntent({distance:null}),'remove');
  for(const distance of [0,1,2500,'150']) assert.equal(sessionTapIntent({distance}),'confirm');
  assert.equal(sessionTapIntent({distance:null},'1200'),'confirm');assert.equal(sessionTapIntent({distance:1200},''),'remove');
  for(const distance of [null,undefined,'',NaN,Infinity]) assert.equal(hasEnteredDistance({distance}),false);
});
test('a day with several sessions opens options instead of removing one', () => {
  assert.equal(sessionTapIntent({ distance: null }, undefined, 2), 'options');
  assert.equal(sessionTapIntent({ distance: 500 }, undefined, 3), 'options');
  assert.equal(sessionTapIntent({ distance: null }, undefined, 1), 'remove');
});
test('sessionsForDay keeps same-sport sessions on one day, oldest first', () => {
  const logs = [
    { id: 'b', exercise: 'Swimming', date: '2026-11-02', created_date: '2026-11-02T18:00:00Z' },
    { id: 'a', exercise: 'Swimming', date: '2026-11-02', created_date: '2026-11-02T07:00:00Z' },
    { id: 'c', exercise: 'Running', date: '2026-11-02' },
    { id: 'd', exercise: 'Swimming', date: '2026-11-03' },
  ];
  assert.deepEqual(sessionsForDay(logs, 'Swimming', '2026-11-02').map(l => l.id), ['a', 'b']);
});
