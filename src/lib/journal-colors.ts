import type { JournalColor } from "@/types/trading";

interface ColorStyle {
  label: string;
  /** A solid dot (the swatch). */
  dot: string;
  /** A tinted chip: soft fill, matching text and border. */
  chip: string;
}

/** Theme-token classes for each choice colour, written out in full so Tailwind finds them. */
export const JOURNAL_COLOR_STYLES: Record<JournalColor, ColorStyle> = {
  none: {
    label: "No colour",
    dot: "bg-muted-foreground/40",
    chip: "border-transparent bg-secondary text-secondary-foreground",
  },
  green: { label: "Green", dot: "bg-profit", chip: "border-profit/30 bg-profit/15 text-profit" },
  red: { label: "Red", dot: "bg-loss", chip: "border-loss/30 bg-loss/15 text-loss" },
  amber: {
    label: "Amber",
    dot: "bg-chart-3",
    chip: "border-chart-3/30 bg-chart-3/15 text-chart-3",
  },
  blue: { label: "Blue", dot: "bg-chart-2", chip: "border-chart-2/30 bg-chart-2/15 text-chart-2" },
  purple: {
    label: "Purple",
    dot: "bg-tag-purple",
    chip: "border-tag-purple/30 bg-tag-purple/15 text-tag-purple",
  },
  pink: {
    label: "Pink",
    dot: "bg-tag-pink",
    chip: "border-tag-pink/30 bg-tag-pink/15 text-tag-pink",
  },
  slate: {
    label: "Slate",
    dot: "bg-chart-5",
    chip: "border-chart-5/30 bg-chart-5/15 text-chart-5",
  },
};
