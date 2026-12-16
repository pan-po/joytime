import type { Metadata } from "next";
import {
  ArrowRightIcon,
  BotIcon,
  Gamepad2Icon,
  MailIcon,
  SparklesIcon,
  TrophyIcon,
  UserPlusIcon,
  UserRoundIcon,
  ZapIcon,
} from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { Confetti } from "@/components/brand/confetti";
import { DemoBoard } from "@/components/brand/demo-board";
import { LogoMark } from "@/components/brand/logo-mark";
import { Button } from "@/components/ui/button";
import { OmokCover } from "@/features/omok/components/omok-cover";
import { LOGIN_PATH } from "@/proxy";

export const metadata: Metadata = {
  title: "joytime · game night, any night",
  description:
    "A cosy online table for your game group. Invite friends by name, play live from anywhere, and keep every result.",
};

const STEPS = [
  {
    icon: MailIcon,
    title: "Sign in with a code",
    text: "No password to remember. We email you a one-time code and you are in.",
  },
  {
    icon: UserRoundIcon,
    title: "Pick your player name",
    text: "The name your friends know you by. It shows on every board and result.",
  },
  {
    icon: Gamepad2Icon,
    title: "Open a table",
    text: "Invite a friend by name, leave it open for anyone, or warm up against the bot.",
  },
] as const;

const PERKS = [
  {
    icon: ZapIcon,
    title: "Live boards",
    text: "Every stone shows up on your friend's screen the moment it lands.",
  },
  {
    icon: UserPlusIcon,
    title: "Invite by name",
    text: "Type a friend's name or email and the table waits just for them.",
  },
  {
    icon: BotIcon,
    title: "Practice anytime",
    text: "Three bot levels for when nobody else is awake.",
  },
  {
    icon: TrophyIcon,
    title: "Every result kept",
    text: "Wins, losses and draws, per player, from the very first game.",
  },
] as const;

