import { useMemo, useState, type ReactNode } from "react";
import { SectionCard } from "@/components/common/section-card";
import { SegmentedControl } from "@/components/common/segmented-control";
import { dayStreaks, milestoneTier, type DayStatus } from "@/lib/discipline";
import { cn } from "@/lib/utils";

const SPANS = [
  { value: "30", label: "30" },
  { value: "60", label: "60" },
  { value: "90", label: "90" },
] as const;
type Span = (typeof SPANS)[number]["value"];

/**
 * How the boxes are laid out for each goal. A phone fits 30 across; on wider screens the whole goal
 * sits in ONE row, so the card stays a thin strip whatever the goal. Written out in full so
 * Tailwind finds every class.
 */
const GRID: Record<Span, string> = {
  "30": "grid-cols-30 gap-1",
  "60": "grid-cols-30 gap-1 lg:grid-cols-60",
  "90": "grid-cols-30 gap-0.5 md:grid-cols-45 xl:grid-cols-90",
};

const days = (n: number) => `${n} ${n === 1 ? "Day" : "Days"}`;

function Stat({
  label,
  className,
  children,
}: {
  label: string;
  className?: string | undefined;
  children: ReactNode;
}) {
  return (
    <div>
      <p className="text-xs uppercase tracking-wider text-muted-foreground">{label}</p>
      <p className={cn("num mt-1 text-xl font-semibold", className)}>{children}</p>
    </div>
  );
}

/**
 * A strict streak toward a goal of 30, 60 or 90 days: one box per goal day, green for each day of
 * the CURRENT streak. A day only counts when every trade of it followed the rules; one broken
 * trade empties the boxes (the best streak stays on the side). It is a full-width strip: the
 * numbers in one line, the boxes in one thin row below, so it never takes much height.
 */
export function StreakCard({
  statuses,
  className,
}: {
  statuses: Map<string, DayStatus>;
  className?: string | undefined;
}) {
  const [span, setSpan] = useState<Span>("30");
  const streaks = useMemo(() => dayStreaks(statuses), [statuses]);
  const goal = Number(span);
  const filled = Math.min(streaks.current, goal);

  return (
    <SectionCard
      title="Streak Progress"
      className={className}
      action={<SegmentedControl options={SPANS} value={span} onChange={setSpan} />}
    >
      <div className="flex flex-wrap items-center gap-x-8 gap-y-3">
        <Stat label="Current streak" className="text-profit">
          {days(streaks.current)} Clean
        </Stat>
        <Stat label="Best streak">{days(streaks.best)}</Stat>
        <Stat label="Goal">
          {filled} / {goal}
        </Stat>
        <div className="flex flex-wrap items-center gap-x-8 gap-y-3 sm:ml-auto">
          <Stat label="Total compliant days">{streaks.total}</Stat>
          <Stat label="Milestone tier" className="text-chart-3">
            {milestoneTier(streaks.total)}
          </Stat>
        </div>
      </div>
      <div className={cn("mt-4 grid", GRID[span])}>
        {Array.from({ length: goal }, (_, i) => (
          <div
            key={`day-${i}`}
            data-filled={i < filled}
            title={`Day ${i + 1}`}
            className={cn(
              "h-6 rounded-sm",
              i < filled ? "bg-profit/80" : "surface-inset",
              i === filled && "ring-1 ring-primary",
            )}
          />
        ))}
      </div>
    </SectionCard>
  );
}
