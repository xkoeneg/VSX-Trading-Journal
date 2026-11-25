import { PAYOUT_MODES, type NewPayout, type PayoutMode } from "@/types/account";

/** The raw text of the "Record payout" form (already trimmed). */
export interface PayoutFormValues {
  amount: string;
  mode: string;
  /** Value of a datetime-local input, in the user's own timezone. */
  paidAt: string;
  note: string;
}

export type PayoutFormResult = { ok: true; value: NewPayout } | { ok: false; error: string };

/** Turns the payout form into a `NewPayout` for `accountId`, or says what is wrong (shown as a toast). */
export function parsePayoutForm(accountId: string, v: PayoutFormValues): PayoutFormResult {
  const mode = PAYOUT_MODES.find((m): m is PayoutMode => m === v.mode) ?? "reset";

  const amount = v.amount === "" ? 0 : Number(v.amount);
  if (!Number.isFinite(amount) || amount < 0) {
    return { ok: false, error: "Payout amount must be 0 or more" };
  }
  if (mode === "deduct" && !(amount > 0)) {
    return { ok: false, error: "A deduct payout needs an amount above 0" };
  }

  const paidAt = new Date(v.paidAt);
  if (v.paidAt === "" || Number.isNaN(paidAt.getTime())) {
    return { ok: false, error: "Pick the date and time of the payout" };
  }

  return {
    ok: true,
    value: { accountId, amount, mode, paidAt: paidAt.toISOString(), note: v.note || null },
  };
}
