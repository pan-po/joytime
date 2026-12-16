/**
 * The typed shape of a `games` row. PostgREST returns enums as `string` and
 * `moves` as `Json`; everything that reads a row narrows it here once, so the
 * rest of the feature works with real unions and a validated move list.
 */
import { z } from "zod";

import type { GameRowRaw } from "@/lib/supabase/types";

import { BOARD_SIZE_MAX, type Move } from "./engine";

export const GAME_COLORS = ["black", "white"] as const;
export type GameColor = (typeof GAME_COLORS)[number];

export const GAME_STATUSES = ["waiting", "playing", "finished"] as const;
export type GameStatus = (typeof GAME_STATUSES)[number];

export const GAME_OUTCOMES = ["five", "draw", "resign", "timeout"] as const;
export type GameOutcome = (typeof GAME_OUTCOMES)[number];

export const BOT_LEVELS = ["easy", "normal", "hard"] as const;
export type BotLevel = (typeof BOT_LEVELS)[number];

export interface GameRow extends Omit<
  GameRowRaw,
  "moves" | "status" | "outcome" | "winner_color" | "bot_color" | "bot_level"
> {
  moves: Move[];
  status: GameStatus;
  outcome: GameOutcome | null;
  winner_color: GameColor | null;
  bot_color: GameColor | null;
  bot_level: BotLevel | null;
}

const coordinate = z
  .number()
  .int()
  .min(0)
  .max(BOARD_SIZE_MAX - 1);

const movesSchema = z.array(z.tuple([coordinate, coordinate]));

const narrowSchema = z.object({
  moves: movesSchema,
  status: z.enum(GAME_STATUSES),
  outcome: z.enum(GAME_OUTCOMES).nullable(),
  winner_color: z.enum(GAME_COLORS).nullable(),
  bot_color: z.enum(GAME_COLORS).nullable(),
  bot_level: z.enum(BOT_LEVELS).nullable(),
});

/** Narrow a raw row. Throws on a row the database constraints should never allow. */
export function toGameRow(raw: GameRowRaw): GameRow {
  const narrowed = narrowSchema.parse(raw);
  return { ...raw, ...narrowed, moves: narrowed.moves.map(([r, c]) => [r, c] as const) };
}

export function toGameRows(raws: readonly GameRowRaw[]): GameRow[] {
  return raws.map(toGameRow);
}
