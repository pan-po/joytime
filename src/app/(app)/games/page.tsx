import { ArrowRightIcon, Gamepad2Icon, SparklesIcon, UsersIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { OmokCover } from "@/features/omok/components/omok-cover";

export const metadata: Metadata = { title: "Games" };

/** The catalogue. One entry per game; omok is the first. */
const GAMES = [
  {
    slug: "omok",
    name: "Omok",
    tagline: "Five in a row. Black moves first; exactly five wins.",
    players: "2 players",
    extras: ["Bot available", "Live boards"],
    Cover: OmokCover,
  },
] as const;

/**
 * Fully static: the proxy and the signed-in layout already gate access, and
 * nothing here depends on the viewer, so it prerenders into the shell and
 * navigations to it are instant.
 */
export default function GamesPage() {
  return (
    <>
      <PageHeader
        eyebrow="The shelf"
        title="Games"
        description="Pick a game to see your matches and start a new one."
        icon={<Gamepad2Icon />}
      />
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {GAMES.map(({ slug, name, tagline, players, extras, Cover }) => (
          <Link
            key={slug}
            href={`/games/${slug}`}
            className="group block lift overflow-hidden rounded-2xl bg-card ring-1 ring-border outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <Cover className="aspect-16/10" />
            <div className="p-5">
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-semibold">{name}</h2>
                <ArrowRightIcon className="ml-auto size-5 text-primary transition-transform group-hover:translate-x-1" />
              </div>
              <p className="mt-1 text-sm text-muted-foreground">{tagline}</p>
              <div className="mt-4 flex flex-wrap gap-1.5">
                <Badge variant="secondary">
                  <UsersIcon /> {players}
                </Badge>
                {extras.map((extra) => (
                  <Badge key={extra} variant="outline">
                    {extra}
                  </Badge>
                ))}
              </div>
            </div>
          </Link>
        ))}
        <div className="flex min-h-64 flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-border bg-card/40 p-6 text-center">
          <span className="flex size-11 items-center justify-center rounded-xl bg-primary/15 text-primary ring-1 ring-primary/30">
            <SparklesIcon className="size-5" aria-hidden="true" />
          </span>
          <p className="font-heading text-lg font-medium">More games soon</p>
          <p className="max-w-xs text-sm text-muted-foreground">
            New tables join the shelf one at a time.
          </p>
        </div>
      </div>
    </>
  );
}
