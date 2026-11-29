-- Onward community board: run this once in Supabase (SQL Editor > New query > paste > Run).
-- Anyone can read and post. Nobody can edit or delete through the app.
-- Posts and replies reported by 3 or more people are hidden automatically.
-- You moderate in Table Editor: set "hidden" to true to remove something, false to restore it.

create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  kind text not null check (kind in ('question','worked','idea','story')),
  topic text not null check (char_length(topic) <= 40),
  title text not null check (char_length(title) between 3 and 120),
  body text not null check (char_length(body) between 1 and 4000),
  author text not null default 'Anonymous' check (char_length(author) between 1 and 40),
  dis text[] not null default '{}',
  helpful int not null default 0,
  reports int not null default 0,
  hidden boolean not null default false
);

create table if not exists public.replies (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  post_id uuid not null references public.posts(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 3000),
  author text not null default 'Anonymous' check (char_length(author) between 1 and 40),
  helpful int not null default 0,
  reports int not null default 0,
  hidden boolean not null default false
);
create index if not exists replies_post_idx on public.replies(post_id);

alter table public.posts enable row level security;
alter table public.replies enable row level security;

drop policy if exists "read visible posts" on public.posts;
create policy "read visible posts" on public.posts for select using (hidden = false);
drop policy if exists "add posts" on public.posts;
create policy "add posts" on public.posts for insert with check (hidden = false and helpful = 0 and reports = 0);

drop policy if exists "read visible replies" on public.replies;
create policy "read visible replies" on public.replies for select using (hidden = false);
drop policy if exists "add replies" on public.replies;
create policy "add replies" on public.replies for insert with check (hidden = false and helpful = 0 and reports = 0);

-- Counters can only change through these functions (one step at a time).
create or replace function public.mark_helpful(kind text, item uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if kind = 'post' then update posts set helpful = helpful + 1 where id = item;
  else update replies set helpful = helpful + 1 where id = item; end if;
end $$;

create or replace function public.report_item(kind text, item uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  if kind = 'post' then update posts set reports = reports + 1, hidden = (reports + 1 >= 3) where id = item;
  else update replies set reports = reports + 1, hidden = (reports + 1 >= 3) where id = item; end if;
end $$;

grant execute on function public.mark_helpful(text, uuid) to anon;
grant execute on function public.report_item(text, uuid) to anon;
