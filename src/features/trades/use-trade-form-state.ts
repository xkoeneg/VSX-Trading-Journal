import { useState } from "react";
import { toDateTimeLocal } from "@/lib/format";
import { userNotes } from "@/lib/mt-import";
import type { RulesStatus, Trade, TradeSide } from "@/types/trading";

/** Everything the trade form keeps in React (the rest of it is read from the form when saving). */
export interface TradeFormValues {
  side: TradeSide;
  openedAt: string;
  /** "" = no closing time. */
  closedAt: string;
  pnl: string;
  risk: string;
  rules: RulesStatus | null;
  setups: string[];
  confluences: string[];
  mistakes: string[];
  mistakesAnalysis: string;
  lessons: string;
  notes: string;
}

const initial = (trade: Trade | null): TradeFormValues => ({
  side: trade?.side ?? "Long",
  openedAt: toDateTimeLocal(trade ? new Date(trade.openedAt) : new Date()),
  closedAt: trade?.closedAt ? toDateTimeLocal(new Date(trade.closedAt)) : "",
  pnl: trade ? String(trade.pnl) : "",
  risk: trade?.risk ? String(trade.risk) : "",
  // A new trade starts "not reviewed"; an old one keeps what it had.
  rules: trade?.rules ?? null,
  setups: trade?.setups ?? [],
  confluences: trade?.confluences ?? [],
  mistakes: trade?.mistakes ?? [],
  mistakesAnalysis: trade?.mistakesAnalysis ?? "",
  lessons: trade?.lessons ?? "",
  // An imported trade's hidden "MT ticket" is not shown here (it is put back when saving).
  notes: userNotes(trade?.notes ?? null) ?? "",
});

/** The trade form's values, with a single `set` to change one of them. */
export function useTradeFormState(trade: Trade | null) {
  const [values, setValues] = useState(() => initial(trade));
  const set = <K extends keyof TradeFormValues>(key: K, value: TradeFormValues[K]) =>
    setValues((prev) => ({ ...prev, [key]: value }));
  return { values, set };
}

export type TradeFormState = ReturnType<typeof useTradeFormState>;
