import { SectionCard } from "@/components/common/section-card";
import { formatPercent, formatUsd } from "@/lib/format";
import type { DisciplineStats } from "@/lib/discipline";
import { toneBar } from "@/lib/tone";
import { rateTone } from "@/lib/trades";
import { cn } from "@/lib/utils";

function Mini({
  label,
  value,
  className,
}: {
  label: string;
  value: string;
  className?: string | undefined;
}) {
  return (
    <div className="surface-inset p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className={cn("num mt-1 truncate text-lg font-semibold", className)}>{value}</p>
    </div>
  );
}

/** The follow rate as the big number, with rules followed, rules broken and the average broken-rule loss beside it. */
export function AdherenceCard({ stats }: { stats: DisciplineStats }) {
  return (
    <SectionCard className="gap-5 md:flex-row md:items-center md:gap-8">
      <div className="md:w-1/3">
        <p className="text-xs text-muted-foreground">Follow rate</p>
        <p className="num mt-1 text-4xl font-semibold md:text-5xl">
          {formatPercent(stats.followRate, 1)}
        </p>
        <div className="mt-3 h-1 overflow-hidden rounded-full bg-muted">
          <div
            className={cn("h-full rounded-full", toneBar(rateTone(stats.followRate)))}
            style={{ width: `${stats.followRate}%` }}
          />
        </div>
        <p className="mt-2 text-xs text-muted-foreground">
          {stats.followed} of {stats.reviewed} reviewed trades
        </p>
      </div>
      <div className="grid flex-1 grid-cols-3 gap-3">
        <Mini label="Rules followed" value={String(stats.followed)} className="text-profit" />
        <Mini
          label="Rules broken"
          value={String(stats.broken)}
          className={stats.broken > 0 ? "text-loss" : undefined}
        />
        <Mini
          label="Avg loss (broken)"
          value={formatUsd(stats.avgLossBroken, { decimals: 2 })}
          className={stats.avgLossBroken < 0 ? "text-loss" : undefined}
        />
      </div>
    </SectionCard>
  );
}
