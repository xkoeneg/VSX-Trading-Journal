const NS = "http://www.w3.org/2000/svg";

/** The drawing is 240 × 420 units. The hand points up; its forearm runs off the bottom edge. */
export const HAND_VIEW = { width: 240, height: 420 } as const;

/** The tip of the middle finger, in drawing units: where the theme change starts from. */
export const HAND_TIP = { x: 116, y: 90 } as const;

type Point = readonly [number, number];

/** A line of bones: `widths[i]` is the thickness of the bone between `points[i]` and `points[i + 1]`. */
interface Chain {
  points: readonly Point[];
  widths: readonly number[];
}

/** Drawn from the wrist outward, so each bone's outline crosses the end of the one before it. */
const CHAINS: readonly Chain[] = [
  // forearm: radius and ulna
  {
    points: [
      [106, 420],
      [110, 308],
    ],
    widths: [12],
  },
  {
    points: [
      [134, 420],
      [130, 310],
    ],
    widths: [11],
  },
  // wrist (carpals)
  {
    points: [
      [104, 296],
      [120, 292],
      [136, 296],
    ],
    widths: [14, 14],
  },
  // thumb
  {
    points: [
      [98, 298],
      [60, 256],
      [40, 218],
      [30, 190],
    ],
    widths: [10, 8, 7],
  },
  // index
  {
    points: [
      [104, 284],
      [88, 204],
      [82, 162],
      [79, 132],
      [77, 110],
    ],
    widths: [9, 8, 7, 6],
  },
  // middle
  {
    points: [
      [118, 282],
      [116, 196],
      [116, 150],
      [116, 116],
      [HAND_TIP.x, HAND_TIP.y],
    ],
    widths: [9, 8, 7, 6],
  },
  // ring
  {
    points: [
      [134, 284],
      [146, 204],
      [150, 162],
      [153, 132],
      [155, 110],
    ],
    widths: [9, 8, 7, 6],
  },
  // pinky
  {
    points: [
      [144, 292],
      [168, 226],
      [176, 194],
      [180, 172],
      [182, 154],
    ],
    widths: [8, 7, 6, 5],
  },
];

function node<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attrs: Record<string, string | number>,
  style: Partial<CSSStyleDeclaration> = {},
): SVGElementTagNameMap[K] {
  const el = document.createElementNS(NS, tag);
  for (const [name, value] of Object.entries(attrs)) el.setAttribute(name, String(value));
  Object.assign(el.style, style);
  return el;
}

/** One bone: a thick round line with a knob at each end, outlined first and then filled. */
function bone(a: Point, b: Point, width: number): SVGGElement {
  const knob = width * 0.62;
  const g = node("g", {});
  for (const [thickness, radius, color] of [
    [width + 4, knob + 2, "var(--background)"],
    [width, knob, "var(--foreground)"],
  ] as const) {
    g.append(
      node(
        "line",
        {
          x1: a[0],
          y1: a[1],
          x2: b[0],
          y2: b[1],
          "stroke-width": thickness,
          "stroke-linecap": "round",
        },
        { stroke: color },
      ),
      node("circle", { cx: a[0], cy: a[1], r: radius }, { fill: color }),
      node("circle", { cx: b[0], cy: b[1], r: radius }, { fill: color }),
    );
  }
  return g;
}

/**
 * A skeleton hand as an inline SVG, pointing up. Its colours are theme tokens (bone = the text
 * colour, outline = the page colour), so it flips with the theme while it is on screen. The caller
 * places and animates it; it is sized by its height.
 */
export function buildBoneHand(): SVGSVGElement {
  const svg = node(
    "svg",
    {
      viewBox: `0 0 ${HAND_VIEW.width} ${HAND_VIEW.height}`,
      "aria-hidden": "true",
      focusable: "false",
    },
    {
      position: "absolute",
      left: "50%",
      bottom: "0",
      height: "min(78dvh, 560px)",
      aspectRatio: `${HAND_VIEW.width} / ${HAND_VIEW.height}`,
      overflow: "visible",
      transformOrigin: "50% 100%",
      willChange: "transform",
      filter: "drop-shadow(0 0 16px color-mix(in oklab, var(--primary) 55%, transparent))",
    },
  );
  for (const { points, widths } of CHAINS) {
    points.forEach((from, i) => {
      const to = points[i + 1];
      const width = widths[i];
      if (to !== undefined && width !== undefined) svg.append(bone(from, to, width));
    });
  }
  return svg;
}
