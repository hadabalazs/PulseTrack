// Rows on the weekly tracker. Removing, hiding or collapsing a row never touches logged sessions.

/** Keep valid rows; `collapsed` and `hidden` are optional booleans (older data has neither). */
export function cleanTrackerSports(value, fallback) {
  const rows = Array.isArray(value)
    ? value.filter(s => s && typeof s.id === "string" && typeof s.sport === "string" && s.sport)
      .map(({ id, sport, collapsed, hidden }) => ({ id, sport, ...(collapsed === true && { collapsed: true }), ...(hidden === true && { hidden: true }) }))
    : [];
  if (!rows.length) return fallback;
  // At least one row stays visible so the tracker is never empty.
  return rows.some(s => !s.hidden) ? rows : rows.map((s, i) => (i === 0 ? { id: s.id, sport: s.sport, ...(s.collapsed && { collapsed: true }) } : s));
}

export const visibleTrackerSports = rows => rows.filter(s => !s.hidden);
export const hiddenTrackerSports = rows => rows.filter(s => s.hidden);

/** Set or clear a row's flag. Hiding the last visible row is refused. */
export function setTrackerFlag(rows, id, flag, on) {
  const row = rows.find(s => s.id === id);
  if (!row || !!row[flag] === on) return rows;
  if (flag === "hidden" && on && visibleTrackerSports(rows).length <= 1) return rows;
  return rows.map(s => {
    if (s.id !== id) return s;
    const next = { ...s };
    if (on) next[flag] = true; else delete next[flag];
    return next;
  });
}

/** Remove a row (its sessions stay in the log). The last visible row stays. */
export function removeTrackerRow(rows, id) {
  const row = rows.find(s => s.id === id);
  if (!row || (!row.hidden && visibleTrackerSports(rows).length <= 1)) return rows;
  return rows.filter(s => s.id !== id);
}
