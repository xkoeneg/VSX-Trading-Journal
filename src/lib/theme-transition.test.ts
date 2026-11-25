import { runThemeTransition } from "@/lib/theme-transition";

type Doc = { startViewTransition?: unknown };

function reduceMotion(on: boolean) {
  window.matchMedia = vi
    .fn()
    .mockReturnValue({ matches: on }) as unknown as typeof window.matchMedia;
}

afterEach(() => {
  delete (document as Doc).startViewTransition;
  document.documentElement.classList.remove("theme-fading");
  vi.useRealTimers();
});

describe("runThemeTransition", () => {
  it("changes the theme at once, without animation, for people who asked for less motion", () => {
    reduceMotion(true);
    const start = vi.fn();
    (document as Doc).startViewTransition = start;
    const apply = vi.fn();
    runThemeTransition(apply, { x: 1, y: 1 });
    expect(apply).toHaveBeenCalledOnce();
    expect(start).not.toHaveBeenCalled();
  });

  it("fades the colours in a browser without view transitions, then stops", () => {
    vi.useFakeTimers();
    reduceMotion(false);
    const apply = vi.fn(() => {
      expect(document.documentElement.classList.contains("theme-fading")).toBe(true);
    });
    runThemeTransition(apply, { x: 1, y: 1 });
    expect(apply).toHaveBeenCalledOnce();
    vi.advanceTimersByTime(400);
    expect(document.documentElement.classList.contains("theme-fading")).toBe(false);
  });

  it("grows a circle from the button with a view transition", async () => {
    reduceMotion(false);
    const apply = vi.fn();
    (document as Doc).startViewTransition = vi.fn((update: () => void) => {
      update();
      return { ready: Promise.resolve() };
    });
    const animate = vi.fn();
    document.documentElement.animate =
      animate as unknown as typeof document.documentElement.animate;

    runThemeTransition(apply, { x: 100, y: 20 });
    await Promise.resolve();
    await Promise.resolve();

    expect(apply).toHaveBeenCalledOnce();
    expect(animate).toHaveBeenCalledOnce();
    const [frames, options] = animate.mock.calls[0] as [
      { clipPath: string[] },
      { pseudoElement: string },
    ];
    expect(frames.clipPath[0]).toBe("circle(0px at 100px 20px)");
    expect(frames.clipPath[1]).toMatch(/^circle\(\d+(\.\d+)?px at 100px 20px\)$/);
    expect(options.pseudoElement).toBe("::view-transition-new(root)");
  });
});
