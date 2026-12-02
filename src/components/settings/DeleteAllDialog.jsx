import { useRef, useState } from "react";
import { AlertTriangle } from "lucide-react";
import Modal from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

export const CONFIRM_WORD = "delete";

/** Deleting every workout can't be undone, so the user types "delete" before the button works. */
export default function DeleteAllDialog({ count, origin, onDelete, onClose }) {
  const [typed, setTyped] = useState("");
  const inputRef = useRef(null);
  const confirmed = typed.trim().toLowerCase() === CONFIRM_WORD;
  const submit = e => { e.preventDefault(); if (confirmed) onDelete(); };

  return (
    <Modal open onClose={onClose} returnFocus={origin} initialFocus={inputRef} title="Delete all workouts?"
      description={`This permanently deletes all ${count} workout log${count !== 1 ? "s" : ""} on this device. It can't be undone.`}>
      <form onSubmit={submit} className="space-y-4">
        <p className="flex items-start gap-2 rounded-xl bg-destructive/10 p-3 text-sm text-destructive">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          Download a backup first if you might want them back. Settings, sports and subscriptions are kept.
        </p>
        <label className="block text-sm font-medium">
          Type <span className="font-mono font-bold">{CONFIRM_WORD}</span> to confirm
          <input ref={inputRef} type="text" value={typed} onChange={e => setTyped(e.target.value)} autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false}
            className="mt-2 w-full rounded-xl border bg-background px-3 py-2.5 text-base focus:outline-none focus:ring-2 focus:ring-destructive" />
        </label>
        <div className="grid grid-cols-2 gap-2">
          <Button type="button" variant="outline" onClick={onClose} className="select-none">Cancel</Button>
          <Button type="submit" variant="destructive" disabled={!confirmed} className="select-none">Delete</Button>
        </div>
      </form>
    </Modal>
  );
}
