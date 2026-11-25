import { useMemo } from "react";
import { TradeCard } from "@/features/trades/trade-card";
import { useAccounts } from "@/providers/accounts-provider";
import type { Trade } from "@/types/trading";

/** Card gallery of the trades it is given (one page of them). Fills 1 → 4 columns with the screen. */
export function TradesCards({
  trades,
  positions,
  selecting,
  selectedIds,
  onActivate,
}: {
  trades: Trade[];
  /** Position of each trade in the list by date, oldest = 1 (see `tradePositions`). */
  positions: ReadonlyMap<string, number>;
  selecting: boolean;
  selectedIds: ReadonlySet<string>;
  /** A card was clicked: open it, or toggle it while selecting. */
  onActivate: (trade: Trade) => void;
}) {
  const { accounts } = useAccounts();
  const accountNames = useMemo(() => new Map(accounts.map((a) => [a.id, a.name])), [accounts]);

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {trades.map((t) => (
        <TradeCard
          key={t.id}
          trade={t}
          position={positions.get(t.id)}
          accountName={accountNames.get(t.accountId) ?? null}
          selecting={selecting}
          selected={selectedIds.has(t.id)}
          onActivate={() => onActivate(t)}
        />
      ))}
    </div>
  );
}
