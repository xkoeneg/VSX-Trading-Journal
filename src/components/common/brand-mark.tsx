import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils";

const SIZES = {
  sm: "size-8 rounded-lg text-sm",
  md: "size-9 rounded-lg text-sm",
  lg: "size-14 rounded-xl text-xl",
} as const;

/** The logo tile (single letter on the primary color). */
export function BrandMark({
  size = "sm",
  className,
}: {
  size?: keyof typeof SIZES;
  className?: string | undefined;
}) {
  return (
    <div
      className={cn(
        "glow-profit grid shrink-0 place-items-center bg-primary font-mono font-bold text-primary-foreground",
        SIZES[size],
        className,
      )}
    >
      {siteConfig.logoLetter}
    </div>
  );
}
