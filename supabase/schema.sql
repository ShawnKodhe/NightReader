-- NightReader Supabase schema
-- Run this in the Supabase SQL editor (or: supabase db query < supabase/schema.sql)

-- 1) Collections (create first because books references it)
create table if not exists public.collections (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  name text not null,
  description text,
  created_at timestamptz not null default now()
);

-- 2) Books
create table if not exists public.books (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  title text not null,
  author text,
  description text,
  cover_url text,
  text_url text,
  file_url text,
  collection_id uuid references public.collections(id) on delete set null,
  reading_page integer not null default 0,
  reading_pct integer not null default 0,
  reading_seconds integer not null default 0,
  bookmarked_page integer,
  completed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists books_user_id_created_at_idx on public.books (user_id, created_at desc);
create index if not exists books_collection_id_idx on public.books (collection_id);
create index if not exists collections_user_id_name_idx on public.collections (user_id, name);

-- 3) Notes (per-book, per-page notes)
create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  book_id uuid not null references public.books(id) on delete cascade,
  page integer not null default 0,
  content text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists notes_user_book_idx on public.notes (user_id, book_id, page);
create index if not exists notes_book_id_idx on public.notes (book_id);

-- 4) Row Level Security (per-user data)
alter table public.books enable row level security;
alter table public.collections enable row level security;
alter table public.notes enable row level security;

drop policy if exists "books_select_own" on public.books;
drop policy if exists "books_insert_own" on public.books;
drop policy if exists "books_update_own" on public.books;
drop policy if exists "books_delete_own" on public.books;

create policy "books_select_own" on public.books
  for select using (auth.uid() = user_id);
create policy "books_insert_own" on public.books
  for insert with check (auth.uid() = user_id);
create policy "books_update_own" on public.books
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "books_delete_own" on public.books
  for delete using (auth.uid() = user_id);

drop policy if exists "collections_select_own" on public.collections;
drop policy if exists "collections_insert_own" on public.collections;
drop policy if exists "collections_update_own" on public.collections;
drop policy if exists "collections_delete_own" on public.collections;

create policy "collections_select_own" on public.collections
  for select using (auth.uid() = user_id);
create policy "collections_insert_own" on public.collections
  for insert with check (auth.uid() = user_id);
create policy "collections_update_own" on public.collections
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "collections_delete_own" on public.collections
  for delete using (auth.uid() = user_id);

drop policy if exists "notes_select_own" on public.notes;
drop policy if exists "notes_insert_own" on public.notes;
drop policy if exists "notes_update_own" on public.notes;
drop policy if exists "notes_delete_own" on public.notes;

create policy "notes_select_own" on public.notes
  for select using (auth.uid() = user_id);
create policy "notes_insert_own" on public.notes
  for insert with check (auth.uid() = user_id);
create policy "notes_update_own" on public.notes
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "notes_delete_own" on public.notes
  for delete using (auth.uid() = user_id);

-- 5) Storage buckets (public read for simple app; writes restricted to owner folder)
insert into storage.buckets (id, name, public)
values ('books', 'books', true)
on conflict (id) do nothing;

insert into storage.buckets (id, name, public)
values ('covers', 'covers', true)
on conflict (id) do nothing;

drop policy if exists "books_objects_select_public" on storage.objects;
drop policy if exists "books_objects_insert_own" on storage.objects;
drop policy if exists "books_objects_update_own" on storage.objects;
drop policy if exists "books_objects_delete_own" on storage.objects;

create policy "books_objects_select_public" on storage.objects
  for select using (bucket_id = 'books');
create policy "books_objects_insert_own" on storage.objects
  for insert with check (bucket_id = 'books' and auth.uid()::text = (storage.foldername(name))[1]);
create policy "books_objects_update_own" on storage.objects
  for update using (bucket_id = 'books' and auth.uid()::text = (storage.foldername(name))[1]);
create policy "books_objects_delete_own" on storage.objects
  for delete using (bucket_id = 'books' and auth.uid()::text = (storage.foldername(name))[1]);

drop policy if exists "covers_objects_select_public" on storage.objects;
drop policy if exists "covers_objects_insert_own" on storage.objects;
drop policy if exists "covers_objects_update_own" on storage.objects;
drop policy if exists "covers_objects_delete_own" on storage.objects;

create policy "covers_objects_select_public" on storage.objects
  for select using (bucket_id = 'covers');
create policy "covers_objects_insert_own" on storage.objects
  for insert with check (bucket_id = 'covers' and auth.uid()::text = (storage.foldername(name))[1]);
create policy "covers_objects_update_own" on storage.objects
  for update using (bucket_id = 'covers' and auth.uid()::text = (storage.foldername(name))[1]);
create policy "covers_objects_delete_own" on storage.objects
  for delete using (bucket_id = 'covers' and auth.uid()::text = (storage.foldername(name))[1]);
