-- Additive only. Local tasks, finances and the existing app state are untouched.
begin;
create table public.em_chat_task_inbox (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  request_id text not null check (length(request_id) between 1 and 200),
  title text not null check (length(btrim(title)) between 1 and 180),
  due date,
  category text not null default 'personal' check (category in ('personal','work','freelance')),
  created_at timestamptz not null default now(),
  unique (owner_id, request_id)
);
create index em_chat_task_inbox_owner_created_idx on public.em_chat_task_inbox(owner_id, created_at desc, id);
alter table public.em_chat_task_inbox enable row level security;
revoke all on public.em_chat_task_inbox from public, anon, authenticated;
grant select (id, title, due, category, created_at) on public.em_chat_task_inbox to authenticated;
create policy em_chat_task_inbox_select_own on public.em_chat_task_inbox for select to authenticated
  using ((select auth.uid()) = owner_id);
commit;
