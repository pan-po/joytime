import { z } from "zod";

import { normalizedEmail } from "@/features/auth/schema";

export const NAME_MIN = 2;
export const NAME_MAX = 16;

/** Letters (any script), digits, spaces, underscores and hyphens. */
const NAME_PATTERN = /^[\p{L}\p{N} _-]+$/u;

export const displayNameSchema = z
  .string()
  .transform((value) => value.trim().replace(/\s+/g, " "))
  .pipe(
    z
      .string()
      .min(NAME_MIN, `Use at least ${NAME_MIN} characters`)
      .max(NAME_MAX, `Use at most ${NAME_MAX} characters`)
      .regex(NAME_PATTERN, "Letters, numbers, spaces, _ and - only"),
  );

export const profileSchema = z.object({
  displayName: displayNameSchema,
});

export type ProfilePayload = z.output<typeof profileSchema>;

export const changeEmailSchema = z.object({
  email: normalizedEmail,
});

export const AVATAR_TYPES: ReadonlySet<string> = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
]);
export const AVATAR_MAX_BYTES = 2 * 1024 * 1024;
