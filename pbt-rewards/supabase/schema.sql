-- Pass the Baton — Supabase Schema, Row-Level Security & RPCs
-- Run this once in your Supabase project's SQL Editor.
-- Also enable: Authentication -> Sign In / Providers -> Anonymous Sign-Ins.

create extension if not exists "pgcrypto";

-- 1. Tables
create table if not exists public.crews (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 1 and 40),
  invite_code text not null unique check (char_length(invite_code) between 4 and 12),
  max_members integer not null default 5 check (max_members between 2 and 5),
  current_holder_id uuid,
  baton_assigned_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table if not exists public.crew_members (
  id uuid primary key default gen_random_uuid(),
  crew_id uuid not null references public.crews(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  first_name text not null check (char_length(trim(first_name)) between 1 and 24),
  joined_at timestamptz not null default now(),
  unique (crew_id, user_id)
);

-- Wire circular FK safely if not already present
do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'crews_current_holder_fk'
  ) then
    alter table public.crews
      add constraint crews_current_holder_fk
      foreign key (current_holder_id) references public.crew_members(id) on delete set null;
  end if;
end $$;

create table if not exists public.baton_passes (
  id uuid primary key default gen_random_uuid(),
  crew_id uuid not null references public.crews(id) on delete cascade,
  from_member_id uuid references public.crew_members(id) on delete set null,
  to_member_id uuid not null references public.crew_members(id) on delete cascade,
  status text not null check (status in ('completed', 'skipped_kindly', 'auto_passed')),
  suggested_move_id text,
  cheer text check (cheer is null or char_length(cheer) <= 140),
  duration_min integer check (duration_min is null or duration_min between 1 and 120),
  created_at timestamptz not null default now()
);

create index if not exists idx_crew_members_crew on public.crew_members(crew_id);
create index if not exists idx_crew_members_user on public.crew_members(user_id);
create index if not exists idx_baton_passes_crew_time on public.baton_passes(crew_id, created_at desc);

-- 2. Helper function to check membership without RLS recursion
create or replace function public.is_member_of_crew(p_crew_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.crew_members
    where crew_id = p_crew_id
      and user_id = auth.uid()
  );
$$;

-- 3. Row-Level Security (strictly crew-scoped)
alter table public.crews enable row level security;
alter table public.crew_members enable row level security;
alter table public.baton_passes enable row level security;

drop policy if exists "crews_select_member" on public.crews;
create policy "crews_select_member"
  on public.crews for select
  to authenticated
  using (public.is_member_of_crew(id));

drop policy if exists "crew_members_select_member" on public.crew_members;
create policy "crew_members_select_member"
  on public.crew_members for select
  to authenticated
  using (public.is_member_of_crew(crew_id));

drop policy if exists "baton_passes_select_member" on public.baton_passes;
create policy "baton_passes_select_member"
  on public.baton_passes for select
  to authenticated
  using (public.is_member_of_crew(crew_id));

-- All mutations go through validated SECURITY DEFINER RPCs below.

