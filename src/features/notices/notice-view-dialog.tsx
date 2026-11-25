import { Megaphone } from "lucide-react";
import type { ReactNode } from "react";
import { EmptyPicture } from "@/components/common/empty-picture";
import { FormSection } from "@/components/common/form-section";
import { HeaderDelete, HeaderEdit } from "@/components/common/header-actions";
import { ModalBody } from "@/components/common/modal-parts";
import { PreviewShell } from "@/components/common/preview-shell";
import { usePreviewMode } from "@/features/trades/use-preview-mode";
import { TagChip } from "@/components/common/tag-chip";
import { NoticeGallery } from "@/features/notices/notice-gallery";
import { NOTICE_META } from "@/lib/notices";
import type { JournalColor } from "@/types/trading";
import type { MarketNotice } from "@/types/notices";

const Note = ({ children }: { children: ReactNode }) => (
  <p className="text-sm whitespace-pre-wrap text-muted-foreground">{children}</p>
);

/** One headline (medium) over its full note, or nothing when both are empty. */
function Block({ title, headline, details }: { title: string; headline: string; details: string }) {
  if (headline === "" && details === "") return null;
  return (
    <FormSection title={title}>
      {headline !== "" && <p className="font-medium">{headline}</p>}
      {details !== "" && <Note>{details}</Note>}
    </FormSection>
  );
}

function Body({ notice }: { notice: MarketNotice }) {
  const trap = notice.type === "mistake";
  return (
    <ModalBody className="grid content-start gap-4">
      <FormSection title="Charts">
        {notice.images.length === 0 ? (
          <EmptyPicture />
        ) : (
          <NoticeGallery paths={notice.images} alt="Chart" />
        )}
      </FormSection>
      {trap ? (
        <>
          <Block title="What happened" headline={notice.headline} details={notice.details} />
          {notice.consequence !== "" && (
            <FormSection title="Consequence">
              <Note>{notice.consequence}</Note>
            </FormSection>
          )}
          <Block title="Prevention" headline={notice.fixHeadline} details={notice.fixDetails} />
        </>
      ) : (
        <Block title="Key takeaway" headline={notice.headline} details={notice.details} />
      )}
      {notice.parts.length > 0 && (
        <FormSection title="Breakdown">
          <ol className="grid divide-y">
            {notice.parts.map((part, i) => (
              <li key={part.id} className="flex gap-3 py-3 first:pt-0 last:pb-0">
                <span className="num grid size-6 shrink-0 place-items-center rounded-md border border-primary/30 bg-primary/10 text-xs font-medium text-primary">
                  {i + 1}
                </span>
                <div className="grid min-w-0 flex-1 gap-2">
                  <p className="font-medium">{part.title || `Part ${i + 1}`}</p>
                  {part.notes !== "" && <Note>{part.notes}</Note>}
                  <NoticeGallery paths={part.images} alt={`Part ${i + 1}`} />
                </div>
              </li>
            ))}
          </ol>
        </FormSection>
      )}
    </ModalBody>
  );
}

/**
 * A notice to read, built like the playbook's strategy view: its chart pictures (arrows and a click
 * for full size) and its breakdown in order. The header has Edit and Delete as icon buttons (same as the trade preview).
 */
export function NoticeViewDialog({
  notice,
  tagColor,
  onOpenChange,
  onEdit,
  onDelete,
}: {
  notice: MarketNotice | null;
  tagColor: (name: string) => JournalColor;
  onOpenChange: (open: boolean) => void;
  onEdit: (notice: MarketNotice) => void;
  onDelete: (notice: MarketNotice) => void;
}) {
  const [mode, setMode] = usePreviewMode();
  return (
    <PreviewShell
      mode={mode}
      onMode={setMode}
      open={notice !== null}
      onOpenChange={onOpenChange}
      size="xl"
      icon={Megaphone}
      title={notice?.title ?? "Notice"}
      description={notice?.headline || (notice ? NOTICE_META[notice.type].label : "Notice")}
      badges={
        notice && (
          <>
            <TagChip
              label={notice.type === "mistake" ? "Trap" : "Insight"}
              color={notice.type === "mistake" ? "red" : "green"}
            />
            {notice.session && <TagChip label={notice.session} color="blue" />}
            {notice.asset && <TagChip label={notice.asset} />}
            {notice.tags.map((t) => (
              <TagChip key={t} label={t} color={tagColor(t)} />
            ))}
          </>
        )
      }
      actions={
        notice && (
          <>
            <HeaderEdit label="Edit notice" onClick={() => onEdit(notice)} />
            <HeaderDelete label="Delete notice" onClick={() => onDelete(notice)} />
          </>
        )
      }
    >
      {notice && <Body key={notice.id} notice={notice} />}
    </PreviewShell>
  );
}
