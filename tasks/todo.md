# joytime — Plan

## Phase 1 — Foundation

- [x] Scaffold Next.js 16 + Tailwind v4 (`create-next-app`, src dir, App Router)
- [x] Install deps: @supabase/ssr, supabase-js, zod, lucide-react, sonner, vitest, prettier, supabase CLI
- [x] Project config: prettier, vitest, scripts (`check`, `db:*`), CLAUDE.md, .env.example
- [x] shadcn/ui init + base components (button, input, dialog, avatar, card, label, badge, table…)
- [x] Supabase: `supabase init`, migration `profiles` + trigger + RLS + avatars bucket, OTP email templates
- [x] Supabase clients: server (cookies), browser, service role; `proxy.ts` session refresh + route guard
- [x] Env contract (`src/lib/env.ts`, `env.server.ts`, Zod)

## Phase 2 — Auth + profile

- [x] `/login`: email → OTP code → verify → redirect (`features/auth`)
- [x] `getCurrentUser` / `requireUser` / `requireSignedIn` (`src/server/auth.ts`)
- [x] Blocking name modal (unique name via DB index → field error, avatar optional)
- [x] `/profile`: edit name/avatar, change email with OTP to the new address
- [x] App shell: nav (Games, History, Profile), sign out
- [ ] Verified end to end against the local stack (sign in, name modal, duplicate name, email change)

## Phase 3 — Pages

- [x] `/games` grid (omok card)
- [x] `/history` shell (empty state until omok lands)

## Phase 4 — Omok (port from D:\WorkSpace\potorfolio)

- [x] `games` migration (+ bot columns, broadcast + lobby triggers, Realtime policies)
- [x] Port engine + ai + tests unchanged
- [x] Port board, game room, channel hook; rematch, emotes and admin hints removed
- [x] Actions: create (bot / open / invited by name or email), join, cancel, move (+ bot reply), resign, timeout
- [x] `/games/omok` hub: last 5 results, open + invited matches, New match dialog
- [x] `/games/omok/[gameId]`
- [x] `/history` reads finished games
- [x] Browser-verified on the local stack: OTP sign-in, name modal + duplicate name, bot game,
      resign → result card (no rematch), open game join with live updates both ways,
      invitation by name (case-insensitive), unknown name error

## Phase 5 — Ship

- [ ] Supabase prod project: Resend SMTP + templates + email settings (`docs/auth-email.md`)
- [ ] Vercel project + env vars
- [ ] `npm run check` green, first deploy

## Resuming From Here

Phases 1–4 are built and verified locally. Next is Phase 5 (hosted Supabase + Vercel).

`.env.local` now points at the hosted project `hbppqrbomfmowfrgpzlu`. It has no schema yet.
Owner runs once (needs a browser login and the DB password):

```
npx supabase login
npx supabase link --project-ref hbppqrbomfmowfrgpzlu
npm run db:push
npm run db:types:remote
```

Then Resend SMTP + templates per `docs/auth-email.md`, or codes never arrive.
Local alternative: `npm run db:start`, local keys from `.env.example`, Mailpit at http://127.0.0.1:54324.
