import { NO_CHART_NOTES } from "@/lib/chart-notes";
import type { MtTrade } from "@/lib/mt-fields";
import type { NewTrade, Trade } from "@/types/trading";
import { nextTradeNumber } from "@/lib/trades";

/** Imported trades carry their MetaTrader ticket in the notes, so a re-import can recognise them. */
const ticketNote = (ticket: string) => `MT ticket ${ticket}`;
const TICKET_IN_NOTES = /MT ticket (\d+)/;
const ticketOf = (t: Pick<Trade, "notes">) => TICKET_IN_NOTES.exec(t.notes ?? "")?.[1] ?? null;

/**
 * The notes the user actually wrote: the MT ticket (kept only so a re-import can recognise the
 * trade) is left out. null when nothing else is there.
 */
export function userNotes(notes: string | null): string | null {
  const text = (notes ?? "").replace(/MT ticket \d+/g, "").trim();
  return text === "" ? null : text;
}

/**
 * The notes text to save after the user edited a trade: what they typed, with the MT ticket the
 * trade already had put back (the form never shows it, but a re-import needs it).
 */
export function keepTicket(typed: string, previous: string | null): string | null {
  const ticket = ticketOf({ notes: previous });
  const text = typed.trim();
  if (ticket === null) return text === "" ? null : text;
  return text === "" ? ticketNote(ticket) : `${ticketNote(ticket)}\n${text}`;
}

/** Fallback for trades without a ticket: the same account, symbol, time, entry and size. */
const tradeKey = (t: {
  accountId: string;
  symbol: string;
  openedAt: string;
  entry: number | null;
  size: number | null;
}) => [t.accountId, t.symbol, t.openedAt, t.entry, t.size].join("|");

/** A trade already in the journal that the report knows better (wrong time, or no stop/target). */
export interface TradeFix {
  before: Trade;
  /** The whole trade as it should be saved (same id, see `updateTrade`). */
  update: NewTrade;
}

/**
 * What the report changes for a saved trade of the same ticket: its times when they differ (an
 * import made before the broker's clock was converted), and the stop loss / take profit / close
 * time it doesn't have yet. Nothing the user typed is overwritten. null = nothing to change.
 */
function fixFor(saved: Trade, m: MtTrade): TradeFix | null {
  const patch: Partial<NewTrade> = {};
  if (saved.openedAt !== m.openedAt) {
    patch.openedAt = m.openedAt;
    patch.closedAt = m.closedAt ?? saved.closedAt;
  } else if (saved.closedAt === null && m.closedAt !== null) {
    patch.closedAt = m.closedAt;
  }
  if (saved.stopLoss === null && m.stopLoss !== null) patch.stopLoss = m.stopLoss;
  if (saved.takeProfit === null && m.takeProfit !== null) patch.takeProfit = m.takeProfit;
  if (Object.keys(patch).length === 0) return null;
  const { id: _id, ...rest } = saved;
  return { before: saved, update: { ...rest, ...patch } };
}

/**
 * Splits the parsed trades into new ones, ones to update, and ones already in this account
 * (re-importing is safe). A trade is recognised by its MT ticket, so fixing the broker time and
 * importing the same report again updates the old trades instead of adding them twice.
 */
export function splitImport(parsed: MtTrade[], accountId: string, existing: Trade[]) {
  const mine = existing.filter((t) => t.accountId === accountId);
  const byTicket = new Map<string, Trade>();
  for (const t of mine) {
    const ticket = ticketOf(t);
    if (ticket !== null) byTicket.set(ticket, t);
  }
  const known = new Set(mine.map(tradeKey));

  const fresh: MtTrade[] = [];
  const fixes: TradeFix[] = [];
  let duplicates = 0;
  for (const m of parsed) {
    const saved = byTicket.get(m.ticket);
    if (saved) {
      const fix = fixFor(saved, m);
      if (fix) fixes.push(fix);
      else duplicates += 1;
    } else if (known.has(tradeKey({ accountId, ...m }))) duplicates += 1;
    else fresh.push(m);
  }
  return { fresh, fixes, duplicates };
}

/**
 * Parsed MT trades → journal trades for one account. Session, setups and risk stay empty. They get
 * the next `#`s of the account in order (oldest first), after the highest number the account has.
 */
export const toNewTrades = (
  fresh: MtTrade[],
  accountId: string,
  followed: boolean,
  existing: Trade[] = [],
): NewTrade[] => {
  const first = nextTradeNumber(existing, accountId);
  return [...fresh]
    .sort((a, b) => a.openedAt.localeCompare(b.openedAt))
    .map((m, i) => ({
      accountId,
      tradeNumber: first + i,
      symbol: m.symbol,
      side: m.side,
      session: null,
      setups: [],
      confluences: [],
      mistakes: [],
      tags: [],
      entry: m.entry,
      exit: m.exit,
      stopLoss: m.stopLoss,
      takeProfit: m.takeProfit,
      size: m.size,
      pnl: m.pnl,
      risk: null,
      openedAt: m.openedAt,
      closedAt: m.closedAt,
      notes: ticketNote(m.ticket),
      rules: followed ? ("followed" as const) : ("broken" as const),
      mistakesAnalysis: null,
      emotions: [],
      reviewedAt: null,
      lessons: null,
      chartNotes: NO_CHART_NOTES,
    }));
};
