"use client";

import { Gamepad2Icon, HistoryIcon, LogOutIcon, UserIcon } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";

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

/** Top bar: wordmark, the three sections, who is signed in, sign out. */
export function AppNav({ name, avatarUrl }: AppNavProps) {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur">
      <div className="mx-auto flex h-14 w-full max-w-5xl items-center gap-4 px-4">
        <Link href="/games" className="flex items-center gap-2 text-lg font-semibold tracking-tight">
          <Image src="/logo.png" alt="" width={28} height={28} priority className="size-7 rounded-full" />
          joytime
        </Link>
        <nav aria-label="Main" className="flex items-center gap-1">
          {LINKS.map(({ href, label, icon: Icon }) => {
            const active = pathname === href || pathname.startsWith(`${href}/`);
            return (
              <Button
                key={href}
                variant={active ? "secondary" : "ghost"}
                size="sm"
                aria-current={active ? "page" : undefined}
                render={<Link href={href} />}
              >
                <Icon data-icon="inline-start" />
                <span className="hidden sm:inline">{label}</span>
              </Button>
            );
          })}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <Link href="/profile" className="flex items-center gap-2" aria-label="Your profile">
            <Avatar className="size-7">
              {avatarUrl ? <AvatarImage src={avatarUrl} alt="" /> : null}
              <AvatarFallback className="text-xs">{initialsOf(name)}</AvatarFallback>
            </Avatar>
            <span className={cn("hidden max-w-32 truncate text-sm sm:inline")}>{name}</span>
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
