import { ShieldAlert, ShieldCheck } from "lucide-react";
import { CARD_HOVER } from "@/components/common/card-hover";
import { TagChip } from "@/components/common/tag-chip";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { OutcomePill } from "@/features/trades/outcome-pill";
import { SidePill } from "@/features/trades/side-pill";
import { TradeScreenshot } from "@/features/trades/trade-screenshot";
import { formatR, formatTradeClock, formatTradeDate, formatUsd } from "@/lib/format";
import { toneText } from "@/lib/tone";
import { coverPath } from "@/lib/trade-screenshots";
import { tradeOutcome, tradeR } from "@/lib/trades";
import { cn } from "@/lib/utils";
import { useJournalColors } from "@/providers/use-journal-colors";
import { useTradeScreenshots } from "@/providers/use-trade-screenshots";
import type { JournalColor, Trade } from "@/types/trading";

/** Chips shown before collapsing the rest into "+N". */
const MAX_CHIPS = 3;

const BAR = { Win: "bg-profit", Loss: "bg-loss", BE: "bg-border" } as const;

/**
 * One trade as a card: screenshot slot, positions, outcome, symbol, P&L, chips, date, rules followed.
 * Two small numbers: top left = where the trade sits in the whole list by date (oldest = 1); beside the
 * P&L = the trade's own `#` in its account (typed in the trade form).
 * The whole card is one button (`onActivate`): it opens the trade, or toggles it in select mode.
 */
export function TradeCard({
  trade: t,
  position,
  accountName,
  selecting,
  selected,
  onActivate,
}: {
  trade: Trade;
  /** Position of the trade in the list by date (oldest = 1). */
  position: number | undefined;
  accountName: string | null;
  selecting: boolean;
  selected: boolean;
  onActivate: () => void;
}) {
  const outcome = tradeOutcome(t);
  const r = tradeR(t);
  const cover = coverPath(useTradeScreenshots().byTrade.get(t.id));
  const colorOf = useJournalColors();
  const chips: { label: string; color: JournalColor }[] = [
    ...(t.session ? [{ label: t.session, color: "none" as const }] : []),
    ...t.setups.map((label) => ({ label, color: colorOf("setup", label) })),
    ...t.tags.map((label) => ({ label, color: "none" as const })),
  ];
  const hidden = chips.length - MAX_CHIPS;

  return (
    <article
      className={cn(
        "surface-inset relative flex flex-col overflow-hidden",
        selecting && selected ? "ring-2 ring-primary" : CARD_HOVER,
      )}
    >
      <button
        type="button"
        onClick={onActivate}
        aria-label={`${selecting ? "Select" : "Open"} ${t.symbol} trade${position ? ` #${position}` : ""}`}
        aria-pressed={selecting ? selected : undefined}
        className="absolute inset-0 z-10 rounded-xl focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      />
      <span aria-hidden className={cn("h-0.5", BAR[outcome])} />
      <div className="relative grid aspect-video place-items-center bg-muted/50">
        <TradeScreenshot path={cover} alt={`${t.symbol} chart`} compact thumb />
        <span
          title="Position in the list, by date"
          className="num absolute top-2 left-2 rounded-md border bg-card px-1.5 py-0.5 text-[10px] text-muted-foreground"
        >
          #{position ?? "—"}
        </span>
        <OutcomePill outcome={outcome} className="absolute top-2 right-2 text-[10px]" />
        {selecting && (
          <Checkbox
            checked={selected}
            tabIndex={-1}
            aria-hidden
            className="pointer-events-none absolute right-2 bottom-2 size-5 bg-card"
          />
        )}
      </div>
      <div className="flex flex-1 flex-col gap-3 p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h3 className="truncate font-semibold">{t.symbol}</h3>
              <SidePill side={t.side} />
            </div>
            <p className="mt-0.5 truncate text-xs text-muted-foreground">{accountName ?? "—"}</p>
          </div>
          <div className="shrink-0 text-right">
            <div className="flex items-center justify-end gap-2">
              <p
                className={cn(
                  "num text-lg font-semibold",
                  outcome === "BE" ? "text-muted-foreground" : toneText(t.pnl >= 0),
                )}
              >
                {formatUsd(t.pnl, { showSign: true })}
              </p>
              <span
                title="Trade # in this account"
                className="num rounded-md border bg-card px-1.5 py-0.5 text-[10px] text-muted-foreground"
              >
                #{t.tradeNumber}
              </span>
            </div>
            {r !== null && <p className="num text-xs text-muted-foreground">{formatR(r)}</p>}
          </div>
        </div>
        {chips.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {chips.slice(0, MAX_CHIPS).map((chip) => (
              <TagChip
                key={chip.label}
                label={chip.label}
                color={chip.color}
                className="px-2 py-0 text-[10px]"
              />
            ))}
            {hidden > 0 && (
              <Badge variant="outline" className="num px-2 py-0 text-[10px]">
                +{hidden}
              </Badge>
            )}
          </div>
        )}
        <div className="mt-auto flex items-center justify-between gap-3 pt-1">
          <p className="num text-xs text-muted-foreground">
            {formatTradeDate(t.openedAt)} · {formatTradeClock(t.openedAt)}
          </p>
          {t.rules !== null && (
            <span
              title={t.rules === "followed" ? "Rules followed" : "Rules broken"}
              className={t.rules === "followed" ? "text-profit" : "text-loss"}
            >
              {t.rules === "followed" ? (
                <ShieldCheck className="size-4" />
              ) : (
                <ShieldAlert className="size-4" />
              )}
              <span className="sr-only">
                {t.rules === "followed" ? "Rules followed" : "Rules broken"}
              </span>
            </span>
          )}
        </div>
      </div>
    </article>
  );
}
