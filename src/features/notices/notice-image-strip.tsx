import {
  DndContext,
  MouseSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import { SortableContext, rectSortingStrategy, useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { ClipboardPaste, ImagePlus, X } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { NoticeImage, NoticeLightbox } from "@/features/notices/notice-image";
import { loadSnapshot, pastedImages, readClipboard, tradingViewLink } from "@/lib/chart-paste";
import { makeThumbnail } from "@/lib/image-thumbnail";
import { moveBefore } from "@/lib/strategy";
import { MAX_NOTICE_IMAGE_BYTES, uploadNoticeImage } from "@/lib/supabase/notice-storage";
import { cn } from "@/lib/utils";
import { useUser } from "@/providers/auth-provider";

const TILE = "h-20 w-32";
const ADD_TILE = `flex ${TILE} flex-col items-center justify-center gap-1 rounded-lg border border-dashed text-xs text-muted-foreground transition-colors hover:border-foreground/30 hover:text-foreground disabled:opacity-60`;

/**
 * One picture, built like the playbook's strip: the whole picture on black, its place number
 * top-left, a small ✕ top-right (on hover; always on phones), drag it to reorder (a long press on
 * a touch screen), click it to open the zoom viewer.
 */
function StripThumb({
  path,
  label,
  number,
  onOpen,
  onRemove,
}: {
  path: string;
  label: string;
  number: number;
  onOpen: () => void;
  onRemove: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: path,
  });
  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(
        "group relative cursor-grab touch-manipulation overflow-hidden rounded-md border bg-black active:cursor-grabbing",
        TILE,
        isDragging && "opacity-40",
      )}
      {...attributes}
      {...listeners}
    >
      <button
        type="button"
        aria-label={`Open ${label} ${number} at full size`}
        title="View full size"
        onClick={onOpen}
        className="block size-full cursor-zoom-in"
      >
        <NoticeImage
          path={path}
          alt={`${label} ${number}`}
          thumb
          className="size-full object-contain"
        />
      </button>
      <span
        aria-label={`Picture ${number}`}
        className="num pointer-events-none absolute top-1 left-1 grid h-4 min-w-4 place-items-center rounded-full bg-background/80 px-1 text-[10px] font-semibold text-foreground shadow-sm"
      >
        {number}
      </span>
      <button
        type="button"
        aria-label={`Remove ${label} ${number}`}
        onClick={onRemove}
        className="absolute top-1 right-1 grid size-5 place-items-center rounded-full bg-background/80 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 hover:text-foreground focus-visible:opacity-100 max-sm:opacity-100"
      >
        <X className="size-3" />
      </button>
    </div>
  );
}

/**
 * The picture editor of a notice, a part of it or a wiki concept: identical to the playbook's
 * `ImageStrip`. Add with the Paste button, Ctrl+V after clicking the strip, dropping files on it or
 * picking files; drag a picture to reorder; click it to open the zoom viewer; ✕ takes it off. A
 * picture is sent to storage as soon as it is picked; `onUploaded` tells the form, so it can delete
 * the ones that never get saved. `onChange` takes a function of the current list, so slow uploads
 * never overwrite edits.
 */
export function NoticeImageStrip({
  label,
  paths,
  onChange,
  onUploaded,
}: {
  label: string;
  paths: readonly string[];
  onChange: (update: (previous: string[]) => string[]) => void;
  onUploaded: (path: string) => void;
}) {
  const userId = useUser().id;
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [zoom, setZoom] = useState<string | null>(null);
  const [filesOver, setFilesOver] = useState(false);
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 8 } }),
  );

  function onDragEnd({ active, over }: DragEndEvent) {
    if (!over || active.id === over.id) return;
    onChange((prev) => moveBefore(prev, (path) => path, String(active.id), String(over.id)));
  }

  async function add(files: File[]) {
    const images = files.filter((f) => f.type.startsWith("image/"));
    if (images.length === 0) return;
    setBusy(true);
    const added: string[] = [];
    for (const file of images) {
      if (file.size > MAX_NOTICE_IMAGE_BYTES) {
        toast.error(`${file.name} is over 10 MB`);
        continue;
      }
      try {
        const path = await uploadNoticeImage(userId, file, await makeThumbnail(file));
        onUploaded(path);
        added.push(path);
      } catch {
        toast.error(`Couldn't upload ${file.name}`);
      }
    }
    setBusy(false);
    if (added.length > 0) onChange((prev) => [...prev, ...added]);
  }

  /** The Paste button: the picture on the clipboard, or a TradingView link's picture. */
  async function pasteButton() {
    try {
      const { images, text } = await readClipboard();
      if (images.length > 0) return void add(images);
      const link = tradingViewLink(text);
      const file = link ? await loadSnapshot(link) : null;
      if (file) return void add([file]);
      toast.error(
        link ? "Couldn't load the picture from that link" : "No picture on the clipboard",
        { description: "Copy one first. In TradingView: camera icon → Copy image." },
      );
    } catch {
      toast.error("Couldn't read the clipboard", {
        description: "Allow clipboard access for this site when the browser asks, or press Ctrl+V.",
      });
    }
  }

  const hasFiles = (e: React.DragEvent) => Array.from(e.dataTransfer.types).includes("Files");

  return (
    <div
      // Focusable, so a Ctrl+V after clicking the strip is delivered to it.
      tabIndex={0}
      aria-label={`${label}s`}
      onClick={(e) => e.target === e.currentTarget && e.currentTarget.focus()}
      onPaste={(e) => {
        const images = pastedImages(e.clipboardData);
        if (images.length > 0) {
          e.preventDefault();
          void add(images);
        }
      }}
      onDragOver={(e) => {
        if (!hasFiles(e)) return;
        e.preventDefault();
        setFilesOver(true);
      }}
      onDragLeave={() => setFilesOver(false)}
      onDrop={(e) => {
        setFilesOver(false);
        if (!hasFiles(e)) return;
        e.preventDefault();
        void add(Array.from(e.dataTransfer.files));
      }}
      className={cn(
        "flex flex-wrap gap-2 rounded-lg outline-none transition-shadow focus-visible:ring-2 focus-visible:ring-primary/40",
        filesOver && "ring-2 ring-primary",
      )}
    >
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
        <SortableContext items={[...paths]} strategy={rectSortingStrategy}>
          {paths.map((path, i) => (
            <StripThumb
              key={path}
              path={path}
              label={label}
              number={i + 1}
              onOpen={() => setZoom(path)}
              onRemove={() => onChange((prev) => prev.filter((p) => p !== path))}
            />
          ))}
        </SortableContext>
      </DndContext>
      <button
        type="button"
        disabled={busy}
        onClick={() => input.current?.click()}
        className={ADD_TILE}
      >
        <ImagePlus className="size-4" />
        {busy ? "Uploading…" : "Add pictures"}
      </button>
      <button
        type="button"
        disabled={busy}
        aria-label={`Paste ${label}`}
        title="Paste the picture you copied"
        onClick={() => void pasteButton()}
        className={ADD_TILE}
      >
        <ClipboardPaste className="size-4" />
        Paste
      </button>
      <input
        ref={input}
        type="file"
        accept="image/*"
        multiple
        className="sr-only"
        tabIndex={-1}
        aria-label={`Add ${label}`}
        onChange={(e) => {
          void add(Array.from(e.target.files ?? []));
          e.target.value = "";
        }}
      />
      <NoticeLightbox path={zoom} onClose={() => setZoom(null)} />
    </div>
  );
}
