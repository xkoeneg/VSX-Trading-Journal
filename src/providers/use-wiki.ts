import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useMemo } from "react";
import { removeNoticeImagesQuietly } from "@/lib/supabase/notice-storage";
import { deleteWikiRow, upsertWiki } from "@/lib/supabase/wiki-queries";
import { wikiKey, wikiQuery } from "@/lib/supabase/wiki-query-options";
import { useUser } from "@/providers/auth-provider";
import { useWriter } from "@/providers/use-writer";
import type { StandardConcept, WikiEntry, WikiInput } from "@/types/wiki";

const NONE: WikiEntry[] = [];

/**
 * The user's Knowledge Wiki. Every change shows at once and is saved in the background. Pictures
 * that are no longer used are deleted from storage (the wiki shares the `notice-images` bucket).
 */
export function useWiki() {
  const userId = useUser().id;
  const queryClient = useQueryClient();
  const write = useWriter();
  const { data: entries = NONE, isPending } = useQuery(wikiQuery(userId));
  const key = useMemo(() => wikiKey(userId), [userId]);

  /** Adds a concept (new id) or saves an edit (same id). */
  const save = useCallback(
    (input: WikiInput) => {
      const current = queryClient.getQueryData<WikiEntry[]>(key) ?? NONE;
      const old = current.find((e) => e.id === input.id);
      const entry: WikiEntry = {
        ...input,
        position: old?.position ?? current.reduce((m, e) => Math.max(m, e.position + 1), 0),
        createdAt: old?.createdAt ?? new Date().toISOString(),
      };
      queryClient.setQueryData<WikiEntry[]>(key, (prev) =>
        old
          ? (prev ?? NONE).map((e) => (e.id === entry.id ? entry : e))
          : [...(prev ?? NONE), entry],
      );
      write(() => upsertWiki([entry]), "Couldn't save the concept", [key]);
      if (old) {
        const kept = new Set(entry.images);
        const gone = old.images.filter((p) => !kept.has(p));
        if (gone.length > 0) void removeNoticeImagesQuietly(gone);
      }
    },
    [queryClient, key, write],
  );

  const togglePin = useCallback(
    (id: string) => {
      const target = (queryClient.getQueryData<WikiEntry[]>(key) ?? NONE).find((e) => e.id === id);
      if (!target) return;
      const next = { ...target, pinned: !target.pinned };
      queryClient.setQueryData<WikiEntry[]>(key, (prev) =>
        (prev ?? NONE).map((e) => (e.id === id ? next : e)),
      );
      write(() => upsertWiki([next]), "Couldn't update the concept", [key]);
    },
    [queryClient, key, write],
  );

  const remove = useCallback(
    (id: string) => {
      const target = (queryClient.getQueryData<WikiEntry[]>(key) ?? NONE).find((e) => e.id === id);
      if (!target) return;
      // Other concepts that linked to it forget the link on screen; a stale id is ignored anyway.
      queryClient.setQueryData<WikiEntry[]>(key, (prev) =>
        (prev ?? NONE).filter((e) => e.id !== id),
      );
      write(() => deleteWikiRow(id), "Couldn't delete the concept", [key]);
      if (target.images.length > 0) void removeNoticeImagesQuietly(target.images);
    },
    [queryClient, key, write],
  );

  /** Adds ready-made concepts in one go; returns the new ids in order. */
  const importConcepts = useCallback(
    (concepts: readonly StandardConcept[]): string[] => {
      const current = queryClient.getQueryData<WikiEntry[]>(key) ?? NONE;
      const start = current.reduce((m, e) => Math.max(m, e.position + 1), 0);
      const base = Date.now();
      const added: WikiEntry[] = concepts.map((c, i) => ({
        ...c,
        id: crypto.randomUUID(),
        contextNotes: "",
        images: [],
        related: [],
        pinned: false,
        position: start + i,
        // A millisecond apart, so the catalogue codes follow the order of the list.
        createdAt: new Date(base + i).toISOString(),
      }));
      if (added.length === 0) return [];
      queryClient.setQueryData<WikiEntry[]>(key, (prev) => [...(prev ?? NONE), ...added]);
      write(() => upsertWiki(added), "Couldn't import the concepts", [key]);
      return added.map((e) => e.id);
    },
    [queryClient, key, write],
  );

  return { entries, loading: isPending, save, remove, togglePin, importConcepts };
}
