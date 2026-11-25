import { DeltaBadge } from "@/components/common/delta-badge";
import { Badge } from "@/components/ui/badge";
import { AccountActions } from "@/features/accounts/account-actions";
import { AccountLimitBar } from "@/features/accounts/account-limit-bar";
import { AccountStatusBadge } from "@/features/accounts/account-status-badge";
import { useAccountCycle } from "@/features/accounts/use-account-cycle";
import { accountChangePct } from "@/lib/account";
import { formatUsd } from "@/lib/format";
import { cn } from "@/lib/utils";
import type { Account } from "@/types/account";

/** Compact account: name, firm/plan, badges, balance and one limit bar. Used when several accounts are listed. */
export function AccountRow({
  account,
  onEdit,
  onRemove,
  onPayout,
  className,
}: {
  account: Account;
  /** When given, shows an edit (pencil) button. The parent opens the edit dialog. */
  onEdit?: ((account: Account) => void) | undefined;
  /** When given, shows a remove (trash) button. The parent handles the confirmation. */
  onRemove?: ((account: Account) => void) | undefined;
  /** When given, Funded accounts show a "record payout" button. The parent opens the payout dialog. */
  onPayout?: ((account: Account) => void) | undefined;
  className?: string | undefined;
}) {
  const subtitle = [account.firm, account.plan].filter(Boolean).join(" · ");
  const cycle = useAccountCycle(account);

  return (
    // justify-center: if the row is stretched to fill spare height, content stays centered.
    <div
      className={cn(
        "group/actions surface-inset flex flex-col justify-center gap-3 p-3",
        className,
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium">
            {account.name}
            {account.accountNumber && (
              <span className="num ml-1.5 text-xs font-normal text-muted-foreground">
                #{account.accountNumber}
              </span>
            )}
          </p>
          <p className="truncate text-xs text-muted-foreground">{subtitle}</p>
          <div className="mt-2 flex gap-1.5">
            <Badge variant="outline" className="px-2 py-0 text-[10px] font-medium">
              {account.type}
            </Badge>
            <Badge variant="outline" className="px-2 py-0 text-[10px] font-medium">
              {account.market}
            </Badge>
            <AccountStatusBadge account={account} cycle={cycle} />
          </div>
        </div>
        <div className="flex shrink-0 items-start">
          <div className="text-right">
            <p className="num text-sm font-medium">{formatUsd(account.balance, { decimals: 2 })}</p>
            <DeltaBadge value={accountChangePct(account)} size="sm" />
          </div>
          <AccountActions
            account={account}
            onEdit={onEdit}
            onRemove={onRemove}
            onPayout={account.type === "Funded" ? onPayout : undefined}
          />
        </div>
      </div>
      <AccountLimitBar account={account} />
    </div>
  );
}
