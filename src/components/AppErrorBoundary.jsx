import { Component } from "react";

const STORAGE_KEYS = ["workout_tracker_logs", "pulsetrack_app_settings", "pulsetrack_cost_tracker", "pulsetrack_tracker_sports", "pulsetrack_custom_sports"];

/** Download everything PulseTrack has stored, untouched, so nothing is lost while recovering. */
function downloadRawData() {
  const data = {};
  for (const key of STORAGE_KEYS) {
    try { data[key] = localStorage.getItem(key); } catch { data[key] = null; }
  }
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
  const a = document.createElement("a");
  a.href = url; a.download = "pulsetrack-raw-data.json"; a.click();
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
