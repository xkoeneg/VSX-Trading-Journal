import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { RANGES, type DisciplineRange } from "@/lib/discipline";

/** The small "This Month" picker used in the Psychology & Behavioral Analytics cards. */
export function RangeSelect({
  value,
  onChange,
  label,
}: {
  value: DisciplineRange;
  onChange: (value: DisciplineRange) => void;
  label: string;
}) {
  return (
    <Select name="range" value={value} onValueChange={(v) => onChange(v as DisciplineRange)}>
      <SelectTrigger aria-label={label} className="w-36 shrink-0">
        <SelectValue />
      </SelectTrigger>
      <SelectContent align="end">
        {RANGES.map((r) => (
          <SelectItem key={r.value} value={r.value}>
            {r.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
