# joytime — Spec (v1)

Date: 2026-12-16 · Status: Draft, awaiting owner confirmation

## Goal

A production game-group platform where friends sign in with email + OTP, set a unique
display name, and play games against each other or a bot. The first game is omok
(five in a row). Match results are kept per player.

## Stack

Next.js 16 (App Router, `src/`), React 19, Tailwind v4, shadcn/ui, Supabase
(Auth email OTP, Postgres + RLS, Realtime, Storage), Zod 4, Vitest, Vercel.
No separate Node server: Server Actions are the write path, Supabase Realtime
pushes live state. A Node service is only added if a game later needs a tick loop.

## Pages

| Route                  | Who                       | What                                                                                     |
| ---------------------- | ------------------------- | ---------------------------------------------------------------------------------------- |
| `/login`               | anyone                    | Email field → OTP code field → signed in. Redirects to `next`.                           |
| `/games`               | signed in                 | Grid of games (omok only for now). Home after login.                                     |
| `/games/omok`          | signed in                 | Omok hub: last 5 own omok results (link to more), open and invited matches, "New match". |
| `/games/omok/[gameId]` | participant / open viewer | The board. Live via Realtime.                                                            |
| `/history`             | signed in                 | All own finished matches, newest first, any game.                                        |
| `/profile`             | signed in                 | Name, avatar, email. Edit name/avatar. Change email (OTP to new address).                |

A signed-in user without a display name sees a blocking "set your name" modal on every
page except `/login`. Avatar is optional. The modal can only close after a valid, unique
name is saved.

## Auth

- Email delivery: Resend via Supabase custom SMTP (Free plan). Templates in `supabase/templates/`;
  setup steps in `docs/auth-email.md`.
- Supabase `signInWithOtp({ email, shouldCreateUser: true })` then `verifyOtp({ type: "email", token })`.
  Numeric code in the email, no magic link (so it works when the email is opened on a phone).
- `proxy.ts` refreshes the session and redirects anonymous users on protected routes to `/login?next=…`.
- Server reads use the cookie client (RLS). Game-state writes use the service role after an
  RLS-scoped read proves the caller is a participant (same pattern as the portfolio).

## Data

- `profiles` (user_id PK → auth.users, email, display_name unique case-insensitive, avatar_url, timestamps).
  Row created by trigger on auth user insert. Email kept in sync on auth email change.
- `games` (omok): id, board_size, status waiting/playing/finished, creator_id, invited_id, black_id,
  white_id, name snapshots, `bot` boolean + `bot_level`, moves jsonb, outcome five/draw/resign/timeout,
  winner_id, winner_color, timestamps. Broadcast trigger → private Realtime topic `game:<id>`,
  lobby cue → `lobby:omok`.
- Storage bucket `avatars` (public read, service-role write).

## Omok rules (unchanged from portfolio)

Freestyle, black first, exactly five wins, full board is a draw. Board 9–19, default 15.
Resign; the waiting player may claim a win after 5 minutes of silence.

## Omok flows

- **vs bot**: creating the match seats the user and the bot and starts immediately. After each
  human move the Server Action computes the bot reply with the existing `suggestMoves` search
  (depth by level) and writes both moves. Bot games count in history.
- **vs friend, open**: waiting row anyone may join.
- **vs friend, invited**: `invited_id` resolved from a display name or email typed in the form.
  Only that user may join; they see it under "Invited".
- **No rematch**: the result card shows the result and links back to the omok hub. Players start a
  new match from there.

## Constraints

- RLS on every table; clients never update `games` directly.
- Display name: 2–16 chars, letters/digits/space/`_`/`-`, unique (`lower(display_name)` unique index).
- Avatar: PNG/JPEG/WebP/GIF ≤ 2 MB.
- Every mutation: Server Action → Zod parse → authorise → write → `revalidatePath`/Realtime.
- `npm run check` (lint + typecheck + test) passes before each commit.

## Edge cases

- Same name with different casing is a duplicate.
- Two users join an open match at once: guarded update (`status = 'waiting'`) lets one win.
- Simultaneous moves: guarded update on the exact previous move list.
- Bot search runs server side; cap depth so an action stays well under 1 s.
- Email change: profile email updates only after the new address is verified.
- Deleting an account nulls its seats; name snapshots keep history readable.

## Out of scope (v1)

Rankings/ELO, chat, spectating list, push notifications, admin panel, more games,
mobile apps, emotes (portfolio feature, can come back later).

## Acceptance criteria

1. New email → OTP → lands on `/games` with the blocking name modal; cannot close without a valid name.
2. Taking a name someone already has (any casing) is rejected with an inline error.
3. Profile page edits name/avatar; email change requires OTP at the new address.
4. Omok vs bot: bot replies within 1 s; game ends correctly on five/draw/resign.
5. Omok open match: a second account can join; both boards update live without reload.
6. Omok invited match: only the invited name/email can join; others get "reserved".
7. Finished games appear in `/games/omok` (last 5) and `/history` (all), for participants only.
8. No rematch button anywhere.

## Test stubs

- `engine.test.ts`, `ai.test.ts` — ported as-is.
- `profile/schema.test.ts`: should_reject_name_shorter_than_2, should_reject_symbols, should_trim_and_keep_valid.
- `omok/lobby.test.ts`: should_group_invites_open_and_waiting, should_allow_timeout_claim_after_5_minutes.
- `omok/bot.test.ts`: should_block_opponent_four, should_complete_own_five, should_pick_centre_on_empty_board.
- `history.test.ts`: should_only_include_finished_games_of_viewer.
