"use client";

import { EyeIcon, FlagIcon, HandshakeIcon, TimerIcon, TrophyIcon } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState, useTransition } from "react";
import { toast } from "sonner";

import { Confetti } from "@/components/brand/confetti";
import { ConfirmDialog } from "@/components/layout/confirm-dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { claimTimeout, playMove, resignGame } from "@/features/omok/actions";
import { OmokBoard, cellName } from "@/features/omok/components/omok-board";
import { STONE_CLASSES } from "@/features/omok/stones";
import { useGameChannel } from "@/features/omok/components/use-game-channel";
import { type Move, initialState, replayMoves } from "@/features/omok/engine";
import {
  OMOK_PATH,
  OUTCOME_LABELS,
  type ResultForViewer,
  canClaimTimeout,
  colorOf,
  isOnTurn,
  opponentName,
  resultFor,
  seatId,
  seatName,
  toMoveColor,
} from "@/features/omok/lobby";
import type { GameColor, GameRow } from "@/features/omok/row";
import { type PlayerDirectory, initialsOf } from "@/features/profile/players";
import { useActionRun } from "@/hooks/use-action-run";
import { cn } from "@/lib/utils";

interface GameRoomProps {
  game: GameRow;
  directory: PlayerDirectory;
  viewerId: string;
}

const TICK_MS = 10_000;

/** An optimistic stone, valid only while the board still has the move count it was placed at. */
interface PendingMove {
  move: Move;
  atCount: number;
}