-- 4. RPC: Create a crew and become the first baton holder
create or replace function public.create_crew(
  p_name text,
  p_first_name text,
  p_invite_code text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_crew_id uuid;
  v_member_id uuid;
begin
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;

  insert into public.crews (name, invite_code, max_members)
  values (trim(p_name), upper(trim(p_invite_code)), 5)
  returning id into v_crew_id;

  insert into public.crew_members (crew_id, user_id, first_name)
  values (v_crew_id, v_user_id, trim(p_first_name))
  returning id into v_member_id;

  update public.crews
  set current_holder_id = v_member_id,
      baton_assigned_at = now()
  where id = v_crew_id;

  return v_crew_id;
end;
$$;

-- 5. RPC: Join an existing crew by invite code (enforces 2-5 person cap)
create or replace function public.join_crew_by_code(
  p_invite_code text,
  p_first_name text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_crew public.crews%rowtype;
  v_count integer;
begin
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;

  select * into v_crew
  from public.crews
  where invite_code = upper(trim(p_invite_code));

  if not found then
    raise exception 'Invite code not found';
  end if;

  -- Already a member? Return crew id idempotently
  if exists (
    select 1 from public.crew_members
    where crew_id = v_crew.id and user_id = v_user_id
  ) then
    return v_crew.id;
  end if;

  select count(*) into v_count
  from public.crew_members
  where crew_id = v_crew.id;

  if v_count >= v_crew.max_members then
    raise exception 'This crew is already full (max 5 friends)';
  end if;

  insert into public.crew_members (crew_id, user_id, first_name)
  values (v_crew.id, v_user_id, trim(p_first_name));

  return v_crew.id;
end;
$$;

-- 6. RPC: Pass the baton (completed or kindly skipped)
create or replace function public.pass_baton(
  p_crew_id uuid,
  p_to_member_id uuid,
  p_status text,
  p_suggested_move_id text default null,
  p_cheer text default null,
  p_duration_min integer default null
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_from_member_id uuid;
begin
  if v_user_id is null then
    raise exception 'Authentication required';
  end if;

  if p_status not in ('completed', 'skipped_kindly') then
    raise exception 'Invalid pass status';
  end if;

  select id into v_from_member_id
  from public.crew_members
  where crew_id = p_crew_id and user_id = v_user_id;

  if v_from_member_id is null then
    raise exception 'You are not a member of this crew';
  end if;

  if not exists (
    select 1 from public.crew_members
    where id = p_to_member_id and crew_id = p_crew_id
  ) then
    raise exception 'Recipient is not in this crew';
  end if;

  insert into public.baton_passes (
    crew_id,
    from_member_id,
    to_member_id,
    status,
    suggested_move_id,
    cheer,
    duration_min
  )
  values (
    p_crew_id,
    v_from_member_id,
    p_to_member_id,
    p_status,
    nullif(trim(coalesce(p_suggested_move_id, '')), ''),
    nullif(left(trim(coalesce(p_cheer, '')), 140), ''),
    case when p_status = 'completed' then p_duration_min else null end
  );

  update public.crews
  set current_holder_id = p_to_member_id,
      baton_assigned_at = now()
  where id = p_crew_id;
end;
$$;

-- 7. RPC: Auto-pass gently after 24 hours (callable by crew members or pg_cron)
create or replace function public.auto_pass_if_expired(p_crew_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_crew public.crews%rowtype;
  v_ordered uuid[];
  v_len integer;
  v_idx integer;
  v_next_id uuid;
begin
  if auth.uid() is not null and not public.is_member_of_crew(p_crew_id) then
    return false;
  end if;

  select * into v_crew
  from public.crews
  where id = p_crew_id
  for update;

  if not found or now() - v_crew.baton_assigned_at < interval '24 hours' then
    return false;
  end if;

  select array_agg(id order by joined_at asc) into v_ordered
  from public.crew_members
  where crew_id = p_crew_id;

  v_len := coalesce(array_length(v_ordered, 1), 0);
  if v_len < 2 then
    return false;
  end if;

  v_idx := coalesce(array_position(v_ordered, v_crew.current_holder_id), 1);
  v_next_id := v_ordered[(v_idx % v_len) + 1];

  insert into public.baton_passes (
    crew_id, from_member_id, to_member_id, status, cheer
  )
  values (
    p_crew_id,
    v_crew.current_holder_id,
    v_next_id,
    'auto_passed',
    'Auto-passed after 24 hours — no pressure, always welcome back.'
  );

  update public.crews
  set current_holder_id = v_next_id,
      baton_assigned_at = now()
  where id = p_crew_id;

  return true;
end;
$$;

-- Grant execute permissions to authenticated (including anonymous) users
grant execute on function public.create_crew(text, text, text) to authenticated;
grant execute on function public.join_crew_by_code(text, text) to authenticated;
grant execute on function public.pass_baton(uuid, uuid, text, text, text, integer) to authenticated;
grant execute on function public.auto_pass_if_expired(uuid) to authenticated;

-- Optional: Enable pg_cron in Supabase to sweep expired batons hourly even if nobody opens the app:
-- select cron.schedule('auto-pass-batons-hourly', '0 * * * *', $$
--   select public.auto_pass_if_expired(id)
--   from public.crews
--   where now() - baton_assigned_at >= interval '24 hours';
-- $$);
