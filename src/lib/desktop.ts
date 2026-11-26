import { useEffect, useState } from "react";

/** The floating chart window's page. */
export const TRAY_PATH = "/tray";

/**
 * True inside the Windows app (Tauri), and in `npm run dev` so the desktop-only features can be
 * tried in a small browser window. The website on Vercel is neither, so they stay hidden there.
 */
export function isDesktopApp(): boolean {
  if (typeof window === "undefined") return false;
  return "__TAURI_INTERNALS__" in window || import.meta.env.DEV;
}

/**
 * `isDesktopApp` for components: "checking" on the server and on the first paint (so the page the
 * server drew and the browser's first draw match), then "yes" or "no".
 */
export function useDesktopApp(): "checking" | "yes" | "no" {
  const [state, setState] = useState<"checking" | "yes" | "no">("checking");
  useEffect(() => {
    setState(isDesktopApp() ? "yes" : "no");
  }, []);
  return state;
}

/** Opens the small chart window for a trade (the same window is reused when it is already open). */
export function openTrayWindow(tradeId?: string): void {
  const url = tradeId ? `${TRAY_PATH}?trade=${encodeURIComponent(tradeId)}` : TRAY_PATH;
  window.open(url, "vsx-tray", "popup=yes,width=380,height=700");
}
