-- Namma Theni feedback, in the Pannaipuram Supabase project (migration "namma_theni_feedback").
-- The table is closed to the public (row level security, no policies, no grants):
-- the game can only add a message, through nt_feedback_add. It is read in the
-- Pannaipuram admin app, https://admin.pannaipuram.com/#/namma-theni
create table if not exists public.nt_feedback (
  id bigint generated always as identity primary key,
  kind text not null default 'idea' check (kind in ('problem', 'idea', 'love')),
  message text not null check (char_length(message) between 3 and 1000),
  name_or_contact text check (char_length(name_or_contact) <= 100),
  visitor text not null,
  info jsonb not null default '{}'::jsonb,
  status text not null default 'new' check (status in ('new', 'read', 'fixed')),
  created_at timestamptz not null default now()
);
create index if not exists nt_feedback_created on public.nt_feedback (created_at desc);
create index if not exists nt_feedback_visitor on public.nt_feedback (visitor, created_at desc);
alter table public.nt_feedback enable row level security;
revoke all on public.nt_feedback from anon, authenticated;

create or replace function public.nt_feedback_add(p_id text, p_kind text, p_msg text, p_name text default null, p_info jsonb default '{}'::jsonb)
returns text language plpgsql security definer set search_path = public as $$
declare m text := btrim(coalesce(p_msg, '')); n text := nullif(left(btrim(coalesce(p_name, '')), 100), ''); i jsonb := coalesce(p_info, '{}'::jsonb);
begin
  if p_id is null or p_id !~ '^[A-Za-z0-9_-]{8,64}$' then raise exception 'bad id'; end if;
  if char_length(m) < 3 then return 'short'; end if;
  m := left(m, 1000);
  if jsonb_typeof(i) <> 'object' or pg_column_size(i) > 1500 then i := '{}'::jsonb; end if;
  -- the same message sent twice (a double tap, or a retry) is kept once
  if exists (select 1 from nt_feedback where visitor = p_id and message = m and created_at > now() - interval '1 day') then return 'ok'; end if;
  if (select count(*) from nt_feedback where visitor = p_id and created_at > now() - interval '1 day') >= 10 then return 'many'; end if;
  if (select count(*) from nt_feedback where created_at > now() - interval '1 day') >= 400 then return 'many'; end if;
  insert into nt_feedback (kind, message, name_or_contact, visitor, info)
  values (case when p_kind in ('problem', 'idea', 'love') then p_kind else 'idea' end, m, n, p_id, i);
  return 'ok';
end $$;
revoke all on function public.nt_feedback_add(text, text, text, text, jsonb) from public;
grant execute on function public.nt_feedback_add(text, text, text, text, jsonb) to anon, authenticated, service_role;
