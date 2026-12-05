import test from "node:test";
import assert from "node:assert/strict";
import { cleanTrackerSports, setTrackerFlag, removeTrackerRow, visibleTrackerSports, hiddenTrackerSports } from "../src/lib/trackerSports.js";

const FALLBACK = [{ id: "primary", sport: "Swimming" }];
const rows = [{ id: "a", sport: "Swimming" }, { id: "b", sport: "Running" }, { id: "c", sport: "Cycling", hidden: true }];

test("cleanTrackerSports keeps old rows and only true flags", () => {
  assert.deepEqual(cleanTrackerSports([{ id: "a", sport: "Swimming", collapsed: "yes", hidden: false, extra: 1 }], FALLBACK), [{ id: "a", sport: "Swimming" }]);
  assert.deepEqual(cleanTrackerSports([{ id: "a", sport: "Run", collapsed: true }], FALLBACK), [{ id: "a", sport: "Run", collapsed: true }]);
  assert.equal(cleanTrackerSports("nope", FALLBACK), FALLBACK);
  assert.equal(cleanTrackerSports([{ id: 1, sport: "x" }], FALLBACK), FALLBACK);
});

test("cleanTrackerSports shows the first row when every row is hidden", () => {
  const cleaned = cleanTrackerSports([{ id: "a", sport: "Swim", hidden: true }, { id: "b", sport: "Run", hidden: true }], FALLBACK);
  assert.deepEqual(visibleTrackerSports(cleaned).map(s => s.id), ["a"]);
  assert.deepEqual(hiddenTrackerSports(cleaned).map(s => s.id), ["b"]);
});

test("setTrackerFlag hides, shows and collapses rows", () => {
  const hidden = setTrackerFlag(rows, "b", "hidden", true);
  assert.deepEqual(visibleTrackerSports(hidden).map(s => s.id), ["a"]);
  assert.equal(setTrackerFlag(hidden, "a", "hidden", true), hidden, "last visible row stays");
  const shown = setTrackerFlag(hidden, "c", "hidden", false);
  assert.deepEqual(shown.find(s => s.id === "c"), { id: "c", sport: "Cycling" });
  assert.equal(setTrackerFlag(rows, "a", "collapsed", true)[0].collapsed, true);
  assert.equal(setTrackerFlag(rows, "a", "collapsed", false), rows, "no change returns the same list");
});

test("removeTrackerRow keeps the last visible row", () => {
  assert.deepEqual(removeTrackerRow(rows, "b").map(s => s.id), ["a", "c"]);
  const one = removeTrackerRow(rows, "b");
  assert.equal(removeTrackerRow(one, "a"), one);
  assert.deepEqual(removeTrackerRow(one, "c").map(s => s.id), ["a"], "hidden rows can be removed");
});
