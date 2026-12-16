"use server";

import type { Route } from "next";
import { redirect } from "next/navigation";

import { type ActionResult, errorResult, successResult, zodFieldErrors } from "@/lib/action-result";
import { createClient } from "@/lib/supabase/server";
import { HOME_PATH, LOGIN_PATH } from "@/proxy";
import { formDataToObject, formString } from "@/server/form-data";

import { emailSchema, otpSchema } from "./schema";

/** Only allow same-origin relative redirects to avoid open-redirect abuse. */
function safeNextPath(value: string | null): Route {
  if (!value || !value.startsWith("/") || value.startsWith("//")) return HOME_PATH;
  // Validated above as a same-origin path; typed routes cannot express that statically.
  return value as Route;
}

export interface OtpRequested {
  email: string;
}

/**
 * Step 1: email the user a one-time code. Unknown emails create an account,
 * so sign-up and sign-in are the same screen.
 */
export async function requestOtp(
  _prev: ActionResult<OtpRequested>,
  formData: FormData,
): Promise<ActionResult<OtpRequested>> {
  const parsed = emailSchema.safeParse(formDataToObject(formData));
  if (!parsed.success) {
    return errorResult("Please check your email address.", zodFieldErrors(parsed.error));
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email: parsed.data.email,
    options: { shouldCreateUser: true },
  });
  if (error) {
    if (error.status === 429) return errorResult("Too many codes requested. Wait a minute.");
    console.error("[auth] signInWithOtp", error);
    return errorResult("We could not send a code. Please try again.");
  }

  return successResult("Code sent. Check your inbox.", { email: parsed.data.email });
}

/** Step 2: exchange the emailed code for a session, then continue. */
export async function verifyOtp(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const parsed = otpSchema.safeParse(formDataToObject(formData));
  if (!parsed.success) {
    return errorResult("Please check the code.", zodFieldErrors(parsed.error));
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({
    email: parsed.data.email,
    token: parsed.data.token,
    type: "email",
  });
  if (error) return errorResult("That code is wrong or has expired. Request a new one.");

  // redirect() throws; it must stay outside any try/catch.
  redirect(safeNextPath(formString(formData, "next")));
}

export async function signOut(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect(LOGIN_PATH);
}
