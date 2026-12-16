/**
 * Best-move suggestions for Omok: a classical pattern-scoring alpha-beta
 * search, not a language model. Pure and synchronous; a 15×15 midgame at
 * depth 4 finishes in well under 300 ms in the browser.
 *
 * Strategy, in order:
 * 1. If a stone completes exactly five, play it.
 * 2. If the opponent could complete five next move, block it.
 * 3. Otherwise negamax with alpha-beta over the best `width` candidate cells
 *    (empty cells within two of a stone), scoring leaves by line patterns.
 */
import {
  type Board,
  type Color,
  EMPTY,
  type Stone,
  WIN_LENGTH,
  cellAt,
  findFive,
  inBounds,
  opponent,
} from "./engine";

export interface Suggestion {
  row: number;
  col: number;
  /** Higher is better for the side to move. `>= WIN_SCORE` means a forced win was found. */
  score: number;
}

export interface SuggestOptions {
  /** Plies to search after the candidate move. Default 6 (about 50 ms on 15×15). */
  depth?: number;
  /** Candidate moves kept at each node. Default 8. */
  width?: number;
  /** Suggestions returned. Default 3. */
  limit?: number;
}

export const WIN_SCORE = 1_000_000;
const BLOCK_SCORE = WIN_SCORE / 2;
const DEFAULTS: Required<SuggestOptions> = { depth: 6, width: 8, limit: 3 };
const NEIGHBOURHOOD = 2;

const DIRECTIONS: ReadonlyArray<readonly [number, number]> = [
  [0, 1],
  [1, 0],
  [1, 1],
  [1, -1],
];

/** Pattern value by run length and number of open ends. Six or more is dead. */
const RUN_SCORES: ReadonlyArray<readonly [closed: number, half: number, open: number]> = [
  [0, 0, 0], // length 0 (unused)
  [0, 5, 20], // one
  [0, 50, 300], // two
  [0, 500, 5_000], // three
  [0, 10_000, 100_000], // four
  [WIN_SCORE, WIN_SCORE, WIN_SCORE], // five
];

function runScore(length: number, openEnds: number): number {
  if (length > WIN_LENGTH) return 0;
  return RUN_SCORES[length]?.[openEnds] ?? 0;
}

export function suggestMoves(
  board: Board,
  color: Color,
  options: SuggestOptions = {},
): Suggestion[] {
  const { depth, width, limit } = { ...DEFAULTS, ...options };
  const scratch: Board = { size: board.size, cells: new Uint8Array(board.cells) };
  const candidates = candidateCells(scratch);
  if (candidates.length === 0) return [];

  const wins = candidates.filter(([r, c]) => completesFive(scratch, r, c, color));
  if (wins.length > 0) return wins.map(([row, col]) => ({ row, col, score: WIN_SCORE }));

  const blocks = candidates.filter(([r, c]) => completesFive(scratch, r, c, opponent(color)));
  if (blocks.length > 0) return blocks.map(([row, col]) => ({ row, col, score: BLOCK_SCORE }));

  const ordered = orderCandidates(scratch, candidates, color).slice(0, Math.max(width, limit));
  const scored = ordered.map(([row, col]) => {
    place(scratch, row, col, color);
    const score = -negamax(scratch, opponent(color), depth - 1, -Infinity, Infinity, width);
    place(scratch, row, col, EMPTY);
    return { row, col, score };
  });

  return scored.sort(compareSuggestions).slice(0, limit);
}

function compareSuggestions(a: Suggestion, b: Suggestion): number {
  return b.score - a.score || a.row - b.row || a.col - b.col;
}

function place(board: Board, row: number, col: number, stone: Stone): void {
  board.cells[row * board.size + col] = stone;
}

function completesFive(board: Board, row: number, col: number, color: Color): boolean {
  place(board, row, col, color);
  const five = findFive(board, row, col) !== null;
  place(board, row, col, EMPTY);
  return five;
}

/** Empty cells within `NEIGHBOURHOOD` of any stone; the centre on an empty board. */
function candidateCells(board: Board): Array<[number, number]> {
  const { size, cells } = board;
  const marked = new Uint8Array(size * size);
  let anyStone = false;

  for (let index = 0; index < cells.length; index += 1) {
    if (cells[index] === EMPTY) continue;
    anyStone = true;
    const row = Math.floor(index / size);
    const col = index % size;
    for (let r = row - NEIGHBOURHOOD; r <= row + NEIGHBOURHOOD; r += 1) {
      for (let c = col - NEIGHBOURHOOD; c <= col + NEIGHBOURHOOD; c += 1) {
        if (inBounds(board, r, c) && cells[r * size + c] === EMPTY) marked[r * size + c] = 1;
      }
    }
  }

  if (!anyStone) {
    const centre = Math.floor(size / 2);
    return [[centre, centre]];
  }

  const result: Array<[number, number]> = [];
  for (let index = 0; index < marked.length; index += 1) {
    if (marked[index]) result.push([Math.floor(index / size), index % size]);
  }
  return result;
}

