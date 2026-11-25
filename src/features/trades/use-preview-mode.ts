import { useState } from "react";

export type PreviewMode = "center" | "side";

const KEY = "vsx.trade-preview-mode";

function load(): PreviewMode {
  try {
    return window.localStorage.getItem(KEY) === "side" ? "side" : "center";
  } catch {
    return "center";
  }
}

/**
 * Where a preview (trade, strategy, notice, concept) opens: in the middle of the screen (default) or as a
 * side panel. One choice for all previews, remembered per browser (the key keeps its old name so
 * nobody loses the choice they already made).
 */
export function usePreviewMode(): [PreviewMode, (mode: PreviewMode) => void] {
  const [mode, setMode] = useState(load);
  const set = (next: PreviewMode) => {
    setMode(next);
    try {
      window.localStorage.setItem(KEY, next);
    } catch {
      // Storage can be blocked; the choice then lasts until the page reloads.
    }
  };
  return [mode, set];
}
