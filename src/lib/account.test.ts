import { describe, expect, it } from "vitest";
import {
  accountBalance,
  accountFloor,
  accountChangePct,
  accountCycle,
  accountPnl,
  cycleStartOf,
  dailyLoss,
  dailyLossAlert,
  drawdownBarClass,
  drawdownUsage,
  formatResetHour,
  limitBar,
  tradingDayIndex,
  tradingDayLabel,
} from "@/lib/account";
import type { Account, Payout } from "@/types/account";

const base: Account = {
  id: "t",
  name: "Main",
  accountNumber: null,
  firm: "Goat Funded Trader",
  plan: null,
  type: "Eval",
  market: "CFD",
  startingBalance: 5000,
  balance: 4943.36,
  liquidationLevel: 4500,
  trailingDrawdown: false,
  liquidationFloor: 4500,
  profitTarget: null,
  dailyLossLimit: null,
  dailyResetHour: 5,
  violated: false,
};

describe("account helpers", () => {
  it("computes pnl and percent change from balances", () => {
    expect(accountPnl(base)).toBeCloseTo(-56.64, 2);
    expect(accountChangePct(base)).toBeCloseTo(-1.13, 2);
  });

  it("computes drawdown usage against the liquidation level", () => {
    expect(drawdownUsage(base)).toBeCloseTo(11.33, 1);
  });

  it("clamps drawdown to 0–100 and handles no limit", () => {
    expect(drawdownUsage({ ...base, balance: 5200 })).toBe(0);
    expect(drawdownUsage({ ...base, balance: 4000 })).toBe(100);
    expect(drawdownUsage({ ...base, liquidationLevel: null })).toBeNull();
  });

  it("picks calm / warning / danger bar colors", () => {
    expect(drawdownBarClass(10)).toBe("bg-primary");
    expect(drawdownBarClass(60)).toBe("bg-chart-3");
    expect(drawdownBarClass(90)).toBe("bg-loss");
  });
});

// Philippine time is UTC+8: 5:00 AM PH = 21:00 UTC the day before.
const ph = (day: string, time: string) => new Date(`${day}T${time}+08:00`).toISOString();
const at = (pnl: number, openedAt: string, accountId = "t") => ({ accountId, pnl, openedAt });
const daily = { ...base, dailyLossLimit: 250 };

describe("trading day", () => {
  it("starts at the reset hour in Philippine time", () => {
    const before = new Date(ph("2026-10-02", "04:59:00")).getTime();
    const after = new Date(ph("2026-10-02", "05:00:00")).getTime();
    expect(tradingDayIndex(after, 5)).toBe(tradingDayIndex(before, 5) + 1);
    expect(tradingDayLabel(tradingDayIndex(after, 5))).toBe("Oct 2");
    expect(tradingDayLabel(tradingDayIndex(before, 5))).toBe("Oct 1");
  });

  it("follows a custom reset hour", () => {
    const t = new Date(ph("2026-10-02", "06:30:00")).getTime();
    expect(tradingDayIndex(t, 7)).toBe(tradingDayIndex(t, 5) - 1);
  });

  it("formats the reset hour", () => {
    expect(formatResetHour(5)).toBe("5:00 AM");
    expect(formatResetHour(0)).toBe("12:00 AM");
    expect(formatResetHour(12)).toBe("12:00 PM");
    expect(formatResetHour(17)).toBe("5:00 PM");
  });
});

