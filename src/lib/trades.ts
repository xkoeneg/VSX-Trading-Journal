import { formatPercent, formatRatio, formatUsd, toDateTimeLocal } from "@/lib/format";
import type {
  DashboardMetric,
  EquityPoint,
  MetricTone,
  Trade,
  TradeEquityPoint,
  TradeOutcome,
  TradeSide,
} from "@/types/trading";

/** Win / Loss / BE (break-even) from the P&L. */
export const tradeOutcome = (t: Trade): TradeOutcome =>
  t.pnl > 0 ? "Win" : t.pnl < 0 ? "Loss" : "BE";

export const FILTER_ALL = "all";
/** The value of the Mistakes filter that keeps the trades without any mistake. */
export const NO_MISTAKES = "__none__";

export type RulesFilter = "followed" | "broken" | "unmarked";
export type ScreenshotsFilter = "with" | "without";

/**
 * What the Trade History toolbar narrows the list by. `from`/`to` are local "YYYY-MM-DD" days.
 * The four money / R fields are typed text ("" = no limit); text that is not a number is ignored.
 */
export interface TradeFilters {
  /** Free text, matched against symbol, setups and notes. */
  query: string;
  side: TradeSide | typeof FILTER_ALL;
  outcome: TradeOutcome | typeof FILTER_ALL;
  /** A setup name, or FILTER_ALL. */
  setup: string;
  /** A session name, or FILTER_ALL. */
  session: string;
  from: string | null;
  to: string | null;
  /** Rules followed / broken / not marked yet. */
  rules: RulesFilter | typeof FILTER_ALL;
  /** A symbol, or FILTER_ALL. */
  symbol: string;
  /** A confluence name, or FILTER_ALL. */
  confluence: string;
  /** A mistake name, NO_MISTAKES, or FILTER_ALL. */
  mistake: string;
  /** An emotion name, or FILTER_ALL. */
  emotion: string;
  /** A tag, or FILTER_ALL. */
  tag: string;
  /** Weekday the trade was opened on, "0" (Sunday) to "6", or FILTER_ALL. */
  day: string;
  /** Has chart screenshots or not (needs the set of trade ids that have them, see `filterTrades`). */
  screenshots: ScreenshotsFilter | typeof FILTER_ALL;
  pnlMin: string;
  pnlMax: string;
  rMin: string;
  rMax: string;
}

export const DEFAULT_TRADE_FILTERS: TradeFilters = {
  query: "",
  side: FILTER_ALL,
  outcome: FILTER_ALL,
  setup: FILTER_ALL,
  session: FILTER_ALL,
  from: null,
  to: null,
  rules: FILTER_ALL,
  symbol: FILTER_ALL,
  confluence: FILTER_ALL,
  mistake: FILTER_ALL,
  emotion: FILTER_ALL,
  tag: FILTER_ALL,
  day: FILTER_ALL,
  screenshots: FILTER_ALL,
  pnlMin: "",
  pnlMax: "",
  rMin: "",
  rMax: "",
};

/** A typed number, or null when empty or not a number. */
const parseLimit = (text: string): number | null => {
  if (text.trim() === "") return null;
  const n = Number(text);
  return Number.isFinite(n) ? n : null;
};

/** "2025-09-22" for a Date, in the user's own timezone. */
export const dateToDay = (d: Date) => toDateTimeLocal(d).slice(0, 10);

/** Local midnight of a "YYYY-MM-DD" day. */
export function dayToDate(day: string): Date {
  const [y = 0, m = 1, d = 1] = day.split("-").map(Number);
  return new Date(y, m - 1, d);
}

/** Filters of the first row (side, outcome, rules, setup, session, dates). */
export function mainFilterCount(f: TradeFilters): number {
  return (
    [f.side, f.outcome, f.rules, f.setup, f.session].filter((v) => v !== FILTER_ALL).length +
    (f.from !== null || f.to !== null ? 1 : 0)
  );
}

/** Filters of the "More filters" rows (symbol, confluence, mistake, emotion, tag, day, charts, P&L, R). */
export function moreFilterCount(f: TradeFilters): number {
  return (
    [f.symbol, f.confluence, f.mistake, f.emotion, f.tag, f.day, f.screenshots].filter(
      (v) => v !== FILTER_ALL,
    ).length +
    (parseLimit(f.pnlMin) !== null || parseLimit(f.pnlMax) !== null ? 1 : 0) +
    (parseLimit(f.rMin) !== null || parseLimit(f.rMax) !== null ? 1 : 0)
  );
}

/** Active filters other than the search text (the toolbar shows that one itself). */
export const activeFilterCount = (f: TradeFilters): number =>
  mainFilterCount(f) + moreFilterCount(f);

export const hasActiveFilters = (f: TradeFilters) =>
  f.query.trim() !== "" || activeFilterCount(f) > 0;

