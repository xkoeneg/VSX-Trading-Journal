import { AppWindow, PanelRight } from "lucide-react";
import { HeaderAction } from "@/components/common/header-actions";
import { ModalHeader } from "@/components/common/modal-header";
import { ModalShell, type ModalShellProps } from "@/components/common/modal-shell";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import type { PreviewMode } from "@/features/trades/use-preview-mode";

/**
 * The frame of every read-only preview (trade, strategy, notice, concept): the same header and
 * body either in the middle of the screen (`ModalShell`) or as a side panel (`Sheet`). The button
 * that switches sits first among the header's buttons and is hidden on phones, where the panel is
 * full width anyway. `mode` / `onMode` come from `usePreviewMode`, which remembers the choice for
 * all previews at once. Forms and confirmations are NOT previews: they stay in `ModalShell`.
 */
export function PreviewShell({
  mode,
  onMode,
  open,
  onOpenChange,
  size = "xl",
  actions,
  className,
  children,
  ...header
}: ModalShellProps & { mode: PreviewMode; onMode: (mode: PreviewMode) => void }) {
  const toggle =
    mode === "center"
      ? { next: "side" as const, label: "Open as side panel", icon: PanelRight }
      : { next: "center" as const, label: "Open in the center", icon: AppWindow };
  const buttons = (
    <>
      <HeaderAction
        icon={toggle.icon}
        label={toggle.label}
        className="hidden sm:inline-flex"
        onClick={() => onMode(toggle.next)}
      />
      {actions}
    </>
  );

  if (mode === "side") {
    return (
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent className="flex w-full flex-col gap-0 overflow-hidden p-0 sm:max-w-xl [&>button.absolute]:hidden">
          <ModalHeader
            {...header}
            actions={buttons}
            onClose={() => onOpenChange(false)}
            Title={SheetTitle}
            Description={SheetDescription}
          />
          {children}
        </SheetContent>
      </Sheet>
    );
  }
  return (
    <ModalShell
      {...header}
      open={open}
      onOpenChange={onOpenChange}
      size={size}
      actions={buttons}
      className={className}
    >
      {children}
    </ModalShell>
  );
}
