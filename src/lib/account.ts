import { walkFloor, type BalanceEvent } from "@/lib/cycle-floor";
import { formatPercent, formatUsd } from "@/lib/format";
import type { Account, AccountRecord, Payout } from "@/types/account";
import type { Trade } from "@/types/trading";

/**
 * When the account's current cycle began: the date of its latest "reset" payout (ISO), or null when
 * it was never reset. Trades before that moment belong to an earlier cycle.
 */
export function cycleStartOf(accountId: string, payouts: Payout[]): string | null {
  let latest: Payout | null = null;
  for (const p of payouts) {
    if (p.accountId !== accountId || p.mode !== "reset") continue;
    if (latest === null || Date.parse(p.paidAt) > Date.parse(latest.paidAt)) latest = p;
  }
  return latest?.paidAt ?? null;
}

const sinceMs = (since: string | null) =>
  since === null ? Number.NEGATIVE_INFINITY : Date.parse(since);

/**
 * Current balance: starting balance plus the P&L of the account's trades in its current cycle, minus
 * the "deduct" payouts of that cycle. A "reset" payout starts a new cycle at the starting balance.
 */
export function accountBalance(a: AccountRecord, trades: Trade[], payouts: Payout[] = []) {
  const from = sinceMs(cycleStartOf(a.id, payouts));
  let balance = a.startingBalance;
  for (const t of trades) {
    if (t.accountId === a.id && Date.parse(t.openedAt) > from) balance += t.pnl;
  }
  for (const p of payouts) {
    if (p.accountId === a.id && p.mode === "deduct" && Date.parse(p.paidAt) > from) {
      balance -= p.amount;
    }
  }
  return balance;
}

/** The balance events (trades + "deduct" payouts) of the account's current cycle. */
function cycleEvents(
  a: AccountRecord,
  trades: DailyLossTrade[],
  payouts: Payout[],
): BalanceEvent[] {
  const from = sinceMs(cycleStartOf(a.id, payouts));
  return [
    ...trades
      .filter((t) => t.accountId === a.id && Date.parse(t.openedAt) > from)
      .map((t) => ({ time: Date.parse(t.openedAt), delta: t.pnl, order: 0 })),
    ...payouts
      .filter((p) => p.accountId === a.id && p.mode === "deduct" && Date.parse(p.paidAt) > from)
      .map((p) => ({ time: Date.parse(p.paidAt), delta: -p.amount, order: 1 })),
  ];
}

const walkOf = (a: AccountRecord, events: BalanceEvent[], now: number) =>
  walkFloor(events, {
    startingBalance: a.startingBalance,
    level: a.liquidationLevel,
    trailing: a.trailingDrawdown,
    dayOf: (time) => tradingDayIndex(time, a.dailyResetHour),
    beforeDay: tradingDayIndex(now, a.dailyResetHour),
  });

/**
 * The liquidation level right now. A fixed account: its `liquidationLevel`. A trailing account: the
 * level follows the highest end-of-day balance of the current cycle and locks at the starting balance.
 */
export function accountFloor(
  a: AccountRecord,
  trades: DailyLossTrade[],
  payouts: Payout[] = [],
  now: number = Date.now(),
): number | null {
  if (!a.trailingDrawdown) return a.liquidationLevel;
  return walkOf(a, cycleEvents(a, trades, payouts), now).floor;
}

/** Whether the trailing floor has locked at the starting balance (it can't rise any more). */
export const floorLocked = (a: Account) =>
  a.trailingDrawdown && a.liquidationFloor !== null && a.liquidationFloor >= a.startingBalance;

/** Profit/loss since the account started, in USD. */
export const accountPnl = (a: Account) => a.balance - a.startingBalance;

/** Percent change since start, e.g. 4.82 = +4.82%. */
export const accountChangePct = (a: Account) =>
  a.startingBalance ? (accountPnl(a) / a.startingBalance) * 100 : 0;

/**
 * How much of the allowed drawdown is used, 0–100 (clamped).
 * null when the account has no liquidation level.
 */
export function drawdownUsage(a: Account): number | null {
  if (a.liquidationLevel === null || a.liquidationFloor === null) return null;
  const allowed = a.startingBalance - a.liquidationLevel;
  if (allowed <= 0) return null;
  // The room is always `allowed` wide above the floor: a fixed account has used all of it at the
  // floor, and a trailing one measures from its (raised) floor in the same way.
  const used = ((a.liquidationFloor + allowed - a.balance) / allowed) * 100;
  return Math.min(100, Math.max(0, used));
}

/**
 * How far the account is toward its profit target, 0–100 (clamped; 0 while in a loss).
 * null when the account has no target (or a target at or below the starting balance).
 */
export function profitProgress(a: Account): number | null {
  if (a.profitTarget === null) return null;
  const needed = a.profitTarget - a.startingBalance;
  if (needed <= 0) return null;
  const done = ((a.balance - a.startingBalance) / needed) * 100;
  return Math.min(100, Math.max(0, done));
}

