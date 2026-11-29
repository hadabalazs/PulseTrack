import { toast } from "@/components/ui/use-toast";

/** Read and parse a JSON value from localStorage; any failure returns `fallback`. */
export function readJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

let warned = false;

/**
 * Persist a JSON value. Returns false (and warns the user once) when storage is
 * full, blocked or unavailable, instead of throwing inside a React state updater.
 */
export function writeJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    warned = false;
    return true;
  } catch {
    if (!warned) {
      warned = true;
      toast({
        variant: "destructive",
        title: "Couldn't save your changes",
        description: "Browser storage is full or unavailable. Download a backup from Settings to keep your data.",
      });
    }
    return false;
  }
}
