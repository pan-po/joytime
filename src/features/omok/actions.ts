"use server";

import { revalidatePath } from "next/cache";

import { emailLocalPart } from "@/features/profile/players";
import { getOwnProfile } from "@/features/profile/queries";
import { type ActionResult, errorResult, successResult, zodFieldErrors } from "@/lib/action-result";
import { createClient } from "@/lib/supabase/server";
import type { GameRowRaw } from "@/lib/supabase/types";
import { ActionError, toErrorResult } from "@/server/action-error";
import { type CurrentUser, requireSignedIn } from "@/server/auth";
import { formDataToObject } from "@/server/form-data";
import { serviceClientOrError } from "@/server/service-client";

import { chooseBotMove } from "./bot";
import { BLACK, type GameState, type Move, type MoveError, applyMove, replayMoves } from "./engine";
import { OMOK_PATH, botName, canClaimTimeout, colorOf, isOnTurn, opponentColor } from "./lobby";
import { type GameColor, type GameRow, toGameRow } from "./row";
import { createMatchSchema, gameIdSchema, moveSchema } from "./schema";

export interface GameRef {
  id: string;
}

/**
 * Start a match. Three shapes from one form:
 * - bot: seats the creator and the computer and starts at once;
 * - open: a waiting row anyone may join;
 * - invite: a waiting row only the named friend may join.
 */
export async function createMatch(
  _prev: ActionResult<GameRef>,
  formData: FormData,
): Promise<ActionResult<GameRef>> {
  try {
    const user = await requireSignedIn();
    const parsed = createMatchSchema.safeParse(formDataToObject(formData));
    if (!parsed.success) {
      return errorResult("Please fix the highlighted fields.", zodFieldErrors(parsed.error));
    }
    const { mode, boardSize, color, botLevel, opponent } = parsed.data;
    const myName = await displayNameOf(user);
    const seat =
      color === "black"
        ? { black_id: user.id, black_name: myName }
        : { white_id: user.id, white_name: myName };

    if (mode === "bot") {
      const botSide = opponentColor(color);
      const botSeat =
        botSide === "black" ? { black_name: botName(botLevel) } : { white_name: botName(botLevel) };
      // The bot opens when it plays black: the centre, same as its search would choose.
      const centre = Math.floor(boardSize / 2);
      const moves: Move[] = botSide === "black" ? [[centre, centre]] : [];
      const now = new Date().toISOString();
      const id = await insertGame(user, {
        board_size: boardSize,
        status: "playing",
        ...seat,
        ...botSeat,
        bot_color: botSide,
        bot_level: botLevel,
        moves: moves.map(([r, c]) => [r, c]),
        started_at: now,
        last_move_at: now,
      });
      revalidate(id);
      return successResult("Game on. Black moves first.", { id });
    }

    let invitedId: string | null = null;
    if (mode === "invite") {
      const friend = await findFriend(opponent);
      if (!friend) {
        return errorResult("No player with that name or email.", {
          opponent: ["Not found. Ask them to sign in once first."],
        });
      }
      if (friend === user.id) {
        return errorResult("Pick someone else to play against.", { opponent: ["That is you"] });
      }
      invitedId = friend;
    }

    const id = await insertGame(user, { board_size: boardSize, ...seat, invited_id: invitedId });
    revalidate(id);
    return successResult(
      mode === "invite"
        ? "Invitation sent. Waiting for your friend."
        : "Game created. Waiting for an opponent.",
      { id },
    );
  } catch (error) {
    return toErrorResult(error);
  }
}

/** Creator removes a game nobody joined. Not recorded. */
export async function cancelGame(id: string): Promise<ActionResult> {
  try {
    const user = await requireSignedIn();
    const game = await loadGame(id);
    if (game.creator_id !== user.id) return errorResult("Only the creator can cancel a game.");
    if (game.status !== "waiting") return errorResult("The game has already started.");

    const service = serviceClientOrError("Games");
    const { error } = await service
      .from("games")
      .delete()
      .eq("id", game.id)
      .eq("status", "waiting");
    if (error) throw error;

    revalidate(game.id);
    return successResult("Game cancelled.");
  } catch (error) {
    return toErrorResult(error);
  }
}

