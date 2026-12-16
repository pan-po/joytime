import { STONE_CLASSES } from "@/features/omok/stones";
import { cn } from "@/lib/utils";

const SIZE = 9;
const STEP_MS = 420;
const DROP = "omok-drop 320ms cubic-bezier(0.2,0.9,0.3,1.25)";

/** A short game on a 9 × 9 board: black plays a diagonal five, white gets in the way. */
const MOVES: ReadonlyArray<readonly [row: number, col: number]> = [
  [4, 4],
  [4, 5],
  [3, 3],
  [3, 5],
  [5, 5],
  [5, 4],
  [2, 2],
  [6, 2],
  [6, 6],
];
const WINNING = new Set([4 * SIZE + 4, 3 * SIZE + 3, 5 * SIZE + 5, 2 * SIZE + 2, 6 * SIZE + 6]);

/**
 * Decorative, CSS-only replay of a finished omok game. Stones pop in one at a
 * time and the winning five glow once the last stone lands. No JavaScript, so
 * it is safe on static pages.
 */
export function DemoBoard({ className }: { className?: string }) {
  const stones = new Map(MOVES.map(([r, c], index) => [r * SIZE + c, index]));
  const lastLands = MOVES.length * STEP_MS + 200;

  return (
    <div
      aria-hidden="true"
      className={cn(
        "grid aspect-square w-full overflow-hidden rounded-2xl border border-black/30 bg-[#8a6a42] shadow-[0_24px_60px_-20px_rgba(0,0,0,0.7)]",
        className,
      )}
      style={{ gridTemplateColumns: `repeat(${SIZE}, minmax(0, 1fr))` }}
    >
      {Array.from({ length: SIZE * SIZE }, (_, index) => {
        const order = stones.get(index);
        const col = index % SIZE;
        const row = Math.floor(index / SIZE);
        const color = order === undefined ? null : order % 2 === 0 ? "black" : "white";
        const drop = order === undefined ? "" : `${DROP} ${order * STEP_MS}ms both`;
        const glow = WINNING.has(index)
          ? `, omok-win 1.4s ease-in-out ${lastLands}ms infinite`
          : "";
        return (
          <div
            key={index}
            className={cn(
              "relative aspect-square border-r border-b border-black/20",
              col === SIZE - 1 && "border-r-0",
              row === SIZE - 1 && "border-b-0",
            )}
          >
            {color ? (
              <span
                data-demo-stone=""
                className={cn(
                  "absolute inset-[12%] rounded-full shadow-[0_1px_2px_rgba(0,0,0,0.35)]",
                  STONE_CLASSES[color],
                )}
                style={{ animation: drop + glow }}
              />
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
