begin;
create table public.em_task_archive_actions (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  request_id text not null,
  keep_title text not null check (length(btrim(keep_title)) between 1 and 180),
  keep_due date not null,
  keep_category text not null check (keep_category in ('personal','work','freelance')),
  created_at timestamptz not null default now(),
  unique(owner_id,request_id)
);
create index em_task_archive_actions_owner_idx on public.em_task_archive_actions(owner_id,created_at);
alter table public.em_task_archive_actions enable row level security;
revoke all on public.em_task_archive_actions from public, anon, authenticated;
grant select (id,keep_title,keep_due,keep_category,created_at) on public.em_task_archive_actions to authenticated;
create policy em_task_archive_actions_owner_read on public.em_task_archive_actions for select to authenticated
  using ((select auth.uid()) = owner_id);
commit;