/** Take the empty seat in a waiting game. */
export async function joinGame(id: string): Promise<ActionResult<GameRef>> {
  try {
    const user = await requireSignedIn();
    const game = await loadGame(id);
    if (game.status !== "waiting") return errorResult("That game already has two players.");
    if (game.creator_id === user.id)
      return errorResult("You created this game; wait for an opponent.");
    if (game.invited_id && game.invited_id !== user.id) {
      return errorResult("That game is reserved for someone else.");
    }

    const myName = await displayNameOf(user);
    const seat =
      game.black_id === null
        ? { black_id: user.id, black_name: myName }
        : { white_id: user.id, white_name: myName };
    const now = new Date().toISOString();

    const service = serviceClientOrError("Games");
    const { data, error } = await service
      .from("games")
      .update({ ...seat, status: "playing", started_at: now, last_move_at: now })
      .eq("id", game.id)
      .eq("status", "waiting")
      .select("id");
    if (error) throw error;
    if (data.length === 0) return errorResult("Someone else joined first.");

    revalidate(game.id);
    return successResult("You are in. Black moves first.", { id: game.id });
  } catch (error) {
    return toErrorResult(error);
  }
}

const MOVE_ERRORS: Record<MoveError, string> = {
  out_of_bounds: "That cell is off the board.",
  occupied: "That cell is already taken.",
  game_over: "The game is over.",
};

/**
 * Place a stone. The engine validates the move and decides whether it ends
 * the game. Against the bot, its reply is computed and stored in the same
 * write, so the board the player sees next already has both stones.
 */
export async function playMove(id: string, row: number, col: number): Promise<ActionResult> {
  try {
    const user = await requireSignedIn();
    const parsed = moveSchema.safeParse({ row, col });
    if (!parsed.success) return errorResult(MOVE_ERRORS.out_of_bounds);

    const game = await loadGame(id);
    if (game.status !== "playing") return errorResult("The game is not in play.");
    if (!isOnTurn(game, user.id)) return errorResult("It is not your turn.");

    const replayed = replayMoves(game.board_size, game.moves);
    if (!replayed.ok) throw new ActionError("Stored moves are invalid; please report this game.");
    const result = applyMove(replayed.state, parsed.data.row, parsed.data.col);
    if (!result.ok) return errorResult(MOVE_ERRORS[result.error]);

    let state = result.state;
    if (!state.outcome && game.bot_color && game.bot_level) {
      state = botReply(state, game.bot_color, game.bot_level);
    }

    const now = new Date().toISOString();
    const moves = state.moves.map(([r, c]) => [r, c] as [number, number]);
    const finish: Partial<GameRowRaw> = state.outcome
      ? {
          status: "finished",
          outcome: state.outcome,
          finished_at: now,
          winner_color: state.winner === null ? null : state.winner === BLACK ? "black" : "white",
        }
      : {};

    const updated = await writeGuarded(game, { moves, last_move_at: now, ...finish });
    if (!updated) return errorResult("The board changed; refresh and try again.");

    revalidate(game.id);
    return successResult();
  } catch (error) {
    return toErrorResult(error);
  }
}

/** Give up; the opponent wins. */
export async function resignGame(id: string): Promise<ActionResult> {
  try {
    const user = await requireSignedIn();
    const game = await loadGame(id);
    const mine = colorOf(game, user.id);
    if (game.status !== "playing" || !mine) return errorResult("You are not playing this game.");

    const updated = await writeGuarded(game, {
      status: "finished",
      outcome: "resign",
      finished_at: new Date().toISOString(),
      winner_color: opponentColor(mine),
    });
    if (!updated) return errorResult("The game already ended.");

    revalidate(game.id);
    return successResult("You resigned.");
  } catch (error) {
    return toErrorResult(error);
  }
}

