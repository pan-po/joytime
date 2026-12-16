"use server";

import { revalidatePath } from "next/cache";

import { type ActionResult, errorResult, successResult, zodFieldErrors } from "@/lib/action-result";
import { createClient } from "@/lib/supabase/server";
import { ActionError, isUniqueViolation, toErrorResult } from "@/server/action-error";
import { requireSignedIn } from "@/server/auth";
import { formDataToObject } from "@/server/form-data";

import { AVATAR_MAX_BYTES, AVATAR_TYPES, changeEmailSchema, profileSchema } from "./schema";

const AVATAR_BUCKET = "avatars";

/**
 * Set or change the display name and, optionally, the avatar. RLS lets the
 * owner update only name and avatar on their own row, and lets them write
 * only under avatars/<their id>/ in storage, so no service role is needed.
 * The unique index on lower(display_name) is the duplicate check.
 */
export async function saveProfile(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  try {
    const user = await requireSignedIn();
    const parsed = profileSchema.safeParse(formDataToObject(formData));
    if (!parsed.success) {
      return errorResult("Please fix the highlighted fields.", zodFieldErrors(parsed.error));
    }

    const supabase = await createClient();
    const patch: { display_name: string; avatar_url?: string; updated_at: string } = {
      display_name: parsed.data.displayName,
      updated_at: new Date().toISOString(),
    };

    const avatar = formData.get("avatar");
    if (avatar instanceof File && avatar.size > 0) {
      if (avatar.size > AVATAR_MAX_BYTES) {
        return errorResult("The photo must be 2 MB or smaller.", { avatar: ["Too large"] });
      }
      if (!AVATAR_TYPES.has(avatar.type)) {
        return errorResult("Use a PNG, JPEG, WebP or GIF photo.", { avatar: ["Unsupported type"] });
      }
      const extension = avatar.type === "image/jpeg" ? "jpg" : avatar.type.split("/")[1];
      const path = `${user.id}/${Date.now()}.${extension}`;
      const { error: uploadError } = await supabase.storage
        .from(AVATAR_BUCKET)
        .upload(path, avatar, { contentType: avatar.type, cacheControl: "31536000" });
      if (uploadError) throw uploadError;
      patch.avatar_url = supabase.storage.from(AVATAR_BUCKET).getPublicUrl(path).data.publicUrl;
    }

    const { error } = await supabase.from("profiles").update(patch).eq("user_id", user.id);
    if (error) {
      if (isUniqueViolation(error)) {
        return errorResult("That name is already taken.", {
          displayName: ["Someone already uses this name"],
        });
      }
      throw error;
    }

    revalidatePath("/", "layout");
    return successResult("Profile saved.");
  } catch (error) {
    return toErrorResult(error);
  }
}

/**
 * Step 1 of an email change: Supabase emails a code to the new address.
 * The account keeps the old email until the code is verified.
 */
export async function requestEmailChange(
  _prev: ActionResult<{ email: string }>,
  formData: FormData,
): Promise<ActionResult<{ email: string }>> {
  try {
    const user = await requireSignedIn();
    const parsed = changeEmailSchema.safeParse(formDataToObject(formData));
    if (!parsed.success) {
      return errorResult("Please check the email address.", zodFieldErrors(parsed.error));
    }
    if (parsed.data.email === user.email?.toLowerCase()) {
      return errorResult("That is already your email.", { email: ["No change"] });
    }

    const supabase = await createClient();
    const { error } = await supabase.auth.updateUser({ email: parsed.data.email });
    if (error) {
      if (error.code === "email_exists") {
        return errorResult("That email already has an account.", { email: ["Already in use"] });
      }
      throw new ActionError(error.message);
    }

    return successResult("Code sent to the new address.", { email: parsed.data.email });
  } catch (error) {
    return toErrorResult(error);
  }
}

/** Step 2: the code from the new inbox switches the account's email. */
export async function verifyEmailChange(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  try {
    await requireSignedIn();
    const email = formDataToObject(formData).email ?? "";
    const token = (formDataToObject(formData).token ?? "").replace(/[\s-]/g, "");
    if (!/^\d{6}$/.test(token)) {
      return errorResult("Enter the 6-digit code.", { token: ["Six digits"] });
    }

    const supabase = await createClient();
    const { error } = await supabase.auth.verifyOtp({ email, token, type: "email_change" });
    if (error) return errorResult("That code is wrong or has expired. Request a new one.");

    revalidatePath("/", "layout");
    return successResult("Email updated.");
  } catch (error) {
    return toErrorResult(error);
  }
}
