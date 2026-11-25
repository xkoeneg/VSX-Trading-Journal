import { useCallback, useEffect, useRef, useState } from "react";
import { stripHtml } from "@/lib/notebook-html";

/** The three toolbar lists, written once so the dropdowns and the "what is under the cursor" check agree. */
export const STYLE_OPTIONS = [
  { value: "P", label: "Paragraph" },
  { value: "H1", label: "Heading 1" },
  { value: "H2", label: "Heading 2" },
  { value: "H3", label: "Heading 3" },
] as const;

export const FONT_FAMILIES = [
  { value: "inherit", label: "Default" },
  { value: "Arial", label: "Arial" },
  { value: "Georgia", label: "Georgia" },
  { value: "'Times New Roman'", label: "Times New Roman" },
  { value: "'Courier New'", label: "Courier New" },
  { value: "Verdana", label: "Verdana" },
  { value: "'Trebuchet MS'", label: "Trebuchet MS" },
] as const;

export const FONT_SIZES = [10, 12, 14, 16, 18, 20, 24, 28, 32, 36, 48, 64] as const;
export const DEFAULT_SIZE = 14;

/** 16 flat colours for text and highlight, so the picker matches the app instead of the OS dialog. */
export const SWATCHES = [
  "#FFFFFF", "#000000", "#EF4444", "#F97316",
  "#F59E0B", "#EAB308", "#84CC16", "#22C55E",
  "#10B981", "#14B8A6", "#06B6D4", "#0EA5E9",
  "#3B82F6", "#6366F1", "#A855F7", "#EC4899",
] as const; // prettier-ignore

export interface ToolbarState {
  bold: boolean;
  italic: boolean;
  underline: boolean;
  strike: boolean;
  /** Label of the block style at the cursor. */
  style: string;
  /** Size at the cursor in px, or null when the selection mixes sizes. */
  size: number | null;
  family: string;
}

const INITIAL: ToolbarState = {
  bold: false,
  italic: false,
  underline: false,
  strike: false,
  style: "Paragraph",
  size: DEFAULT_SIZE,
  family: "Default",
};

const BLOCK_LABEL: Record<string, string> = { h1: "Heading 1", h2: "Heading 2", h3: "Heading 3" };

const elementOf = (node: Node | null): Element | null =>
  node === null
    ? null
    : node.nodeType === Node.ELEMENT_NODE
      ? (node as Element)
      : node.parentElement;

const sizeAt = (node: Node | null): number | null => {
  const el = elementOf(node);
  return el ? Math.round(parseFloat(getComputedStyle(el).fontSize)) : null;
};

