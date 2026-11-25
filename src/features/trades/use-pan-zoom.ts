import { useCallback, useEffect, useRef, useState, type PointerEvent } from "react";
import { FIT, panBy, zoomAt } from "@/lib/pan-zoom";

const WHEEL_SPEED = 0.0015;
const BUTTON_STEP = 1.5;
const DOUBLE_CLICK_ZOOM = 2.5;

type Point = { x: number; y: number };
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

/**
 * Zoom and pan for a picture shown in a fixed window (`stage`): scroll wheel zooms toward the
 * mouse, drag moves, double-click zooms in / back, two fingers pinch, `zoom` is for buttons.
 */
export function usePanZoom() {
  const stage = useRef<HTMLDivElement>(null);
  const [view, setView] = useState(FIT);
  const pointers = useRef(new Map<number, Point>());

  /** The window's size, and where a screen point is inside it. */
  const frame = useCallback(() => {
    const r = stage.current?.getBoundingClientRect();
    return { w: r?.width ?? 0, h: r?.height ?? 0, left: r?.left ?? 0, top: r?.top ?? 0 };
  }, []);

  /** Zoom by `factor` around a screen point (the window's middle when none is given). */
  const zoom = useCallback(
    (factor: number, clientX?: number, clientY?: number) => {
      const { w, h, left, top } = frame();
      const px = clientX === undefined ? w / 2 : clientX - left;
      const py = clientY === undefined ? h / 2 : clientY - top;
      setView((v) => zoomAt(v, factor, px, py, w, h));
    },
    [frame],
  );

  // React's wheel handler can't stop the page from scrolling, so this one is added by hand.
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      zoom(Math.exp(-e.deltaY * WHEEL_SPEED), e.clientX, e.clientY);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [zoom]);

  const handlers = {
    onPointerDown(e: PointerEvent) {
      e.currentTarget.setPointerCapture?.(e.pointerId);
      pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    },
    onPointerMove(e: PointerEvent) {
      const before = pointers.current.get(e.pointerId);
      if (!before) return;
      const now = { x: e.clientX, y: e.clientY };
      const others = [...pointers.current.entries()].filter(([id]) => id !== e.pointerId);
      const other = others[0]?.[1];
      pointers.current.set(e.pointerId, now);
      if (other) {
        // Two fingers: the change in their distance is the zoom, around their middle.
        const ratio = distance(now, other) / (distance(before, other) || 1);
        zoom(ratio, (now.x + other.x) / 2, (now.y + other.y) / 2);
        return;
      }
      const { w, h } = frame();
      setView((v) => panBy(v, now.x - before.x, now.y - before.y, w, h));
    },
    onPointerUp(e: PointerEvent) {
      pointers.current.delete(e.pointerId);
    },
    onPointerCancel(e: PointerEvent) {
      pointers.current.delete(e.pointerId);
    },
    onDoubleClick(e: React.MouseEvent) {
      const { w, h, left, top } = frame();
      setView((v) =>
        v.scale > 1 ? FIT : zoomAt(v, DOUBLE_CLICK_ZOOM, e.clientX - left, e.clientY - top, w, h),
      );
    },
  };

  return {
    stage,
    view,
    handlers,
    zoomIn: () => zoom(BUTTON_STEP),
    zoomOut: () => zoom(1 / BUTTON_STEP),
    reset: () => setView(FIT),
  };
}
