export interface ShotLayout {
  cols: number;
  rows: number;
  /** With three pictures the first one is wide, on top of the other two. */
  hero: boolean;
}

/**
 * How a timeframe card divides its picture area among `count` pictures, so the area keeps the same
 * size whatever the count: one picture fills it, two share it, and so on.
 */
export function shotLayout(count: number): ShotLayout {
  if (count <= 1) return { cols: 1, rows: 1, hero: false };
  if (count === 2) return { cols: 2, rows: 1, hero: false };
  if (count === 3) return { cols: 2, rows: 2, hero: true };
  if (count === 4) return { cols: 2, rows: 2, hero: false };
  const cols = count <= 9 ? 3 : 4;
  return { cols, rows: Math.ceil(count / cols), hero: false };
}

/** The picture area's width ÷ height: 16:9, taller only when there are many rows to fit. */
export const areaAspect = (rows: number) => (rows <= 3 ? 16 / 9 : 16 / (3 * rows));
