import { useCallback, useEffect, useRef } from "react";
import { removeNoticeImagesQuietly } from "@/lib/supabase/notice-storage";

/**
 * Pictures are sent to storage as soon as they are picked (like the playbook's strategy form), so
 * the ones sent in this session are remembered here: closing without saving deletes them, and
 * saving deletes the ones that were removed again. `initial` is what the item had when it opened.
 */
export function useUploadedImages(initial: readonly string[]) {
  const uploaded = useRef(new Set<string>());
  const saved = useRef(false);
  const original = useRef(initial);

  useEffect(
    () => () => {
      if (saved.current) return;
      const keep = new Set(original.current);
      void removeNoticeImagesQuietly([...uploaded.current].filter((p) => !keep.has(p)));
    },
    [],
  );

  const onUploaded = useCallback((path: string) => {
    uploaded.current.add(path);
  }, []);

  /** Call on save with every picture the saved item uses. */
  const settle = useCallback((used: readonly string[]) => {
    saved.current = true;
    const keep = new Set(used);
    void removeNoticeImagesQuietly([...uploaded.current].filter((p) => !keep.has(p)));
  }, []);

  return { onUploaded, settle };
}
