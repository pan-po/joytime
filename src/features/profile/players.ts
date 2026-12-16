/**
 * Pure helpers for showing who is who. Game rows snapshot names for
 * durability; the directory is what the screen shows.
 */
import type { ProfileRow } from "@/lib/supabase/types";

import { NAME_MIN } from "./schema";

export interface PlayerProfile {
  id: string;
  name: string;
  avatarUrl: string | null;
}

/** Plain object so it can cross the server → client boundary. */
export type PlayerDirectory = Record<string, PlayerProfile>;

/** True once the player has chosen a name; the app insists on it. */
export function hasDisplayName(row: Pick<ProfileRow, "display_name"> | null): boolean {
  return Boolean(row?.display_name && row.display_name.trim().length >= NAME_MIN);
}

/** Fallback shown before a name is set: the part of the email before the @. */
export function emailLocalPart(email: string | null): string {
  if (!email) return "Someone";
  const at = email.indexOf("@");
  return at > 0 ? email.slice(0, at) : email;
}

export function profileOf(row: ProfileRow): PlayerProfile {
  return {
    id: row.user_id,
    name: row.display_name ?? emailLocalPart(row.email),
    avatarUrl: row.avatar_url,
  };
}

export function buildDirectory(rows: readonly ProfileRow[]): PlayerDirectory {
  const directory: PlayerDirectory = {};
  for (const row of rows) directory[row.user_id] = profileOf(row);
  return directory;
}

/** One or two letters for the avatar fallback. */
export function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}