export type LimitBar =
  | { kind: "profit"; progress: number; profitTarget: number }
  | {
      kind: "drawdown";
      usage: number;
      liquidationLevel: number;
      trail: "trailing" | "locked" | null;
    };

/**
 * The one bar an account card shows: the profit target while the account is at or above its starting
 * balance, the drawdown while it is below. If the needed limit isn't set, the other one is shown;
 * null when neither is set.
 */
export function limitBar(a: Account): LimitBar | null {
  const progress = profitProgress(a);
  const usage = drawdownUsage(a);
  const profit: LimitBar | null =
    progress !== null && a.profitTarget !== null
      ? { kind: "profit", progress, profitTarget: a.profitTarget }
      : null;
  const drawdown: LimitBar | null =
    usage !== null && a.liquidationFloor !== null
      ? {
          kind: "drawdown",
          usage,
          liquidationLevel: a.liquidationFloor,
          trail: !a.trailingDrawdown ? null : floorLocked(a) ? "locked" : "trailing",
        }
      : null;
  return a.balance < a.startingBalance ? (drawdown ?? profit) : (profit ?? drawdown);
}

/** Bar color for drawdown usage: calm → warning → danger (all theme tokens). */
export function drawdownBarClass(usage: number) {
  if (usage >= 80) return "bg-loss";
  if (usage >= 50) return "bg-chart-3";
  return "bg-primary";
}

// ── Daily drawdown ───────────────────────────────────────────────────────────────────────────────
// A "trading day" starts at the account's reset hour in Philippine time (UTC+8, no daylight saving),
// e.g. 5:00 AM → 4:59 AM next morning. Only closed trades count (the journal has no floating P&L).
// Everything goes by each trade's own date, never by "today", so a journal can be filled in later.

const HOUR_MS = 3_600_000;
const DAY_MS = 24 * HOUR_MS;
const PH_OFFSET_HOURS = 8;

/** Which trading day a moment (ms since epoch) falls in. Consecutive days have consecutive numbers. */
export const tradingDayIndex = (time: number, resetHour: number) =>
  Math.floor((time + (PH_OFFSET_HOURS - resetHour) * HOUR_MS) / DAY_MS);

/** "Oct 28": the Philippine calendar date the trading day starts on. */
export const tradingDayLabel = (index: number) =>
  new Date(index * DAY_MS).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });

/** 5 → "5:00 AM" · 0 → "12:00 AM" · 17 → "5:00 PM" */
export const formatResetHour = (hour: number) =>
  `${hour % 12 === 0 ? 12 : hour % 12}:00 ${hour < 12 ? "AM" : "PM"}`;

/** What the daily drawdown needs to know about an account. */
export type DailyLossConfig = Pick<Account, "id" | "dailyLossLimit" | "dailyResetHour">;
/** What it needs to know about a trade (so not-yet-saved trades work too). */
export type DailyLossTrade = Pick<Trade, "accountId" | "pnl" | "openedAt">;

export interface DailyLoss {
  limit: number;
  resetHour: number;
  /** The most recent trading day that has trades, e.g. "Oct 28". null while there are no trades. */
  latestDay: string | null;
  /** Net loss of that day (0 while flat or in profit). */
  latestLoss: number;
  /** 0–100 of the limit used on that day; 100 once that day hit the limit. */
  usage: number;
  /** True once ANY trading day lost the limit (the account stays liquidated). */
  liquidated: boolean;
  /** The first trading day that hit the limit, e.g. "Oct 28". null while not liquidated. */
  liquidatedOn: string | null;
}

interface DayStat {
  net: number;
  hit: boolean;
}

/**
 * Net P&L of every trading day that has trades (oldest first). A day "hits" the limit as soon as its
 * running total reaches −limit, even if later trades win it back.
 */
function dayStats(
  account: DailyLossConfig,
  limit: number,
  trades: DailyLossTrade[],
  since: string | null,
) {
  const from = sinceMs(since);
  const mine = trades
    .map((t, i) => ({
      pnl: t.pnl,
      accountId: t.accountId,
      time: new Date(t.openedAt).getTime(),
      i,
    }))
    .filter((t) => t.accountId === account.id && t.time > from)
    // Same-time trades keep the journal's order (the list is newest first).
    .sort((a, b) => a.time - b.time || b.i - a.i);

  const days = new Map<number, DayStat>();
  for (const t of mine) {
    const d = tradingDayIndex(t.time, account.dailyResetHour);
    const stat = days.get(d) ?? { net: 0, hit: false };
    stat.net += t.pnl;
    stat.hit = stat.hit || stat.net <= -limit;
    days.set(d, stat);
  }
  return days;
}

const dayUsage = (stat: DayStat, limit: number) =>
  stat.hit ? 100 : Math.min(100, (Math.max(0, -stat.net) / limit) * 100);