/** Cheap move ordering: what the cell is worth to us plus what it denies the opponent. */
function orderCandidates(
  board: Board,
  candidates: Array<[number, number]>,
  color: Color,
): Array<[number, number]> {
  const other = opponent(color);
  return candidates
    .map((cell) => ({
      cell,
      value:
        localScore(board, cell[0], cell[1], color) +
        0.8 * localScore(board, cell[0], cell[1], other),
    }))
    .sort((a, b) => b.value - a.value || a.cell[0] - b.cell[0] || a.cell[1] - b.cell[1])
    .map((entry) => entry.cell);
}

/** Sum of the four line scores through `(row, col)` if `color` were placed there. */
function localScore(board: Board, row: number, col: number, color: Color): number {
  place(board, row, col, color);
  let total = 0;
  for (const [dRow, dCol] of DIRECTIONS) {
    const back = runEnd(board, row, col, -dRow, -dCol, color);
    const forward = runEnd(board, row, col, dRow, dCol, color);
    total += runScore(back.length + 1 + forward.length, back.open + forward.open);
  }
  place(board, row, col, EMPTY);
  return total;
}

/** Walk from (but excluding) a cell along a direction while stones match; report the run and whether it ends open. */
function runEnd(
  board: Board,
  row: number,
  col: number,
  dRow: number,
  dCol: number,
  color: Color,
): { length: number; open: 0 | 1 } {
  let length = 0;
  let r = row + dRow;
  let c = col + dCol;
  while (inBounds(board, r, c) && cellAt(board, r, c) === color) {
    length += 1;
    r += dRow;
    c += dCol;
  }
  const open: 0 | 1 = inBounds(board, r, c) && cellAt(board, r, c) === EMPTY ? 1 : 0;
  return { length, open };
}

/** Static evaluation from `color`'s point of view: own patterns minus the opponent's. */
function evaluate(board: Board, color: Color): number {
  return scoreColor(board, color) - scoreColor(board, opponent(color));
}

/** Every maximal run of `color`, counted once, scored by length and open ends. */
function scoreColor(board: Board, color: Color): number {
  const { size, cells } = board;
  let total = 0;
  for (let index = 0; index < cells.length; index += 1) {
    if (cells[index] !== color) continue;
    const row = Math.floor(index / size);
    const col = index % size;
    for (const [dRow, dCol] of DIRECTIONS) {
      // Only score from the first stone of a run so each run counts once.
      const prevRow = row - dRow;
      const prevCol = col - dCol;
      if (inBounds(board, prevRow, prevCol) && cellAt(board, prevRow, prevCol) === color) continue;
      const backOpen =
        inBounds(board, prevRow, prevCol) && cellAt(board, prevRow, prevCol) === EMPTY;
      const forward = runEnd(board, row, col, dRow, dCol, color);
      total += runScore(forward.length + 1, (backOpen ? 1 : 0) + forward.open);
    }
  }
  return total;
}

/** Negamax with alpha-beta. `color` is the side to move; the result is from its point of view. */
function negamax(
  board: Board,
  color: Color,
  depth: number,
  alpha: number,
  beta: number,
  width: number,
): number {
  if (depth <= 0) return evaluate(board, color);

  const candidates = candidateCells(board);
  if (candidates.length === 0) return 0;

  const mustBlock = candidates.filter(([r, c]) => completesFive(board, r, c, opponent(color)));
  const ordered = (
    mustBlock.length > 0 ? mustBlock : orderCandidates(board, candidates, color)
  ).slice(0, width);

  let best = -Infinity;
  let currentAlpha = alpha;
  for (const [row, col] of ordered) {
    place(board, row, col, color);
    const won = findFive(board, row, col) !== null;
    // Faster wins score higher so the search prefers the shortest path.
    const score = won
      ? WIN_SCORE + depth
      : -negamax(board, opponent(color), depth - 1, -beta, -currentAlpha, width);
    place(board, row, col, EMPTY);

    if (score > best) best = score;
    if (best > currentAlpha) currentAlpha = best;
    if (currentAlpha >= beta) break;
  }
  return best;
}
