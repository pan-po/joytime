"use client";

import { useEffect } from "react";
import { toast } from "sonner";

import type { ActionResult } from "@/lib/action-result";

interface FormMessageProps {
  state: ActionResult<unknown>;
}

/**
 * Surfaces the result of a `useActionState` action: inline error banner for
 * failures, toast for success.
 */
export function FormMessage({ state }: FormMessageProps) {
  useEffect(() => {
    if (state.status === "success" && state.message) toast.success(state.message);
  }, [state]);

  if (state.status !== "error") return null;

  return (
    <div
      role="alert"
      className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive"
    >
      {state.message}
    </div>
  );
}
