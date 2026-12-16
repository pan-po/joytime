import { describe, expect, it } from "vitest";

import {
  TIMEOUT_CLAIM_MS,
  canClaimTimeout,
  colorOf,
  groupGames,
  isOnTurn,
  opponentName,
  recordFor,
  resultFor,
} from "@/features/omok/lobby";
import type { GameRow } from "@/features/omok/row";

const ME = "11111111-1111-4111-8111-111111111111";
const THEM = "22222222-2222-4222-8222-222222222222";
const OTHER = "33333333-3333-4333-8333-333333333333";

let counter = 0;
function game(overrides: Partial<GameRow>): GameRow {
  counter += 1;
  return {
    id: `game-${counter}`,
    board_size: 15,
    status: "playing",
    creator_id: ME,
    invited_id: null,
    black_id: ME,
    white_id: THEM,
    black_name: "Me",
    white_name: "Them",
    bot_color: null,
    bot_level: null,
    moves: [],
    outcome: null,
    winner_color: null,
    created_at: "2026-12-16T10:00:00Z",
    started_at: "2026-12-16T10:00:00Z",
    finished_at: null,
    last_move_at: "2026-12-16T10:00:00Z",
    ...overrides,
  };
}

describe("colorOf / isOnTurn / opponentName", () => {
  it("should_know_which_colour_the_viewer_plays", () => {
    const g = game({});
    expect(colorOf(g, ME)).toBe("black");
    expect(colorOf(g, THEM)).toBe("white");
    expect(colorOf(g, OTHER)).toBeNull();
  });

  it("should_put_black_on_turn_first_and_alternate_by_move_count", () => {
    expect(isOnTurn(game({ moves: [] }), ME)).toBe(true);
    expect(isOnTurn(game({ moves: [[7, 7]] }), ME)).toBe(false);
    expect(isOnTurn(game({ moves: [[7, 7]] }), THEM)).toBe(true);
    expect(isOnTurn(game({ status: "finished", outcome: "five" }), ME)).toBe(false);
  });

  it("should_name_the_opponent_from_the_snapshot", () => {
    expect(opponentName(game({}), ME)).toBe("Them");
    expect(opponentName(game({}), THEM)).toBe("Me");
    expect(
      opponentName(game({ status: "waiting", white_id: null, white_name: null }), ME),
    ).toBeNull();
  });

  it("should_name_the_bot_as_the_opponent", () => {
    const vsBot = game({
      white_id: null,
      white_name: "Bot · Normal",
      bot_color: "white",
      bot_level: "normal",
    });
    expect(opponentName(vsBot, ME)).toBe("Bot · Normal");
    expect(isOnTurn(vsBot, ME)).toBe(true);
  });
});

describe("groupGames", () => {
  it("should_split_games_into_hub_sections", () => {
    const yourTurn = game({ moves: [] });
    const theirTurn = game({ moves: [[7, 7]] });
    const myWaiting = game({ status: "waiting", white_id: null, white_name: null });
    const open = game({ status: "waiting", creator_id: THEM, black_id: THEM, white_id: null });
    const invite = game({
      status: "waiting",
      creator_id: THEM,
      black_id: THEM,
      white_id: null,
      invited_id: ME,
    });
    const finished = game({ status: "finished", outcome: "five", winner_color: "black" });

    const groups = groupGames([yourTurn, theirTurn, myWaiting, open, invite, finished], ME);
    expect(groups.yourTurn.map((g) => g.id)).toEqual([yourTurn.id]);
    expect(groups.theirTurn.map((g) => g.id)).toEqual([theirTurn.id]);
    expect(groups.waitingForOpponent.map((g) => g.id)).toEqual([myWaiting.id]);
    expect(groups.open.map((g) => g.id)).toEqual([open.id]);
    expect(groups.invites.map((g) => g.id)).toEqual([invite.id]);
    expect(groups.finished.map((g) => g.id)).toEqual([finished.id]);
  });

  it("should_hide_open_games_invited_to_someone_else", () => {
    const forOther = game({
      status: "waiting",
      creator_id: THEM,
      black_id: THEM,
      white_id: null,
      invited_id: OTHER,
    });
    const groups = groupGames([forOther], ME);
    expect(groups.open).toEqual([]);
    expect(groups.invites).toEqual([]);
  });

  it("should_only_list_finished_games_the_viewer_played_newest_first", () => {
    const older = game({
      status: "finished",
      outcome: "draw",
      finished_at: "2026-12-15T10:00:00Z",
    });
    const newer = game({
      status: "finished",
      outcome: "draw",
      finished_at: "2026-12-16T10:00:00Z",
    });
    const notMine = game({
      status: "finished",
      outcome: "draw",
      black_id: THEM,
      white_id: OTHER,
      creator_id: THEM,
    });
    const groups = groupGames([older, notMine, newer], ME);
    expect(groups.finished.map((g) => g.id)).toEqual([newer.id, older.id]);
  });
});

