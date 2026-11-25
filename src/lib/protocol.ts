import type { PlaybookSettings } from "@/types/playbook";

/** What "Use the basics" puts in an empty pre-session protocol. */
export const STARTER_PROTOCOL: readonly string[] = [
  "Checked the economic calendar",
  "Marked my key levels",
  "Know today's max loss",
  "Read my rules",
  "Calm and clear-headed",
];

/** The ticked items of `today`: another day means a fresh start, and removed items don't count. */
export function doneToday(
  settings: Pick<PlaybookSettings, "protocolItems" | "protocolDay" | "protocolDone">,
  today: string,
): string[] {
  if (settings.protocolDay !== today) return [];
  return settings.protocolDone.filter((id) =>
    settings.protocolItems.some((item) => item.id === id),
  );
}
