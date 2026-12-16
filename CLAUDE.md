# CLAUDE.md

joytime: a game-group platform. Next.js 16 (App Router, `cacheComponents: true`), React 19,
Tailwind v4, shadcn/ui (Base UI preset), Supabase (email OTP auth, Postgres, Realtime, Storage),
Zod 4, Vitest. Deployed on Vercel. Spec: `tasks/spec.md`. Plan: `tasks/todo.md`.

## Non-negotiables

- Read `node_modules/next/dist/docs/` before using a Next API you have not used in this repo.
  `middleware.ts` is `proxy.ts`; `params`/`searchParams` are Promises; anything that reads
  cookies must be under `<Suspense>`.
- Every mutation: `"use server"` → `requireSignedIn()` → Zod parse → Supabase → revalidate.
  Return `ActionResult`; never throw to the client.
- Clients never update game rows. A Server Action reads through the cookie client (RLS proves
  participation), then writes with the service role using a guarded update.
- `createClient()` (cookie client) awaits `connection()`; never call it inside `use cache`.
- shadcn here is Base UI: use `render={<Link … />}`, not `asChild`.
- Display names are unique case-insensitively; the DB index is the source of truth, the
  action maps the unique violation to a field error.
- No rematch feature. A finished game links back to the game hub.

## Commands

`npm run check` (lint + typecheck + test) must pass before finishing.
`npm run db:start` runs the local Supabase stack; `npm run db:reset` reapplies migrations;
`npm run db:types` regenerates `src/lib/supabase/database.types.ts` after schema changes.
Migrations: `supabase/migrations/YYYYMMDDHHMMSS_<name>.sql`, idempotent.

## Layout

`src/app` (routes) · `src/features/<domain>/{schema,queries,actions,components}` ·
`src/server` (server-only helpers) · `src/lib` (pure) · `src/components/ui` (shadcn) ·
`supabase/migrations`.

## Reference

The omok engine, AI, board and realtime channel were ported from the portfolio project at
`D:\WorkSpace\potorfolio` (`src/features/games/omok`, `src/features/games/components`).
