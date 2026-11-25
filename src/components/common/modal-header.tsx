import type { LucideIcon } from "lucide-react";
import { X } from "lucide-react";
import type { ComponentType, ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

/** The colour of a modal's 2px top bar and icon tile. Theme tokens only. */
export type ModalTone = "primary" | "profit" | "loss" | "warning" | "neutral";

const TONES: Record<ModalTone, { bar: string; tile: string }> = {
  primary: { bar: "bg-primary", tile: "bg-primary/10 text-primary" },
  profit: { bar: "bg-profit", tile: "bg-profit/10 text-profit" },
  loss: { bar: "bg-loss", tile: "bg-loss/10 text-loss" },
  warning: { bar: "bg-chart-3", tile: "bg-chart-3/10 text-chart-3" },
  neutral: { bar: "bg-border", tile: "bg-muted text-muted-foreground" },
};

/** A Radix title / description (Dialog, AlertDialog and Sheet each have their own). */
export type TextPart = ComponentType<{
  className?: string;
  children?: ReactNode;
}>;

export interface ModalHeaderProps {
  /** Shown in the tinted tile. */
  icon: LucideIcon;
  tone?: ModalTone | undefined;
  /** Small uppercase line above the title ("Discipline & Psychology Review"). */
  eyebrow?: ReactNode | undefined;
  title: ReactNode;
  /** Pills next to the title (side, outcome, …). */
  badges?: ReactNode | undefined;
  description: ReactNode;
  descriptionClassName?: string | undefined;
  /** Keeps the description for screen readers only. */
  hideDescription?: boolean | undefined;
  /** Icon buttons that sit left of the close button. */
  actions?: ReactNode | undefined;
  /** Shows the ✕ button. Leave it out when the dialog has to be answered (ConfirmDialog). */
  onClose?: (() => void) | undefined;
  /** No bottom border, top-aligned: for a modal that is only a header and a footer. */
  flush?: boolean | undefined;
  Title?: TextPart | undefined;
  Description?: TextPart | undefined;
}

/**
 * The one modal header: a 2px tone bar on top, a tinted icon tile, the title (+ pills), a short
 * description, and the action / close buttons on the right. Used by `ModalShell`, `ConfirmDialog`
 * and the trade preview side panel, so every modal opens with the same anatomy.
 */
export function ModalHeader({
  icon: Icon,
  tone = "primary",
  eyebrow,
  title,
  badges,
  description,
  descriptionClassName,
  hideDescription = false,
  actions,
  onClose,
  flush = false,
  Title = DialogTitle,
  Description = DialogDescription,
}: ModalHeaderProps) {
  const t = TONES[tone];
  return (
    <div className={cn("relative shrink-0 select-none", !flush && "border-b")}>
      <span aria-hidden className={cn("absolute inset-x-0 top-0 h-0.5", t.bar)} />
      <div className={cn("flex gap-3 p-5 text-left", flush ? "items-start" : "items-center")}>
        <span className={cn("grid size-10 shrink-0 place-items-center rounded-lg", t.tile)}>
          <Icon aria-hidden className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          {eyebrow !== undefined && (
            <p className="text-[11px] font-semibold tracking-wider text-muted-foreground uppercase">
              {eyebrow}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <Title className="text-lg leading-tight font-semibold tracking-tight">{title}</Title>
            {badges}
          </div>
          <Description
            className={cn(
              "mt-0.5 text-sm text-muted-foreground",
              hideDescription && "sr-only",
              descriptionClassName,
            )}
          >
            {description}
          </Description>
        </div>
        {(actions !== undefined || onClose !== undefined) && (
          <div className="-mr-2 flex shrink-0 items-center gap-0.5">
            {actions}
            {onClose !== undefined && (
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="size-8 text-muted-foreground hover:text-foreground"
                aria-label="Close"
                title="Close"
                onClick={onClose}
              >
                <X className="size-4" />
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
