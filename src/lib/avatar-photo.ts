/** The side of a stored profile photo, in pixels: plenty for a 64px avatar on a sharp screen. */
export const AVATAR_PHOTO_SIDE = 256;
const AVATAR_QUALITY = 0.85;

/** The biggest centred square of a picture: where it starts and how long its side is. */
export function squareCrop(width: number, height: number) {
  const side = Math.max(1, Math.min(width, height));
  return { sx: Math.floor((width - side) / 2), sy: Math.floor((height - side) / 2), side };
}

/**
 * Turns any picture into a small square JPEG (centre crop, 256 px) for the profile photo. Never
 * throws: null when the browser can't read the picture.
 */
export async function makeAvatarPhoto(file: Blob): Promise<Blob | null> {
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    try {
      const { sx, sy, side } = squareCrop(bitmap.width, bitmap.height);
      const out = Math.min(AVATAR_PHOTO_SIDE, side);
      const canvas = document.createElement("canvas");
      canvas.width = out;
      canvas.height = out;
      const ctx = canvas.getContext("2d");
      if (!ctx) return null;
      ctx.fillStyle = "#ffffff"; // see-through pixels must not turn black in JPEG
      ctx.fillRect(0, 0, out, out);
      ctx.drawImage(bitmap, sx, sy, side, side, 0, 0, out, out);
      return await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, "image/jpeg", AVATAR_QUALITY),
      );
    } finally {
      bitmap.close();
    }
  } catch {
    return null;
  }
}
