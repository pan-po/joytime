"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import { type GameRow, toGameRow } from "@/features/omok/row";
import { createClient } from "@/lib/supabase/client";

export interface GameChannelState {
  /** Latest row we know of; starts with the server-rendered one. Null once deleted. */
  game: GameRow | null;
  /** User ids currently present on the channel. */
  online: ReadonlySet<string>;
  /** True once the private channel is joined. */
  connected: boolean;
  /** Pull the row again through RLS (used after a move and after reconnects). */
  refresh: () => Promise<void>;
}

/**
 * Live view of one game. The database trigger broadcasts every row change to
 * the private topic `game:<id>`; each broadcast is a cue to re-read the row
 * through RLS, so the browser never trusts a payload another client could
 * have sent. Presence tracks who is on the page.
 */
export function useGameChannel(initial: GameRow, userId: string): GameChannelState {
  const supabase = useMemo(() => createClient(), []);
  const [game, setGame] = useState<GameRow | null>(initial);
  const [online, setOnline] = useState<ReadonlySet<string>>(() => new Set([userId]));
  const [connected, setConnected] = useState(false);
  const gameId = initial.id;

  const refresh = useCallback(async () => {
    const { data } = await supabase.from("games").select("*").eq("id", gameId).maybeSingle();
    if (!data) return;
    const next = toGameRow(data);
    setGame((current) => (isNewerThan(next, current) ? next : current));
  }, [supabase, gameId]);

  useEffect(() => {
    let cancelled = false;
    const channel = supabase.channel(`game:${gameId}`, {
      config: { private: true, presence: { key: userId, enabled: true } },
    });

    channel
      .on("broadcast", { event: "UPDATE" }, () => void refresh())
      .on("broadcast", { event: "INSERT" }, () => void refresh())
      .on("broadcast", { event: "DELETE" }, () => setGame(null))
      .on("presence", { event: "sync" }, () => {
        setOnline(new Set(Object.keys(channel.presenceState())));
      });

    void (async () => {
      // Private channels need the user's JWT on the socket before joining.
      await supabase.realtime.setAuth();
      if (cancelled) return;
      channel.subscribe(async (status) => {
        if (status === "SUBSCRIBED") {
          setConnected(true);
          await channel.track({ userId, at: Date.now() });
          void refresh();
        } else if (status === "CLOSED" || status === "CHANNEL_ERROR" || status === "TIMED_OUT") {
          setConnected(false);
        }
      });
    })();

    return () => {
      cancelled = true;
      void supabase.removeChannel(channel);
    };
  }, [supabase, gameId, userId, refresh]);

  return { game, online, connected, refresh };
}

/** Never let a slow fetch roll the board back behind a newer one. */
function isNewerThan(next: GameRow, current: GameRow | null): boolean {
  if (!current) return true;
  if (next.moves.length !== current.moves.length) return next.moves.length > current.moves.length;
  return (
    next.status !== current.status ||
    next.outcome !== current.outcome ||
    next.white_id !== current.white_id ||
    next.black_id !== current.black_id
  );
}
