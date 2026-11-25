import { Compass, Library, Star, Timer } from "lucide-react";
import type { ReactNode } from "react";
import { EmptyPicture } from "@/components/common/empty-picture";
import { FormSection } from "@/components/common/form-section";
import { HeaderAction, HeaderDelete, HeaderEdit } from "@/components/common/header-actions";
import { ModalBody } from "@/components/common/modal-parts";
import { PreviewShell } from "@/components/common/preview-shell";
import { usePreviewMode } from "@/features/trades/use-preview-mode";
import { TagChip } from "@/components/common/tag-chip";
import { NoticeGallery } from "@/features/notices/notice-gallery";
import { WikiCriteria } from "@/features/wiki/wiki-criteria";
import { categoryColor, relatedEntries, summaryLine } from "@/lib/wiki";
import { cn } from "@/lib/utils";
import type { WikiEntry } from "@/types/wiki";

const Tile = ({ icon, label, value }: { icon: ReactNode; label: string; value: string }) => (
  <div className="surface-inset flex items-center gap-3 p-3">
    <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-secondary text-muted-foreground">
      {icon}
    </span>
    <div className="min-w-0">
      <p className="text-[11px] text-muted-foreground">{label}</p>
      <p className={cn("num truncate text-sm", value === "" && "text-muted-foreground")}>
        {value || "Not set"}
      </p>
    </div>
  </div>
);

function Body({
  entry,
  all,
  checked,
  onToggleRule,
  onResetRules,
  onSelect,
}: {
  entry: WikiEntry;
  all: readonly WikiEntry[];
  checked: number[];
  onToggleRule: (index: number) => void;
  onResetRules: () => void;
  onSelect: (id: string) => void;
}) {
  const related = relatedEntries(entry, all);
  return (
    <ModalBody className="grid content-start gap-4">
      <FormSection title="Diagrams">
        {entry.images.length === 0 ? (
          <EmptyPicture />
        ) : (
          <NoticeGallery paths={entry.images} alt="Diagram" />
        )}
      </FormSection>

      {(entry.bestSession !== "" || entry.timeframe !== "") && (
        <FormSection title="Best conditions">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Tile icon={<Compass className="size-4" />} label="Session" value={entry.bestSession} />
            <Tile icon={<Timer className="size-4" />} label="Timeframe" value={entry.timeframe} />
          </div>
        </FormSection>
      )}

      <FormSection title="Definition">
        {entry.content !== "" ? (
          <p className="text-sm whitespace-pre-wrap text-muted-foreground">{entry.content}</p>
        ) : (
          <p className="text-sm text-muted-foreground">No definition yet.</p>
        )}
      </FormSection>

      <FormSection title="Entry criteria">
        <WikiCriteria
          rules={entry.keyRules}
          checked={checked}
          onToggle={onToggleRule}
          onReset={onResetRules}
        />
      </FormSection>

      {entry.contextNotes !== "" && (
        <FormSection title="Context notes">
          <p className="text-sm whitespace-pre-wrap text-muted-foreground">{entry.contextNotes}</p>
        </FormSection>
      )}

      {related.length > 0 && (
        <FormSection title="Related concepts">
          <div className="flex flex-wrap gap-1.5">
            {related.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => onSelect(r.id)}
                className="rounded-md transition-opacity hover:opacity-80"
              >
                <TagChip label={r.title} color={categoryColor(r.category)} />
              </button>
            ))}
          </div>
        </FormSection>
      )}
    </ModalBody>
  );
}

/**
 * A concept to read, built like the notice and strategy views: size xl, the diagrams first, then
 * the best conditions, the definition, the entry criteria as a live checklist, context notes and
 * the related concepts (links count from both sides; click one to jump to it). The header has the
 * pin star, Edit and Delete (icon buttons, same as the trade preview).
 */
export function WikiViewDialog({
  entry,
  all,
  code,
  checked,
  onToggleRule,
  onResetRules,
  onSelect,
  onOpenChange,
  onEdit,
  onDelete,
  onTogglePin,
}: {
  entry: WikiEntry | null;
  all: readonly WikiEntry[];
  code: string | undefined;
  checked: number[];
  onToggleRule: (index: number) => void;
  onResetRules: () => void;
  onSelect: (id: string) => void;
  onOpenChange: (open: boolean) => void;
  onEdit: (entry: WikiEntry) => void;
  onDelete: (entry: WikiEntry) => void;
  onTogglePin: (entry: WikiEntry) => void;
}) {
  const [mode, setMode] = usePreviewMode();
  return (
    <PreviewShell
      mode={mode}
      onMode={setMode}
      open={entry !== null}
      onOpenChange={onOpenChange}
      size="xl"
      icon={Library}
      title={entry?.title ?? "Concept"}
      description={(entry && summaryLine(entry.content, 140)) || "Diagrams, criteria and notes."}
      badges={
        entry && (
          <>
            {code && <span className="num text-xs text-muted-foreground">{code}</span>}
            <TagChip label={entry.category} color={categoryColor(entry.category)} />
          </>
        )
      }
      actions={
        entry && (
          <>
            <HeaderAction
              icon={Star}
              label={entry.pinned ? "Unpin concept" : "Pin concept"}
              title={entry.pinned ? "Unpin" : "Pin to the top"}
              pressed={entry.pinned}
              iconClassName={entry.pinned ? "fill-chart-3 text-chart-3" : undefined}
              onClick={() => onTogglePin(entry)}
            />
            <HeaderEdit label="Edit concept" onClick={() => onEdit(entry)} />
            <HeaderDelete label="Delete concept" onClick={() => onDelete(entry)} />
          </>
        )
      }
    >
      {entry && (
        <Body
          key={entry.id}
          entry={entry}
          all={all}
          checked={checked}
          onToggleRule={onToggleRule}
          onResetRules={onResetRules}
          onSelect={onSelect}
        />
      )}
    </PreviewShell>
  );
}
