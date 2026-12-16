"use client";

import { useCallback, useTransition } from "react";
import { toast } from "sonner";

import type { ActionResult } from "@/lib/action-result";

/** Run a Server Action in a transition and surface its result as a toast. */
export function useActionRun() {
  const [pending, startTransition] = useTransition();

  const run = useCallback(
    <TData>(task: () => Promise<ActionResult<TData>>, onSuccess?: (data?: TData) => void) => {
      startTransition(async () => {
        const result = await task();
        if (result.status === "error") {
          toast.error(result.message);
          return;
        }
        if (result.status === "success") {
          if (result.message) toast.success(result.message);
          onSuccess?.(result.data);
        }
      });
    },
    [startTransition],
  );

  return { pending, run };
}
