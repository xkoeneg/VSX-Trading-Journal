/** Saves a file through the browser (the download bar); nothing is sent anywhere. */
export function saveFile(filename: string, content: string | Uint8Array, mime: string): void {
  // `new Uint8Array(bytes)` copies, which also gives the Blob a plain ArrayBuffer to hold.
  const part = typeof content === "string" ? content : new Uint8Array(content);
  const url = URL.createObjectURL(new Blob([part], { type: mime }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  // Give the browser a moment to start the download before the link is released.
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** Today as "YYYY-MM-DD" (local), for file names like `vsx-backup-2026-11-24.json`. */
export function fileStamp(date: Date = new Date()): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${p(date.getMonth() + 1)}-${p(date.getDate())}`;
}
