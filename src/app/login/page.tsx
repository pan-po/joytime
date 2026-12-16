import { BotIcon, UserPlusIcon, ZapIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { DemoBoard } from "@/components/brand/demo-board";
import { LogoMark } from "@/components/brand/logo-mark";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { LoginForm } from "@/features/auth/components/login-form";
import { HOME_PATH } from "@/proxy";

export const metadata: Metadata = { title: "Sign in", robots: { index: false } };

const PERKS = [
  { icon: ZapIcon, text: "Boards update live for everyone at the table" },
  { icon: UserPlusIcon, text: "Invite a friend by name or email" },
  { icon: BotIcon, text: "Or warm up against the bot right away" },
] as const;

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <main className="mx-auto grid w-full max-w-5xl flex-1 items-center gap-12 px-4 py-12 lg:grid-cols-[1fr_minmax(0,24rem)] lg:py-20">
      <section className="flex flex-col items-center text-center lg:items-start lg:text-left">
        <Link href="/" className="flex items-center gap-3 rounded-full">
          <LogoMark size={56} priority />
          <span className="font-heading text-3xl font-semibold tracking-tight">joytime</span>
        </Link>
        <h1 className="mt-6 text-4xl font-semibold tracking-tight">
          Welcome back <span className="text-glow">to the table.</span>
        </h1>
        <ul className="mt-6 space-y-3 text-left text-sm text-muted-foreground">
          {PERKS.map(({ icon: Icon, text }) => (
            <li key={text} className="flex items-center gap-3">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary ring-1 ring-primary/30">
                <Icon className="size-4" aria-hidden="true" />
              </span>
              {text}
            </li>
          ))}
        </ul>
        <div className="mt-10 hidden w-full max-w-xs lg:block">
          <DemoBoard />
        </div>
      </section>

      <Card className="w-full ring-border glass">
        <CardHeader>
          <CardTitle className="text-2xl">Sign in</CardTitle>
          <CardDescription>No password. We email you a one-time code.</CardDescription>
        </CardHeader>
        <CardContent>
          <Suspense fallback={<Skeleton className="h-32 w-full" />}>
            <LoginFormWithNext searchParams={searchParams} />
          </Suspense>
        </CardContent>
      </Card>
    </main>
  );
}

async function LoginFormWithNext({ searchParams }: Pick<PageProps<"/login">, "searchParams">) {
  const { next } = await searchParams;
  const nextPath = typeof next === "string" ? next : HOME_PATH;
  return <LoginForm nextPath={nextPath} />;
}
