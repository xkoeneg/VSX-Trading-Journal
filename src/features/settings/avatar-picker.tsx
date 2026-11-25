import { Camera } from "lucide-react";
import { AVATAR_LABELS, TraderAvatar } from "@/components/common/trader-avatar";
import { cn } from "@/lib/utils";
import { AVATAR_IDS, type AvatarId, type AvatarKind } from "@/types/profile";

const TILE =
  "aspect-square overflow-hidden rounded-xl outline-none transition-[opacity,box-shadow] focus-visible:ring-2 focus-visible:ring-ring";
const idle = "opacity-70 ring-1 ring-border hover:opacity-100 hover:ring-primary/50";

/**
 * The six collection avatars and the user's own photo in one row; the picked one has a green ring.
 * The last tile is the photo: a dashed "upload" tile until there is one, then the photo itself.
 */
export function AvatarPicker({
  kind,
  preset,
  photoUrl,
  onPreset,
  onPhoto,
  onUpload,
}: {
  kind: AvatarKind;
  preset: AvatarId;
  /** The photo to show in the last tile; undefined = no photo yet. */
  photoUrl: string | undefined;
  onPreset: (id: AvatarId) => void;
  onPhoto: () => void;
  onUpload: () => void;
}) {
  return (
    <div role="radiogroup" aria-label="Avatar" className="grid grid-cols-7 gap-2">
      {AVATAR_IDS.map((id) => {
        const on = kind === "preset" && preset === id;
        return (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={on}
            aria-label={AVATAR_LABELS[id]}
            title={AVATAR_LABELS[id]}
            onClick={() => onPreset(id)}
            className={cn(TILE, on ? "ring-2 ring-primary" : idle)}
          >
            <TraderAvatar id={id} />
          </button>
        );
      })}
      {photoUrl !== undefined ? (
        <button
          type="button"
          role="radio"
          aria-checked={kind === "photo"}
          aria-label="Your photo"
          title="Your photo"
          onClick={onPhoto}
          className={cn(TILE, kind === "photo" ? "ring-2 ring-primary" : idle)}
        >
          <img src={photoUrl} alt="" draggable={false} className="size-full object-cover" />
        </button>
      ) : (
        <button
          type="button"
          aria-label="Upload a photo"
          title="Upload a photo"
          onClick={onUpload}
          className={cn(
            TILE,
            "grid place-items-center border border-dashed border-border text-muted-foreground hover:border-primary/50 hover:text-foreground",
          )}
        >
          <Camera className="size-4" />
        </button>
      )}
    </div>
  );
}
