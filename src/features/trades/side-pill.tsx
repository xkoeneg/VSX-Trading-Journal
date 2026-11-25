import { toneTint } from "@/lib/tone";
import { cn } from "@/lib/utils";
import type { TradeSide } from "@/types/trading";

/** Long (green) / Short (red) pill, shared by the trades table and the trade cards. */
export function SidePill({ side }: { side: TradeSide }) {
  return (
    <span className={cn("rounded-md px-2 py-0.5 text-xs font-medium", toneTint(side === "Long"))}>
      {side}
    </span>
  );
}
