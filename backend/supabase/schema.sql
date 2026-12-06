-- HelperBot schema for Supabase (Postgres 15 + pgvector)
-- Run in the Supabase SQL editor, then `python -m app.seed` from /backend.
-- Roles live in auth.users.raw_app_meta_data ->> 'role' ('elder' | 'caregiver' | 'doctor')
-- and are mirrored in public.users.role.

create extension if not exists vector;
create extension if not exists pgcrypto;

create table if not exists users (
  id uuid primary key default gen_random_uuid(),       -- equals auth.users.id for people who log in
  role text not null check (role in ('elder', 'caregiver', 'doctor')),
  name text not null,
  phone text,
  language text not null default 'en' check (language in ('en','kn','hi','ta','te')),
  text_size int not null default 2 check (text_size between 1 and 3),
  photo_url text,
  created_at timestamptz not null default now()
);

create table if not exists elder_profiles (
  elder_id uuid primary key references users(id) on delete cascade,
  memory_summary jsonb not null default '{}'::jsonb,     -- family, likes, facts
  likes text[] default '{}',
  check_in_time time not null default '10:00',
  memory_tracking boolean not null default true,         -- the elder's own consent switch
  fall_detection boolean not null default false
);

create table if not exists care_links (
  elder_id uuid references users(id) on delete cascade,
  caregiver_id uuid references users(id) on delete cascade,
  relation text,
  is_emergency_contact boolean not null default false,
  primary key (elder_id, caregiver_id)
);

create table if not exists medicines (
  id uuid primary key default gen_random_uuid(),
  elder_id uuid not null references users(id) on delete cascade,
  name text not null,
  purpose_plain text,
  dose text,
  timing text[] not null,                                -- morning | afternoon | evening | night
  days int[] default '{}',                               -- empty = every day
  with_food text not null default 'any' check (with_food in ('with','without','any')),
  photo_url text,
  explanation_by_lang jsonb not null default '{}'::jsonb,
  audio_urls jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists dose_events (
  id uuid primary key default gen_random_uuid(),
  medicine_id uuid not null references medicines(id) on delete cascade,
  scheduled_at timestamptz not null,
  status text not null default 'pending' check (status in ('pending','taken','snoozed','missed')),
  snoozes int not null default 0,
  responded_at timestamptz
);
create index if not exists dose_events_time on dose_events (scheduled_at);

create table if not exists routines (
  id uuid primary key default gen_random_uuid(),
  elder_id uuid not null references users(id) on delete cascade,
  title text not null,
  kind text not null default 'water',
  time time not null,
  days int[] default '{}'
);

create table if not exists messages (
  id uuid primary key default gen_random_uuid(),
  elder_id uuid not null references users(id) on delete cascade,
  role text not null check (role in ('elder','companion')),
  text text not null,
  lang text,
  audio_url text,
  created_at timestamptz not null default now()
);

create table if not exists question_log (
  id uuid primary key default gen_random_uuid(),
  elder_id uuid not null references users(id) on delete cascade,
  text text not null,
  embedding vector(384),                                 -- paraphrase-multilingual-MiniLM-L12-v2
  cluster_id int,
  created_at timestamptz not null default now()
);
create index if not exists question_log_vec on question_log using hnsw (embedding vector_cosine_ops);

create table if not exists memory_insights (
  id uuid primary key default gen_random_uuid(),
  elder_id uuid not null references users(id) on delete cascade,
  type text not null,
  summary text not null,
  count int,
  "window" text,
  created_at timestamptz not null default now()
);

create table if not exists life_stories (
  id uuid primary key default gen_random_uuid(),
  elder_id uuid not null references users(id) on delete cascade,
  prompt text not null,
  raw_text text not null,
  polished_text text,
  created_at timestamptz not null default now()
);

create table if not exists family_notes (
  id uuid primary key default gen_random_uuid(),
  from_id uuid references users(id),
  elder_id uuid not null references users(id) on delete cascade,
  transcript text,
  audio_url text,
  photo_url text,
  created_at timestamptz not null default now(),
  delivered_at timestamptz
);

create table if not exists alerts (
  id uuid primary key default gen_random_uuid(),
  elder_id uuid not null references users(id) on delete cascade,
  type text not null check (type in ('sos','inactivity','missed_dose','chat_flag','scam','fall')),
  summary text,
  location jsonb,
  status text not null default 'open' check (status in ('open','seen','resolved')),
  created_at timestamptz not null default now()
);

create table if not exists doctor_shares (
  token text primary key,
  elder_id uuid not null references users(id) on delete cascade,
  created_by uuid references users(id),
  expires_at timestamptz not null
);

-- Similar questions within a window, used by the insights job
create or replace function similar_questions(p_elder uuid, p_embedding vector(384), p_since timestamptz, p_threshold float default 0.78)
returns table (id uuid, text text, created_at timestamptz, similarity float)
language sql stable as $$
  select q.id, q.text, q.created_at, 1 - (q.embedding <=> p_embedding) as similarity
  from question_log q
  where q.elder_id = p_elder and q.created_at >= p_since and 1 - (q.embedding <=> p_embedding) >= p_threshold
  order by q.created_at;
$$;

-- ------------------------------------------------------------------ Row level security
-- Elders see their own rows. Caregivers see only elders they are linked to.
-- Doctors see nothing directly: the backend serves /doctor/{token} after checking
-- doctor_shares.expires_at, using the service role.

create or replace function is_linked(p_elder uuid) returns boolean language sql stable security definer as $$
  select auth.uid() = p_elder or exists (select 1 from care_links where elder_id = p_elder and caregiver_id = auth.uid());
$$;

do $$
declare t text;
begin
  foreach t in array array['elder_profiles','medicines','routines','messages','question_log','memory_insights','life_stories','family_notes','alerts'] loop
    execute format('alter table %I enable row level security', t);
    execute format('drop policy if exists linked_read on %I', t);
    execute format('create policy linked_read on %I for select using (is_linked(elder_id))', t);
    execute format('drop policy if exists linked_write on %I', t);
    execute format('create policy linked_write on %I for all using (is_linked(elder_id)) with check (is_linked(elder_id))', t);
  end loop;
end $$;

-- The elder never reads memory insights, even about herself
drop policy if exists linked_read on memory_insights;
create policy caregiver_read on memory_insights for select using (exists (select 1 from care_links where elder_id = memory_insights.elder_id and caregiver_id = auth.uid()));
drop policy if exists linked_write on memory_insights;

alter table dose_events enable row level security;
drop policy if exists linked_doses on dose_events;
create policy linked_doses on dose_events for all using (exists (select 1 from medicines m where m.id = medicine_id and is_linked(m.elder_id)));

alter table users enable row level security;
drop policy if exists self_or_linked on users;
create policy self_or_linked on users for select using (id = auth.uid() or is_linked(id) or exists (select 1 from care_links where caregiver_id = users.id and is_linked(elder_id)));

alter table care_links enable row level security;
drop policy if exists own_links on care_links;
create policy own_links on care_links for select using (caregiver_id = auth.uid() or elder_id = auth.uid());

alter table doctor_shares enable row level security;
drop policy if exists caregiver_shares on doctor_shares;
create policy caregiver_shares on doctor_shares for all using (exists (select 1 from care_links where elder_id = doctor_shares.elder_id and caregiver_id = auth.uid()));

-- Realtime for live dashboard updates
alter publication supabase_realtime add table alerts, dose_events, messages, family_notes;
