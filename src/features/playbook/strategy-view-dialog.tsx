import { Target } from "lucide-react";
import { EmptyPicture } from "@/components/common/empty-picture";
import { FormSection } from "@/components/common/form-section";
import { HeaderDelete, HeaderEdit } from "@/components/common/header-actions";
import { ModalBody } from "@/components/common/modal-parts";
import { PreviewShell } from "@/components/common/preview-shell";
import { usePreviewMode } from "@/features/trades/use-preview-mode";
import { PictureView } from "@/features/playbook/picture-view";
import type { PlaybookStrategy } from "@/types/playbook";

function Body({ strategy }: { strategy: PlaybookStrategy }) {
  return (
    <ModalBody className="grid content-start gap-4">
      <FormSection title="Examples">
        {strategy.images.length === 0 ? (
          <EmptyPicture />
        ) : (
          <PictureView paths={strategy.images} alt="Example" />
        )}
        {strategy.exampleNotes !== null && strategy.exampleNotes !== "" && (
          <p className="text-sm whitespace-pre-wrap text-muted-foreground">
            {strategy.exampleNotes}
          </p>
        )}
      </FormSection>
      <FormSection title="Entry steps">
        {strategy.steps.length === 0 && (
          <p className="text-sm text-muted-foreground">No entry steps yet.</p>
        )}
        <ol className="grid divide-y">
          {strategy.steps.map((step, i) => (
            <li key={step.id} className="flex gap-3 py-3 first:pt-0 last:pb-0">
              <span className="num grid size-6 shrink-0 place-items-center rounded-md border border-primary/30 bg-primary/10 text-xs font-medium text-primary">
                {i + 1}
              </span>
              <div className="grid min-w-0 flex-1 gap-2">
                <p className="font-medium">{step.title || `Step ${i + 1}`}</p>
                {step.notes !== "" && (
                  <p className="text-sm whitespace-pre-wrap text-muted-foreground">{step.notes}</p>
                )}
                <PictureView paths={step.images} alt={`Step ${i + 1}`} />
              </div>
            </li>
          ))}
        </ol>
      </FormSection>
    </ModalBody>
  );
}

/**
 * A strategy to read: its example pictures (arrows and a click for full size) and its entry steps in
 * order. The header has Edit and Delete as icon buttons (same as the trade preview). The order of
 * strategies is changed by dragging the cards, not here.
 */
export function StrategyViewDialog({
  strategy,
  open,
  onOpenChange,
  onEdit,
  onRemove,
}: {
  strategy: PlaybookStrategy | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onEdit: () => void;
  onRemove: () => void;
}) {
  const [mode, setMode] = usePreviewMode();
  return (
    <PreviewShell
      mode={mode}
      onMode={setMode}
      open={open}
      onOpenChange={onOpenChange}
      size="xl"
      icon={Target}
      title={strategy?.title ?? "Strategy"}
      description={strategy?.summary || "Examples and entry steps."}
      actions={
        <>
          <HeaderEdit label="Edit strategy" onClick={onEdit} />
          <HeaderDelete label="Delete strategy" onClick={onRemove} />
        </>
      }
    >
      {strategy && <Body key={strategy.id} strategy={strategy} />}
    </PreviewShell>
  );
}