export function GameRoom({ game: initial, directory, viewerId }: GameRoomProps) {
  const { game, online, connected, refresh } = useGameChannel(initial, viewerId);
  const { pending: acting, run } = useActionRun();
  const [placing, startPlacing] = useTransition();
  const [pendingMove, setPendingMove] = useState<PendingMove | null>(null);
  const [now, setNow] = useState(() => Date.now());
  /** The result card can be dismissed to study the final board. */
  const [resultHiddenFor, setResultHiddenFor] = useState<string | null>(null);

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), TICK_MS);
    return () => clearInterval(timer);
  }, []);

  const moveCount = game?.moves.length ?? 0;

  const state = useMemo(() => {
    if (!game) return initialState(initial.board_size);
    const replayed = replayMoves(game.board_size, game.moves);
    return replayed.ok ? replayed.state : initialState(game.board_size);
  }, [game, initial.board_size]);

  const mine = game ? colorOf(game, viewerId) : null;
  const myTurn = game ? isOnTurn(game, viewerId) : false;
  const toMove = game ? toMoveColor(game) : "black";
  const finished = game?.status === "finished";

  // The tab title says when it is your move, so a player can switch tabs while waiting.
  useEffect(() => {
    const base = document.title.replace(/^● /, "");
    document.title = myTurn ? `● ${base}` : base;
    return () => {
      document.title = base;
    };
  }, [myTurn]);

  // Derived, not synchronised: a confirmed row (new move count) retires the optimistic stone.
  const pending = pendingMove && pendingMove.atCount === moveCount ? pendingMove.move : null;

  const place = useCallback(
    (row: number, col: number) => {
      if (!game || !myTurn || pending) return;
      setPendingMove({ move: [row, col], atCount: moveCount });
      startPlacing(async () => {
        const result = await playMove(game.id, row, col);
        if (result.status === "error") {
          toast.error(result.message);
          setPendingMove(null);
          return;
        }
        void refresh();
      });
    },
    [game, myTurn, pending, moveCount, refresh],
  );

  if (!game) {
    return (
      <div className="rounded-2xl border border-dashed border-border bg-card/40 p-10 text-center">
        <p className="font-heading text-lg font-medium">This game was cancelled.</p>
        <Button className="mt-4" variant="outline" render={<Link href={OMOK_PATH} />}>
          Back to omok
        </Button>
      </div>
    );
  }

  const lastMove = game.moves.length > 0 ? game.moves[game.moves.length - 1]! : null;
  const claimable = canClaimTimeout(game, viewerId, now);
  const result = resultFor(game, viewerId);
  const showResult = finished && resultHiddenFor !== game.id;
  const isDraw = game.outcome === "draw";

  return (
    <div className="flex flex-col gap-4">
      <div className="grid items-center gap-3 sm:grid-cols-[1fr_auto_1fr]">
        {(["black", "white"] as const)
          .map((color, index) => {
            const id = seatId(game, color);
            return (
              <PlayerCard
                key={color}
                color={color}
                name={seatName(game, color)}
                avatarUrl={id ? (directory[id]?.avatarUrl ?? null) : null}
                isYou={mine === color}
                isBot={game.bot_color === color}
                online={id ? online.has(id) : game.bot_color === color}
                onTurn={game.status === "playing" && toMove === color}
                outcome={
                  finished ? (isDraw ? "draw" : game.winner_color === color ? "won" : "lost") : null
                }
                align={index === 0 ? "left" : "right"}
              />
            );
          })
          .flatMap((card, index) =>
            index === 0
              ? [
                  card,
                  <div key="moves" className="text-center">
                    <p className="text-3xl leading-none font-semibold tabular-nums">
                      {game.moves.length}
                    </p>
                    <p className="text-xs text-muted-foreground">moves</p>
                  </div>,
                ]
              : [card],
          )}
      </div>

      {!finished ? (
        <TurnBanner
          game={game}
          mine={mine}
          myTurn={myTurn}
          placing={Boolean(pending) || placing}
          connected={connected}
          opponent={opponentName(game, viewerId)}
        />
      ) : null}

      <div className="relative flex justify-center">
        <OmokBoard
          board={state.board}
          lastMove={lastMove}
          winningLine={state.winningLine}
          ghostColor={myTurn && !pending ? mine : null}
          pending={pending}
          active={myTurn && !pending}
          finished={finished}
          disabled={!myTurn || Boolean(pending) || placing || acting}
          onPlace={place}
        />
        {showResult ? (
          <ResultCard game={game} result={result} onShowBoard={() => setResultHiddenFor(game.id)} />
        ) : null}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground" aria-live="polite">
          {lastMove ? `Last move ${cellName(lastMove[0], lastMove[1])}` : "No moves yet"}
          {finished && game.outcome ? ` · ended by ${OUTCOME_LABELS[game.outcome]}` : ""}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          {claimable ? (
            <Button
              variant="outline"
              disabled={acting}
              onClick={() =>
                run(
                  () => claimTimeout(game.id),
                  () => void refresh(),
                )
              }
            >
              <TimerIcon data-icon="inline-start" /> Claim win
            </Button>
          ) : null}
          {game.status === "playing" && mine ? (
            <ConfirmDialog
              trigger={
                <Button variant="outline" className="text-destructive" disabled={acting}>
                  <FlagIcon data-icon="inline-start" /> Resign
                </Button>
              }
              title="Resign this game?"
              description="Your opponent is recorded as the winner. This cannot be undone."
              pending={acting}
              confirmLabel="Resign"
              pendingLabel="Resigning…"
              cancelLabel="Keep playing"
              onConfirm={(close) =>
                run(
                  () => resignGame(game.id),
                  () => {
                    close();
                    void refresh();
                  },
                )
              }
            />
          ) : null}
          {finished && !showResult ? (
            <Button variant="outline" onClick={() => setResultHiddenFor(null)}>
              <TrophyIcon data-icon="inline-start" /> Show result
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  );
}

/** Big, unmissable turn state above the board. */
function TurnBanner({
  game,
  mine,
  myTurn,
  placing,
  connected,
  opponent,
}: {
  game: GameRow;
  mine: GameColor | null;
  myTurn: boolean;
  placing: boolean;
  connected: boolean;
  opponent: string | null;
}) {
  if (game.status === "waiting") {
    return (
      <Banner tone="muted">
        <LiveDot className="bg-muted-foreground" />
        {game.invited_id
          ? "Waiting for your friend to accept. The board starts by itself."
          : "Waiting for an opponent to join. The board starts by itself."}
      </Banner>
    );
  }
  if (!connected) {
    return (
      <Banner tone="muted">
        <LiveDot className="bg-muted-foreground" />
        Reconnecting…
      </Banner>
    );
  }
  if (!mine) {
    return (
      <Banner tone="muted">
        <EyeIcon className="size-4" aria-hidden="true" />
        Spectating · {toMoveColor(game)} to move
      </Banner>
    );
  }
  if (myTurn) {
    return (
      <Banner tone="brand">
        <LiveDot className="bg-white" />
        {placing ? "Placing your stone…" : "Your move"}
        <span className="font-normal opacity-80">· you are {mine}, tap a cell</span>
      </Banner>
    );
  }
  return (
    <Banner tone="muted">
      <LiveDot className="bg-muted-foreground" />
      {game.bot_color ? "The bot is thinking…" : `Waiting for ${opponent ?? "your opponent"}`}
      <span className="font-normal opacity-80">· you are {mine}</span>
    </Banner>
  );
}

function Banner({ tone, children }: { tone: "brand" | "muted"; children: React.ReactNode }) {
  return (
    <div
      role="status"
      className={cn(
        "mx-auto flex w-full max-w-[min(100%,70vh)] items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-medium transition-colors duration-300",
        tone === "brand"
          ? "animate-omok-pulse bg-brand text-white shadow-md"
          : "border border-border bg-card text-muted-foreground",
      )}
    >
      {children}
    </div>
  );
}

function LiveDot({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn("size-2 shrink-0 animate-omok-blink rounded-full", className)}
    />
  );
}

