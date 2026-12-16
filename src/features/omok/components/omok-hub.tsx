import {
  FlagIcon,
  Gamepad2Icon,
  HandshakeIcon,
  type LucideIcon,
  PlayIcon,
  RadioIcon,
  TrophyIcon,
} from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

import { EmptyState } from "@/components/layout/empty-state";
import { Button } from "@/components/ui/button";
import { GameCard } from "@/features/omok/components/game-card";
import { ResultsTable } from "@/features/omok/components/results-table";
import { groupGames, recordFor } from "@/features/omok/lobby";
import type { GameRow } from "@/features/omok/row";
import { cn } from "@/lib/utils";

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
    <div className="space-y-10">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Played" value={record.played} icon={Gamepad2Icon} tone="cyan" />
        <Stat label="Won" value={record.won} icon={TrophyIcon} tone="success" />
        <Stat label="Lost" value={record.lost} icon={FlagIcon} tone="brand" />
        <Stat label="Draws" value={record.drawn} icon={HandshakeIcon} tone="muted" />
      </div>

      <Section title="Your games" icon={PlayIcon} count={active.length}>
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

      <Section title="Open games and invitations" icon={RadioIcon} count={joinable.length}>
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
        icon={TrophyIcon}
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
  icon: Icon,
  count,
  action,
  children,
}: {
  title: string;
  icon: LucideIcon;
  count?: number;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-xl font-semibold tracking-tight">
          <Icon className="size-5 text-primary" aria-hidden="true" />
          {title}
          {count ? (
            <span className="rounded-full bg-primary/15 px-2 py-0.5 font-sans text-xs font-semibold text-primary">
              {count}
            </span>
          ) : null}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}

const STAT_TONES = {
  cyan: "from-cyan/25 text-cyan",
  success: "from-success/25 text-success",
  brand: "from-brand/25 text-brand",
  muted: "from-muted text-muted-foreground",
} as const;

function Stat({
  label,
  value,
  icon: Icon,
  tone,
}: {
  label: string;
  value: number;
  icon: LucideIcon;
  tone: keyof typeof STAT_TONES;
}) {
  return (
    <div
      className={cn(
        "flex items-center gap-3 rounded-2xl bg-linear-to-br to-card p-4 ring-1 ring-border",
        STAT_TONES[tone],
      )}
    >
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-background/40">
        <Icon className="size-5" aria-hidden="true" />
      </span>
      <div>
        <p className="font-heading text-3xl leading-none font-semibold text-foreground tabular-nums">
          {value}
        </p>
        <p className="mt-1 text-xs font-medium">{label}</p>
      </div>
    </div>
  );
}
