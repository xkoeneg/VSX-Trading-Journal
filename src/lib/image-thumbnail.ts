const THUMB_SIDE = 640;
const THUMB_QUALITY = 0.8;

/** Width and height scaled down to fit `maxSide` (never scaled up). */
export function fitWithin(width: number, height: number, maxSide: number) {
  const scale = Math.min(1, maxSide / Math.max(width, height));
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

/**
 * A small JPEG preview of a picture (longest side 640 px, ~30–60 KB), for the Cards view. The
 * original is stored untouched next to it. Never throws: null when the browser can't read the
 * picture (the app then shows the original instead).
 */
export async function makeThumbnail(file: Blob): Promise<Blob | null> {
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    try {
      const { width, height } = fitWithin(bitmap.width, bitmap.height, THUMB_SIDE);
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext("2d");
      if (!ctx) return null;
      ctx.fillStyle = "#ffffff"; // see-through pixels must not turn black in JPEG
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(bitmap, 0, 0, width, height);
      return await new Promise<Blob | null>((resolve) =>
        canvas.toBlob(resolve, "image/jpeg", THUMB_QUALITY),
      );
    } finally {
      bitmap.close();
    }
  } catch {
    return null;
  }
}
