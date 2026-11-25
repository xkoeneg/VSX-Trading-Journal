import { Pencil, Trash2, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** The look of every icon button in a modal header (same as the trade preview's). */
export const HEADER_ICON_BUTTON = "size-8 text-muted-foreground hover:text-foreground";

/**
 * One icon button for the `actions` of a `ModalShell` / `ModalHeader` (pin, move, panel…). Icon only,
 * ghost, with a tooltip, so every view modal has the same buttons as the trade preview.
 */
export function HeaderAction({
  icon: Icon,
  label,
  title,
  tone = "default",
  disabled,
  pressed,
  className,
  iconClassName,
  onClick,
}: {
  icon: LucideIcon;
  /** Accessible name. */
  label: string;
  /** Tooltip; defaults to `label`. */
  title?: string | undefined;
  tone?: "default" | "loss" | undefined;
  disabled?: boolean | undefined;
  pressed?: boolean | undefined;
  className?: string | undefined;
  iconClassName?: string | undefined;
  onClick: () => void;
}) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className={cn(HEADER_ICON_BUTTON, tone === "loss" && "hover:text-loss", className)}
      aria-label={label}
      aria-pressed={pressed}
      title={title ?? label}
      disabled={disabled}
      onClick={onClick}
    >
      <Icon className={cn("size-4", iconClassName)} />
    </Button>
  );
}

type Preset = Pick<Parameters<typeof HeaderAction>[0], "label" | "onClick">;

/** The pencil of a view modal's header. Tooltip "Edit". */
export function HeaderEdit(props: Preset) {
  return <HeaderAction icon={Pencil} title="Edit" {...props} />;
}

/** The trash can of a view modal's header, red on hover. Tooltip "Delete". It only asks: the parent opens a `ConfirmDialog`. */
export function HeaderDelete(props: Preset) {
  return <HeaderAction icon={Trash2} tone="loss" title="Delete" {...props} />;
}
