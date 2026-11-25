/** Every picture on the clipboard (checks both `files` and `items`, as browsers differ), without repeats. */
export function pastedImages(data: DataTransfer | null): File[] {
  if (data === null) return [];
  const found = [...Array.from(data.files)];
  for (const item of Array.from(data.items ?? [])) {
    const file = item.kind === "file" ? item.getAsFile() : null;
    if (
      file &&
      !found.some((f) => f.name === file.name && f.size === file.size && f.type === file.type)
    ) {
      found.push(file);
    }
  }
  return found.filter((f) => f.type.startsWith("image/"));
}

export interface TradingViewLink {
  /** The link as pasted. */
  url: string;
  /** Where the picture itself is. */
  imageUrl: string;
  id: string;
}

/**
 * TradingView's Alt+S copies a LINK like https://www.tradingview.com/x/AbCdEfGh/ (not a picture).
 * Returns it when the text is exactly such a link.
 */
export function tradingViewLink(text: string): TradingViewLink | null {
  const url = text.trim();
  const match = /^https?:\/\/(?:[a-z]+\.)?tradingview\.com\/x\/([A-Za-z0-9]+)\/?(?:[?#].*)?$/.exec(
    url,
  );
  const id = match?.[1];
  if (!id) return null;
  return {
    url,
    id,
    imageUrl: `https://s3.tradingview.com/snapshots/${id[0]?.toLowerCase()}/${id}.png`,
  };
}

/** Tries to download the picture behind a TradingView link. Null when the browser isn't allowed to. */
export async function loadSnapshot(link: TradingViewLink): Promise<File | null> {
  try {
    const response = await fetch(link.imageUrl);
    const blob = await response.blob();
    if (!response.ok || !blob.type.startsWith("image/")) return null;
    return new File([blob], `${link.id}.png`, { type: blob.type });
  } catch {
    return null;
  }
}

/** What the clipboard holds right now: pictures, or else its text. Throws when the browser says no. */
export async function readClipboard(): Promise<{ images: File[]; text: string }> {
  const images: File[] = [];
  let text = "";
  for (const item of await navigator.clipboard.read()) {
    const imageType = item.types.find((t) => t.startsWith("image/"));
    if (imageType) {
      const blob = await item.getType(imageType);
      images.push(new File([blob], `clipboard-${images.length + 1}.png`, { type: blob.type }));
    } else if (item.types.includes("text/plain")) {
      text = await (await item.getType("text/plain")).text();
    }
  }
  return { images, text };
}
