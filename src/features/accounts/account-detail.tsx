import { DeltaBadge } from "@/components/common/delta-badge";
import { Badge } from "@/components/ui/badge";
import { AccountActions } from "@/features/accounts/account-actions";
import { AccountLimitBar } from "@/features/accounts/account-limit-bar";
import { AccountStatusBadge } from "@/features/accounts/account-status-badge";
import { PayoutHistory } from "@/features/accounts/payout-history";
import { useAccountCycle } from "@/features/accounts/use-account-cycle";
import { accountChangePct, accountPnl, floorLocked } from "@/lib/account";
import { formatTradeDate, formatUsd } from "@/lib/format";
import { toneText } from "@/lib/tone";
import { cn } from "@/lib/utils";
import type { Account } from "@/types/account";

function DetailStat({
  label,
  value,
  hint,
  className,
}: {
  label: string;
  value: string;
  /** Small line under the value. */
  hint?: string | undefined;
  className?: string;
}) {
  return (
    <div className="rounded-lg bg-background/40 p-3">
      <p className="text-[11px] text-muted-foreground">{label}</p>
      <p className={cn("num mt-1 text-sm font-medium", className)}>{value}</p>
      {hint && <p className="num mt-0.5 text-[10px] text-muted-foreground">{hint}</p>}
    </div>
  );
}

/**
 * Roomy single-account view. Shown instead of AccountRow when only one account is visible,
 * and stretches (flex-1) to fill the card so there's no empty gap next to Recent Trades.
 */
export function AccountDetail({
  account,
  onEdit,
  onRemove,
  onPayout,
}: {
  account: Account;
  /** When given, shows an edit (pencil) button. The parent opens the edit dialog. */
  onEdit?: ((account: Account) => void) | undefined;
  /** When given, shows a remove (trash) button. The parent handles the confirmation. */
  onRemove?: ((account: Account) => void) | undefined;
  /** When given, Funded accounts show a "record payout" button. The parent opens the payout dialog. */
  onPayout?: ((account: Account) => void) | undefined;
}) {
  const pnl = accountPnl(account);
  const liquidation = account.liquidationFloor;
  const cycle = useAccountCycle(account);
  const subtitle = [account.firm, account.plan].filter(Boolean).join(" · ");
  const usd = (n: number) => formatUsd(n, { decimals: 2 });

  return (
    <div className="group/actions surface-inset flex flex-1 flex-col justify-between gap-5 p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate font-medium">
            {account.name}
            {account.accountNumber && (
              <span className="num ml-1.5 text-xs font-normal text-muted-foreground">
                #{account.accountNumber}
              </span>
            )}
          </p>
          <p className="truncate text-xs text-muted-foreground">{subtitle}</p>
        </div>
        <div className="flex shrink-0 items-center">
          <div className="flex gap-1.5">
            <Badge variant="outline" className="px-2 py-0 text-[10px] font-medium">
              {account.type}
            </Badge>
            <Badge variant="outline" className="px-2 py-0 text-[10px] font-medium">
              {account.market}
            </Badge>
            <AccountStatusBadge account={account} cycle={cycle} />
          </div>
          <AccountActions
            account={account}
            onEdit={onEdit}
            onRemove={onRemove}
            onPayout={account.type === "Funded" ? onPayout : undefined}
          />
        </div>
      </div>

      <div>
        <p className="text-xs text-muted-foreground">Current balance</p>
        <div className="mt-1 flex flex-wrap items-baseline gap-3">
          <span className="num text-3xl font-semibold">{usd(account.balance)}</span>
          <DeltaBadge value={accountChangePct(account)} />
        </div>
      </div>

      <div className="space-y-3">
        <div className="grid grid-cols-2 gap-2">
          <DetailStat label="Starting balance" value={usd(account.startingBalance)} />
          <DetailStat
            label="P&L"
            value={formatUsd(pnl, { showSign: true, decimals: 2 })}
            className={toneText(pnl >= 0)}
          />
          <DetailStat
            label="Max drawdown"
            value={liquidation === null ? "No limit" : usd(liquidation)}
            hint={
              liquidation === null || account.liquidationLevel === null
                ? undefined
                : `${usd(account.startingBalance - account.liquidationLevel)} allowed${
                    !account.trailingDrawdown
                      ? ""
                      : floorLocked(account)
                        ? " · locked"
                        : " · trailing"
                  }`
            }
          />
          <DetailStat
            label="Room to liquidation"
            value={
              liquidation === null ? "No limit" : usd(Math.max(0, account.balance - liquidation))
            }
          />
          {cycle.payoutCount > 0 && (
            <>
              <DetailStat label="Total paid out" value={usd(cycle.paidOut)} />
              <DetailStat
                label="Current cycle since"
                value={cycle.since ? formatTradeDate(cycle.since) : "Start"}
              />
            </>
          )}
        </div>
        <AccountLimitBar account={account} />
        <PayoutHistory account={account} />
      </div>
    </div>
  );
}
