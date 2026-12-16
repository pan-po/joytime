import "server-only";

import { redirect } from "next/navigation";
import { cache } from "react";

import { createClient } from "@/lib/supabase/server";
import { LOGIN_PATH } from "@/proxy";

export interface CurrentUser {
  id: string;
  email: string | null;
}

/**
 * Data Access Layer entry point for the signed-in user.
 * Memoised per request with React `cache` so layouts and pages share one lookup.
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  return { id: user.id, email: user.email ?? null };
});

export class UnauthorizedError extends Error {
  constructor(message = "You must be signed in to do that.") {
    super(message);
    this.name = "UnauthorizedError";
  }
}

/** For pages/layouts: redirects anonymous users to login and back afterwards. */
export async function requireUser(nextPath: string): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect(`${LOGIN_PATH}?next=${encodeURIComponent(nextPath)}`);
  return user;
}

/** For Server Actions: throws instead of redirecting so the form can show the error. */
export async function requireSignedIn(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) throw new UnauthorizedError();
  return user;
}
