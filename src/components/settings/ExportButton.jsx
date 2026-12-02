import { Button } from "@/components/ui/button";
import { format } from "date-fns";
import { Download } from "lucide-react";
import { escapeHtml } from "@/lib/escapeHtml";
import { logKey } from "@/lib/dates";

/** Excel-readable (.xls HTML table) export of workout logs. View-only: it can't be restored. */
export default function ExportButton({ logs }) {
  const handleExport = () => {
    const sorted = [...logs].sort((a, b) => logKey(b).localeCompare(logKey(a)));

    const rows = sorted.map((l) => {
      const dateStr = logKey(l);
      const dayName = new Date(dateStr + "T00:00:00").toLocaleDateString("en-US", { weekday: "long" });
      return `<tr><td>${escapeHtml(l.exercise)}</td><td style="mso-number-format:'Short Date';">${dateStr}</td><td>${dayName}</td><td>${l.distance ?? ""}</td><td>${l.minutes ?? ""}</td><td>${l.reps ?? ""}</td></tr>`;
    });

    const html = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="UTF-8"></head><body><table border="1"><tr><th style="background:#e0f2fe;font-weight:bold;">Exercise</th><th style="background:#e0f2fe;font-weight:bold;">Date</th><th style="background:#e0f2fe;font-weight:bold;">Day</th><th style="background:#e0f2fe;font-weight:bold;">Distance (m)</th><th style="background:#e0f2fe;font-weight:bold;">Time (min)</th><th style="background:#e0f2fe;font-weight:bold;">Reps</th></tr>${rows.join("")}</table></body></html>`;

    const blob = new Blob([html], { type: "application/vnd.ms-excel" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `pulsetrack-workouts-${format(new Date(), "yyyy-MM-dd")}.xls`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <Button variant="outline" onClick={handleExport} className="rounded-xl">
      <Download className="w-4 h-4 mr-2" />
      Export to Excel
    </Button>
  );
}