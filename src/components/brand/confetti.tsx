import type { CSSProperties } from "react";

const PIECES = 36;
const COLORS = [
  "var(--color-cyan)",
  "var(--color-brand)",
  "var(--color-success)",
  "#fff",
  "#ffd166",
];

/**
 * A one-shot confetti burst over its nearest positioned ancestor. Pure CSS;
 * positions are derived from the index so the server and client agree.
 */
export function Confetti() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-30 overflow-hidden">
      {Array.from({ length: PIECES }, (_, index) => {
        const size = 6 + ((index * 7) % 6);
        const style: CSSProperties & { "--drift": string } = {
          left: `${(index * 37) % 100}%`,
          width: size,
          height: size * 1.6,
          background: COLORS[index % COLORS.length],
          animationDelay: `${(index * 53) % 900}ms`,
          "--drift": `${((index * 29) % 120) - 60}px`,
        };
        return (
          <span
            key={index}
            className="absolute top-0 block animate-joy-confetti rounded-[2px]"
            style={style}
          />
        );
      })}
    </div>
  );
}
