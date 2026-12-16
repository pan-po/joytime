"use client";

import { memo } from "react";

import { BLACK, type Board, EMPTY, type Move, WHITE } from "@/features/omok/engine";
import { cn } from "@/lib/utils";

interface OmokBoardProps {
  board: Board;
  lastMove: Move | null;
  winningLine: readonly Move[] | null;
  /** Colour shown as the hover ghost; null when the viewer cannot place. */
  ghostColor: "black" | "white" | null;
  /** A stone the viewer placed that the server has not confirmed yet. */
  pending: Move | null;
  /** The viewer is on turn: the board glows and cells are clickable. */
  active: boolean;
  /** The game is over: non-winning stones fade back. */
  finished: boolean;
  disabled: boolean;
  onPlace: (row: number, col: number) => void;
}

const COLUMN_LABELS = "ABCDEFGHIJKLMNOPQRS";
const WIN_STAGGER_MS = 90;

export function cellName(row: number, col: number): string {
  return `${COLUMN_LABELS[col] ?? col + 1}${row + 1}`;
}

export const STONE_CLASSES = {
  black: "bg-[radial-gradient(circle_at_35%_30%,#555,#111_70%)]",
  white: "bg-[radial-gradient(circle_at_35%_30%,#fff,#d9d3c6_75%)] ring-1 ring-black/15",
} as const;

/**
 * The board: a square CSS grid of buttons, one per cell, stones drawn inside
 * cells. Keyboard users tab to a cell and press Enter or Space to place.
 */
export const OmokBoard = memo(function OmokBoard({
  board,
  lastMove,
  winningLine,
  ghostColor,
  pending,
  active,
  finished,
  disabled,
  onPlace,
}: OmokBoardProps) {
  const { size, cells } = board;
  const winOrder = new Map(winningLine?.map(([r, c], order) => [r * size + c, order]));
  const lastIndex = lastMove ? lastMove[0] * size + lastMove[1] : -1;
  const pendingIndex = pending ? pending[0] * size + pending[1] : -1;
  const hasWinningLine = winOrder.size > 0;

  return (
    <div
      role="grid"
      aria-label={`Omok board, ${size} by ${size}`}
      className={cn(
        "grid aspect-square w-full max-w-[min(100%,70vh)] overflow-hidden rounded-md border bg-[#e8c99a] transition-[box-shadow,border-color,opacity] duration-300 dark:bg-[#8a6a42]",
        active
          ? "border-brand shadow-[0_0_0_4px_color-mix(in_oklab,var(--color-brand)_18%,transparent),0_12px_40px_-12px_color-mix(in_oklab,var(--color-brand)_45%,transparent)]"
          : "border-foreground/30 shadow-sm",
        !active && !finished && "opacity-90",
      )}
      style={{ gridTemplateColumns: `repeat(${size}, minmax(0, 1fr))` }}
    >
      {Array.from({ length: size * size }, (_, index) => {
        const row = Math.floor(index / size);
        const col = index % size;
        const isPending = index === pendingIndex && ghostColor !== null;
        const stone = isPending ? ghostColor : stoneAt(cells[index]);
        const empty = stone === null;
        const winStep = winOrder.get(index);
        const name = cellName(row, col);
        const canPlace = empty && !disabled;

        return (
          <button
            key={index}
            type="button"
            role="gridcell"
            aria-label={`${name}, ${stone ?? "empty"}`}
            disabled={!canPlace}
            onClick={() => onPlace(row, col)}
            className={cn(
              "group relative aspect-square border-r border-b border-black/20 outline-none",
              "focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-ring",
              col === size - 1 && "border-r-0",
              row === size - 1 && "border-b-0",
              canPlace && "cursor-pointer",
            )}
          >
            {stone ? (
              <span
                aria-hidden="true"
                style={
                  winStep !== undefined
                    ? { animationDelay: `${winStep * WIN_STAGGER_MS}ms` }
                    : undefined
                }
                className={cn(
                  "absolute inset-[12%] rounded-full shadow-[0_1px_2px_rgba(0,0,0,0.35)] transition-opacity duration-500",
                  STONE_CLASSES[stone],
                  (index === lastIndex || isPending) && "animate-omok-drop",
                  isPending && "opacity-60",
                  winStep !== undefined && "z-10 animate-omok-win",
                  hasWinningLine && winStep === undefined && "opacity-35",
                )}
              />
            ) : null}
            {index === lastIndex && !isPending && !hasWinningLine ? (
              <span aria-hidden="true" className="absolute inset-[40%] rounded-full bg-brand" />
            ) : null}
            {canPlace && ghostColor ? (
              <span
                aria-hidden="true"
                className={cn(
                  "pointer-events-none absolute inset-[14%] rounded-full opacity-0 transition-opacity group-hover:opacity-60 group-focus-visible:opacity-60",
                  STONE_CLASSES[ghostColor],
                )}
              />
            ) : null}
          </button>
        );
      })}
    </div>
  );
});

function stoneAt(value: number | undefined): "black" | "white" | null {
  if (value === BLACK) return "black";
  if (value === WHITE) return "white";
  return value === EMPTY || value === undefined ? null : null;
}
