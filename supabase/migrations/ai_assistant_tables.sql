-- AI Assistant: knowledge base documents
create table if not exists ai_documents (
  id uuid primary key default gen_random_uuid(),
  assistant_id text not null,
  title text not null,
  content text,
  excerpt text,
  uploaded_by uuid references auth.users(id),
  active boolean default true,
  created_at timestamptz default now()
);

alter table ai_documents enable row level security;

-- All authenticated users can read active docs
create policy "authenticated read" on ai_documents
  for select using (auth.role() = 'authenticated');

-- Only uploader can manage their docs (admin override via service role)
create policy "owner manage" on ai_documents
  for all using (auth.uid() = uploaded_by)
  with check (auth.uid() = uploaded_by);

-- AI Assistant: conversation history
create table if not exists ai_conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id),
  assistant_id text not null,
  user_message text,
  assistant_message text,
  created_at timestamptz default now()
);

alter table ai_conversations enable row level security;

create policy "owner read" on ai_conversations
  for select using (auth.uid() = user_id);

create policy "owner insert" on ai_conversations
  for insert with check (auth.uid() = user_id);
