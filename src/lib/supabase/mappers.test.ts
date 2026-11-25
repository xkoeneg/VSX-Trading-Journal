import { describe, expect, it } from "vitest";
import {
  accountFromRow,
  accountToRow,
  payoutFromRow,
  payoutToRow,
  journalOptionFromRow,
  journalOptionToRow,
  screenshotFromRow,
  screenshotToRow,
  tradeFromRow,
  tradeToRow,
  type AccountRow,
  type PayoutRow,
  type TradeRow,
} from "@/lib/supabase/mappers";

const accountRow: AccountRow = {
  id: "a1",
  name: "Main",
  account_number: null,
  firm: "FTMO",
  plan: "100K",
  type: "Eval",
  market: "CFD",
  starting_balance: "100000",
  liquidation_level: null,
  profit_target: null,
  daily_loss_limit: null,
  daily_reset_hour: 5,
  violated: false,
  trailing_drawdown: false,
};

const tradeRow: TradeRow = {
  id: "t1",
  account_id: "a1",
  symbol: "NQ",
  side: "Long",
  session: "NY",
  setups: ["ORB", "Reversal"],
  tags: [],
  trade_number: 7,
  confluences: ["FVG"],
  mistakes: [],
  entry_price: "17000.5",
  exit_price: null,
  stop_loss: null,
  take_profit: "17100",
  size: 2,
  pnl: "-120.25",
  risk: "100",
  opened_at: "2025-09-22T01:42:00+00:00",
  closed_at: null,
  notes: null,
  rules: "followed",
  mistakes_analysis: null,
  lessons: "Wait for the retest",
  chart_notes: { daily: "Bias up" },
};

describe("account mapper", () => {
  it("reads numbers that come back as strings and keeps nulls", () => {
    const account = accountFromRow(accountRow);
    expect(account.startingBalance).toBe(100000);
    expect(account.liquidationLevel).toBeNull();
    expect(account.accountNumber).toBeNull();
    expect(account.profitTarget).toBeNull();
  });

  it("reads the profit target as a number", () => {
    expect(accountFromRow({ ...accountRow, profit_target: "110000" }).profitTarget).toBe(110000);
  });

  it("reads the daily loss limit and reset hour", () => {
    const account = accountFromRow({ ...accountRow, daily_loss_limit: "250", daily_reset_hour: 6 });
    expect(account.dailyLossLimit).toBe(250);
    expect(account.dailyResetHour).toBe(6);
    expect(accountFromRow(accountRow).dailyLossLimit).toBeNull();
  });

  it("falls back to no limit and 5 AM when the database has no daily columns yet", () => {
    const old = { ...accountRow, daily_loss_limit: undefined, daily_reset_hour: undefined };
    const account = accountFromRow(old as unknown as AccountRow);
    expect(account.dailyLossLimit).toBeNull();
    expect(account.dailyResetHour).toBe(5);
  });

  it("reads the violated flag, and treats a missing column as not violated", () => {
    expect(accountFromRow({ ...accountRow, violated: true }).violated).toBe(true);
    const old = { ...accountRow, violated: undefined };
    expect(accountFromRow(old as unknown as AccountRow).violated).toBe(false);
  });

  it("reads trailing drawdown, and treats a missing column as off", () => {
    expect(accountFromRow({ ...accountRow, trailing_drawdown: true }).trailingDrawdown).toBe(true);
    const { trailing_drawdown: _unused, ...old } = accountRow;
    expect(accountFromRow(old).trailingDrawdown).toBe(false);
  });

  it("round-trips", () => {
    expect(accountToRow(accountFromRow(accountRow))).toEqual({
      ...accountRow,
      starting_balance: 100000,
    });
  });
});

