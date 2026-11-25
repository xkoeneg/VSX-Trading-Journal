import type { ClipboardEventHandler, FormEventHandler, ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** The part of a modal that scrolls on its own, so the header and the footer never move. */
export function ModalBody({
  className,
  children,
}: {
  className?: string | undefined;
  children: ReactNode;
}) {
  return <div className={cn("min-h-0 flex-1 overflow-y-auto p-5", className)}>{children}</div>;
}

/**
 * The footer row: buttons right-aligned (stacked, primary on top, on phones). It always spans the
 * whole modal, under every pane. `flush` drops the top border (ConfirmDialog).
 */
export function ModalFooter({
  flush = false,
  children,
}: {
  flush?: boolean | undefined;
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        "flex shrink-0 flex-col-reverse gap-2 px-5 py-4 sm:flex-row sm:items-center sm:justify-end",
        flush ? "pt-0" : "border-t",
      )}
    >
      {children}
    </div>
  );
}

/** Cancel (ghost) + the primary submit button: the same pair at the end of every form. */
export function ModalActions({
  onCancel,
  cancelLabel = "Cancel",
  submit,
  disabled = false,
}: {
  onCancel: () => void;
  cancelLabel?: string | undefined;
  /** The submit button's content: a label, or an icon and a label. */
  submit: ReactNode;
  disabled?: boolean | undefined;
}) {
  return (
    <>
      <Button type="button" variant="ghost" onClick={onCancel}>
        {cancelLabel}
      </Button>
      <Button type="submit" disabled={disabled}>
        {submit}
      </Button>
    </>
  );
}

/**
 * A modal's form: the fields scroll, the footer stays inside the form and never scrolls away.
 * `scroll={false}` is for a form that lays out its own scrolling area (the trade form's tabs).
 * Mount it as the direct child of `ModalShell` so it fills the space under the header.
 */
export function ModalForm({
  onSubmit,
  onPaste,
  scroll = true,
  footer,
  children,
}: {
  onSubmit: FormEventHandler<HTMLFormElement>;
  onPaste?: ClipboardEventHandler<HTMLFormElement> | undefined;
  scroll?: boolean | undefined;
  footer: ReactNode;
  children: ReactNode;
}) {
  return (
    <form onSubmit={onSubmit} onPaste={onPaste} className="flex min-h-0 flex-1 flex-col">
      {scroll ? <ModalBody className="grid content-start gap-4">{children}</ModalBody> : children}
      <ModalFooter>{footer}</ModalFooter>
    </form>
  );
}
