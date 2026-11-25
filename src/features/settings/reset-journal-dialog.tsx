import { useState } from "react";
import { Trash2, TriangleAlert } from "lucide-react";
import { FormSection } from "@/components/common/form-section";
import { ModalForm } from "@/components/common/modal-parts";
import { ModalShell } from "@/components/common/modal-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

/** What has to be typed before the red button works. */
export const RESET_PHRASE = "DELETE EVERYTHING";

/** One number in the "will be erased" box. */
function Count({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-lg bg-loss/10 px-3 py-2">
      <dt className="text-[11px] text-muted-foreground">{label}</dt>
      <dd className="num text-xl font-semibold text-loss">{value}</dd>
    </div>
  );
}

/** The content. Its own component, so the box is empty every time the dialog opens. */
function ResetForm({
  accountCount,
  tradeCount,
  busy,
  progress,
  onCancel,
  onConfirm,
}: {
  accountCount: number;
  tradeCount: number;
  busy: boolean;
  progress: string | null;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const [typed, setTyped] = useState("");
  const matches = typed.trim().toUpperCase() === RESET_PHRASE;

  return (
    <ModalForm
      onSubmit={(e) => {
        e.preventDefault();
        if (matches && !busy) onConfirm();
      }}
      footer={
        <>
          <Button type="button" variant="ghost" disabled={busy} onClick={onCancel}>
            Cancel
          </Button>
          <Button type="submit" variant="destructive" disabled={!matches || busy}>
            <Trash2 className="size-4" />
            {busy ? (progress ?? "Erasing…") : "Erase everything"}
          </Button>
        </>
      }
    >
      <FormSection title="Will be erased">
        <dl className="grid grid-cols-2 gap-2">
          <Count label="Accounts" value={accountCount} />
          <Count label="Trades" value={tradeCount} />
        </dl>
        <p className="text-xs text-muted-foreground">
          <span className="font-semibold text-loss">Also erased:</span> pictures, tags, playbook,
          Life Discipline, notices, wiki, notebook.
        </p>
        <p className="text-xs text-muted-foreground">
          <span className="font-semibold text-foreground">Kept:</span> your profile and settings.
        </p>
      </FormSection>
      <FormSection title={`Type ${RESET_PHRASE} to confirm`} htmlFor="reset-confirm">
        <Input
          id="reset-confirm"
          name="confirm"
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          placeholder={RESET_PHRASE}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          disabled={busy}
          className="num"
        />
      </FormSection>
    </ModalForm>
  );
}

/**
 * The last question before the whole journal is erased: the person has to type a phrase, so it
 * can't happen by a stray click. It only collects the answer; the parent does the backup and the
 * erasing and keeps this open (with `busy`) while it works.
 */
export function ResetJournalDialog({
  open,
  onOpenChange,
  accountCount,
  tradeCount,
  busy,
  progress,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  accountCount: number;
  tradeCount: number;
  busy: boolean;
  progress: string | null;
  onConfirm: () => void;
}) {
  return (
    <ModalShell
      open={open}
      // Closing is blocked while it works, so a half-done reset is never hidden from view.
      onOpenChange={(next) => {
        if (!busy) onOpenChange(next);
      }}
      size="sm"
      icon={TriangleAlert}
      tone="loss"
      title="Erase the whole journal?"
      description="A backup downloads first. This can't be undone."
    >
      <ResetForm
        accountCount={accountCount}
        tradeCount={tradeCount}
        busy={busy}
        progress={progress}
        onCancel={() => onOpenChange(false)}
        onConfirm={onConfirm}
      />
    </ModalShell>
  );
}