/** The public landing page. Signed-in visitors are sent to /games by the proxy. */
export default function LandingPage() {
  return (
    <div className="flex flex-1 flex-col">
      <header className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-4">
        <Link href="/" className="flex items-center gap-2.5 rounded-full">
          <LogoMark size={36} priority />
          <span className="font-heading text-xl font-semibold tracking-tight">joytime</span>
        </Link>
        <Button variant="outline" render={<Link href={LOGIN_PATH} />}>
          Sign in
        </Button>
      </header>

      <main className="flex-1">
        <Hero />
        <Section id="how" eyebrow="How it works" title="Three steps to the first move">
          <ol className="grid gap-4 md:grid-cols-3">
            {STEPS.map((step, index) => (
              <li
                key={step.title}
                className="relative lift rounded-2xl bg-card p-6 ring-1 ring-border"
              >
                <span className="absolute top-5 right-5 font-heading text-4xl font-semibold text-foreground/10">
                  {index + 1}
                </span>
                <Tile>
                  <step.icon />
                </Tile>
                <h3 className="mt-4 text-lg font-semibold">{step.title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{step.text}</p>
              </li>
            ))}
          </ol>
        </Section>

        <Section eyebrow="Games" title="Start with omok. More tables are coming.">
          <div className="grid gap-4 sm:grid-cols-2">
            <Link
              href={LOGIN_PATH}
              className="group block lift overflow-hidden rounded-2xl bg-card ring-1 ring-border outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              <OmokCover className="aspect-video" />
              <div className="flex items-center gap-3 p-5">
                <div>
                  <h3 className="text-lg font-semibold">Omok</h3>
                  <p className="text-sm text-muted-foreground">
                    Five in a row. Black moves first; exactly five wins.
                  </p>
                </div>
                <ArrowRightIcon className="ml-auto size-5 shrink-0 text-primary transition-transform group-hover:translate-x-1" />
              </div>
            </Link>
            <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-border bg-card/40 p-8 text-center">
              <Tile>
                <SparklesIcon />
              </Tile>
              <h3 className="text-lg font-semibold">Your next favourite</h3>
              <p className="max-w-xs text-sm text-muted-foreground">
                New games join the shelf one at a time, each one built for a small group of friends.
              </p>
            </div>
          </div>
        </Section>

        <Section eyebrow="Why joytime" title="Made for small groups who like to play">
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {PERKS.map((perk) => (
              <li key={perk.title} className="rounded-2xl bg-card p-5 ring-1 ring-border">
                <Tile>
                  <perk.icon />
                </Tile>
                <h3 className="mt-3 font-semibold">{perk.title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{perk.text}</p>
              </li>
            ))}
          </ul>
        </Section>

        <section className="mx-auto w-full max-w-6xl px-4 pt-6 pb-20">
          <div className="relative overflow-hidden rounded-3xl bg-[linear-gradient(120deg,color-mix(in_oklab,var(--color-cyan)_22%,var(--card)),color-mix(in_oklab,var(--color-brand)_22%,var(--card)))] p-8 text-center ring-1 ring-border sm:p-12">
            <Confetti />
            <h2 className="relative text-3xl font-semibold tracking-tight sm:text-4xl">
              Ready when your friends are
            </h2>
            <p className="relative mx-auto mt-3 max-w-md text-muted-foreground">
              Sign in, pick a name, open a table. The first game takes less than a minute.
            </p>
            <Button size="lg" className="relative mt-6 px-6" render={<Link href={LOGIN_PATH} />}>
              Start playing <ArrowRightIcon data-icon="inline-end" />
            </Button>
          </div>
        </section>
      </main>

      <footer className="border-t border-border">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-6 text-sm text-muted-foreground">
          <span className="flex items-center gap-2">
            <LogoMark size={22} /> joytime
          </span>
          <span>A table for your game group.</span>
        </div>
      </footer>
    </div>
  );
}

function Hero() {
  return (
    <section className="mx-auto grid w-full max-w-6xl items-center gap-12 overflow-x-clip px-4 pt-12 pb-20 lg:grid-cols-[1.1fr_0.9fr] lg:pt-20">
      <div className="relative">
        <p className="text-xs font-semibold tracking-widest text-primary uppercase">
          A table for your game group
        </p>
        <h1 className="mt-3 text-4xl leading-[1.05] font-semibold tracking-tight sm:text-6xl">
          Game night, <span className="text-glow">any night.</span>
        </h1>
        <p className="mt-5 max-w-lg text-lg text-muted-foreground">
          Invite your friends by name, play live from anywhere, and keep every result. Start with
          omok; more games are on the way.
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <Button size="lg" className="px-6" render={<Link href={LOGIN_PATH} />}>
            Start playing <ArrowRightIcon data-icon="inline-end" />
          </Button>
          <Button size="lg" variant="outline" render={<Link href="#how" />}>
            How it works
          </Button>
        </div>
        <p className="mt-4 text-xs text-muted-foreground">Free. No password. Works on a phone.</p>
      </div>

      <div className="relative mx-auto w-full max-w-md">
        <FloatingStone className="-top-6 -left-8 size-14 bg-[radial-gradient(circle_at_35%_30%,#555,#111_70%)] [--tilt:-8deg]" />
        <FloatingStone className="top-12 -right-10 size-10 bg-[radial-gradient(circle_at_35%_30%,#fff,#d9d3c6_75%)] [--tilt:6deg] [animation-delay:1.2s]" />
        <FloatingStone className="-right-4 -bottom-8 size-16 bg-primary/80 [--tilt:12deg] [animation-delay:2.1s]" />
        <FloatingStone className="-bottom-5 left-10 size-8 bg-brand [--tilt:-4deg] [animation-delay:0.6s]" />
        <DemoBoard />
        <div className="absolute -bottom-6 left-1/2 flex -translate-x-1/2 items-center gap-2 rounded-full px-4 py-2 text-sm font-medium whitespace-nowrap ring-1 ring-border glass">
          <span className="size-2 animate-omok-blink rounded-full bg-success" />
          Black wins with five in a row
        </div>
      </div>
    </section>
  );
}

function Section({
  id,
  eyebrow,
  title,
  children,
}: {
  id?: string;
  eyebrow: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section id={id} className="mx-auto w-full max-w-6xl scroll-mt-20 px-4 py-12">
      <p className="text-xs font-semibold tracking-widest text-primary uppercase">{eyebrow}</p>
      <h2 className="mt-2 mb-8 text-3xl font-semibold tracking-tight">{title}</h2>
      {children}
    </section>
  );
}

function Tile({ children }: { children: ReactNode }) {
  return (
    <div
      aria-hidden="true"
      className="flex size-11 items-center justify-center rounded-xl bg-primary/15 text-primary ring-1 ring-primary/30 [&_svg]:size-5"
    >
      {children}
    </div>
  );
}

function FloatingStone({ className }: { className: string }) {
  return (
    <span
      aria-hidden="true"
      className={`absolute animate-joy-float rounded-full shadow-[0_10px_30px_-10px_rgba(0,0,0,0.8)] ${className}`}
    />
  );
}
