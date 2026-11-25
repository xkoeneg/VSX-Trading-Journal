import { Badge } from "@/components/ui/badge";
import type { AccountCycle } from "@/lib/account";
import { cn } from "@/lib/utils";
import type { Account } from "@/types/account";

const BAD = "border-loss/40 bg-loss/10 text-loss";
const GOOD = "border-profit/40 bg-profit/10 text-profit";

/** Why the account is violated, in words (also the badge's tooltip). */
function violationText({ violation, daily }: AccountCycle) {
  if (violation === "daily") return `Daily loss limit hit on ${daily?.liquidatedOn}`;
  if (violation === "level") return "Balance hit the liquidation level";
  return "Marked as violated";
}

/**
 * The one status pill of an account's current cycle, next to its type/market pills:
 * red "Target reached · Violated" (target hit but a rule was broken, so no payout), red "Liquidated ·
 * date" / "Violated", or green "Payout ready" (Funded) / "Target reached". Nothing otherwise.
 */
export function AccountStatusBadge({ account, cycle }: { account: Account; cycle: AccountCycle }) {
  if (cycle.violated) {
    const label = cycle.reached
      ? "Target reached · Violated"
      : cycle.violation === "daily"
        ? `Liquidated · ${cycle.daily?.liquidatedOn}`
        : cycle.violation === "level"
          ? "Liquidated"
          : "Violated";
    const reason = violationText(cycle);
    return (
      <Badge
        variant="outline"
        title={cycle.reached ? `Profit target reached, but: ${reason}. No payout.` : reason}
        className={cn("px-2 py-0 text-[10px] font-medium", BAD)}
      >
        {label}
      </Badge>
    );
  }
  if (!cycle.reached) return null;
  return (
    <Badge
      variant="outline"
      title="Profit target reached"
      className={cn("px-2 py-0 text-[10px] font-medium", GOOD)}
    >
      {account.type === "Funded" ? "Payout ready" : "Target reached"}
    </Badge>
  );
}
