interface ViewTransitionLike {
  ready: Promise<unknown>;
}
type DocumentWithTransitions = Document & {
  startViewTransition?: (update: () => void) => ViewTransitionLike;
};

const DURATION_MS = 550;
const FADE_CLASS = "theme-fading";
const FADE_MS = 350;

const prefersReducedMotion = (): boolean =>
  typeof window.matchMedia === "function" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Changes the theme with an animation: the new look grows as a circle from `origin` (where the
 * button is) over the old one, using the browser's View Transitions. Browsers without them get a
 * short colour fade instead, and people who asked for less motion get no animation at all.
 * `apply` must change the page right away (it is what the new look is taken from).
 */
export function runThemeTransition(apply: () => void, origin: { x: number; y: number }): void {
  if (prefersReducedMotion()) {
    apply();
    return;
  }

  const doc = document as DocumentWithTransitions;
  if (typeof doc.startViewTransition !== "function") {
    // A fade of the colours, only while the theme changes (see theme-toggle.css).
    const root = document.documentElement;
    root.classList.add(FADE_CLASS);
    apply();
    window.setTimeout(() => root.classList.remove(FADE_CLASS), FADE_MS);
    return;
  }

  const transition = doc.startViewTransition(apply);
  void transition.ready.then(() => {
    // Far enough to reach the page's farthest corner from where the circle starts.
    const radius = Math.hypot(
      Math.max(origin.x, window.innerWidth - origin.x),
      Math.max(origin.y, window.innerHeight - origin.y),
    );
    document.documentElement.animate(
      {
        clipPath: [
          `circle(0px at ${origin.x}px ${origin.y}px)`,
          `circle(${radius}px at ${origin.x}px ${origin.y}px)`,
        ],
      },
      {
        duration: DURATION_MS,
        easing: "ease-in-out",
        pseudoElement: "::view-transition-new(root)",
      },
    );
  });
}
