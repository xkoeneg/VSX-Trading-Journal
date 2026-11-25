import { useEffect, useState } from "react";
import { viewerPhotoUrl } from "@/lib/supabase/share-queries";
import type { ViewerOwner } from "@/types/share";

/** A link to the owner's photo (null until it loads, or when they use a collection avatar). */
export function useViewerPhoto(owner: ViewerOwner): string | undefined {
  const path = owner.avatarKind === "photo" ? owner.avatarPath : null;
  const [loaded, setLoaded] = useState<{ path: string; url: string } | null>(null);

  useEffect(() => {
    if (path === null) return;
    let alive = true;
    void viewerPhotoUrl(path).then((url) => {
      if (alive && url !== null) setLoaded({ path, url });
    });
    return () => {
      alive = false;
    };
  }, [path]);

  return loaded !== null && loaded.path === path ? loaded.url : undefined;
}
