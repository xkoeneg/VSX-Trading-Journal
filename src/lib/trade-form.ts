import { NO_CHART_NOTES } from "@/lib/chart-notes";
import { keepTicket } from "@/lib/mt-import";
import {
  RULES_STATUSES,
  TRADE_TIMEFRAMES,
  type NewTrade,
  type RulesStatus,
  type Trade,
  type TradeSide,
} from "@/types/trading";

export type TradeFormResult = { trade: NewTrade } | { error: string };

/** Every text value posted under `name` (one per chosen option), trimmed, without blanks or repeats. */
const textList = (form: FormData, name: string): string[] =>
  Array.from(
    new Set(
      form
        .getAll(name)
        .map((v) => String(v).trim())
        .filter(Boolean),
    ),
  );

/**
 * Turns the trade form into a `NewTrade`, or says what is wrong (shown as a toast).
 * `base` is the trade being edited: only its tags, its emotions, its review time (the discipline
 * review owns those) and the MT ticket hidden in its notes are kept from it; the form owns the rest.
 * `nextNumber` is the `#` a brand-new trade gets when the form leaves it blank.
 */
export function parseTradeForm(
  form: FormData,
  ctx: { side: TradeSide; accountIds: string[]; base: Trade | null; nextNumber: number },
): TradeFormResult {
  const text = (name: string) => String(form.get(name) ?? "").trim();
  /** Blank → null; anything that isn't a number → NaN (rejected by the checks below). */
  const optional = (name: string) => {
    const raw = text(name);
    if (raw === "") return null;
    const n = Number(raw);
    return Number.isFinite(n) ? n : Number.NaN;
  };

  const accountId = text("accountId");
  if (!ctx.accountIds.includes(accountId)) return { error: "Pick an account for this trade" };
  const symbol = text("symbol").toUpperCase();
  if (symbol === "") return { error: "Enter the symbol" };

  const pnl = Number(text("pnl"));
  if (text("pnl") === "" || !Number.isFinite(pnl)) return { error: "Enter the trade's P&L" };

  const size = optional("size");
  if (size !== null && !(size > 0)) return { error: "Size must be greater than 0" };
  const risk = optional("risk");
  if (risk !== null && !(risk > 0)) return { error: "Risk must be greater than 0" };
  const entry = optional("entry");
  const exit = optional("exit");
  const stopLoss = optional("stopLoss");
  const takeProfit = optional("takeProfit");
  if ([entry, exit, stopLoss, takeProfit].some((n) => n !== null && Number.isNaN(n))) {
    return { error: "Entry, exit, stop loss and take profit must be numbers" };
  }

  const number = optional("tradeNumber");
  if (number !== null && !(Number.isInteger(number) && number >= 1)) {
    return { error: "Trade # must be a whole number from 1" };
  }

  const opened = new Date(text("openedAt"));
  if (Number.isNaN(opened.getTime())) return { error: "Pick the date and time of the trade" };
  const closed = text("closedAt") === "" ? null : new Date(text("closedAt"));
  if (closed !== null && Number.isNaN(closed.getTime()))
    return { error: "Pick a valid close time" };
  if (closed !== null && closed.getTime() < opened.getTime()) {
    return { error: "The close time can't be before the open time" };
  }

  const chartNotes = { ...NO_CHART_NOTES };
  for (const tf of TRADE_TIMEFRAMES) chartNotes[tf] = text(`chartNote-${tf}`);

  const rules = RULES_STATUSES.find((r): r is RulesStatus => r === text("rules")) ?? null;

  return {
    trade: {
      accountId,
      tradeNumber: number ?? ctx.nextNumber,
      symbol,
      side: ctx.side,
      session: text("session") || null,
      setups: textList(form, "setup"),
      confluences: textList(form, "confluence"),
      mistakes: textList(form, "mistake"),
      tags: ctx.base?.tags ?? [],
      emotions: ctx.base?.emotions ?? [],
      reviewedAt: ctx.base?.reviewedAt ?? null,
      entry,
      exit,
      stopLoss,
      takeProfit,
      size,
      pnl,
      risk,
      openedAt: opened.toISOString(),
      closedAt: closed?.toISOString() ?? null,
      notes: keepTicket(text("notes"), ctx.base?.notes ?? null),
      rules,
      mistakesAnalysis: text("mistakesAnalysis") || null,
      lessons: text("lessons") || null,
      chartNotes,
    },
  };
}
