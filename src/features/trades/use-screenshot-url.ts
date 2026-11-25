import { useQuery } from "@tanstack/react-query";
import { signedScreenshotUrl, thumbPath } from "@/lib/supabase/storage";

const FORTY_FIVE_MIN = 45 * 60_000;

const linkOptions = {
  staleTime: FORTY_FIVE_MIN,
  gcTime: FORTY_FIVE_MIN + 10 * 60_000,
  refetchOnWindowFocus: false,
} as const;

/**
 * Temporary link for a stored screenshot (null path = trade without one). `thumb` asks for the
 * small preview (cards); a trade that has none falls back to the original.
 */
export function useScreenshotUrl(path: string | null, variant: "thumb" | "full") {
  const wantThumb = variant === "thumb" && path !== null;
  const thumb = useQuery({
    queryKey: ["screenshot", path === null ? null : thumbPath(path)],
    queryFn: () => signedScreenshotUrl(thumbPath(path ?? "")),
    enabled: wantThumb,
    retry: false, // a missing preview fails at once, then the original is used
    ...linkOptions,
  });
  const useOriginal = !wantThumb || thumb.isError;
  const full = useQuery({
    queryKey: ["screenshot", path],
    queryFn: () => signedScreenshotUrl(path ?? ""),
    enabled: path !== null && useOriginal,
    retry: 1,
    ...linkOptions,
  });

  const active = useOriginal ? full : thumb;
  return { url: active.data, failed: active.isError && active.data === undefined };
}
