import { Component } from "react";
import { format } from "date-fns";
import { STORAGE_KEYS } from "@/lib/storageKeys";
import { buildBackup } from "@/lib/backup";

/**
 * Download everything PulseTrack has stored as a normal backup that Settings can restore.
 * Nothing is cleaned here; `raw` keeps the exact stored text too, in case a value can't be parsed.
 */
function downloadRawData() {
  const raw = {}, sections = {};
  for (const [section, key] of Object.entries(STORAGE_KEYS)) {
    try { raw[key] = localStorage.getItem(key); } catch { raw[key] = null; }
    try { sections[section] = raw[key] == null ? null : JSON.parse(raw[key]); } catch { sections[section] = null; }
  }
  const backup = { ...buildBackup({ ...sections, logs: Array.isArray(sections.logs) ? sections.logs : [] }), raw };
  const url = URL.createObjectURL(new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" }));
  const a = document.createElement("a");
  a.href = url; a.download = `pulsetrack-backup-${format(new Date(), "yyyy-MM-dd")}-recovery.json`; a.click();
  URL.revokeObjectURL(url);
}

/** Last-resort screen: a render error must never leave the app blank with no way out. */
export default class AppErrorBoundary extends Component {
  state = { error: null };
  static getDerivedStateFromError(error) { return { error }; }
  componentDidCatch(error, info) { console.error("PulseTrack crashed", error, info?.componentStack); }
  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-background text-foreground">
        <div className="max-w-md w-full rounded-2xl border bg-card p-6 space-y-4 text-center">
          <h1 className="font-display text-xl font-bold">Something went wrong</h1>
          <p className="text-sm text-muted-foreground">PulseTrack hit an unexpected error. Your data is still stored on this device. Download a copy before trying anything else.</p>
          <div className="flex flex-col gap-2">
            <button type="button" onClick={downloadRawData} className="h-10 rounded-xl border text-sm font-medium hover:bg-muted">Download my data</button>
            <button type="button" onClick={() => window.location.reload()} className="h-10 rounded-xl bg-primary text-primary-foreground text-sm font-medium">Reload</button>
          </div>
          <p className="text-xs text-muted-foreground break-words">{String(this.state.error?.message || this.state.error)}</p>
        </div>
      </div>
    );
  }
}
