-- Namma Theni player count, in the Pannaipuram Supabase project.
-- One game-only table (nt_ prefix). Pannaipuram's own tables are not touched.
-- The table is closed to the public (row level security, no policies);
-- the game reaches it only through nt_hit and nt_players.
-- Kept: a random id per browser and when it opened and played.
-- Not kept: names, contacts, IP addresses, places, links.

create table if not exists public.nt_visitors (
  id          text primary key,
  first_seen  timestamptz not null default now(),
  last_seen   timestamptz not null default now(),
  visits      integer not null default 1,
  played      boolean not null default false,
  played_at   timestamptz,
  mine        boolean not null default false
);
alter table public.nt_visitors enable row level security;
revoke all on public.nt_visitors from anon, authenticated;

-- The private stats page is gone, and so is everything only it used.
drop function if exists public.nt_stats(text);
drop function if exists public.nt_mark(text, text, boolean);
drop function if exists public.nt_set_key(text);
drop function if exists public.nt_key_is_set();
drop function if exists public.nt_key_ok(text);
drop function if exists public.nt_hit(text, text, text, text, text, text, text, text);

-- Count of people who started a ride.
-- 24: connections in India that opened the game before the count began
-- (28 Dec 2026, 11:22 IST), from Cloudflare's records.
create or replace function public.nt_players() returns integer
language sql stable security definer set search_path = public as $$
  select 24 + count(*)::int from nt_visitors where played and not mine
$$;

-- Record an open or a first ride. Answers the player count.
-- "play" also works when the "open" before it never arrived.
create or replace function public.nt_hit(p_id text, p_ev text default 'open') returns integer
language plpgsql security definer set search_path = public as $$
begin
  if p_id is null or p_id !~ '^[A-Za-z0-9_-]{8,64}$' then
    raise exception 'bad id';
  end if;
  if p_ev = 'play' then
    insert into nt_visitors as v (id, played, played_at) values (p_id, true, now())
    on conflict (id) do update set played = true, played_at = coalesce(v.played_at, now()), last_seen = now();
  else
    insert into nt_visitors as v (id) values (p_id)
    on conflict (id) do update set last_seen = now(), visits = v.visits + 1;
  end if;
  return nt_players();
end $$;

revoke all on function public.nt_players(), public.nt_hit(text, text) from public;
grant execute on function public.nt_players(), public.nt_hit(text, text) to anon, authenticated;
