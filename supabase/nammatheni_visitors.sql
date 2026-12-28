-- Namma Theni visitor count, in the Pannaipuram Supabase project.
-- Three game-only tables (nt_ prefix). Pannaipuram's own tables are not touched.
-- The tables are closed to the public (row level security, no policies);
-- the game reaches them only through the nt_ functions below.
-- Kept: a random id per browser, a rough place (country, state, city from
-- Cloudflare, or the browser's time zone), the link they came from, phone or
-- computer. Not kept: names, contacts, IP addresses, exact location.

create table if not exists public.nt_visitors (
  id          text primary key,
  first_seen  timestamptz not null default now(),
  last_seen   timestamptz not null default now(),
  visits      integer not null default 1,
  played      boolean not null default false,
  played_at   timestamptz,
  country     text,
  region      text,
  city        text,
  tz          text,
  source      text,
  device      text,
  mine        boolean not null default false
);
create index if not exists nt_visitors_last_seen on public.nt_visitors (last_seen desc);

create table if not exists public.nt_visit_days (
  id    text not null references public.nt_visitors (id) on delete cascade,
  day   date not null,
  opens integer not null default 1,
  primary key (id, day)
);
create index if not exists nt_visit_days_day on public.nt_visit_days (day);

create table if not exists public.nt_config (
  k text primary key,
  v text not null
);

alter table public.nt_visitors   enable row level security;
alter table public.nt_visit_days enable row level security;
alter table public.nt_config     enable row level security;
revoke all on public.nt_visitors, public.nt_visit_days, public.nt_config from anon, authenticated;

-- Count of people who started a ride, leaving out the owner's devices.
create or replace function public.nt_players() returns integer
language sql stable security definer set search_path = public as $$
  select count(*)::int from nt_visitors where played and not mine
$$;

-- Record an open or a first ride. Answers the player count.
create or replace function public.nt_hit(
  p_id text, p_ev text default 'open', p_src text default null,
  p_country text default null, p_region text default null, p_city text default null,
  p_tz text default null, p_device text default null
) returns integer
language plpgsql security definer set search_path = public as $$
declare
  v_src text := left(nullif(regexp_replace(regexp_replace(lower(coalesce(p_src, '')), '[^a-z0-9._-]+', '-', 'g'), '^-+|-+$', '', 'g'), ''), 40);
begin
  if p_id is null or p_id !~ '^[A-Za-z0-9_-]{8,64}$' then
    raise exception 'bad id';
  end if;
  if p_ev = 'play' then
    update nt_visitors set played = true, played_at = coalesce(played_at, now()), last_seen = now() where id = p_id;
  else
    insert into nt_visitors as v (id, country, region, city, tz, source, device)
    values (p_id, left(p_country, 8), left(p_region, 60), left(p_city, 60), left(p_tz, 60),
            coalesce(v_src, 'direct'), case when p_device in ('phone', 'tablet', 'computer') then p_device end)
    on conflict (id) do update set
      last_seen = now(), visits = v.visits + 1,
      country = coalesce(v.country, excluded.country), region = coalesce(v.region, excluded.region),
      city = coalesce(v.city, excluded.city), tz = coalesce(v.tz, excluded.tz);
    insert into nt_visit_days as d (id, day) values (p_id, (now() at time zone 'Asia/Kolkata')::date)
    on conflict (id, day) do update set opens = d.opens + 1;
  end if;
  return nt_players();
end $$;

-- The stats key is kept only as a hash. It can be set once from /stats.
create or replace function public.nt_key_ok(p_key text) returns boolean
language sql stable security definer set search_path = public, extensions as $$
  select exists (select 1 from nt_config where k = 'stats_key_sha256'
                 and v = encode(extensions.digest(coalesce(p_key, ''), 'sha256'), 'hex'))
$$;

create or replace function public.nt_set_key(p_key text) returns boolean
language plpgsql security definer set search_path = public, extensions as $$
begin
  if length(coalesce(p_key, '')) < 8 then raise exception 'key too short'; end if;
  insert into nt_config (k, v) values ('stats_key_sha256', encode(extensions.digest(p_key, 'sha256'), 'hex'))
  on conflict (k) do nothing;
  return found;
end $$;

create or replace function public.nt_key_is_set() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from nt_config where k = 'stats_key_sha256')
$$;

-- Everything the private /stats page shows.
create or replace function public.nt_stats(p_key text) returns json
language plpgsql stable security definer set search_path = public as $$
declare r json;
begin
  if not nt_key_ok(p_key) then raise exception 'wrong key'; end if;
  select json_build_object(
    'at', now(),
    'totals', (select json_build_object(
        'visitors', count(*), 'players', count(*) filter (where played), 'opens', coalesce(sum(visits), 0),
        'live_5m', count(*) filter (where last_seen > now() - interval '5 minutes'),
        'active_24h', count(*) filter (where last_seen > now() - interval '24 hours'),
        'active_7d', count(*) filter (where last_seen > now() - interval '7 days'),
        'came_back', count(*) filter (where visits > 1),
        'own_devices', (select count(*) from nt_visitors where mine))
      from nt_visitors where not mine),
    'countries', (select coalesce(json_agg(x), '[]') from (
        select coalesce(country, '?') as country, count(*) as visitors, count(*) filter (where played) as players
        from nt_visitors where not mine group by 1 order by 2 desc limit 50) x),
    'places', (select coalesce(json_agg(x), '[]') from (
        select city, region, country, case when city is null and region is null then tz end as tz,
               count(*) as visitors, count(*) filter (where played) as players
        from nt_visitors where not mine group by 1, 2, 3, 4 order by 5 desc limit 100) x),
    'sources', (select coalesce(json_agg(x), '[]') from (
        select coalesce(source, 'direct') as source, count(*) as visitors, count(*) filter (where played) as players
        from nt_visitors where not mine group by 1 order by 2 desc limit 50) x),
    'devices', (select coalesce(json_agg(x), '[]') from (
        select coalesce(device, '?') as device, count(*) as visitors from nt_visitors where not mine group by 1 order by 2 desc) x),
    'daily', (select coalesce(json_agg(x), '[]') from (
        select d.day, count(*) as visitors, sum(d.opens) as opens,
               count(*) filter (where (v.first_seen at time zone 'Asia/Kolkata')::date = d.day) as new_visitors
        from nt_visit_days d join nt_visitors v on v.id = d.id
        where not v.mine and d.day > (now() at time zone 'Asia/Kolkata')::date - 30
        group by d.day order by d.day desc) x),
    'recent', (select coalesce(json_agg(x), '[]') from (
        select id, first_seen, last_seen, visits, played, country, region, city, tz, source, device, mine
        from nt_visitors order by last_seen desc limit 40) x)
  ) into r;
  return r;
end $$;

-- Mark or unmark one of the owner's own devices.
create or replace function public.nt_mark(p_key text, p_id text, p_mine boolean) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if not nt_key_ok(p_key) then raise exception 'wrong key'; end if;
  update nt_visitors set mine = p_mine where id = p_id;
  return found;
end $$;

revoke all on function public.nt_players(), public.nt_hit(text, text, text, text, text, text, text, text),
  public.nt_key_ok(text), public.nt_set_key(text), public.nt_key_is_set(), public.nt_stats(text),
  public.nt_mark(text, text, boolean) from public;
grant execute on function public.nt_players(), public.nt_hit(text, text, text, text, text, text, text, text),
  public.nt_set_key(text), public.nt_key_is_set(), public.nt_stats(text),
  public.nt_mark(text, text, boolean) to anon, authenticated;
