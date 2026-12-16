"use client";

import { Loader2Icon } from "lucide-react";
import type { ReactElement, ReactNode } from "react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { useDialogOpen } from "@/hooks/use-dialog-open";

interface ConfirmDialogProps {
  /** Element that opens the dialog. */
  trigger: ReactElement;
  title: ReactNode;
  description: ReactNode;
  /** True while the action's transition is running. */
  pending: boolean;
  /**
   * Starts the action. Call `close` once it succeeded. On failure leave the
   * dialog open so the error toast is read in context and the user can retry.
   */
  onConfirm: (close: () => void) => void;
  confirmLabel: string;
  pendingLabel: string;
  cancelLabel?: string;
}

/**
 * Confirmation step for an irreversible action. While `pending` both buttons
 * are disabled and the dialog cannot be dismissed, so the user watches the
 * action finish (or fail) in place.
 */
export function ConfirmDialog({
  trigger,
  title,
  description,
  pending,
  onConfirm,
  confirmLabel,
  pendingLabel,
  cancelLabel = "Cancel",
}: ConfirmDialogProps) {
  const [open, setOpen] = useDialogOpen();

  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        if (!next && pending) return;
        setOpen(next);
      }}
    >
      <AlertDialogTrigger render={trigger} />
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{description}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={pending}>{cancelLabel}</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            disabled={pending}
            aria-busy={pending}
            onClick={() => onConfirm(() => setOpen(false))}
          >
            {pending ? <Loader2Icon className="animate-spin" data-icon="inline-start" /> : null}
            {pending ? pendingLabel : confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
