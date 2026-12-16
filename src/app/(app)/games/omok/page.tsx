import { CircleDotIcon } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { LiveLobby } from "@/features/omok/components/live-lobby";
import { NewMatchDialog } from "@/features/omok/components/new-match-dialog";
import { OmokHub, RECENT_RESULTS } from "@/features/omok/components/omok-hub";
import { OMOK_PATH } from "@/features/omok/lobby";
import { listFinishedForViewer, listGamesForViewer } from "@/features/omok/queries";
import { requireUser } from "@/server/auth";

export const metadata: Metadata = { title: "Omok" };

/** The omok hub: your games, open games and invitations, and your last few results. */
export default function OmokHubPage() {
  return (
    <>
      <PageHeader
        eyebrow="Game hub"
        title="Omok"
        description="Five in a row. Black moves first; exactly five wins."
        icon={<CircleDotIcon />}
        actions={
          <>
            <Button variant="outline" render={<Link href="/games" />}>
              All games
            </Button>
            <NewMatchDialog />
          </>
        }
      />
      <LiveLobby />
      <Suspense fallback={<HubSkeleton />}>
        <HubContent />
      </Suspense>
    </>
  );
}

async function HubContent() {
  const user = await requireUser(OMOK_PATH);
  const [games, finished] = await Promise.all([
    listGamesForViewer(),
    listFinishedForViewer(user.id),
  ]);
  return (
    <OmokHub
      games={games}
      recent={finished.slice(0, RECENT_RESULTS)}
      finishedCount={finished.length}
      viewerId={user.id}
    />
  );
}

function HubSkeleton() {
  return (
    <div className="space-y-8">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-20 rounded-2xl" />
        ))}
      </div>
      <Skeleton className="h-32 rounded-xl" />
      <Skeleton className="h-32 rounded-xl" />
    </div>
  );
}
