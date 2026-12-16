/**
 * How a stone of each colour is painted. Lives outside the board's client
 * module so Server Components (covers, the landing demo) get the strings
 * rather than a client reference.
 */
export const STONE_CLASSES = {
  black: "bg-[radial-gradient(circle_at_35%_30%,#555,#111_70%)]",
  white: "bg-[radial-gradient(circle_at_35%_30%,#fff,#d9d3c6_75%)] ring-1 ring-black/15",
} as const;
