-- profiles: nobody can grant themselves admin from the client
drop policy profiles_insert_own on public.profiles;
create policy profiles_insert_own on public.profiles
  for insert to public
  with check (auth.uid() = id and is_admin = false);

revoke insert, update on public.profiles from authenticated, anon;
grant insert (id, full_name) on public.profiles to authenticated;
grant update (full_name) on public.profiles to authenticated;

-- cv_entries / cv_skills: admin-only writes
drop policy cv_entries_admin_write on public.cv_entries;
create policy cv_entries_admin_write on public.cv_entries
  for all to authenticated
  using (public.is_current_user_admin())
  with check (public.is_current_user_admin());

drop policy cv_skills_admin_write on public.cv_skills;
create policy cv_skills_admin_write on public.cv_skills
  for all to authenticated
  using (public.is_current_user_admin())
  with check (public.is_current_user_admin());

-- storage: admin-only writes for cv-certificates and project-images
drop policy cv_certificates_admin_insert on storage.objects;
drop policy cv_certificates_admin_update on storage.objects;
drop policy cv_certificates_admin_delete on storage.objects;
drop policy "Allow uploads to project-images" on storage.objects;
drop policy "Allow updates to project-images" on storage.objects;
drop policy "allow_delete_project_images. 1mnl3fw_0" on storage.objects;

create policy "Admins can upload cv-certificates" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'cv-certificates' and public.is_current_user_admin());
create policy "Admins can update cv-certificates" on storage.objects
  for update to authenticated
  using (bucket_id = 'cv-certificates' and public.is_current_user_admin());
create policy "Admins can delete cv-certificates" on storage.objects
  for delete to authenticated
  using (bucket_id = 'cv-certificates' and public.is_current_user_admin());

create policy "Admins can upload project-images" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'project-images' and public.is_current_user_admin());
create policy "Admins can update project-images" on storage.objects
  for update to authenticated
  using (bucket_id = 'project-images' and public.is_current_user_admin());
create policy "Admins can delete project-images" on storage.objects
  for delete to authenticated
  using (bucket_id = 'project-images' and public.is_current_user_admin());
