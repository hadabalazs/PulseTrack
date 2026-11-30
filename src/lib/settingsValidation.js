import { isValidLogDate } from "./logValidation.js";
import { setOwn } from "./objects.js";

const isObject = value => !!value && typeof value === "object" && !Array.isArray(value);
const dayOrEmpty = value => (isValidLogDate(value) ? value.slice(0, 10) : "");
const finiteOr = (value, fallback) => (typeof value === "number" && Number.isFinite(value) ? value : fallback);
/** Money fields are strings typed by the user ("" when unset); numbers from old data become strings. */
const moneyText = value => (typeof value === "string" ? value : typeof value === "number" && Number.isFinite(value) ? String(value) : "");

/**
 * Weekly distance goals: { [sport]: [{ value, effectiveFrom }] }, newest first.
 * Old data stored a plain number per sport; it becomes a goal effective from the start.
 * Entries without a positive number or a real date are dropped.
 */
export function cleanGoalHistories(goals) {
  if (!isObject(goals)) return {};
  const out = {};
  for (const [sport, value] of Object.entries(goals)) {
    if (typeof value === "number") {
      if (Number.isFinite(value) && value > 0) setOwn(out, sport, [{ value, effectiveFrom: "2000-01-03" }]);
      continue;
    }
    if (!Array.isArray(value)) continue;
    const history = value
      .filter(h => isObject(h) && typeof h.value === "number" && Number.isFinite(h.value) && h.value > 0 && isValidLogDate(h.effectiveFrom))
      .map(h => ({ ...h, effectiveFrom: h.effectiveFrom.slice(0, 10) }))
      .sort((a, b) => b.effectiveFrom.localeCompare(a.effectiveFrom));
    if (history.length) setOwn(out, sport, history);
  }
  return out;
}

function cleanHistoryEntry(h, index) {
  return {
    ...h,
    archivedId: typeof h.archivedId === "string" && h.archivedId ? h.archivedId : `legacy-${index}`,
    sessionCost: moneyText(h.sessionCost),
    yearlyCost: moneyText(h.yearlyCost),
    startDate: dayOrEmpty(h.startDate),
    endDate: dayOrEmpty(h.endDate),
    sessionCount: finiteOr(h.sessionCount, 0),
    totalSpent: finiteOr(h.totalSpent, 0),
    brokeEven: h.brokeEven === true,
  };
}

/**
 * Subscription cost tracker: drop entries without an id and sport name, blank out
 * dates that aren't real days, and make history entries safe to list and delete.
 * Returns null when the value isn't a cost tracker at all.
 */
export function cleanCostTracker(value) {
  if (!isObject(value)) return null;
  const sports = (Array.isArray(value.sports) ? value.sports : [])
    .filter(s => isObject(s) && typeof s.id === "string" && s.id && typeof s.sport === "string" && s.sport)
    .map(s => {
      const seen = new Set();
      const history = (Array.isArray(s.history) ? s.history : [])
        .filter(isObject)
        .map(cleanHistoryEntry)
        .filter(h => !seen.has(h.archivedId) && seen.add(h.archivedId));
      return {
        ...s,
        sessionCost: moneyText(s.sessionCost),
        yearlyCost: moneyText(s.yearlyCost),
        startDate: dayOrEmpty(s.startDate),
        endDate: dayOrEmpty(s.endDate),
        history,
      };
    });
  const ids = new Set();
  return {
    ...value,
    view: value.view === "separate" ? "separate" : "merged",
    open: value.open === true,
    sports: sports.filter(s => !ids.has(s.id) && ids.add(s.id)),
  };
}
