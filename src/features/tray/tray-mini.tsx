import { ChevronLeft, ChevronRight, ClipboardPaste } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CHIP_LABELS } from "@/lib/tray";
import { TIMEFRAME_LABELS } from "@/types/trading";
import type { TradeTimeframe } from "@/types/trading";

/**
 * The small card: one timeframe at a time. The arrows (or the name itself) change the timeframe,
 * Paste saves the picture on the clipboard to it, the count goes up (and says "Saved") when it is.
 */
export function TrayMini({
  timeframe,
  count,
  saved,
  busy,
  canPaste,
  onStep,
  onPaste,
}: {
  timeframe: TradeTimeframe;
  count: number;
  saved: boolean;
  busy: boolean;
  canPaste: boolean;
  onStep: (step: 1 | -1) => void;
  onPaste: () => void;
}) {
  return (
    <div className="flex min-h-0 flex-1 items-center gap-1 px-1.5 min-[280px]:gap-1.5 min-[280px]:px-2">
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="size-8 shrink-0"
        aria-label="Previous timeframe"
        title="Previous timeframe"
        onClick={() => onStep(-1)}
      >
        <ChevronLeft className="size-4" />
      </Button>
      <button
        type="button"
        onClick={() => onStep(1)}
        title={`${TIMEFRAME_LABELS[timeframe]}: click for the next timeframe`}
        className="flex h-8 min-w-0 flex-1 items-center justify-center gap-2 rounded-lg border bg-muted/50 px-2 text-sm font-semibold transition-colors hover:bg-muted"
      >
        <span className="truncate">{CHIP_LABELS[timeframe]}</span>
        <span className="num shrink-0 text-xs font-medium text-muted-foreground">
          {saved ? "Saved ✓" : count}
        </span>
      </button>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="size-8 shrink-0"
        aria-label="Next timeframe"
        title="Next timeframe"
        onClick={() => onStep(1)}
      >
        <ChevronRight className="size-4" />
      </Button>
      <Button
        type="button"
        size="sm"
        className="shrink-0"
        disabled={busy || !canPaste}
        aria-label={`Paste to ${TIMEFRAME_LABELS[timeframe]}`}
        title={`Paste to ${TIMEFRAME_LABELS[timeframe]} (or press Ctrl+V)`}
        onClick={onPaste}
      >
        <ClipboardPaste className="size-4" />
        <span className="hidden min-[300px]:inline">{busy ? "Saving…" : "Paste"}</span>
      </Button>
    </div>
  );
}
