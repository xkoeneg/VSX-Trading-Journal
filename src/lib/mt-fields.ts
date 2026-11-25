import { brokerClockToIso, DEFAULT_BROKER_OFFSET, type BrokerOffset } from "@/lib/broker-time";
import type { TradeSide } from "@/types/trading";

/** What a column of an MT4/MT5 report means. */
export type MtRole =
  | "ticket"
  | "time"
  | "type"
  | "size"
  | "symbol"
  | "profit"
  | "commission"
  | "swap"
  | "taxes"
  | "sl"
  | "tp"
  | "price";

/** Column indexes per role, left to right (a report has two "Time" and two "Price" columns). */
export type MtRoles = Partial<Record<MtRole, number[]>>;

/** One closed buy/sell read from a report. */
export interface MtTrade {
  ticket: string;
  symbol: string;
  side: TradeSide;
  size: number;
  /** ISO 8601 (UTC). The report's clock is the broker server's: see `lib/broker-time`. */
  openedAt: string;
  /** When it closed (ISO 8601, UTC), null when the report has no close time. */
  closedAt: string | null;
  entry: number;
  exit: number | null;
  /** null when the trade had no stop loss (MT writes 0). */
  stopLoss: number | null;
  /** null when the trade had no take profit (MT writes 0). */
  takeProfit: number | null;
  /** Profit + commission + swap + taxes. */
  pnl: number;
}

/** A row that is a trade but can't be imported, and why. */
export interface MtProblem {
  ticket: string;
  reason: string;
}

export type MtRowResult = { trade: MtTrade } | MtProblem;

/** "1 234.50" · "(12.5)" · "$-3,400.10" → number. null when there is no number in it. */
export function parseMtNumber(raw: string | undefined): number | null {
  if (raw === undefined) return null;
  const text = raw.trim();
  if (text === "") return null;
  const negative = /^\(.*\)$/.test(text);
  const cleaned = text.replace(/[()\s,]/g, "").replace(/[^\d.-]/g, "");
  if (!/\d/.test(cleaned)) return null;
  const n = Number(cleaned);
  if (!Number.isFinite(n)) return null;
  return negative ? -Math.abs(n) : n;
}

/**
 * "2024.01.15 10:23:45" (or "-" / "/" dates) → ISO string. The report's clock is the broker
 * server's, so it is converted with `offset` to the real moment. null if it isn't a valid time.
 */
export function parseMtTimestamp(
  raw: string | undefined,
  offset: BrokerOffset = DEFAULT_BROKER_OFFSET,
): string | null {
  const m = /(\d{4})[.\-/](\d{2})[.\-/](\d{2})[ T](\d{2}):(\d{2})(?::(\d{2}))?/.exec(raw ?? "");
  if (!m) return null;
  const [, y = "", mo = "", d = "", h = "", mi = "", s = "0"] = m;
  return brokerClockToIso(
    { y: Number(y), m: Number(mo), d: Number(d), hh: Number(h), mm: Number(mi), ss: Number(s) },
    offset,
  );
}

/** Specific patterns first; "Price" is last. Ticket/time/type/size/symbol are unambiguous. */
const HEADER_PATTERNS: ReadonlyArray<readonly [MtRole, RegExp]> = [
  ["ticket", /^(ticket|order|position|deal)(\s*#|\s*id)?$/i],
  ["time", /time/i],
  ["type", /^type$/i],
  ["size", /^(size|volume|lots?)$/i],
  ["symbol", /^(symbol|item|instrument)$/i],
  ["profit", /^(profit|net\s*profit|p\s*\/?\s*l)$/i],
  ["commission", /commission/i],
  ["swap", /swap/i],
  ["taxes", /tax/i],
  ["sl", /^s\s*\/?\s*l$|^stop\s*loss$/i],
  ["tp", /^t\s*\/?\s*p$|^take\s*profit$/i],
  ["price", /^price$/i],
];

export const isMtTicketHeader = (cell: string) =>
  HEADER_PATTERNS[0]?.[1].test(cell.trim()) ?? false;

/** Header row → column indexes per role. Columns that mean nothing to us are ignored. */
export function classifyMtHeaders(headers: string[]): MtRoles {
  const roles: MtRoles = {};
  headers.forEach((raw, index) => {
    const header = raw.trim();
    if (header === "") return;
    for (const [role, pattern] of HEADER_PATTERNS) {
      if (pattern.test(header)) {
        (roles[role] ??= []).push(index);
        return;
      }
    }
  });
  return roles;
}

// Brokers tag symbols with account-type suffixes ("NAS100.X", "EURUSD.a", "US30_ecn"): drop them.
const SYMBOL_SUFFIX = /[._-](X|A|M|I|C|RAW|RAWECN|PRO|ECN|SB|CASH)$/i;

// Brokers name the same instrument differently: map them to the symbol this journal uses.
// Add more entries as other broker variants show up.
const SYMBOL_ALIASES: Record<string, string> = {
  NAS100: "NQ",
  US100: "NQ",
  USTEC: "NQ",
  USTECH: "NQ",
  NDX100: "NQ",
};

export function normalizeMtSymbol(raw: string): string {
  const base = raw.trim().toUpperCase().replace(SYMBOL_SUFFIX, "");
  return SYMBOL_ALIASES[base] ?? base;
}

/** MT writes 0 for "no price set": that is no price at all. */
const priceOrNull = (n: number | null) => (n !== null && n !== 0 ? n : null);

/**
 * One data row → a trade, a problem, or null when it isn't a closed buy/sell at all
 * (balance, credit, deposit, cancelled and pending orders are all in MT reports).
 * `offset` is the broker server's clock (see `lib/broker-time`).
 */
export function rowToMtTrade(
  cells: string[],
  roles: MtRoles,
  offset: BrokerOffset = DEFAULT_BROKER_OFFSET,
): MtRowResult | null {
  const at = (role: MtRole, occurrence = 0) => {
    const index = roles[role]?.[occurrence];
    return index === undefined ? undefined : cells[index];
  };

  const ticket = (at("ticket") ?? "").trim();
  const type = (at("type") ?? "").trim().toLowerCase();
  if (!/^\d+$/.test(ticket)) return null;
  if (type !== "buy" && type !== "sell") return null;

  const fail = (reason: string): MtProblem => ({ ticket, reason });
  const symbol = normalizeMtSymbol(at("symbol") ?? "");
  const size = parseMtNumber(at("size"));
  const openedAt = parseMtTimestamp(at("time"), offset);
  const entry = parseMtNumber(at("price"));
  const profit = parseMtNumber(at("profit"));

  if (symbol === "") return fail("No symbol");
  if (size === null || size <= 0) return fail("Size is missing or not above 0");
  if (openedAt === null) return fail("Open time can't be read");
  if (entry === null) return fail("No entry price");
  if (profit === null) return fail("No profit value");

  const costs = (["commission", "swap", "taxes"] as const).reduce(
    (sum, role) => sum + (parseMtNumber(at(role)) ?? 0),
    0,
  );

  return {
    trade: {
      ticket,
      symbol,
      side: type === "buy" ? "Long" : "Short",
      size,
      openedAt,
      // The second "Time" column is when the trade closed.
      closedAt: parseMtTimestamp(at("time", 1), offset),
      entry,
      exit: priceOrNull(parseMtNumber(at("price", 1))),
      stopLoss: priceOrNull(parseMtNumber(at("sl"))),
      takeProfit: priceOrNull(parseMtNumber(at("tp"))),
      pnl: Math.round((profit + costs) * 100) / 100,
    },
  };
}
