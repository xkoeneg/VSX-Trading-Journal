import { Maximize2, Minimize2, Pin, PinOff, X } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { desktopInvoke } from "@/lib/desktop";
import { cn } from "@/lib/utils";

/**
 * The top strip of the chart window. In the Windows app the window has no title bar, so this is it:
 * press and drag to move, the arrows make the card small / big, the pin turns "always on top" on
 * or off, the cross closes. In a browser popup (`npm run dev`) only the size button is drawn.
 */
export function TrayHeader({
  title,
  subtitle,
  inApp,
  mini,
  onToggleSize,
}: {
  title: string;
  subtitle?: string;
  inApp: boolean;
  mini: boolean;
  onToggleSize: () => void;
}) {
  const [pinned, setPinned] = useState(true);
  useEffect(() => {
    if (!inApp) return;
    desktopInvoke<boolean>("window_is_pinned")
      .then(setPinned)
      .catch(() => undefined);
  }, [inApp]);

  async function togglePin() {
    try {
      await desktopInvoke("window_set_pinned", { pinned: !pinned });
      setPinned(!pinned);
    } catch {
      toast.error("Couldn't change always on top.");
    }
  }

  return (
    <div
      onMouseDown={(e) => {
        if (!inApp || e.button !== 0 || (e.target as HTMLElement).closest("button")) return;
        void desktopInvoke("window_drag").catch(() => undefined);
      }}
      className={cn(
        "flex shrink-0 items-center justify-between gap-2 border-b bg-card/60 pr-1 pl-3 select-none",
        mini ? "h-8" : "h-9",
        inApp && "cursor-grab",
      )}
    >
      <div className="flex min-w-0 items-baseline gap-2">
        <span className="truncate text-xs font-semibold tracking-wide">{title}</span>
        {subtitle && (
          <span className="hidden truncate text-[11px] text-muted-foreground min-[280px]:inline">
            {subtitle}
          </span>
        )}
      </div>
      <div className="flex shrink-0 items-center gap-0.5">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-7 text-muted-foreground"
          aria-label={mini ? "Show the full card" : "Make the card small"}
          title={mini ? "Show the full card" : "Make the card small"}
          onClick={onToggleSize}
        >
          {mini ? <Maximize2 className="size-3.5" /> : <Minimize2 className="size-3.5" />}
        </Button>
        {inApp && (
          <>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className={cn("size-7", pinned ? "text-primary" : "text-muted-foreground")}
              aria-label="Always on top"
              title={
                pinned
                  ? "Always on top: on (click to turn off)"
                  : "Always on top: off (click to turn on)"
              }
              onClick={() => void togglePin()}
            >
              {pinned ? <Pin className="size-4" /> : <PinOff className="size-4" />}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-7 text-muted-foreground"
              aria-label="Close"
              title="Close (Ctrl+Alt+T opens it again)"
              onClick={() => void desktopInvoke("window_close").catch(() => undefined)}
            >
              <X className="size-4" />
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
