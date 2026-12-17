-- ============================================================================
-- My Notes App — Supabase PostgreSQL Schema
-- Aligned with architecture.md, pr.md, and client-side data model
-- Target Engine: PostgreSQL 17 (Supabase)
-- ============================================================================

-- 1. Extensions & Private Schema
create extension if not exists pgcrypto with schema extensions;

create schema if not exists private;
revoke all on schema private from public;
revoke all on schema private from anon, authenticated;

-- 2. Shared Trigger Functions
-- Generic updated_at maintenance (SECURITY INVOKER, immutable search_path)
create or replace function public.set_updated_at()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- Prevent authenticated clients from modifying immutable user columns directly
create or replace function public.guard_user_immutable_fields()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if current_user = 'authenticated' then
    new.id := old.id;
    new.email := old.email;
  end if;
  return new;
end;
$$;

-- Normalize note title by trimming outer whitespace (pr.md §9)
create or replace function public.normalize_note_fields()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.title := btrim(coalesce(new.title, ''));
  new.content := coalesce(new.content, '');
  return new;
end;
$$;

-- Normalize tag name by trimming outer whitespace
create or replace function public.normalize_tag_fields()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  new.name := btrim(coalesce(new.name, ''));
  return new;
end;
$$;

-- 3. Users (1:1 app user record linked to Supabase Auth auth.users)
create table if not exists public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  email text unique,
  display_name text not null default ''
    constraint users_display_name_length_check check (char_length(display_name) <= 100),
  avatar_url text
    constraint users_avatar_url_length_check check (avatar_url is null or char_length(avatar_url) <= 2048),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists guard_users_before_update on public.users;
create trigger guard_users_before_update
  before update on public.users
  for each row
  execute function public.guard_user_immutable_fields();

drop trigger if exists set_users_updated_at on public.users;
create trigger set_users_updated_at
  before update on public.users
  for each row
  execute function public.set_updated_at();

