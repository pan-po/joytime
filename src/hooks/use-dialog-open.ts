"use client";

import { useLayoutEffect, useState } from "react";

/**
 * Open state for a transient dialog.
 *
 * With Cache Components the App Router keeps the last few routes mounted in a
 * React `<Activity>` instead of unmounting them, so `useState` survives
 * navigation. The layout-effect cleanup runs when the route is hidden and
 * closes the dialog, so every visit starts without one.
 */
export function useDialogOpen(initial = false) {
  const [open, setOpen] = useState(initial);

  useLayoutEffect(() => {
    return () => setOpen(false);
  }, []);

  return [open, setOpen] as const;
}
