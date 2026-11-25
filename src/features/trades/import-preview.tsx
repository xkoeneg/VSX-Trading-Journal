import { formatTradeClock, formatTradeDate, formatUsd } from "@/lib/format";
import type { MtTrade } from "@/lib/mt-fields";
import type { MtParseResult } from "@/lib/mt-report";
import { toneText } from "@/lib/tone";
import { cn } from "@/lib/utils";

const MAX_PROBLEMS = 3;

function Tile({ label, value }: { label: string; value: number }) {
  return (
    <div className="surface-inset p-3">
      <p className="text-[11px] text-muted-foreground">{label}</p>
      <p className="num text-lg font-semibold">{value}</p>
    </div>
  );
}

const stamp = (iso: string) => `${formatTradeDate(iso)} · ${formatTradeClock(iso)}`;

/** "Sep 9 · 21:31 → Sep 12 · 02:05": when the file's trades happened, so a wrong clock is easy to spot. */
function period(trades: MtTrade[]) {
  const times = trades.map((t) => t.openedAt).sort();
  const [first] = times;
  const last = times[times.length - 1];
  if (first === undefined || last === undefined) return null;
  return first === last ? stamp(first) : `${stamp(first)} → ${stamp(last)}`;
}

/** What an import would do, shown before anything is saved. */
export function ImportPreview({
  result,
  fresh,
  fixes,
  duplicates,
}: {
  result: MtParseResult;
  fresh: MtTrade[];
  /** Trades already in the journal that this file corrects (see `splitImport`). */
  fixes: number;
  duplicates: number;
}) {
  const { trades, problems } = result;
  if (trades.length === 0 && problems.length === 0) {
    return (
      <p className="surface-inset p-3 text-sm text-muted-foreground">
        No closed trades found in this file. Use a MetaTrader report: in MT5 "Save as Report"
        (HTML), in MT4 "Save as Detailed Report" or a CSV export of the history.
      </p>
    );
  }

  const net = fresh.reduce((sum, t) => sum + t.pnl, 0);
  const when = period(trades);
  return (
    <div className="grid gap-3">
      <div className={cn("grid gap-3", fixes > 0 ? "grid-cols-2 sm:grid-cols-4" : "grid-cols-3")}>
        <Tile label="New" value={fresh.length} />
        {fixes > 0 && <Tile label="To update" value={fixes} />}
        <Tile label="Already imported" value={duplicates} />
        <Tile label="Skipped" value={problems.length} />
      </div>
      {when !== null && (
        <p className="text-sm text-muted-foreground">
          Trades from <span className="num text-foreground">{when}</span>
        </p>
      )}
      {fresh.length > 0 && (
        <p className="text-sm text-muted-foreground">
          Net P&L of the new trades:{" "}
          <span className={cn("num font-medium", toneText(net >= 0))}>
            {formatUsd(net, { showSign: true, decimals: 2 })}
          </span>
        </p>
      )}
      {problems.length > 0 && (
        <ul className="surface-inset grid gap-1 p-3 text-xs text-muted-foreground">
          {problems.slice(0, MAX_PROBLEMS).map((p) => (
            <li key={p.ticket}>
              <span className="num text-foreground">#{p.ticket}</span> — {p.reason}
            </li>
          ))}
          {problems.length > MAX_PROBLEMS && <li>+ {problems.length - MAX_PROBLEMS} more</li>}
        </ul>
      )}
    </div>
  );
}
