import type { ModalTone } from "@/components/common/modal-header";
import type { DayStatus } from "@/types/life";

/** How each kind of day looks: its name, the tile, the pill and the colour of a modal about it. */
export const STATUS_INFO: Record<
  DayStatus,
  { label: string; tile: string; pill: string; dot: string; tone: ModalTone }
> = {
  complete: {
    label: "Complete",
    tile: "border-profit/40 bg-profit/15 text-profit",
    pill: "border-profit/30 bg-profit/10 text-profit",
    dot: "bg-profit",
    tone: "profit",
  },
  failed: {
    label: "Failed",
    tile: "border-loss/40 bg-loss/15 text-loss",
    pill: "border-loss/30 bg-loss/10 text-loss",
    dot: "bg-loss",
    tone: "loss",
  },
  grace: {
    label: "Re-checked",
    tile: "border-primary/40 bg-primary/15 text-primary",
    pill: "border-primary/30 bg-primary/10 text-primary",
    dot: "bg-primary",
    tone: "primary",
  },
  pending: {
    label: "In progress",
    tile: "border-chart-3/40 bg-chart-3/15 text-chart-3",
    pill: "border-chart-3/30 bg-chart-3/10 text-chart-3",
    dot: "bg-chart-3",
    tone: "warning",
  },
  upcoming: {
    label: "Upcoming",
    tile: "border bg-muted/40 text-muted-foreground",
    pill: "border bg-muted/40 text-muted-foreground",
    dot: "bg-muted-foreground/40",
    tone: "neutral",
  },
};
