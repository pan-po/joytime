import "server-only";

import { cache } from "react";

import { createClient } from "@/lib/supabase/server";
import type { ProfileRow } from "@/lib/supabase/types";

import { type PlayerDirectory, buildDirectory } from "./players";

/** The signed-in user's own profile row, or null before the trigger has run. */
export const getOwnProfile = cache(async (userId: string): Promise<ProfileRow | null> => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw error;
  return data;
});

/** Every account's name and avatar, for showing who is who in games. */
export async function listPlayerDirectory(): Promise<PlayerDirectory> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("profiles").select("*");
  if (error) throw error;
  return buildDirectory(data);
}
