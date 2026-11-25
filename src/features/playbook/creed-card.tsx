import { Pencil, Plus, Quote, Shuffle, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { PlaybookRemoveDialog, type RemoveTarget } from "@/features/playbook/remove-dialog";
import { allQuotes, anotherQuote, emphasise, isOwnQuote, quoteOfTheDay } from "@/lib/creed";
import { dateToDay } from "@/lib/trades";
import { cn } from "@/lib/utils";
import { useCreed } from "@/providers/use-creed";

function CreedEditor({
  text,
  tag,
  onSave,
  onCancel,
}: {
  text: string;
  tag: string;
  onSave: (text: string, tag: string) => void;
  onCancel: () => void;
}) {
  const [draftText, setDraftText] = useState(text);
  const [draftTag, setDraftTag] = useState(tag);
  const ready = draftText.trim() !== "";
  return (
    <form
      className="grid gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (ready) onSave(draftText, draftTag);
      }}
    >
      <Textarea
        name="quote"
        aria-label="Quote"
        rows={4}
        autoFocus
        value={draftText}
        onChange={(e) => setDraftText(e.target.value)}
        placeholder="The line you want to read before every session."
      />
      <Input
        name="quote-tag"
        aria-label="Tag"
        autoComplete="off"
        value={draftTag}
        onChange={(e) => setDraftTag(e.target.value)}
        placeholder="Tag, e.g. Patience"
      />
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={!ready}>
          Save quote
        </Button>
      </div>
    </form>
  );
}

const ICON_BUTTON = "size-8 text-muted-foreground pointer-coarse:size-9";

/**
 * The Daily Creed: one quote a day (the same all day), with its key words in the accent colour.
 * Shuffle for another one, add your own, edit the one shown (editing a starter quote saves your own
 * copy) and delete your own (asks first). Your quotes are saved with your playbook settings.
 */
export function CreedCard({ className }: { className?: string | undefined }) {
  const creed = useCreed();
  const quotes = useMemo(() => allQuotes(creed.own), [creed.own]);
  const [pickedId, setPickedId] = useState<string | null>(null);
  const [mode, setMode] = useState<"read" | "edit" | "add">("read");
  const [removing, setRemoving] = useState<RemoveTarget | null>(null);

  const quote =
    quotes.find((q) => q.id === pickedId) ?? quoteOfTheDay(quotes, dateToDay(new Date()));
  const own = isOwnQuote(quote);

  function save(text: string, tag: string) {
    if (mode === "edit" && own) creed.update(quote.id, text, tag);
    else setPickedId(creed.add(text, tag));
    setMode("read");
  }

  return (
    <section className={cn("glass relative flex flex-col overflow-hidden p-5", className)}>
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-gradient-to-br from-primary/10 via-transparent to-transparent"
      />
      <Quote
        aria-hidden
        className="pointer-events-none absolute -top-2 -right-2 size-24 text-primary/10"
      />
      <header className="relative flex items-center gap-3">
        <span className="grid size-8 place-items-center rounded-lg border border-primary/30 bg-primary/10 text-primary">
          <Quote className="size-4" />
        </span>
        <h2 className="flex-1 text-sm font-semibold">Daily Creed</h2>
        <div className="flex items-center gap-0.5">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className={ICON_BUTTON}
            aria-label="Another quote"
            title="Another quote"
            onClick={() => setPickedId(anotherQuote(quotes, quote.id).id)}
          >
            <Shuffle className="size-4" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className={ICON_BUTTON}
            aria-label="Add your own quote"
            title="Add your own quote"
            onClick={() => setMode("add")}
          >
            <Plus className="size-4" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className={ICON_BUTTON}
            aria-label="Edit this quote"
            title={own ? "Edit" : "Save your own copy"}
            onClick={() => setMode("edit")}
          >
            <Pencil className="size-4" />
          </Button>
          {own && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className={cn(ICON_BUTTON, "hover:text-loss")}
              aria-label="Delete this quote"
              title="Delete"
              onClick={() => setRemoving({ kind: "quote", id: quote.id, title: quote.text })}
            >
              <Trash2 className="size-4" />
            </Button>
          )}
        </div>
      </header>
      <div className="relative mt-5 flex flex-1 flex-col">
        {mode === "read" ? (
          // The quote sits in the middle of the free space and its tag at the bottom of the card,
          // so there is no big empty gap under the tag.
          <figure className="flex flex-1 flex-col gap-3">
            <blockquote className="my-auto text-xl leading-snug font-semibold tracking-tight">
              “
              {emphasise(quote.text).map((part, i) => (
                <span key={i} className={part.strong ? "text-primary" : undefined}>
                  {part.text}
                </span>
              ))}
              ”
            </blockquote>
            {quote.tag !== "" && (
              <figcaption className="text-xs tracking-wide text-muted-foreground uppercase">
                {quote.tag}
              </figcaption>
            )}
          </figure>
        ) : (
          <div className="my-auto">
            <CreedEditor
              text={mode === "edit" ? quote.text : ""}
              tag={mode === "edit" ? quote.tag : ""}
              onSave={save}
              onCancel={() => setMode("read")}
            />
          </div>
        )}
      </div>
      <PlaybookRemoveDialog
        target={removing}
        onCancel={() => setRemoving(null)}
        onConfirm={(target) => {
          creed.remove(target.id);
          setPickedId(null);
          setRemoving(null);
        }}
      />
    </section>
  );
}
