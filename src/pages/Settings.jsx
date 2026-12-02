import { useState, useRef } from "react";
import { format } from "date-fns";
import { useWorkoutLogs } from "@/lib/useWorkoutLogs";
import { buildBackup, parseBackup, planRestore, applyWrites } from "@/lib/backup";
import { STORAGE_KEYS } from "@/lib/storageKeys";
import { readJSON } from "@/lib/storage";
import { useAppSettings } from "@/lib/useAppSettings";
import { Button } from "@/components/ui/button";
import { Trash2, Moon, Smartphone, Dumbbell, Download, Upload, CheckCircle, AlertCircle, Ruler, Share2, FileSpreadsheet } from "lucide-react";
import { cn } from "@/lib/utils";
import CustomSportsSettings from "@/components/settings/CustomSportsSettings";
import ExportButton from "@/components/settings/ExportButton";
import ExcludedWeeksSettings from "@/components/settings/ExcludedWeeksSettings";

function Toggle({ checked, onChange, label }) {
  return (
    <button type="button" role="switch" aria-label={label} aria-checked={checked} onClick={() => onChange(!checked)}
      className={cn("relative inline-flex h-6 w-11 shrink-0 rounded-full border-2 border-transparent transition-colors duration-200 focus:outline-none select-none", checked?"bg-primary":"bg-muted")}>
      <span className={cn("pointer-events-none inline-block h-5 w-5 rounded-full bg-white shadow-md transform transition-transform duration-200", checked?"translate-x-5":"translate-x-0")}/>
    </button>
  );
}

/** Snapshot of everything stored on this device, read fresh from storage. */
function readStoredData() {
  const data = {};
  for (const [section, key] of Object.entries(STORAGE_KEYS)) data[section] = readJSON(key, null);
  return data;
}

function buildBackupFile(logs) {
  const filename = `pulsetrack-backup-${format(new Date(), "yyyy-MM-dd")}.json`;
  const content = JSON.stringify(buildBackup({ ...readStoredData(), logs }), null, 2);
  const blob = new Blob([content], { type: "application/json" });
  return { filename, content, blob };
}

