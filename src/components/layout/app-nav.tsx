"use client";

import { Gamepad2Icon, HistoryIcon, LogOutIcon, UserIcon } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { LogoMark } from "@/components/brand/logo-mark";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { signOut } from "@/features/auth/actions";
import { initialsOf } from "@/features/profile/players";
import { cn } from "@/lib/utils";

const LINKS = [
  { href: "/games", label: "Games", icon: Gamepad2Icon },
  { href: "/history", label: "History", icon: HistoryIcon },
  { href: "/profile", label: "Profile", icon: UserIcon },
] as const;

interface AppNavProps {
  name: string;
  avatarUrl: string | null;
}

/** Top bar: logo, the three sections as pills, who is signed in, sign out. */
export function AppNav({ name, avatarUrl }: AppNavProps) {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-40 border-b border-border glass">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center gap-3 px-4">
        <Link
          href="/games"
          className="flex items-center gap-2.5 rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          <LogoMark size={34} />
          <span className="hidden font-heading text-xl font-semibold tracking-tight sm:inline">
            joytime
          </span>
        </Link>
        <nav
          aria-label="Main"
          className="ml-1 flex items-center gap-1 rounded-full bg-background/50 p-1 ring-1 ring-border"
        >
          {LINKS.map(({ href, label, icon: Icon }) => {
            const active = pathname === href || pathname.startsWith(`${href}/`);
            return (
              <Link
                key={href}
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "flex h-8 items-center gap-1.5 rounded-full px-3 text-sm font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/50",
                  active
                    ? "bg-primary text-primary-foreground shadow-[0_6px_18px_-8px_var(--color-cyan)]"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground",
                )}
              >
                <Icon className="size-4" aria-hidden="true" />
                <span className="hidden sm:inline">{label}</span>
              </Link>
            );
          })}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <Link
            href="/profile"
            className="flex items-center gap-2 rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            aria-label="Your profile"
          >
            <Avatar className="size-8 ring-2 ring-primary/40">
              {avatarUrl ? <AvatarImage src={avatarUrl} alt="" /> : null}
              <AvatarFallback className="bg-primary/20 text-xs font-semibold text-primary">
                {initialsOf(name)}
              </AvatarFallback>
            </Avatar>
            <span className="hidden max-w-32 truncate text-sm font-medium sm:inline">{name}</span>
          </Link>
          <form action={signOut}>
            <Button type="submit" variant="ghost" size="icon-sm" aria-label="Sign out">
              <LogOutIcon />
            </Button>
          </form>
        </div>
      </div>
    </header>
  );
}
