"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo } from "react";

import { createClient } from "@/lib/supabase/client";

/** Several row changes in quick succession (a join, then a start) cost one refresh. */
const REFRESH_DELAY_MS = 400;

/**
 * Keeps the omok hub current for everyone who has it open. A database trigger
 * posts a cue to the private topic `lobby:omok` whenever a game row changes;
 * this re-renders the page through the router, so the list is always re-read
 * through RLS as the viewer. Renders nothing.
 */
export function LiveLobby() {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);

  useEffect(() => {
    let cancelled = false;
    let joinedBefore = false;
    let timer: ReturnType<typeof setTimeout> | null = null;

    const refreshSoon = () => {
      if (timer) return;
      timer = setTimeout(() => {
        timer = null;
        router.refresh();
      }, REFRESH_DELAY_MS);
    };

    const channel = supabase
      .channel("lobby:omok", { config: { private: true } })
      .on("broadcast", { event: "change" }, refreshSoon);

    void (async () => {
      await supabase.realtime.setAuth();
      if (cancelled) return;
      channel.subscribe((status) => {
        if (status !== "SUBSCRIBED") return;
        // A rejoin after a dropped socket may have missed cues; catch up once.
        if (joinedBefore) refreshSoon();
        joinedBefore = true;
      });
    })();

    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
      void supabase.removeChannel(channel);
    };
  }, [supabase, router]);

  return null;
}
