import type { ReactNode } from "react";

interface EmptyStateProps {
  title: string;
  description?: string;
  action?: ReactNode;
}

/** A friendly "nothing here yet" box with a small stone illustration. */
export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card/40 px-6 py-12 text-center">
      <StonePile />
      <p className="mt-4 font-heading text-lg font-medium">{title}</p>
      {description ? (
        <p className="mt-1 max-w-sm text-sm text-muted-foreground">{description}</p>
      ) : null}
      {action ? <div className="mt-6">{action}</div> : null}
    </div>
  );
}

function StonePile() {
  return (
    <div aria-hidden="true" className="flex items-end gap-1">
      <span className="size-5 rounded-full bg-[radial-gradient(circle_at_35%_30%,#fff,#d9d3c6_75%)] opacity-80" />
      <span className="size-7 animate-joy-float rounded-full bg-[radial-gradient(circle_at_35%_30%,#555,#111_70%)] [--tilt:0deg]" />
      <span className="size-4 rounded-full bg-primary/70" />
    </div>
  );
}
