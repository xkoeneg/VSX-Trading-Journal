import { describe, expect, it } from "vitest";
import { parsePayoutForm, type PayoutFormValues } from "@/lib/payout-form";

const valid: PayoutFormValues = {
  amount: "450",
  mode: "reset",
  paidAt: "2026-10-02T10:30",
  note: "",
};

const error = (patch: Partial<PayoutFormValues>) => {
  const result = parsePayoutForm("a1", { ...valid, ...patch });
  return result.ok ? null : result.error;
};

describe("parsePayoutForm", () => {
  it("builds a payout for the account, with a blank note as null", () => {
    const result = parsePayoutForm("a1", valid);
    expect(result.ok && result.value).toMatchObject({
      accountId: "a1",
      amount: 450,
      mode: "reset",
      note: null,
    });
    expect(result.ok && new Date(result.value.paidAt).getTime()).toBe(
      new Date("2026-10-02T10:30").getTime(),
    );
  });

  it("keeps the note and the deduct mode", () => {
    const result = parsePayoutForm("a1", { ...valid, mode: "deduct", note: "1st payout" });
    expect(result.ok && result.value.mode).toBe("deduct");
    expect(result.ok && result.value.note).toBe("1st payout");
  });

  it("allows a reset without money, but not a deduct", () => {
    expect(error({ amount: "" })).toBeNull();
    expect(error({ amount: "0" })).toBeNull();
    expect(error({ amount: "0", mode: "deduct" })).toMatch(/above 0/i);
  });

  it("rejects bad amounts and dates", () => {
    expect(error({ amount: "-5" })).toMatch(/amount/i);
    expect(error({ amount: "abc" })).toMatch(/amount/i);
    expect(error({ paidAt: "" })).toMatch(/date/i);
    expect(error({ paidAt: "nope" })).toMatch(/date/i);
  });
});
