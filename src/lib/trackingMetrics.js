import { ownValue, setOwn } from "./objects.js";

/**
 * What a session logs besides "done": nothing, distance (metres), time (minutes) or reps.
 * Each metric has its own log field, so switching a sport's metric never loses values.
 */
export const METRICS = Object.freeze({
  none: { key: "none", label: "None", field: null },
  distance: { key: "distance", label: "Distance", field: "distance", unit: "m", long: "metres", phrase: "distance in metres" },
  time: { key: "time", label: "Time", field: "minutes", unit: "min", long: "minutes", phrase: "time in minutes" },
  reps: { key: "reps", label: "Reps", field: "reps", unit: "reps", long: "reps", phrase: "number of reps" },
});
export const METRIC_KEYS = Object.freeze(Object.keys(METRICS));
export const METRIC_FIELDS = Object.freeze(METRIC_KEYS.map(key => METRICS[key].field).filter(Boolean));

const isMetric = value => typeof value === "string" && Object.prototype.hasOwnProperty.call(METRICS, value);

/**
 * Cleans the tracking settings. Older settings only had `trackDistance` (true / false):
 * it becomes the default metric. Unknown metrics and per-sport entries are dropped.
 */
export function cleanTracking(settings) {
  const source = settings && typeof settings === "object" ? settings : {};
  const trackingMetric = isMetric(source.trackingMetric) ? source.trackingMetric : source.trackDistance === true ? "distance" : "none";
  const sportMetrics = {};
  const raw = source.sportMetrics;
  if (raw && typeof raw === "object" && !Array.isArray(raw)) {
    for (const [sport, metric] of Object.entries(raw)) if (sport.trim() && isMetric(metric)) setOwn(sportMetrics, sport, metric);
  }
  return { trackingMetric, sportMetrics };
}

/** The metric a sport logs: its own setting, otherwise the default for all sports. */
export function metricFor(settings, sport) {
  const own = ownValue(settings?.sportMetrics, sport);
  if (isMetric(own)) return own;
  return isMetric(settings?.trackingMetric) ? settings.trackingMetric : "none";
}

/** Set (or with null, clear) one sport's own metric. Returns a new sportMetrics object. */
export function withSportMetric(sportMetrics, sport, metric) {
  const next = {};
  for (const [key, value] of Object.entries(sportMetrics || {})) if (key !== sport) setOwn(next, key, value);
  if (isMetric(metric)) setOwn(next, sport, metric);
  return next;
}

/**
 * Whether distance stats are worth showing: for one sport, when that sport logs distance;
 * for all sports, when any sport does (by default or its own setting).
 */
export function tracksDistance(settings, sport = null) {
  if (sport != null) return metricFor(settings, sport) === "distance";
  return settings?.trackingMetric === "distance" || Object.values(settings?.sportMetrics || {}).includes("distance");
}

/** A metric value from text typed by the user: whole non-negative numbers, or null when empty. */
export function parseMetricInput(raw) {
  const cleaned = String(raw ?? "").replace(/[^\d]/g, "");
  if (cleaned === "") return null;
  const value = Number(cleaned);
  return Number.isSafeInteger(value) ? value : null;
}

/** Whether a session has any logged value (distance, time or reps). */
export function hasMetricValue(log) {
  return !!log && METRIC_FIELDS.some(field => typeof log[field] === "number" && Number.isFinite(log[field]));
}

/** "5,000 m", "45 min", "12 reps" */
export function formatMetric(metric, value) {
  const info = METRICS[metric];
  return info?.field && value != null ? `${value.toLocaleString()} ${info.unit}` : "";
}

/**
 * A sport's best session in the metric it logs: the highest distance, time or reps.
 * A sport set to "none" falls back to the first metric that has values logged.
 * Returns { metric, value, log } or null when nothing has been logged.
 */
export function bestSession(logs, metric) {
  const order = METRICS[metric]?.field ? [metric] : METRIC_KEYS.filter(key => METRICS[key].field);
  for (const key of order) {
    const field = METRICS[key].field;
    let best = null;
    for (const log of logs) {
      const value = log?.[field];
      if (typeof value === "number" && Number.isFinite(value) && value > 0 && (!best || value > best.value)) best = { metric: key, value, log };
    }
    if (best) return best;
  }
  return null;
}
