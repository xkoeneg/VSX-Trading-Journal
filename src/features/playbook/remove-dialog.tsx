import { ConfirmDialog } from "@/components/common/confirm-dialog";

/** What is about to be deleted. A pillar also takes the `inside` rules and dividers with it. */
export type RemoveTarget =
  | { kind: "pillar"; id: string; title: string; inside: number }
  | {
      kind: "rule" | "divider" | "strategy" | "quote" | "step" | "protocol";
      id: string;
      title: string;
    };

function description(target: RemoveTarget) {
  if (target.kind === "pillar") {
    return target.inside > 0
      ? `This deletes the pillar and all ${target.inside} ${target.inside === 1 ? "rule or divider" : "rules and dividers"} inside it. This can't be undone.`
      : "This deletes the pillar. This can't be undone.";
  }
  switch (target.kind) {
    case "divider":
      return "This deletes the divider.";
    case "strategy":
      return "This deletes the strategy and its pictures. This can't be undone.";
    case "step":
      return "This removes the step and its pictures once you save the strategy.";
    case "quote":
      return "This deletes your quote.";
    case "protocol":
      return "This removes the item from your pre-session protocol.";
    default:
      return "This deletes the rule. This can't be undone.";
  }
}

const FALLBACK_NAME = {
  pillar: "this pillar",
  rule: "this rule",
  divider: "this divider",
  strategy: "this strategy",
  quote: "this quote",
  step: "this step",
  protocol: "this item",
} as const;

/** Asks before a pillar, rule or divider is deleted. Pass the target to confirm, or null to stay closed. */
export function PlaybookRemoveDialog({
  target,
  onCancel,
  onConfirm,
}: {
  target: RemoveTarget | null;
  onCancel: () => void;
  onConfirm: (target: RemoveTarget) => void;
}) {
  return (
    <ConfirmDialog
      open={target !== null}
      onOpenChange={(open) => !open && onCancel()}
      title={`Delete “${target ? target.title || FALLBACK_NAME[target.kind] : ""}”?`}
      description={target ? description(target) : ""}
      onConfirm={() => target !== null && onConfirm(target)}
    />
  );
}
