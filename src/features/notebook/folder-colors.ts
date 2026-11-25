import type { JournalColor } from "@/types/trading";

/** The text colour of a folder icon for each journal colour (written out in full so Tailwind finds them). */
export const FOLDER_TEXT: Record<JournalColor, string> = {
  none: "text-muted-foreground",
  green: "text-profit",
  red: "text-loss",
  amber: "text-chart-3",
  blue: "text-chart-2",
  purple: "text-tag-purple",
  pink: "text-tag-pink",
  slate: "text-chart-5",
};