/**
 * Applies the filters; keeps the incoming order. Returns the same array when nothing is active.
 * `withScreenshots` = ids of the trades that have chart screenshots (for the Charts filter; without
 * it that filter is ignored).
 */
export function filterTrades(
  trades: Trade[],
  f: TradeFilters,
  withScreenshots?: ReadonlySet<string>,
): Trade[] {
  if (!hasActiveFilters(f)) return trades;
  const terms = f.query.toLowerCase().split(/\s+/).filter(Boolean);
  const pnlMin = parseLimit(f.pnlMin);
  const pnlMax = parseLimit(f.pnlMax);
  const rMin = parseLimit(f.rMin);
  const rMax = parseLimit(f.rMax);
  return trades.filter((t) => {
    if (f.side !== FILTER_ALL && t.side !== f.side) return false;
    if (f.outcome !== FILTER_ALL && tradeOutcome(t) !== f.outcome) return false;
    if (f.setup !== FILTER_ALL && !t.setups.includes(f.setup)) return false;
    if (f.session !== FILTER_ALL && t.session !== f.session) return false;
    if (f.rules === "followed" && t.rules !== "followed") return false;
    if (f.rules === "broken" && t.rules !== "broken") return false;
    if (f.rules === "unmarked" && t.rules !== null) return false;
    if (f.symbol !== FILTER_ALL && t.symbol !== f.symbol) return false;
    if (f.confluence !== FILTER_ALL && !t.confluences.includes(f.confluence)) return false;
    if (f.mistake === NO_MISTAKES) {
      if (t.mistakes.length > 0) return false;
    } else if (f.mistake !== FILTER_ALL && !t.mistakes.includes(f.mistake)) return false;
    if (f.emotion !== FILTER_ALL && !t.emotions.includes(f.emotion)) return false;
    if (f.tag !== FILTER_ALL && !t.tags.includes(f.tag)) return false;
    if (f.from !== null || f.to !== null || f.day !== FILTER_ALL) {
      const opened = new Date(t.openedAt);
      const day = dateToDay(opened);
      if (f.from !== null && day < f.from) return false;
      if (f.to !== null && day > f.to) return false;
      if (f.day !== FILTER_ALL && String(opened.getDay()) !== f.day) return false;
    }
    if (withScreenshots !== undefined && f.screenshots !== FILTER_ALL) {
      if (withScreenshots.has(t.id) !== (f.screenshots === "with")) return false;
    }
    if (pnlMin !== null && t.pnl < pnlMin) return false;
    if (pnlMax !== null && t.pnl > pnlMax) return false;
    if (rMin !== null || rMax !== null) {
      const r = tradeR(t);
      if (r === null) return false;
      if (rMin !== null && r < rMin) return false;
      if (rMax !== null && r > rMax) return false;
    }
    if (terms.length > 0) {
      const haystack = [
        t.symbol,
        ...t.setups,
        ...t.confluences,
        ...t.mistakes,
        t.notes ?? "",
        t.mistakesAnalysis ?? "",
        t.lessons ?? "",
        ...Object.values(t.chartNotes),
      ]
        .join(" ")
        .toLowerCase();
      if (!terms.every((term) => haystack.includes(term))) return false;
    }
    return true;
  });
}

const sortedUnique = (values: string[]) => [...new Set(values)].sort((a, b) => a.localeCompare(b));

/** Every setup name used in these trades (options for the Setup filter). */
export const tradeSetups = (trades: Trade[]) => sortedUnique(trades.flatMap((t) => t.setups));

/** Every confluence name used in these trades (options for the Confluence filter). */
export const tradeConfluences = (trades: Trade[]) =>
  sortedUnique(trades.flatMap((t) => t.confluences));

/** Every mistake name used in these trades (options for the Mistakes filter). */
export const tradeMistakes = (trades: Trade[]) => sortedUnique(trades.flatMap((t) => t.mistakes));

/** Every emotion name used in these trades (options for the Emotion filter). */
export const tradeEmotions = (trades: Trade[]) => sortedUnique(trades.flatMap((t) => t.emotions));

/** Every tag used in these trades (options for the Tag filter). */
export const tradeTags = (trades: Trade[]) => sortedUnique(trades.flatMap((t) => t.tags));

/** Every symbol used so far, for the symbol suggestions. */
export const tradeSymbols = (trades: Trade[]) => sortedUnique(trades.map((t) => t.symbol));

/** Every session name used in these trades (options for the Session filter). */
export const tradeSessions = (trades: Trade[]) =>
  sortedUnique(trades.flatMap((t) => (t.session ? [t.session] : [])));

/**
 * Where each trade sits in the list it is given, by its date and time: the oldest is 1, the newest is
 * the total. Accounts don't matter, so no two trades share a position. Trades at the very same time
 * keep the journal's order (the list is newest first). This is the small `#` in a card's top left.
 */
