-- NEO AI Academy tables

create table if not exists academy_memberships (
  user_id uuid references auth.users(id) on delete cascade not null,
  role text not null default 'learner' check (role in ('admin', 'learner')),
  status text not null default 'active' check (status in ('active', 'inactive')),
  enrolled_at timestamptz not null default now(),
  primary key (user_id)
);

create table if not exists academy_progress (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  lesson_id text not null,  -- e.g. "L01"
  status text not null default 'started' check (status in ('started', 'completed')),
  checklist jsonb not null default '{}',  -- { "L01-1": true, "L01-2": false }
  started_at timestamptz not null default now(),
  completed_at timestamptz,
  unique (user_id, lesson_id)
);

-- RLS
alter table academy_memberships enable row level security;
alter table academy_progress enable row level security;

-- Memberships: user can read their own row; only service role can insert/update
create policy "Users read own membership"
  on academy_memberships for select
  using (auth.uid() = user_id);

-- Progress: user can read and write their own rows
create policy "Users read own progress"
  on academy_progress for select
  using (auth.uid() = user_id);

create policy "Users insert own progress"
  on academy_progress for insert
  with check (auth.uid() = user_id);

create policy "Users update own progress"
  on academy_progress for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
