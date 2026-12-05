// Stats sport filter: "all" or a list of sports. Older settings stored one sport name.

export function cleanSportFilter(value) {
  if (typeof value === "string") return value && value !== "all" ? [value] : "all";
  if (Array.isArray(value)) {
    const sports = [...new Set(value.filter(s => typeof s === "string" && s && s !== "all"))];
    return sports.length ? sports : "all";
  }
  return "all";
}

/** The chosen sports that still have sessions, in `available` order; [] means all sports. */
export function selectedSports(value, available) {
  const chosen = cleanSportFilter(value);
  if (chosen === "all") return [];
  const set = new Set(chosen);
  return available.filter(s => set.has(s));
}

/** Add or remove one sport. Choosing every sport, or none, means "all". */
export function toggleSportFilter(value, sport, available) {
  const current = selectedSports(value, available);
  const next = current.includes(sport) ? current.filter(s => s !== sport) : [...current, sport];
  return next.length === 0 || next.length === available.length ? "all" : next;
}

export function sportFilterLabel(selected) {
  if (selected.length === 0) return "All types";
  if (selected.length === 1) return selected[0];
  return `${selected.length} sports`;
}