const familyLabelAt = (node: Node | null): string => {
  const el = elementOf(node);
  if (!el) return "Default";
  const first = getComputedStyle(el)
    .fontFamily.split(",")[0]
    ?.replace(/["']/g, "")
    .trim()
    .toLowerCase();
  const hit = FONT_FAMILIES.find((f) => f.value !== "inherit" && f.label.toLowerCase() === first);
  return hit ? hit.label : "Default";
};

const state = (command: string) => {
  try {
    return document.queryCommandState(command);
  } catch {
    return false;
  }
};

/**
 * `execCommand` gives `<font size="7">` / `<font face>` for sizes and families. They are swapped for
 * `<span style>` with a real px size (the legacy 1 to 7 scale is far from linear), and any older
 * size or family inside the new span is dropped, so the last choice always wins.
 */
function normalizeFonts(root: HTMLElement, pendingSize: number | null) {
  root.querySelectorAll("font").forEach((font) => {
    const span = document.createElement("span");
    const face = font.getAttribute("face");
    if (font.getAttribute("size") === "7" && pendingSize !== null) {
      span.style.fontSize = `${pendingSize}px`;
    }
    if (face) span.style.fontFamily = face;
    while (font.firstChild) span.appendChild(font.firstChild);
    span.querySelectorAll<HTMLElement>("[style]").forEach((el) => {
      if (span.style.fontSize) el.style.removeProperty("font-size");
      if (span.style.fontFamily) el.style.removeProperty("font-family");
    });
    font.replaceWith(span);
  });
}

/**
 * The rich-text editing on a contentEditable: formatting commands that remember the selection (so
 * a menu that takes focus doesn't lose it), real px sizes, a checklist item and a picture block, and
 * the toolbar state that follows the cursor. `onChange(root)` is called after every edit.
 */
export function useRichEditor(onChange: (root: HTMLElement) => void) {
  const bodyRef = useRef<HTMLDivElement | null>(null);
  const saved = useRef<Range | null>(null);
  const pendingSize = useRef<number | null>(null);
  const [tb, setTb] = useState<ToolbarState>(INITIAL);
  const [empty, setEmpty] = useState(true);

  const sync = useCallback(() => {
    const root = bodyRef.current;
    const sel = window.getSelection();
    if (!root || !sel || sel.rangeCount === 0) return;
    const range = sel.getRangeAt(0);
    if (!root.contains(range.commonAncestorContainer)) return;
    saved.current = range.cloneRange();
    let block = "Paragraph";
    try {
      block =
        BLOCK_LABEL[String(document.queryCommandValue("formatBlock")).toLowerCase()] ?? "Paragraph";
    } catch {
      // keep the default
    }
    const start = sizeAt(range.startContainer);
    const end = range.collapsed ? start : sizeAt(range.endContainer);
    const next: ToolbarState = {
      bold: state("bold"),
      italic: state("italic"),
      underline: state("underline"),
      strike: state("strikeThrough"),
      style: block,
      size: start === end ? start : null,
      family: familyLabelAt(range.startContainer),
    };
    setTb((prev) => (JSON.stringify(prev) === JSON.stringify(next) ? prev : next));
  }, []);

  useEffect(() => {
    document.addEventListener("selectionchange", sync);
    return () => document.removeEventListener("selectionchange", sync);
  }, [sync]);

  /** Marks the editor empty (for the placeholder) when it has no text and no picture or checklist. */
  const refreshEmpty = useCallback(() => {
    const root = bodyRef.current;
    if (!root) return;
    setEmpty(stripHtml(root.innerHTML) === "" && !root.querySelector("img, input"));
  }, []);

  /** Call from the editor's own `input` event. */
  const afterInput = useCallback(() => {
    const root = bodyRef.current;
    if (!root) return;
    normalizeFonts(root, pendingSize.current);
    refreshEmpty();
    onChange(root);
  }, [onChange, refreshEmpty]);

  const run = useCallback(
    (command: string, value?: string) => {
      const root = bodyRef.current;
      if (!root) return;
      root.focus();
      const sel = window.getSelection();
      if (saved.current && sel && (sel.rangeCount === 0 || !root.contains(sel.anchorNode))) {
        sel.removeAllRanges();
        sel.addRange(saved.current);
      }
      // Sizes and families need the <font> form (converted above); colours and the rest use CSS.
      const asFont = command === "fontSize" || command === "fontName";
      document.execCommand("styleWithCSS", false, asFont ? "false" : "true");
      document.execCommand(command, false, value);
      afterInput();
      sync();
    },
    [afterInput, sync],
  );

  const setSize = useCallback(
    (px: number) => {
      pendingSize.current = px;
      run("fontSize", "7");
    },
    [run],
  );
  const setFamily = useCallback((family: string) => run("fontName", family), [run]);

  const insertChecklist = useCallback(
    () =>
      run(
        "insertHTML",
        '<div class="notebook-checklist-item"><input type="checkbox"><span>Checklist item</span></div><br>',
      ),
    [run],
  );

  /** A picture as one block that can't be edited into (click selects it, ✕ removes it), plus an empty line after it. */
  const insertImage = useCallback(
    (path: string, url: string) => {
      const attr = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;");
      run(
        "insertHTML",
        `<div class="notebook-image-block" contenteditable="false"><img data-path="${attr(path)}" src="${attr(url)}" alt=""><button type="button" class="notebook-image-delete" contenteditable="false" aria-label="Remove picture">×</button></div><p><br></p>`,
      );
    },
    [run],
  );

  return {
    bodyRef,
    tb,
    empty,
    run,
    setSize,
    setFamily,
    insertChecklist,
    insertImage,
    afterInput,
    refreshEmpty,
    sync,
  };
}
