import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { buildBackup, type BackupFile, type TradesImportPlan } from "@/lib/backup";
import { packBackupZip, type PictureFile } from "@/lib/backup-zip";
import { writeLocalPreferences } from "@/lib/preferences";
import {
  collectBackupData,
  insertImportedTrades,
  readPictures,
  resetJournalData,
  restoreBackupData,
} from "@/lib/supabase/backup-queries";
import { screenshotsKey, screenshotsQuery, tradesKey } from "@/lib/supabase/query-options";
import { enqueueWrite } from "@/lib/supabase/write-queue";
import { useUser } from "@/providers/auth-provider";
import type { TradeScreenshot } from "@/types/trading";

const NO_SHOTS: TradeScreenshot[] = [];

/** A finished backup, ready to be saved as a file. */
export interface MadeBackup {
  /** `zip` when it carries the pictures, `json` when it is only the data. */
  extension: "json" | "zip";
  content: string | Uint8Array;
  /** Pictures that couldn't be downloaded (their rows are still in the backup). */
  missing: number;
  /** Pictures whose file was already gone from storage (skipped, nothing to lose). */
  gone: number;
}

/**
 * Backup, restore, reset and trades import for the Settings window. The screen never talks to the
 * database: it asks here, and everything is re-read when a change is done.
 */
export function useBackup() {
  const queryClient = useQueryClient();
  const userId = useUser().id;
  const { data: screenshots = NO_SHOTS } = useQuery(screenshotsQuery(userId));

  /**
   * A copy of the whole journal as it is in the database now (saves still waiting are done first).
   * With `pictures` it is a .zip with the trade screenshots and the profile photo inside.
   */
  const makeBackup = useCallback(
    async (
      pictures: boolean,
      onProgress: (done: number, total: number) => void = () => {},
    ): Promise<MadeBackup> => {
      await enqueueWrite(async () => {});
      const data = await collectBackupData();
      if (!pictures) {
        return {
          extension: "json",
          content: JSON.stringify(buildBackup(data), null, 2),
          missing: 0,
          gone: 0,
        };
      }
      const read = await readPictures(data, onProgress);
      return {
        extension: "zip",
        content: packBackupZip(data, read.pictures),
        missing: read.missing,
        gone: read.gone,
      };
    },
    [],
  );

  /** Replaces everything with the backup. Throws if it fails part-way. */
  const restore = useCallback(
    async (file: BackupFile, pictures: PictureFile[]): Promise<void> => {
      try {
        await enqueueWrite(() => restoreBackupData(file.data, pictures, userId));
        // The personal settings also go into this browser, which is where the screens read them.
        if (file.data.preferences) writeLocalPreferences(file.data.preferences);
      } finally {
        await queryClient.invalidateQueries();
      }
    },
    [queryClient, userId],
  );

  /** Erases the whole journal (the caller saves a safety copy first). Throws if it fails part-way. */
  const resetAll = useCallback(async (): Promise<void> => {
    try {
      await enqueueWrite(() => resetJournalData());
    } finally {
      // Re-read everything, also after a failure, so the screens show what the database holds.
      await queryClient.invalidateQueries();
    }
  }, [queryClient]);

  /** Adds the trades an import plan holds. */
  const importTrades = useCallback(
    async (plan: TradesImportPlan): Promise<void> => {
      try {
        await enqueueWrite(() => insertImportedTrades(plan.trades, plan.screenshots));
      } finally {
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: tradesKey(userId) }),
          queryClient.invalidateQueries({ queryKey: screenshotsKey(userId) }),
        ]);
      }
    },
    [queryClient, userId],
  );

  return { screenshots, makeBackup, restore, resetAll, importTrades };
}
