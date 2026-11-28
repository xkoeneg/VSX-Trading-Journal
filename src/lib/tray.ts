import { TIMEFRAME_LABELS, TRADE_TIMEFRAMES } from "@/types/trading";
import type { Trade, TradeScreenshot, TradeTimeframe } from "@/types/trading";

type Dated = Pick<Trade, "openedAt" | "tradeNumber">;
type ShotMap = ReadonlyMap<string, readonly TradeScreenshot[]>;

/** The timeframe names for the small chips: "Execution/Result" is too long, so it reads "Result". */
export const CHIP_LABELS: Record<TradeTimeframe, string> = {
  ...TIMEFRAME_LABELS,
  result: "Result",
};

/** Newest first: the order the floating window lists the trades in. */
export function newestFirst<T extends Dated>(trades: readonly T[]): T[] {
  return [...trades].sort(
    (a, b) => Date.parse(b.openedAt) - Date.parse(a.openedAt) || b.tradeNumber - a.tradeNumber,
  );
}

/**
 * The trades to pick from (newest first). With `onlyWithoutPictures` just the trades that have no
 * screenshot yet stay, but the trade being worked on (`keepId`) always stays, so it does not
 * vanish from the list the moment its first picture is added.
 */
export function pickerTrades<T extends Dated & Pick<Trade, "id">>(
  trades: readonly T[],
  shotsByTrade: ShotMap,
  onlyWithoutPictures: boolean,
  keepId: string | null,
): T[] {
  const sorted = newestFirst(trades);
  if (!onlyWithoutPictures) return sorted;
  return sorted.filter((t) => t.id === keepId || (shotsByTrade.get(t.id)?.length ?? 0) === 0);
}

/** The id of the trade `step` places after (1) or before (-1) the current one; null at the end. */
export function stepTradeId(
  list: readonly Pick<Trade, "id">[],
  currentId: string | null,
  step: 1 | -1,
): string | null {
  const index = list.findIndex((t) => t.id === currentId);
  if (index === -1) return list[0]?.id ?? null;
  return list[index + step]?.id ?? null;
}

/** The pictures of one timeframe, in their order. */
export function shotsOfTimeframe(
  shots: readonly TradeScreenshot[] | undefined,
  timeframe: TradeTimeframe,
): TradeScreenshot[] {
  return (shots ?? [])
    .filter((s) => s.timeframe === timeframe)
    .sort((a, b) => a.position - b.position);
}

/** Where a new picture goes in its timeframe: after the last one. */
export function nextPosition(
  shots: readonly TradeScreenshot[] | undefined,
  timeframe: TradeTimeframe,
): number {
  return shotsOfTimeframe(shots, timeframe).reduce((m, s) => Math.max(m, s.position + 1), 0);
}

/** How many pictures each timeframe has. */
export function timeframeCounts(
  shots: readonly TradeScreenshot[] | undefined,
): Record<TradeTimeframe, number> {
  const counts = Object.fromEntries(TRADE_TIMEFRAMES.map((t) => [t, 0])) as Record<
    TradeTimeframe,
    number
  >;
  for (const shot of shots ?? []) counts[shot.timeframe] += 1;
  return counts;
}

/** The timeframe `step` places after (1) or before (-1) the current one, round and round. */
export function stepTimeframe(current: TradeTimeframe, step: 1 | -1): TradeTimeframe {
  const count = TRADE_TIMEFRAMES.length;
  const index = TRADE_TIMEFRAMES.indexOf(current);
  return TRADE_TIMEFRAMES[(index + step + count) % count] ?? current;
}

/** "Aug 26": a trade's day, short. */
export const shortDate = (iso: string): string =>
  new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric" });

/** "#11 · NQ · Aug 26": how a trade is named in the pickers. */
export const tradeText = (t: Pick<Trade, "tradeNumber" | "symbol" | "openedAt">): string =>
  `#${t.tradeNumber} · ${t.symbol} · ${shortDate(t.openedAt)}`;
