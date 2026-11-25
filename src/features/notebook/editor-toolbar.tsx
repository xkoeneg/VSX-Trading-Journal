import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  Check,
  ChevronDown,
  MoreHorizontal,
  Highlighter,
  ImagePlus,
  Italic,
  Link2,
  List,
  ListChecks,
  ListOrdered,
  Palette,
  Quote,
  Redo2,
  Strikethrough,
  Underline,
  Undo2,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  FONT_FAMILIES,
  FONT_SIZES,
  STYLE_OPTIONS,
  SWATCHES,
  type ToolbarState,
} from "@/features/notebook/use-rich-editor";
import { cn } from "@/lib/utils";

/** Keeps the text selection while a toolbar button is pressed. */
const keepSelection = (e: React.MouseEvent) => e.preventDefault();

function Tool({
  icon,
  label,
  active = false,
  onClick,
}: {
  icon: ReactNode;
  label: string;
  active?: boolean;
  onClick: () => void;
}) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className={cn(
        "size-8 shrink-0 rounded-md text-muted-foreground hover:bg-background/70 hover:text-foreground",
        active && "bg-primary/15 text-primary hover:bg-primary/20 hover:text-primary",
      )}
      aria-label={label}
      aria-pressed={active}
      title={label}
      onMouseDown={keepSelection}
      onClick={onClick}
    >
      {icon}
    </Button>
  );
}

/** A cluster of related buttons on one soft tray. */
const Group = ({ children }: { children: ReactNode }) => (
  <div className="flex shrink-0 items-center gap-0.5 rounded-lg bg-secondary/50 p-0.5">
    {children}
  </div>
);

/** A text button that opens a small list (Style, Font, Size). */
function Menu({
  label,
  width,
  title,
  children,
}: {
  label: string;
  width: string;
  title: string;
  children: (close: () => void) => ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          title={title}
          aria-label={title}
          onMouseDown={keepSelection}
          className={cn(
            "h-8 shrink-0 justify-between gap-1 rounded-md px-2.5 text-xs font-normal hover:bg-background/70",
            width,
          )}
        >
          <span className="truncate">{label}</span>
          <ChevronDown className="size-3 shrink-0 opacity-60" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="max-h-72 w-44 overflow-y-auto p-1">
        {children(() => setOpen(false))}
      </PopoverContent>
    </Popover>
  );
}

function Option({
  selected,
  onClick,
  children,
  style,
}: {
  selected: boolean;
  onClick: () => void;
  children: ReactNode;
  style?: React.CSSProperties | undefined;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      style={style}
      className="flex w-full items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left text-sm hover:bg-accent"
    >
      <span className="truncate">{children}</span>
      {selected && <Check className="size-3.5 shrink-0 text-primary" />}
    </button>
  );
}

/** Text colour or highlight: 16 swatches (and "None" for the highlight). */
function ColorMenu({
  icon,
  label,
  onPick,
  clearLabel,
}: {
  icon: ReactNode;
  label: string;
  onPick: (color: string) => void;
  clearLabel?: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-8 shrink-0 rounded-md text-muted-foreground hover:bg-background/70 hover:text-foreground"
          aria-label={label}
          title={label}
          onMouseDown={keepSelection}
        >
          {icon}
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto p-2">
        <div className="grid grid-cols-4 gap-1.5">
          {SWATCHES.map((c) => (
            <button
              key={c}
              type="button"
              aria-label={`${label} ${c}`}
              onClick={() => {
                onPick(c);
                setOpen(false);
              }}
              className="size-6 rounded-full border border-border transition-transform hover:scale-110"
              style={{ backgroundColor: c }}
            />
          ))}
        </div>
        {clearLabel && (
          <button
            type="button"
            onClick={() => {
              onPick("transparent");
              setOpen(false);
            }}
            className="mt-2 w-full rounded-md px-2 py-1 text-xs text-muted-foreground hover:bg-accent hover:text-foreground"
          >
            {clearLabel}
          </button>
        )}
      </PopoverContent>
    </Popover>
  );
}

