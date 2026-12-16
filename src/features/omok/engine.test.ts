import { describe, expect, it } from "vitest";

import {
  BLACK,
  BOARD_SIZE_DEFAULT,
  type Move,
  WHITE,
  applyMove,
  boardFromMoves,
  cellAt,
  colorToMove,
  createBoard,
  findFive,
  isFull,
  replayMoves,
} from "@/features/omok/engine";

/** Alternate black/white moves so that `black` and `white` lists are played in order. */
function interleave(black: Move[], white: Move[]): Move[] {
  const moves: Move[] = [];
  for (let index = 0; index < Math.max(black.length, white.length); index += 1) {
    if (black[index]) moves.push(black[index]);
    if (white[index]) moves.push(white[index]);
  }
  return moves;
}

describe("createBoard / cellAt", () => {
  it("should_start_empty_with_the_requested_size", () => {
    const board = createBoard(9);
    expect(board.size).toBe(9);
    expect(board.cells.length).toBe(81);
    expect(cellAt(board, 4, 4)).toBe(0);
  });
});

describe("colorToMove", () => {
  it("should_give_black_the_first_move_and_alternate", () => {
    expect(colorToMove(0)).toBe(BLACK);
    expect(colorToMove(1)).toBe(WHITE);
    expect(colorToMove(2)).toBe(BLACK);
  });
});

describe("findFive", () => {
  it("should_detect_exact_five_horizontally", () => {
    const board = boardFromMoves(BOARD_SIZE_DEFAULT, [
      [7, 3, BLACK],
      [7, 4, BLACK],
      [7, 5, BLACK],
      [7, 6, BLACK],
      [7, 7, BLACK],
    ]);
    expect(findFive(board, 7, 5)).toEqual([
      [7, 3],
      [7, 4],
      [7, 5],
      [7, 6],
      [7, 7],
    ]);
  });

  it("should_detect_five_vertically_and_on_both_diagonals", () => {
    const vertical = boardFromMoves(
      15,
      [0, 1, 2, 3, 4].map((r) => [r, 2, WHITE] as const),
    );
    expect(findFive(vertical, 0, 2)).toHaveLength(5);

    const down = boardFromMoves(
      15,
      [0, 1, 2, 3, 4].map((i) => [i, i, BLACK] as const),
    );
    expect(findFive(down, 4, 4)).toHaveLength(5);

    const up = boardFromMoves(
      15,
      [0, 1, 2, 3, 4].map((i) => [10 - i, i, BLACK] as const),
    );
    expect(findFive(up, 8, 2)).toHaveLength(5);
  });

  it("should_not_win_with_six_in_a_row", () => {
    const board = boardFromMoves(
      15,
      [2, 3, 4, 5, 6, 7].map((c) => [7, c, BLACK] as const),
    );
    expect(findFive(board, 7, 4)).toBeNull();
  });

  it("should_return_null_for_four_or_a_broken_line", () => {
    const four = boardFromMoves(
      15,
      [3, 4, 5, 6].map((c) => [7, c, BLACK] as const),
    );
    expect(findFive(four, 7, 4)).toBeNull();

    const broken = boardFromMoves(
      15,
      [3, 4, 6, 7, 8].map((c) => [7, c, BLACK] as const),
    );
    expect(findFive(broken, 7, 6)).toBeNull();
  });

  it("should_count_a_five_that_touches_the_edge", () => {
    const board = boardFromMoves(
      9,
      [4, 5, 6, 7, 8].map((c) => [0, c, WHITE] as const),
    );
    expect(findFive(board, 0, 8)).toHaveLength(5);
  });
});

describe("replayMoves", () => {
  it("should_replay_to_an_in_progress_state", () => {
    const result = replayMoves(15, [
      [7, 7],
      [7, 8],
      [8, 8],
    ]);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.state.toMove).toBe(WHITE);
    expect(result.state.outcome).toBeNull();
    expect(cellAt(result.state.board, 7, 8)).toBe(WHITE);
  });

  it("should_report_the_winner_and_winning_line_on_exactly_five", () => {
    const moves = interleave(
      [
        [7, 3],
        [7, 4],
        [7, 5],
        [7, 6],
        [7, 7],
      ],
      [
        [8, 3],
        [8, 4],
        [8, 5],
        [8, 6],
      ],
    );
    const result = replayMoves(15, moves);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.state.outcome).toBe("five");
    expect(result.state.winner).toBe(BLACK);
    expect(result.state.winningLine).toHaveLength(5);
  });

  it("should_reject_a_move_on_an_occupied_cell", () => {
    const result = replayMoves(15, [
      [7, 7],
      [7, 7],
    ]);
    expect(result).toEqual({ ok: false, error: "occupied", index: 1 });
  });

  it("should_reject_a_move_out_of_bounds", () => {
    expect(replayMoves(9, [[9, 0]])).toEqual({ ok: false, error: "out_of_bounds", index: 0 });
    expect(replayMoves(9, [[0, -1]])).toEqual({ ok: false, error: "out_of_bounds", index: 0 });
  });

  it("should_reject_moves_after_the_game_is_over", () => {
    const moves = interleave(
      [
        [7, 3],
        [7, 4],
        [7, 5],
        [7, 6],
        [7, 7],
      ],
      [
        [8, 3],
        [8, 4],
        [8, 5],
        [8, 6],
        [0, 0],
      ],
    );
    expect(replayMoves(15, moves)).toEqual({ ok: false, error: "game_over", index: 9 });
  });

  it("should_report_a_draw_when_the_board_is_full", () => {
    // Colouring with no five for either side: pairs of columns alternate per row,
    // so every horizontal, vertical and diagonal run is at most two long. Playing
    // the larger colour class as black keeps each intermediate position five-free.
    const size = 9;
    const classA: Move[] = [];
    const classB: Move[] = [];
    for (let row = 0; row < size; row += 1) {
      for (let col = 0; col < size; col += 1) {
        ((row + Math.floor(col / 2)) % 2 === 0 ? classA : classB).push([row, col]);
      }
    }
    const [black, white] = classA.length >= classB.length ? [classA, classB] : [classB, classA];
    const result = replayMoves(size, interleave(black, white));
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(isFull(result.state.board)).toBe(true);
    expect(result.state.outcome).toBe("draw");
    expect(result.state.winner).toBeNull();
  });
});

describe("applyMove", () => {
  it("should_not_mutate_the_previous_state", () => {
    const start = replayMoves(15, [[7, 7]]);
    if (!start.ok) throw new Error("setup");
    const next = applyMove(start.state, 7, 8);
    expect(next.ok).toBe(true);
    expect(cellAt(start.state.board, 7, 8)).toBe(0);
    expect(start.state.moves).toHaveLength(1);
  });
});
