import { z } from "zod";

import { BOARD_SIZE_DEFAULT, BOARD_SIZE_MAX, BOARD_SIZE_MIN } from "./engine";
import { BOT_LEVELS, GAME_COLORS } from "./row";

export const MATCH_MODES = ["bot", "open", "invite"] as const;
export type MatchMode = (typeof MATCH_MODES)[number];

/** HTML forms send `""` for untouched fields; treat that as "use the default". */
const emptyToUndefined = (value: unknown): unknown => (value === "" ? undefined : value);

export const createMatchSchema = z
  .object({
    mode: z.enum(MATCH_MODES),
    boardSize: z.preprocess(
      emptyToUndefined,
      z.coerce
        .number()
        .int("Board size must be a whole number")
        .min(BOARD_SIZE_MIN, `Smallest board is ${BOARD_SIZE_MIN}`)
        .max(BOARD_SIZE_MAX, `Largest board is ${BOARD_SIZE_MAX}`)
        .default(BOARD_SIZE_DEFAULT),
    ),
    /** The colour the creator plays. Black always moves first. */
    color: z.preprocess(emptyToUndefined, z.enum(GAME_COLORS).default("black")),
    botLevel: z.preprocess(emptyToUndefined, z.enum(BOT_LEVELS).default("normal")),
    /** A friend's display name or email; only read for `invite`. */
    opponent: z.preprocess(emptyToUndefined, z.string().trim().max(254).default("")),
  })
  .check((ctx) => {
    if (ctx.value.mode === "invite" && ctx.value.opponent.length === 0) {
      ctx.issues.push({
        code: "custom",
        path: ["opponent"],
        message: "Enter your friend's name or email",
        input: ctx.value.opponent,
      });
    }
  });

export type CreateMatchPayload = z.output<typeof createMatchSchema>;

export const gameIdSchema = z.uuid();

const coordinate = z
  .number()
  .int()
  .min(0)
  .max(BOARD_SIZE_MAX - 1);

export const moveSchema = z.object({ row: coordinate, col: coordinate });
