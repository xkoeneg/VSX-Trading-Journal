import { useQuery } from "@tanstack/react-query";
import { ImageIcon } from "lucide-react";
import { ImageViewer } from "@/features/trades/image-viewer";
import { signedNoticeUrl } from "@/lib/supabase/notice-storage";
import { thumbPath } from "@/lib/supabase/storage";
import { cn } from "@/lib/utils";

const LINK_MS = 45 * 60_000;
const options = {
  staleTime: LINK_MS,
  gcTime: LINK_MS + 600_000,
  refetchOnWindowFocus: false,
} as const;

/** Temporary link for a notice picture; `thumb` tries the small preview first, then the original. */
export function useNoticeImageUrl(path: string | null, thumb: boolean) {
  const small = useQuery({
    queryKey: ["notice-image", path === null ? null : thumbPath(path)],
    queryFn: () => signedNoticeUrl(thumbPath(path ?? "")),
    enabled: thumb && path !== null,
    retry: false,
    ...options,
  });
  const useOriginal = !thumb || small.isError;
  const full = useQuery({
    queryKey: ["notice-image", path],
    queryFn: () => signedNoticeUrl(path ?? ""),
    enabled: path !== null && useOriginal,
    retry: 1,
    ...options,
  });
  const active = useOriginal ? full : small;
  return { url: active.data, failed: active.isError && active.data === undefined };
}

/**
 * A picture of a notice or a wiki concept from the private bucket (the parent sets the size, `className`
 * the fit). Same as the playbook's `PlaybookImage`: a grey pulse while the link is made.
 */
export function NoticeImage({
  path,
  alt,
  className,
  thumb = false,
}: {
  path: string | null;
  alt: string;
  className?: string | undefined;
  thumb?: boolean;
}) {
  const { url, failed } = useNoticeImageUrl(path, thumb);
  if (path === null || failed) {
    return (
      <span className={cn("grid place-items-center text-muted-foreground", className)}>
        <ImageIcon className="size-6" />
      </span>
    );
  }
  if (url === undefined) {
    return (
      <span
        aria-hidden
        className={cn("block animate-pulse bg-muted motion-reduce:animate-none", className)}
      />
    );
  }
  return (
    <img
      src={url}
      alt={alt}
      loading="lazy"
      draggable={false}
      className={cn("object-cover", className)}
    />
  );
}

/** A picture at full size, in the same zoom viewer the trade charts use. Pass null to keep it closed. */
export function NoticeLightbox({ path, onClose }: { path: string | null; onClose: () => void }) {
  const { url } = useNoticeImageUrl(path, false);
  return (
    <ImageViewer
      url={url}
      alt="Picture"
      open={path !== null}
      onOpenChange={(open) => !open && onClose()}
    />
  );
}
