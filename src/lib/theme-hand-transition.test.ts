import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { runHandThemeTransition } from "@/lib/theme-hand-transition";

type Doc = { startViewTransition?: unknown };

function reduceMotion(on: boolean) {
  window.matchMedia = vi
    .fn()
    .mockReturnValue({ matches: on }) as unknown as typeof window.matchMedia;
}

/** jsdom has no Web Animations: every animation is "finished" at once. */
function fakeAnimations() {
  const animate = vi.fn(() => ({ finished: Promise.resolve() }));
  Element.prototype.animate = animate as unknown as typeof Element.prototype.animate;
  return animate;
}

const layers = () => document.querySelectorAll("body > div[style*='9999']");

beforeEach(() => {
  vi.useFakeTimers();
  // no View Transitions: the colour fade is used, and `apply` runs at once
  delete (document as Doc).startViewTransition;
});

afterEach(() => {
  document.body.innerHTML = "";
  document.documentElement.classList.remove("theme-fading");
  vi.useRealTimers();
});

describe("runHandThemeTransition", () => {
  it("changes the theme at once, with no hand, for people who asked for less motion", () => {
    reduceMotion(true);
    const animate = fakeAnimations();
    const apply = vi.fn();
    runHandThemeTransition(apply);
    expect(apply).toHaveBeenCalledOnce();
    expect(animate).not.toHaveBeenCalled();
    expect(layers()).toHaveLength(0);
  });

  it("raises the hand, changes the theme once, then takes the hand away", async () => {
    reduceMotion(false);
    fakeAnimations();
    const apply = vi.fn();
    runHandThemeTransition(apply);
    expect(layers()).toHaveLength(1);
    expect(apply).not.toHaveBeenCalled(); // the change waits for the hand
    await vi.advanceTimersByTimeAsync(3000);
    expect(apply).toHaveBeenCalledOnce();
    expect(layers()).toHaveLength(0);
  });

  it("runs only one hand at a time and makes the latest change", async () => {
    reduceMotion(false);
    fakeAnimations();
    const first = vi.fn();
    const second = vi.fn();
    runHandThemeTransition(first);
    runHandThemeTransition(second);
    expect(layers()).toHaveLength(1);
    await vi.advanceTimersByTimeAsync(3000);
    expect(first).not.toHaveBeenCalled();
    expect(second).toHaveBeenCalledOnce();
  });
});
