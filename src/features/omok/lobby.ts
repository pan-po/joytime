/**
 * Pure helpers that read a `GameRow` from one player's point of view.
 * Shared by the hub, the board and the Server Actions.
 */
import { BLACK, colorToMove } from "./engine";
import type { BotLevel, GameColor, GameOutcome, GameRow } from "./row";

export const OMOK_PATH = "/games/omok";

/** How long the player on turn may be silent before the opponent can claim the win. */
export const TIMEOUT_CLAIM_MS = 5 * 60 * 1000;

export const BOT_LEVEL_LABELS: Record<BotLevel, string> = {
  easy: "Easy",
  normal: "Normal",
  hard: "Hard",
};

export function botName(level: BotLevel): string {
  return `Bot · ${BOT_LEVEL_LABELS[level]}`;
}

export function isBotGame(game: Pick<GameRow, "bot_color">): boolean {
  return game.bot_color !== null;
}

export function colorOf(game: GameRow, userId: string): GameColor | null {
  if (game.black_id === userId) return "black";
  if (game.white_id === userId) return "white";
  return null;
}

export function isParticipant(game: GameRow, userId: string): boolean {
  return colorOf(game, userId) !== null;
}

/** Colour whose turn it is, from the move count alone (black plays first). */
export function toMoveColor(game: GameRow): GameColor {
  return colorToMove(game.moves.length) === BLACK ? "black" : "white";
}

export function isOnTurn(game: GameRow, userId: string): boolean {
  if (game.status !== "playing") return false;
  const mine = colorOf(game, userId);
  return mine !== null && mine === toMoveColor(game);
}

export function opponentColor(color: GameColor): GameColor {
  return color === "black" ? "white" : "black";
}

export function seatName(game: GameRow, color: GameColor): string | null {
  return color === "black" ? game.black_name : game.white_name;
}

export function seatId(game: GameRow, color: GameColor): string | null {
  return color === "black" ? game.black_id : game.white_id;
}

/** The other side's name snapshot, or null while that seat is empty or the viewer is not seated. */
export function opponentName(game: GameRow, userId: string): string | null {
  const mine = colorOf(game, userId);
  if (!mine) return null;
  return seatName(game, opponentColor(mine));
}

export interface LobbyGroups {
  yourTurn: GameRow[];
  theirTurn: GameRow[];
  /** Games the viewer created that nobody has joined yet. */
  waitingForOpponent: GameRow[];
  /** Other people's open games the viewer may join. */
  open: GameRow[];
  /** Other people's games that invite the viewer specifically. */
  invites: GameRow[];
  /** Finished games the viewer played, newest first. */
  finished: GameRow[];
}

export function groupGames(games: readonly GameRow[], userId: string): LobbyGroups {
  const groups: LobbyGroups = {
    yourTurn: [],
    theirTurn: [],
    waitingForOpponent: [],
    open: [],
    invites: [],
    finished: [],
  };

  for (const game of games) {
    if (game.status === "finished") {
      if (isParticipant(game, userId)) groups.finished.push(game);
    } else if (game.status === "playing") {
      if (!isParticipant(game, userId)) continue;
      (isOnTurn(game, userId) ? groups.yourTurn : groups.theirTurn).push(game);
    } else if (game.creator_id === userId) {
      groups.waitingForOpponent.push(game);
    } else if (game.invited_id === userId) {
      groups.invites.push(game);
    } else if (game.invited_id === null) {
      groups.open.push(game);
    }
  }

  groups.finished.sort((a, b) => timestamp(b.finished_at) - timestamp(a.finished_at));
  return groups;
}

function timestamp(iso: string | null): number {
  return iso ? Date.parse(iso) : 0;
}

export interface PlayerRecord {
  played: number;
  won: number;
  lost: number;
  drawn: number;
}

export type ResultForViewer = "won" | "lost" | "draw";

/** How a finished game ended for `userId`; null for games they did not play or that are not over. */
export function resultFor(game: GameRow, userId: string): ResultForViewer | null {
  if (game.status !== "finished") return null;
  const mine = colorOf(game, userId);
  if (!mine) return null;
  if (game.outcome === "draw" || game.winner_color === null) return "draw";
  return game.winner_color === mine ? "won" : "lost";
}

export function recordFor(games: readonly GameRow[], userId: string): PlayerRecord {
  const record: PlayerRecord = { played: 0, won: 0, lost: 0, drawn: 0 };
  for (const game of games) {
    const result = resultFor(game, userId);
    if (!result) continue;
    record.played += 1;
    if (result === "won") record.won += 1;
    else if (result === "lost") record.lost += 1;
    else record.drawn += 1;
  }
  return record;
}

/** When the clock for a timeout claim started: the last move, or the start of the game. */
export function turnStartedAt(game: GameRow): number | null {
  const iso = game.last_move_at ?? game.started_at;
  return iso ? Date.parse(iso) : null;
}

/**
 * The player who is waiting may claim the win once the player on turn has
 * been silent for `TIMEOUT_CLAIM_MS`. Never available to the player on turn,
 * and never against the bot, which answers inside the same request.
 */
export function canClaimTimeout(game: GameRow, userId: string, nowMs: number): boolean {
  if (game.status !== "playing" || isBotGame(game)) return false;
  if (!isParticipant(game, userId) || isOnTurn(game, userId)) return false;
  const since = turnStartedAt(game);
  return since !== null && nowMs - since >= TIMEOUT_CLAIM_MS;
}

export const OUTCOME_LABELS: Record<GameOutcome, string> = {
  five: "five in a row",
  draw: "board full",
  resign: "resignation",
  timeout: "timeout",
};
