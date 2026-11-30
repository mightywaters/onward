-- Onward version 1: accounts and family sharing.
-- Paste all of this into Supabase > SQL Editor > New query, then click Run. Safe to run more than once.

create extension if not exists pgcrypto;

-- One shared plan per wheelchair user. The whole plan is stored as one JSON document.
create table if not exists public.plans (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null references auth.users (id) on delete cascade,
  doc jsonb not null default '{}'::jsonb,
  version integer not null default 1,
  updated_at timestamptz not null default now()
);

-- Who can see and edit each plan: the owner (the wheelchair user) and the helpers they invite.
create table if not exists public.plan_members (
  plan_id uuid not null references public.plans (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  email text,
  role text not null check (role in ('owner', 'helper')),
  joined_at timestamptz not null default now(),
  primary key (plan_id, user_id)
);

-- One-time invite codes, valid for 7 days.
create table if not exists public.invites (
  code text primary key,
  plan_id uuid not null references public.plans (id) on delete cascade,
  created_by uuid not null references auth.users (id) on delete cascade,
  expires_at timestamptz not null default now() + interval '7 days',
  used_by uuid references auth.users (id) on delete set null
);

alter table public.plans enable row level security;
alter table public.plan_members enable row level security;
alter table public.invites enable row level security;

create or replace function public.is_member(p uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from plan_members where plan_id = p and user_id = auth.uid());
$$;

-- Only people on a plan can read or change it. Nobody can read invites directly.
drop policy if exists "members read plans" on public.plans;
create policy "members read plans" on public.plans for select using (public.is_member(id));
drop policy if exists "members update plans" on public.plans;
create policy "members update plans" on public.plans for update using (public.is_member(id)) with check (public.is_member(id));
drop policy if exists "members see members" on public.plan_members;
create policy "members see members" on public.plan_members for select using (public.is_member(plan_id));

-- Start a plan and become its owner.
create or replace function public.create_plan(p_doc jsonb) returns uuid
language plpgsql security definer set search_path = public as $$
declare pid uuid;
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  select plan_id into pid from plan_members where user_id = auth.uid() and role = 'owner' limit 1;
  if pid is not null then return pid; end if;
  insert into plans (owner, doc) values (auth.uid(), coalesce(p_doc, '{}'::jsonb)) returning id into pid;
  insert into plan_members (plan_id, user_id, email, role) values (pid, auth.uid(), auth.jwt() ->> 'email', 'owner');
  return pid;
end $$;

-- The plans I belong to.
create or replace function public.my_plans() returns table (plan_id uuid, role text)
language sql stable security definer set search_path = public as $$
  select plan_id, role from plan_members where user_id = auth.uid() order by (role = 'owner') desc, joined_at;
$$;

-- Make a one-time invite code for a plan I'm on.
create or replace function public.create_invite(p_plan uuid) returns text
language plpgsql security definer set search_path = public as $$
declare c text;
begin
  if not is_member(p_plan) then raise exception 'Not on this plan'; end if;
  c := upper(substr(encode(gen_random_bytes(6), 'hex'), 1, 8));
  insert into invites (code, plan_id, created_by) values (c, p_plan, auth.uid());
  return c;
end $$;

-- Join a plan with an invite code.
create or replace function public.join_plan(p_code text) returns uuid
language plpgsql security definer set search_path = public as $$
declare inv invites;
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  select * into inv from invites where code = upper(trim(p_code)) for update;
  if inv.code is null then raise exception 'Invite not found'; end if;
  if inv.used_by is not null and inv.used_by <> auth.uid() then raise exception 'Invite already used'; end if;
  if inv.expires_at < now() then raise exception 'Invite expired'; end if;
  insert into plan_members (plan_id, user_id, email, role) values (inv.plan_id, auth.uid(), auth.jwt() ->> 'email', 'helper')
    on conflict (plan_id, user_id) do nothing;
  update invites set used_by = auth.uid() where code = inv.code;
  return inv.plan_id;
end $$;

-- The owner can remove a helper. Anyone can remove themselves, except the owner.
create or replace function public.remove_member(p_plan uuid, p_user uuid) returns void
language plpgsql security definer set search_path = public as $$
declare is_owner boolean;
begin
  select exists (select 1 from plan_members where plan_id = p_plan and user_id = auth.uid() and role = 'owner') into is_owner;
  if p_user = auth.uid() and is_owner then raise exception 'The owner cannot leave their own plan'; end if;
  if p_user <> auth.uid() and not is_owner then raise exception 'Only the owner can remove people'; end if;
  delete from plan_members where plan_id = p_plan and user_id = p_user and role = 'helper';
end $$;

-- Delete my account: my own plan, my memberships, and my sign-in.
create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = public, auth as $$
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  delete from plans where owner = auth.uid();
  delete from plan_members where user_id = auth.uid();
  delete from auth.users where id = auth.uid();
end $$;

revoke all on function public.create_plan(jsonb), public.my_plans(), public.create_invite(uuid), public.join_plan(text), public.remove_member(uuid, uuid), public.delete_my_account() from public, anon;
grant execute on function public.create_plan(jsonb), public.my_plans(), public.create_invite(uuid), public.join_plan(text), public.remove_member(uuid, uuid), public.delete_my_account() to authenticated;
grant select, update on public.plans to authenticated;
grant select on public.plan_members to authenticated;
