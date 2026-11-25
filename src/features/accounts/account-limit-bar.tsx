import { DailyLossBar } from "@/features/accounts/daily-loss-bar";
import { DrawdownBar } from "@/features/accounts/drawdown-bar";
import { ProfitTargetBar } from "@/features/accounts/profit-target-bar";
import { useAccountCycle } from "@/features/accounts/use-account-cycle";
import { limitBar } from "@/lib/account";
import type { Account } from "@/types/account";

/**
 * The account's limit bars: one of profit target / drawdown (see limitBar()), plus the daily loss bar
 * while the latest trading day with trades is in a net loss (hidden otherwise, to keep the card clean).
 */
export function AccountLimitBar({ account }: { account: Account }) {
  const bar = limitBar(account);
  const { daily } = useAccountCycle(account);
  // The daily bar stays hidden until the latest trading day is actually losing money.
  const showDaily = daily !== null && daily.latestLoss > 0;
  if (bar === null && !showDaily) return null;
  return (
    <div className="space-y-3">
      {bar !== null &&
        (bar.kind === "profit" ? (
          <ProfitTargetBar progress={bar.progress} profitTarget={bar.profitTarget} />
        ) : (
          <DrawdownBar
            usage={bar.usage}
            liquidationLevel={bar.liquidationLevel}
            trail={bar.trail}
          />
        ))}
      {showDaily && <DailyLossBar daily={daily} />}
    </div>
  );
}
