import { BookOpen } from "lucide-react";
import { Button } from "@/components/ui/button";

/** The empty playbook: one clear start (three ready-made pillars) or a blank page to build from. */
export function PlaybookEmpty({
  onStarter,
  onCreate,
}: {
  onStarter: () => void;
  onCreate: () => void;
}) {
  return (
    <div className="surface-inset grid place-items-center gap-4 border-dashed p-10 text-center">
      <span className="grid size-14 place-items-center rounded-2xl bg-accent text-accent-foreground">
        <BookOpen className="size-6" />
      </span>
      <div>
        <p className="font-medium">Build your playbook</p>
        <p className="mt-1 text-sm text-muted-foreground">
          Start with Risk, Execution and Psychology, or create your own pillars.
        </p>
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        <Button type="button" onClick={onStarter}>
          Start with 3 pillars
        </Button>
        <Button type="button" variant="outline" className="bg-card" onClick={onCreate}>
          Create my own
        </Button>
      </div>
    </div>
  );
}
