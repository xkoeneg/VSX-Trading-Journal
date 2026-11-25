import {
  ACCOUNT_TYPES,
  DEFAULT_DAILY_RESET_HOUR,
  MARKETS,
  type AccountType,
  type Market,
  type NewAccount,
} from "@/types/account";

/** The raw text of every field in the account form (already trimmed). */
export interface AccountFormValues {
  name: string;
  accountNumber: string;
  firm: string;
  plan: string;
  type: string;
  market: string;
  startingBalance: string;
  liquidationLevel: string;
  profitTarget: string;
  /** Optional daily loss limit in USD ("" = none). */
  dailyLossLimit: string;
  /** Hour 0–23 in Philippine time ("" = the default, 5). */
  dailyResetHour: string;
  /** Marked as violated by hand. */
  violated: boolean;
  /** The liquidation level trails the best end-of-day balance (futures style). */
  trailingDrawdown: boolean;
}

export type AccountFormResult = { ok: true; value: NewAccount } | { ok: false; error: string };

/** Empty → null (not set). Anything that isn't a number → NaN, which the checks below reject. */
function optionalNumber(raw: string): number | null {
  if (raw === "") return null;
  const n = Number(raw);
  return Number.isFinite(n) ? n : Number.NaN;
}

/** Turns the form text into a `NewAccount`, or says what is wrong (shown as a toast). */
export function parseAccountForm(v: AccountFormValues): AccountFormResult {
  if (v.name === "") return { ok: false, error: "Account name is required" };
  if (v.firm === "") return { ok: false, error: "Firm / broker is required" };

  const startingBalance = Number(v.startingBalance);
  if (!(startingBalance > 0)) {
    return { ok: false, error: "Starting balance must be greater than 0" };
  }

  const liquidationLevel = optionalNumber(v.liquidationLevel);
  if (liquidationLevel !== null && !(liquidationLevel >= 0 && liquidationLevel < startingBalance)) {
    return { ok: false, error: "Liquidation level must be below the starting balance" };
  }

  if (v.trailingDrawdown && liquidationLevel === null) {
    return { ok: false, error: "Trailing drawdown needs a liquidation level to start from" };
  }

  const profitTarget = optionalNumber(v.profitTarget);
  if (profitTarget !== null && !(profitTarget > startingBalance)) {
    return { ok: false, error: "Profit target must be above the starting balance" };
  }

  const dailyLossLimit = optionalNumber(v.dailyLossLimit);
  if (dailyLossLimit !== null && !(dailyLossLimit > 0 && dailyLossLimit < startingBalance)) {
    return { ok: false, error: "Daily loss limit must be above 0 and below the starting balance" };
  }

  const dailyResetHour =
    v.dailyResetHour === "" ? DEFAULT_DAILY_RESET_HOUR : Number(v.dailyResetHour);
  if (!Number.isInteger(dailyResetHour) || dailyResetHour < 0 || dailyResetHour > 23) {
    return { ok: false, error: "Daily reset hour must be a whole number from 0 to 23" };
  }

  return {
    ok: true,
    value: {
      name: v.name,
      accountNumber: v.accountNumber || null,
      firm: v.firm,
      plan: v.plan || null,
      type: ACCOUNT_TYPES.find((t): t is AccountType => t === v.type) ?? "Eval",
      market: MARKETS.find((m): m is Market => m === v.market) ?? "CFD",
      startingBalance,
      liquidationLevel,
      profitTarget,
      dailyLossLimit,
      dailyResetHour,
      violated: v.violated,
      trailingDrawdown: v.trailingDrawdown,
    },
  };
}
