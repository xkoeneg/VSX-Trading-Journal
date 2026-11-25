import { useLayoutEffect, useRef, type ReactNode } from "react";
import { cn } from "@/lib/utils";

const SPEED = 40; // px per second while it moves
const MIN_MS = 4000;

/**
 * One line of text that fits its box. When it is too long it slides left to show the rest, waits,
 * and slides back, over and over. When it fits, nothing moves. With "reduce motion" on it stays
 * still and ends in "…" like `truncate`. Give the box its width (a parent with `min-w-0`).
 */
export function MarqueeText({ children, className }: { children: ReactNode; className?: string }) {
  const boxRef = useRef<HTMLSpanElement>(null);
  const textRef = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const box = boxRef.current;
    const text = textRef.current;
    if (!box || !text) return;
    const reduce =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    text.style.display = reduce ? "inline" : "inline-block";
    box.style.textOverflow = reduce ? "ellipsis" : "clip";

    let animation: Animation | undefined;
    function measure() {
      animation?.cancel();
      animation = undefined;
      if (!box || !text || reduce || typeof text.animate !== "function") return;
      const distance = text.scrollWidth - box.clientWidth;
      if (distance <= 1) return;
      const total = Math.max(MIN_MS, ((distance / SPEED) * 1000) / 0.35);
      const away = `translateX(${-distance}px)`;
      animation = text.animate(
        [
          { transform: "translateX(0)", offset: 0 },
          { transform: "translateX(0)", offset: 0.15, easing: "ease-in-out" },
          { transform: away, offset: 0.5 },
          { transform: away, offset: 0.65, easing: "ease-in-out" },
          { transform: "translateX(0)", offset: 1 },
        ],
        { duration: total, iterations: Infinity },
      );
    }

    measure();
    if (typeof ResizeObserver === "undefined") return () => animation?.cancel();
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    observer.observe(text);
    return () => {
      observer.disconnect();
      animation?.cancel();
    };
  }, []);

  return (
    <span ref={boxRef} className={cn("block overflow-hidden whitespace-nowrap", className)}>
      <span ref={textRef} className="inline-block will-change-transform">
        {children}
      </span>
    </span>
  );
}
