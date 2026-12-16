import Link from "next/link";
import type { ReactNode } from "react";

import { EmptyState } from "@/components/layout/empty-state";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { GameCard } from "@/features/omok/components/game-card";
import { ResultsTable } from "@/features/omok/components/results-table";
import { groupGames, recordFor } from "@/features/omok/lobby";
import type { GameRow } from "@/features/omok/row";

interface OmokHubProps {
  games: GameRow[];
  /** The viewer's finished omok games, newest first; already limited. */
  recent: GameRow[];
  /** Total finished games, so the hub can say "see all 12". */
  finishedCount: number;
  viewerId: string;
}

export const RECENT_RESULTS = 5;

export function OmokHub({ games, recent, finishedCount, viewerId }: OmokHubProps) {
  const groups = groupGames(games, viewerId);
  const record = recordFor(games, viewerId);
  const active = [...groups.yourTurn, ...groups.theirTurn, ...groups.waitingForOpponent];
  const joinable = [...groups.invites, ...groups.open];

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Played" value={record.played} />
        <Stat label="Won" value={record.won} />
        <Stat label="Lost" value={record.lost} />
        <Stat label="Draws" value={record.drawn} />
      </div>

      <Section title="Your games">
        {active.length === 0 ? (
          <EmptyState
            title="No games in play"
            description="Start one with “New match” or join an open game below."
          />
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {active.map((game) => (
              <GameCard key={game.id} game={game} viewerId={viewerId} />
            ))}
          </div>
        )}
      </Section>

      <Section title="Open games and invitations">
        {joinable.length === 0 ? (
          <EmptyState
            title="Nobody is waiting right now"
            description="Open games and invitations for you show up here."
          />
        ) : (
          <div className="grid gap-3 md:grid-cols-2">
            {joinable.map((game) => (
              <GameCard key={game.id} game={game} viewerId={viewerId} />
            ))}
          </div>
        )}
      </Section>

      <Section
        title="Recent results"
        action={
          finishedCount > recent.length ? (
            <Button variant="ghost" size="sm" render={<Link href="/history" />}>
              See all {finishedCount}
            </Button>
          ) : null
        }
      >
        <ResultsTable games={recent} viewerId={viewerId} />
      </Section>
    </div>
  );
}

function Section({
  title,
  action,
  children,
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <Card size="sm">
      <CardHeader>
        <CardDescription>{label}</CardDescription>
        <CardTitle className="text-3xl tabular-nums">{value}</CardTitle>
      </CardHeader>
    </Card>
  );
}
