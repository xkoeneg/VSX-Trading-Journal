import {
  ArrowLeft,
  ChevronDown,
  NotebookPen,
  Copy,
  Download,
  Files,
  MoreHorizontal,
  Pin,
  PinOff,
  Printer,
  RotateCcw,
  Star,
  Trash2,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ModalShell } from "@/components/common/modal-shell";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { EditorToolbar, PhoneToolbar } from "@/features/notebook/editor-toolbar";
import { NoteMeta } from "@/features/notebook/note-meta";
import { useRichEditor } from "@/features/notebook/use-rich-editor";
import { useIsPhone, useVisualViewport } from "@/features/notebook/use-viewport";
import "@/features/notebook/notebook.css";
import { makeThumbnail } from "@/lib/image-thumbnail";
import { AUTOSAVE_MS, fullDateTime, noteHeading, readingMinutes } from "@/lib/notebook";
import {
  countWords,
  escapeHtml,
  htmlToText,
  sanitizeHtml,
  serializeBody,
  toEditableHtml,
} from "@/lib/notebook-html";
import {
  MAX_NOTICE_IMAGE_BYTES,
  signedNoticeUrl,
  uploadNoticeImage,
} from "@/lib/supabase/notice-storage";
import { JOURNAL_COLOR_STYLES } from "@/lib/journal-colors";
import { cn } from "@/lib/utils";
import { useUser } from "@/providers/auth-provider";
import type { NotebookEditable, NotebookEntry, NotebookFolder } from "@/types/notebook";

/** Pictures are stored as `data-path`; each gets a fresh temporary link when the note opens. */
function resolvePictures(root: HTMLElement) {
  root.querySelectorAll<HTMLImageElement>("img[data-path]").forEach((img) => {
    const path = img.dataset["path"];
    if (!path || img.getAttribute("src")) return;
    signedNoticeUrl(path)
      .then((url) => {
        img.src = url;
      })
      .catch(() => undefined);
  });
}

/**
 * One note in a big modal (like the strategy view): title, folder / colour / reminder / tags, the
 * formatting toolbar and the body, which is the only part that scrolls. It saves
 * by itself half a second after you stop typing, and at once on blur, on Ctrl+S, when you switch
 * notes and when you change a folder, tag, colour or reminder. The page mounts it with `key={id}`, so
 * everything starts fresh for each note. A note in Recently Deleted is read-only with Restore.
 */
