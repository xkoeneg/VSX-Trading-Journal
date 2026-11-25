import { buildBoneHand, HAND_TIP, HAND_VIEW } from "@/lib/bone-hand";
import { runThemeTransition } from "@/lib/theme-transition";

const RISE_MS = 560;
const SNAP_MS = 200;
/** How long the hand stays up while the new theme spreads from its fingertip. */
const HOLD_MS = 380;
const LEAVE_MS = 480;
/** The hand's resting place: a little of the wrist stays below the screen edge. */
const UP = "translate(-50%, 6%)";
const DOWN = "translate(-50%, 106%)";

/** Only one hand at a time; a click that comes while it is busy replaces the change it will make. */
let running = false;
let pending: (() => void) | null = null;

const prefersReducedMotion = (): boolean =>
  typeof window.matchMedia === "function" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const wait = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms));

/**
 * The Settings theme change: a skeleton hand rises from the bottom of the screen, snaps, and the
 * new theme spreads out from its fingertip (the same circle as the top-bar button, see
 * `runThemeTransition`); then the hand sinks away. People who asked for less motion get the
 * change at once. `apply` must change the page right away.
 *
 * The layer is named `theme-hand` for the browser's View Transitions, so the page's before / after
 * pictures do not freeze it (see theme-toggle.css).
 */
export function runHandThemeTransition(apply: () => void): void {
  if (prefersReducedMotion()) {
    apply();
    return;
  }
  pending = apply;
  if (running) return;
  running = true;

  const layer = document.createElement("div");
  Object.assign(layer.style, {
    position: "fixed",
    inset: "0",
    zIndex: "9999",
    pointerEvents: "none",
    overflow: "hidden",
  });
  layer.style.setProperty("view-transition-name", "theme-hand");
  const hand = buildBoneHand();
  hand.style.transform = DOWN;
  layer.append(hand);
  document.body.append(layer);

  const move = (frames: Keyframe[], duration: number, easing: string) =>
    hand.animate(frames, { duration, easing, fill: "forwards" }).finished;

  void (async () => {
    try {
      await move(
        [{ transform: `${DOWN} rotate(-5deg)` }, { transform: UP }],
        RISE_MS,
        "cubic-bezier(0.2, 0.9, 0.25, 1)",
      );
      // The fingertip, measured now that the hand is up.
      const box = hand.getBoundingClientRect();
      const tip = {
        x: box.left + box.width * (HAND_TIP.x / HAND_VIEW.width),
        y: box.top + box.height * (HAND_TIP.y / HAND_VIEW.height),
      };
      // A small snap, then the change.
      await move(
        [{ transform: UP }, { transform: `${UP} scale(1.07)` }, { transform: UP }],
        SNAP_MS,
        "ease-out",
      );
      runThemeTransition(() => {
        const change = pending;
        pending = null;
        change?.();
      }, tip);
      await wait(HOLD_MS);
      await move(
        [{ transform: UP }, { transform: DOWN }],
        LEAVE_MS,
        "cubic-bezier(0.5, 0, 0.75, 0)",
      );
    } catch {
      // An animation was cancelled (the page is closing): just make sure the change happens.
      const change = pending;
      pending = null;
      change?.();
    } finally {
      layer.remove();
      running = false;
      // A click that came after the change was made starts its own turn.
      const next = pending;
      pending = null;
      if (next !== null) runHandThemeTransition(next);
    }
  })();
}
