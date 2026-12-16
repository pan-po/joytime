import "server-only";

import { createClient } from "@/lib/supabase/server";

import { type GameRow, toGameRow, toGameRows } from "./row";

/**
 * Games the viewer may see, newest first. RLS already limits this to games
 * they take part in, their invites and open games. Private data, never cached.
 */
export async function listGamesForViewer(): Promise<GameRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("games")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) throw error;
  return toGameRows(data);
}

/** One game, or null when it does not exist or RLS hides it from the viewer. */
export async function getGameForViewer(id: string): Promise<GameRow | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("games").select("*").eq("id", id).maybeSingle();
  if (error) throw error;
  return data ? toGameRow(data) : null;
}

/** Finished games the viewer took a seat in, newest first. */
export async function listFinishedForViewer(userId: string, limit?: number): Promise<GameRow[]> {
  const supabase = await createClient();
  let query = supabase
    .from("games")
    .select("*")
    .eq("status", "finished")
    .or(`black_id.eq.${userId},white_id.eq.${userId}`)
    .order("finished_at", { ascending: false });
  if (limit) query = query.limit(limit);
  const { data, error } = await query;
  if (error) throw error;
  return toGameRows(data);
}
