-- EM Life — cloud schema for phase 2 (not wired into the app yet).
-- Every table is owned by one user and protected by row-level security, so a
-- signed-in user can only ever read or write their own rows.

create extension if not exists "pgcrypto";

-- profiles ------------------------------------------------------------------
create table if not exists profiles (
  id uuid primary key references auth.users on delete cascade,
  name text,
  lang text not null default 'en',
  theme text not null default 'dark',
  currency text not null default 'EGP',
  hijri_offset int not null default 0,
  settings jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- finance -------------------------------------------------------------------
create table if not exists accounts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  name text not null,
  type text not null check (type in ('cash','bank','instapay','wallet')),
  opening_balance numeric(14,2) not null default 0,
  color text,
  archived boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  key text not null,
  name_en text not null,
  name_ar text not null,
  color text,
  icon text,
  kind text not null check (kind in ('expense','income'))
);

create table if not exists transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  type text not null check (type in ('income','expense','transfer')),
  amount numeric(14,2) not null check (amount > 0),
  date date not null,
  account_id uuid references accounts on delete set null,
  to_account_id uuid references accounts on delete set null,
  category_id uuid references categories on delete set null,
  note text,
  recurring text,
  created_at timestamptz not null default now(),
  check (type <> 'transfer' or to_account_id is not null)
);

create table if not exists budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  month date not null,
  category_id uuid references categories on delete cascade,
  amount numeric(14,2) not null default 0,
  unique (user_id, month, category_id)
);

create table if not exists savings_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  name text not null,
  target numeric(14,2) not null default 0,
  saved numeric(14,2) not null default 0,
  kind text not null default 'goal',
  deadline date
);

-- tasks & work --------------------------------------------------------------
create table if not exists tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  title text not null,
  notes text,
  category text not null default 'personal',
  priority text not null default 'medium',
  status text not null default 'todo',
  due date,
  time text,
  project_id uuid,
  subtasks jsonb not null default '[]'::jsonb,
  recurring text not null default 'none',
  sort_order int not null default 0,
  completed_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists clients (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  name text not null,
  company text,
  email text,
  phone text,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  client_id uuid references clients on delete set null,
  name text not null,
  type text not null default 'freelance',
  status text not null default 'brief',
  brief text,
  deadline date,
  price numeric(14,2) not null default 0,
  revisions int not null default 0,
  deliverables jsonb not null default '[]'::jsonb,
  links jsonb not null default '[]'::jsonb,
  hours jsonb not null default '[]'::jsonb,
  payments jsonb not null default '[]'::jsonb,
  archived boolean not null default false,
  created_at timestamptz not null default now()
);

-- recurring payments --------------------------------------------------------
create table if not exists bills (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  name text not null,
  kind text not null default 'other',
  amount numeric(14,2) not null default 0,
  due_date date not null,
  recurrence text not null default 'monthly',
  active boolean not null default true,
  notes text,
  history jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

-- attendance & leave --------------------------------------------------------
create table if not exists attendance_days (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  date date not null,
  check_in text,
  check_out text,
  type text not null default 'office',
  note text,
  unique (user_id, date)
);

create table if not exists leaves (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  type text not null,
  from_date date not null,
  to_date date not null,
  days int not null,
  note text,
  created_at timestamptz not null default now()
);

-- deen (private by default) -------------------------------------------------
create table if not exists prayer_log (
  user_id uuid not null references auth.users on delete cascade,
  date date not null,
  log jsonb not null default '{}'::jsonb,
  primary key (user_id, date)
);

create table if not exists adhkar_log (
  user_id uuid not null references auth.users on delete cascade,
  date date not null,
  log jsonb not null default '{}'::jsonb,
  primary key (user_id, date)
);

create table if not exists quran_progress (
  user_id uuid not null references auth.users on delete cascade,
  date date not null,
  pages int not null default 0,
  primary key (user_id, date)
);

-- goals, habits, calendar ---------------------------------------------------
create table if not exists goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  title text not null,
  category text not null default 'financial',
  target numeric(14,2) not null default 0,
  current numeric(14,2) not null default 0,
  unit text,
  deadline date,
  created_at timestamptz not null default now()
);

create table if not exists habits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  title text not null,
  target numeric(10,2) not null default 1,
  unit text,
  color text,
  days jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  title text not null,
  date date not null,
  start_time text,
  end_time text,
  kind text not null default 'personal',
  notes text
);

-- row level security --------------------------------------------------------
alter table profiles       enable row level security;
alter table accounts       enable row level security;
alter table categories     enable row level security;
alter table transactions   enable row level security;
alter table budgets        enable row level security;
alter table savings_goals  enable row level security;
alter table tasks          enable row level security;
alter table clients        enable row level security;
alter table projects       enable row level security;
alter table bills          enable row level security;
alter table attendance_days enable row level security;
alter table leaves         enable row level security;
alter table prayer_log     enable row level security;
alter table adhkar_log     enable row level security;
alter table quran_progress enable row level security;
alter table goals          enable row level security;
alter table habits         enable row level security;
alter table events         enable row level security;

create policy "own profile" on profiles
  for all using (auth.uid() = id) with check (auth.uid() = id);

do $$
declare t text;
begin
  foreach t in array array[
    'accounts','categories','transactions','budgets','savings_goals','tasks','clients',
    'projects','bills','attendance_days','leaves','prayer_log','adhkar_log',
    'quran_progress','goals','habits','events'
  ] loop
    execute format('create policy "own rows" on %I for all using (auth.uid() = user_id) with check (auth.uid() = user_id);', t);
  end loop;
end $$;

-- indexes
create index if not exists transactions_user_date on transactions (user_id, date desc);
create index if not exists tasks_user_due on tasks (user_id, due);
create index if not exists bills_user_due on bills (user_id, due_date);
create index if not exists projects_user_status on projects (user_id, status);
