import { useCallback, useEffect, useState } from "react";
import { readViewerTheme, saveViewerTheme, type Theme } from "@/providers/theme-provider";

const isDark = () => document.documentElement.classList.contains("dark");

/**
 * A theme for the viewer page only. It starts as the viewer's own last choice (kept in this
 * browser under its own key, see `saveViewerTheme`), or as the look the page has when the viewer
 * opens (the login screen is always dark). It changes `<html>` while the viewer is open and never
 * touches the journal's saved theme. When the viewer closes the look it found comes back, so the
 * login screen stays dark.
 */
export function useViewerTheme() {
  const [base] = useState<Theme>(() => (isDark() ? "dark" : "light"));
  const [theme, setThemeState] = useState<Theme>(() => readViewerTheme() ?? base);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme]);

  useEffect(
    () => () => {
      document.documentElement.classList.toggle("dark", base === "dark");
    },
    [base],
  );

  const setTheme = useCallback((next: Theme) => {
    document.documentElement.classList.toggle("dark", next === "dark");
    setThemeState(next);
    saveViewerTheme(next);
  }, []);

  return { theme, setTheme };
}
