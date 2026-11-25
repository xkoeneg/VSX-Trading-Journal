import { arrayMove } from "@dnd-kit/sortable";
import { TRADE_TIMEFRAMES, type TradeScreenshot, type TradeTimeframe } from "@/types/trading";

/** A picture in the trade form: one already saved, or one just added (a file, uploaded on save). */
export interface DraftShot {
  key: string;
  timeframe: TradeTimeframe;
  saved: TradeScreenshot | null;
  file: File | null;
  previewUrl: string | null;
}

/** The saved pictures, as the form starts: by timeframe, then by the order the user set. */
export const draftFromSaved = (existing: TradeScreenshot[]): DraftShot[] =>
  existing.map((saved) => ({
    key: saved.id,
    timeframe: saved.timeframe,
    saved,
    file: null,
    previewUrl: null,
  }));

/** The pictures of one timeframe, in order. */
export const shotsOf = (items: DraftShot[], timeframe: TradeTimeframe) =>
  items.filter((s) => s.timeframe === timeframe);

/** Moves a picture to where another one of the same timeframe is (drag to reorder). */
export function moveShot(items: DraftShot[], key: string, overKey: string): DraftShot[] {
  const from = items.findIndex((s) => s.key === key);
  const to = items.findIndex((s) => s.key === overKey);
  if (from < 0 || to < 0 || from === to) return items;
  if (items[from]?.timeframe !== items[to]?.timeframe) return items;
  return arrayMove(items, from, to);
}

/** Adds a picture to a timeframe: before `beforeKey` when given (and in that timeframe), else last. */
export function insertShot(items: DraftShot[], shot: DraftShot, beforeKey: string | null) {
  const at = items.findIndex((s) => s.key === beforeKey && s.timeframe === shot.timeframe);
  return at < 0 ? [...items, shot] : [...items.slice(0, at), shot, ...items.slice(at)];
}

/**
 * What saving the form must do: which saved pictures were taken off, which ones changed place,
 * and which new pictures to upload (each with the place it takes). A place is the picture's
 * number within its timeframe (0 = first), so untouched pictures don't need saving again.
 */
export function savePlan(items: DraftShot[], existing: TradeScreenshot[]) {
  const removed = existing.filter((e) => !items.some((s) => s.key === e.id)).map((e) => e.id);
  const moves: { id: string; position: number }[] = [];
  const uploads: { shot: DraftShot; position: number }[] = [];
  for (const timeframe of TRADE_TIMEFRAMES) {
    shotsOf(items, timeframe).forEach((shot, position) => {
      if (shot.file !== null) uploads.push({ shot, position });
      else if (shot.saved !== null && shot.saved.position !== position) {
        moves.push({ id: shot.saved.id, position });
      }
    });
  }
  return { removed, moves, uploads };
}
