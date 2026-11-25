import { useEffect, useState, useSyncExternalStore } from "react";

/** True while the screen matches a CSS media query (updates when it changes, e.g. on rotate). */
export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (onChange) => {
      const m = window.matchMedia(query);
      m.addEventListener("change", onChange);
      return () => m.removeEventListener("change", onChange);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );
}

/** A phone: below Tailwind's `sm` (640px). */
export const useIsPhone = () => useMediaQuery("(max-width: 639px)");

/**
 * The part of the screen that is really visible. On a phone the on-screen keyboard shrinks the
 * visual viewport but not the page, so a full-screen editor sized to this stays above the keyboard
 * (its toolbar docked at the bottom is never covered). `null` until measured or when unsupported.
 */
export function useVisualViewport(active: boolean): { top: number; height: number } | null {
  const [box, setBox] = useState<{ top: number; height: number } | null>(null);
  useEffect(() => {
    const vv = window.visualViewport;
    if (!active || !vv) return;
    const update = () => setBox({ top: vv.offsetTop, height: vv.height });
    update();
    vv.addEventListener("resize", update);
    vv.addEventListener("scroll", update);
    return () => {
      vv.removeEventListener("resize", update);
      vv.removeEventListener("scroll", update);
    };
  }, [active]);
  return active ? box : null;
}
