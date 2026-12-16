import type { z } from "zod";

/**
 * Uniform return shape for Server Actions driven by `useActionState`.
 * Field errors are keyed by form field name so forms can render them inline.
 */
export type ActionResult<TData = undefined> =
  | { status: "idle" }
  | { status: "success"; message?: string; data?: TData }
  | { status: "error"; message: string; fieldErrors?: Record<string, string[]> };

export const idleResult: ActionResult<never> = { status: "idle" };

export function errorResult(
  message: string,
  fieldErrors?: Record<string, string[]>,
): ActionResult<never> {
  return { status: "error", message, fieldErrors };
}

export function successResult<TData>(message?: string, data?: TData): ActionResult<TData> {
  return { status: "success", message, data };
}

/** Convert a Zod error into the `fieldErrors` map used by forms. */
export function zodFieldErrors(error: z.ZodError): Record<string, string[]> {
  const map: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const key = issue.path.length > 0 ? String(issue.path[0]) : "_form";
    (map[key] ??= []).push(issue.message);
  }
  return map;
}
