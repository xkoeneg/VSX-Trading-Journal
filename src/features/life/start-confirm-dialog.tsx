import { TriangleAlert } from "lucide-react";
import { useState } from "react";
import { FormField } from "@/components/common/form-field";
import { ModalBody, ModalFooter } from "@/components/common/modal-parts";
import { ModalShell } from "@/components/common/modal-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

function Body({ onConfirm, onCancel }: { onConfirm: () => void; onCancel: () => void }) {
  const [typed, setTyped] = useState("");
  return (
    <>
      <ModalBody>
        <FormField label="Type RESET to confirm" htmlFor="start-reset">
          <Input
            id="start-reset"
            name="reset"
            autoFocus
            autoComplete="off"
            placeholder="RESET"
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
          />
        </FormField>
      </ModalBody>
      <ModalFooter>
        <Button type="button" variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
        <Button
          type="button"
          variant="destructive"
          disabled={typed !== "RESET"}
          onClick={onConfirm}
        >
          Confirm & reset challenge
        </Button>
      </ModalFooter>
    </>
  );
}

/**
 * The second guard before a NEW challenge replaces a running one: its streak and every day are
 * wiped, so the user has to type RESET (exactly) to go on.
 */
export function StartConfirmDialog({
  open,
  onOpenChange,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
}) {
  return (
    <ModalShell
      open={open}
      onOpenChange={onOpenChange}
      size="sm"
      icon={TriangleAlert}
      tone="loss"
      title="Active challenge in progress"
      description="Starting a new one wipes your current streak and resets the timeline to Day 1. This can't be undone."
    >
      <Body onConfirm={onConfirm} onCancel={() => onOpenChange(false)} />
    </ModalShell>
  );
}
