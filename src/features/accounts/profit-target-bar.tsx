import { formatPercent, formatUsd } from "@/lib/format";

/** "Profit target" bar + the target balance. `progress` is 0–100 (see profitProgress()). */
export function ProfitTargetBar({
  progress,
  profitTarget,
}: {
  progress: number;
  profitTarget: number;
}) {
  const reached = progress >= 100;
  return (
    <div>
      <div className="flex items-center justify-between text-[11px] text-muted-foreground">
        <span>Profit target</span>
        <span className="num">{formatPercent(progress, 1)}</span>
      </div>
      <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-muted">
        <div className="h-full rounded-full bg-profit" style={{ width: `${progress}%` }} />
      </div>
      <p className="num mt-1.5 text-[11px] text-muted-foreground">
        Target {formatUsd(profitTarget, { decimals: 2 })}
        {reached && <span className="text-profit"> · Reached</span>}
      </p>
    </div>
  );
}
