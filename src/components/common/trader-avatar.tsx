import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import type { AvatarId } from "@/types/profile";

export const AVATAR_LABELS: Record<AvatarId, string> = {
  hoodie: "Hoodie",
  suit: "Suit",
  headset: "Headset",
  cap: "Cap & shades",
  beanie: "Beanie",
  crown: "Crown",
};

const SKIN = "fill-muted-foreground";
const EYE = "fill-background";

/**
 * The one character every avatar shares (same head, face and shoulders). Only the colour of the
 * tile, the outfit and the accessories change, so the six look like one collection. Colours are
 * theme tokens, so it works in dark and light. `behind` is drawn under the body, `children` on top.
 */
function Figure({
  bg,
  outfit,
  behind,
  eyes,
  children,
}: {
  bg: string;
  outfit: string;
  behind?: ReactNode;
  eyes?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <>
      <rect width="64" height="64" className={bg} />
      {behind}
      <path d="M8 64c0-13 10-19 24-19s24 6 24 19z" className={outfit} />
      <rect x="27" y="38" width="10" height="9" rx="3" className={SKIN} />
      <ellipse cx="32" cy="27" rx="14" ry="15" className={SKIN} />
      {eyes ?? (
        <>
          <circle cx="26" cy="28" r="2" className={EYE} />
          <circle cx="38" cy="28" r="2" className={EYE} />
        </>
      )}
      <path
        d="M28 35q4 3 8 0"
        fill="none"
        strokeWidth="1.8"
        strokeLinecap="round"
        className="stroke-background"
      />
      {children}
    </>
  );
}

const FIGURES: Record<AvatarId, ReactNode> = {
  hoodie: (
    <Figure
      bg="fill-primary/15"
      outfit="fill-primary"
      behind={<ellipse cx="32" cy="28" rx="18" ry="19" className="fill-primary" />}
    >
      <path
        d="M28 47v8M36 47v8"
        fill="none"
        strokeWidth="1.8"
        strokeLinecap="round"
        className="stroke-background"
      />
    </Figure>
  ),
  suit: (
    <Figure bg="fill-chart-2/15" outfit="fill-chart-2">
      <path d="M25 46l7 9 7-9z" className="fill-foreground" />
      <path d="M30 49h4l1.5 11h-7z" className="fill-loss" />
      <path
        d="M18 26c-1-10 5-16 14-16s15 6 14 16c-3-6-8-8-14-8s-11 2-14 8z"
        className="fill-chart-5"
      />
    </Figure>
  ),
  headset: (
    <Figure bg="fill-tag-purple/15" outfit="fill-tag-purple">
      <path d="M17 27a15 15 0 0 1 30 0" fill="none" strokeWidth="3" className="stroke-tag-purple" />
      <rect x="13" y="25" width="6" height="11" rx="3" className="fill-tag-purple" />
      <rect x="45" y="25" width="6" height="11" rx="3" className="fill-tag-purple" />
      <path
        d="M16 34q0 9 10 9"
        fill="none"
        strokeWidth="1.8"
        strokeLinecap="round"
        className="stroke-tag-purple"
      />
      <circle cx="27" cy="43" r="2" className="fill-tag-purple" />
    </Figure>
  ),
  cap: (
    <Figure
      bg="fill-chart-3/15"
      outfit="fill-chart-3"
      eyes={
        <>
          <rect x="19" y="26" width="11" height="7" rx="3" className={EYE} />
          <rect x="34" y="26" width="11" height="7" rx="3" className={EYE} />
          <path d="M30 29h4" strokeWidth="1.8" className="stroke-background" />
        </>
      }
    >
      <path d="M18 24c0-9 6-14 14-14s14 5 14 14z" className="fill-chart-3" />
      <rect x="16" y="21" width="32" height="4" rx="2" className="fill-chart-3" />
    </Figure>
  ),
  beanie: (
    <Figure bg="fill-loss/15" outfit="fill-loss">
      <path d="M21 43q11 6 22 0v6q-11 6-22 0z" className="fill-chart-3" />
      <path d="M18 23c0-9 6-14 14-14s14 5 14 14z" className="fill-loss" />
      <rect x="16" y="20" width="32" height="6" rx="3" className="fill-loss" />
      <rect x="16" y="20" width="32" height="6" rx="3" className="fill-background/25" />
      <circle cx="32" cy="8" r="3.5" className="fill-foreground" />
    </Figure>
  ),
  crown: (
    <Figure bg="fill-tag-pink/15" outfit="fill-tag-pink">
      <path
        d="M24 46q8 7 16 0"
        fill="none"
        strokeWidth="2"
        strokeLinecap="round"
        className="stroke-background"
      />
      <path d="M20 20l3-10 5 6 4-8 4 8 5-6 3 10z" className="fill-chart-3" />
      <circle cx="32" cy="16" r="1.6" className="fill-background" />
    </Figure>
  ),
};

/** One of the six collection avatars. It fills its parent, so the parent sets the size and shape. */
export function TraderAvatar({ id, className }: { id: AvatarId; className?: string | undefined }) {
  return (
    <svg
      viewBox="0 0 64 64"
      role="img"
      aria-label={AVATAR_LABELS[id]}
      className={cn("block size-full", className)}
    >
      {FIGURES[id]}
    </svg>
  );
}
