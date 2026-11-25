import { toneTint } from "@/lib/tone";
import { cn } from "@/lib/utils";
import type { TradeOutcome } from "@/types/trading";

/** Win (green) / Loss (red) / BE (neutral) pill, shared by the trade card and the detail sheet. */
export function OutcomePill({
  outcome,
  className,
}: {
  outcome: TradeOutcome;
  className?: string | undefined;
}) {
  return (
    <span
      className={cn(
        "rounded-md px-2 py-0.5 text-xs font-medium",
        outcome === "BE" ? "bg-muted text-muted-foreground" : toneTint(outcome === "Win"),
        className,
      )}
    >
      {outcome}
    </span>
  );
}
