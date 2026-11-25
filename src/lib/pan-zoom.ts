/** How a picture is shown in the viewer: zoom (1 = fits the window) and where it is moved to. */
export interface View {
  scale: number;
  x: number;
  y: number;
}

export const MIN_SCALE = 1;
export const MAX_SCALE = 8;
export const FIT: View = { scale: 1, x: 0, y: 0 };

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

/** Keeps the picture covering the window: no empty edges, and no zoom outside the limits. */
export function clampView(view: View, width: number, height: number): View {
  const scale = clamp(view.scale, MIN_SCALE, MAX_SCALE);
  return {
    scale,
    x: clamp(view.x, width * (1 - scale), 0),
    y: clamp(view.y, height * (1 - scale), 0),
  };
}

/** Zooms by `factor` so that the spot under (px, py) stays under the pointer. */
export function zoomAt(
  view: View,
  factor: number,
  px: number,
  py: number,
  width: number,
  height: number,
): View {
  const scale = clamp(view.scale * factor, MIN_SCALE, MAX_SCALE);
  const k = scale / view.scale;
  return clampView({ scale, x: px - (px - view.x) * k, y: py - (py - view.y) * k }, width, height);
}

/** Moves the picture by (dx, dy) pixels. */
export const panBy = (view: View, dx: number, dy: number, width: number, height: number): View =>
  clampView({ ...view, x: view.x + dx, y: view.y + dy }, width, height);
