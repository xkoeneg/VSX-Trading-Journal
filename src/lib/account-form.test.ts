import { describe, expect, it } from "vitest";
import { parseAccountForm, type AccountFormValues } from "@/lib/account-form";

const valid: AccountFormValues = {
  name: "Main",
  accountNumber: "",
  firm: "FTMO",
  plan: "",
  type: "Eval",
  market: "CFD",
  startingBalance: "100000",
  liquidationLevel: "",
  profitTarget: "",
  dailyLossLimit: "",
  dailyResetHour: "",
  violated: false,
  trailingDrawdown: false,
};

const error = (patch: Partial<AccountFormValues>) => {
  const result = parseAccountForm({ ...valid, ...patch });
  return result.ok ? null : result.error;
};

describe("parseAccountForm", () => {
  it("turns blank optional fields into null", () => {
    const result = parseAccountForm(valid);
    expect(result).toEqual({
      ok: true,
      value: {
        name: "Main",
        accountNumber: null,
        firm: "FTMO",
        plan: null,
        type: "Eval",
        market: "CFD",
        startingBalance: 100000,
        liquidationLevel: null,
        profitTarget: null,
        dailyLossLimit: null,
        dailyResetHour: 5,
        violated: false,
        trailingDrawdown: false,
      },
    });
  });

  it("trailing drawdown needs a liquidation level", () => {
    expect(error({ trailingDrawdown: true })).toMatch(/liquidation level/i);
    const ok = parseAccountForm({ ...valid, liquidationLevel: "98000", trailingDrawdown: true });
    expect(ok.ok && ok.value.trailingDrawdown).toBe(true);
  });

  it("reads the optional limits and the account number", () => {
    const result = parseAccountForm({
      ...valid,
      accountNumber: "463215212",
      liquidationLevel: "90000",
      profitTarget: "110000",
    });
    expect(result.ok && result.value.accountNumber).toBe("463215212");
    expect(result.ok && result.value.liquidationLevel).toBe(90000);
    expect(result.ok && result.value.profitTarget).toBe(110000);
  });

  it("needs a name, a firm and a starting balance above 0", () => {
    expect(error({ name: "" })).toMatch(/name/i);
    expect(error({ firm: "" })).toMatch(/firm/i);
    expect(error({ startingBalance: "0" })).toMatch(/starting balance/i);
    expect(error({ startingBalance: "" })).toMatch(/starting balance/i);
  });

  it("keeps the liquidation level below the starting balance", () => {
    expect(error({ liquidationLevel: "100000" })).toMatch(/liquidation/i);
    expect(error({ liquidationLevel: "-5" })).toMatch(/liquidation/i);
    expect(error({ liquidationLevel: "abc" })).toMatch(/liquidation/i);
    expect(error({ liquidationLevel: "0" })).toBeNull();
  });

  it("keeps the profit target above the starting balance", () => {
    expect(error({ profitTarget: "100000" })).toMatch(/profit target/i);
    expect(error({ profitTarget: "90000" })).toMatch(/profit target/i);
    expect(error({ profitTarget: "abc" })).toMatch(/profit target/i);
    expect(error({ profitTarget: "100001" })).toBeNull();
  });

  it("reads the optional daily loss limit and reset hour", () => {
    const result = parseAccountForm({ ...valid, dailyLossLimit: "5000", dailyResetHour: "6" });
    expect(result.ok && result.value.dailyLossLimit).toBe(5000);
    expect(result.ok && result.value.dailyResetHour).toBe(6);
    const midnight = parseAccountForm({ ...valid, dailyResetHour: "0" });
    expect(midnight.ok && midnight.value.dailyResetHour).toBe(0);
  });

  it("keeps the daily loss limit above 0 and below the starting balance", () => {
    expect(error({ dailyLossLimit: "0" })).toMatch(/daily loss/i);
    expect(error({ dailyLossLimit: "-5" })).toMatch(/daily loss/i);
    expect(error({ dailyLossLimit: "100000" })).toMatch(/daily loss/i);
    expect(error({ dailyLossLimit: "abc" })).toMatch(/daily loss/i);
    expect(error({ dailyLossLimit: "250" })).toBeNull();
  });

  it("keeps the manual violated flag", () => {
    const result = parseAccountForm({ ...valid, violated: true });
    expect(result.ok && result.value.violated).toBe(true);
  });

  it("needs a whole reset hour from 0 to 23", () => {
    expect(error({ dailyResetHour: "24" })).toMatch(/reset hour/i);
    expect(error({ dailyResetHour: "-1" })).toMatch(/reset hour/i);
    expect(error({ dailyResetHour: "5.5" })).toMatch(/reset hour/i);
    expect(error({ dailyResetHour: "abc" })).toMatch(/reset hour/i);
    expect(error({ dailyResetHour: "23" })).toBeNull();
  });
});
