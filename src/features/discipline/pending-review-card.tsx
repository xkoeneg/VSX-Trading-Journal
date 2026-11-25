import { ClipboardCheck, Eye } from "lucide-react";
import { SectionCard } from "@/components/common/section-card";
import { Button } from "@/components/ui/button";
import { AllClear } from "@/features/discipline/all-clear";
import { formatTradeClock, formatTradeDate, formatUsd } from "@/lib/format";
import { toneText } from "@/lib/tone";
import { cn } from "@/lib/utils";
import type { Trade } from "@/types/trading";

/** "Sep 22 · 10:38 PM – 10:50 PM" */
const whenOf = (t: Trade) =>
  `${formatTradeDate(t.openedAt)} · ${formatTradeClock(t.openedAt)}${
    t.closedAt ? ` – ${formatTradeClock(t.closedAt)}` : ""
  }`;

/**
 * The trades that still need their review (newest first), beside the Discipline Calendar. The big
 * button starts with the first one; each trade has its own Review button and a small eye button
 * that previews it, so you never have to go back to Trade History to check it. Reviewing moves a
 * trade to the Rule Adherence Log. In the narrow side spot the trades form one column and the list
 * fills the card down to its bottom edge (it scrolls inside, and never makes the row taller than the
 * calendar); when the card is full width (phones, tablets) they sit two across under a max height.
 */
export function PendingReviewCard({
  trades,
  accountName,
  onReview,
  onPreview,
  className,
}: {
  trades: Trade[];
  accountName: (accountId: string) => string;
  onReview: (trade: Trade) => void;
  /** Opens the trade's preview (the same one as in Trade History). */
  onPreview: (trade: Trade) => void;
  className?: string | undefined;
}) {
  const first = trades[0];
  return (
    <SectionCard
      title="Pending Review"
      className={className}
      action={
        first !== undefined ? (
          <span className="num rounded-full bg-chart-3/15 px-2 py-0.5 text-xs font-medium text-chart-3">
            {trades.length}
          </span>
        ) : undefined
      }
    >
      {first === undefined ? (
        <AllClear />
      ) : (
        <>
          <Button
            type="button"
            variant="outline"
            className="border-chart-3/40 bg-chart-3/10 text-chart-3 hover:bg-chart-3/15 hover:text-chart-3"
            onClick={() => onReview(first)}
          >
            <ClipboardCheck className="size-4" />
            Review {trades.length} pending {trades.length === 1 ? "trade" : "trades"}
          </Button>
          <div className="relative mt-4 min-h-0 flex-1">
            <ul className="grid max-h-96 grid-cols-1 gap-3 overflow-y-auto sm:grid-cols-2 lg:absolute lg:inset-0 lg:max-h-none lg:grid-cols-1 lg:content-start">
              {trades.map((t) => (
                <li key={t.id} className="surface-inset space-y-2 p-3">
                  <div className="flex items-center justify-between gap-2">
                    <p className="flex min-w-0 items-center gap-2">
                      <span className="num text-xs text-muted-foreground">#{t.tradeNumber}</span>
                      <span className="truncate font-semibold">{t.symbol}</span>
                    </p>
                    <span className={cn("num text-sm font-medium", toneText(t.pnl >= 0))}>
                      {formatUsd(t.pnl, { showSign: true, decimals: 2 })}
                    </span>
                  </div>
                  <p className="truncate text-xs text-muted-foreground">
                    {accountName(t.accountId)}
                  </p>
                  <p className="num truncate text-xs text-muted-foreground">{whenOf(t)}</p>
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="flex-1 bg-card"
                      onClick={() => onReview(t)}
                    >
                      Review
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="bg-card"
                      aria-label={`Preview ${t.symbol} #${t.tradeNumber}`}
                      onClick={() => onPreview(t)}
                    >
                      <Eye className="size-4" />
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </>
      )}
    </SectionCard>
  );
}