export default function Settings() {
  const { logs, clearAll } = useWorkoutLogs();
  const { appSettings, updateSetting, toggleExcludedWeek } = useAppSettings();
  const [confirmingClear, setConfirmingClear] = useState(false);
  const [importStatus, setImportStatus] = useState(null);
  const [importMessage, setImportMessage] = useState("");
  const [importMode, setImportMode] = useState(null);
  const [pendingLogs, setPendingLogs] = useState(null);
  const [restoring, setRestoring] = useState(false);
  const [shareStatus, setShareStatus] = useState(null);
  const [shareMessage, setShareMessage] = useState("");
  const fileInputRef = useRef(null);

  const handleExportData = () => {
    const { filename, blob } = buildBackupFile(logs);
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href=url; a.download=filename; a.click(); URL.revokeObjectURL(url);
  };

  const handleShareBackup = async () => {
    setShareStatus(null); setShareMessage("");
    const { filename, blob } = buildBackupFile(logs);
    const file = new File([blob], filename, { type: "application/json" });
    const canShareFiles = typeof navigator.canShare === "function" && navigator.canShare({ files: [file] });

    if (navigator.share && canShareFiles) {
      try {
        await navigator.share({
          files: [file],
          title: "PulseTrack Backup",
          text: `PulseTrack backup — ${logs.length} workout${logs.length !== 1 ? "s" : ""}`,
        });
      } catch (err) {
        if (err?.name !== "AbortError") {
          setShareStatus("error");
          setShareMessage("Couldn't open the share sheet. Falling back to download.");
          handleExportData();
        }
      }
    } else {
      setShareStatus("info");
      setShareMessage("Sharing files isn't supported in this browser — downloaded instead.");
      handleExportData();
    }
  };

  const handleFileSelect = (e) => {
    const file=e.target.files?.[0]; if(!file)return;
    setImportStatus(null); setImportMessage("");
    const reader=new FileReader();
    reader.onload=(ev)=>{
      try{
        setPendingLogs(parseBackup(JSON.parse(ev.target.result)));setImportMode("choose");
      }catch(err){setImportStatus("error");setImportMessage(err instanceof SyntaxError?"Could not read the backup file.":err.message);}
    };
    reader.readAsText(file); e.target.value="";
  };

  const handleImport = (mode) => {
    if(!pendingLogs)return;
    const invalid = pendingLogs.skipped;
    const invalidNote = invalid ? ` ${invalid} invalid entr${invalid === 1 ? "y was" : "ies were"} ignored.` : "";
    const { writes, added, skipped } = planRestore(mode, pendingLogs, { ...readStoredData(), logs });
    let saved = false;
    try { saved = applyWrites(writes, STORAGE_KEYS, window.localStorage); } catch { saved = false; }
    const settingsNote = mode === "replace"
      ? (pendingLogs.settings ? " Settings restored." : " This backup has no settings, so yours were kept.")
      : (pendingLogs.settings ? " Custom sports and excluded weeks were combined; other settings kept." : "");
    const message = mode === "replace"
      ? `Restored ${added} workout logs.${settingsNote}${invalidNote} Refreshing…`
      : `Merged ${added} new logs (${skipped} already on this device skipped).${settingsNote}${invalidNote} Refreshing…`;
    setPendingLogs(null);setImportMode(null);
    if(!saved){setImportStatus("error");setImportMessage("Couldn't save the restored data, so nothing was changed. Browser storage may be full or unavailable.");return;}
    // This page still holds the old settings in memory; lock it so nothing writes them back before the reload.
    setRestoring(true);
    setImportStatus("success");setImportMessage(message);
    setTimeout(()=>window.location.reload(),1800);
  };

  return (
    <div className="space-y-6">
      {restoring&&<div role="status" className="fixed inset-x-0 top-20 z-50 mx-auto w-fit max-w-[90vw] flex items-center gap-2 rounded-full bg-green-600 text-white px-4 py-2 text-sm shadow-lg"><CheckCircle className="w-4 h-4 shrink-0"/>{importMessage}</div>}
      <div inert={restoring ? "" : undefined} aria-busy={restoring} className={cn("space-y-6", restoring && "opacity-60 pointer-events-none")}>
      <div><h1 className="font-display text-2xl font-bold tracking-tight">Settings</h1><p className="text-sm text-muted-foreground mt-1">Manage your app preferences and data</p></div>

      <CustomSportsSettings />

      <div className="rounded-2xl bg-card border p-6 space-y-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0"><Ruler className="w-5 h-5 text-primary"/></div>
          <div className="flex-1"><h3 className="font-display font-semibold">Tracking Options</h3><p className="text-sm text-muted-foreground mt-1">Customise what data you log per session.</p></div>
        </div>
        <div className="flex items-center justify-between py-1">
          <div><p className="text-sm font-medium">Track distance (metres)</p><p className="text-xs text-muted-foreground mt-0.5">Log exercise distance and see distance stats</p></div>
          <Toggle label="Track distance (metres)" checked={appSettings.trackDistance} onChange={v=>updateSetting("trackDistance",v)}/>
        </div>
      </div>

      <div className="rounded-2xl bg-card border p-6 space-y-4">
        <div><h3 className="font-display font-semibold">Session Highlights</h3><p className="text-sm text-muted-foreground mt-1">Hold a checked session on the tracker to highlight it or exclude its payment.</p></div>
        <div className="flex items-center justify-between gap-3">
          <div><p className="text-sm font-medium">Show highlighted outlines</p><p className="text-xs text-muted-foreground mt-0.5">Hiding outlines keeps your marked sessions saved.</p></div>
          <Toggle label="Show highlighted outlines" checked={appSettings.showSessionHighlights} onChange={v => updateSetting("showSessionHighlights", v)} />
        </div>
        <label className="flex items-center justify-between gap-3 text-sm font-medium">
          Outline color
          <input type="color" value={appSettings.sessionHighlightColor}
            onChange={e => updateSetting("sessionHighlightColor", e.target.value)}
            className="h-10 w-14 rounded-lg border bg-background cursor-pointer" />
        </label>
      </div>

      <ExcludedWeeksSettings weeks={appSettings.excludedWeeks} onRemove={toggleExcludedWeek} />

      <div className="rounded-2xl bg-card border p-6 space-y-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center shrink-0"><Smartphone className="w-5 h-5 text-primary"/></div>
          <div><h3 className="font-display font-semibold">Local Storage</h3><p className="text-sm text-muted-foreground mt-1">Your workout data is stored entirely on this device. Currently storing <span className="font-medium text-foreground">{logs.length}</span> workout{logs.length!==1?"s":""}.</p></div>
        </div>
      </div>

      <div className="rounded-2xl bg-card border p-6 space-y-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-purple-50 dark:bg-purple-950/30 flex items-center justify-center shrink-0"><Moon className="w-5 h-5 text-purple-500"/></div>
          <div><h3 className="font-display font-semibold">Appearance</h3><p className="text-sm text-muted-foreground mt-1">Dark mode follows your system preference.</p></div>
        </div>
      </div>

      <div className="rounded-2xl bg-card border p-6 space-y-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-50 dark:bg-blue-950/30 flex items-center justify-center shrink-0"><Download className="w-5 h-5 text-blue-500"/></div>
          <div className="flex-1"><h3 className="font-display font-semibold">Backup & Restore</h3><p className="text-sm text-muted-foreground mt-1">Back up your workouts and all settings, or restore them on another device or app install.</p></div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={handleShareBackup} className="select-none"><Share2 className="w-4 h-4 mr-2"/>Share Backup</Button>
          <Button variant="outline" onClick={handleExportData} className="select-none"><Download className="w-4 h-4 mr-2"/>Download Backup</Button>
          <Button variant="outline" onClick={()=>fileInputRef.current?.click()} className="select-none"><Upload className="w-4 h-4 mr-2"/>Restore from Backup</Button>
          <input ref={fileInputRef} type="file" accept=".json,application/json" className="hidden" onChange={handleFileSelect}/>
        </div>
        <p className="text-xs text-muted-foreground -mt-1">
          Backups include workouts, preferences, weekly goals, excluded weeks, subscription costs, tracker sports and custom sports. <strong>Share Backup</strong> opens your device's share sheet so you can send the file to yourself.
        </p>
        {shareStatus==="info"&&<div className="flex items-center gap-2 text-sm text-muted-foreground"><Download className="w-4 h-4 shrink-0"/>{shareMessage}</div>}
        {shareStatus==="error"&&<div className="flex items-center gap-2 text-sm text-destructive"><AlertCircle className="w-4 h-4 shrink-0"/>{shareMessage}</div>}
        {importMode==="choose"&&pendingLogs&&<div className="rounded-xl border bg-muted/40 p-4 space-y-3">
          <p className="text-sm font-medium">Found <span className="text-foreground">{pendingLogs.logs.length}</span> workout logs{pendingLogs.settings ? " and settings" : ""}{pendingLogs.skipped ? ` (${pendingLogs.skipped} invalid entries will be ignored)` : ""}. How would you like to import?</p>
          <div className="flex flex-wrap gap-2"><Button size="sm" onClick={()=>handleImport("merge")} className="select-none">Merge with existing</Button><Button size="sm" variant="destructive" onClick={()=>handleImport("replace")} className="select-none">Replace all data</Button><Button size="sm" variant="ghost" onClick={()=>{setPendingLogs(null);setImportMode(null);}} className="select-none">Cancel</Button></div>
          <p className="text-xs text-muted-foreground"><strong>Merge</strong> keeps everything here and adds backup sessions that aren't already on this device (matched by ID){pendingLogs.settings ? ", plus any custom sports and excluded weeks" : ""}.<br/><strong>Replace</strong> wipes current workouts and restores the backup{pendingLogs.settings ? ", including its settings" : " (settings here are kept: this older backup has none)"}.</p>
          {pendingLogs.logs.length===0&&logs.length>0&&<p className="flex items-start gap-2 text-xs text-destructive"><AlertCircle className="w-4 h-4 shrink-0"/>This backup has no workouts. Replace would delete all {logs.length} workout{logs.length!==1?"s":""} on this device.</p>}
        </div>}
        {importStatus==="success"&&<div className="flex items-center gap-2 text-sm text-green-600 dark:text-green-400"><CheckCircle className="w-4 h-4 shrink-0"/>{importMessage}</div>}
        {importStatus==="error"&&<div className="flex items-center gap-2 text-sm text-destructive"><AlertCircle className="w-4 h-4 shrink-0"/>{importMessage}</div>}
      </div>

      <div className="rounded-2xl bg-card border p-6 space-y-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 flex items-center justify-center shrink-0"><FileSpreadsheet className="w-5 h-5 text-emerald-500"/></div>
          <div className="flex-1"><h3 className="font-display font-semibold">Export to Excel</h3><p className="text-sm text-muted-foreground mt-1">Download all {logs.length} workout{logs.length!==1?"s":""} as a spreadsheet (sport, date, day, distance). This is for viewing only and can't be restored.</p></div>
        </div>
        <ExportButton logs={logs} />
      </div>

      <div className="rounded-2xl bg-card border border-destructive/20 p-6 space-y-4">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-destructive/10 flex items-center justify-center shrink-0"><Trash2 className="w-5 h-5 text-destructive"/></div>
          <div className="flex-1"><h3 className="font-display font-semibold text-destructive">Delete All Workouts</h3><p className="text-sm text-muted-foreground mt-1">Permanently delete all {logs.length} workout log{logs.length!==1?"s":""} from this device. Settings, sports and subscriptions are kept.</p></div>
        </div>
        {confirmingClear?<div className="flex gap-2"><Button variant="destructive" onClick={()=>{clearAll();setConfirmingClear(false);}} className="select-none">Yes, delete all workouts</Button><Button variant="outline" onClick={()=>setConfirmingClear(false)} className="select-none">Cancel</Button></div>:
          <Button variant="destructive" onClick={()=>setConfirmingClear(true)} className="select-none">Delete All Workouts</Button>}
      </div>

      </div>

      <div className="text-center text-xs text-muted-foreground pt-4 flex items-center justify-center gap-1.5"><Dumbbell className="w-3 h-3"/><span>PulseTrack · PWA Edition</span></div>
    </div>
  );
}
