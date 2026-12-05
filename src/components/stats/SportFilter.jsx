import { useEffect, useRef, useState } from "react";
import { ChevronDown, Check, ListFilter } from "lucide-react";
import { cn } from "@/lib/utils";
import { useIsMobile } from "@/hooks/use-mobile";
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle, DrawerTrigger } from "@/components/ui/drawer";
import { sportFilterLabel } from "@/lib/sportFilter";

export const SPORT_COLOURS = ["hsl(var(--primary))","#f97316","#22c55e","#a855f7","#ec4899","#14b8a6","#eab308","#ef4444","#3b82f6"];

function colourFor(sport, sports) {
  const idx = sports.indexOf(sport);
  return SPORT_COLOURS[(idx >= 0 ? idx : 0) % SPORT_COLOURS.length];
}

/** Choose any number of sports; none selected means all. */
function Options({ sports, selected, onToggle, onAll, large }) {
  const row = cn("w-full flex items-center gap-2.5 rounded-xl font-medium transition-colors select-none", large ? "px-4 py-3.5 text-base" : "px-3 py-2.5 text-sm");
  const box = (on) => (
    <span className={cn("w-5 h-5 shrink-0 rounded-md border-2 flex items-center justify-center", on ? "bg-primary border-primary text-primary-foreground" : "border-muted-foreground/40")}>
      {on && <Check className="w-3 h-3" strokeWidth={3} />}
    </span>
  );
  return <>
    <button type="button" role="menuitemcheckbox" aria-checked={selected.length === 0} onClick={onAll} className={cn(row, "hover:bg-muted")}>
      {box(selected.length === 0)}<span className="flex-1 text-left">All types</span>
    </button>
    {sports.map(s => {
      const on = selected.includes(s);
      return (
        <button key={s} type="button" role="menuitemcheckbox" aria-checked={on} onClick={() => onToggle(s)} className={cn(row, "hover:bg-muted")}>
          {box(on)}
          <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: colourFor(s, sports) }} />
          <span className="flex-1 text-left truncate">{s}</span>
        </button>
      );
    })}
  </>;
}

export default function SportFilter({ sports, selected, onToggle, onAll }) {
  const isMobile = useIsMobile();
  const [open, setOpen] = useState(false);
  const rootRef = useRef(null);

  // Desktop dropdown: close on outside click or Escape.
  useEffect(() => {
    if (!open || isMobile) return;
    const onPointer = (e) => { if (!rootRef.current?.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === "Escape") { setOpen(false); rootRef.current?.querySelector("button")?.focus(); } };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("pointerdown", onPointer); document.removeEventListener("keydown", onKey); };
  }, [open, isMobile]);

  if (sports.length === 0) return null;

  const label = sportFilterLabel(selected);
  const dots = selected.slice(0, 3);

  const trigger = (
    <button type="button" aria-haspopup="true" aria-expanded={open} aria-label={`Workout types: ${label}`}
      onClick={isMobile ? undefined : () => setOpen(v => !v)}
      className="inline-flex items-center gap-2 h-9 pl-3 pr-2.5 min-w-0 max-w-full rounded-xl border bg-card text-sm font-medium hover:border-primary/30 transition-colors select-none">
      <ListFilter className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
      {dots.length > 0 && <span className="flex -space-x-0.5 shrink-0">{dots.map(s => <span key={s} className="w-2 h-2 rounded-full ring-1 ring-card" style={{ background: colourFor(s, sports) }} />)}</span>}
      <span className="truncate min-w-0 max-w-[140px]">{label}</span>
      <ChevronDown className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
    </button>
  );

  if (!isMobile) {
    return (
      <div ref={rootRef} className="relative min-w-0">
        {trigger}
        {open && (
          <div role="menu" aria-label="Workout types" className="absolute right-0 top-full mt-1 z-50 w-60 max-h-80 overflow-y-auto rounded-xl border bg-popover text-popover-foreground shadow-lg p-1">
            <Options sports={sports} selected={selected} onToggle={onToggle} onAll={() => { onAll(); setOpen(false); }} />
          </div>
        )}
      </div>
    );
  }

  return (
    <Drawer open={open} onOpenChange={setOpen}>
      <DrawerTrigger asChild>{trigger}</DrawerTrigger>
      <DrawerContent>
        <DrawerHeader><DrawerTitle>Workout Types</DrawerTitle></DrawerHeader>
        <p className="px-4 -mt-2 pb-2 text-sm text-muted-foreground">Pick one or more sports.</p>
        <div role="menu" aria-label="Workout types" onPointerDown={e => e.stopPropagation()} data-vaul-no-drag
          className="px-4 space-y-1 max-h-[55dvh] overflow-y-auto overscroll-contain">
          <Options large sports={sports} selected={selected} onToggle={onToggle} onAll={() => { onAll(); setOpen(false); }} />
        </div>
        <div className="px-4 pt-3 pb-[max(2rem,env(safe-area-inset-bottom))]">
          <button type="button" onClick={() => setOpen(false)} className="w-full py-3 rounded-xl bg-primary text-primary-foreground font-medium">Done</button>
        </div>
      </DrawerContent>
    </Drawer>
  );
}
