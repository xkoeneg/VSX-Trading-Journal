import { Trash2, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { buttonVariants } from "@/components/ui/button";
import { ModalHeader } from "@/components/common/modal-header";
import { ModalFooter } from "@/components/common/modal-parts";
import { cn } from "@/lib/utils";

/**
 * The one confirmation before anything is deleted: the modal header (red tile and bar), what will
 * happen, then Cancel (ghost) and a red confirm button. Controlled by the parent: it passes
 * `open`, and keeps the text it shows while the dialog fades out when that text depends on a target.
 */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmLabel = "Delete",
  icon = Trash2,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  description: ReactNode;
  confirmLabel?: string | undefined;
  /** The tile in the header; the trash can unless it is about something else (a reset). */
  icon?: LucideIcon | undefined;
  onConfirm: () => void;
}) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="w-[calc(100%-1.5rem)] gap-0 overflow-hidden bg-popover p-0 sm:max-w-sm dark:bg-background">
        <ModalHeader
          flush
          icon={icon}
          tone="loss"
          title={title}
          description={description}
          Title={AlertDialogTitle}
          Description={AlertDialogDescription}
        />
        <ModalFooter flush>
          <AlertDialogCancel className={cn(buttonVariants({ variant: "ghost" }))}>
            Cancel
          </AlertDialogCancel>
          <AlertDialogAction
            className={cn(buttonVariants({ variant: "destructive" }))}
            onClick={onConfirm}
          >
            {confirmLabel}
          </AlertDialogAction>
        </ModalFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
