import { ArrowDownRight, ArrowUpRight } from "lucide-react";
import { formatPercent } from "@/lib/format";
import { toneText, toneTint } from "@/lib/tone";
import { cn } from "@/lib/utils";

/** Percent change with arrow, colored by sign. `sm` = plain text, `md` = tinted pill. */
export function DeltaBadge({ value, size = "md" }: { value: number; size?: "sm" | "md" }) {
  const up = value >= 0;
  const Arrow = up ? ArrowUpRight : ArrowDownRight;
  return (
    <span
      className={cn(
        "num inline-flex items-center gap-0.5 rounded-md font-medium",
        size === "sm" ? cn("text-xs", toneText(up)) : cn("px-2 py-0.5 text-sm", toneTint(up)),
      )}
    >
      <Arrow className="size-3.5" />
      {formatPercent(value)}
    </span>
  );
}
