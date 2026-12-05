import test from "node:test";
import assert from "node:assert/strict";
import { cleanSportFilter, selectedSports, toggleSportFilter, sportFilterLabel } from "../src/lib/sportFilter.js";

const sports = ["Cycling", "Running", "Swimming"];

test("cleanSportFilter accepts the older single-sport value", () => {
  assert.equal(cleanSportFilter("all"), "all");
  assert.equal(cleanSportFilter(undefined), "all");
  assert.equal(cleanSportFilter(""), "all");
  assert.deepEqual(cleanSportFilter("Running"), ["Running"]);
  assert.deepEqual(cleanSportFilter(["Running", "Running", 3, "all", "Swimming"]), ["Running", "Swimming"]);
  assert.equal(cleanSportFilter([]), "all");
});

test("selectedSports drops sports with no sessions and keeps list order", () => {
  assert.deepEqual(selectedSports("all", sports), []);
  assert.deepEqual(selectedSports(["Swimming", "Gone", "Cycling"], sports), ["Cycling", "Swimming"]);
  assert.deepEqual(selectedSports("Gone", sports), []);
});

test("toggleSportFilter adds and removes; none or every sport means all", () => {
  assert.deepEqual(toggleSportFilter("all", "Running", sports), ["Running"]);
  assert.deepEqual(toggleSportFilter(["Running"], "Swimming", sports), ["Running", "Swimming"]);
  assert.equal(toggleSportFilter(["Running"], "Running", sports), "all");
  assert.equal(toggleSportFilter(["Running", "Swimming"], "Cycling", sports), "all");
});

test("sportFilterLabel", () => {
  assert.equal(sportFilterLabel([]), "All types");
  assert.equal(sportFilterLabel(["Running"]), "Running");
  assert.equal(sportFilterLabel(["Running", "Swimming"]), "2 sports");
  assert.equal(sportFilterLabel(sports), "3 sports");
});
