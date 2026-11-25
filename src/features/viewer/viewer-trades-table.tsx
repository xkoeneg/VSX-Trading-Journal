import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { SidePill } from "@/features/trades/side-pill";
import { formatR, formatTradeClock, formatTradeDate, formatUsd } from "@/lib/format";
import { toneText } from "@/lib/tone";
import { cn } from "@/lib/utils";
import type { ViewerTrade } from "@/types/share";

/**
 * The trades it is given (one page of them), like the journal's table. Columns appear as the screen
 * grows: phone → date, symbol, side, result · sm → + # · md → + account (investor), R. A friend has no account and no dollars: the R is always shown, and it is the
 * last column. Every row has the same fixed height.
 */
export function ViewerTradesTable({
  trades,
  positions,
  money,
  onOpen,
}: {
  trades: ViewerTrade[];
  /** Position of each trade in the list by date, so it stays while filtering. */
  positions: ReadonlyMap<string, number>;
  money: boolean;
  onOpen: (trade: ViewerTrade) => void;
}) {
  return (
    <Table>
      <TableHeader>
        <TableRow className="text-xs hover:bg-transparent">
          <TableHead className="hidden w-12 sm:table-cell">#</TableHead>
          <TableHead>Date</TableHead>
          {money && <TableHead className="hidden md:table-cell">Account</TableHead>}
          <TableHead>Symbol</TableHead>
          <TableHead>Side</TableHead>
          {money ? (
            <>
              <TableHead className="hidden text-right md:table-cell">R</TableHead>
              <TableHead className="text-right">P&amp;L</TableHead>
            </>
          ) : (
            <TableHead className="text-right">R</TableHead>
          )}
        </TableRow>
      </TableHeader>
      <TableBody>
        {trades.map((t) => {
          const position = positions.get(t.id);
          return (
            <TableRow key={t.id} className="h-14 cursor-pointer" onClick={() => onOpen(t)}>
              <TableCell className="num hidden text-muted-foreground sm:table-cell">
                {position ?? "—"}
              </TableCell>
              <TableCell>
                <p className="whitespace-nowrap">{formatTradeDate(t.openedAt)}</p>
                <p className="num text-xs text-muted-foreground">{formatTradeClock(t.openedAt)}</p>
              </TableCell>
              {money && (
                <TableCell className="hidden md:table-cell">
                  <div className="flex max-w-40 items-center gap-1.5">
                    <span className="truncate">{t.account ?? "—"}</span>
                    <span
                      title="Trade # in this account"
                      className="num shrink-0 text-xs text-muted-foreground"
                    >
                      #{t.tradeNumber}
                    </span>
                  </div>
                </TableCell>
              )}
              <TableCell className="font-medium">
                <button
                  type="button"
                  className="rounded-sm hover:underline focus-visible:underline focus-visible:outline-none"
                >
                  {t.symbol}
                </button>
              </TableCell>
              <TableCell>
                <SidePill side={t.side} />
              </TableCell>
              {money ? (
                <>
                  <TableCell className="num hidden text-right text-muted-foreground md:table-cell">
                    {t.r === null ? "—" : formatR(t.r)}
                  </TableCell>
                  <TableCell
                    className={cn(
                      "num text-right font-medium whitespace-nowrap",
                      toneText((t.pnl ?? 0) >= 0),
                    )}
                  >
                    {formatUsd(t.pnl ?? 0, { showSign: true })}
                  </TableCell>
                </>
              ) : (
                <TableCell
                  className={cn(
                    "num text-right font-medium whitespace-nowrap",
                    t.outcome === "BE" ? "text-muted-foreground" : toneText(t.outcome === "Win"),
                  )}
                >
                  {t.r === null ? t.outcome : formatR(t.r)}
                </TableCell>
              )}
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
