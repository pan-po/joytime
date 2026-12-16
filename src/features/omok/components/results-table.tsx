import Link from "next/link";

import { EmptyState } from "@/components/layout/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { OMOK_PATH, OUTCOME_LABELS, colorOf, opponentName, resultFor } from "@/features/omok/lobby";
import type { GameRow } from "@/features/omok/row";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";

interface ResultsTableProps {
  games: GameRow[];
  viewerId: string;
  emptyTitle?: string;
}

const TONE = {
  won: "bg-success/15 text-success",
  lost: "bg-brand/15 text-brand",
  draw: "bg-muted text-muted-foreground",
} as const;

const LABEL = { won: "Won", lost: "Lost", draw: "Draw" } as const;

/** Finished games from the viewer's side: when, against whom, as which colour, how it ended. */
export function ResultsTable({
  games,
  viewerId,
  emptyTitle = "No finished games yet",
}: ResultsTableProps) {
  if (games.length === 0) {
    return (
      <EmptyState title={emptyTitle} description="Results appear here as soon as a match ends." />
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl bg-card ring-1 ring-border">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>When</TableHead>
            <TableHead>Opponent</TableHead>
            <TableHead>You played</TableHead>
            <TableHead>Result</TableHead>
            <TableHead className="text-right">Board</TableHead>
            <TableHead className="w-20" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {games.map((game) => {
            const result = resultFor(game, viewerId);
            const mine = colorOf(game, viewerId);
            const outcome = game.outcome ? OUTCOME_LABELS[game.outcome] : "";
            return (
              <TableRow key={game.id}>
                <TableCell className="whitespace-nowrap text-muted-foreground">
                  {game.finished_at ? formatDateTime(game.finished_at) : "—"}
                </TableCell>
                <TableCell className="max-w-48 truncate">
                  {opponentName(game, viewerId) ?? "—"}
                </TableCell>
                <TableCell className="capitalize">{mine ?? "—"}</TableCell>
                <TableCell>
                  {result ? (
                    <Badge className={cn("gap-1.5", TONE[result])}>
                      {LABEL[result]}
                      <span className="opacity-70">· {outcome}</span>
                    </Badge>
                  ) : (
                    outcome
                  )}
                </TableCell>
                <TableCell className="text-right tabular-nums">{game.board_size}</TableCell>
                <TableCell className="text-right">
                  <Button
                    size="sm"
                    variant="ghost"
                    render={<Link href={`${OMOK_PATH}/${game.id}`} />}
                  >
                    View
                  </Button>
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