/** Overlay on the finished board: who won and how. New games start from the hub. */
function ResultCard({
  game,
  result,
  onShowBoard,
}: {
  game: GameRow;
  result: ResultForViewer | null;
  onShowBoard: () => void;
}) {
  const how = game.outcome ? OUTCOME_LABELS[game.outcome] : "";
  const winnerColor = game.winner_color;
  const headline =
    result === "won"
      ? "You won!"
      : result === "lost"
        ? "You lost"
        : result === "draw" || game.outcome === "draw"
          ? "Draw"
          : `${winnerColor === "black" ? "Black" : "White"} won`;
  const tone = result === "won" ? "won" : result === "lost" ? "lost" : "draw";

  return (
    <div className="absolute inset-0 z-20 flex items-center justify-center rounded-xl bg-background/70 p-4 backdrop-blur-[3px]">
      {tone === "won" ? <Confetti /> : null}
      <div
        className={cn(
          "relative z-40 w-full max-w-sm animate-omok-rise rounded-3xl border bg-card p-6 text-center shadow-2xl",
          tone === "won" ? "border-success/60" : "border-border",
        )}
      >
        <div className="mx-auto mb-3 flex size-16 items-center justify-center rounded-full bg-muted">
          {tone === "draw" ? (
            <HandshakeIcon className="size-8 text-muted-foreground" aria-hidden="true" />
          ) : tone === "won" ? (
            <TrophyIcon className="size-8 text-success" aria-hidden="true" />
          ) : winnerColor ? (
            <span
              aria-hidden="true"
              className={cn("size-9 rounded-full shadow-md", STONE_CLASSES[winnerColor])}
            />
          ) : null}
        </div>
        <h2 className="text-3xl font-semibold tracking-tight">{headline}</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {how ? `Decided by ${how}` : ""}
          {game.moves.length > 0 ? ` · ${game.moves.length} moves` : ""}
        </p>
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          <Button render={<Link href={OMOK_PATH} />}>New match</Button>
          <Button variant="outline" onClick={onShowBoard}>
            <EyeIcon data-icon="inline-start" /> Show board
          </Button>
        </div>
      </div>
    </div>
  );
}

function PlayerCard({
  color,
  name,
  avatarUrl,
  isYou,
  isBot,
  online,
  onTurn,
  outcome,
  align,
}: {
  color: GameColor;
  name: string | null;
  avatarUrl: string | null;
  isYou: boolean;
  isBot: boolean;
  online: boolean;
  onTurn: boolean;
  /** Set once the game is over. */
  outcome: ResultForViewer | null;
  align: "left" | "right";
}) {
  const won = outcome === "won";
  const lost = outcome === "lost";

  return (
    <div
      className={cn(
        "relative flex items-center gap-3 rounded-2xl border bg-card px-3.5 py-2.5 transition-all duration-500",
        align === "right" && "sm:flex-row-reverse sm:text-right",
        onTurn ? "animate-omok-pulse border-brand" : "border-border",
        won &&
          "border-success bg-success/10 shadow-[0_0_0_3px_color-mix(in_oklab,var(--color-success)_25%,transparent)]",
        lost && "opacity-55 grayscale",
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          "size-7 shrink-0 rounded-full shadow-[0_1px_3px_rgba(0,0,0,0.4)] transition-transform duration-500",
          STONE_CLASSES[color],
          onTurn && "scale-110",
        )}
      />
      {name ? (
        <Avatar className="size-8">
          {avatarUrl ? <AvatarImage src={avatarUrl} alt="" /> : null}
          <AvatarFallback>{isBot ? "AI" : initialsOf(name)}</AvatarFallback>
        </Avatar>
      ) : null}
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium">
          {name ?? "Waiting for a player…"}
          {isYou ? <span className="ml-1 text-xs text-muted-foreground">(you)</span> : null}
        </p>
        <p className={cn("text-xs", onTurn ? "font-medium text-brand" : "text-muted-foreground")}>
          {color === "black" ? "Black" : "White"}
          {won
            ? " · winner"
            : lost
              ? " · lost"
              : outcome === "draw"
                ? " · draw"
                : onTurn
                  ? " · to move"
                  : ""}
        </p>
      </div>
      {won ? (
        <TrophyIcon className="size-5 shrink-0 text-success" aria-label="Winner" />
      ) : (
        <span
          role="img"
          aria-label={online ? "online" : "offline"}
          title={online ? "Online" : "Offline"}
          className={cn("size-2 shrink-0 rounded-full", online ? "bg-success" : "bg-border")}
        />
      )}
    </div>
  );
}
