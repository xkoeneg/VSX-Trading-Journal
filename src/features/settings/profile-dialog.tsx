import { Camera, User } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { FormField } from "@/components/common/form-field";
import { FormSection } from "@/components/common/form-section";
import { ModalActions, ModalForm } from "@/components/common/modal-parts";
import { ModalShell } from "@/components/common/modal-shell";
import { UserAvatar } from "@/components/common/user-avatar";
import { Input } from "@/components/ui/input";
import { AvatarPicker } from "@/features/settings/avatar-picker";
import { ShareSection } from "@/features/settings/share-section";
import { makeAvatarPhoto } from "@/lib/avatar-photo";
import { useProfile } from "@/providers/use-profile";
import type { AvatarId, AvatarKind } from "@/types/profile";

export function ProfileDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <ModalShell
      open={open}
      onOpenChange={onOpenChange}
      icon={User}
      title="Profile"
      description="Your name and picture."
    >
      {/* Mounted only while open, so it starts fresh every time. */}
      <ProfileForm onDone={() => onOpenChange(false)} />
    </ModalShell>
  );
}

function ProfileForm({ onDone }: { onDone: () => void }) {
  const me = useProfile();
  const [name, setName] = useState(me.savedName ?? me.displayName);
  const [kind, setKind] = useState<AvatarKind>(me.avatarKind);
  const [preset, setPreset] = useState<AvatarId>(me.avatarPreset);
  const [hideEmail, setHideEmail] = useState(me.hideEmail);
  // A photo picked in this form: already cut to a small square, uploaded when Save is pressed.
  const [picked, setPicked] = useState<{ blob: Blob; url: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  useEffect(
    () => () => {
      if (picked) URL.revokeObjectURL(picked.url);
    },
    [picked],
  );

  const photoUrl = picked?.url ?? me.photoUrl;
  const shownEmail = hideEmail ? null : me.email;

  async function pickFile(file: File | undefined) {
    if (file === undefined) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Pick a picture file");
      return;
    }
    const blob = await makeAvatarPhoto(file);
    if (blob === null) {
      toast.error("Couldn't read that picture");
      return;
    }
    setPicked({ blob, url: URL.createObjectURL(blob) });
    setKind("photo");
  }

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    try {
      const trimmed = name.trim();
      await me.save(
        {
          displayName: trimmed === "" ? null : trimmed,
          avatarKind: kind,
          avatarPreset: preset,
          hideEmail,
        },
        kind === "photo" ? (picked?.blob ?? null) : null,
      );
      toast.success("Profile saved");
      onDone();
    } catch {
      toast.error("Couldn't upload the photo. Try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <ModalForm
      onSubmit={(e) => void submit(e)}
      footer={<ModalActions onCancel={onDone} submit="Save changes" disabled={saving} />}
    >
      <FormSection title="Profile">
        <div className="flex items-center gap-4">
          <div className="relative shrink-0">
            <UserAvatar
              kind={kind}
              preset={preset}
              photoUrl={photoUrl}
              className="size-16 rounded-2xl ring-1 ring-border"
            />
            <button
              type="button"
              aria-label="Upload a photo"
              title="Upload a photo"
              onClick={() => fileInput.current?.click()}
              className="absolute -right-1.5 -bottom-1.5 grid size-6 place-items-center rounded-full bg-primary text-primary-foreground ring-2 ring-background transition-transform hover:scale-110"
            >
              <Camera className="size-3.5" />
            </button>
            <input
              ref={fileInput}
              name="photo"
              type="file"
              accept="image/*"
              tabIndex={-1}
              className="sr-only"
              onChange={(e) => {
                void pickFile(e.target.files?.[0]);
                e.target.value = "";
              }}
            />
          </div>
          <div className="min-w-0 flex-1">
            <FormField
              label="Display name"
              htmlFor="profile-name"
              {...(shownEmail !== null ? { hint: shownEmail } : {})}
            >
              <Input
                id="profile-name"
                name="displayName"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={24}
              />
            </FormField>
          </div>
        </div>
      </FormSection>
      <FormSection title="Avatar">
        <AvatarPicker
          kind={kind}
          preset={preset}
          photoUrl={photoUrl}
          onPreset={(id) => {
            setPreset(id);
            setKind("preset");
          }}
          onPhoto={() => setKind("photo")}
          onUpload={() => fileInput.current?.click()}
        />
      </FormSection>
      <ShareSection hideEmail={hideEmail} onHideEmailChange={setHideEmail} />
    </ModalForm>
  );
}
