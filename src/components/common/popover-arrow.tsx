import * as PopoverPrimitive from "@radix-ui/react-popover";
import { cn } from "@/lib/utils";

/**
 * The small triangle of a popover that points at what opened it. Put it inside `PopoverContent`;
 * it follows the popover to whichever side it opens on. It is filled with the popover's `--raised`
 * custom property when the popover sets one, and with the normal popover colour otherwise, and it
 * has the same edge as the popover's border.
 */
export function PopoverArrow({ className }: { className?: string | undefined }) {
  return (
    <PopoverPrimitive.Arrow asChild width={20} height={10} viewBox="0 0 20 10">
      <svg
        aria-hidden
        className={cn("overflow-visible fill-[color:var(--raised,var(--popover))]", className)}
      >
        {/* Covers the popover's own border where the triangle joins it. */}
        <rect x="1" y="-2" width="18" height="3" stroke="none" />
        <path d="M0 0 L10 10 L20 0" className="stroke-foreground/25 stroke-1" />
      </svg>
    </PopoverPrimitive.Arrow>
  );
}
