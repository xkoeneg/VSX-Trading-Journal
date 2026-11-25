import { useState } from "react";
import { Pager } from "@/components/common/pager";
import { SectionCard } from "@/components/common/section-card";
import { SegmentedControl } from "@/components/common/segmented-control";
import { formatTradeClock, formatTradeDate, formatUsd } from "@/lib/format";
import { toneText } from "@/lib/tone";
import { cn } from "@/lib/utils";
import type { Trade } from "@/types/trading";

type Tab = "followed" | "broken";

/** Two columns of five rows on wide screens. */
const PAGE_SIZE = 10;

/**
 * Every reviewed trade, on a Followed tab and a Broken tab, newest first, 10 per page. A row opens
 * its review again. Switching tabs goes back to page 1; if the list gets shorter (a trade was
 * reviewed again) the page steps back by itself.
 */
export function RuleLogCard({
  followed,
  broken,
  onOpen,
}: {
  followed: Trade[];
  broken: Trade[];
  /** Opens the trade's review again. */
  onOpen: (trade: Trade) => void;
}) {
  const [tab, setTab] = useState<Tab>("followed");
  const [requested, setRequested] = useState(1);
  const trades = tab === "followed" ? followed : broken;
  const lastPage = Math.max(1, Math.ceil(trades.length / PAGE_SIZE));
  const page = Math.min(requested, lastPage);
  const shown = trades.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const options = [
    {
      value: "followed",
      label: `Followed (${followed.length})`,
      activeClassName: "bg-profit/15 text-profit shadow-sm",
    },
    {
      value: "broken",
      label: `Broken (${broken.length})`,
      activeClassName: "bg-loss/15 text-loss shadow-sm",
    },
  ] as const;

  return (
    <SectionCard
      title="Rule Adherence Log"
      action={
        <SegmentedControl
          options={options}
          value={tab}
          onChange={(next) => {
            setTab(next);
            setRequested(1);
          }}
        />
      }
    >
      {trades.length === 0 ? (
        <p className="surface-inset p-4 text-center text-sm text-muted-foreground">
          Nothing here yet
        </p>
      ) : (
        <>
          <ul className="grid grid-cols-1 gap-2 md:grid-cols-2">
            {shown.map((t) => (
              <li key={t.id}>
                <button
                  type="button"
                  aria-label={`Open the review of ${t.symbol} #${t.tradeNumber}`}
                  onClick={() => onOpen(t)}
                  className="surface-inset flex w-full items-center justify-between gap-3 p-3 text-left transition-colors hover:bg-muted/50"
                >
                  <span className="min-w-0">
                    <span className="flex items-center gap-2">
                      <span className="num text-xs text-muted-foreground">#{t.tradeNumber}</span>
                      <span className="truncate font-semibold">{t.symbol}</span>
                    </span>
                    <span className="num block truncate text-xs text-muted-foreground">
                      {formatTradeDate(t.openedAt)} · {formatTradeClock(t.openedAt)}
                    </span>
                  </span>
                  <span className={cn("num shrink-0 text-sm font-medium", toneText(t.pnl >= 0))}>
                    {formatUsd(t.pnl, { showSign: true, decimals: 2 })}
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {trades.length > PAGE_SIZE && (
            <div className="mt-4">
              <Pager
                page={page}
                pageSize={PAGE_SIZE}
                total={trades.length}
                onPageChange={setRequested}
              />
            </div>
          )}
        </>
      )}
    </SectionCard>
  );
}
