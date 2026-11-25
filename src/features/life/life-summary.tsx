import { StatCard } from "@/components/common/stat-card";
import { toneText } from "@/lib/tone";
import type { LifeStats } from "@/lib/life";

/** The six numbers under the banner. */
export function LifeSummary({ stats, total }: { stats: LifeStats; total: number }) {
  const { today } = stats;
  const todayPct = today.total === 0 ? 0 : Math.round((today.done / today.total) * 100);
  return (
    <section className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-6">
      <StatCard
        label="Today"
        value={today.total === 0 ? "—" : `${today.done}/${today.total}`}
        hint="Items checked"
        progress={todayPct}
      />
      <StatCard
        label="Days completed"
        value={stats.completed}
        valueClassName={toneText(true)}
        hint={`of ${total} days`}
      />
      <StatCard
        label="Days failed"
        value={stats.failed}
        valueClassName={stats.failed > 0 ? toneText(false) : undefined}
        hint="Not saved"
      />
      <StatCard
        label="Re-check tokens"
        value={`${stats.tokensLeft}/${stats.tokensUsed + stats.tokensLeft}`}
        hint="Left to spend"
      />
      <StatCard label="Active streak" value={stats.streak} hint="Days in a row" />
      <StatCard
        label="Discipline score"
        value={`${stats.score}%`}
        valueClassName={stats.score >= 50 ? toneText(true) : toneText(false)}
        hint="Completed or saved"
      />
    </section>
  );
}
