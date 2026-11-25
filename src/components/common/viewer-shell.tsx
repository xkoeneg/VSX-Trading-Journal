import type { CSSProperties, ReactNode } from "react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

/**
 * The frame of every picture viewer (one picture, the chart board, a strategy picture): a dark,
 * borderless stage with no header, only a screen-reader title. Pass the width in `className` /
 * `style`; the ✕ stays the dialog's own.
 */
export function ViewerShell({
  open,
  onOpenChange,
  title,
  description,
  className,
  style,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  className?: string | undefined;
  style?: CSSProperties | undefined;
  children: ReactNode;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        style={style}
        className={cn(
          "gap-0 overflow-hidden rounded-xl border-white/10 bg-black p-0 shadow-2xl sm:max-w-none",
          className,
        )}
      >
        <DialogTitle className="sr-only">{title}</DialogTitle>
        <DialogDescription className="sr-only">{description}</DialogDescription>
        {children}
      </DialogContent>
    </Dialog>
  );
}
