import { useMemo } from "react";
import { useAccounts } from "@/providers/accounts-provider";
import { useTrades } from "@/providers/trades-provider";
import type { Trade } from "@/types/trading";

/** The trades the account filter currently shows: every trade, or just those of the ticked accounts. */
export function useVisibleTrades(): Trade[] {
  const { trades } = useTrades();
  const { selectedAccountIds, allAccountsSelected } = useAccounts();
  return useMemo(() => {
    if (allAccountsSelected) return trades;
    const shown = new Set(selectedAccountIds);
    return trades.filter((t) => shown.has(t.accountId));
  }, [trades, selectedAccountIds, allAccountsSelected]);
}
