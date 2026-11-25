import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useMemo } from "react";
import { screenshotsByTrade } from "@/lib/trade-screenshots";
import { screenshotsKey, screenshotsQuery } from "@/lib/supabase/query-options";
import {
  deleteTradeScreenshots,
  insertTradeScreenshots,
  updateScreenshotPositions,
} from "@/lib/supabase/queries";
import { removeScreenshotsQuietly } from "@/lib/supabase/storage";
import { useUser } from "@/providers/auth-provider";
import { useWriter } from "@/providers/use-writer";
import type { TradeScreenshot } from "@/types/trading";

const NONE: TradeScreenshot[] = [];

/**
 * The chart screenshots of every trade. `byTrade` is for showing them; `save` adds new ones,
 * removes old ones and/or moves the order of kept ones in one go (shown at once, saved in the
 * background; a removed shot's files are deleted from storage only after the database change
 * succeeded).
 */
export function useTradeScreenshots() {
  const userId = useUser().id;
  const queryClient = useQueryClient();
  const write = useWriter();
  const { data: screenshots = NONE } = useQuery(screenshotsQuery(userId));
  const key = useMemo(() => screenshotsKey(userId), [userId]);
  const byTrade = useMemo(() => screenshotsByTrade(screenshots), [screenshots]);

  const save = useCallback(
    (
      add: TradeScreenshot[],
      removeIds: string[],
      moves: { id: string; position: number }[] = [],
    ) => {
      if (add.length === 0 && removeIds.length === 0 && moves.length === 0) return;
      const placed = new Map(moves.map((m) => [m.id, m.position]));
      const gone = new Set(removeIds);
      const files = (queryClient.getQueryData<TradeScreenshot[]>(key) ?? NONE)
        .filter((s) => gone.has(s.id))
        .map((s) => s.path);
      queryClient.setQueryData<TradeScreenshot[]>(key, (prev) => [
        ...(prev ?? NONE)
          .filter((s) => !gone.has(s.id))
          .map((s) => (placed.has(s.id) ? { ...s, position: placed.get(s.id) ?? s.position } : s)),
        ...add,
      ]);
      write(
        async () => {
          if (add.length > 0) await insertTradeScreenshots(add);
          if (moves.length > 0) await updateScreenshotPositions(moves);
          if (removeIds.length > 0) {
            await deleteTradeScreenshots(removeIds);
            await removeScreenshotsQuietly(files);
          }
        },
        "Couldn't save the screenshots",
        [key],
      );
    },
    [queryClient, write, key],
  );

  return { screenshots, byTrade, save };
}
