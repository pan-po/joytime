/**
 * The computer opponent: a thin policy over the alpha-beta search in `ai.ts`.
 * Pure and synchronous so the Server Action can answer a human move in the
 * same request. Depth and width set the strength; "easy" also picks among
 * its top few candidates at random so it feels beatable.
 */
import { type SuggestOptions, suggestMoves } from "./ai";
import { type Board, type Color, type Move } from "./engine";
import type { BotLevel } from "./row";

interface LevelProfile extends Required<Pick<SuggestOptions, "depth" | "width">> {
  /** How many of the best moves the bot chooses between (1 = always the best). */
  choice: number;
}

const LEVELS: Record<BotLevel, LevelProfile> = {
  easy: { depth: 2, width: 6, choice: 3 },
  normal: { depth: 4, width: 8, choice: 1 },
  hard: { depth: 6, width: 10, choice: 1 },
};

/**
 * The bot's reply for `color` on `board`, or null when the board is full.
 * `random` is injected so tests can pin the "easy" choice.
 */
export function chooseBotMove(
  board: Board,
  color: Color,
  level: BotLevel,
  random: () => number = Math.random,
): Move | null {
  const profile = LEVELS[level];
  const suggestions = suggestMoves(board, color, {
    depth: profile.depth,
    width: profile.width,
    limit: profile.choice,
  });
  if (suggestions.length === 0) return null;

  // A forced win or a must-block is never gambled away, even on easy.
  const best = suggestions[0];
  const decisive = suggestions.filter((s) => s.score === best.score && s.score >= 500_000);
  const pool = decisive.length > 0 ? decisive : suggestions;
  const pick = pool[Math.min(pool.length - 1, Math.floor(random() * pool.length))];
  return [pick.row, pick.col];
}
