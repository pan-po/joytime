"use client";

import { useRouter } from "next/navigation";
import { useActionState, useEffect, useRef, useState } from "react";

import { Field, fieldAria } from "@/components/forms/field";
import { FormMessage } from "@/components/forms/form-message";
import { SubmitButton } from "@/components/forms/submit-button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { saveProfile } from "@/features/profile/actions";
import { emailLocalPart, initialsOf } from "@/features/profile/players";
import { NAME_MAX, NAME_MIN } from "@/features/profile/schema";
import { idleResult } from "@/lib/action-result";
import type { ProfileRow } from "@/lib/supabase/types";

interface ProfileFormProps {
  profile: ProfileRow;
  onSaved?: () => void;
}

/** Name (required, unique) and photo (optional). Shared by the setup modal and the profile page. */
export function ProfileForm({ profile, onSaved }: ProfileFormProps) {
  const router = useRouter();
  const [state, formAction] = useActionState(saveProfile, idleResult);
  const errors = state.status === "error" ? state.fieldErrors : undefined;
  const [preview, setPreview] = useState<string | null>(profile.avatar_url);
  const [nameDraft, setNameDraft] = useState(profile.display_name ?? "");
  const objectUrl = useRef<string | null>(null);

  useEffect(() => {
    if (state.status !== "success") return;
    router.refresh();
    onSaved?.();
  }, [state, router, onSaved]);

  useEffect(() => {
    return () => {
      if (objectUrl.current) URL.revokeObjectURL(objectUrl.current);
    };
  }, []);

  const fallback = initialsOf(nameDraft || emailLocalPart(profile.email));

  return (
    <form action={formAction} className="space-y-4" noValidate>
      <FormMessage state={state} />
      <div className="flex items-center gap-4">
        <Avatar className="size-16">
          {preview ? <AvatarImage src={preview} alt="" /> : null}
          <AvatarFallback className="text-lg">{fallback}</AvatarFallback>
        </Avatar>
        <Field
          name="avatar"
          label="Photo (optional)"
          hint="PNG, JPEG, WebP or GIF up to 2 MB."
          errors={errors?.avatar}
          className="flex-1"
        >
          <Input
            {...fieldAria("avatar", errors?.avatar)}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (objectUrl.current) URL.revokeObjectURL(objectUrl.current);
              objectUrl.current = file ? URL.createObjectURL(file) : null;
              setPreview(objectUrl.current ?? profile.avatar_url);
            }}
          />
        </Field>
      </div>
      <Field
        name="displayName"
        label="Name"
        hint={`${NAME_MIN} to ${NAME_MAX} characters. Must be unique.`}
        errors={errors?.displayName}
      >
        <Input
          {...fieldAria("displayName", errors?.displayName)}
          value={nameDraft}
          onChange={(event) => setNameDraft(event.target.value)}
          placeholder={emailLocalPart(profile.email)}
          maxLength={NAME_MAX}
          autoComplete="nickname"
          autoFocus
          required
        />
      </Field>
      <SubmitButton pendingLabel="Saving…">Save</SubmitButton>
    </form>
  );
}
