import { describe, expect, it } from "vitest";
import { limitBar, profitProgress } from "@/lib/account";
import type { Account } from "@/types/account";

// A fixed account: its current floor is its liquidation level (unless a test sets one).
const account = (patch: Partial<Account>): Account => ({
  id: "a1",
  name: "Main",
  accountNumber: null,
  firm: "FTMO",
  plan: null,
  type: "Eval",
  market: "CFD",
  startingBalance: 100000,
  balance: 100000,
  liquidationLevel: null,
  trailingDrawdown: false,
  liquidationFloor: patch.liquidationLevel ?? null,
  profitTarget: 110000,
  dailyLossLimit: null,
  dailyResetHour: 5,
  violated: false,
  ...patch,
});

describe("profitProgress", () => {
  it("is null without a target", () => {
    expect(profitProgress(account({ profitTarget: null }))).toBeNull();
  });

  it("is null when the target is not above the starting balance", () => {
    expect(profitProgress(account({ profitTarget: 100000 }))).toBeNull();
    expect(profitProgress(account({ profitTarget: 90000 }))).toBeNull();
  });

  it("is the share of the needed profit already made", () => {
    expect(profitProgress(account({ balance: 102500 }))).toBe(25);
  });

  it("stays at 0 while in a loss and stops at 100 once reached", () => {
    expect(profitProgress(account({ balance: 97000 }))).toBe(0);
    expect(profitProgress(account({ balance: 125000 }))).toBe(100);
  });
});

describe("limitBar", () => {
  const both = { liquidationLevel: 90000, profitTarget: 110000 };

  it("shows the profit target while in profit or flat", () => {
    expect(limitBar(account({ ...both, balance: 103000 }))?.kind).toBe("profit");
    expect(limitBar(account({ ...both, balance: 100000 }))?.kind).toBe("profit");
  });

  it("shows the drawdown while in loss", () => {
    const bar = limitBar(account({ ...both, balance: 97000 }));
    expect(bar).toEqual({
      kind: "drawdown",
      usage: 30,
      liquidationLevel: 90000,
      trail: null,
    });
  });

  it("falls back to the other bar when the needed limit isn't set", () => {
    expect(limitBar(account({ liquidationLevel: 90000, profitTarget: null }))?.kind).toBe(
      "drawdown",
    );
    expect(
      limitBar(account({ liquidationLevel: null, profitTarget: 110000, balance: 97000 }))?.kind,
    ).toBe("profit");
  });

  it("is null when neither limit is set", () => {
    expect(limitBar(account({ liquidationLevel: null, profitTarget: null }))).toBeNull();
  });
});
