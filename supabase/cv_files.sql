-- CV file versions: table, one-active rule, set_active_cv, and admin-only write policies.
-- Mirrors what is live; safe to re-run.

create table if not exists public.cv_files (
  id uuid primary key default gen_random_uuid(),
  label text not null,
  file_name text not null,
  storage_path text not null unique,
  thumbnail_path text,
  is_active boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.cv_files enable row level security;

create unique index if not exists cv_files_single_active_idx
  on public.cv_files (is_active) where is_active;

-- security invoker (default): the caller's RLS applies, so only admins can switch the active CV
create or replace function public.set_active_cv(p_id uuid)
returns void
language plpgsql
set search_path to 'public'
as $$
begin
  update cv_files set is_active = false where is_active;
  update cv_files set is_active = true where id = p_id;
  if not found then
    raise exception 'CV file % not found', p_id;
  end if;
end;
$$;

drop policy if exists "Public can read cv_files" on public.cv_files;
create policy "Public can read cv_files" on public.cv_files
  for select to public using (true);

drop policy if exists "Admins can insert cv_files" on public.cv_files;
create policy "Admins can insert cv_files" on public.cv_files
  for insert to authenticated
  with check (public.is_current_user_admin());

drop policy if exists "Admins can update cv_files" on public.cv_files;
create policy "Admins can update cv_files" on public.cv_files
  for update to authenticated
  using (public.is_current_user_admin());

drop policy if exists "Admins can delete inactive cv_files" on public.cv_files;
create policy "Admins can delete inactive cv_files" on public.cv_files
  for delete to authenticated
  using (not is_active and public.is_current_user_admin());

-- storage bucket cv-files: public read, admin-only write
drop policy if exists "Public read cv-files" on storage.objects;
create policy "Public read cv-files" on storage.objects
  for select to public using (bucket_id = 'cv-files');

drop policy if exists "Admins can upload cv-files" on storage.objects;
create policy "Admins can upload cv-files" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'cv-files' and public.is_current_user_admin());

drop policy if exists "Admins can delete cv-files" on storage.objects;
create policy "Admins can delete cv-files" on storage.objects
  for delete to authenticated
  using (bucket_id = 'cv-files' and public.is_current_user_admin());
