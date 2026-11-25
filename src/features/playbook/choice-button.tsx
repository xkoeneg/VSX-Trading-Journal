import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

/** One pick of a small group of choices (severity, list style, pillar): a pressed button with a tint. */
export function ChoiceButton({
  active,
  onClick,
  activeClassName,
  className,
  children,
}: {
  active: boolean;
  onClick: () => void;
  /** Replaces the default (primary) tint of the pressed state. */
  activeClassName?: string | undefined;
  className?: string | undefined;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "flex min-w-0 items-center justify-center gap-1.5 rounded-lg border bg-background/40 px-2.5 py-2 text-xs font-medium transition-colors",
        active
          ? (activeClassName ?? "border-primary/50 bg-primary/15 text-primary")
          : "text-muted-foreground hover:border-foreground/20 hover:text-foreground",
        className,
      )}
    >
      {children}
    </button>
  );
}