/** The waiting player claims the win after the player on turn has been silent for five minutes. */
export async function claimTimeout(id: string): Promise<ActionResult> {
  try {
    const user = await requireSignedIn();
    const game = await loadGame(id);
    const mine = colorOf(game, user.id);
    if (!mine || !canClaimTimeout(game, user.id, Date.now())) {
      return errorResult("You can claim the win once your opponent has been silent for 5 minutes.");
    }

    const updated = await writeGuarded(game, {
      status: "finished",
      outcome: "timeout",
      finished_at: new Date().toISOString(),
      winner_color: mine,
    });
    if (!updated) return errorResult("The board changed; refresh and try again.");

    revalidate(game.id);
    return successResult("Win claimed.");
  } catch (error) {
    return toErrorResult(error);
  }
}

// ---------------------------------------------------------------------------

/** The bot answers from the position after the human move. A full board stays as is (draw). */
function botReply(
  state: GameState,
  botColor: GameColor,
  level: GameRow["bot_level"] & string,
): GameState {
  const move = chooseBotMove(state.board, state.toMove, level);
  if (!move) return state;
  const reply = applyMove(state, move[0], move[1]);
  if (!reply.ok) throw new ActionError(`Bot (${botColor}) chose an illegal move.`);
  return reply.state;
}

/** Read through the caller's cookie client, so RLS proves they may see the game. */
async function loadGame(id: string): Promise<GameRow> {
  const parsed = gameIdSchema.safeParse(id);
  if (!parsed.success) throw new ActionError("Unknown game.");
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("games")
    .select("*")
    .eq("id", parsed.data)
    .maybeSingle();
  if (error) throw error;
  if (!data) throw new ActionError("Unknown game.");
  return toGameRow(data);
}

async function displayNameOf(user: CurrentUser): Promise<string> {
  const profile = await getOwnProfile(user.id);
  return profile?.display_name ?? emailLocalPart(user.email);
}

/** Resolve a friend by display name (case-insensitive) or email. Returns their id. */
async function findFriend(query: string): Promise<string | null> {
  const supabase = await createClient();
  const needle = query.trim();
  const column = needle.includes("@") ? "email" : "display_name";
  const { data, error } = await supabase
    .from("profiles")
    .select("user_id")
    .ilike(column, escapeLike(needle))
    .limit(1)
    .maybeSingle();
  if (error) throw error;
  return data?.user_id ?? null;
}

/** `ilike` treats % and _ as wildcards; a name must match literally. */
function escapeLike(value: string): string {
  return value.replace(/[\\%_]/g, (char) => `\\${char}`);
}

async function insertGame(
  user: CurrentUser,
  row: Omit<Partial<GameRowRaw>, "id" | "creator_id">,
): Promise<string> {
  // RLS allows the insert because creator_id is the caller.
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("games")
    .insert({ ...row, creator_id: user.id })
    .select("id")
    .single();
  if (error) throw error;
  return data.id;
}

/**
 * Service-role update that only applies while the row still holds the move list
 * we validated against, so two simultaneous writes cannot both succeed.
 */
async function writeGuarded(game: GameRow, patch: Partial<GameRowRaw>): Promise<boolean> {
  const service = serviceClientOrError("Games");
  const { data, error } = await service
    .from("games")
    .update(patch)
    .eq("id", game.id)
    .eq("status", "playing")
    .filter("moves", "eq", JSON.stringify(game.moves.map(([r, c]) => [r, c])))
    .select("id");
  if (error) throw error;
  return data.length > 0;
}

function revalidate(id: string): void {
  revalidatePath(OMOK_PATH);
  revalidatePath(`${OMOK_PATH}/${id}`);
  revalidatePath("/history");
}
