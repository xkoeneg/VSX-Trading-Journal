import type { ReactNode } from "react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { ModalHeader, type ModalHeaderProps } from "@/components/common/modal-header";
import { cn } from "@/lib/utils";

/** The four modal widths. Phones always use the full width minus a small gap. */
export type ModalSize = "sm" | "md" | "lg" | "xl";

const SIZES: Record<ModalSize, string> = {
  /** 24rem: a read-only card, a confirmation. */
  sm: "sm:max-w-sm",
  /** 32rem: a normal form. */
  md: "sm:max-w-lg",
  /** 42rem: a long form, tabs, settings. */
  lg: "sm:max-w-2xl",
  /** 56rem: two panes or a big preview. */
  xl: "sm:max-w-4xl",
};

export type ModalShellProps = Omit<
  ModalHeaderProps,
  "onClose" | "flush" | "Title" | "Description"
> & {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  size?: ModalSize | undefined;
  children: ReactNode;
  className?: string | undefined;
};

/**
 * The one modal frame (replaces hand-built `DialogContent`s): `ModalHeader` on top, then a body that
 * scrolls on its own (`ModalBody`, or a `ModalForm` that keeps its footer inside the form). The ✕ is
 * part of the header, so it lines up with the action buttons. Content that must start fresh on
 * every open (a form) goes in as its own component, because the content is only mounted while open.
 */
export function ModalShell({
  open,
  onOpenChange,
  size = "md",
  className,
  children,
  ...header
}: ModalShellProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        className={cn(
          "flex max-h-[92dvh] w-[calc(100%-1.5rem)] flex-col gap-0 overflow-hidden bg-popover p-0 dark:bg-background [&>button.absolute]:hidden",
          SIZES[size],
          className,
        )}
      >
        <ModalHeader {...header} onClose={() => onOpenChange(false)} />
        {children}
      </DialogContent>
    </Dialog>
  );
}
