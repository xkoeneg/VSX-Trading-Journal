import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * The width of one character of a number, in em (the numbers use a monospace font). Used to work
 * out the biggest font size at which a value still fits the card.
 */
const CHAR_EM = 0.66;

/**
 * KPI tile: label, big number, optional progress bar and a hint line. The number is as big as the
 * design wants (xl, 2xl from md) but shrinks to fit when it is long, so +$1,107,142.00 is shown in
 * full instead of being cut off. Short numbers keep the full size. The number sits in a row of a
 * fixed height, so every card's hint stays on the same line whatever the number's size.
 */
export function StatCard({
  label,
  value,
  hint,
  progress,
  progressClassName,
  valueClassName,
  className,
}: {
  label: string;
  value: ReactNode;
  hint: string;
  /** 0–100. Leave it out to hide the bar. */
  progress?: number | undefined;
  /** Fill color of the bar, e.g. `toneBar(tone)`. Defaults to the accent. */
  progressClassName?: string | undefined;
  /** e.g. `toneText(pnl >= 0)` to color the number. */
  valueClassName?: string | undefined;
  className?: string | undefined;
}) {
  return (
    <div className={cn("glass p-4 md:p-5", className)}>
      <p className="text-xs text-muted-foreground">{label}</p>
      {/* The wrapper is the container the font size is measured against (cqw), and its height is
          fixed to the biggest line, so a shrunk number never moves what is below it. */}
      <div className="@container mt-2 flex h-7 items-center md:h-8">
        <p
          className={cn(
            "num min-w-0 flex-1 truncate text-xl font-semibold [--max-size:1.25rem] md:text-2xl md:[--max-size:1.5rem]",
            valueClassName,
          )}
          style={fitStyle(value)}
          title={typeof value === "string" ? value : undefined}
        >
          {value}
        </p>
      </div>
      {progress !== undefined && (
        <div className="mt-3 h-1 overflow-hidden rounded-full bg-muted">
          <div
            className={cn("h-full rounded-full", progressClassName ?? "bg-primary")}
            style={{ width: `${progress}%` }}
          />
        </div>
      )}
      <p className={cn("text-xs text-muted-foreground", progress !== undefined ? "mt-2" : "mt-3")}>
        {hint}
      </p>
    </div>
  );
}

/** The font size that fits `value` in the card, never above the normal size nor below 0.875rem. */
function fitStyle(value: ReactNode): CSSProperties | undefined {
  if (typeof value !== "string" && typeof value !== "number") return undefined;
  const length = Math.max(String(value).length, 1);
  return { fontSize: `max(0.875rem, min(var(--max-size), calc(100cqw / ${length * CHAR_EM})))` };
}
