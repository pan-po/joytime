/**
 * Omok (five in a row) rules. Pure and dependency-free so the same code runs
 * in the browser (optimistic placement) and in Server Actions (authoritative).
 *
 * Rule set agreed for this project: freestyle placement, black moves first,
 * and a line of **exactly five** consecutive stones wins. Six or more in a
 * row is not a win. A full board with no five is a draw.
 */

export const BOARD_SIZE_MIN = 9;
export const BOARD_SIZE_MAX = 19;
export const BOARD_SIZE_DEFAULT = 15;
export const WIN_LENGTH = 5;

export const EMPTY = 0;
export const BLACK = 1;
export const WHITE = 2;

export type Color = typeof BLACK | typeof WHITE;
export type Stone = typeof EMPTY | Color;

/** `[row, col]`, both zero-based from the top-left. */
export type Move = readonly [row: number, col: number];

export interface Board {
  readonly size: number;
  /** Row-major `size * size` cells holding `Stone` values. */
  readonly cells: Uint8Array;
}

export type Outcome = "five" | "draw";

export interface GameState {
  readonly board: Board;
  readonly moves: readonly Move[];
  /** Whose turn it is. Meaningless once `outcome` is set. */
  readonly toMove: Color;
  readonly outcome: Outcome | null;
  readonly winner: Color | null;
  readonly winningLine: readonly Move[] | null;
}

export type MoveError = "out_of_bounds" | "occupied" | "game_over";

export type MoveResult =
  | { ok: true; state: GameState }
  | { ok: false; error: MoveError; /** Index in the move list that failed. */ index: number };

/** The four line directions; the opposite of each is implied. */
const DIRECTIONS: ReadonlyArray<readonly [number, number]> = [
  [0, 1], // horizontal
  [1, 0], // vertical
  [1, 1], // diagonal down-right
  [1, -1], // diagonal down-left
];

export function createBoard(size: number): Board {
  return { size, cells: new Uint8Array(size * size) };
}

export function inBounds(board: Board, row: number, col: number): boolean {
  return (
    Number.isInteger(row) &&
    Number.isInteger(col) &&
    row >= 0 &&
    col >= 0 &&
    row < board.size &&
    col < board.size
  );
}

export function cellAt(board: Board, row: number, col: number): Stone {
  return board.cells[row * board.size + col] as Stone;
}

/** Black plays the even-indexed moves (0, 2, 4, …), white the odd ones. */
export function colorToMove(moveCount: number): Color {
  return moveCount % 2 === 0 ? BLACK : WHITE;
}

export function opponent(color: Color): Color {
  return color === BLACK ? WHITE : BLACK;
}

export function isFull(board: Board): boolean {
  return !board.cells.includes(EMPTY);
}

/** Test helper and AI helper: a board with the given stones already placed. */
export function boardFromMoves(
  size: number,
  stones: ReadonlyArray<readonly [number, number, Color]>,
): Board {
  const board = createBoard(size);
  for (const [row, col, color] of stones) board.cells[row * size + col] = color;
  return board;
}

/**
 * The exactly-five line through `(row, col)`, if the stone there completes one.
 * Returns the five cells ordered from one end to the other, or `null`.
 * A run of six or more in a direction is not a win in that direction.
 */
export function findFive(board: Board, row: number, col: number): Move[] | null {
  const color = cellAt(board, row, col);
  if (color === EMPTY) return null;

  for (const [dRow, dCol] of DIRECTIONS) {
    const backward = runLength(board, row, col, -dRow, -dCol, color);
    const forward = runLength(board, row, col, dRow, dCol, color);
    if (backward + 1 + forward !== WIN_LENGTH) continue;

    const line: Move[] = [];
    for (let step = -backward; step <= forward; step += 1) {
      line.push([row + step * dRow, col + step * dCol]);
    }
    return line;
  }
  return null;
}

/** Stones of `color` in a straight line from (but excluding) the start cell. */
function runLength(
  board: Board,
  row: number,
  col: number,
  dRow: number,
  dCol: number,
  color: Stone,
): number {
  let count = 0;
  let r = row + dRow;
  let c = col + dCol;
  while (inBounds(board, r, c) && cellAt(board, r, c) === color) {
    count += 1;
    r += dRow;
    c += dCol;
  }
  return count;
}

export function initialState(size: number): GameState {
  return {
    board: createBoard(size),
    moves: [],
    toMove: BLACK,
    outcome: null,
    winner: null,
    winningLine: null,
  };
}

/** Place the next stone. Never mutates `state`; returns a new one. */
export function applyMove(state: GameState, row: number, col: number): MoveResult {
  const index = state.moves.length;
  if (state.outcome) return { ok: false, error: "game_over", index };
  if (!inBounds(state.board, row, col)) return { ok: false, error: "out_of_bounds", index };
  if (cellAt(state.board, row, col) !== EMPTY) return { ok: false, error: "occupied", index };

  const cells = new Uint8Array(state.board.cells);
  cells[row * state.board.size + col] = state.toMove;
  const board: Board = { size: state.board.size, cells };
  const moves = [...state.moves, [row, col] as const];

  const winningLine = findFive(board, row, col);
  if (winningLine) {
    return {
      ok: true,
      state: {
        board,
        moves,
        toMove: state.toMove,
        outcome: "five",
        winner: state.toMove,
        winningLine,
      },
    };
  }
  if (isFull(board)) {
    return {
      ok: true,
      state: {
        board,
        moves,
        toMove: state.toMove,
        outcome: "draw",
        winner: null,
        winningLine: null,
      },
    };
  }
  return {
    ok: true,
    state: {
      board,
      moves,
      toMove: opponent(state.toMove),
      outcome: null,
      winner: null,
      winningLine: null,
    },
  };
}

/** Rebuild a game from its stored move list, validating every move. */
export function replayMoves(size: number, moves: readonly Move[]): MoveResult {
  let state = initialState(size);
  for (const [row, col] of moves) {
    const result = applyMove(state, row, col);
    if (!result.ok) return result;
    state = result.state;
  }
  return { ok: true, state };
}
