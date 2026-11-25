import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { NO_CHART_NOTES, type ChartNotes } from "@/lib/chart-notes";
import { loadSnapshot, type TradingViewLink } from "@/lib/chart-paste";
import { draftFromSaved, insertShot, moveShot, savePlan, type DraftShot } from "@/lib/draft-shots";
import { downloadScreenshot, SCREENSHOT_TYPES } from "@/lib/supabase/storage";
import type { TradeScreenshot, TradeTimeframe } from "@/types/trading";

/**
 * What the user did with the chart screenshots in the trade form: pictures added, taken off,
 * dragged into a new order or copied to another timeframe, plus the note written for each
 * timeframe. Nothing is uploaded or deleted until the trade is saved. `active` is the timeframe a
 * Ctrl+V paste goes to.
 */
export function useScreenshotDraft(
  existing: TradeScreenshot[],
  initialNotes: ChartNotes = NO_CHART_NOTES,
) {
  const [items, setItems] = useState(() => draftFromSaved(existing));
  const [active, setActive] = useState<TradeTimeframe>("result");
  const [notes, setNotes] = useState(initialNotes);
  const seq = useRef(0);
  // Where the form started: saving compares against it.
  const [start] = useState(existing);

  // Free the previews' memory when the form closes.
  const latest = useRef(items);
  latest.current = items;
  useEffect(
    () => () =>
      latest.current.forEach((s) => s.previewUrl !== null && URL.revokeObjectURL(s.previewUrl)),
    [],
  );

  const fromFile = useCallback(
    (timeframe: TradeTimeframe, file: File): DraftShot => ({
      key: `new-${(seq.current += 1)}`,
      timeframe,
      saved: null,
      file,
      previewUrl: URL.createObjectURL(file),
    }),
    [],
  );

  const add = useCallback(
    (timeframe: TradeTimeframe, files: File[]) => {
      const good = files.filter((f) => SCREENSHOT_TYPES.includes(f.type));
      if (good.length < files.length) toast.error("Use PNG, JPG, WebP, GIF or AVIF images");
      setItems((prev) => [...prev, ...good.map((file) => fromFile(timeframe, file))]);
    },
    [fromFile],
  );

  const remove = useCallback((key: string) => {
    setItems((prev) => {
      prev
        .filter((s) => s.key === key && s.previewUrl !== null)
        .forEach((s) => {
          if (s.previewUrl !== null) URL.revokeObjectURL(s.previewUrl);
        });
      return prev.filter((s) => s.key !== key);
    });
  }, []);

  /** Drag inside a timeframe: put a picture where another one is. */
  const reorder = useCallback(
    (key: string, overKey: string) => setItems((prev) => moveShot(prev, key, overKey)),
    [],
  );

  /** Drag onto another timeframe: the picture stays where it is and a copy appears there. */
  const copy = useCallback(
    async (key: string, timeframe: TradeTimeframe, beforeKey: string | null) => {
      const source = latest.current.find((s) => s.key === key);
      if (!source) return;
      try {
        const file = source.file ?? (await downloadScreenshot(source.saved?.path ?? ""));
        setItems((prev) => insertShot(prev, fromFile(timeframe, file), beforeKey));
      } catch {
        toast.error("Couldn't copy that picture. Check your connection and try again.");
      }
    },
    [fromFile],
  );

  const setNote = useCallback(
    (timeframe: TradeTimeframe, note: string) =>
      setNotes((prev) => ({ ...prev, [timeframe]: note })),
    [],
  );

  /** A pasted TradingView link: load its picture if the browser allows, else keep the link in the note. */
  const addLink = useCallback(
    async (timeframe: TradeTimeframe, link: TradingViewLink) => {
      const file = await loadSnapshot(link);
      if (file) {
        add(timeframe, [file]);
        return;
      }
      setNotes((prev) => ({
        ...prev,
        [timeframe]: prev[timeframe] === "" ? link.url : `${prev[timeframe]}\n${link.url}`,
      }));
      toast.message("Couldn't load the picture from that link", {
        description:
          "The link was added to this timeframe's note. For the picture itself: camera icon → Copy image, then Ctrl+V.",
      });
    },
    [add],
  );

  const plan = useMemo(() => savePlan(items, start), [items, start]);
  return {
    items,
    active,
    setActive,
    notes,
    setNote,
    add,
    addLink,
    remove,
    reorder,
    copy,
    /** What saving must do: pictures taken off, moved, and to upload. */
    plan,
    /** How many pictures the trade will have after saving. */
    count: items.length,
  };
}

export type ScreenshotDraft = ReturnType<typeof useScreenshotDraft>;
