import type { Metadata } from "next";
import Link from "next/link";

import { PageHeader } from "@/components/layout/page-header";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata: Metadata = { title: "Games" };

/** The catalogue. One entry per game; omok is the first. */
const GAMES = [
  {
    slug: "omok",
    name: "Omok",
    tagline: "Five in a row. Black moves first; exactly five wins.",
    players: "2 players · bot available",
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
        title="Games"
        description="Pick a game to see your matches and start a new one."
      />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {GAMES.map((game) => (
          <Link
            key={game.slug}
            href={`/games/${game.slug}`}
            className="group rounded-xl outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <Card className="h-full transition-colors group-hover:bg-muted/50">
              <CardHeader>
                <CardTitle>{game.name}</CardTitle>
                <CardDescription>{game.tagline}</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="text-xs text-muted-foreground">{game.players}</p>
              </CardContent>
            </Card>
          </Link>
        ))}
      </div>
    </>
  );
}
