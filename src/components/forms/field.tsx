import type { ReactNode } from "react";

import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

interface FieldProps {
  name: string;
  label: string;
  hint?: string;
  errors?: string[];
  className?: string;
  children: ReactNode;
}

/**
 * Labelled form field with inline validation errors.
 * The child input must use `id={name}` so the label and error are associated.
 */
export function Field({ name, label, hint, errors, className, children }: FieldProps) {
  const errorId = `${name}-error`;
  const hintId = `${name}-hint`;
  const hasError = Boolean(errors?.length);

  return (
    <div className={cn("space-y-2", className)} data-invalid={hasError || undefined}>
      <Label htmlFor={name}>{label}</Label>
      {children}
      {hint && !hasError ? (
        <p id={hintId} className="text-xs text-muted-foreground">
          {hint}
        </p>
      ) : null}
      {hasError ? (
        <p id={errorId} role="alert" className="text-xs text-destructive">
          {errors?.join(" ")}
        </p>
      ) : null}
    </div>
  );
}

/** Props to spread onto the input so assistive tech reads the hint/error. */
export function fieldAria(name: string, errors?: string[], hint?: string) {
  const hasError = Boolean(errors?.length);
  return {
    id: name,
    name,
    "aria-invalid": hasError || undefined,
    "aria-describedby": hasError ? `${name}-error` : hint ? `${name}-hint` : undefined,
  } as const;
}