/** Daily loss status of an account, from its closed trades. null when it has no daily limit. */
export function dailyLoss(
  account: DailyLossConfig,
  trades: DailyLossTrade[],
  since: string | null = null,
): DailyLoss | null {
  const limit = account.dailyLossLimit;
  if (limit === null) return null;

  const days = [...dayStats(account, limit, trades, since)];
  const latest = days[days.length - 1];
  const first = days.find(([, stat]) => stat.hit);
  return {
    limit,
    resetHour: account.dailyResetHour,
    latestDay: latest ? tradingDayLabel(latest[0]) : null,
    latestLoss: latest ? Math.max(0, -latest[1].net) : 0,
    usage: latest ? dayUsage(latest[1], limit) : 0,
    liquidated: first !== undefined,
    liquidatedOn: first ? tradingDayLabel(first[0]) : null,
  };
}

export interface DailyLossAlert {
  kind: "liquidated" | "already" | "close";
  message: string;
}

/**
 * What to tell the trader after saving trades: the account was just liquidated, it already was, or one
 * of the days the saved trades are on is close (80%+) to the limit. `changed` = the trades just saved,
 * `since` = start of the account's current cycle (see cycleStartOf()).
 * null when there is nothing to say.
 */
export function dailyLossAlert(
  account: DailyLossConfig & { name: string },
  before: DailyLossTrade[],
  after: DailyLossTrade[],
  changed: DailyLossTrade[],
  since: string | null = null,
): DailyLossAlert | null {
  const limit = account.dailyLossLimit;
  if (limit === null) return null;
  const was = dailyLoss(account, before, since);
  const is = dailyLoss(account, after, since);
  if (is?.liquidated && !was?.liquidated) {
    return {
      kind: "liquidated",
      message: `"${account.name}" hit its daily loss limit (${formatUsd(limit, { decimals: 2 })}) on ${is.liquidatedOn}. This account is liquidated.`,
    };
  }
  if (is?.liquidated) {
    return {
      kind: "already",
      message: `"${account.name}" is already liquidated (daily loss limit hit on ${is.liquidatedOn}).`,
    };
  }

  const daysBefore = dayStats(account, limit, before, since);
  const daysAfter = dayStats(account, limit, after, since);
  for (const t of changed) {
    if (t.accountId !== account.id) continue;
    const day = tradingDayIndex(new Date(t.openedAt).getTime(), account.dailyResetHour);
    const stat = daysAfter.get(day);
    if (!stat) continue;
    const used = dayUsage(stat, limit);
    const prev = daysBefore.get(day);
    if (used >= 80 && used > (prev ? dayUsage(prev, limit) : 0)) {
      return {
        kind: "close",
        message: `"${account.name}" has used ${formatPercent(used, 0)} of its daily loss limit on ${tradingDayLabel(day)}.`,
      };
    }
  }
  return null;
}

// ── Cycle: profit target reached / violated ──────────────────────────────────────────────────────

export type Violation = "daily" | "level" | "manual";

export interface AccountCycle {
  /** Start of the current cycle (latest "reset" payout), null = since the beginning. */
  since: string | null;
  /** The balance reached the profit target since the last payout (stays true until the next payout). */
  reached: boolean;
  /** Broke a rule in the current cycle. */
  violated: boolean;
  /** Why, most serious first: daily loss limit, liquidation level, or marked by hand. */
  violation: Violation | null;
  /** Daily loss status of the current cycle (null without a daily limit). */
  daily: DailyLoss | null;
  /** Total of all payouts ever taken from the account. */
  paidOut: number;
  payoutCount: number;
}

/**
 * Where the account stands in its current cycle, from its trades and payouts: did it reach the profit
 * target, and did it break a rule (daily loss limit, liquidation level, or marked by hand)? Reaching
 * the target AND violating means no payout. "Reached" only counts from the last payout on, so a
 * "deduct" payout starts the next payout round.
 */
export function accountCycle(
  a: Account,
  trades: DailyLossTrade[],
  payouts: Payout[],
): AccountCycle {
  const since = cycleStartOf(a.id, payouts);
  const mine = payouts.filter((p) => p.accountId === a.id);
  const lastPayout = mine.reduce(
    (m, p) => Math.max(m, Date.parse(p.paidAt)),
    Number.NEGATIVE_INFINITY,
  );

  // Walk the cycle in time order (a payout after trades that share its time), tracking the balance
  // and the liquidation floor that applied at each step (it trails for trailing accounts).
  const { steps } = walkOf(a, cycleEvents(a, trades, payouts), Date.now());
  let reached = false;
  let hitLevel = false;
  for (const s of steps) {
    if (s.time >= lastPayout && a.profitTarget !== null && s.balance >= a.profitTarget) {
      reached = true;
    }
    if (s.floor !== null && s.balance <= s.floor) hitLevel = true;
  }

  const daily = dailyLoss(a, trades, since);
  const violation: Violation | null = daily?.liquidated
    ? "daily"
    : hitLevel
      ? "level"
      : a.violated
        ? "manual"
        : null;
  return {
    since,
    reached,
    violated: violation !== null,
    violation,
    daily,
    paidOut: mine.reduce((sum, p) => sum + p.amount, 0),
    payoutCount: mine.length,
  };
}
