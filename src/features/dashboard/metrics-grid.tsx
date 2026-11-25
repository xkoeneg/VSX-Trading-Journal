import { useMemo } from "react";
import { StatCard } from "@/components/common/stat-card";
import { toneBar } from "@/lib/tone";
import { buildDashboardMetrics, tradeStats } from "@/lib/trades";
import { useVisibleTrades } from "@/providers/use-visible-trades";

/** The four KPI tiles, computed from the trades the account filter shows. Bars are green / yellow / red by tone. */
export function MetricsGrid() {
  const trades = useVisibleTrades();
  const metrics = useMemo(() => buildDashboardMetrics(tradeStats(trades)), [trades]);

  return (
    <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
      {metrics.map((m) => (
        <StatCard
          key={m.id}
          label={m.label}
          value={m.value}
          hint={m.hint}
          progress={m.progress}
          progressClassName={toneBar(m.tone)}
        />
      ))}
    </section>
  );
}
