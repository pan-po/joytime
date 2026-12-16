-- Omok games: lobby rows, in-play state (the move list) and stored results.
-- Rules live in TypeScript (src/features/omok/engine.ts); the database never
-- judges a win. Clients may read and create games but never update them:
-- every state change is a Server Action that proves the caller is a
-- participant (RLS read) and then writes with the service-role key.
-- A trigger broadcasts each change to the private Realtime topic game:<id>,
-- and a cue to lobby:omok so open hub pages refresh.
-- Idempotent: safe to re-run in the SQL editor or via `supabase db push`.

create table if not exists public.games (
  id uuid primary key default gen_random_uuid(),
  board_size int not null default 15 check (board_size between 9 and 19),
  status text not null default 'waiting' check (status in ('waiting', 'playing', 'finished')),
  creator_id uuid references public.profiles (user_id) on delete set null,
  -- Null = open to anyone; otherwise only this player may join.
  invited_id uuid references public.profiles (user_id) on delete set null,
  black_id uuid references public.profiles (user_id) on delete set null,
  white_id uuid references public.profiles (user_id) on delete set null,
  -- Display-name snapshots so results still read after an account is removed
  -- or renamed. The bot seat has a name here and a null id.
  black_name text,
  white_name text,
  -- Set when one seat is the computer. Both null for a game between people.
  bot_color text check (bot_color in ('black', 'white')),
  bot_level text check (bot_level in ('easy', 'normal', 'hard')),
  -- [[row, col], ...] in play order; black plays the even indexes.
  moves jsonb not null default '[]'::jsonb,
  outcome text check (outcome in ('five', 'draw', 'resign', 'timeout')),
  -- 'black' | 'white'; null for a draw.
  winner_color text check (winner_color in ('black', 'white')),
  created_at timestamptz not null default now(),
  started_at timestamptz,
  finished_at timestamptz,
  last_move_at timestamptz,
  constraint games_finished_has_outcome check (status <> 'finished' or outcome is not null),
  constraint games_bot_fields_together check ((bot_color is null) = (bot_level is null))
);

comment on table public.games is
  'Omok matches. moves is the authoritative board; outcome/winner_color are set when status becomes finished.';

create index if not exists games_status_created_idx on public.games (status, created_at desc);
create index if not exists games_black_idx on public.games (black_id);
create index if not exists games_white_idx on public.games (white_id);
create index if not exists games_invited_idx on public.games (invited_id) where invited_id is not null;
create index if not exists games_finished_idx on public.games (finished_at desc) where status = 'finished';

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.games enable row level security;

create or replace function public.is_game_participant(
  creator uuid, invited uuid, black uuid, white uuid
)
returns boolean
language sql
stable
as $$
  select auth.uid() is not null
    and (auth.uid() = creator or auth.uid() = invited or auth.uid() = black or auth.uid() = white);
$$;

drop policy if exists "games: read" on public.games;
create policy "games: read" on public.games
  for select to authenticated using (
    public.is_game_participant(creator_id, invited_id, black_id, white_id)
    or (status = 'waiting' and invited_id is null)
  );

drop policy if exists "games: create own" on public.games;
create policy "games: create own" on public.games
  for insert to authenticated with check (creator_id = auth.uid());

-- No update/delete policies on purpose: Server Actions use the service role.

-- ---------------------------------------------------------------------------
-- Realtime: broadcast every row change to the private topic game:<id>.
-- ---------------------------------------------------------------------------
create or replace function public.games_broadcast()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform realtime.broadcast_changes(
    'game:' || coalesce(new.id, old.id)::text,
    tg_op,
    tg_op,
    tg_table_name,
    tg_table_schema,
    new,
    old
  );
  return null;
end;
$$;

drop trigger if exists games_broadcast on public.games;
create trigger games_broadcast
  after insert or update or delete on public.games
  for each row execute function public.games_broadcast();

-- Only the two sides of a game (plus its creator and invitee while waiting)
-- may receive its broadcasts or share presence on its channel.
create or replace function public.can_access_game_topic(topic text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.games g
    where 'game:' || g.id::text = topic
      and public.is_game_participant(g.creator_id, g.invited_id, g.black_id, g.white_id)
  );
$$;

drop policy if exists "games: participants receive" on realtime.messages;
create policy "games: participants receive" on realtime.messages
  for select to authenticated using (
    realtime.messages.extension in ('broadcast', 'presence')
    and public.can_access_game_topic(realtime.topic())
  );

drop policy if exists "games: participants send" on realtime.messages;
create policy "games: participants send" on realtime.messages
  for insert to authenticated with check (
    realtime.messages.extension in ('broadcast', 'presence')
    and public.can_access_game_topic(realtime.topic())
  );

-- ---------------------------------------------------------------------------
-- Live hub: one cue per statement to lobby:omok. The cue carries no row data,
-- so nothing leaks; every open hub page re-reads as itself through RLS.
-- ---------------------------------------------------------------------------
create or replace function public.lobby_broadcast()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform realtime.send(
    jsonb_build_object('table', tg_table_name, 'op', tg_op),
    'change',
    'lobby:' || tg_argv[0],
    true
  );
  return null;
end;
$$;

drop trigger if exists games_lobby_broadcast on public.games;
create trigger games_lobby_broadcast
  after insert or update or delete on public.games
  for each statement execute function public.lobby_broadcast('omok');

drop policy if exists "lobby: signed-in users receive" on realtime.messages;
create policy "lobby: signed-in users receive" on realtime.messages
  for select to authenticated using (
    realtime.messages.extension = 'broadcast'
    and realtime.topic() like 'lobby:%'
  );
