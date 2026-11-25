import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useMemo } from "react";
import { removeNoticeImagesQuietly } from "@/lib/supabase/notice-storage";
import { noticeImagePaths } from "@/lib/notices";
import { deleteNoticeRow, upsertNotice } from "@/lib/supabase/notice-queries";
import { noticesKey, noticesQuery } from "@/lib/supabase/notice-query-options";
import { useUser } from "@/providers/auth-provider";
import { useWriter } from "@/providers/use-writer";
import type { MarketNotice, NoticeInput } from "@/types/notices";

const NONE: MarketNotice[] = [];

/**
 * The user's market notices. Every change shows at once and is saved in the background (same as
 * the journal's pick-lists). Pictures that are no longer used are deleted from storage.
 */
export function useNotices() {
  const userId = useUser().id;
  const queryClient = useQueryClient();
  const write = useWriter();
  const { data: notices = NONE, isPending } = useQuery(noticesQuery(userId));
  const key = useMemo(() => noticesKey(userId), [userId]);

  /** Adds a notice (no existing id) or saves an edit (same id). A new one goes first. */
  const save = useCallback(
    (input: NoticeInput) => {
      const current = queryClient.getQueryData<MarketNotice[]>(key) ?? NONE;
      const old = current.find((n) => n.id === input.id);
      const position = old?.position ?? current.reduce((m, n) => Math.max(m, n.position + 1), 0);
      const notice: MarketNotice = {
        ...input,
        position,
        createdAt: old?.createdAt ?? new Date().toISOString(),
      };
      queryClient.setQueryData<MarketNotice[]>(key, (prev) =>
        old
          ? (prev ?? NONE).map((n) => (n.id === notice.id ? notice : n))
          : [notice, ...(prev ?? NONE)],
      );
      write(() => upsertNotice(notice), "Couldn't save the notice", [key]);
      if (old) {
        const kept = new Set(noticeImagePaths(notice));
        const gone = noticeImagePaths(old).filter((p) => !kept.has(p));
        if (gone.length > 0) void removeNoticeImagesQuietly(gone);
      }
    },
    [queryClient, key, write],
  );

  const remove = useCallback(
    (id: string) => {
      const target = (queryClient.getQueryData<MarketNotice[]>(key) ?? NONE).find(
        (n) => n.id === id,
      );
      if (!target) return;
      queryClient.setQueryData<MarketNotice[]>(key, (prev) =>
        (prev ?? NONE).filter((n) => n.id !== id),
      );
      write(() => deleteNoticeRow(id), "Couldn't delete the notice", [key]);
      void removeNoticeImagesQuietly(noticeImagePaths(target));
    },
    [queryClient, key, write],
  );

  return { notices, loading: isPending, save, remove };
}
