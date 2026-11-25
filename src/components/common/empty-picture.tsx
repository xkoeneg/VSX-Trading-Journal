import { ImageIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * The big empty picture area of a preview (trade, strategy, notice, concept) that has no picture
 * yet: a 16:9 inset box with the picture icon and "No screenshot" in the middle. Same as the trade
 * preview's, so every preview looks alike when it is empty.
 */
export function EmptyPicture({
  label = "No screenshot",
  className,
}: {
  label?: string | undefined;
  className?: string | undefined;
}) {
  return (
    <div
      className={cn(
        "surface-inset grid aspect-video place-items-center overflow-hidden text-muted-foreground",
        className,
      )}
    >
      <span className="grid justify-items-center gap-1">
        <ImageIcon aria-hidden className="size-6" />
        <span className="text-xs">{label}</span>
      </span>
    </div>
  );
}
