import { Settings2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { FormSection } from "@/components/common/form-section";
import { ModalBody, ModalFooter } from "@/components/common/modal-parts";
import { ModalShell } from "@/components/common/modal-shell";
import { DeleteAction, RowActions } from "@/components/common/row-actions";
import { Button } from "@/components/ui/button";
import { BUILT_IN_PRESETS } from "@/lib/life-presets";
import type { Life } from "@/providers/use-life";
import type { ChallengePreset } from "@/types/life";

/** The saved presets, which can be deleted, and the built-in templates, which can't. */
export function ManagePresetsDialog({
  life,
  open,
  onOpenChange,
}: {
  life: Life;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [removing, setRemoving] = useState<ChallengePreset | null>(null);
  return (
    <>
      <ModalShell
        open={open}
        onOpenChange={onOpenChange}
        size="sm"
        icon={Settings2}
        title="Manage presets"
        description="Delete the presets you saved. Built-in templates stay."
      >
        <ModalBody className="grid content-start gap-4">
          <FormSection title="Your presets">
            {life.state.presets.length === 0 && (
              <p className="text-sm text-muted-foreground">No saved presets yet.</p>
            )}
            {life.state.presets.map((p) => (
              <div key={p.id} className="group/actions flex items-center gap-2 text-sm">
                <span className="min-w-0 flex-1 truncate">{p.name}</span>
                <span className="num text-xs text-muted-foreground">
                  {p.config.durationDays} days
                </span>
                <RowActions>
                  <DeleteAction label={`Delete preset ${p.name}`} onClick={() => setRemoving(p)} />
                </RowActions>
              </div>
            ))}
          </FormSection>
          <FormSection title="Built-in templates">
            {BUILT_IN_PRESETS.map((t) => (
              <div key={t.id} className="flex items-center gap-2 text-sm text-muted-foreground">
                <span className="min-w-0 flex-1 truncate">{t.name}</span>
                <span className="num text-xs">{t.durationDays} days</span>
              </div>
            ))}
          </FormSection>
        </ModalBody>
        <ModalFooter>
          <Button type="button" onClick={() => onOpenChange(false)}>
            Done
          </Button>
        </ModalFooter>
      </ModalShell>
      <ConfirmDialog
        open={removing !== null}
        onOpenChange={(o) => !o && setRemoving(null)}
        title={`Delete “${removing?.name ?? ""}”?`}
        description="The preset is removed. A challenge already started from it is not affected."
        onConfirm={() => {
          if (removing) life.deletePreset(removing.id);
          toast.success("Preset deleted");
          setRemoving(null);
        }}
      />
    </>
  );
}
