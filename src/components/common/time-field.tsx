import { useState } from "react";
import { Minus, Plus } from "lucide-react";
import { SegmentedControl } from "@/components/common/segmented-control";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { from12Hour, to12Hour } from "@/lib/date-picker";

/** A number box with − / + buttons. Type a value (committed on Enter/blur) or use the buttons / ↑ ↓ keys. */
function Stepper({
  label,
  value,
  min,
  max,
  step,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  /** What − and + (and ↑ ↓) change the value by; it wraps around at the ends. */
  step: number;
  onChange: (value: number) => void;
}) {
  const [draft, setDraft] = useState<string | null>(null);
  const span = max - min + 1;
  const wrap = (n: number) => ((((n - min) % span) + span) % span) + min;

  function commit() {
    const n = Number.parseInt(draft ?? "", 10);
    if (Number.isFinite(n)) onChange(Math.min(max, Math.max(min, n)));
    setDraft(null);
  }

  return (
    <div className="flex items-center gap-1">
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="size-8 text-muted-foreground"
        aria-label={`${label} −${step}`}
        onClick={() => onChange(wrap(value - step))}
      >
        <Minus className="size-3.5" />
      </Button>
      <Input
        aria-label={label}
        inputMode="numeric"
        className="num h-9 w-12 px-0 text-center"
        value={draft ?? String(value).padStart(2, "0")}
        onFocus={(e) => e.currentTarget.select()}
        onChange={(e) => setDraft(e.target.value.replace(/\D/g, "").slice(0, 2))}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            commit();
          } else if (e.key === "ArrowUp" || e.key === "ArrowDown") {
            e.preventDefault();
            onChange(wrap(value + (e.key === "ArrowUp" ? step : -step)));
            setDraft(null);
          }
        }}
      />
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="size-8 text-muted-foreground"
        aria-label={`${label} +${step}`}
        onClick={() => onChange(wrap(value + step))}
      >
        <Plus className="size-3.5" />
      </Button>
    </div>
  );
}

const MERIDIEM = [
  { value: "AM", label: "AM" },
  { value: "PM", label: "PM" },
] as const;

/** 12-hour time: hour and minute steppers (minutes jump by 5 with the buttons) plus an AM / PM toggle. */
export function TimeField({
  hh,
  mm,
  onChange,
}: {
  hh: number;
  mm: number;
  onChange: (hh: number, mm: number) => void;
}) {
  const { hour, pm } = to12Hour(hh);
  return (
    <div className="grid gap-2">
      <div className="flex items-center justify-center gap-2">
        <Stepper
          label="Hour"
          value={hour}
          min={1}
          max={12}
          step={1}
          onChange={(h) => onChange(from12Hour(h, pm), mm)}
        />
        <span className="num text-muted-foreground">:</span>
        <Stepper
          label="Minute"
          value={mm}
          min={0}
          max={59}
          step={5}
          onChange={(m) => onChange(hh, m)}
        />
      </div>
      <SegmentedControl
        options={MERIDIEM}
        value={pm ? "PM" : "AM"}
        onChange={(v) => onChange(from12Hour(hour, v === "PM"), mm)}
        className="[&>button]:flex-1"
      />
    </div>
  );
}
