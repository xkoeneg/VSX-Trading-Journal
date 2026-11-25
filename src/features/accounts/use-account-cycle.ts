import { useMemo } from "react";
import { accountCycle, type AccountCycle } from "@/lib/account";
import { useAccounts } from "@/providers/accounts-provider";
import { useTrades } from "@/providers/trades-provider";
import type { Account } from "@/types/account";

/** Where an account stands in its current cycle (target reached? violated? daily loss?), from its trades and payouts. */
export function useAccountCycle(account: Account): AccountCycle {
  const { trades } = useTrades();
  const { payouts } = useAccounts();
  return useMemo(() => accountCycle(account, trades, payouts), [account, trades, payouts]);
}
