import { BellRing, FileText, NotebookPen, PenLine, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import type { NotebookStats } from "@/lib/notebook";

function Tile({
  icon: Icon,
  label,
  value,
  note,
  tone,
}: {
  icon: LucideIcon;
  label: string;
  value: string;
  note?: string;
  tone?: "warn" | "loss";
}) {
  return (
    <div className="glass flex items-center gap-3 p-4">
      <span
        className={cn(
          "grid size-10 shrink-0 place-items-center rounded-xl",
          tone === "loss"
            ? "bg-loss/15 text-loss"
            : tone === "warn"
              ? "bg-chart-3/15 text-chart-3"
              : "bg-primary/10 text-primary",
        )}
      >
        <Icon className="size-5" />
      </span>
      <div className="min-w-0">
        <p className="num text-2xl leading-none font-semibold tracking-tight">{value}</p>
        <p className="mt-1.5 truncate text-xs text-muted-foreground">
          {label}
          {note && <span className={cn("ml-1.5", tone === "loss" && "text-loss")}>{note}</span>}
        </p>
      </div>
    </div>
  );
}

const compact = (n: number) =>
  n >= 10_000 ? `${(n / 1000).toFixed(n >= 100_000 ? 0 : 1)}k` : n.toLocaleString("en-US");

/** Four small numbers about the notebook: notes, this week, words written and reminders. */
export function NotebookStatsRow({ stats }: { stats: NotebookStats }) {
  const reminders = stats.upcoming + stats.overdue;
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <Tile icon={NotebookPen} label="Notes" value={compact(stats.notes)} />
      <Tile icon={PenLine} label="Edited this week" value={compact(stats.thisWeek)} />
      <Tile icon={FileText} label="Words written" value={compact(stats.words)} />
      <Tile
        icon={BellRing}
        label="Reminders"
        value={String(reminders)}
        {...(stats.overdue > 0
          ? { note: `${stats.overdue} overdue`, tone: "loss" as const }
          : reminders > 0
            ? { tone: "warn" as const }
            : {})}
      />
    </div>
  );
}
