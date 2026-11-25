import { ShieldCheck, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

const still = "motion-reduce:animate-none";

/**
 * The calm "nothing to do" state of Pending Review: a shield that floats and sways, a soft ring
 * that pulses out from it and a few sparks that twinkle. Theme tokens only; every motion stops for
 * people who asked their device for reduced motion.
 */
export function AllClear({ className }: { className?: string | undefined }) {
  return (
    <div
      className={cn(
        "surface-inset flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center",
        className,
      )}
    >
      <div aria-hidden className="relative grid size-28 place-items-center">
        <span className="absolute inset-3 rounded-full bg-profit/5" />
        <span
          className={cn(
            "absolute inset-3 animate-ping rounded-full bg-profit/15 [animation-duration:2.6s]",
            still,
          )}
        />
        <div
          className={cn(
            "glow-profit relative grid size-14 animate-float place-items-center rounded-2xl border border-profit/30 bg-profit/10 text-profit",
            still,
          )}
        >
          <ShieldCheck className="size-7" />
        </div>
        <Sparkles
          className={cn("absolute top-2 right-3 size-4 animate-twinkle text-primary", still)}
        />
        <Sparkles
          className={cn(
            "absolute bottom-4 left-2 size-3 animate-twinkle text-chart-3 [animation-delay:0.8s]",
            still,
          )}
        />
        <Sparkles
          className={cn(
            "absolute top-8 left-0 size-2.5 animate-twinkle text-primary [animation-delay:1.6s]",
            still,
          )}
        />
      </div>
      <div>
        <p className="font-semibold tracking-tight">All caught up</p>
        <p className="text-sm text-muted-foreground">Nothing to review</p>
      </div>
    </div>
  );
}
