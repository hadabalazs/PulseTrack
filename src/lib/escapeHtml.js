const ENTITIES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

/** Escape text before inserting it into generated HTML (e.g. the Excel export). */
export function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, ch => ENTITIES[ch]);
}
