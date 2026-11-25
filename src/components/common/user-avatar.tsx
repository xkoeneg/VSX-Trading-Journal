import { TraderAvatar } from "@/components/common/trader-avatar";
import { cn } from "@/lib/utils";
import type { AvatarId, AvatarKind } from "@/types/profile";

/**
 * The signed-in person's picture: one of the collection avatars, or their own photo (a quiet empty
 * tile while its link loads). The parent's `className` sets the size and the corners, e.g.
 * `size-8 rounded-lg`.
 */
export function UserAvatar({
  kind,
  preset,
  photoUrl,
  className,
}: {
  kind: AvatarKind;
  preset: AvatarId;
  photoUrl?: string | undefined;
  className?: string | undefined;
}) {
  return (
    <div className={cn("shrink-0 overflow-hidden bg-muted", className)}>
      {kind === "photo" ? (
        photoUrl && (
          <img src={photoUrl} alt="" draggable={false} className="size-full object-cover" />
        )
      ) : (
        <TraderAvatar id={preset} />
      )}
    </div>
  );
}
