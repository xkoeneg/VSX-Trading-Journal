import { currentMonth, type MonthRef } from "@/lib/calendar";
import { formatR, formatUsdCompact } from "@/lib/format";
import { dateToDay } from "@/lib/trades";
import type { ViewerTrade } from "@/types/share";
import { TRADE_TIMEFRAMES, type Trade, type TradeTimeframe } from "@/types/trading";

/** Rounds away float dust (0.1 + 0.2) before a number is shown. */
export const round2 = (value: number) => Math.round(value * 100) / 100;

/**
 * What a group of trades added up to: a day, a week or the whole journal. R always works (it is
 * what a friend sees). The dollar fields are only filled for an investor (`money`), otherwise null.
 */
export interface Tally {
  trades: number;
  wins: number;
  losses: number;
  breakevens: number;
  /** Sum of the R of the trades that have one. */
  netR: number;
  /** How many trades had an R. 0 = netR means nothing. */
  rTrades: number;
  grossWinR: number;
  grossLossR: number;
  pnl: number | null;
  grossWin: number | null;
  grossLoss: number | null;
}

export function tally(trades: readonly ViewerTrade[], money: boolean): Tally {
  const t: Tally = {
    trades: trades.length,
    wins: 0,
    losses: 0,
    breakevens: 0,
    netR: 0,
    rTrades: 0,
    grossWinR: 0,
    grossLossR: 0,
    pnl: money ? 0 : null,
    grossWin: money ? 0 : null,
    grossLoss: money ? 0 : null,
  };
  for (const trade of trades) {
    if (trade.outcome === "Win") t.wins += 1;
    else if (trade.outcome === "Loss") t.losses += 1;
    else t.breakevens += 1;

    if (trade.r !== null) {
      t.rTrades += 1;
      t.netR += trade.r;
      if (trade.r > 0) t.grossWinR += trade.r;
      else if (trade.r < 0) t.grossLossR += -trade.r;
    }
    if (money && trade.pnl !== null) {
      t.pnl = (t.pnl ?? 0) + trade.pnl;
      if (trade.pnl > 0) t.grossWin = (t.grossWin ?? 0) + trade.pnl;
      else if (trade.pnl < 0) t.grossLoss = (t.grossLoss ?? 0) - trade.pnl;
    }
  }
  t.netR = round2(t.netR);
  t.grossWinR = round2(t.grossWinR);
  t.grossLossR = round2(t.grossLossR);
  return t;
}

export type DayTone = "profit" | "loss" | "flat";

/** Green, red or plain: by dollars for an investor, by R for a friend (or by wins vs losses without any R). */
export function tallyTone(t: Tally): DayTone {
  const score = t.pnl !== null ? t.pnl : t.rTrades > 0 ? t.netR : t.wins - t.losses;
  return score > 0 ? "profit" : score < 0 ? "loss" : "flat";
}

/** The trade's local day, "YYYY-MM-DD" (same rule as the journal's own calendar). */
export const viewerTradeDay = (t: Pick<ViewerTrade, "openedAt">) => dateToDay(new Date(t.openedAt));

/** The month of the newest trade, or null when there are none (the calendar opens on it). */
export function lastViewerMonth(trades: readonly ViewerTrade[]): MonthRef | null {
  let latest = Number.NEGATIVE_INFINITY;
  for (const t of trades) {
    const time = Date.parse(t.openedAt);
    if (time > latest) latest = time;
  }
  return Number.isFinite(latest) ? currentMonth(new Date(latest)) : null;
}

export interface ViewerCell {
  key: string;
  /** "YYYY-MM-DD", or null for the blank cells before the 1st and after the last day. */
  day: string | null;
  dayOfMonth: number;
  /** null when nothing was traded that day. */
  tally: Tally | null;
}

export interface ViewerWeek {
  id: string;
  /** Always 7 cells, Sunday first. */
  cells: ViewerCell[];
  /** The week's days that are in this month; null when nothing was traded. */
  tally: Tally | null;
}

const pad = (n: number) => String(n).padStart(2, "0");

/** The month as weeks of 7 cells, each day and each week already added up. */
export function buildViewerMonth(
  trades: readonly ViewerTrade[],
  ref: MonthRef,
  money: boolean,
): ViewerWeek[] {
  const prefix = `${ref.year}-${pad(ref.month + 1)}`;
  const byDay = new Map<string, ViewerTrade[]>();
  for (const t of trades) {
    const day = viewerTradeDay(t);
    if (!day.startsWith(prefix)) continue;
    byDay.set(day, [...(byDay.get(day) ?? []), t]);
  }

  const lead = new Date(ref.year, ref.month, 1).getDay();
  const daysInMonth = new Date(ref.year, ref.month + 1, 0).getDate();
  const slots = Math.ceil((lead + daysInMonth) / 7) * 7;

  const weeks: ViewerWeek[] = [];
  let cells: ViewerCell[] = [];
  let weekTrades: ViewerTrade[] = [];

  for (let slot = 0; slot < slots; slot += 1) {
    const dayOfMonth = slot - lead + 1;
    if (dayOfMonth < 1 || dayOfMonth > daysInMonth) {
      cells.push({ key: `blank-${slot}`, day: null, dayOfMonth: 0, tally: null });
    } else {
      const day = `${prefix}-${pad(dayOfMonth)}`;
      const list = byDay.get(day) ?? [];
      weekTrades = [...weekTrades, ...list];
      cells.push({
        key: day,
        day,
        dayOfMonth,
        tally: list.length > 0 ? tally(list, money) : null,
      });
    }
    if (cells.length === 7) {
      weeks.push({
        id: `week-${weeks.length}`,
        cells,
        tally: weekTrades.length > 0 ? tally(weekTrades, money) : null,
      });
      cells = [];
      weekTrades = [];
    }
  }
  return weeks;
}

