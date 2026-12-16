import "server-only";

import { type ActionResult, errorResult } from "@/lib/action-result";
import { UnauthorizedError } from "@/server/auth";

const UNIQUE_VIOLATION = "23505";

interface PostgrestLikeError {
  code?: string;
  message: string;
}

function isPostgrestError(error: unknown): error is PostgrestLikeError {
  return typeof error === "object" && error !== null && "message" in error;
}

/** A failure whose message is written for the user and safe to return as-is. */
export class ActionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ActionError";
  }
}

/** True for a Postgres unique-constraint violation, so actions can name the field. */
export function isUniqueViolation(error: unknown): boolean {
  return isPostgrestError(error) && error.code === UNIQUE_VIOLATION;
}

/**
 * Map thrown errors to a user-facing `ActionResult`.
 * Never leaks stack traces or raw database messages to the client.
 */
export function toErrorResult(error: unknown): ActionResult<never> {
  if (error instanceof UnauthorizedError || error instanceof ActionError) {
    return errorResult(error.message);
  }
  if (isUniqueViolation(error)) {
    return errorResult("That value is already taken.");
  }
  console.error("[action]", error);
  return errorResult("Something went wrong. Please try again.");
}
