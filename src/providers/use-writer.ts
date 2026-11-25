import { useQueryClient, type QueryKey } from "@tanstack/react-query";
import { useCallback } from "react";
import { toast } from "sonner";
import { enqueueWrite, writesIdle } from "@/lib/supabase/write-queue";

/**
 * Saves a change to the database in the background. The screen already shows the change
 * (optimistic): if the save fails, the user is told and the lists are re-read, which brings back
 * the truth. When the last pending save is done, the given lists are re-read too.
 */
export function useWriter() {
  const queryClient = useQueryClient();
  return useCallback(
    (task: () => Promise<void>, failMessage: string, refresh: QueryKey[]) => {
      void enqueueWrite(task)
        .catch(() => toast.error(failMessage))
        .finally(() => {
          if (!writesIdle()) return;
          for (const queryKey of refresh) void queryClient.invalidateQueries({ queryKey });
        });
    },
    [queryClient],
  );
}
