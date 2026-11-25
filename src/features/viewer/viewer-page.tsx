import { useEffect, useState } from "react";
import { UserAvatar } from "@/components/common/user-avatar";
import { ViewerBanner } from "@/features/viewer/viewer-banner";
import { ViewerCalendar } from "@/features/viewer/viewer-calendar";
import { ViewerTrades } from "@/features/viewer/viewer-trades";
import { viewerPhotoUrl } from "@/lib/supabase/share-queries";
import type { ViewerSnapshot } from "@/types/share";

/** The owner's photo as a short-lived link; null while loading or when they use a plain avatar. */
function useOwnerPhoto(path: string | null): string | null {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    if (path === null) {
      setUrl(null);
      return;
    }
    void viewerPhotoUrl(path)
      .then((next) => alive && setUrl(next))
      .catch(() => alive && setUrl(null));
    return () => {
      alive = false;
    };
  }, [path]);
  return url;
}

/**
 * The whole viewer experience as its own full-screen page: opaque, so nothing of the login screen
 * shows through. It has the journal's own Calendar and Trades pages, read-only, one under the other (no tabs). It is drawn by
 * `ViewerAccess` straight into the document body, outside the login card.
 */
export function ViewerPage({
  snapshot,
  refreshing,
  onRefresh,
  onExit,
}: {
  snapshot: ViewerSnapshot;
  refreshing: boolean;
  onRefresh: () => void;
  onExit: () => void;
}) {
  const { owner, role, trades } = snapshot;
  const money = role === "investor";
  const photoUrl = useOwnerPhoto(owner.avatarKind === "photo" ? owner.avatarPath : null);

  return (
    <div className="fixed inset-0 z-40 bg-background text-foreground">
      {/* The soft gradient sits on its own layer that never scrolls. On the scrolling box itself,
          `background-attachment: fixed` makes the browser repaint the whole page on every scroll. */}
      <div aria-hidden className="app-backdrop absolute inset-0 [background-attachment:scroll]" />
      {/* The cards' blur (`.glass`) shows nothing over a still gradient but costs a lot while
          scrolling, so it is turned off in here: the cards keep their solid colour. */}
      <div className="relative h-full overflow-y-auto overscroll-contain [&_.glass]:[backdrop-filter:none]">
        <ViewerBanner
          name={owner.name}
          role={role}
          refreshing={refreshing}
          onRefresh={onRefresh}
          onExit={onExit}
        />
        <main className="mx-auto w-full max-w-7xl space-y-10 p-4 pb-10 sm:p-6 sm:pb-12">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex min-w-0 items-center gap-3">
              <UserAvatar
                kind={owner.avatarKind}
                preset={owner.avatarPreset}
                photoUrl={photoUrl ?? undefined}
                className="size-11 shrink-0 rounded-full"
              />
              <div className="min-w-0">
                <p className="truncate font-semibold tracking-tight">
                  {owner.name}’s Trading Journal
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  Read-only preview · personal notes hidden
                </p>
              </div>
            </div>
          </div>
          <ViewerCalendar trades={trades} money={money} />
          <ViewerTrades trades={trades} money={money} />
        </main>
      </div>
    </div>
  );
}
