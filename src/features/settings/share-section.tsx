import {
  Ban,
  Check,
  Copy,
  DollarSign,
  Eye,
  EyeOff,
  KeyRound,
  Percent,
  RefreshCw,
  type LucideIcon,
} from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import { FormField } from "@/components/common/form-field";
import { OptionalSection } from "@/components/common/optional-section";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useShare } from "@/providers/use-share";
import { cn } from "@/lib/utils";
import type { ShareRole } from "@/types/share";

type PanelId = ShareRole | "master";

const PANELS: readonly {
  id: PanelId;
  icon: LucideIcon;
  button: string;
  label: string;
  hint: string;
}[] = [
  {
    id: "investor",
    icon: DollarSign,
    button: "Investor",
    label: "Investor passcode",
    hint: "Sees everything numeric: dollars, R, risk and the account.",
  },
  {
    id: "friend",
    icon: Percent,
    button: "Friend",
    label: "Friend passcode",
    hint: "Sees R only: no dollar amounts, no risk, no account.",
  },
  {
    id: "master",
    icon: KeyRound,
    button: "Master",
    label: "Master password",
    hint: "One password for both. Asked on top of a passcode, so a passcode alone can't open anything.",
  },
];

const ROLE_NAME: Record<ShareRole, string> = { investor: "Investor", friend: "Friend" };

type Pending = { kind: "regenerate" | "off"; role: ShareRole } | null;

/** Copies text and says so; a browser that blocks the clipboard gets a plain error. */
async function copyText(value: string) {
  try {
    await navigator.clipboard.writeText(value);
    toast.success("Copied");
  } catch {
    toast.error("Couldn't copy. Select it and copy by hand.");
  }
}

/**
 * Privacy and the read-only preview, folded away so the profile stays small. The Investor and
 * Friend passcodes are made by the database (the button next to the code), the master password is
 * typed here and stored hashed: it is never shown again. These save at once, not with the
 * profile's Save button.
 */