describe("dailyLoss", () => {
  it("is null without a daily limit", () => {
    expect(dailyLoss(base, [at(-500, ph("2026-10-02", "09:00:00"))])).toBeNull();
  });

  it("is empty while there are no trades", () => {
    const result = dailyLoss(daily, []);
    expect(result?.latestDay).toBeNull();
    expect(result?.usage).toBe(0);
    expect(result?.liquidated).toBe(false);
  });

  it("shows the latest trading day's net loss, whatever today's date is", () => {
    const trades = [
      at(-100, ph("2026-03-02", "08:00:00")),
      at(50, ph("2026-03-02", "09:00:00")),
      at(-300, ph("2026-02-27", "09:00:00")), // an older day, liquidated
    ];
    const result = dailyLoss(daily, trades);
    expect(result?.latestDay).toBe("Mar 2");
    expect(result?.latestLoss).toBe(50);
    expect(result?.usage).toBe(20);
  });

  it("is 0 while the latest day is in profit", () => {
    const result = dailyLoss(daily, [at(80, ph("2026-10-02", "08:00:00"))]);
    expect(result?.usage).toBe(0);
    expect(result?.latestLoss).toBe(0);
  });

  it("liquidates when trades on the same day lose the limit", () => {
    const trades = [
      at(-100, ph("2026-10-02", "06:00:00")),
      at(-100, ph("2026-10-02", "07:00:00")),
      at(-50, ph("2026-10-02", "08:00:00")),
    ];
    const result = dailyLoss(daily, trades);
    expect(result?.liquidated).toBe(true);
    expect(result?.liquidatedOn).toBe("Oct 2");
    expect(result?.usage).toBe(100);
  });

  it("does not care in which order the trades were journaled", () => {
    const trades = [
      at(-100, ph("2026-10-02", "08:00:00")),
      at(-100, ph("2026-10-09", "08:00:00")),
      at(-200, ph("2026-10-02", "06:00:00")),
    ];
    expect(dailyLoss(daily, trades)?.liquidatedOn).toBe("Oct 2");
  });

  it("still liquidates when the day wins the loss back", () => {
    const trades = [at(-300, ph("2026-10-02", "06:00:00")), at(250, ph("2026-10-02", "08:00:00"))];
    expect(dailyLoss(daily, trades)?.liquidated).toBe(true);
  });

  it("does not add up losses across the reset or across days", () => {
    const trades = [at(-200, ph("2026-10-02", "04:00:00")), at(-200, ph("2026-10-02", "06:00:00"))];
    const result = dailyLoss(daily, trades);
    expect(result?.liquidated).toBe(false);
    expect(result?.latestLoss).toBe(200);
  });

  it("stays liquidated after the day that hit the limit, with a fresh bar for the latest day", () => {
    const trades = [at(-260, ph("2026-10-01", "10:00:00")), at(20, ph("2026-10-05", "10:00:00"))];
    const result = dailyLoss(daily, trades);
    expect(result?.liquidated).toBe(true);
    expect(result?.liquidatedOn).toBe("Oct 1");
    expect(result?.latestDay).toBe("Oct 5");
    expect(result?.usage).toBe(0);
  });

  it("only counts the account's own trades", () => {
    const trades = [at(-900, ph("2026-10-02", "08:00:00"), "other")];
    expect(dailyLoss(daily, trades)?.liquidated).toBe(false);
  });
});

describe("dailyLossAlert", () => {
  const acct = { ...daily, name: "Main" };
  const lose = (pnl: number) => [at(pnl, ph("2026-10-02", "08:00:00"))];

  it("says nothing without a daily limit or when all is fine", () => {
    expect(dailyLossAlert({ ...base, name: "Main" }, [], lose(-900), lose(-900))).toBeNull();
    expect(dailyLossAlert(acct, [], lose(-50), lose(-50))).toBeNull();
  });

  it("flags the trade that liquidates the account", () => {
    expect(dailyLossAlert(acct, [], lose(-250), lose(-250))?.kind).toBe("liquidated");
  });

  it("flags trades on an account that is already liquidated", () => {
    const before = lose(-260);
    const added = [at(10, ph("2026-10-02", "09:00:00"))];
    expect(dailyLossAlert(acct, before, [...before, ...added], added)?.kind).toBe("already");
  });

  it("warns when the saved trade's day gets close to the limit, even for an old date", () => {
    const old = [at(-210, ph("2025-01-10", "08:00:00"))];
    expect(dailyLossAlert(acct, [], old, old)?.kind).toBe("close");
  });
});

// ── Payouts and cycles ───────────────────────────────────────────────────────────────────────────
const record = ({ balance: _balance, liquidationFloor: _floor, ...rest }: Account) => rest;
const payout = (over: Partial<Payout> = {}): Payout => ({
  id: "p1",
  accountId: "t",
  amount: 100,
  mode: "deduct",
  paidAt: ph("2026-10-05", "12:00:00"),
  note: null,
  ...over,
});
const funded = { ...base, type: "Funded" as const, profitTarget: 5500, liquidationLevel: 4500 };