export function tradePositions(trades: Trade[]): Map<string, number> {
  const ordered = trades
    .map((t, i) => ({ id: t.id, i, time: Date.parse(t.openedAt) }))
    .sort((a, b) => a.time - b.time || b.i - a.i);
  return new Map(ordered.map((o, index) => [o.id, index + 1]));
}

/**
 * The `#` a new trade of this account gets: one more than the highest `#` the account already has
 * (1 for an account without trades). Every account counts its own trades. This is the `#` typed in
 * the trade form and shown beside the P&L on a card.
 */
export const nextTradeNumber = (
  trades: Pick<Trade, "accountId" | "tradeNumber">[],
  accountId: string,
) =>
  trades.reduce((max, t) => (t.accountId === accountId ? Math.max(max, t.tradeNumber) : max), 0) +
  1;

/** The R multiple: P&L ÷ the money risked. null without a (positive) risk. */
export const tradeR = (t: Pick<Trade, "pnl" | "risk">): number | null =>
  t.risk !== null && t.risk > 0 ? t.pnl / t.risk : null;

export interface TradeStats {
  total: number;
  wins: number;
  losses: number;
  breakevens: number;
  netPnl: number;
  /** Sum of winning trades (positive). */
  grossWin: number;
  /** Sum of losing trades, as a positive number. */
  grossLoss: number;
  /** 0–100, break-even trades count as not won. */
  winRate: number;
  avgWin: number;
  /** Positive number. */
  avgLoss: number;
  /** Gross win ÷ gross loss. null until there is a losing trade. */
  profitFactor: number | null;
  /** Average win ÷ average loss. null until there is a win and a loss. */
  riskReward: number | null;
  /** 0–100: share of the reviewed trades (rules marked) where the rules were followed. */
  disciplineRate: number;
}

export function tradeStats(trades: Trade[]): TradeStats {
  let wins = 0;
  let losses = 0;
  let grossWin = 0;
  let grossLoss = 0;
  let followed = 0;
  let reviewed = 0;
  for (const t of trades) {
    if (t.pnl > 0) {
      wins += 1;
      grossWin += t.pnl;
    } else if (t.pnl < 0) {
      losses += 1;
      grossLoss += -t.pnl;
    }
    if (t.rules !== null) reviewed += 1;
    if (t.rules === "followed") followed += 1;
  }
  const total = trades.length;
  const avgWin = wins ? grossWin / wins : 0;
  const avgLoss = losses ? grossLoss / losses : 0;
  return {
    total,
    wins,
    losses,
    breakevens: total - wins - losses,
    netPnl: grossWin - grossLoss,
    grossWin,
    grossLoss,
    winRate: total ? (wins / total) * 100 : 0,
    avgWin,
    avgLoss,
    profitFactor: grossLoss > 0 ? grossWin / grossLoss : null,
    riskReward: avgWin > 0 && avgLoss > 0 ? avgWin / avgLoss : null,
    disciplineRate: reviewed ? (followed / reviewed) * 100 : 0,
  };
}

/** Win rate / discipline rate (0–100): below 50 bad, 50 up to 60 so-so, 60 and up good. */
export const rateTone = (percent: number): MetricTone =>
  percent >= 60 ? "good" : percent >= 50 ? "warn" : "bad";

/** Profit factor: below 1 loses money, 1 up to 1.5 is thin, 1.5 and up is good. No verdict until a loss exists. */
export const profitFactorTone = (pf: number | null): MetricTone =>
  pf === null ? "neutral" : pf >= 1.5 ? "good" : pf >= 1 ? "warn" : "bad";

/** The four KPI tiles of the dashboard. */
export function buildDashboardMetrics(s: TradeStats): DashboardMetric[] {
  const empty = s.total === 0;
  const pf = s.profitFactor;
  const rr = s.riskReward;
  return [
    {
      id: "win-rate",
      label: "Win Rate",
      value: empty ? "—" : formatPercent(s.winRate, 1),
      hint: empty ? "No trades yet" : `${s.wins} of ${s.total} trades`,
      progress: s.winRate,
      tone: empty ? "neutral" : rateTone(s.winRate),
    },
    {
      id: "profit-factor",
      label: "Profit Factor",
      value: pf === null ? "—" : formatRatio(pf),
      hint: "Gross win ÷ gross loss",
      progress: pf === null ? 0 : Math.min(100, (pf / 3) * 100),
      tone: profitFactorTone(pf),
    },
    {
      id: "avg-win-loss",
      label: "Avg Win / Loss",
      value: empty ? "—" : `${formatUsd(s.avgWin)} / ${formatUsd(s.avgLoss)}`,
      hint: rr === null ? "Needs a win and a loss" : `${formatRatio(rr)} R ratio`,
      progress: rr === null ? 0 : Math.min(100, (rr / 3) * 100),
      // No verdict: what a good ratio is depends on the win rate (a 70% win rate can live with a low one).
      tone: "neutral",
    },
    {
      id: "discipline-rate",
      label: "Discipline Rate",
      value: empty ? "—" : formatPercent(s.disciplineRate, 0),
      hint: "Rules followed",
      progress: s.disciplineRate,
      tone: empty ? "neutral" : rateTone(s.disciplineRate),
    },
  ];
}

const dayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

/**
 * Daily equity curve: starts at `startingBalance` the day before the first trade, then adds each
 * day's trade P&L, through today. Empty when there are no trades.
 * `startingBalance` is the sum of the starting balances of the accounts the trades belong to.
 */
export function equityCurve(
  trades: Trade[],
  startingBalance: number,
  now = new Date(),
): EquityPoint[] {
  if (trades.length === 0) return [];

  const pnlByDay = new Map<string, number>();
  let first = Infinity;
  let last = startOfDay(now).getTime();
  for (const t of trades) {
    const day = startOfDay(new Date(t.openedAt));
    pnlByDay.set(dayKey(day), (pnlByDay.get(dayKey(day)) ?? 0) + t.pnl);
    first = Math.min(first, day.getTime());
    last = Math.max(last, day.getTime());
  }

  const cursor = new Date(first);
  cursor.setDate(cursor.getDate() - 1); // baseline point before the first trade
  const points: EquityPoint[] = [];
  let equity = startingBalance;
  while (cursor.getTime() <= last) {
    equity += pnlByDay.get(dayKey(cursor)) ?? 0;
    points.push({
      date: cursor.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
      equity,
    });
    cursor.setDate(cursor.getDate() + 1);
  }
  return points;
}

export interface TradeEquityCurve {
  /** Starting point + one point per trade in the range (empty when there are no trades). */
  points: TradeEquityPoint[];
  /** Equity at the end of the range minus equity at its start. */
  pnl: number;
  /** `pnl` as a percent of the equity at the start of the range. */
  pct: number;
  /** Dates the range covers, e.g. "Sep 9 – Sep 22, 2026". null when there are no trades. */
  span: string | null;
}

const EMPTY_CURVE: TradeEquityCurve = { points: [], pnl: 0, pct: 0, span: null };

const shortDay = (d: Date) => d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
const longDay = (d: Date) =>
  d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
const longDayTime = (d: Date) =>
  d.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });

/**
 * Equity curve with one point per trade, for the LAST `lastN` trades (Infinity = every trade).
 * Counting trades instead of days keeps the curve useful for bursty or old journals. Starts at the
 * equity just before the range (`startingBalance` plus the P&L of older trades), so `pnl` / `pct`
 * describe the range only. `trades` is newest first (like the rest of the app); `startingBalance`
 * is the sum of the starting balances of the accounts the trades belong to.
 */
export function tradeEquityCurve(
  trades: Trade[],
  startingBalance: number,
  lastN = Number.POSITIVE_INFINITY,
): TradeEquityCurve {
  // Oldest first. Same-time ties keep the journal's order (the list is newest first).
  const ordered = trades
    .map((trade, i) => ({ trade, i, time: new Date(trade.openedAt).getTime() }))
    .sort((a, b) => a.time - b.time || b.i - a.i);
  if (ordered.length === 0) return EMPTY_CURVE;

  const keep = Number.isFinite(lastN) ? Math.max(1, Math.floor(lastN)) : ordered.length;
  const olderCount = Math.max(0, ordered.length - keep);
  const inside = ordered.slice(olderCount);
  const base = ordered.slice(0, olderCount).reduce((sum, o) => sum + o.trade.pnl, startingBalance);

  const points: TradeEquityPoint[] = [
    { index: 0, date: "Start", fullDate: "Start", tradeNumber: null, pnl: null, equity: base },
  ];
  let equity = base;
  for (const [n, { trade, time }] of inside.entries()) {
    equity += trade.pnl;
    const when = new Date(time);
    points.push({
      index: points.length,
      date: shortDay(when),
      fullDate: longDayTime(when),
      // Same as the `#` in the top left of a Trade History card: position by date, oldest = 1
      // (accounts don't matter, so no two points share a number).
      tradeNumber: olderCount + n + 1,
      pnl: trade.pnl,
      equity,
    });
  }

  const first = new Date(inside[0]?.time ?? 0);
  const last = new Date(inside[inside.length - 1]?.time ?? 0);
  const span =
    dateToDay(first) === dateToDay(last) ? longDay(last) : `${shortDay(first)} – ${longDay(last)}`;

  const pnl = equity - base;
  return { points, pnl, pct: base ? (pnl / base) * 100 : 0, span };
}
