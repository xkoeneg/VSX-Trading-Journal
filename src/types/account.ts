export const ACCOUNT_TYPES = ["Demo", "Eval", "Funded", "Live"] as const;
export type AccountType = (typeof ACCOUNT_TYPES)[number];

export const MARKETS = ["CFD", "Futures", "Forex", "Stocks", "Crypto"] as const;
export type Market = (typeof MARKETS)[number];

/** Optional DB-style fields are `null` (not undefined) so they map 1:1 to nullable Supabase columns. */
export interface Account {
  id: string;
  /** Your nickname, e.g. "Main". */
  name: string;
  accountNumber: string | null;
  /** Prop firm or broker, e.g. "FTMO", "Interactive Brokers". */
  firm: string;
  /** Program / plan, e.g. "Step 2 Standard". */
  plan: string | null;
  type: AccountType;
  market: Market;
  startingBalance: number;
  /** Current balance. Derived (starting balance + the account's trade P&L), never stored. */
  balance: number;
  /** Balance at which the account is breached (max-drawdown floor). null = no limit. */
  liquidationLevel: number | null;
  /**
   * The liquidation level trails the highest end-of-day balance (futures style) and locks at the
   * starting balance. `liquidationLevel` is then where it starts.
   */
  trailingDrawdown: boolean;
  /** The liquidation level right now. Derived: equals `liquidationLevel`, or the trailed level. */
  liquidationFloor: number | null;
  /** Balance the account should reach (profit goal). null = no target. */
  profitTarget: number | null;
  /** Most the account may lose (closed trades) in one trading day, in USD. null = no daily limit. */
  dailyLossLimit: number | null;
  /** Hour of day (0–23, Philippine time) when a new trading day starts. */
  dailyResetHour: number;
  /** Marked as violated by hand (a rule break the app can't see). Cleared by a reset payout. */
  violated: boolean;
}

/** Default start of the trading day: 5:00 AM Philippine time. */
export const DEFAULT_DAILY_RESET_HOUR = 5;

/** What is stored: an account without its derived balance. This is the table's shape. */
export type AccountRecord = Omit<Account, "balance" | "liquidationFloor">;

/** Input of "Add account" — everything except what the system fills in. */
export type NewAccount = Omit<Account, "id" | "balance" | "liquidationFloor">;

/** "reset": balance goes back to the starting balance and a new cycle starts (CFD). "deduct": the payout is only subtracted (futures). */
export const PAYOUT_MODES = ["reset", "deduct"] as const;
export type PayoutMode = (typeof PAYOUT_MODES)[number];

/** A payout taken from an account. Stored in its own table (`payouts`). */
export interface Payout {
  id: string;
  accountId: string;
  /** What was received, in USD. 0 is allowed for a reset without a payout. */
  amount: number;
  mode: PayoutMode;
  /** When it happened (ISO 8601, UTC). A "reset" starts a new cycle at this moment. */
  paidAt: string;
  note: string | null;
}

export type NewPayout = Omit<Payout, "id">;
