import { Brain, Flame, TriangleAlert } from "lucide-react";
import { useMemo, useState } from "react";
import { SectionCard } from "@/components/common/section-card";
import { BreakdownCard } from "@/features/discipline/breakdown-card";
import { RangeSelect } from "@/features/discipline/range-select";
import { inRange, tradeStreak, type DisciplineRange } from "@/lib/discipline";
import { cn } from "@/lib/utils";
import type { Trade } from "@/types/trading";

const emotionsOf = (t: Trade) => t.emotions;
const mistakesOf = (t: Trade) => t.mistakes;

/** The current run of followed trades, plus the most logged emotions and mistakes. */
export function PsychologyCard({ trades }: { trades: Trade[] }) {
  const [range, setRange] = useState<DisciplineRange>("month");
  const streak = useMemo(
    () => tradeStreak(trades.filter((t) => inRange(t, range))),
    [trades, range],
  );

  return (
    <SectionCard
      title="Psychology & Behavioral Analytics"
      action={<RangeSelect value={range} onChange={setRange} label="Analytics range" />}
    >
      <div className="surface-inset flex items-center gap-4 p-4">
        <div className="grid size-10 place-items-center rounded-lg bg-chart-3/15 text-chart-3">
          <Flame className="size-5" />
        </div>
        <div>
          <p className="text-xs uppercase tracking-wider text-muted-foreground">
            Current discipline streak
          </p>
          <p
            className={cn(
              "num mt-0.5 text-xl font-semibold",
              streak > 0 ? "text-profit" : "text-muted-foreground",
            )}
          >
            {streak} {streak === 1 ? "trade" : "trades"}
          </p>
        </div>
      </div>
      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <BreakdownCard
          title="Top Emotions & State Breakdown"
          icon={Brain}
          iconClassName="text-tag-purple"
          kind="emotion"
          pick={emotionsOf}
          empty="No emotions logged in this timeframe"
          trades={trades}
          range={range}
        />
        <BreakdownCard
          title="Top Mistakes Committed"
          icon={TriangleAlert}
          iconClassName="text-loss"
          kind="mistake"
          pick={mistakesOf}
          empty="No mistakes logged in this timeframe"
          trades={trades}
          range={range}
        />
      </div>
    </SectionCard>
  );
}
