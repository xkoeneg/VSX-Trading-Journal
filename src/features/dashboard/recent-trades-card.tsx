import { useEffect, useRef, useState } from "react";
import { ArrowDownRight, ArrowUpRight, Check, X } from "lucide-react";
import { SectionCard } from "@/components/common/section-card";
import { formatR, formatTradeTime, formatUsd } from "@/lib/format";
import { toneText, toneTint } from "@/lib/tone";
import { tradeR } from "@/lib/trades";
import { cn } from "@/lib/utils";
import { useVisibleTrades } from "@/providers/use-visible-trades";

/** Every trade row has this exact height (px). */
const ROW_HEIGHT = 64;
/** The normal (and minimum) number of trades listed. */
const MIN_TRADES = 7;

/**
 * Latest trades of the account(s) in the global filter.
 * Normally the last 7. The card beside it (Accounts) decides the height: if it grows tall (many
 * accounts) the extra room is filled with more trades, and if it is shorter than 7 rows the list
 * scrolls inside. Rows always keep one fixed size.
 */
export function RecentTradesCard({ className }: { className?: string | undefined }) {
  const trades = useVisibleTrades();
  const slotRef = useRef<HTMLDivElement>(null);
  const [count, setCount] = useState(MIN_TRADES);

  useEffect(() => {
    const el = slotRef.current;
    if (!el) return;
    const update = () => setCount(Math.max(MIN_TRADES, Math.floor(el.clientHeight / ROW_HEIGHT)));
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const shown = trades.slice(0, count);

  return (
    <SectionCard
      title="Recent Trades"
      meta={shown.length > 0 ? `Last ${shown.length}` : "No trades"}
      className={className}
    >
      {/* This box takes whatever height the card gets. The list is absolutely positioned inside it,
          so the rows never push the card taller. min-h only applies when the cards are stacked
          (phones/tablets), where no neighbour sets the height. */}
      <div ref={slotRef} className="relative min-h-64 flex-1 lg:min-h-0">
        {shown.length === 0 ? (
          <div className="absolute inset-0 grid place-content-center text-center text-sm text-muted-foreground">
            No trades yet. Use “New trade” to log your first one.
          </div>
        ) : (
          <div className="absolute inset-0 flex flex-col divide-y overflow-y-auto overscroll-contain">
            {shown.map((t) => {
              const win = t.pnl >= 0;
              const Arrow = win ? ArrowUpRight : ArrowDownRight;
              const followed = t.rules === "followed";
              const Followed = followed ? Check : X;
              const r = tradeR(t);
              const setup = t.setups.join(", ");
              const time = formatTradeTime(t.openedAt);
              return (
                <div
                  key={t.id}
                  className="flex shrink-0 items-center gap-3"
                  style={{ height: ROW_HEIGHT }}
                >
                  <div
                    className={cn(
                      "grid size-9 shrink-0 place-items-center rounded-lg",
                      toneTint(win),
                    )}
                  >
                    <Arrow className="size-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">
                      {t.symbol}{" "}
                      <span className="text-xs font-normal text-muted-foreground">· {t.side}</span>
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                      {setup ? `${setup} · ${time}` : time}
                    </p>
                  </div>
                  {t.rules !== null && (
                    <span
                      title={followed ? "Rules followed" : "Rules broken"}
                      className={cn(
                        "hidden size-5 place-items-center rounded-full sm:grid",
                        toneTint(followed),
                      )}
                    >
                      <Followed className="size-3" />
                    </span>
                  )}
                  <div className="w-24 shrink-0 text-right">
                    <p className={cn("num text-sm font-medium", toneText(win))}>
                      {formatUsd(t.pnl, { showSign: true })}
                    </p>
                    {r !== null && (
                      <p className="num text-xs text-muted-foreground">{formatR(r)}</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </SectionCard>
  );
}