/** Profit factor: gross win ÷ gross loss, in dollars for an investor, in R for a friend. */
export function profitFactor(t: Tally): { value: number | null; win: number; loss: number } {
  const money = t.grossWin !== null && t.grossLoss !== null;
  const win = money ? (t.grossWin ?? 0) : t.grossWinR;
  const loss = money ? (t.grossLoss ?? 0) : t.grossLossR;
  return { value: loss > 0 ? win / loss : null, win, loss };
}

/** 0–100. Break-even trades count as not won. */
export const winRate = (t: Tally) => (t.trades > 0 ? (t.wins / t.trades) * 100 : 0);

/** "p9v pgg-kq" becomes "P9VPGGKQ": a passcode is 8 letters and digits, however it was typed or pasted. */
export const cleanPasscode = (value: string) =>
  value
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .slice(0, 8);

export type OutcomeFilter = "all" | "Win" | "Loss";

/** The trade list under the calendar: one outcome and / or one picked day. Newest first. */
export function filterViewerTrades(
  trades: readonly ViewerTrade[],
  outcome: OutcomeFilter,
  day: string | null,
): ViewerTrade[] {
  return trades
    .filter((t) => (outcome === "all" ? true : t.outcome === outcome))
    .filter((t) => (day === null ? true : viewerTradeDay(t) === day))
    .sort((a, b) => Date.parse(b.openedAt) - Date.parse(a.openedAt));
}

/**
 * How a day or a week reads on the calendar. An investor gets the dollars with the R under it; a
 * friend gets the R only (or wins and losses when none of the trades has an R).
 */
export function tallyLabel(t: Tally): { main: string; sub: string | null } {
  const r = t.rTrades > 0 ? formatR(t.netR) : null;
  if (t.pnl !== null) return { main: formatUsdCompact(t.pnl, { showSign: true }), sub: r };
  return { main: r ?? `${t.wins}W ${t.losses}L`, sub: null };
}

/**
 * A viewer's trade dressed as a full `Trade`, only so the journal's own filter, sort and position
 * helpers (and its filter toolbar) can run on it. Everything a viewer is not allowed to know is
 * empty here. A friend has no dollars: the R stands in for them (pnl = R, risk = 1, so `tradeR` is
 * the R), and a trade without an R keeps its Win / Loss by a tiny pnl. These stand-ins are never
 * shown: the screens print the viewer trade's own fields.
 */
export function viewerAsTrade(v: ViewerTrade, money: boolean): Trade {
  const pnl = money
    ? (v.pnl ?? 0)
    : (v.r ?? (v.outcome === "Win" ? 0.0001 : v.outcome === "Loss" ? -0.0001 : 0));
  const risk = money ? v.risk : v.r !== null ? 1 : null;
  return {
    id: v.id,
    accountId: v.account ?? "",
    tradeNumber: v.tradeNumber,
    symbol: v.symbol,
    side: v.side,
    session: null,
    setups: [],
    confluences: [],
    mistakes: [],
    tags: [],
    entry: null,
    exit: null,
    stopLoss: null,
    takeProfit: null,
    size: null,
    pnl,
    risk,
    openedAt: v.openedAt,
    closedAt: v.closedAt,
    notes: null,
    rules: null,
    mistakesAnalysis: null,
    lessons: null,
    emotions: [],
    reviewedAt: null,
    chartNotes: Object.fromEntries(TRADE_TIMEFRAMES.map((tf) => [tf, ""])) as Record<
      TradeTimeframe,
      string
    >,
  };
}

export interface ViewerMonthSummary {
  /** Everything traded in the month. */
  tally: Tally;
  tradingDays: number;
  winningDays: number;
  losingDays: number;
}

/** The numbers above the calendar: the month added up, and how its days went. */
export function viewerMonthSummary(
  trades: readonly ViewerTrade[],
  ref: MonthRef,
  money: boolean,
): ViewerMonthSummary {
  const prefix = `${ref.year}-${pad(ref.month + 1)}`;
  const inMonth = trades.filter((t) => viewerTradeDay(t).startsWith(prefix));
  let tradingDays = 0;
  let winningDays = 0;
  let losingDays = 0;
  for (const week of buildViewerMonth(trades, ref, money)) {
    for (const cell of week.cells) {
      if (cell.tally === null) continue;
      tradingDays += 1;
      const tone = tallyTone(cell.tally);
      if (tone === "profit") winningDays += 1;
      else if (tone === "loss") losingDays += 1;
    }
  }
  return { tally: tally(inMonth, money), tradingDays, winningDays, losingDays };
}