describe("resultFor / recordFor", () => {
  it("should_count_wins_losses_and_draws_for_the_viewer", () => {
    const games = [
      game({ status: "finished", outcome: "five", winner_color: "black" }),
      game({ status: "finished", outcome: "resign", winner_color: "white" }),
      game({ status: "finished", outcome: "timeout", winner_color: "black" }),
      game({ status: "finished", outcome: "draw" }),
      game({ status: "playing" }),
    ];
    expect(recordFor(games, ME)).toEqual({ played: 4, won: 2, lost: 1, drawn: 1 });
  });

  it("should_read_the_result_by_colour_so_it_survives_account_deletion", () => {
    const g = game({ status: "finished", outcome: "five", winner_color: "white" });
    expect(resultFor(g, ME)).toBe("lost");
    expect(resultFor(g, THEM)).toBe("won");
    expect(resultFor(g, OTHER)).toBeNull();
  });
});

describe("canClaimTimeout", () => {
  const lastMove = Date.parse("2026-12-16T10:00:00Z");

  it("should_allow_the_waiting_player_after_five_minutes", () => {
    const g = game({ moves: [[7, 7]], last_move_at: "2026-12-16T10:00:00Z" }); // white (THEM) to move
    expect(canClaimTimeout(g, ME, lastMove + TIMEOUT_CLAIM_MS)).toBe(true);
    expect(canClaimTimeout(g, ME, lastMove + TIMEOUT_CLAIM_MS - 1)).toBe(false);
  });

  it("should_never_allow_the_player_whose_turn_it_is", () => {
    const g = game({ moves: [[7, 7]], last_move_at: "2026-12-16T10:00:00Z" });
    expect(canClaimTimeout(g, THEM, lastMove + 2 * TIMEOUT_CLAIM_MS)).toBe(false);
  });

  it("should_never_apply_against_the_bot", () => {
    const g = game({
      moves: [[7, 7]],
      white_id: null,
      white_name: "Bot · Hard",
      bot_color: "white",
      bot_level: "hard",
    });
    expect(canClaimTimeout(g, ME, lastMove + 2 * TIMEOUT_CLAIM_MS)).toBe(false);
  });

  it("should_only_apply_to_games_in_play", () => {
    const waiting = game({ status: "waiting", white_id: null, last_move_at: null });
    expect(canClaimTimeout(waiting, ME, lastMove + 2 * TIMEOUT_CLAIM_MS)).toBe(false);
    const done = game({ status: "finished", outcome: "five" });
    expect(canClaimTimeout(done, ME, lastMove + 2 * TIMEOUT_CLAIM_MS)).toBe(false);
  });

  it("should_fall_back_to_started_at_before_the_first_move", () => {
    const g = game({ moves: [], last_move_at: null, started_at: "2026-12-16T10:00:00Z" }); // black (ME) to move
    expect(canClaimTimeout(g, THEM, lastMove + TIMEOUT_CLAIM_MS)).toBe(true);
  });
});
