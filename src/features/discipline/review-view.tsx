import { ShieldAlert, ShieldCheck } from "lucide-react";
import { FormSection } from "@/components/common/form-section";
import { TagChip } from "@/components/common/tag-chip";
import { formatTradeClock, formatTradeDate } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useJournalColors } from "@/providers/use-journal-colors";
import type { JournalKind, Trade } from "@/types/trading";

const VERDICT = {
  followed: {
    title: "Rules followed",
    line: "You stayed inside your rules on this trade.",
    Icon: ShieldCheck,
    cls: "border-profit/30 bg-profit/10 text-profit",
  },
  broken: {
    title: "Rules broken",
    line: "At least one rule was broken on this trade.",
    Icon: ShieldAlert,
    cls: "border-loss/30 bg-loss/10 text-loss",
  },
} as const;

function Chips({ kind, label, items }: { kind: JournalKind; label: string; items: string[] }) {
  const color = useJournalColors();
  return (
    <div className="grid gap-1.5">
      <p className="text-xs text-muted-foreground">{label}</p>
      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground">No {label.toLowerCase()} logged</p>
      ) : (
        <div className="flex flex-wrap gap-1.5">
          {items.map((item) => (
            <TagChip key={item} label={item} color={color(kind, item)} />
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * A finished review, read-only: the verdict first (and when it was reviewed), then the emotions and
 * mistakes as coloured chips and the written evaluation. Same three blocks as the editor,
 * so switching to Edit review changes the content but not the layout: it fills the pane's height, and the
 * evaluation box takes what is left, like the notes box of the editor.
 */
export function ReviewView({ trade }: { trade: Trade }) {
  const verdict = trade.rules === null ? null : VERDICT[trade.rules];
  return (
    <div className="flex flex-1 flex-col gap-4">
      <FormSection title="Rule adherence">
        {verdict === null ? (
          <p className="text-sm text-muted-foreground">Not reviewed yet</p>
        ) : (
          <div className={cn("flex items-center gap-3 rounded-lg border p-3", verdict.cls)}>
            <verdict.Icon className="size-6 shrink-0" />
            <div className="min-w-0">
              <p className="font-semibold">{verdict.title}</p>
              <p className="text-xs opacity-80">{verdict.line}</p>
            </div>
          </div>
        )}
        {trade.reviewedAt !== null && (
          <p className="num text-xs text-muted-foreground">
            Reviewed {formatTradeDate(trade.reviewedAt)} · {formatTradeClock(trade.reviewedAt)}
          </p>
        )}
      </FormSection>
      <FormSection title="Emotions & mistakes">
        <Chips kind="emotion" label="Emotions" items={trade.emotions} />
        <Chips kind="mistake" label="Mistakes" items={trade.mistakes} />
      </FormSection>
      <FormSection title="Performance evaluation" className="flex-1 content-start">
        {trade.lessons === null ? (
          <p className="text-sm text-muted-foreground">No performance notes logged yet.</p>
        ) : (
          <p className="text-sm whitespace-pre-wrap">{trade.lessons}</p>
        )}
      </FormSection>
    </div>
  );
}
