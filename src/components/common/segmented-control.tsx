import { cn } from "@/lib/utils";

export interface SegmentedOption<T extends string> {
  value: T;
  label: string;
  /** Overrides the default active style (e.g. green for Long, red for Short). */
  activeClassName?: string;
}

const SIZES = { sm: "px-3 py-1 text-xs", md: "px-3 py-1.5 text-sm" } as const;

/** Pill-style toggle group (range picker, Long/Short, etc.). */
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  size = "sm",
  className,
}: {
  options: readonly SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  size?: keyof typeof SIZES;
  className?: string | undefined;
}) {
  return (
    <div className={cn("flex gap-1 rounded-lg border bg-muted/50 p-1", className)}>
      {options.map((opt) => (
        <button
          key={opt.value}
          type="button"
          onClick={() => onChange(opt.value)}
          className={cn(
            "rounded-md font-medium transition-colors",
            SIZES[size],
            value === opt.value
              ? (opt.activeClassName ?? "bg-popover text-foreground shadow-sm dark:bg-background")
              : "text-muted-foreground hover:text-foreground",
          )}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}