-- 4. User Preferences (mirrors localStorage key: notes-app-prefs)
create table if not exists public.user_preferences (
  user_id uuid primary key references public.users(id) on delete cascade,
  sort_by text not null default 'newest'
    constraint user_preferences_sort_by_check check (sort_by in ('newest', 'oldest', 'title', 'custom')),
  theme text not null default 'light'
    constraint user_preferences_theme_check check (theme in ('light', 'dark')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists set_user_preferences_updated_at on public.user_preferences;
create trigger set_user_preferences_updated_at
  before update on public.user_preferences
  for each row
  execute function public.set_updated_at();

-- Auto-provision public.users + default preferences on auth.users signup & sync updates
create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.users (id, email, display_name)
  values (
    new.id,
    new.email,
    btrim(coalesce(new.raw_user_meta_data ->> 'display_name', new.raw_user_meta_data ->> 'full_name', ''))
  )
  on conflict (id) do update
    set email = excluded.email;

  insert into public.user_preferences (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

revoke all on function private.handle_new_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function private.handle_new_user();

create or replace function private.handle_auth_user_updated()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.users
  set
    email = new.email,
    display_name = case
      when coalesce(display_name, '') = ''
        then btrim(coalesce(new.raw_user_meta_data ->> 'display_name', new.raw_user_meta_data ->> 'full_name', ''))
      else display_name
    end
  where id = new.id;

  return new;
end;
$$;

revoke all on function private.handle_auth_user_updated() from public, anon, authenticated;

drop trigger if exists on_auth_user_updated on auth.users;
create trigger on_auth_user_updated
  after update of email, raw_user_meta_data on auth.users
  for each row
  execute function private.handle_auth_user_updated();

-- 5. Notes (mirrors localStorage key: notes-app-data)
create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.users(id) on delete cascade,
  title text not null default ''
    constraint notes_title_length_check check (char_length(title) <= 100),
  content text not null default ''
    constraint notes_content_length_check check (char_length(content) <= 50000),
  pinned boolean not null default false,
  sort_order integer not null default 0,
  color_label text not null default 'default'
    constraint notes_color_label_check check (color_label in ('default', 'blue', 'amber', 'green', 'rose')),
  search_vector tsvector
    generated always as (
      to_tsvector('english', coalesce(title, '') || ' ' || coalesce(content, ''))
    ) stored,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint notes_non_empty_check check (
    length(btrim(title)) > 0 or length(btrim(content)) > 0
  ),
  constraint notes_id_user_id_key unique (id, user_id)
);

drop trigger if exists normalize_notes_before_write on public.notes;
create trigger normalize_notes_before_write
  before insert or update on public.notes
  for each row
  execute function public.normalize_note_fields();

drop trigger if exists set_notes_updated_at on public.notes;
create trigger set_notes_updated_at
  before update on public.notes
  for each row
  execute function public.set_updated_at();

-- Indexes for RLS filtering, sorting modes (newest/oldest/title/custom), pinned grouping, and FTS
create index if not exists notes_user_pinned_created_idx
  on public.notes (user_id, pinned desc, created_at desc);

create index if not exists notes_user_pinned_order_idx
  on public.notes (user_id, pinned desc, sort_order asc, created_at desc);

create index if not exists notes_user_pinned_title_idx
  on public.notes (user_id, pinned desc, lower(title) asc, created_at desc);

create index if not exists notes_search_vector_gin_idx
  on public.notes using gin (search_vector);

-- 6. Tags & Note-Tags (architecture.md §14 & pr.md §5 extension path)
create table if not exists public.tags (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.users(id) on delete cascade,
  name text not null
    constraint tags_name_length_check check (length(btrim(name)) between 1 and 40),
  color text not null default 'neutral'
    constraint tags_color_check check (color in ('neutral', 'blue', 'amber', 'green', 'rose')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint tags_id_user_id_key unique (id, user_id)
);

drop trigger if exists normalize_tags_before_write on public.tags;
create trigger normalize_tags_before_write
  before insert or update on public.tags
  for each row
  execute function public.normalize_tag_fields();

drop trigger if exists set_tags_updated_at on public.tags;
create trigger set_tags_updated_at
  before update on public.tags
  for each row
  execute function public.set_updated_at();

create unique index if not exists tags_user_name_unique_idx
  on public.tags (user_id, lower(btrim(name)));

create table if not exists public.note_tags (
  note_id uuid not null,
  tag_id uuid not null,
  user_id uuid not null default auth.uid() references public.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (note_id, tag_id),
  constraint note_tags_note_owner_fkey
    foreign key (note_id, user_id) references public.notes(id, user_id) on delete cascade,
  constraint note_tags_tag_owner_fkey
    foreign key (tag_id, user_id) references public.tags(id, user_id) on delete cascade
);

create index if not exists note_tags_note_owner_idx
  on public.note_tags (note_id, user_id);

create index if not exists note_tags_tag_owner_idx
  on public.note_tags (tag_id, user_id);

create index if not exists note_tags_user_id_idx
  on public.note_tags (user_id);

-- 7. Privileges (Least Privilege: revoke anon/public, grant authenticated)
revoke all on public.users, public.user_preferences, public.notes, public.tags, public.note_tags from public, anon;

grant usage on schema public to authenticated, service_role;

grant select, insert, update on public.users to authenticated;
grant select, insert, update, delete on public.user_preferences to authenticated;
grant select, insert, update, delete on public.notes to authenticated;
grant select, insert, update, delete on public.tags to authenticated;
grant select, insert, update, delete on public.note_tags to authenticated;

grant all on public.users, public.user_preferences, public.notes, public.tags, public.note_tags to service_role;

-- 8. Row Level Security (RLS)
alter table public.users enable row level security;
alter table public.user_preferences enable row level security;
alter table public.notes enable row level security;
alter table public.tags enable row level security;
alter table public.note_tags enable row level security;

-- Users RLS
drop policy if exists "users_select_own" on public.users;
create policy "users_select_own"
  on public.users for select
  to authenticated
  using ((select auth.uid()) = id);

drop policy if exists "users_insert_own" on public.users;
create policy "users_insert_own"
  on public.users for insert
  to authenticated
  with check ((select auth.uid()) = id);

drop policy if exists "users_update_own" on public.users;
create policy "users_update_own"
  on public.users for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- User Preferences RLS
drop policy if exists "user_preferences_select_own" on public.user_preferences;
create policy "user_preferences_select_own"
  on public.user_preferences for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "user_preferences_insert_own" on public.user_preferences;
create policy "user_preferences_insert_own"
  on public.user_preferences for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "user_preferences_update_own" on public.user_preferences;
create policy "user_preferences_update_own"
  on public.user_preferences for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "user_preferences_delete_own" on public.user_preferences;
create policy "user_preferences_delete_own"
  on public.user_preferences for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- Notes RLS
drop policy if exists "notes_select_own" on public.notes;
create policy "notes_select_own"
  on public.notes for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "notes_insert_own" on public.notes;
create policy "notes_insert_own"
  on public.notes for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "notes_update_own" on public.notes;
create policy "notes_update_own"
  on public.notes for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "notes_delete_own" on public.notes;
create policy "notes_delete_own"
  on public.notes for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- Tags RLS
drop policy if exists "tags_select_own" on public.tags;
create policy "tags_select_own"
  on public.tags for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "tags_insert_own" on public.tags;
create policy "tags_insert_own"
  on public.tags for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "tags_update_own" on public.tags;
create policy "tags_update_own"
  on public.tags for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "tags_delete_own" on public.tags;
create policy "tags_delete_own"
  on public.tags for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- Note-Tags RLS
drop policy if exists "note_tags_select_own" on public.note_tags;
create policy "note_tags_select_own"
  on public.note_tags for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "note_tags_insert_own" on public.note_tags;
create policy "note_tags_insert_own"
  on public.note_tags for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "note_tags_update_own" on public.note_tags;
create policy "note_tags_update_own"
  on public.note_tags for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "note_tags_delete_own" on public.note_tags;
create policy "note_tags_delete_own"
  on public.note_tags for delete
  to authenticated
  using ((select auth.uid()) = user_id);
