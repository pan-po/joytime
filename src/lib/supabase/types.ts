// Hand-maintained aliases over the generated `database.types.ts`, which
// `npm run db:types` overwrites. Add one line per table the app reads.
import type { Tables } from "@/lib/supabase/database.types";

export type ProfileRow = Tables<"profiles">;

/** The raw row as PostgREST returns it: enums are `string`, moves are `Json`. */
export type GameRowRaw = Tables<"games">;
