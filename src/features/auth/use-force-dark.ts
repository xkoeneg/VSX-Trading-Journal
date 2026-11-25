import { useEffect, useLayoutEffect, useRef } from "react";
import { useTheme } from "@/providers/theme-provider";

/**
 * Keeps `<html>` dark while the login screen is up, whatever theme is saved. The saved theme is
 * not touched: when the screen goes away (signed in) it is put back. `enabled` is false while the
 * viewer preview covers the login, because the viewer has its own theme button then.
 * A MutationObserver puts the class back if the theme provider removes it after the page loads.
 */
export function useForceDark(enabled: boolean) {
  const { theme } = useTheme();
  const savedRef = useRef(theme);
  savedRef.current = theme;

  useLayoutEffect(() => {
    if (!enabled) return;
    const html = document.documentElement;
    const force = () => {
      if (!html.classList.contains("dark")) html.classList.add("dark");
    };
    force();
    const observer = new MutationObserver(force);
    observer.observe(html, { attributes: true, attributeFilter: ["class"] });
    return () => observer.disconnect();
  }, [enabled]);

  useEffect(
    () => () => {
      document.documentElement.classList.toggle("dark", savedRef.current === "dark");
    },
    [],
  );
}
