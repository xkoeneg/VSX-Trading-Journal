import { CARD_HOVER } from "@/components/common/card-hover";
import { OutcomePill } from "@/features/trades/outcome-pill";
import { SidePill } from "@/features/trades/side-pill";
import { ViewerShotImage } from "@/features/viewer/viewer-shot";
import { formatR, formatTradeClock, formatTradeDate, formatUsd } from "@/lib/format";
import { toneText } from "@/lib/tone";
import { cn } from "@/lib/utils";
import type { ViewerTrade } from "@/types/share";

const BAR = { Win: "bg-profit", Loss: "bg-loss", BE: "bg-border" } as const;

/**
 * One trade as a card, like the journal's Trades page: the Execution/Result picture, positions,
 * outcome, symbol, result and date. No session, setups, rules, confluences or mistakes, the
 * viewer is never sent them. An investor sees the dollars with the R under; a friend sees the R (or Win / Loss).
 * The whole card is one button: it opens the preview.
 */
export function ViewerTradeCard({
  trade: t,
  position,
  onOpen,
}: {
  trade: ViewerTrade;
  /** Position of the trade in the list by date (oldest = 1). */
  position: number | undefined;
  onOpen: () => void;
}) {
  const money = t.pnl !== null;
  const plain = t.outcome === "BE";
  const main = money
    ? formatUsd(t.pnl ?? 0, { showSign: true })
    : t.r !== null
      ? formatR(t.r)
      : t.outcome;

  return (
    <article className={cn("surface-inset relative flex flex-col overflow-hidden", CARD_HOVER)}>
      <button
        type="button"
        onClick={onOpen}
        aria-label={`Open ${t.symbol} trade${position ? ` #${position}` : ""}`}
        className="absolute inset-0 z-10 rounded-xl focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      />
      <span aria-hidden className={cn("h-0.5", BAR[t.outcome])} />
      <div className="relative aspect-video bg-muted/50">
        <ViewerShotImage path={t.shot} alt={`${t.symbol} chart`} fit="cover" compact thumb />
        <span
          title="Position in the list, by date"
          className="num absolute top-2 left-2 rounded-md border bg-card px-1.5 py-0.5 text-[10px] text-muted-foreground"
        >
          #{position ?? "—"}
        </span>
        <OutcomePill outcome={t.outcome} className="absolute top-2 right-2 text-[10px]" />
      </div>
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="truncate font-semibold">{t.symbol}</h3>
              <SidePill side={t.side} />
            </div>
            {t.account !== null && (
              <p className="mt-0.5 truncate text-xs text-muted-foreground">{t.account}</p>
            )}
          </div>
          <div className="shrink-0 text-right">
            <div className="flex items-center justify-end gap-2">
              <p
                className={cn(
                  "num text-lg font-semibold",
                  plain ? "text-muted-foreground" : toneText(t.outcome === "Win"),
                )}
              >
                {main}
              </p>
              <span
                title="Trade # in this account"
                className="num rounded-md border bg-card px-1.5 py-0.5 text-[10px] text-muted-foreground"
              >
                #{t.tradeNumber}
              </span>
            </div>
            {money && t.r !== null && (
              <p className="num text-xs text-muted-foreground">{formatR(t.r)}</p>
            )}
          </div>
        </div>
        <div className="mt-auto flex items-center justify-between gap-3 pt-1">
          <p className="num text-xs text-muted-foreground">
            {formatTradeDate(t.openedAt)} · {formatTradeClock(t.openedAt)}
          </p>
        </div>
      </div>
    </article>
  );
}
