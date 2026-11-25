import { Pencil, Trash2, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * Mouse devices: an action takes no room until the row (the element with the class
 * `group/actions`) is hovered or has focus, then it slides in and the content beside it shifts
 * over. Touch devices: always visible, and a little bigger.
 */
const REVEAL =
  "pointer-fine:ml-0 pointer-fine:w-0 pointer-fine:overflow-hidden pointer-fine:opacity-0 pointer-fine:group-focus-within/actions:ml-1 pointer-fine:group-focus-within/actions:opacity-100 pointer-fine:group-hover/actions:ml-1 pointer-fine:group-hover/actions:opacity-100 ml-1 shrink-0 text-muted-foreground transition-[width,margin,opacity] duration-150";

/** Revealed width and touch size per button size (class names stay whole so Tailwind finds them). */
const SIZE = {
  sm: "size-7 pointer-coarse:size-9 pointer-fine:group-focus-within/actions:w-7 pointer-fine:group-hover/actions:w-7",
  md: "size-8 pointer-coarse:size-9 pointer-fine:group-focus-within/actions:w-8 pointer-fine:group-hover/actions:w-8",
} as const;

const TONE = {
  default: "hover:bg-accent hover:text-accent-foreground",
  loss: "hover:bg-loss/10 hover:text-loss",
  profit: "hover:bg-profit/10 hover:text-profit",
} as const;

/** The row of actions at the end of a row or a card header. The row itself needs `group/actions`. */
export function RowActions({ children }: { children: ReactNode }) {
  return <div className="flex shrink-0 items-center">{children}</div>;
}

/**
 * One action of a row. Edit and delete are the same everywhere (`EditAction`, `DeleteAction`);
 * use this directly only for another one (record a payout). `label` is the accessible name,
 * `title` the tooltip. Pass `size="md"` in a card header whose other buttons are the bigger size.
 */
export function RowAction({
  icon: Icon,
  label,
  title,
  tone = "default",
  size = "sm",
  onClick,
}: {
  icon: LucideIcon;
  label: string;
  title?: string | undefined;
  tone?: keyof typeof TONE | undefined;
  size?: keyof typeof SIZE | undefined;
  onClick: () => void;
}) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className={cn(REVEAL, SIZE[size], TONE[tone])}
      aria-label={label}
      title={title ?? label}
      onClick={onClick}
    >
      <Icon className={size === "md" ? "size-4" : "size-3.5"} />
    </Button>
  );
}

type Preset = Omit<Parameters<typeof RowAction>[0], "icon" | "tone">;

/** The pencil. */
export function EditAction(props: Preset) {
  return <RowAction icon={Pencil} {...props} />;
}

/** The trash can, red on hover. It only asks: the parent opens a `ConfirmDialog`. */
export function DeleteAction(props: Preset) {
  return <RowAction icon={Trash2} tone="loss" {...props} />;
}
