import { filledChartNotes } from "@/lib/chart-notes";
import { toCsv, type CsvCell } from "@/lib/csv";
import { toDateTimeLocal } from "@/lib/format";
import { tradeOutcome, tradeR } from "@/lib/trades";
import type { Account } from "@/types/account";
import type { Trade } from "@/types/trading";

const HEADER = [
  "#",
  "Opened (local time)",
  "Closed (local time)",
  "Account",
  "Symbol",
  "Side",
  "Outcome",
  "Session",
  "Setups",
  "Confluences",
  "Mistakes",
  "Tags",
  "Entry",
  "Exit",
  "Stop loss",
  "Take profit",
  "Size",
  "P&L",
  "Risk",
  "R",
  "Rules",
  "Mistakes analysis",
  "Lessons",
  "Notes",
  "Chart notes",
];

const local = (iso: string | null) =>
  iso === null ? null : toDateTimeLocal(new Date(iso)).replace("T", " ");

const RULES_LABEL = { followed: "Followed", broken: "Broken" } as const;

/** The trades as CSV text, in the order given. Several setups, confluences, mistakes and tags are joined with "; ". */
export function tradesToCsv(trades: Trade[], accounts: Account[]): string {
  const accountNames = new Map(accounts.map((a) => [a.id, a.name]));
  const rows: CsvCell[][] = trades.map((t) => [
    t.tradeNumber,
    local(t.openedAt),
    local(t.closedAt),
    accountNames.get(t.accountId) ?? "",
    t.symbol,
    t.side,
    tradeOutcome(t),
    t.session,
    t.setups.join("; "),
    t.confluences.join("; "),
    t.mistakes.join("; "),
    t.tags.join("; "),
    t.entry,
    t.exit,
    t.stopLoss,
    t.takeProfit,
    t.size,
    t.pnl,
    t.risk,
    tradeR(t),
    t.rules === null ? null : RULES_LABEL[t.rules],
    t.mistakesAnalysis,
    t.lessons,
    t.notes,
    filledChartNotes(t.chartNotes)
      .map((n) => `${n.label}: ${n.note}`)
      .join("\n"),
  ]);
  return toCsv([HEADER, ...rows]);
}
