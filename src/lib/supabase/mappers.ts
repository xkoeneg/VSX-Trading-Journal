import { chartNotesFromJson, chartNotesToJson } from "@/lib/chart-notes";
import {
  DEFAULT_DAILY_RESET_HOUR,
  type AccountRecord,
  type AccountType,
  type Market,
  type Payout,
  type PayoutMode,
} from "@/types/account";
import {
  JOURNAL_COLORS,
  type JournalColor,
  type JournalKind,
  type JournalOption,
  type RulesStatus,
  type Trade,
  type TradeScreenshot,
  type TradeSide,
  type TradeTimeframe,
} from "@/types/trading";

/** Row shapes of the `accounts` and `trades` tables (see supabase/schema.sql). */
export interface AccountRow {
  id: string;
  name: string;
  account_number: string | null;
  firm: string;
  plan: string | null;
  type: string;
  market: string;
  starting_balance: number | string;
  liquidation_level: number | string | null;
  profit_target: number | string | null;
  daily_loss_limit: number | string | null;
  daily_reset_hour: number;
  violated: boolean;
  trailing_drawdown?: boolean | null;
}

export interface PayoutRow {
  id: string;
  account_id: string;
  amount: number | string;
  mode: string;
  paid_at: string;
  note: string | null;
}

export interface TradeRow {
  id: string;
  account_id: string;
  trade_number: number;
  symbol: string;
  side: string;
  session: string | null;
  setups: string[];
  confluences: string[];
  mistakes: string[];
  tags: string[];
  entry_price: number | string | null;
  exit_price: number | string | null;
  stop_loss: number | string | null;
  take_profit: number | string | null;
  size: number | string | null;
  pnl: number | string;
  risk: number | string | null;
  opened_at: string;
  closed_at: string | null;
  notes: string | null;
  rules: string | null;
  mistakes_analysis: string | null;
  lessons: string | null;
  /** Both need supabase/discipline-review.sql: an older database has no such columns. */
  emotions?: string[] | null;
  reviewed_at?: string | null;
  /** JSON object: timeframe → note (only the filled ones). */
  chart_notes: unknown;
}

const num = (value: number | string) => Number(value);
const numOrNull = (value: number | string | null) => (value === null ? null : Number(value));

export const accountFromRow = (row: AccountRow): AccountRecord => ({
  id: row.id,
  name: row.name,
  accountNumber: row.account_number,
  firm: row.firm,
  plan: row.plan,
  type: row.type as AccountType,
  market: row.market as Market,
  startingBalance: num(row.starting_balance),
  liquidationLevel: numOrNull(row.liquidation_level),
  profitTarget: numOrNull(row.profit_target),
  // `??`: a database that hasn't had supabase/daily-drawdown.sql run yet has no such columns.
  dailyLossLimit: numOrNull(row.daily_loss_limit ?? null),
  dailyResetHour: row.daily_reset_hour ?? DEFAULT_DAILY_RESET_HOUR,
  violated: row.violated ?? false,
  trailingDrawdown: row.trailing_drawdown ?? false,
});

/** `user_id` is not sent: the database fills it with the signed-in user. */
export const accountToRow = (account: AccountRecord): AccountRow => ({
  id: account.id,
  name: account.name,
  account_number: account.accountNumber,
  firm: account.firm,
  plan: account.plan,
  type: account.type,
  market: account.market,
  starting_balance: account.startingBalance,
  liquidation_level: account.liquidationLevel,
  profit_target: account.profitTarget,
  daily_loss_limit: account.dailyLossLimit,
  daily_reset_hour: account.dailyResetHour,
  violated: account.violated,
  trailing_drawdown: account.trailingDrawdown,
});

export const payoutFromRow = (row: PayoutRow): Payout => ({
  id: row.id,
  accountId: row.account_id,
  amount: num(row.amount),
  mode: row.mode as PayoutMode,
  // Postgres returns "+00:00"; the app keeps ISO strings ending in "Z".
  paidAt: new Date(row.paid_at).toISOString(),
  note: row.note,
});

