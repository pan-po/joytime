import Image from "next/image";

import { cn } from "@/lib/utils";

interface LogoMarkProps {
  /** Rendered size in pixels; the source is 512 × 512. */
  size?: number;
  className?: string;
  priority?: boolean;
}

/** The round joytime logo with a soft cyan halo. */
export function LogoMark({ size = 32, className, priority }: LogoMarkProps) {
  return (
    <Image
      src="/logo.png"
      alt=""
      width={size}
      height={size}
      priority={priority}
      className={cn(
        "rounded-full shadow-[0_0_24px_-6px_color-mix(in_oklab,var(--color-cyan)_70%,transparent)] ring-1 ring-white/15",
        className,
      )}
      style={{ width: size, height: size }}
    />
  );
}