function LinkMenu({ onApply }: { onApply: (url: string) => void }) {
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState("");
  const apply = () => {
    const clean = url.trim();
    if (clean === "") return;
    onApply(/^[a-z][a-z0-9+.-]*:/i.test(clean) ? clean : `https://${clean}`);
    setUrl("");
    setOpen(false);
  };
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-8 shrink-0 rounded-md text-muted-foreground hover:bg-background/70 hover:text-foreground"
          aria-label="Link"
          title="Link (select text first)"
          onMouseDown={keepSelection}
        >
          <Link2 className="size-4" />
        </Button>
      </PopoverTrigger>
      <PopoverContent align="start" className="flex w-72 gap-2 p-2">
        <Input
          name="note-link-url"
          aria-label="Link address"
          autoComplete="off"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              apply();
            }
          }}
          placeholder="https://"
        />
        <Button type="button" size="sm" onClick={apply}>
          Link
        </Button>
      </PopoverContent>
    </Popover>
  );
}

/**
 * The formatting row of the note editor: undo / redo, Style, Font and Size lists, bold / italic /
 * underline / strikethrough, text colour and highlight, quote, lists and checklist, alignment, link
 * and picture. It shows what is under the cursor and scrolls sideways on a narrow screen.
 */
export function EditorToolbar({
  tb,
  run,
  setSize,
  setFamily,
  insertChecklist,
  onPickImage,
}: {
  tb: ToolbarState;
  run: (command: string, value?: string) => void;
  setSize: (px: number) => void;
  setFamily: (family: string) => void;
  insertChecklist: () => void;
  onPickImage: () => void;
}) {
  return (
    <div
      role="toolbar"
      aria-label="Formatting"
      className="flex items-center gap-2 overflow-x-auto rounded-2xl border bg-card/90 p-1.5 shadow-xl shadow-black/20 backdrop-blur-md [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      <Group>
        <Tool icon={<Undo2 className="size-4" />} label="Undo" onClick={() => run("undo")} />
        <Tool icon={<Redo2 className="size-4" />} label="Redo" onClick={() => run("redo")} />
      </Group>
      <Group>
        <Menu label={tb.style} width="w-28" title="Style">
          {(close) =>
            STYLE_OPTIONS.map((o) => (
              <Option
                key={o.value}
                selected={tb.style === o.label}
                onClick={() => {
                  run("formatBlock", `<${o.value}>`);
                  close();
                }}
              >
                {o.label}
              </Option>
            ))
          }
        </Menu>
        <Menu label={tb.family} width="w-32" title="Font">
          {(close) =>
            FONT_FAMILIES.map((o) => (
              <Option
                key={o.value}
                selected={tb.family === o.label}
                style={o.value === "inherit" ? undefined : { fontFamily: o.value }}
                onClick={() => {
                  setFamily(o.value);
                  close();
                }}
              >
                {o.label}
              </Option>
            ))
          }
        </Menu>
        <Menu label={tb.size === null ? "Mixed" : `${tb.size}px`} width="w-20" title="Size">
          {(close) =>
            FONT_SIZES.map((px) => (
              <Option
                key={px}
                selected={tb.size === px}
                onClick={() => {
                  setSize(px);
                  close();
                }}
              >
                {px}px
              </Option>
            ))
          }
        </Menu>
      </Group>
      <Group>
        <Tool
          icon={<Bold className="size-4" />}
          label="Bold"
          active={tb.bold}
          onClick={() => run("bold")}
        />
        <Tool
          icon={<Italic className="size-4" />}
          label="Italic"
          active={tb.italic}
          onClick={() => run("italic")}
        />
        <Tool
          icon={<Underline className="size-4" />}
          label="Underline"
          active={tb.underline}
          onClick={() => run("underline")}
        />
        <Tool
          icon={<Strikethrough className="size-4" />}
          label="Strikethrough"
          active={tb.strike}
          onClick={() => run("strikeThrough")}
        />
      </Group>
      <Group>
        <ColorMenu
          icon={<Palette className="size-4" />}
          label="Text colour"
          onPick={(c) => run("foreColor", c)}
        />
        <ColorMenu
          icon={<Highlighter className="size-4" />}
          label="Highlight"
          clearLabel="No highlight"
          onPick={(c) => run("hiliteColor", c)}
        />
      </Group>
      <Group>
        <Tool
          icon={<Quote className="size-4" />}
          label="Quote"
          onClick={() => run("formatBlock", "<blockquote>")}
        />
        <Tool
          icon={<List className="size-4" />}
          label="Bulleted list"
          onClick={() => run("insertUnorderedList")}
        />
        <Tool
          icon={<ListOrdered className="size-4" />}
          label="Numbered list"
          onClick={() => run("insertOrderedList")}
        />
        <Tool
          icon={<ListChecks className="size-4" />}
          label="Checklist"
          onClick={insertChecklist}
        />
      </Group>
      <Group>
        <Tool
          icon={<AlignLeft className="size-4" />}
          label="Align left"
          onClick={() => run("justifyLeft")}
        />
        <Tool
          icon={<AlignCenter className="size-4" />}
          label="Align centre"
          onClick={() => run("justifyCenter")}
        />
        <Tool
          icon={<AlignRight className="size-4" />}
          label="Align right"
          onClick={() => run("justifyRight")}
        />
      </Group>
      <Group>
        <LinkMenu onApply={(url) => run("createLink", url)} />
        <Tool icon={<ImagePlus className="size-4" />} label="Add a picture" onClick={onPickImage} />
      </Group>
    </div>
  );
}

