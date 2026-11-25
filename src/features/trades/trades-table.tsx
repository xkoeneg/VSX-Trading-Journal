import { useMemo } from "react";
import { Checkbox } from "@/components/ui/checkbox";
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
import { tradeR } from "@/lib/trades";
import { toneText } from "@/lib/tone";
import { cn } from "@/lib/utils";
import { useAccounts } from "@/providers/accounts-provider";
import type { Trade } from "@/types/trading";

/**
 * The trades it is given (one page of them), newest first. Columns appear as the screen grows:
 * phone → date, symbol, side, P&L · sm → + # (position by date) · md → + account (with the trade's
 * own # in it), R · lg → + session, setups.
 * Every row has the same fixed height.
 */
export function TradesTable({
  trades,
  positions,
  selecting,
  selectedIds,
  onActivate,
  onToggle,
}: {
  trades: Trade[];
  /** Position of each trade in the list by date (see `tradePositions`), so it stays while filtering. */
  positions: ReadonlyMap<string, number>;
  selecting: boolean;
  selectedIds: ReadonlySet<string>;
  /** A row was clicked: open it, or toggle it while selecting. */
  onActivate: (trade: Trade) => void;
  onToggle: (id: string) => void;
}) {
  const { accounts } = useAccounts();
  const accountNames = useMemo(() => new Map(accounts.map((a) => [a.id, a.name])), [accounts]);

  return (
    <Table>
      <TableHeader>
        <TableRow className="text-xs hover:bg-transparent">
          {selecting && <TableHead className="w-10" />}
          <TableHead className="hidden w-12 sm:table-cell">#</TableHead>
          <TableHead>Date</TableHead>
          <TableHead className="hidden md:table-cell">Account</TableHead>
          <TableHead>Symbol</TableHead>
          <TableHead>Side</TableHead>
          <TableHead className="hidden lg:table-cell">Session</TableHead>
          <TableHead className="hidden lg:table-cell">Setups</TableHead>
          <TableHead className="hidden text-right md:table-cell">R</TableHead>
          <TableHead className="text-right">P&amp;L</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {trades.map((t) => {
          const setups = t.setups.join(", ");
          const position = positions.get(t.id);
          const r = tradeR(t);
          const selected = selectedIds.has(t.id);
          return (
            <TableRow
              key={t.id}
              data-state={selected ? "selected" : undefined}
              className="h-14 cursor-pointer"
              onClick={() => onActivate(t)}
            >
              {selecting && (
                <TableCell onClick={(e) => e.stopPropagation()}>
                  <Checkbox
                    checked={selected}
                    onCheckedChange={() => onToggle(t.id)}
                    aria-label={`Select ${t.symbol} trade${position ? ` #${position}` : ""}`}
                  />
                </TableCell>
              )}
              <TableCell className="num hidden text-muted-foreground sm:table-cell">
                {position ?? "—"}
              </TableCell>
              <TableCell>
                <p className="whitespace-nowrap">{formatTradeDate(t.openedAt)}</p>
                <p className="num text-xs text-muted-foreground">{formatTradeClock(t.openedAt)}</p>
              </TableCell>
              <TableCell className="hidden md:table-cell">
                <div className="flex max-w-40 items-center gap-1.5">
                  <span className="truncate">{accountNames.get(t.accountId) ?? "—"}</span>
                  <span
                    title="Trade # in this account"
                    className="num shrink-0 text-xs text-muted-foreground"
                  >
                    #{t.tradeNumber}
                  </span>
                </div>
              </TableCell>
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
              <TableCell className="hidden text-muted-foreground lg:table-cell">
                {t.session ?? "—"}
              </TableCell>
              <TableCell className="hidden text-muted-foreground lg:table-cell">
                <span className="block max-w-40 truncate">{setups || "—"}</span>
              </TableCell>
              <TableCell className="num hidden text-right text-muted-foreground md:table-cell">
                {r === null ? "—" : formatR(r)}
              </TableCell>
              <TableCell
                className={cn("num whitespace-nowrap text-right font-medium", toneText(t.pnl >= 0))}
              >
                {formatUsd(t.pnl, { showSign: true })}
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