export const payoutToRow = (payout: Payout): PayoutRow => ({
  id: payout.id,
  account_id: payout.accountId,
  amount: payout.amount,
  mode: payout.mode,
  paid_at: payout.paidAt,
  note: payout.note,
});

const isoOrNull = (value: string | null) => (value === null ? null : new Date(value).toISOString());

export const tradeFromRow = (row: TradeRow): Trade => ({
  id: row.id,
  accountId: row.account_id,
  tradeNumber: row.trade_number,
  symbol: row.symbol,
  side: row.side as TradeSide,
  session: row.session,
  setups: row.setups,
  confluences: row.confluences,
  mistakes: row.mistakes,
  tags: row.tags,
  entry: numOrNull(row.entry_price),
  exit: numOrNull(row.exit_price),
  stopLoss: numOrNull(row.stop_loss),
  takeProfit: numOrNull(row.take_profit),
  size: numOrNull(row.size),
  pnl: num(row.pnl),
  risk: numOrNull(row.risk),
  // Postgres returns "+00:00"; the app keeps ISO strings ending in "Z".
  openedAt: new Date(row.opened_at).toISOString(),
  closedAt: isoOrNull(row.closed_at),
  notes: row.notes,
  rules: row.rules as RulesStatus | null,
  mistakesAnalysis: row.mistakes_analysis,
  lessons: row.lessons,
  emotions: row.emotions ?? [],
  reviewedAt: isoOrNull(row.reviewed_at ?? null),
  chartNotes: chartNotesFromJson(row.chart_notes),
});

export const tradeToRow = (trade: Trade): TradeRow => ({
  id: trade.id,
  account_id: trade.accountId,
  trade_number: trade.tradeNumber,
  symbol: trade.symbol,
  side: trade.side,
  session: trade.session,
  setups: trade.setups,
  confluences: trade.confluences,
  mistakes: trade.mistakes,
  tags: trade.tags,
  entry_price: trade.entry,
  exit_price: trade.exit,
  stop_loss: trade.stopLoss,
  take_profit: trade.takeProfit,
  size: trade.size,
  pnl: trade.pnl,
  risk: trade.risk,
  opened_at: trade.openedAt,
  closed_at: trade.closedAt,
  notes: trade.notes,
  rules: trade.rules,
  mistakes_analysis: trade.mistakesAnalysis,
  lessons: trade.lessons,
  emotions: trade.emotions,
  reviewed_at: trade.reviewedAt,
  chart_notes: chartNotesToJson(trade.chartNotes),
});

export interface JournalOptionRow {
  id: string;
  kind: string;
  name: string;
  color: string;
  position: number;
}

const isJournalColor = (value: string): value is JournalColor =>
  (JOURNAL_COLORS as readonly string[]).includes(value);

export const journalOptionFromRow = (row: JournalOptionRow): JournalOption => ({
  id: row.id,
  kind: row.kind as JournalKind,
  name: row.name,
  // A colour this version doesn't know shows as plain instead of breaking the list.
  color: isJournalColor(row.color) ? row.color : "none",
  position: row.position,
});

/** `user_id` is not sent: the database fills it with the signed-in user. */
export const journalOptionToRow = (option: JournalOption): JournalOptionRow => ({
  id: option.id,
  kind: option.kind,
  name: option.name,
  color: option.color,
  position: option.position,
});

export interface TradeScreenshotRow {
  id: string;
  trade_id: string;
  timeframe: string;
  path: string;
  position: number;
}

export const screenshotFromRow = (row: TradeScreenshotRow): TradeScreenshot => ({
  id: row.id,
  tradeId: row.trade_id,
  timeframe: row.timeframe as TradeTimeframe,
  path: row.path,
  position: row.position,
});

/** `user_id` is not sent: the database fills it with the signed-in user. */
export const screenshotToRow = (shot: TradeScreenshot): TradeScreenshotRow => ({
  id: shot.id,
  trade_id: shot.tradeId,
  timeframe: shot.timeframe,
  path: shot.path,
  position: shot.position,
});