describe("accountBalance with payouts", () => {
  const trades = [
    { ...at(300, ph("2026-10-02", "10:00:00")), id: "1" },
    { ...at(-50, ph("2026-10-07", "10:00:00")), id: "2" },
  ] as never[];

  it("is the starting balance plus the trade P&L without payouts", () => {
    expect(accountBalance(record(base), trades)).toBe(5250);
  });

  it("subtracts deduct payouts", () => {
    expect(accountBalance(record(base), trades, [payout({ amount: 120 })])).toBe(5130);
  });

  it("starts over at the starting balance after a reset, counting only later trades", () => {
    const reset = payout({ mode: "reset", amount: 400, paidAt: ph("2026-10-05", "12:00:00") });
    expect(accountBalance(record(base), trades, [reset])).toBe(4950);
  });

  it("ignores payouts of other accounts and deduct payouts before the latest reset", () => {
    const reset = payout({ id: "r", mode: "reset", paidAt: ph("2026-10-06", "12:00:00") });
    const early = payout({ id: "d", amount: 999, paidAt: ph("2026-10-03", "12:00:00") });
    const other = payout({ id: "o", accountId: "other", amount: 999 });
    expect(accountBalance(record(base), trades, [reset, early, other])).toBe(4950);
  });
});

describe("cycleStartOf", () => {
  it("is the latest reset of the account, or null", () => {
    const a = payout({ id: "a", mode: "reset", paidAt: ph("2026-10-01", "12:00:00") });
    const b = payout({ id: "b", mode: "reset", paidAt: ph("2026-10-09", "12:00:00") });
    const d = payout({ id: "d", mode: "deduct", paidAt: ph("2026-10-20", "12:00:00") });
    expect(cycleStartOf("t", [a, b, d])).toBe(b.paidAt);
    expect(cycleStartOf("t", [d])).toBeNull();
    expect(cycleStartOf("nobody", [a, b])).toBeNull();
  });
});

describe("accountCycle", () => {
  const win = [at(500, ph("2026-10-02", "10:00:00"))];

  it("flags when the profit target was reached", () => {
    const cycle = accountCycle({ ...funded, balance: 5500 }, win, []);
    expect(cycle.reached).toBe(true);
    expect(cycle.violated).toBe(false);
  });

  it("is not reached below the target or without one", () => {
    expect(
      accountCycle({ ...funded, balance: 5200 }, [at(200, ph("2026-10-02", "10:00:00"))], [])
        .reached,
    ).toBe(false);
    expect(accountCycle({ ...funded, profitTarget: null, balance: 5500 }, win, []).reached).toBe(
      false,
    );
  });

  it("remembers that the target was reached even after the balance fell back", () => {
    const trades = [at(500, ph("2026-10-02", "10:00:00")), at(-300, ph("2026-10-03", "10:00:00"))];
    expect(accountCycle({ ...funded, balance: 5200 }, trades, []).reached).toBe(true);
  });

  it("is violated by the daily loss limit, the liquidation level, or by hand", () => {
    const dailyHit = [at(-300, ph("2026-10-02", "10:00:00"))];
    const daily = accountCycle({ ...funded, dailyLossLimit: 250, balance: 4700 }, dailyHit, []);
    expect(daily.violation).toBe("daily");
    const level = [at(-300, ph("2026-10-02", "10:00:00")), at(-300, ph("2026-10-03", "10:00:00"))];
    expect(accountCycle({ ...funded, balance: 4400 }, level, []).violation).toBe("level");
    expect(accountCycle({ ...funded, violated: true }, [], []).violation).toBe("manual");
    expect(accountCycle(funded, [], []).violation).toBeNull();
  });

  it("can have reached the target AND be violated (no payout)", () => {
    const trades = [at(500, ph("2026-10-02", "10:00:00"))];
    const cycle = accountCycle({ ...funded, violated: true, balance: 5500 }, trades, []);
    expect(cycle.reached).toBe(true);
    expect(cycle.violated).toBe(true);
  });

  it("starts fresh after a reset payout", () => {
    const trades = [at(500, ph("2026-10-02", "10:00:00"))];
    const reset = payout({ mode: "reset", paidAt: ph("2026-10-05", "12:00:00") });
    const cycle = accountCycle({ ...funded, balance: 5000 }, trades, [reset]);
    expect(cycle.reached).toBe(false);
    expect(cycle.since).toBe(reset.paidAt);
  });

  it("after a deduct payout, the target has to be reached again", () => {
    const trades = [at(500, ph("2026-10-02", "10:00:00"))];
    const deduct = payout({ amount: 400, paidAt: ph("2026-10-05", "12:00:00") });
    const cycle = accountCycle({ ...funded, balance: 5100 }, trades, [deduct]);
    expect(cycle.reached).toBe(false);
    expect(cycle.paidOut).toBe(400);
    expect(cycle.payoutCount).toBe(1);
  });
});

