import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { siteConfig } from "@/config/site";

export type Theme = "dark" | "light";

const STORAGE_KEY = siteConfig.themeStorageKey;
const PRIVACY_KEY = `${STORAGE_KEY}-privacy`;

/**
 * Inline script injected in <head> (see routes/__root.tsx) so the saved theme is
 * applied BEFORE React hydrates — prevents a dark→light flash on reload.
 */
export const themeInitScript = `try{if(localStorage.getItem("${STORAGE_KEY}")==="light"){document.documentElement.classList.remove("dark")}if(localStorage.getItem("${PRIVACY_KEY}")==="1"){document.documentElement.classList.add("privacy")}}catch(e){}`;

function readStoredTheme(): Theme | null {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved === "dark" || saved === "light" ? saved : null;
  } catch {
    return null;
  }
}

const VIEWER_KEY = `${STORAGE_KEY}-viewer`;

/**
 * The theme a viewer (friend / investor preview) picked on the viewer page. It has its own key,
 * so it never changes the saved theme of the journal or the always-dark login screen.
 */
export function readViewerTheme(): Theme | null {
  try {
    const saved = localStorage.getItem(VIEWER_KEY);
    return saved === "dark" || saved === "light" ? saved : null;
  } catch {
    return null;
  }
}

export function saveViewerTheme(theme: Theme) {
  try {
    localStorage.setItem(VIEWER_KEY, theme);
  } catch {
    /* storage unavailable (private mode) — the choice still applies for this visit */
  }
}

function readStoredPrivacy(): boolean {
  try {
    return localStorage.getItem(PRIVACY_KEY) === "1";
  } catch {
    return false;
  }
}

interface ThemeContextValue {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  /** Privacy mode: money figures (the `num` class) are blurred until the pointer is over them. */
  privacy: boolean;
  setPrivacy: (on: boolean) => void;
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: siteConfig.defaultTheme,
  setTheme: () => {},
  privacy: false,
  setPrivacy: () => {},
});

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(siteConfig.defaultTheme);
  const [privacy, setPrivacyState] = useState(false);
  const [ready, setReady] = useState(false);

  // Read the saved theme and privacy mode once on the client.
  useEffect(() => {
    setThemeState(readStoredTheme() ?? siteConfig.defaultTheme);
    setPrivacyState(readStoredPrivacy());
    setReady(true);
  }, []);

  // Apply to <html> only after the saved value is known.
  useEffect(() => {
    if (!ready) return;
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme, ready]);

  useEffect(() => {
    if (!ready) return;
    document.documentElement.classList.toggle("privacy", privacy);
  }, [privacy, ready]);

  const setTheme = useCallback((next: Theme) => {
    // Applied to <html> right now, not after the next render: a theme change that is animated
    // (see lib/theme-transition.ts) needs the page to have changed by the time this returns.
    document.documentElement.classList.toggle("dark", next === "dark");
    setThemeState(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      /* storage unavailable (private mode) — theme still applies for this session */
    }
  }, []);

  const setPrivacy = useCallback((on: boolean) => {
    setPrivacyState(on);
    try {
      localStorage.setItem(PRIVACY_KEY, on ? "1" : "0");
    } catch {
      /* storage unavailable (private mode) — privacy mode still applies for this session */
    }
  }, []);

  return (
    <ThemeContext.Provider value={{ theme, setTheme, privacy, setPrivacy }}>
      {children}
    </ThemeContext.Provider>
  );
}

export const useTheme = () => useContext(ThemeContext);
