import { useState } from "react";
import { ChevronRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { DeleteAction, RowActions } from "@/components/common/row-actions";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { RemovePayoutDialog } from "@/features/accounts/remove-payout-dialog";
import { formatTradeDate, formatUsd } from "@/lib/format";
import { useAccounts } from "@/providers/accounts-provider";
import type { Account, Payout } from "@/types/account";

/** Collapsed list of an account's payouts (newest first) with a delete button each. Renders nothing without payouts. */
export function PayoutHistory({ account }: { account: Account }) {
  const { payouts } = useAccounts();
  const [removing, setRemoving] = useState<Payout | null>(null);
  const mine = payouts.filter((p) => p.accountId === account.id);
  if (mine.length === 0) return null;

  return (
    <Collapsible>
      <CollapsibleTrigger asChild>
        <button
          type="button"
          className="flex w-full items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground [&[data-state=open]>svg]:rotate-90"
        >
          <ChevronRight className="size-3.5 transition-transform" />
          <span>Payout history ({mine.length})</span>
        </button>
      </CollapsibleTrigger>
      <CollapsibleContent>
        <ul className="mt-2 divide-y">
          {mine.map((p) => (
            <li key={p.id} className="group/actions flex items-center gap-2 py-1.5 text-xs">
              <span className="w-16 shrink-0 text-muted-foreground">
                {formatTradeDate(p.paidAt)}
              </span>
              <Badge variant="outline" className="px-2 py-0 text-[10px] font-medium">
                {p.mode === "reset" ? "Reset" : "Deduct"}
              </Badge>
              <span className="min-w-0 flex-1 truncate text-muted-foreground">{p.note}</span>
              <span className="num font-medium">{formatUsd(p.amount, { decimals: 2 })}</span>
              <RowActions>
                <DeleteAction label="Delete payout" onClick={() => setRemoving(p)} />
              </RowActions>
            </li>
          ))}
        </ul>
      </CollapsibleContent>
      <RemovePayoutDialog payout={removing} onClose={() => setRemoving(null)} />
    </Collapsible>
  );
}
