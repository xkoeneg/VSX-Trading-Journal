import { Plus } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

/** "Add item…": a text box and a button; Enter adds too. Stays in the form without submitting it. */
export function AddItemRow({ label, onAdd }: { label: string; onAdd: (text: string) => void }) {
  const [text, setText] = useState("");
  const add = () => {
    if (text.trim() === "") return;
    onAdd(text);
    setText("");
  };
  return (
    <div className="flex items-center gap-2">
      <Input
        name="new-item"
        aria-label={`New item in ${label}`}
        className="h-8 text-sm"
        placeholder="Add item…"
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key !== "Enter") return;
          e.preventDefault();
          add();
        }}
      />
      <Button
        type="button"
        variant="outline"
        size="icon"
        className="size-8 shrink-0 bg-card"
        aria-label={`Add to ${label}`}
        disabled={text.trim() === ""}
        onClick={add}
      >
        <Plus className="size-4" />
      </Button>
    </div>
  );
}
