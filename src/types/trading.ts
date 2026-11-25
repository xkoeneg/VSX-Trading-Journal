export const TRADE_SIDES = ["Long", "Short"] as const;
export type TradeSide = (typeof TRADE_SIDES)[number];

/** Derived from P&L (see `tradeOutcome` in lib/trades.ts), never stored. */
export type TradeOutcome = "Win" | "Loss" | "BE";

/** Did the trader follow their rules? null = not reviewed yet. */
export const RULES_STATUSES = ["followed", "broken"] as const;
export type RulesStatus = (typeof RULES_STATUSES)[number];

/** Optional DB-style fields are `null` (not undefined) so they map 1:1 to nullable Supabase columns. */
export interface Trade {
  id: string;
  /** The account this trade was taken on. */
  accountId: string;
  /** The `#` shown in Trade History. Filled automatically (next number) but editable. */
  tradeNumber: number;
  symbol: string;
  side: TradeSide;
  /** Trading session, e.g. "NY". */
  session: string | null;
  setups: string[];
  confluences: string[];
  /** Mistakes made on this trade (names from the user's own list). */
  mistakes: string[];
  tags: string[];
  /** Prices and size are optional: a trade can be logged with just its P&L. */
  entry: number | null;
  /** null while the trade has no exit price. */
  exit: number | null;
  stopLoss: number | null;
  takeProfit: number | null;
  size: number | null;
  /** Profit/loss in USD. */
  pnl: number;
  /** Money risked on the trade, in USD. The R multiple is derived from it (see `tradeR`). */
  risk: number | null;
  /** When the trade was taken (ISO 8601, UTC). */
  openedAt: string;
  /** When it was closed (ISO 8601, UTC), if the user filled it in. */
  closedAt: string | null;
  notes: string | null;
  rules: RulesStatus | null;
  mistakesAnalysis: string | null;
  lessons: string | null;
  /** Feelings noted in the discipline review (names from the user's own list). */
  emotions: string[];
  /** When the discipline review was saved (ISO 8601, UTC). null = still pending review. */
  reviewedAt: string | null;
  /** A note per chart timeframe ("" = none), for what matters on that chart only. */
  chartNotes: Record<TradeTimeframe, string>;
}

/** The chart timeframes a trade can have screenshots for (Execution/Result first). */
export const TRADE_TIMEFRAMES = ["result", "daily", "4h", "1h", "30m", "15m", "5m", "1m"] as const;
export type TradeTimeframe = (typeof TRADE_TIMEFRAMES)[number];

export const TIMEFRAME_LABELS: Record<TradeTimeframe, string> = {
  result: "Execution/Result",
  daily: "Daily",
  "4h": "4H",
  "1h": "1H",
  "30m": "30M",
  "15m": "15M",
  "5m": "5M",
  "1m": "1M",
};

/** One chart screenshot of a trade. A trade can have many per timeframe. */
export interface TradeScreenshot {
  id: string;
  tradeId: string;
  timeframe: TradeTimeframe;
  /** Its path in the private "trade-screenshots" storage bucket. */
  path: string;
  /** Where it sits among the trade's pictures (smaller = earlier); the user drags to reorder. */
  position: number;
}

/** The kinds of entries in the user's own pick-lists (setups, confluences, mistakes, emotions). */
export const JOURNAL_KINDS = ["setup", "confluence", "mistake", "emotion"] as const;
export type JournalKind = (typeof JOURNAL_KINDS)[number];

/** The colours a pick-list choice can wear ("none" = plain). Drawn from the theme in `lib/journal-colors`. */
export const JOURNAL_COLORS = [
  "none",
  "green",
  "red",
  "amber",
  "blue",
  "purple",
  "pink",
  "slate",
] as const;
export type JournalColor = (typeof JOURNAL_COLORS)[number];

/** One saved choice of a pick-list. Trades keep the NAME, so removing a choice never edits a trade. */
export interface JournalOption {
  id: string;
  kind: JournalKind;
  name: string;
  color: JournalColor;
  /** Where it sits in its list (0 = first); the user drags choices to reorder. */
  position: number;
}

/** Input of "New trade" — everything except what the system fills in. */
export type NewTrade = Omit<Trade, "id">;

export interface EquityPoint {
  date: string;
  equity: number;
}

/** One point of the per-trade equity curve (see `tradeEquityCurve` in lib/trades.ts). */
export interface TradeEquityPoint {
  /** Position on the chart: 0 is the starting point, then one per trade. */
  index: number;
  /** Short x-axis label, e.g. "Aug 28" ("Start" for the starting point). */
  date: string;
  /** Tooltip date + time, e.g. "Aug 28, 2026, 2:15 PM" ("Start" for the starting point). */
  fullDate: string;
  /** The trade's position by date, oldest = 1 (the `#` in a Trade History card's top left). null for the starting point. */
  tradeNumber: number | null;
  /** That trade's P&L in USD. null for the starting point. */
  pnl: number | null;
  /** Equity right after this trade. */
  equity: number;
}

/** How a KPI looks: traffic-light colors for good / so-so / bad, or plain when there is no verdict. */
export type MetricTone = "good" | "warn" | "bad" | "neutral";

export interface DashboardMetric {
  id: string;
  label: string;
  value: string;
  hint: string;
  /** 0–100, drives the progress bar. */
  progress: number;
  /** Color of the progress bar (see `toneBar` in lib/tone.ts). */
  tone: MetricTone;
}