export function ShareSection({
  hideEmail,
  onHideEmailChange,
}: {
  hideEmail: boolean;
  onHideEmailChange: (value: boolean) => void;
}) {
  const share = useShare();
  const [open, setOpen] = useState(false);
  const [panel, setPanel] = useState<PanelId | null>(null);
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState<Pending>(null);
  // What was typed in the master box; null = untouched, so the saved password shows.
  const [typed, setTyped] = useState<string | null>(null);
  const master = typed ?? share.master ?? "";
  const masterChanged = master !== (share.master ?? "");
  const [showMaster, setShowMaster] = useState(false);
  const shown = PANELS.find((p) => p.id === panel);
  /** The role of the open passcode panel (null on the Master panel or when nothing is open). */
  const role: ShareRole | null = panel === "investor" || panel === "friend" ? panel : null;

  const codeOf = (role: ShareRole) => (role === "investor" ? share.investorCode : share.friendCode);

  async function run(job: () => Promise<void>, failure: string) {
    setBusy(true);
    try {
      await job();
    } catch {
      toast.error(failure);
    } finally {
      setBusy(false);
    }
  }

  const generate = (role: ShareRole) =>
    run(async () => {
      await share.regenerate(role);
      toast.success(`New ${ROLE_NAME[role]} passcode ready`);
    }, "Couldn't make a passcode. Is viewer-share.sql run?");

  const turnOff = (role: ShareRole) =>
    run(async () => {
      await share.turnOff(role);
      toast.success(`${ROLE_NAME[role]} passcode turned off`);
    }, "Couldn't turn it off. Try again.");

  const saveMaster = () =>
    run(async () => {
      await share.setMaster(master);
      setTyped(null);
      toast.success("Master password saved");
    }, "Couldn't save the password. Is viewer-share.sql run?");

  return (
    <OptionalSection title="Privacy & sharing" open={open} onOpenChange={setOpen}>
      <div className="flex items-center justify-between gap-3">
        <div className="grid gap-0.5">
          <Label htmlFor="hide-email" className="text-sm font-medium">
            Hide email
          </Label>
          <p className="text-xs text-muted-foreground">Leave it out wherever it would show.</p>
        </div>
        <Switch id="hide-email" checked={hideEmail} onCheckedChange={onHideEmailChange} />
      </div>
      <div className="h-px bg-border" />
      <div className="grid gap-2">
        <p className="text-xs text-muted-foreground">Share a read-only preview</p>
        <div className="grid grid-cols-3 gap-2">
          {PANELS.map(({ id, icon: Icon, button }) => (
            <Button
              key={id}
              type="button"
              variant="outline"
              size="sm"
              aria-pressed={panel === id}
              className={cn(panel === id && "border-primary/50 bg-primary/10")}
              onClick={() => setPanel(panel === id ? null : id)}
            >
              <Icon className="size-3.5" />
              {button}
            </Button>
          ))}
        </div>
      </div>

      {shown && role !== null && (
        <FormField label={shown.label} htmlFor="share-field" hint={shown.hint}>
          <div className="flex gap-2">
            <Input
              id="share-field"
              name="sharePasscode"
              readOnly
              value={codeOf(role) ?? ""}
              placeholder={share.loading ? "Loading…" : "Not generated yet"}
              className="num font-semibold tracking-[0.2em]"
            />
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label="Copy passcode"
              title="Copy"
              disabled={codeOf(role) === null}
              onClick={() => void copyText(codeOf(role) ?? "")}
            >
              <Copy className="size-4" />
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label={codeOf(role) === null ? "Generate" : "Make a new passcode"}
              title={codeOf(role) === null ? "Generate" : "Make a new one"}
              disabled={busy || share.loading}
              onClick={() => {
                if (codeOf(role) === null) void generate(role);
                else setPending({ kind: "regenerate", role });
              }}
            >
              <RefreshCw className={cn("size-4", busy && "animate-spin")} />
            </Button>
            {codeOf(role) !== null && (
              <Button
                type="button"
                variant="outline"
                size="icon"
                aria-label="Turn off"
                title="Turn off"
                disabled={busy}
                onClick={() => setPending({ kind: "off", role })}
              >
                <Ban className="size-4" />
              </Button>
            )}
          </div>
        </FormField>
      )}

      {shown?.id === "master" && (
        <FormField
          label={shown.label}
          htmlFor="share-master"
          hint={
            share.master !== null
              ? "Saved. Edit it and press Save to change it."
              : share.hasMaster
                ? "Set before it could be viewed. Type it again and Save once; it shows here from then on."
                : shown.hint
          }
        >
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Input
                id="share-master"
                name="shareMasterPassword"
                type={showMaster ? "text" : "password"}
                value={master}
                onChange={(e) => setTyped(e.target.value)}
                onKeyDown={(e) => {
                  // Enter here saves the password, not the whole profile.
                  if (e.key !== "Enter") return;
                  e.preventDefault();
                  if (master.length >= 6 && masterChanged && !busy) void saveMaster();
                }}
                autoComplete="new-password"
                minLength={6}
                maxLength={72}
                placeholder="Choose a master password"
                className="pr-10 [&::-ms-reveal]:hidden"
              />
              <button
                type="button"
                aria-label={showMaster ? "Hide password" : "Show password"}
                onClick={() => setShowMaster((v) => !v)}
                className="absolute top-1/2 right-2 grid size-7 -translate-y-1/2 place-items-center rounded-md text-muted-foreground transition-colors hover:text-foreground"
              >
                {showMaster ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
            <Button
              type="button"
              variant="outline"
              disabled={busy || master.length < 6 || !masterChanged}
              onClick={() => void saveMaster()}
            >
              <Check className="size-4" />
              Save
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon"
              aria-label="Copy password"
              title="Copy"
              disabled={master === ""}
              onClick={() => void copyText(master)}
            >
              <Copy className="size-4" />
            </Button>
          </div>
        </FormField>
      )}

      {share.failed && (
        <p className="text-xs text-muted-foreground">
          Sharing isn't ready yet. Run <span className="num">viewer-share.sql</span> in Supabase.
        </p>
      )}

      <ConfirmDialog
        open={pending !== null}
        onOpenChange={(next) => {
          if (!next) setPending(null);
        }}
        icon={pending?.kind === "off" ? Ban : RefreshCw}
        title={
          pending?.kind === "off"
            ? `Turn off the ${pending ? ROLE_NAME[pending.role] : ""} passcode?`
            : `Make a new ${pending ? ROLE_NAME[pending.role] : ""} passcode?`
        }
        description={
          pending?.kind === "off"
            ? "Anyone using it loses access right away. You can make a new one anytime."
            : "The old passcode stops working right away. Anyone you gave it to needs the new one."
        }
        confirmLabel={pending?.kind === "off" ? "Turn off" : "Make new"}
        onConfirm={() => {
          if (pending === null) return;
          if (pending.kind === "off") void turnOff(pending.role);
          else void generate(pending.role);
          setPending(null);
        }}
      />
    </OptionalSection>
  );
}
