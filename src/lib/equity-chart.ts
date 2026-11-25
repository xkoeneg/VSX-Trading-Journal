/**
 * Where `at` sits inside a box that runs from `top` down to `bottom`, as a gradient offset:
 * 0 = the top edge, 1 = the bottom edge (clamped). Used to split a gradient exactly at a line.
 * A flat box (top === bottom) is all one side: 1 (everything above the line) or 0 (below).
 */
export function splitOffset(top: number, bottom: number, at: number): number {
  if (top <= bottom) return top >= at ? 1 : 0;
  return Math.min(1, Math.max(0, (top - at) / (top - bottom)));
}
