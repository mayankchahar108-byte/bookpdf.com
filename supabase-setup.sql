-- BOOKS database setup for Supabase
-- Run this whole file in Supabase Dashboard > SQL Editor > New query.
-- Create the first Admin user in Supabase Authentication first, then replace the email below
-- with that exact email and run the final INSERT block.

create extension if not exists pgcrypto;

create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists public.books (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  author text,
  language text not null default 'Hindi' check (language in ('Hindi','English')),
  category text,
  subject text,
  description text,
  source_url text,
  license_info text not null,
  cover_url text,
  pdf_path text,
  published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.site_settings (
  id integer primary key check (id = 1),
  settings jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

insert into public.site_settings(id,settings)
values (1, '{"name":"BOOKS","tagline":"Free Digital Library","contact":"संपर्क और सोशल लिंक जल्द उपलब्ध होंगे।"}'::jsonb)
on conflict (id) do nothing;

create or replace function public.is_books_admin()
returns boolean language sql stable security definer
set search_path = public
as $$
  select exists(select 1 from public.admins where user_id = auth.uid());
$$;

alter table public.admins enable row level security;
alter table public.books enable row level security;
alter table public.site_settings enable row level security;

drop policy if exists "admins can read own admin record" on public.admins;
create policy "admins can read own admin record" on public.admins
for select to authenticated using (user_id = auth.uid());

drop policy if exists "public can read published books" on public.books;
create policy "public can read published books" on public.books
for select to anon, authenticated using (published = true or public.is_books_admin());

drop policy if exists "admins can insert books" on public.books;
create policy "admins can insert books" on public.books
for insert to authenticated with check (public.is_books_admin());

drop policy if exists "admins can update books" on public.books;
create policy "admins can update books" on public.books
for update to authenticated using (public.is_books_admin()) with check (public.is_books_admin());

drop policy if exists "admins can delete books" on public.books;
create policy "admins can delete books" on public.books
for delete to authenticated using (public.is_books_admin());

drop policy if exists "public can read site settings" on public.site_settings;
create policy "public can read site settings" on public.site_settings
for select to anon, authenticated using (true);

drop policy if exists "admins can update site settings" on public.site_settings;
create policy "admins can update site settings" on public.site_settings
for all to authenticated using (public.is_books_admin()) with check (public.is_books_admin());

-- Storage bucket for PDFs. Files are private; website creates a temporary signed link to read.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('book-pdfs','book-pdfs',false,31457280,array['application/pdf'])
on conflict (id) do update set public=false, file_size_limit=31457280, allowed_mime_types=array['application/pdf'];

drop policy if exists "admins can upload book PDFs" on storage.objects;
create policy "admins can upload book PDFs" on storage.objects
for insert to authenticated with check (bucket_id='book-pdfs' and public.is_books_admin());

drop policy if exists "admins can update book PDFs" on storage.objects;
create policy "admins can update book PDFs" on storage.objects
for update to authenticated using (bucket_id='book-pdfs' and public.is_books_admin()) with check (bucket_id='book-pdfs' and public.is_books_admin());

drop policy if exists "admins can delete book PDFs" on storage.objects;
create policy "admins can delete book PDFs" on storage.objects
for delete to authenticated using (bucket_id='book-pdfs' and public.is_books_admin());

drop policy if exists "admins can read book PDFs" on storage.objects;
create policy "admins can read book PDFs" on storage.objects
for select to authenticated using (bucket_id='book-pdfs' and public.is_books_admin());

-- FIRST ADMIN BOOTSTRAP:
-- 1) Create/invite your admin account in Supabase > Authentication > Users.
-- 2) Replace admin@example.com below with the exact email used there.
-- 3) Run this INSERT separately. Never put a password or service_role key in website files.
-- insert into public.admins(user_id)
-- select id from auth.users where email = 'admin@example.com'
-- on conflict do nothing;
