import { Eye, EyeOff, KeyRound, LoaderCircle } from "lucide-react";
import { useState, type FormEvent } from "react";
import { FormField } from "@/components/common/form-field";
import { ModalActions, ModalForm } from "@/components/common/modal-parts";
import { ModalShell } from "@/components/common/modal-shell";
import { Input } from "@/components/ui/input";
import { cleanPasscode } from "@/lib/viewer";

function PasscodeForm({
  onSubmit,
  onCancel,
}: {
  /** Resolves to an error message, or null when the journal opened. */
  onSubmit: (code: string, password: string) => Promise<string | null>;
  onCancel: () => void;
}) {
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ready = code.length === 8 && password !== "";

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!ready || busy) return;
    setBusy(true);
    setError(null);
    const message = await onSubmit(code, password);
    // On success the dialog closes (and this form goes away), so only a failure comes back here.
    if (message !== null) {
      setError(message);
      setBusy(false);
    }
  }

  return (
    <ModalForm
      onSubmit={(e) => void submit(e)}
      footer={
        <ModalActions
          onCancel={onCancel}
          disabled={!ready || busy}
          submit={
            busy ? (
              <>
                <LoaderCircle className="size-4 animate-spin" /> Checking…
              </>
            ) : (
              "Open journal"
            )
          }
        />
      }
    >
      <FormField label="Passcode" htmlFor="viewer-code">
        <Input
          id="viewer-code"
          name="viewerCode"
          value={code}
          onChange={(e) => setCode(cleanPasscode(e.target.value))}
          placeholder="ABCD2345"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          className="num tracking-widest uppercase"
          autoFocus
        />
      </FormField>
      <FormField label="Master password" htmlFor="viewer-password">
        <div className="relative">
          <Input
            id="viewer-password"
            name="viewerPassword"
            type={show ? "text" : "password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            autoComplete="off"
            className="pr-10 [&::-ms-clear]:hidden [&::-ms-reveal]:hidden"
          />
          <button
            type="button"
            onClick={() => setShow((v) => !v)}
            aria-label={show ? "Hide password" : "Show password"}
            aria-pressed={show}
            className="absolute inset-y-0 right-0 grid w-10 cursor-pointer place-items-center rounded-r-md text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
          >
            {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
          </button>
        </div>
      </FormField>
      {error && (
        <p
          role="alert"
          className="rounded-lg border border-loss/30 bg-loss/10 px-3 py-2 text-sm text-loss"
        >
          {error}
        </p>
      )}
    </ModalForm>
  );
}

/** Asks for the passcode and the master password the owner gave. The form starts fresh every open. */
export function ViewerPasscodeDialog({
  open,
  onOpenChange,
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (code: string, password: string) => Promise<string | null>;
}) {
  return (
    <ModalShell
      open={open}
      onOpenChange={onOpenChange}
      size="sm"
      icon={KeyRound}
      title="Viewer access"
      description="Enter the passcode and the master password you were given."
    >
      <PasscodeForm onSubmit={onSubmit} onCancel={() => onOpenChange(false)} />
    </ModalShell>
  );
}
