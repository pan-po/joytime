import { describe, expect, it } from "vitest";

import { chooseBotMove } from "@/features/omok/bot";
import { BLACK, WHITE, boardFromMoves, createBoard } from "@/features/omok/engine";
import type { BotLevel } from "@/features/omok/row";

const LEVELS: BotLevel[] = ["easy", "normal", "hard"];

describe("chooseBotMove", () => {
  it("should_pick_the_centre_on_an_empty_board", () => {
    for (const level of LEVELS) {
      expect(chooseBotMove(createBoard(15), BLACK, level, () => 0.99)).toEqual([7, 7]);
    }
  });

  it("should_complete_its_own_five", () => {
    const board = boardFromMoves(15, [
      [7, 3, WHITE],
      [7, 4, WHITE],
      [7, 5, WHITE],
      [7, 6, WHITE],
      [0, 0, BLACK],
      [0, 1, BLACK],
      [0, 2, BLACK],
    ]);
    for (const level of LEVELS) {
      const move = chooseBotMove(board, WHITE, level, () => 0.99);
      expect(move).not.toBeNull();
      expect([
        [7, 2],
        [7, 7],
      ]).toContainEqual(move);
    }
  });

  it("should_block_an_opponent_about_to_make_five", () => {
    const board = boardFromMoves(15, [
      [5, 5, BLACK],
      [6, 5, BLACK],
      [7, 5, BLACK],
      [8, 5, BLACK],
      [0, 0, WHITE],
      [1, 1, WHITE],
      [2, 2, WHITE],
    ]);
    for (const level of LEVELS) {
      const move = chooseBotMove(board, WHITE, level, () => 0.99);
      expect([
        [4, 5],
        [9, 5],
      ]).toContainEqual(move);
    }
  });

  it("should_return_null_when_no_cell_is_free", () => {
    const board = createBoard(9);
    board.cells.fill(BLACK);
    expect(chooseBotMove(board, WHITE, "normal")).toBeNull();
  });

  it("should_answer_a_midgame_position_quickly_on_hard", () => {
    const board = boardFromMoves(15, [
      [7, 7, BLACK],
      [7, 8, WHITE],
      [8, 7, BLACK],
      [6, 7, WHITE],
      [8, 8, BLACK],
      [6, 6, WHITE],
      [9, 9, BLACK],
    ]);
    const started = performance.now();
    const move = chooseBotMove(board, WHITE, "hard");
    const elapsed = performance.now() - started;
    expect(move).not.toBeNull();
    expect(elapsed).toBeLessThan(1500);
  });
});
