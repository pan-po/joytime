import { describe, expect, it } from "vitest";

import { WIN_SCORE, suggestMoves } from "@/features/omok/ai";
import { BLACK, type Color, WHITE, boardFromMoves, createBoard } from "@/features/omok/engine";

type Stones = ReadonlyArray<readonly [number, number, Color]>;

const row = (r: number, cols: number[], color: Color): Stones =>
  cols.map((c) => [r, c, color] as const);

function topCell(stones: Stones, color: Color, size = 15): [number, number] {
  const [best] = suggestMoves(boardFromMoves(size, stones), color);
  if (!best) throw new Error("no suggestion");
  return [best.row, best.col];
}

describe("suggestMoves", () => {
  it("should_open_at_the_center_on_an_empty_board", () => {
    const [best] = suggestMoves(createBoard(15), BLACK);
    expect([best?.row, best?.col]).toEqual([7, 7]);
  });

  it("should_take_an_immediate_win", () => {
    const stones: Stones = [...row(7, [3, 4, 5, 6], BLACK), ...row(9, [3, 4, 5], WHITE)];
    const [best] = suggestMoves(boardFromMoves(15, stones), BLACK);
    expect([
      [7, 2],
      [7, 7],
    ]).toContainEqual([best?.row, best?.col]);
    expect(best?.score).toBeGreaterThanOrEqual(WIN_SCORE);
  });

  it("should_not_count_a_move_that_makes_six_as_a_win", () => {
    // Black has 3 + gap + 2 on row 7; filling the gap makes six, not five.
    const stones: Stones = [...row(7, [2, 3, 4, 6, 7], BLACK), ...row(9, [3, 4, 5, 6], WHITE)];
    const [best] = suggestMoves(boardFromMoves(15, stones), BLACK);
    // White threatens five at (9,2)/(9,7); black must block instead of "winning" at (7,5).
    expect([
      [9, 2],
      [9, 7],
    ]).toContainEqual([best?.row, best?.col]);
  });

  it("should_block_the_opponent_five", () => {
    const stones: Stones = [...row(7, [3, 4, 5, 6], BLACK), ...row(10, [1, 5, 9], WHITE)];
    expect([
      [7, 2],
      [7, 7],
    ]).toContainEqual(topCell(stones, WHITE));
  });

  it("should_block_an_open_three_when_it_has_no_threat_of_its_own", () => {
    const stones: Stones = [...row(7, [5, 6, 7], BLACK), ...row(12, [2, 12], WHITE)];
    expect([
      [7, 4],
      [7, 8],
    ]).toContainEqual(topCell(stones, WHITE));
  });

  it("should_extend_an_open_three_into_an_open_four", () => {
    const stones: Stones = [...row(7, [5, 6, 7], BLACK), ...row(12, [2, 12], WHITE)];
    expect([
      [7, 4],
      [7, 8],
    ]).toContainEqual(topCell(stones, BLACK));
  });

  it("should_only_consider_cells_near_existing_stones", () => {
    const suggestions = suggestMoves(boardFromMoves(15, [[7, 7, BLACK]]), WHITE, { limit: 10 });
    expect(suggestions.length).toBeGreaterThan(0);
    for (const { row: r, col: c } of suggestions) {
      expect(Math.max(Math.abs(r - 7), Math.abs(c - 7))).toBeLessThanOrEqual(2);
    }
  });

  it("should_be_deterministic_for_the_same_position", () => {
    const stones: Stones = [...row(7, [5, 6], BLACK), ...row(8, [5, 6], WHITE)];
    const board = boardFromMoves(15, stones);
    expect(suggestMoves(board, BLACK)).toEqual(suggestMoves(board, BLACK));
  });

  it("should_finish_a_15x15_midgame_at_depth_4_under_300ms", () => {
    const black: Stones = [
      [7, 7],
      [6, 8],
      [8, 6],
      [5, 7],
      [9, 9],
      [3, 3],
      [10, 7],
      [7, 9],
      [4, 8],
      [11, 4],
    ].map(([r, c]) => [r, c, BLACK] as const);
    const white: Stones = [
      [7, 8],
      [8, 7],
      [6, 7],
      [9, 8],
      [5, 8],
      [7, 6],
      [10, 10],
      [8, 9],
      [6, 9],
      [2, 12],
    ].map(([r, c]) => [r, c, WHITE] as const);
    const board = boardFromMoves(15, [...black, ...white]);

    const started = performance.now();
    // No immediate five for either side here, so the full search runs.
    const suggestions = suggestMoves(board, BLACK, { depth: 4 });
    const elapsed = performance.now() - started;

    expect(suggestions.length).toBeGreaterThan(0);
    expect(elapsed).toBeLessThan(300);
  });
});
