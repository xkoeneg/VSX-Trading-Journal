import { cn } from "@/lib/utils";

/** Small glowing green dot (theme `profit` color). Marks the selected / active item in a list. */
export function GlowDot({ className }: { className?: string | undefined }) {
  return (
    <span
      aria-hidden
      className={cn(
        "inline-block size-2 shrink-0 rounded-full bg-profit shadow-[0_0_6px_1px_var(--profit)]",
        className,
      )}
    />
  );
}
