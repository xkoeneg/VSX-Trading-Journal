import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { screenshotsKey } from "@/lib/supabase/query-options";
import { enqueueWrite } from "@/lib/supabase/write-queue";
import { useUser } from "@/providers/auth-provider";

const CHANNEL = "vsx-screenshots";

/** Tells the other windows of the app that pictures were saved, so they read the list again. */
function broadcast() {
  if (typeof BroadcastChannel === "undefined") return;
  const channel = new BroadcastChannel(CHANNEL);
  channel.postMessage("changed");
  channel.close();
}

/**
 * Call right after `save` of the pictures: the message goes out AFTER the save reached the
 * database (it waits in the same queue), so the other window never reads the list too early.
 */
export function announceScreenshotsSaved(): void {
  void enqueueWrite(async () => broadcast()).catch(() => undefined);
}

/** Listens for the message above: another window (the chart window) saved pictures. */
export function useScreenshotsSync(): void {
  const queryClient = useQueryClient();
  const userId = useUser().id;
  useEffect(() => {
    if (typeof BroadcastChannel === "undefined") return;
    const channel = new BroadcastChannel(CHANNEL);
    channel.onmessage = () => {
      void queryClient.invalidateQueries({ queryKey: screenshotsKey(userId) });
    };
    return () => channel.close();
  }, [queryClient, userId]);
}
