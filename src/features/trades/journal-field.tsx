import { FormSection } from "@/components/common/form-section";
import { CreatableMultiSelect } from "@/components/common/creatable-multi-select";
import { useJournalOptions } from "@/providers/use-journal-options";
import type { JournalKind } from "@/types/trading";

/**
 * One pick-list of the Strategy tab (setups, confluences or mistakes): a `FormSection` with the
 * picker. The list's own colours, order and deletions come from `useJournalOptions`.
 */
export function JournalField({
  kind,
  name,
  title,
  placeholder,
  values,
  onChange,
}: {
  kind: JournalKind;
  /** The form field the picked values are posted as. */
  name: string;
  title: string;
  placeholder: string;
  values: string[];
  onChange: (values: string[]) => void;
}) {
  const list = useJournalOptions(kind);
  const id = `trade-${name}`;
  return (
    <FormSection
      title={title}
      htmlFor={id}
      aside={
        values.length > 0 && (
          <span className="num text-xs text-muted-foreground">{values.length} picked</span>
        )
      }
    >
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
    </FormSection>
  );
}
