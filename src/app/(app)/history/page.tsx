import { HistoryIcon } from "lucide-react";
import type { Metadata } from "next";
import { Suspense } from "react";

import { PageHeader } from "@/components/layout/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { ResultsTable } from "@/features/omok/components/results-table";
import { listFinishedForViewer } from "@/features/omok/queries";
import { requireUser } from "@/server/auth";

export const metadata: Metadata = { title: "History" };

/**
 * Every finished match the viewer played, newest first. The header is static;
 * the list is request-bound and streams in behind its own Suspense boundary
 * so client navigations here stay instant.
 */
export default function HistoryPage() {
  return (
    <>
      <PageHeader
        eyebrow="Your record"
        title="History"
        description="Your finished matches across every game."
        icon={<HistoryIcon />}
      />
      <Suspense fallback={<Skeleton className="h-40 w-full rounded-xl" />}>
        <HistoryList />
      </Suspense>
    </>
  );
}

async function HistoryList() {
  const user = await requireUser("/history");
  const games = await listFinishedForViewer(user.id);
  return (
    <section className="space-y-3">
      <h2 className="text-xl font-semibold tracking-tight">Omok</h2>
      <ResultsTable games={games} viewerId={user.id} emptyTitle="No finished matches yet" />
    </section>
  );
}