describe("trade mapper", () => {
  it("reads numbers and normalizes the timestamp to a Z ISO string", () => {
    const trade = tradeFromRow(tradeRow);
    expect(trade.entry).toBe(17000.5);
    expect(trade.pnl).toBe(-120.25);
    expect(trade.exit).toBeNull();
    expect(trade.openedAt).toBe("2025-09-22T01:42:00.000Z");
    expect(trade.setups).toEqual(["ORB", "Reversal"]);
  });

  it("reads the journal fields, and prices that were left out as null", () => {
    const trade = tradeFromRow({ ...tradeRow, entry_price: null, size: null, rules: null });
    expect(trade).toMatchObject({
      tradeNumber: 7,
      confluences: ["FVG"],
      takeProfit: 17100,
      risk: 100,
      lessons: "Wait for the retest",
      entry: null,
      size: null,
      rules: null,
      closedAt: null,
    });
  });

  it("reads the chart notes and saves only the filled ones", () => {
    const trade = tradeFromRow(tradeRow);
    expect(trade.chartNotes.daily).toBe("Bias up");
    expect(trade.chartNotes["5m"]).toBe("");
    expect(tradeToRow(trade).chart_notes).toEqual({ daily: "Bias up" });
  });

  it("normalizes the closing time", () => {
    const row = { ...tradeRow, closed_at: "2025-09-22T02:00:00+00:00" };
    expect(tradeFromRow(row).closedAt).toBe("2025-09-22T02:00:00.000Z");
  });

  it("reads the emotions and the review time, and treats missing columns as pending", () => {
    const reviewed = tradeFromRow({
      ...tradeRow,
      emotions: ["Calm", "FOMO"],
      reviewed_at: "2025-09-22T03:00:00+00:00",
    });
    expect(reviewed.emotions).toEqual(["Calm", "FOMO"]);
    expect(reviewed.reviewedAt).toBe("2025-09-22T03:00:00.000Z");
    const old = tradeFromRow(tradeRow);
    expect(old.emotions).toEqual([]);
    expect(old.reviewedAt).toBeNull();
    expect(tradeToRow(reviewed)).toMatchObject({
      emotions: ["Calm", "FOMO"],
      reviewed_at: "2025-09-22T03:00:00.000Z",
    });
  });

  it("round-trips and never sends user_id", () => {
    const row = tradeToRow(tradeFromRow(tradeRow));
    expect(row).not.toHaveProperty("user_id");
    expect(row).toMatchObject({
      id: "t1",
      account_id: "a1",
      entry_price: 17000.5,
      size: 2,
      trade_number: 7,
      risk: 100,
      rules: "followed",
    });
  });
});

describe("payout mapper", () => {
  const payoutRow: PayoutRow = {
    id: "p1",
    account_id: "a1",
    amount: "450.5",
    mode: "reset",
    paid_at: "2025-09-22T01:42:00+00:00",
    note: null,
  };

  it("reads numbers and normalizes the timestamp to a Z ISO string", () => {
    const payout = payoutFromRow(payoutRow);
    expect(payout.amount).toBe(450.5);
    expect(payout.mode).toBe("reset");
    expect(payout.paidAt).toBe("2025-09-22T01:42:00.000Z");
    expect(payout.note).toBeNull();
  });

  it("round-trips and never sends user_id", () => {
    const row = payoutToRow(payoutFromRow(payoutRow));
    expect(row).not.toHaveProperty("user_id");
    expect(row).toMatchObject({ id: "p1", account_id: "a1", amount: 450.5, mode: "reset" });
  });
});

describe("screenshot mapper", () => {
  const row = { id: "s1", trade_id: "t1", timeframe: "4h", path: "u/s1.png", position: 3 };

  it("reads a screenshot row", () => {
    expect(screenshotFromRow(row)).toEqual({
      id: "s1",
      tradeId: "t1",
      timeframe: "4h",
      path: "u/s1.png",
      position: 3,
    });
  });

  it("round-trips and never sends user_id", () => {
    const back = screenshotToRow(screenshotFromRow(row));
    expect(back).toEqual(row);
    expect(back).not.toHaveProperty("user_id");
  });
});

describe("journal option mapper", () => {
  const row = { id: "o1", kind: "setup", name: "ORB", color: "green", position: 2 };

  it("reads the colour and place, and round-trips without user_id", () => {
    const option = journalOptionFromRow(row);
    expect(option).toEqual({ id: "o1", kind: "setup", name: "ORB", color: "green", position: 2 });
    expect(journalOptionToRow(option)).toEqual(row);
  });

  it("shows a colour it doesn't know as plain", () => {
    expect(journalOptionFromRow({ ...row, color: "teal" }).color).toBe("none");
  });
});
