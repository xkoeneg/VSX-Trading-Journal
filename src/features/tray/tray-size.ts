import { useSyncExternalStore } from "react";
import { desktopInvoke, inTauri } from "@/lib/desktop";

export interface TraySize {
  width: number;
  height: number;
}

/** The mini card: a title strip and one row (one timeframe, the arrows, Paste). */
export const MINI_SIZE: TraySize = { width: 320, height: 100 };
/** The full card, until the person resizes it. */
export const FULL_SIZE: TraySize = { width: 360, height: 600 };
/** A window shorter than this shows the mini card (so dragging the edge small does it too). */
export const MINI_BELOW_HEIGHT = 260;

const FULL_KEY = "vsx.tray.full-size";
const MINI_KEY = "vsx.tray.mini";

/** A full card shorter than this tightens its spacing so more fits. */
export const DENSE_BELOW_HEIGHT = 420;

/** True when a window this tall shows the tighter full card. */
export function isDense(windowHeight: number): boolean {
  return windowHeight < DENSE_BELOW_HEIGHT;
}

/** True when a window this tall shows the mini card. */
export function isMini(windowHeight: number): boolean {
  return windowHeight < MINI_BELOW_HEIGHT;
}

/** A saved full size when it is sensible, else the default. */
export function parseFullSize(raw: string | null): TraySize {
  try {
    const value: unknown = raw ? JSON.parse(raw) : null;
    if (typeof value === "object" && value !== null) {
      const { width, height } = value as Record<string, unknown>;
      if (
        typeof width === "number" &&
        typeof height === "number" &&
        Number.isFinite(width) &&
        Number.isFinite(height) &&
        width >= 300 &&
        height >= MINI_BELOW_HEIGHT
      ) {
        return {
          width: Math.round(Math.min(width, 1600)),
          height: Math.round(Math.min(height, 2000)),
        };
      }
    }
  } catch {
    // not JSON: use the default
  }
  return FULL_SIZE;
}

function read(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // storage can be switched off: the size is just not remembered
  }
}

export const loadFullSize = (): TraySize => parseFullSize(read(FULL_KEY));
export const saveFullSize = (size: TraySize) => write(FULL_KEY, JSON.stringify(size));
/** Whether the window was a mini card when it was last used (so it opens that way again). */
export const wasMini = (): boolean => read(MINI_KEY) === "1";
export const saveMini = (mini: boolean) => write(MINI_KEY, mini ? "1" : "0");

/** Resizes this window: the Windows app does it itself, a browser popup asks the browser. */
export async function setTraySize(size: TraySize): Promise<void> {
  if (inTauri()) {
    await desktopInvoke("window_set_size", { width: size.width, height: size.height });
    return;
  }
  window.resizeTo(size.width, size.height);
}

function subscribe(onChange: () => void) {
  window.addEventListener("resize", onChange);
  return () => window.removeEventListener("resize", onChange);
}

/** The window's inner height in pixels, kept up to date while it is resized. */
export function useWindowHeight(): number {
  return useSyncExternalStore(
    subscribe,
    () => window.innerHeight,
    () => FULL_SIZE.height,
  );
}
