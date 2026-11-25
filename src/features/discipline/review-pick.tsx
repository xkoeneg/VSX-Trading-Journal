import { CreatableMultiSelect } from "@/components/common/creatable-multi-select";
import { Label } from "@/components/ui/label";
import { useJournalOptions } from "@/providers/use-journal-options";
import type { JournalKind } from "@/types/trading";

/** One pick-list of the review (emotions or mistakes): a label and the user's own creatable list. */
export function ReviewPick({
  kind,
  name,
  label,
  placeholder,
  values,
  onChange,
}: {
  kind: JournalKind;
  name: string;
  label: string;
  placeholder: string;
  values: string[];
  onChange: (values: string[]) => void;
}) {
  const list = useJournalOptions(kind);
  const id = `review-${name}`;
  return (
    <div className="grid gap-2">
      <Label htmlFor={id} className="text-xs text-muted-foreground">
        {label}
      </Label>
      <CreatableMultiSelect
        id={id}
        name={name}
        values={values}
        onChange={onChange}
        options={list.options}
        onCreate={list.add}
        onReorder={list.reorder}
        onRecolor={list.recolor}
        onDelete={list.remove}
        placeholder={placeholder}
      />
    </div>
  );
}
