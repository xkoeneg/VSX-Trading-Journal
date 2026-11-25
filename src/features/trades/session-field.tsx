import { useState } from "react";
import { CreatableSelect } from "@/components/common/creatable-select";
import { FormField } from "@/components/common/form-field";
import { tradeSessions } from "@/lib/trades";
import { useTrades } from "@/providers/trades-provider";

const STARTER_SESSIONS = ["Asia", "London", "New York"];

/** The Session picker: common sessions plus any you've used; type to add another. */
export function SessionField({ current }: { current: string | null | undefined }) {
  const { trades } = useTrades();
  const [value, setValue] = useState(current ?? "");
  const [added, setAdded] = useState<string[]>([]);
  const options = [
    ...new Set([...STARTER_SESSIONS, ...tradeSessions(trades), ...added, value]),
  ].filter((s) => s !== "");

  return (
    <FormField label="Session" htmlFor="trade-session">
      <CreatableSelect
        id="trade-session"
        name="session"
        value={value}
        onChange={setValue}
        groups={[{ options: options.map((v) => ({ value: v })) }]}
        onCreate={(s) => setAdded((prev) => [...prev, s])}
        placeholder="Optional"
      />
    </FormField>
  );
}
