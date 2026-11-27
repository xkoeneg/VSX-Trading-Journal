import { useEffect, useState } from "react";

/** The floating chart window's page. */
export const TRAY_PATH = "/tray";

type TauriWindow = Window & {
  isTauri?: boolean;
  __TAURI_INTERNALS__?: { invoke?: (command: string, args?: Record<string, unknown>) => unknown };
};

/** True inside the Windows app (a Tauri window), whichever page it shows. */
export function inTauri(): boolean {
  if (typeof window === "undefined") return false;
  const tauri = window as TauriWindow;
  return tauri.isTauri === true || "__TAURI_INTERNALS__" in tauri;
}

/**
 * True inside the Windows app, and in `npm run dev` so the desktop-only features can be tried in
 * a small browser window. The website on Vercel is neither, so they stay hidden there.
 */
export function isDesktopApp(): boolean {
  return inTauri() || (typeof window !== "undefined" && import.meta.env.DEV);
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

/** `inTauri` for components (false until the page is in the browser, so nothing mismatches). */
export function useInTauri(): boolean {
  const [inApp, setInApp] = useState(false);
  useEffect(() => {
    setInApp(inTauri());
  }, []);
  return inApp;
}

/** Calls one of the Windows app's commands (see `src-tauri/src/lib.rs`). Rejects in a browser. */
export async function desktopInvoke<T = void>(
  command: string,
  args?: Record<string, unknown>,
): Promise<T> {
  const invoke =
    typeof window === "undefined" ? undefined : (window as TauriWindow).__TAURI_INTERNALS__?.invoke;
  if (!invoke) throw new Error("Not running in the Windows app.");
  return (await invoke(command, args)) as T;
}

function openPopup(url: string) {
  window.open(url, "vsx-tray", "popup=yes,width=380,height=700");
}

/**
 * Opens the small chart window for a trade. In the Windows app it is a real window (always on top,
 * no title bar); in `npm run dev` it is a small browser popup.
 */
export function openTrayWindow(tradeId?: string): void {
  if (inTauri()) {
    void desktopInvoke("open_tray", { tradeId: tradeId ?? null }).catch(() => {
      openPopup(tradeId ? `${TRAY_PATH}?trade=${encodeURIComponent(tradeId)}` : TRAY_PATH);
    });
    return;
  }
  openPopup(tradeId ? `${TRAY_PATH}?trade=${encodeURIComponent(tradeId)}` : TRAY_PATH);
}