export function NoteEditor({
  entry,
  folders,
  allTags,
  autoFocusTitle,
  onClose,
  onUpdate,
  onTogglePin,
  onToggleFavorite,
  onDuplicate,
  onTrash,
  onRestore,
  onDeleteForever,
}: {
  entry: NotebookEntry;
  folders: readonly NotebookFolder[];
  allTags: string[];
  autoFocusTitle: boolean;
  onClose: () => void;
  onUpdate: (patch: Partial<NotebookEditable>) => void;
  onTogglePin: () => void;
  onToggleFavorite: () => void;
  onDuplicate: () => void;
  onTrash: () => void;
  onRestore: () => void;
  onDeleteForever: () => void;
}) {
  const userId = useUser().id;
  const readOnly = entry.deletedAt !== null;
  const [title, setTitle] = useState(entry.title);
  const [words, setWords] = useState(() => countWords(entry.body));
  const [saving, setSaving] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const pending = useRef<Partial<NotebookEditable>>({});
  const timer = useRef<number | undefined>(undefined);
  const update = useRef(onUpdate);
  const fileInput = useRef<HTMLInputElement>(null);
  const latestBody = useRef(entry.body);
  const attached = useRef<HTMLDivElement | null>(null);
  const isPhone = useIsPhone();
  const viewport = useVisualViewport(isPhone);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const focusBody = useRef(!autoFocusTitle && entry.deletedAt === null);

  useEffect(() => {
    update.current = onUpdate;
  }, [onUpdate]);

  const flush = useCallback(() => {
    window.clearTimeout(timer.current);
    const patch = pending.current;
    if (Object.keys(patch).length === 0) return;
    pending.current = {};
    update.current(patch);
    setSaving(false);
  }, []);

  const schedule = useCallback(
    (patch: Partial<NotebookEditable>) => {
      pending.current = { ...pending.current, ...patch };
      setSaving(true);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(flush, AUTOSAVE_MS);
    },
    [flush],
  );

  const commit = (patch: Partial<NotebookEditable>) => {
    pending.current = { ...pending.current, ...patch };
    flush();
  };

  const onBodyChange = useCallback(
    (root: HTMLElement) => {
      setWords(countWords(root.innerHTML));
      const html = serializeBody(root);
      latestBody.current = html;
      schedule({ body: html });
    },
    [schedule],
  );
  const rich = useRichEditor(onBodyChange);
  const { bodyRef, refreshEmpty } = rich;

  // Switching notes (or leaving the page) saves what is pending.
  useEffect(() => () => flush(), [flush]);

  /**
   * Fills the editor with the saved note the moment the element exists. A modal builds its content
   * one step AFTER the first render (Radix mounts its portal in a layout effect), so an effect
   * that looks for the element on mount finds nothing and the note would open blank. A callback ref
   * runs when the element is really attached, whenever that is.
   */
  const attachBody = useCallback(
    (node: HTMLDivElement | null) => {
      bodyRef.current = node;
      // The same element again (React re-attaching a ref) keeps what it has; a NEW element (the
      // layout switched between phone and desktop) is filled with the latest text.
      if (!node || attached.current === node) return;
      attached.current = node;
      node.innerHTML = toEditableHtml(latestBody.current);
      refreshEmpty();
      resolvePictures(node);
      // An existing note opens with the caret at its end, so you can carry on writing (a new one
      // focuses the title instead).
      if (!focusBody.current) return;
      node.focus();
      const sel = window.getSelection();
      if (sel) {
        const range = document.createRange();
        range.selectNodeContents(node);
        range.collapse(false);
        sel.removeAllRanges();
        sel.addRange(range);
      }
    },
    [bodyRef, refreshEmpty],
  );

  // Ctrl/Cmd+S saves now instead of opening the browser's "Save page" dialog.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        flush();
        toast.success("Saved");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [flush]);

  async function addPicture(file: File) {
    if (!file.type.startsWith("image/")) return;
    if (file.size > MAX_NOTICE_IMAGE_BYTES) {
      toast.error(`${file.name} is over 10 MB`);
      return;
    }
    try {
      const path = await uploadNoticeImage(userId, file, await makeThumbnail(file));
      rich.insertImage(path, await signedNoticeUrl(path));
    } catch {
      toast.error(`Couldn't upload ${file.name}`);
    }
  }

  /** A pasted picture becomes a picture block; anything else is flattened to plain text, so other pages' styles never come in. */
  function onPaste(e: React.ClipboardEvent<HTMLDivElement>) {
    const file = Array.from(e.clipboardData.items)
      .find((i) => i.type.startsWith("image/"))
      ?.getAsFile();
    e.preventDefault();
    if (file) void addPicture(file);
    else document.execCommand("insertText", false, e.clipboardData.getData("text/plain"));
  }

  function onBodyClick(e: React.MouseEvent<HTMLDivElement>) {
    const target = e.target as HTMLElement;
    if (!readOnly && target.closest(".notebook-image-delete")) {
      target.closest(".notebook-image-block")?.remove();
      rich.afterInput();
      return;
    }
    if (!readOnly && target instanceof HTMLInputElement && target.type === "checkbox") {
      // The checked state has to be in the HTML for it to be saved.
      if (target.checked) target.setAttribute("checked", "");
      else target.removeAttribute("checked");
      rich.afterInput();
      return;
    }
    const link = target.closest("a");
    if (link && (e.ctrlKey || e.metaKey || readOnly)) {
      e.preventDefault();
      window.open(link.href, "_blank", "noopener,noreferrer");
    }
  }

  const bodyHtml = () => bodyRef.current?.innerHTML ?? "";
  const heading = title.trim() !== "" ? title : noteHeading(entry);
  const asText = () => `${heading}\n\n${htmlToText(bodyHtml())}`;

  const exportNote = () => {
    const url = URL.createObjectURL(new Blob([asText()], { type: "text/plain;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `${heading.replace(/[^\w-]+/g, "_") || "note"}.txt`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    setMoreOpen(false);
  };

  const copyNote = () => {
    navigator.clipboard.writeText(asText()).then(
      () => toast.success("Copied the note's text"),
      () => toast.error("Couldn't copy"),
    );
    setMoreOpen(false);
  };

  const printNote = () => {
    const w = window.open("", "_blank");
    if (!w) return;
    w.document.write(
      `<!doctype html><html><head><title>${escapeHtml(heading)}</title><meta charset="utf-8" />` +
        "<style>body{font-family:sans-serif;max-width:700px;margin:2rem auto;line-height:1.6}img{max-width:100%}</style>" +
        `</head><body><h1>${escapeHtml(heading)}</h1>${sanitizeHtml(bodyHtml())}</body></html>`,
    );
    w.document.close();
    w.focus();
    w.print();
    setMoreOpen(false);
  };

  const iconBtn = "size-8 text-muted-foreground";

  const bodyEl = (
    <div
      ref={attachBody}
      contentEditable={!readOnly}
      suppressContentEditableWarning
      role="textbox"
      aria-multiline
      aria-label="Note"
      spellCheck
      data-placeholder="Start writing…"
      data-empty={rich.empty}
      className="notebook-body"
      onInput={rich.afterInput}
      onBlur={flush}
      onPaste={onPaste}
      onClick={onBodyClick}
    />
  );

  const fileInputEl = (
    <input
      ref={fileInput}
      type="file"
      accept="image/*"
      multiple
      className="sr-only"
      tabIndex={-1}
      aria-label="Add a picture"
      onChange={(e) => {
        for (const f of Array.from(e.target.files ?? [])) void addPicture(f);
        e.target.value = "";
      }}
    />
  );

  const desktop = (
    <ModalShell
      open
      onOpenChange={(isOpen) => {
        if (isOpen) return;
        flush();
        onClose();
      }}
      size="xl"
      className="h-[92dvh] sm:max-w-6xl"
      icon={NotebookPen}
      title={heading}
      description={
        <span className="num inline-flex items-center gap-2">
          <span
            aria-hidden
            className={cn(
              "size-1.5 rounded-full",
              saving ? "animate-pulse bg-chart-3" : "bg-profit",
            )}
          />
          {saving ? "Saving…" : `Saved · edited ${fullDateTime(entry.updatedAt)}`}
        </span>
      }
      actions={
        readOnly ? (
          <>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="mx-1 bg-card"
              onClick={onRestore}
            >
              <RotateCcw className="size-4" /> Restore
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className={cn(iconBtn, "hover:text-loss")}
              aria-label="Delete forever"
              title="Delete forever"
              onClick={onDeleteForever}
            >
              <Trash2 className="size-4" />
            </Button>
          </>
        ) : (
          <>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className={iconBtn}
              aria-label={entry.pinned ? "Unpin note" : "Pin note"}
              aria-pressed={entry.pinned}
              title={entry.pinned ? "Unpin" : "Pin to the top"}
              onClick={onTogglePin}
            >
              {entry.pinned ? <PinOff className="size-4" /> : <Pin className="size-4" />}
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className={iconBtn}
              aria-label={entry.favorite ? "Remove from favorites" : "Add to favorites"}
              aria-pressed={entry.favorite}
              title="Favorite"
              onClick={onToggleFavorite}
            >
              <Star className={cn("size-4", entry.favorite && "fill-chart-3 text-chart-3")} />
            </Button>
            <Popover open={moreOpen} onOpenChange={setMoreOpen}>
              <PopoverTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className={iconBtn}
                  aria-label="More"
                  title="More"
                >
                  <MoreHorizontal className="size-4" />
                </Button>
              </PopoverTrigger>
              <PopoverContent align="end" className="w-48 p-1">
                {(
                  [
                    [
                      Files,
                      "Duplicate",
                      () => {
                        onDuplicate();
                        setMoreOpen(false);
                      },
                    ],
                    [Download, "Export as .txt", exportNote],
                    [Copy, "Copy text", copyNote],
                    [Printer, "Print", printNote],
                  ] as const
                ).map(([Icon, label, action]) => (
                  <button
                    key={label}
                    type="button"
                    onClick={action}
                    className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-sm hover:bg-accent"
                  >
                    <Icon className="size-4 text-muted-foreground" />
                    {label}
                  </button>
                ))}
              </PopoverContent>
            </Popover>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className={cn(iconBtn, "hover:text-loss")}
              aria-label="Delete note"
              title="Delete"
              onClick={onTrash}
            >
              <Trash2 className="size-4" />
            </Button>
          </>
        )
      }
    >
      {readOnly && (
        <div className="border-b bg-loss/10 px-6 py-2 text-sm text-loss">
          This note is in Recently deleted. Restore it to edit.
        </div>
      )}

      <div className="relative grid gap-3 px-6 pt-5 pb-3">
        {entry.color !== "none" && (
          <span
            aria-hidden
            className={cn("absolute inset-x-0 top-0 h-0.5", JOURNAL_COLOR_STYLES[entry.color].dot)}
          />
        )}
        <Input
          name="note-title"
          aria-label="Title"
          autoComplete="off"
          autoFocus={autoFocusTitle}
          readOnly={readOnly}
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            schedule({ title: e.target.value });
          }}
          onBlur={flush}
          placeholder={noteHeading(entry)}
          className="h-auto border-0 bg-transparent px-0 text-2xl font-semibold tracking-tight shadow-none focus-visible:ring-0"
        />
        <NoteMeta
          entry={entry}
          folders={folders}
          allTags={allTags}
          readOnly={readOnly}
          onChange={commit}
        />
      </div>

      {!readOnly && (
        <div className="px-4 pb-3">
          <EditorToolbar
            tb={rich.tb}
            run={rich.run}
            setSize={rich.setSize}
            setFamily={rich.setFamily}
            insertChecklist={rich.insertChecklist}
            onPickImage={() => fileInput.current?.click()}
          />
        </div>
      )}

      <div className="relative min-h-0 flex-1 overflow-y-auto border-t px-6 py-5 sm:px-8">
        {bodyEl}
      </div>

      <footer className="flex items-center justify-between gap-3 border-t px-6 py-2.5 text-xs text-muted-foreground">
        <span className="num">
          {words} words · {readingMinutes(words)} min read
        </span>
        <span>Ctrl+S saves now</span>
      </footer>

      {fileInputEl}
    </ModalShell>
  );

  /* ---------------------------- phone layout ---------------------------- */

  const close = () => {
    flush();
    onClose();
  };
  const menu = readOnly
    ? [
        { Icon: RotateCcw, label: "Restore", run: onRestore, danger: false },
        { Icon: Trash2, label: "Delete forever", run: onDeleteForever, danger: true },
      ]
    : [
        {
          Icon: entry.pinned ? PinOff : Pin,
          label: entry.pinned ? "Unpin" : "Pin to the top",
          run: onTogglePin,
          danger: false,
        },
        {
          Icon: Star,
          label: entry.favorite ? "Remove from favorites" : "Add to favorites",
          run: onToggleFavorite,
          danger: false,
        },
        { Icon: Files, label: "Duplicate", run: onDuplicate, danger: false },
        { Icon: Download, label: "Export as .txt", run: exportNote, danger: false },
        { Icon: Copy, label: "Copy text", run: copyNote, danger: false },
        { Icon: Printer, label: "Print", run: printNote, danger: false },
        { Icon: Trash2, label: "Delete", run: onTrash, danger: true },
      ];
  const detailsLine = [
    entry.folder === "" ? "No folder" : entry.folder,
    entry.tags.length > 0
      ? `${entry.tags.length} ${entry.tags.length === 1 ? "tag" : "tags"}`
      : null,
    entry.reminderAt ? "reminder" : null,
  ]
    .filter(Boolean)
    .join(" · ");

  // A full-screen sheet sized to the visible part of the screen: with the keyboard open the bar
  // under the note stays right above it. Not a Dialog: nothing to trap, and no keyboard shortcuts.
  const phone = createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={heading}
      className="fixed inset-x-0 z-50 flex flex-col bg-background"
      style={{ top: viewport?.top ?? 0, height: viewport ? `${viewport.height}px` : "100dvh" }}
    >
      <header className="flex h-12 shrink-0 items-center gap-1 border-b px-2 pt-[env(safe-area-inset-top)]">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-10"
          aria-label="Back to notes"
          onClick={close}
        >
          <ArrowLeft className="size-5" />
        </Button>
        <span className="num flex min-w-0 flex-1 items-center gap-2 text-xs text-muted-foreground">
          <span
            aria-hidden
            className={cn(
              "size-1.5 rounded-full",
              saving ? "animate-pulse bg-chart-3" : "bg-profit",
            )}
          />
          {saving ? "Saving…" : "Saved"}
        </span>
        <Popover open={moreOpen} onOpenChange={setMoreOpen}>
          <PopoverTrigger asChild>
            <Button type="button" variant="ghost" size="icon" className="size-10" aria-label="More">
              <MoreHorizontal className="size-5" />
            </Button>
          </PopoverTrigger>
          <PopoverContent align="end" className="w-60 p-1">
            {menu.map(({ Icon, label, run, danger }) => (
              <button
                key={label}
                type="button"
                onClick={() => {
                  setMoreOpen(false);
                  run();
                }}
                className={cn(
                  "flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-left text-sm hover:bg-accent",
                  danger && "text-loss",
                )}
              >
                <Icon className="size-4" />
                {label}
              </button>
            ))}
          </PopoverContent>
        </Popover>
      </header>

      {readOnly && (
        <div className="border-b bg-loss/10 px-4 py-2 text-sm text-loss">
          This note is in Recently deleted. Restore it to edit.
        </div>
      )}

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <div className="grid gap-1 px-4 pt-4">
          <Input
            name="note-title"
            aria-label="Title"
            autoComplete="off"
            autoFocus={autoFocusTitle}
            readOnly={readOnly}
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              schedule({ title: e.target.value });
            }}
            onBlur={flush}
            placeholder={noteHeading(entry)}
            className="h-auto border-0 bg-transparent px-0 text-xl font-semibold tracking-tight shadow-none focus-visible:ring-0"
          />
          <button
            type="button"
            onClick={() => setDetailsOpen((v) => !v)}
            aria-expanded={detailsOpen}
            className="flex h-9 items-center justify-between gap-2 rounded-lg px-2 text-xs text-muted-foreground hover:bg-secondary/50"
          >
            <span className="truncate">{detailsLine}</span>
            <ChevronDown
              className={cn("size-4 shrink-0 transition-transform", detailsOpen && "rotate-180")}
            />
          </button>
          {detailsOpen && (
            <div className="pb-2">
              <NoteMeta
                entry={entry}
                folders={folders}
                allTags={allTags}
                readOnly={readOnly}
                onChange={commit}
              />
            </div>
          )}
        </div>
        <div className="relative px-4 pt-2 pb-24">{bodyEl}</div>
      </div>

      {!readOnly && (
        <PhoneToolbar
          tb={rich.tb}
          run={rich.run}
          setSize={rich.setSize}
          insertChecklist={rich.insertChecklist}
          onPickImage={() => fileInput.current?.click()}
        />
      )}
      {fileInputEl}
    </div>,
    document.body,
  );

  return isPhone ? phone : desktop;
}
