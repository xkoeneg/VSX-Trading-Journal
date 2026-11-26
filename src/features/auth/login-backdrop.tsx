import { useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/** Fades the edges of a layer away (the line dissolves, the grid thins out toward the sides). */
const FADE_X = "linear-gradient(to right, transparent, black 18%, black 82%, transparent)";
const FADE_RADIAL = "radial-gradient(ellipse at center, black 15%, transparent 68%)";

function masked(image: string) {
  return { maskImage: image, WebkitMaskImage: image };
}

/** The equity curve (in a 1200 x 600 box), with rounded corners so the arrow turns smoothly. The faint line, its fill and the running arrow share it. */
const CURVE =
  "M0 470 L64.6 455.6 Q90 450 115.1 456.9 L144.9 465.1 Q170 472 191.4 457.3 L238.6 424.7 Q260 410 285.1 416.9 L314.9 425.1 Q340 432 360.5 416 L409.5 378 Q430 362 455.3 368.2 L494.7 377.8 Q520 384 540.3 367.8 L589.7 328.2 Q610 312 634.7 320 L665.3 330 Q690 338 709.9 321.2 L760.1 278.8 Q780 262 805 269.2 L845 280.8 Q870 288 888.8 270 L941.2 220 Q960 202 985 209.2 L1025 220.8 Q1050 228 1072.4 214.8 L1200 140";

/** One run: the arrow climbs for 80% of this time, then rests and fades before it starts again. */
const RUN_SECONDS = "10s";
const RUN_KEY_TIMES = "0;0.8;1";
const FADE_KEY_TIMES = "0;0.06;0.76;0.88;1";
/** The same run in milliseconds, for the glow behind the card (it is a plain layer, see `LoginBackdrop`). */
const RUN_MS = 10_000;
/**
 * The green that mixes into the light behind the card: nothing at rest, it fades in when the arrow
 * gets into the light (23% of a run), stays while the arrow is inside, and fades out after it left.
 * Only `opacity` changes, so the phone's graphics chip does it without redrawing anything.
 */
const GLOW_FRAMES: Keyframe[] = [
  { opacity: 0, offset: 0 },
  { opacity: 0, offset: 0.228 },
  { opacity: 0.07, offset: 0.304 },
  { opacity: 0.07, offset: 0.48 },
  { opacity: 0, offset: 0.554 },
  { opacity: 0, offset: 1 },
];

/** True unless the person asked their device for less motion (then the arrow is not drawn). */
function useMotionAllowed() {
  const [allowed, setAllowed] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setAllowed(!query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return allowed;
}

/** A green arrow with a short glowing tail that climbs the curve again and again. Lives in its own <svg> layer (see `LoginBackdrop`). */
function RunningArrow() {
  return (
    <g>
      <path
        d={CURVE}
        pathLength={1000}
        fill="none"
        strokeWidth={2.4}
        strokeLinecap="round"
        strokeDasharray="160 1000"
        strokeDashoffset={160}
        opacity={0}
        className="stroke-primary"
      >
        <animate
          attributeName="stroke-dashoffset"
          values="160;-840;-840"
          keyTimes={RUN_KEY_TIMES}
          dur={RUN_SECONDS}
          repeatCount="indefinite"
        />
        <animate
          attributeName="opacity"
          values="0;0.7;0.7;0;0"
          keyTimes={FADE_KEY_TIMES}
          dur={RUN_SECONDS}
          repeatCount="indefinite"
        />
      </path>
      <g opacity={0}>
        <circle cx={-12} cy={0} r={22} fill="url(#login-arrow-glow)" />
        <path d="M0 0 L-24 -13 L-15 0 L-24 13 Z" className="fill-primary" />
        <animateMotion
          path={CURVE}
          rotate="auto"
          calcMode="linear"
          keyPoints="0;1;1"
          keyTimes={RUN_KEY_TIMES}
          dur={RUN_SECONDS}
          repeatCount="indefinite"
        />
        <animate
          attributeName="opacity"
          values="0;1;1;0;0"
          keyTimes={FADE_KEY_TIMES}
          dur={RUN_SECONDS}
          repeatCount="indefinite"
        />
      </g>
    </g>
  );
}

/** 4 weeks of a calendar: p = profit day, l = loss day, n = no trades. */
const CALENDAR_DAYS = "pnlpppnlppnpplnpplpnpppnlppn".split("");

const DAY_TONE = { p: "bg-primary/30", l: "bg-loss/30", n: "bg-muted" } as const;

function Bar({ className }: { className?: string }) {
  return <div className={cn("h-2 rounded-full bg-muted-foreground/25", className)} />;
}

function GhostCard({ className, children }: { className: string; children: ReactNode }) {
  return (
    <div
      className={cn("absolute rounded-xl border bg-card/70 p-4 opacity-45 blur-[1px]", className)}
    >
      {children}
    </div>
  );
}

/**
 * The quiet scenery behind the login card: a soft green glow, a faint grid that fades toward the
 * edges, one equity curve, and (wide screens only) a few dim cards that hint at the app. No numbers;
 * the only motion is one slow green arrow that climbs the curve (skipped for "reduce motion"); every colour is a theme token, so it follows dark / light.
 */
export function LoginBackdrop() {
  const moving = useMotionAllowed();
  const glow = useRef<HTMLDivElement>(null);
  const arrow = useRef<SVGSVGElement>(null);

  // The glow and the arrow start together (and again when the tab comes back), so they stay in step.
  useEffect(() => {
    const glowEl = glow.current;
    if (!moving || !glowEl || typeof glowEl.animate !== "function") return;
    const run = glowEl.animate(GLOW_FRAMES, { duration: RUN_MS, iterations: Infinity });
    const restart = () => {
      const svg = arrow.current;
      if (svg && typeof svg.setCurrentTime === "function") svg.setCurrentTime(0);
      run.currentTime = 0;
    };
    const onVisible = () => {
      if (!document.hidden) restart();
    };
    restart();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      run.cancel();
    };
  }, [moving]);

  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 -z-10 overflow-hidden [container-type:size]"
    >
      {/* The soft light behind the card: a plain gradient (a big blur costs a lot on a phone). */}
      <div
        className="absolute top-1/2 left-1/2 size-[56rem] max-w-[196vw] -translate-x-1/2 -translate-y-1/2 rounded-full"
        style={{
          backgroundImage:
            "radial-gradient(closest-side, color-mix(in oklab, var(--foreground) 4%, transparent) 0%, color-mix(in oklab, var(--foreground) 4%, transparent) 42%, color-mix(in oklab, var(--foreground) 2%, transparent) 71%, transparent 100%)",
        }}
      />

      <div
        className="absolute inset-0"
        style={{
          backgroundImage:
            "linear-gradient(to right, color-mix(in oklab, var(--border) 70%, transparent) 1px, transparent 1px), linear-gradient(to bottom, color-mix(in oklab, var(--border) 70%, transparent) 1px, transparent 1px)",
          backgroundSize: "48px 48px",
          ...masked(FADE_RADIAL),
        }}
      />

      {moving && (
        <div
          ref={glow}
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-[50%]"
          style={{
            // The old ellipse (660 x 580 in the 1200 x 600 box) at the same scale as the curve.
            width: "calc(max(100cqw / 1200, 100cqh / 600) * 660)",
            height: "calc(max(100cqw / 1200, 100cqh / 600) * 580)",
            opacity: 0,
            backgroundImage:
              "radial-gradient(closest-side, var(--primary), color-mix(in oklab, var(--primary) 0%, transparent))",
          }}
        />
      )}

      <div className="absolute inset-0" style={masked(FADE_X)}>
        <svg
          viewBox="0 0 1200 600"
          preserveAspectRatio="xMidYMid slice"
          className="absolute inset-0 size-full"
        >
          <defs>
            <linearGradient id="login-curve-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" style={{ stopColor: "var(--foreground)", stopOpacity: 0.06 }} />
              <stop offset="1" style={{ stopColor: "var(--foreground)", stopOpacity: 0 }} />
            </linearGradient>
          </defs>
          <path d={`${CURVE} L1200 600 L0 600 Z`} fill="url(#login-curve-fill)" />
          <path
            d={CURVE}
            fill="none"
            strokeWidth={2}
            strokeLinejoin="round"
            strokeLinecap="round"
            vectorEffect="non-scaling-stroke"
            className="stroke-foreground/20"
          />
        </svg>
      </div>

      {/* The moving part is its own layer, so only this small piece is redrawn while it runs. */}
      {moving && (
        <div className="absolute inset-0" style={{ ...masked(FADE_X), transform: "translateZ(0)" }}>
          <svg
            ref={arrow}
            viewBox="0 0 1200 600"
            preserveAspectRatio="xMidYMid slice"
            className="absolute inset-0 size-full"
          >
            <defs>
              <radialGradient id="login-arrow-glow">
                <stop offset="0" style={{ stopColor: "var(--primary)", stopOpacity: 0.55 }} />
                <stop offset="1" style={{ stopColor: "var(--primary)", stopOpacity: 0 }} />
              </radialGradient>
            </defs>
            <RunningArrow />
          </svg>
        </div>
      )}

      <div className="hidden xl:block">
        <GhostCard className="top-[12%] left-[7%] w-56 -rotate-3">
          <Bar className="w-16" />
          <div className="mt-3 h-6 w-28 rounded-md bg-foreground/15" />
          <div className="mt-4 h-1.5 rounded-full bg-muted">
            <div className="h-full w-3/5 rounded-full bg-foreground/30" />
          </div>
        </GhostCard>

        <GhostCard className="top-[9%] right-[7%] w-60 rotate-2">
          <Bar className="mb-3 w-24" />
          <div className="grid grid-cols-7 gap-1.5">
            {CALENDAR_DAYS.map((day, i) => (
              <div
                key={i}
                className={cn(
                  "aspect-square rounded-[4px]",
                  DAY_TONE[day as keyof typeof DAY_TONE],
                )}
              />
            ))}
          </div>
        </GhostCard>

        <GhostCard className="bottom-[10%] left-[8%] grid w-64 gap-3 rotate-2">
          {(["p", "l", "p"] as const).map((tone, i) => (
            <div key={i} className="flex items-center gap-3">
              <div className="h-5 w-9 rounded-md bg-muted" />
              <Bar className="flex-1" />
              <div className={cn("h-3 w-12 rounded-full", DAY_TONE[tone])} />
            </div>
          ))}
        </GhostCard>

        <GhostCard className="right-[8%] bottom-[12%] w-52 -rotate-2">
          <div className="flex items-center gap-4">
            <svg viewBox="0 0 36 36" className="size-16 -rotate-90">
              <circle cx="18" cy="18" r="15" fill="none" strokeWidth="4" className="stroke-muted" />
              <circle
                cx="18"
                cy="18"
                r="15"
                fill="none"
                strokeWidth="4"
                strokeLinecap="round"
                strokeDasharray="61 94"
                className="stroke-foreground/25"
              />
            </svg>
            <div className="grid flex-1 gap-2">
              <Bar className="w-full" />
              <Bar className="w-3/4" />
              <Bar className="w-1/2" />
            </div>
          </div>
        </GhostCard>
      </div>

      <div
        className="absolute inset-0"
        style={{
          backgroundImage:
            "radial-gradient(ellipse at center, transparent 45%, color-mix(in oklab, var(--background) 75%, transparent) 100%)",
        }}
      />
    </div>
  );
}