// ── Trailing drawdown (futures) ──────────────────────────────────────────────────────────────────
describe("trailing drawdown", () => {
  const futures = {
    ...base,
    market: "Futures" as const,
    startingBalance: 50000,
    liquidationLevel: 48000,
    trailingDrawdown: true,
    balance: 50000,
    liquidationFloor: 48000,
  };
  const rec = record(futures);
  const day1 = ph("2026-10-02", "10:00:00");
  const day2 = ph("2026-10-03", "10:00:00");
  const sameDay = ph("2026-10-02", "12:00:00");
  const nextDay = ph("2026-10-03", "12:00:00");
  const t = (iso: string) => Date.parse(iso);

  it("starts at the liquidation level", () => {
    expect(accountFloor(rec, [], [], t(day1))).toBe(48000);
  });

  it("rises with the end-of-day balance, from the next trading day", () => {
    const trades = [at(500, day1)];
    expect(accountFloor(rec, trades, [], t(sameDay))).toBe(48000);
    expect(accountFloor(rec, trades, [], t(nextDay))).toBe(48500);
  });

  it("only counts the closing balance of a day, not an intraday high", () => {
    const trades = [
      at(1500, ph("2026-10-02", "09:00:00")),
      at(-1000, ph("2026-10-02", "11:00:00")),
    ];
    expect(accountFloor(rec, trades, [], t(nextDay))).toBe(48500);
  });

  it("never goes back down", () => {
    const trades = [at(500, day1), at(-300, day2)];
    expect(accountFloor(rec, trades, [], t(ph("2026-10-04", "12:00:00")))).toBe(48500);
  });

  it("locks at the starting balance", () => {
    const trades = [at(2000, day1), at(8000, day2)];
    expect(accountFloor(rec, trades, [], t(ph("2026-10-04", "12:00:00")))).toBe(50000);
    expect(accountFloor(rec, [at(1000, day1)], [], t(nextDay))).toBe(49000);
  });

  it("a fixed account keeps its level", () => {
    const fixed = { ...rec, trailingDrawdown: false };
    expect(accountFloor(fixed, [at(5000, day1)], [], t(nextDay))).toBe(48000);
  });

  it("a reset payout starts the floor over", () => {
    const reset = payout({ accountId: "t", mode: "reset", paidAt: ph("2026-10-03", "06:00:00") });
    expect(accountFloor(rec, [at(2000, day1)], [reset], t(ph("2026-10-05", "12:00:00")))).toBe(
      48000,
    );
  });

  it("a deduct payout does not lower the floor", () => {
    const deduct = payout({ amount: 1500, paidAt: ph("2026-10-03", "11:00:00") });
    expect(accountFloor(rec, [at(2000, day1)], [deduct], t(ph("2026-10-05", "12:00:00")))).toBe(
      50000,
    );
  });

  it("breaks the account at the trailed level, not the starting one", () => {
    const trades = [at(500, day1), at(-2100, day2)]; // 48,400: above 48,000 but below 48,500
    expect(accountCycle(futures, trades, []).violation).toBe("level");
    expect(accountCycle({ ...futures, trailingDrawdown: false }, trades, []).violation).toBeNull();
  });

  it("measures the drawdown from the trailed floor", () => {
    const trailed = { ...futures, balance: 50000, liquidationFloor: 48500 };
    expect(drawdownUsage(trailed)).toBe(25);
    const locked = { ...futures, balance: 51000, liquidationFloor: 50000 };
    expect(drawdownUsage(locked)).toBe(50);
  });

  it("tells the bar whether the floor is still trailing or locked", () => {
    const bar = (floor: number, balance: number) =>
      limitBar({ ...futures, liquidationFloor: floor, balance });
    expect(bar(48500, 50300)).toMatchObject({
      kind: "drawdown",
      liquidationLevel: 48500,
      trail: "trailing",
    });
    expect(bar(50000, 50300)).toMatchObject({ trail: "locked" });
    expect(limitBar({ ...base, liquidationFloor: 4500 })).toMatchObject({ trail: null });
  });
});
