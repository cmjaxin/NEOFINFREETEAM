-- Questions asked in the Academy lesson helper
create table if not exists academy_help_questions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade not null,
  user_email text,
  lesson_id text not null,
  question text not null,
  answer text,
  created_at timestamptz not null default now()
);

create index if not exists academy_help_questions_user_time on academy_help_questions (user_id, created_at desc);

alter table academy_help_questions enable row level security;

-- Learners can add questions and fill in the answer, but cannot delete or backdate them.
revoke all on academy_help_questions from anon, authenticated;
grant select on academy_help_questions to authenticated;
grant insert (user_id, user_email, lesson_id, question) on academy_help_questions to authenticated;
grant update (answer) on academy_help_questions to authenticated;

drop policy if exists "Read own or admin reads all" on academy_help_questions;
create policy "Read own or admin reads all" on academy_help_questions for select
  using (auth.uid() = user_id or exists (
    select 1 from academy_memberships m where m.user_id = auth.uid() and m.role = 'admin'));

drop policy if exists "Insert own question" on academy_help_questions;
create policy "Insert own question" on academy_help_questions for insert
  with check (auth.uid() = user_id);

drop policy if exists "Update own answer" on academy_help_questions;
create policy "Update own answer" on academy_help_questions for update
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
