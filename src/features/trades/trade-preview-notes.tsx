import { Lightbulb, TriangleAlert } from "lucide-react";
import type { ReactNode } from "react";
import { TagChip } from "@/components/common/tag-chip";
import { userNotes } from "@/lib/mt-import";
import { useJournalColors } from "@/providers/use-journal-colors";
import type { JournalColor, JournalKind, Trade } from "@/types/trading";

function Chips({
  label,
  items,
  colorOf,
}: {
  label: string;
  items: string[];
  colorOf: (name: string) => JournalColor;
}) {
  if (items.length === 0) return null;
  return (
    <div className="space-y-1.5">
      <p className="text-xs text-muted-foreground">{label}</p>
      <div className="flex flex-wrap gap-1.5">
        {items.map((item) => (
          <TagChip key={item} label={item} color={colorOf(item)} />
        ))}
      </div>
    </div>
  );
}

function Box({
  title,
  icon,
  tone,
  text,
}: {
  title: string;
  icon: ReactNode;
  tone: string;
  text: string | null;
}) {
  return (
    <div className="surface-inset space-y-2 p-4">
      <p className={`flex items-center gap-2 text-sm font-medium ${tone}`}>
        {icon} {title}
      </p>
      <p className="text-sm whitespace-pre-wrap">
        {text ?? <span className="text-muted-foreground">Nothing written.</span>}
      </p>
    </div>
  );
}

/** Setups, confluences and mistakes as coloured chips, plus any tags. */
export function TradeChips({ t }: { t: Trade }) {
  const color = useJournalColors();
  const of = (kind: JournalKind) => (name: string) => color(kind, name);
  return (
    <>
      <Chips label="Setups" items={t.setups} colorOf={of("setup")} />
      <Chips label="Confluences" items={t.confluences} colorOf={of("confluence")} />
      <Chips label="Mistakes made" items={t.mistakes} colorOf={of("mistake")} />
      <Chips label="Tags" items={t.tags} colorOf={() => "none"} />
    </>
  );
}

/** Trade notes, then the two post-trade boxes side by side (stacked when narrow). */
export function TradeReflection({ t }: { t: Trade }) {
  const notes = userNotes(t.notes);
  return (
    <>
      {notes !== null && (
        <div className="surface-inset space-y-1 p-4">
          <p className="text-xs text-muted-foreground">Notes</p>
          <p className="text-sm whitespace-pre-wrap">{notes}</p>
        </div>
      )}
      <div className="space-y-2">
        <p className="text-sm font-semibold">Post-trade performance notes</p>
        <div className="grid gap-2 @lg:grid-cols-2">
          <Box
            title="Mistakes analysis"
            icon={<TriangleAlert className="size-4" />}
            tone="text-loss"
            text={t.mistakesAnalysis}
          />
          <Box
            title="Lessons learned"
            icon={<Lightbulb className="size-4" />}
            tone="text-profit"
            text={t.lessons}
          />
        </div>
      </div>
    </>
  );
}
