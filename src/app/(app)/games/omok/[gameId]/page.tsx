import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { GameRoom } from "@/features/omok/components/game-room";
import { OMOK_PATH } from "@/features/omok/lobby";
import { getGameForViewer } from "@/features/omok/queries";
import { gameIdSchema } from "@/features/omok/schema";
import { listPlayerDirectory } from "@/features/profile/queries";
import { requireUser } from "@/server/auth";

export const metadata: Metadata = { title: "Omok match" };

/**
 * The board. The row is read once on the server (RLS decides who may see it);
 * `GameRoom` then keeps it live over the private Realtime channel.
 */
export default function GamePage({ params }: PageProps<"/games/omok/[gameId]">) {
  return (
    <>
      <PageHeader
        title="Omok"
        description="Exactly five in a row wins. Black moves first."
        actions={
          <Button variant="outline" render={<Link href={OMOK_PATH} />}>
            Back to omok
          </Button>
        }
      />
      <Suspense
        fallback={
          <Skeleton className="mx-auto aspect-square w-full max-w-[min(100%,70vh)] rounded-md" />
        }
      >
        <Room params={params} />
      </Suspense>
    </>
  );
}

async function Room({ params }: Pick<PageProps<"/games/omok/[gameId]">, "params">) {
  const { gameId } = await params;
  if (!gameIdSchema.safeParse(gameId).success) notFound();

  const user = await requireUser(`${OMOK_PATH}/${gameId}`);
  const [game, directory] = await Promise.all([getGameForViewer(gameId), listPlayerDirectory()]);
  if (!game) notFound();

  return <GameRoom game={game} directory={directory} viewerId={user.id} />;
}
