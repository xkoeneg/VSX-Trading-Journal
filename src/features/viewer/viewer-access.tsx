import { Eye } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ViewerPage } from "@/features/viewer/viewer-page";
import { ViewerPasscodeDialog } from "@/features/viewer/viewer-passcode-dialog";
import { fetchViewerSnapshot } from "@/lib/supabase/share-queries";
import type { ViewerSnapshot } from "@/types/share";

/**
 * The login screen's "Have a viewer passcode?" link, with everything behind it: the passcode
 * window, and, once the owner's codes are accepted, the read-only journal as its own full-screen
 * page. While it is open the login screen is switched off (`onViewing`), so its animated
 * background does not keep running under the preview. That page is drawn into `document.body` (not inside the login card), so no parent of this
 * link can trap or clip it. The passcode and password stay in memory only while the page is open
 * (Refresh needs them) and are dropped on Exit.
 */
export function ViewerAccess({
  onViewing,
}: {
  /** Called with true while the preview is open and false when it closes. */
  onViewing?: ((viewing: boolean) => void) | undefined;
}) {
  const [asking, setAsking] = useState(false);
  const [snapshot, setSnapshot] = useState<ViewerSnapshot | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const creds = useRef<{ code: string; password: string } | null>(null);
  const open = snapshot !== null;

  // The login screen can switch itself off while the preview covers it.
  useEffect(() => {
    onViewing?.(open);
  }, [open, onViewing]);

  async function enter(code: string, password: string): Promise<string | null> {
    try {
      const next = await fetchViewerSnapshot(code, password);
      if (next === null) return "That passcode and password don’t match.";
      creds.current = { code, password };
      setSnapshot(next);
      setAsking(false);
      return null;
    } catch {
      return "Couldn’t reach the server. Check your connection and try again.";
    }
  }

  function exit() {
    creds.current = null;
    setSnapshot(null);
  }

  async function refresh() {
    const c = creds.current;
    if (c === null) return;
    setRefreshing(true);
    try {
      const next = await fetchViewerSnapshot(c.code, c.password);
      // null = the owner turned the passcode off or changed the password: the page closes.
      if (next === null) exit();
      else setSnapshot(next);
    } catch {
      // Offline: keep what is on screen.
    } finally {
      setRefreshing(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setAsking(true)}
        className="inline-flex cursor-pointer items-center gap-1.5 rounded text-xs outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
      >
        <Eye className="size-3.5" />
        Have a viewer passcode?
      </button>
      <ViewerPasscodeDialog open={asking} onOpenChange={setAsking} onSubmit={enter} />
      {snapshot !== null &&
        createPortal(
          <ViewerPage
            snapshot={snapshot}
            refreshing={refreshing}
            onRefresh={() => void refresh()}
            onExit={exit}
          />,
          document.body,
        )}
    </>
  );
}
