import { ChevronsUpDown, Plus } from "lucide-react";
import { useState } from "react";
import { RemoveOptionDialog } from "@/components/common/remove-option-dialog";
import { TagChip } from "@/components/common/tag-chip";
import { TagOptionList } from "@/components/common/tag-option-list";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import type { TagOption } from "@/providers/use-journal-options";
import type { JournalColor } from "@/types/trading";

/**
 * Pick several values from a list, or type a new one and add it ("Create …"). The picked values
 * show as removable chips under the button and are posted with the form (one hidden input per
 * value, all named `name`). `onCreate` is told about brand-new values so the caller can save them.
 * `onReorder`, `onRecolor` and `onDelete` turn on drag handles, colour dots and delete buttons;
 * deleting always asks first.
 */
export function CreatableMultiSelect({
  name,
  id,
  values,
  onChange,
  options,
  onCreate,
  onReorder,
  onRecolor,
  onDelete,
  placeholder,
}: {
  name: string;
  id?: string | undefined;
  values: string[];
  onChange: (values: string[]) => void;
  options: TagOption[];
  onCreate?: ((value: string) => void) | undefined;
  onReorder?: ((values: string[]) => void) | undefined;
  onRecolor?: ((value: string, color: JournalColor) => void) | undefined;
  onDelete?: ((value: string) => void) | undefined;
  placeholder: string;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [asking, setAsking] = useState<string | null>(null);
  const typed = search.trim();
  const same = options.find((o) => o.value.toLowerCase() === typed.toLowerCase());
  const colorOf = (value: string) => options.find((o) => o.value === value)?.color ?? "none";

  const toggle = (value: string) =>
    onChange(values.includes(value) ? values.filter((v) => v !== value) : [...values, value]);

  function create() {
    if (typed === "") return;
    // A value that only differs by case is the same choice.
    if (same === undefined) onCreate?.(typed);
    const value = same?.value ?? typed;
    if (!values.includes(value)) onChange([...values, value]);
    setSearch("");
  }

  return (
    <div className="grid gap-2">
      {values.map((v) => (
        <input key={v} type="hidden" name={name} value={v} />
      ))}
      <Popover
        open={open}
        onOpenChange={(next) => {
          setOpen(next);
          if (!next) setSearch("");
        }}
      >
        <PopoverTrigger asChild>
          <Button
            id={id}
            type="button"
            variant="outline"
            role="combobox"
            aria-expanded={open}
            className="w-full justify-between font-normal text-muted-foreground"
          >
            <span className="truncate">{placeholder}</span>
            <ChevronsUpDown className="size-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent
          align="start"
          className="w-[var(--radix-popover-trigger-width)] p-0"
          // The confirmation sits outside this list; clicking it must not close the list.
          onInteractOutside={(e) => asking !== null && e.preventDefault()}
        >
          <Command>
            <CommandInput
              placeholder="Search or type a new one…"
              value={search}
              onValueChange={setSearch}
            />
            <CommandList>
              <CommandEmpty>Nothing yet. Type to add one.</CommandEmpty>
              <CommandGroup>
                <TagOptionList
                  options={options}
                  values={values}
                  canDrag={typed === ""}
                  onPick={toggle}
                  onReorder={onReorder}
                  onRecolor={onRecolor}
                  onRemove={onDelete && setAsking}
                />
                {typed !== "" && same === undefined && (
                  <CommandItem value={`create ${typed}`} forceMount onSelect={create}>
                    <Plus className="size-4" />
                    Create “{typed}”
                  </CommandItem>
                )}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
      {values.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {values.map((v) => (
            <TagChip key={v} label={v} color={colorOf(v)} onRemove={() => toggle(v)} />
          ))}
        </div>
      )}
      <RemoveOptionDialog
        name={asking}
        onCancel={() => setAsking(null)}
        onConfirm={(value) => {
          onDelete?.(value);
          onChange(values.filter((v) => v !== value));
          setAsking(null);
        }}
      />
    </div>
  );
}