const holdFocus = (e: React.SyntheticEvent) => e.preventDefault();

function PhoneButton({
  icon,
  label,
  active = false,
  onClick,
}: {
  icon: ReactNode;
  label: string;
  active?: boolean;
  onClick: () => void;
}) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      className={cn(
        "size-10 shrink-0 rounded-lg text-muted-foreground",
        active && "bg-primary/15 text-primary",
      )}
      aria-label={label}
      aria-pressed={active}
      // The keyboard stays open: pressing the button must not take focus from the note.
      onPointerDown={holdFocus}
      onMouseDown={holdFocus}
      onClick={onClick}
    >
      {icon}
    </Button>
  );
}

/**
 * The phone's formatting bar, docked at the bottom above the keyboard: the things you reach for
 * while typing (undo, bold, italic, underline, bullets, checklist, picture) on one row, and the rest
 * (headings, strikethrough, numbers, quote, align, sizes, colours, highlight, link) under "More".
 * Buttons are 40px so they can be hit with a thumb, and none of them closes the keyboard.
 */
export function PhoneToolbar({
  tb,
  run,
  setSize,
  insertChecklist,
  onPickImage,
}: {
  tb: ToolbarState;
  run: (command: string, value?: string) => void;
  setSize: (px: number) => void;
  insertChecklist: () => void;
  onPickImage: () => void;
}) {
  const [more, setMore] = useState(false);
  const [url, setUrl] = useState("");
  const link = () => {
    const clean = url.trim();
    if (clean === "") return;
    run("createLink", /^[a-z][a-z0-9+.-]*:/i.test(clean) ? clean : `https://${clean}`);
    setUrl("");
    setMore(false);
  };
  const chip = "h-9 rounded-lg bg-secondary/60 px-3 text-xs hover:bg-secondary";
  return (
    <div
      role="toolbar"
      aria-label="Formatting"
      className="flex shrink-0 items-center gap-0.5 overflow-x-auto border-t bg-card px-2 py-1 pb-[max(0.25rem,env(safe-area-inset-bottom))] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    >
      <PhoneButton icon={<Undo2 className="size-5" />} label="Undo" onClick={() => run("undo")} />
      <PhoneButton
        icon={<Bold className="size-5" />}
        label="Bold"
        active={tb.bold}
        onClick={() => run("bold")}
      />
      <PhoneButton
        icon={<Italic className="size-5" />}
        label="Italic"
        active={tb.italic}
        onClick={() => run("italic")}
      />
      <PhoneButton
        icon={<Underline className="size-5" />}
        label="Underline"
        active={tb.underline}
        onClick={() => run("underline")}
      />
      <PhoneButton
        icon={<List className="size-5" />}
        label="Bulleted list"
        onClick={() => run("insertUnorderedList")}
      />
      <PhoneButton
        icon={<ListChecks className="size-5" />}
        label="Checklist"
        onClick={insertChecklist}
      />
      <PhoneButton
        icon={<ImagePlus className="size-5" />}
        label="Add a picture"
        onClick={onPickImage}
      />
      <Popover open={more} onOpenChange={setMore}>
        <PopoverTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-10 shrink-0 rounded-lg text-muted-foreground"
            aria-label="More formatting"
            onPointerDown={holdFocus}
            onMouseDown={holdFocus}
          >
            <MoreHorizontal className="size-5" />
          </Button>
        </PopoverTrigger>
        <PopoverContent
          side="top"
          align="end"
          className="grid max-h-[60dvh] w-[min(22rem,calc(100vw-1rem))] gap-3 overflow-y-auto p-3"
        >
          <div className="flex flex-wrap gap-1.5">
            {STYLE_OPTIONS.map((o) => (
              <button
                key={o.value}
                type="button"
                className={cn(chip, tb.style === o.label && "bg-primary/15 text-primary")}
                onClick={() => run("formatBlock", `<${o.value}>`)}
              >
                {o.label}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap gap-1">
            <PhoneButton
              icon={<Strikethrough className="size-5" />}
              label="Strikethrough"
              active={tb.strike}
              onClick={() => run("strikeThrough")}
            />
            <PhoneButton
              icon={<ListOrdered className="size-5" />}
              label="Numbered list"
              onClick={() => run("insertOrderedList")}
            />
            <PhoneButton
              icon={<Quote className="size-5" />}
              label="Quote"
              onClick={() => run("formatBlock", "<blockquote>")}
            />
            <PhoneButton
              icon={<AlignLeft className="size-5" />}
              label="Align left"
              onClick={() => run("justifyLeft")}
            />
            <PhoneButton
              icon={<AlignCenter className="size-5" />}
              label="Align centre"
              onClick={() => run("justifyCenter")}
            />
            <PhoneButton
              icon={<AlignRight className="size-5" />}
              label="Align right"
              onClick={() => run("justifyRight")}
            />
            <PhoneButton
              icon={<Redo2 className="size-5" />}
              label="Redo"
              onClick={() => run("redo")}
            />
          </div>
          <div className="grid gap-1.5">
            <span className="text-xs text-muted-foreground">Size</span>
            <div className="flex flex-wrap gap-1.5">
              {[12, 14, 16, 18, 24, 32].map((px) => (
                <button
                  key={px}
                  type="button"
                  className={cn(chip, tb.size === px && "bg-primary/15 text-primary")}
                  onClick={() => setSize(px)}
                >
                  {px}
                </button>
              ))}
            </div>
          </div>
          <div className="grid gap-1.5">
            <span className="text-xs text-muted-foreground">Text colour</span>
            <div className="grid grid-cols-8 gap-1.5">
              {SWATCHES.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-label={`Text colour ${c}`}
                  className="aspect-square rounded-full border border-border"
                  style={{ backgroundColor: c }}
                  onClick={() => run("foreColor", c)}
                />
              ))}
            </div>
          </div>
          <div className="grid gap-1.5">
            <span className="flex items-center justify-between text-xs text-muted-foreground">
              Highlight
              <button
                type="button"
                className="text-primary"
                onClick={() => run("hiliteColor", "transparent")}
              >
                None
              </button>
            </span>
            <div className="grid grid-cols-8 gap-1.5">
              {SWATCHES.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-label={`Highlight ${c}`}
                  className="aspect-square rounded-full border border-border"
                  style={{ backgroundColor: c }}
                  onClick={() => run("hiliteColor", c)}
                />
              ))}
            </div>
          </div>
          <div className="flex gap-2">
            <Input
              name="note-link-url-phone"
              aria-label="Link address"
              autoComplete="off"
              inputMode="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  link();
                }
              }}
              placeholder="Link (select text first)"
            />
            <Button type="button" size="sm" className="h-9" onClick={link}>
              Link
            </Button>
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}
