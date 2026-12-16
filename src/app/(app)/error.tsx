"use client";

import { useEffect } from "react";

import { Button } from "@/components/ui/button";

/**
 * Catches render errors inside the signed-in area (a failed database read,
 * for example) so the user sees a message and a retry instead of a blank page.
 */
export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[app]", error);
  }, [error]);

  return (
    <div className="flex flex-col items-center justify-center gap-4 rounded-2xl border border-dashed border-border bg-card/40 px-6 py-16 text-center">
      <p className="font-medium">Something went wrong loading this page.</p>
      <p className="max-w-sm text-sm text-muted-foreground">
        Please try again. If it keeps happening, the database may not be set up yet.
      </p>
      <Button onClick={reset}>Try again</Button>
    </div>
  );
}
