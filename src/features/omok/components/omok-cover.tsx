import { STONE_CLASSES } from "@/features/omok/stones";
import { cn } from "@/lib/utils";

const SIZE = 7;
/** A tidy mid-game position; black is about to make four. */
const STONES: ReadonlyArray<readonly [row: number, col: number, color: "black" | "white"]> = [
  [2, 2, "black"],
  [3, 3, "black"],
  [4, 4, "black"],
  [2, 4, "white"],
  [3, 2, "white"],
  [4, 2, "white"],
  [1, 5, "white"],
];

/** Static cover art for omok: a small wooden board with a few stones. */
export function OmokCover({ className }: { className?: string }) {
  const stones = new Map(STONES.map(([r, c, color]) => [r * SIZE + c, color]));
  return (
    <div
      aria-hidden="true"
      className={cn(
        "relative flex items-center justify-center overflow-hidden bg-[radial-gradient(circle_at_30%_20%,color-mix(in_oklab,var(--color-cyan)_30%,transparent),transparent_55%),linear-gradient(160deg,oklch(0.26_0.05_268),oklch(0.2_0.03_268))]",
        className,
      )}
    >
      <div
        className="grid w-[62%] rotate-[-6deg] overflow-hidden rounded-lg border border-black/30 bg-[#8a6a42] shadow-[0_18px_40px_-16px_rgba(0,0,0,0.8)] transition-transform duration-300 group-hover:scale-105 group-hover:rotate-[-2deg]"
        style={{ gridTemplateColumns: `repeat(${SIZE}, minmax(0, 1fr))` }}
      >
        {Array.from({ length: SIZE * SIZE }, (_, index) => {
          const color = stones.get(index);
          return (
            <div
              key={index}
              className={cn(
                "relative aspect-square border-r border-b border-black/20",
                index % SIZE === SIZE - 1 && "border-r-0",
                index >= SIZE * (SIZE - 1) && "border-b-0",
              )}
            >
              {color ? (
                <span
                  className={cn(
                    "absolute inset-[12%] rounded-full shadow-[0_1px_2px_rgba(0,0,0,0.35)]",
                    STONE_CLASSES[color],
                  )}
                />
              ) : null}
            </div>
          );
        })}
      </div>
    </div>
  );
}
