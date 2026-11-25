import { useEffect, useRef, useState, type ReactNode } from "react";
import { SegmentedControl } from "@/components/common/segmented-control";
import { TradeMainTab } from "@/features/trades/trade-main-tab";
import { TradeReflectionTab } from "@/features/trades/trade-reflection-tab";
import { TradeStrategyTab } from "@/features/trades/trade-strategy-tab";
import type { TradeFormState } from "@/features/trades/use-trade-form-state";
import type { Account } from "@/types/account";
import type { Trade } from "@/types/trading";

type TabId = "trade" | "strategy" | "charts" | "reflection";

const withCount = (label: string, count: number) => (count > 0 ? `${label} · ${count}` : label);

/**
 * The trade form as four tabs (Trade · Strategy · Charts · Reflection). Every tab stays mounted
 * (the other ones are only hidden), so all fields are still there when the form is saved. A small
 * count on a tab shows how much is filled in. `charts` is the Charts tab's content.
 */
export function TradeFormFields({
  trade,
  state,
  accounts,
  defaultAccountId,
  nextNumberFor,
  charts,
  chartCount,
}: {
  trade: Trade | null;
  state: TradeFormState;
  accounts: Account[];
  defaultAccountId: string;
  /** The `#` a new trade of that account gets (each account counts its own trades). */
  nextNumberFor: (accountId: string) => number;
  charts: ReactNode;
  /** How many chart screenshots the trade has (shown on the Charts tab). */
  chartCount: number;
}) {
  const [tab, setTab] = useState<TabId>("trade");
  const { values: v } = state;
  const reflection = [v.mistakesAnalysis, v.lessons, v.notes].filter((t) => t.trim() !== "").length;
  const strategy = v.setups.length + v.confluences.length + v.mistakes.length;
  const tabs = [
    { value: "trade", label: "Trade" },
    { value: "strategy", label: withCount("Strategy", strategy) },
    { value: "charts", label: withCount("Charts", chartCount) },
    { value: "reflection", label: withCount("Reflection", reflection) },
  ] as const;
  const panel = (id: TabId, children: ReactNode) => (
    <div role="tabpanel" hidden={tab !== id}>
      {children}
    </div>
  );

  // Each tab starts at its top, whatever the one before was scrolled to.
  const scroller = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (scroller.current) scroller.current.scrollTop = 0;
  }, [tab]);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* The four tabs stay put; only the fields under them scroll. */}
      <div className="shrink-0 border-b px-5 py-3">
        <SegmentedControl
          options={tabs}
          value={tab}
          onChange={setTab}
          size="md"
          className="[&>button]:flex-1"
        />
      </div>
      <div ref={scroller} className="min-h-0 flex-1 overflow-y-auto p-5">
        <div className="min-h-[26rem]">
          {panel(
            "trade",
            <TradeMainTab
              trade={trade}
              state={state}
              accounts={accounts}
              defaultAccountId={defaultAccountId}
              nextNumberFor={nextNumberFor}
            />,
          )}
          {panel("strategy", <TradeStrategyTab state={state} />)}
          {panel("charts", charts)}
          {panel("reflection", <TradeReflectionTab state={state} />)}
        </div>
      </div>
    </div>
  );
}
