"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";

import { Badge } from "@/components/ui/badge";
import { STONE_CLASSES } from "@/features/omok/stones";
import { Button } from "@/components/ui/button";
import { cancelGame, joinGame } from "@/features/omok/actions";
import {
  OMOK_PATH,
  colorOf,
  isBotGame,
  isOnTurn,
  opponentName,
  seatName,
} from "@/features/omok/lobby";
import type { GameRow } from "@/features/omok/row";
import { useActionRun } from "@/hooks/use-action-run";
import { cn } from "@/lib/utils";

interface GameCardProps {
  game: GameRow;
  viewerId: string;
}

/** One hub row: who you play, board size, move count and the one action that fits. */
export function GameCard({ game, viewerId }: GameCardProps) {
  const router = useRouter();
  const { pending, run } = useActionRun();
  const mine = colorOf(game, viewerId);
  const yourTurn = isOnTurn(game, viewerId);
  const isCreator = game.creator_id === viewerId;
  const href = `${OMOK_PATH}/${game.id}`;

  const creatorName = seatName(game, game.black_id === game.creator_id ? "black" : "white");
  const title =
    game.status === "waiting"
      ? isCreator
        ? game.invited_id
          ? "Waiting for your friend"
          : "Waiting for an opponent"
        : `${creatorName ?? "Someone"} is waiting`
      : `vs ${opponentName(game, viewerId) ?? "—"}`;

  const seat = mine
    ? `you are ${mine}`
    : game.black_id === null
      ? "you would play black"
      : "you would play white";

  return (
    <div
      className={cn(
        "flex lift flex-wrap items-center gap-3 rounded-2xl bg-card p-4 ring-1 ring-border",
        yourTurn && "bg-brand/10 ring-brand/60",
      )}
    >
      <BoardThumb
        size={game.board_size}
        stone={mine ?? (game.black_id === null ? "black" : "white")}
      />
      <div className="min-w-0 flex-1 basis-40">
        <p className="truncate font-medium">{title}</p>
        <p className="text-xs text-muted-foreground">
          {game.board_size} × {game.board_size} · move {game.moves.length} · {seat}
          {isBotGame(game) ? " · vs bot" : ""}
        </p>
      </div>
      <div className="ml-auto flex items-center gap-2">
        {game.status === "playing" ? (
          <>
            {yourTurn ? (
              <Badge className="animate-omok-pulse bg-brand text-white">Your move</Badge>
            ) : (
              <Badge variant="secondary">{isBotGame(game) ? "Bot's move" : "Their move"}</Badge>
            )}
            <Button size="sm" variant="outline" render={<Link href={href} />}>
              Open
            </Button>
          </>
        ) : isCreator ? (
          <>
            <Button size="sm" variant="outline" render={<Link href={href} />}>
              Open
            </Button>
            <Button
              size="sm"
              variant="ghost"
              disabled={pending}
              onClick={() => run(() => cancelGame(game.id))}
            >
              Cancel
            </Button>
          </>
        ) : (
          <Button
            size="sm"
            disabled={pending}
            onClick={() =>
              run(
                () => joinGame(game.id),
                () => router.push(href),
              )
            }
          >
            {game.invited_id === viewerId ? "Accept" : "Join"}
          </Button>
        )}
      </div>
    </div>
  );
}

/** Tiny wooden grid that hints at the board size, with the viewer's stone on it. */
function BoardThumb({ size, stone }: { size: number; stone: "black" | "white" }) {
  const lines = Math.min(6, Math.max(3, Math.round(size / 4)));
  return (
    <div
      aria-hidden="true"
      className="relative size-12 shrink-0 rounded-lg border border-black/30 bg-[#8a6a42] shadow-md"
      style={{
        backgroundImage:
          "linear-gradient(rgba(0,0,0,0.2) 1px, transparent 1px), linear-gradient(90deg, rgba(0,0,0,0.2) 1px, transparent 1px)",
        backgroundSize: `${100 / lines}% ${100 / lines}%`,
      }}
    >
      <span
        className={cn(
          "absolute top-1/2 left-1/2 size-5 -translate-1/2 rounded-full shadow-[0_1px_2px_rgba(0,0,0,0.4)]",
          STONE_CLASSES[stone],
        )}
      />
    </div>
  );
}
