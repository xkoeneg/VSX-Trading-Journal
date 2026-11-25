import { ChevronsUpDown, Plus } from "lucide-react";
import { useState, type ReactNode } from "react";
import { CreatableSelectItem } from "@/components/common/creatable-select-item";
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
import { cn } from "@/lib/utils";

export interface SelectOption {
  value: string;
  /** Small text beside the value; also searchable. */
  hint?: string | undefined;
}

export interface SelectGroup {
  heading?: string | undefined;
  options: SelectOption[];
}

/**
 * Pick one value from grouped options, or type a new one and add it ("Create …"). The value is
 * posted with the form as `name`. `onRemove` puts a remove button on each row; `onSetDefault` a
 * star (the value a new form starts with); `footer` sits under the list.
 */
export function CreatableSelect({
  name,
  id,
  value,
  onChange,
  groups,
  onCreate,
  onRemove,
  placeholder,
  defaultValue,
  onSetDefault,
  footer,
}: {
  name: string;
  id?: string | undefined;
  value: string;
  onChange: (value: string) => void;
  groups: SelectGroup[];
  onCreate?: ((value: string) => void) | undefined;
  onRemove?: ((value: string) => void) | undefined;
  placeholder: string;
  defaultValue?: string | undefined;
  onSetDefault?: ((value: string) => void) | undefined;
  footer?: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const typed = search.trim();
  const all = groups.flatMap((g) => g.options.map((o) => o.value));
  const same = all.find((o) => o.toLowerCase() === typed.toLowerCase());

  const pick = (next: string) => {
    onChange(next);
    setOpen(false);
  };

  function create() {
    if (typed === "") return;
    if (same === undefined) onCreate?.(typed);
    pick(same ?? typed);
  }

  return (
    <>
      <input type="hidden" name={name} value={value} />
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
            className={cn(
              "w-full justify-between font-normal",
              value === "" && "text-muted-foreground",
            )}
          >
            <span className="truncate">{value === "" ? placeholder : value}</span>
            <ChevronsUpDown className="size-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent
          align="start"
          className="w-[var(--radix-popover-trigger-width)] min-w-64 p-0"
        >
          <Command>
            <CommandInput
              placeholder="Search or type a new one…"
              value={search}
              onValueChange={setSearch}
            />
            <CommandList className="max-h-72">
              <CommandEmpty>Nothing here. Type to add one.</CommandEmpty>
              {groups.map((g) => (
                <CommandGroup key={g.heading ?? "all"} heading={g.heading}>
                  {g.options.map((o) => (
                    <CreatableSelectItem
                      key={o.value}
                      option={o}
                      selected={value === o.value}
                      isDefault={defaultValue === o.value}
                      onPick={() => pick(o.value)}
                      onRemove={onRemove}
                      onSetDefault={onSetDefault}
                    />
                  ))}
                </CommandGroup>
              ))}
              {typed !== "" && same === undefined && (
                <CommandGroup>
                  <CommandItem value={`create ${typed}`} forceMount onSelect={create}>
                    <Plus className="size-4" />
                    Create “{typed}”
                  </CommandItem>
                </CommandGroup>
              )}
            </CommandList>
            {footer}
          </Command>
        </PopoverContent>
      </Popover>
    </>
  );
}
