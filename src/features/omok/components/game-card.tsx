"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";

import { Badge } from "@/components/ui/badge";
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
        "flex items-center gap-3 rounded-xl border border-border bg-card p-4",
        yourTurn && "border-brand/60 bg-brand/5",
      )}
    >
      <BoardThumb size={game.board_size} />
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">{title}</p>
        <p className="text-xs text-muted-foreground">
          {game.board_size} × {game.board_size} · move {game.moves.length} · {seat}
          {isBotGame(game) ? " · vs bot" : ""}
        </p>
      </div>
      {game.status === "playing" ? (
        <>
          {yourTurn ? (
            <Badge className="bg-brand text-white">Your move</Badge>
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
  );
}

/** Tiny grid that hints at the board size. */
function BoardThumb({ size }: { size: number }) {
  const lines = Math.min(6, Math.max(3, Math.round(size / 4)));
  return (
    <div
      aria-hidden="true"
      className="size-11 shrink-0 rounded-md border border-foreground/30 bg-muted"
      style={{
        backgroundImage:
          "linear-gradient(var(--grid-line) 1px, transparent 1px), linear-gradient(90deg, var(--grid-line) 1px, transparent 1px)",
        backgroundSize: `${100 / lines}% ${100 / lines}%`,
      }}
    />
  );
}
